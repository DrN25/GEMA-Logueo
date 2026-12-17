import datetime
import math
from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException
from app import models
from app.calculator import calculate_row_rmr, resolve_filling_class, round_half_up
from app.core.campana_service import (
    current_calendar_year,
    ensure_campana_in_db,
    format_campana_name,
)
from app.core.projects import normalize_concrete_project

class GemaMigrationEngine:
    def __init__(self, db: Session):
        self.db = db
        # Inicializar cachés para optimizar rendimiento de inserción en lotes
        self.litologia_cache = {l.CodigoLitologia.strip().upper(): l.LitologiaID for l in db.query(models.Litologia).all()}
        self.estructura_cache = {e.CodigoEstructura.strip().upper(): e.TipoEstructuraID for e in db.query(models.TipoEstructura).all()}
        self.geotecnico_cache = {g.NombreCompleto.strip().upper(): g.GeotecnicoID for g in db.query(models.Geotecnico).all()}
        self.campana_cache = {c.NombreCampaña.strip().upper(): c.CampañaID for c in db.query(models.Campaña).all()}
        self.diametro_cache = {d.Codigo.strip().upper(): d.DiametroID for d in db.query(models.DiametroPerfora).all()}
        self.ensayo_plt_cache = {t.Codigo.strip().upper(): t.TipoEnsayoPLT_ID for t in db.query(models.TipoEnsayoPLT).all()}
        self.fractura_plt_cache = {f.Codigo.strip().upper(): f.TipoFracturaPLT_ID for f in db.query(models.TipoFracturaPLT).all()}
        self.direccion_ruptura_cache = {d.Codigo.strip().upper(): d.DireccionID for d in db.query(models.DireccionRuptura).all()}
        self.resistencia_isrm_cache = {r.Codigo.strip().upper(): r.ResistenciaISRM_ID for r in db.query(models.ResistenciaISRM).all()}
        self.turno_cache = {t.Codigo.strip().upper(): t.TurnoID for t in db.query(models.Turno).all()}

    def sanitize_val(self, val, target_type=float):
        """Sanitiza celdas vacías, -1, o N/A para guardarse como NULL físico en SQL Server."""
        if val is None:
            return None
        if isinstance(val, (int, float)) and val == -1:
            return None
        val_str = str(val).strip().upper()
        if val_str in ("", "-1", "-1.0", "N/A", "NULL", "NONE"):
            return None
        try:
            return target_type(val)
        except (ValueError, TypeError):
            return None

    def normalize_strength(self, val):
        """Normaliza cualquier código o índice de resistencia (ej: 0..6, '0'..'6', 'r4') a 'R0'..'R6' o NULL."""
        if val is None:
            return None
        val_str = str(val).strip().upper()
        if val_str in ("", "-1", "-1.0", "NONE", "NULL", "S/D", "-"):
            return None
        if val_str in ("0", "1", "2", "3", "4", "5", "6"):
            return f"R{val_str}"
        if val_str in ("R0", "R1", "R2", "R3", "R4", "R5", "R6"):
            return val_str
        return None

    def resolve_campana(self, name_str: str) -> int:
        clean_name = format_campana_name(name_str)
        cache_key = clean_name.strip().upper()
        if cache_key in self.campana_cache:
            return self.campana_cache[cache_key]

        campana_row = ensure_campana_in_db(self.db, clean_name)
        if campana_row.NombreCampaña:
            self.campana_cache[campana_row.NombreCampaña.strip().upper()] = campana_row.CampañaID
        self.campana_cache[cache_key] = campana_row.CampañaID
        return campana_row.CampañaID

    def resolve_turno(self, code_str: str) -> int:
        """Resuelve dinámicamente el TurnoID a partir de cadenas del Excel o JSON."""
        if not code_str:
            return self.turno_cache.get("D") # Default a Día (ID 1)
        clean = str(code_str).strip().upper()
        if clean in ["DIA", "DAY", "D"]:
            return self.turno_cache.get("D", 1)
        if clean in ["NOCHE", "NIGHT", "N"]:
            return self.turno_cache.get("N", 2)
        return self.turno_cache.get(clean, 1)

    def resolve_geotecnico(self, name_str: str) -> int:
        if not name_str:
            return None
        clean_name = str(name_str).strip().upper()
        if clean_name in self.geotecnico_cache:
            return self.geotecnico_cache[clean_name]
            
        nuevo = models.Geotecnico(NombreCompleto=clean_name, FechaRegistro=datetime.datetime.now())
        self.db.add(nuevo)
        self.db.flush()
        self.geotecnico_cache[clean_name] = nuevo.GeotecnicoID
        return nuevo.GeotecnicoID

    def resolve_lito(self, code_str: str) -> int:
        if not code_str:
            return None
        clean_code = str(code_str).strip().upper()
        return self.litologia_cache.get(clean_code)

    def resolve_estructura(self, code_str: str) -> int:
        if not code_str:
            return None
        clean_code = str(code_str).strip().upper()
        if clean_code == "J":
            clean_code = "JN"
        return self.estructura_cache.get(clean_code)

    def resolve_factor_k_and_id(self, l1: str, l2: str, l3: str):
        """Busca dinámicamente en cat.FactorK_PLT con fallback (L1,L2,L3) -> (L1,L2,None) -> (L1,None,None)."""
        clean = lambda v: str(v).strip() if v is not None and str(v).strip() not in ("", "-", "-1", "None") else None
        c1, c2, c3 = clean(l1), clean(l2), clean(l3)
        if not c1:
            return None, 10.0

        for k1, k2, k3 in ((c1, c2, c3), (c1, c2, None), (c1, None, None)):
            query = self.db.query(models.FactorK_PLT).filter(models.FactorK_PLT.Lito1 == k1)
            query = query.filter(models.FactorK_PLT.Lito2 == k2 if k2 is not None else models.FactorK_PLT.Lito2.is_(None))
            query = query.filter(models.FactorK_PLT.Lito3 == k3 if k3 is not None else models.FactorK_PLT.Lito3.is_(None))
            res = query.first()
            if res:
                return res.FactorK_ID, float(res.FactorK)
        return None, 10.0  # Default factor K = 10

    def migrate_sondaje_collar(self, data: dict) -> int:
        """Migra la metadata y coordenadas del pozo a GEMA."""
        sondaje_code = str(data.get("name")).strip()
        camp_id = self.resolve_campana(data.get("campana") or str(current_calendar_year()))
        
        sondaje = self.db.query(models.Sondaje).filter_by(CodigoSondaje=sondaje_code).first()

        resolved_turno_id = self.resolve_turno(data.get("turno", "D"))
        raw_proj = str(data.get("proyecto") or "").strip()
        resolved_project = normalize_concrete_project(raw_proj) or raw_proj
        if not sondaje:
            # La tabla dbo.Sondajes de GEMA NO tiene SondajeID como IDENTITY:
            # el ID debe generarse explícitamente (MAX + 1), igual que el sistema
            # original de GEMA. (Evidencia: DDL real + error 515 en INSERT.)
            max_id = self.db.query(func.max(models.Sondaje.SondajeID)).scalar() or 0
            incl_val = self.sanitize_val(data.get("inclinacion"))
            sondaje = models.Sondaje(
                SondajeID=int(max_id) + 1,
                CodigoSondaje=sondaje_code,
                CampañaID=camp_id,
                DiametroPerfora=data.get("diametro") or "",
                InclinacionTaladro=incl_val,
                Proyecto=resolved_project,
                Geotecnico=data.get("geologo") or "",
                TurnoID=resolved_turno_id,
                FechaRegistro=datetime.datetime.now()
            )
            self.db.add(sondaje)
            self.db.flush()
        else:
            incl_val = self.sanitize_val(data.get("inclinacion"))
            sondaje.CampañaID = camp_id
            sondaje.DiametroPerfora = data.get("diametro") or ""
            sondaje.InclinacionTaladro = incl_val
            sondaje.Proyecto = resolved_project
            sondaje.Geotecnico = data.get("geologo") or ""
            sondaje.TurnoID = resolved_turno_id

        # Guardar Collar (Oficial y Proyectado — sin mutar 0.0 a fallback ni -1 a 0)
        este_of = self.sanitize_val(data.get("collar_este"))
        norte_of = self.sanitize_val(data.get("collar_norte"))
        cota_of = self.sanitize_val(data.get("collar_cota"))
        eoh_of = self.sanitize_val(data.get("prof_final_eoh"))
        com_of = "" if data.get("comentarios") is None else str(data.get("comentarios"))
        com_proy = "" if data.get("comentarios_proyectado") is None else str(data.get("comentarios_proyectado"))

        collar = self.db.query(models.Collar).filter_by(SondajeID=sondaje.SondajeID).first()
        if not collar:
            collar = models.Collar(
                SondajeID=sondaje.SondajeID,
                CoordenadaEste=este_of if este_of is not None else 0.0,
                CoordenadaNorte=norte_of if norte_of is not None else 0.0,
                Elevacion=cota_of if cota_of is not None else 0.0,
                ProfundidadTotal=eoh_of if eoh_of is not None else 0.0,
                Comentarios=com_of,
                CoordenadaEsteProyectado=self.sanitize_val(data.get("collar_este_proyectado")),
                CoordenadaNorteProyectado=self.sanitize_val(data.get("collar_norte_proyectado")),
                ElevacionProyectado=self.sanitize_val(data.get("collar_cota_proyectado")),
                ProfundidadTotalProyectada=self.sanitize_val(data.get("prof_final_eoh_proyectada")),
                ComentariosProyectado=com_proy,
                FechaRegistro=datetime.datetime.now()
            )
            self.db.add(collar)
        else:
            collar.CoordenadaEste = este_of if este_of is not None else 0.0
            collar.CoordenadaNorte = norte_of if norte_of is not None else 0.0
            collar.Elevacion = cota_of if cota_of is not None else 0.0
            collar.ProfundidadTotal = eoh_of if eoh_of is not None else 0.0
            collar.Comentarios = com_of
            collar.CoordenadaEsteProyectado = self.sanitize_val(data.get("collar_este_proyectado"))
            collar.CoordenadaNorteProyectado = self.sanitize_val(data.get("collar_norte_proyectado"))
            collar.ElevacionProyectado = self.sanitize_val(data.get("collar_cota_proyectado"))
            collar.ProfundidadTotalProyectada = self.sanitize_val(data.get("prof_final_eoh_proyectada"))
            collar.ComentariosProyectado = com_proy
        
        self.db.flush()
        return sondaje.SondajeID

    def migrate_surveys(self, sondaje_id: int, surveys: list):
        """Guarda las trayectorias de Survey (UPSERT por id, como el resto de tablas).

        Ya NO delete+insert: los surveys existentes se actualizan por SurveyID y
        solo se eliminan los que el usuario quitó de la lista. Así, columnas que
        otros sistemas puedan agregar a futuro en dbo.Survey se preservan.
        """
        now = datetime.datetime.now()
        existing = {
            s.SurveyID: s
            for s in self.db.query(models.Survey).filter_by(SondajeID=sondaje_id).all()
        }
        used_ids = set()

        for s in surveys:
            depth_v = self.sanitize_val(s.get("depth"))
            dip_v = self.sanitize_val(s.get("dip"))
            az_v = self.sanitize_val(s.get("azimuth"))
            # Omitir filas completamente vacantes para no materializar fantasmas (0.0, 0.0, 0.0)
            if depth_v is None and dip_v is None and az_v is None:
                continue
            target = None
            sid = s.get("id")
            if sid and sid in existing:
                target = existing[sid]
                used_ids.add(sid)
            if target is None:
                target = models.Survey(SondajeID=sondaje_id, FechaRegistro=now)
                self.db.add(target)
            target.Profundidad = depth_v if depth_v is not None else 0.0
            target.Inclinacion = dip_v if dip_v is not None else 0.0
            target.Azimut = az_v if az_v is not None else 0.0

        # DELETE selectivo: solo los que el usuario quitó de la lista
        for sid, s in existing.items():
            if sid not in used_ids:
                self.db.delete(s)
        self.db.flush()

    def migrate_corridas_and_calculate_rmr(
        self,
        sondaje_id: int,
        campana_id: int,
        geotecnico_id: int,
        corridas: list,
        proyecto: str | None = None,
    ):
        """Guarda las corridas en dbo.LogueoGeotecnicoGeneral y procesa Validación RMR.

        UPSERT (ya NO delete+insert): los registros existentes se ACTUALIZAN por id
        (fallback por intervalo de/a) preservando columnas que otros sistemas llenan;
        solo se eliminan los que el usuario quitó de la lista.
        """
        resolved_project = normalize_concrete_project(proyecto) or (proyecto.strip() if proyecto else None)
        if not resolved_project:
            s_obj = self.db.query(models.Sondaje.Proyecto).filter_by(SondajeID=sondaje_id).first()
            if s_obj and s_obj[0]:
                resolved_project = normalize_concrete_project(s_obj[0]) or str(s_obj[0]).strip()
        now = datetime.datetime.now()
        existing = {
            l.LogueoGeneralID: l
            for l in self.db.query(models.LogueoGeotecnicoGeneral).filter_by(SondajeID=sondaje_id).all()
        }
        existing_rmr = {
            v.NumeroCorrida: v
            for v in self.db.query(models.ValidacionRMR).filter_by(SondajeID=sondaje_id).all()
        }
        used_ids = set()
        used_rmr_corridas = set()

        seen_intervals = set()
        draft_photo_targets: list[tuple[str, models.LogueoGeotecnicoGeneral]] = []
        for c in corridas:
            de_val = self.sanitize_val(c.get("de"), float)
            a_val = self.sanitize_val(c.get("a"), float)

            if de_val is None or a_val is None:
                raise HTTPException(
                    status_code=400,
                    detail=f"Corrida {c.get('corrida')}: los campos 'de' y 'a' son obligatorios y no pueden estar vacíos."
                )
            if (de_val, a_val) in seen_intervals:
                raise HTTPException(
                    status_code=400,
                    detail=f"Corrida {c.get('corrida')}: intervalo [{de_val}, {a_val}] duplicado — corrija los valores antes de guardar."
                )
            seen_intervals.add((de_val, a_val))

            # ── Resolver registro destino (UPDATE por id, fallback por intervalo) ──
            target = None
            cid = c.get("id")
            if cid is not None and cid in existing:
                target = existing[cid]
            if target is None:
                for lid, l in existing.items():
                    if lid not in used_ids and float(l.IntervaloDe) == de_val and float(l.IntervaloA) == a_val:
                        target = l
                        break
            if target is None:
                target = models.LogueoGeotecnicoGeneral(SondajeID=sondaje_id, FechaRegistro=now)
                self.db.add(target)
            else:
                used_ids.add(target.LogueoGeneralID)

            raw_photo_key = str(c.get("photo_key") or "").strip()
            if raw_photo_key:
                draft_photo_targets.append((raw_photo_key, target))
            if cid is not None:
                draft_photo_targets.append((f"id_{int(cid)}", target))
            corrida_num_raw = c.get("corrida")
            if corrida_num_raw is not None and not raw_photo_key:
                draft_photo_targets.append((f"temp_{corrida_num_raw}", target))

            l1_id = self.resolve_lito(c.get("lito1"))
            l2_id = self.resolve_lito(c.get("lito2"))
            l3_id = self.resolve_lito(c.get("lito3"))
            
            tipo_est1_id = self.resolve_estructura(c.get("tipo_est1"))
            tipo_est2_id = self.resolve_estructura(c.get("tipo_est2"))

            lrf_val = self.sanitize_val(c.get("lrf_m"))
            raw_frf = self.sanitize_val(c.get("frf"), int)
            if lrf_val is None:
                frf_val = None
            elif raw_frf is None or (raw_frf == 0 and lrf_val > 0):
                frf_val = math.floor(round(lrf_val * 100) / 5) + 1 if lrf_val > 0 else 0
            else:
                frf_val = raw_frf

            # 1. Grabar / actualizar Logueo Geotécnico General (LGG)
            target.NumeroRegistro = int(c.get("corrida"))
            target.IntervaloDe = de_val
            target.IntervaloA = a_val
            target.LongitudRecuperada = self.sanitize_val(c.get("rec_m"))
            target.SumaFragmentos10cm = self.sanitize_val(c.get("rqd_m"))
            target.LongitudRocaFracturada = lrf_val
            target.SmallFrag_m = self.sanitize_val(c.get("small_frag_m"))
            target.FRF = frf_val
            target.NumFracturasNaturales = self.sanitize_val(c.get("frac_nat"), int)
            target.Litologia1ID = l1_id
            target.Litologia2ID = l2_id
            target.Litologia3ID = l3_id
            target.ResistenciaEstimada = self.normalize_strength(c.get("resistencia"))
            target.TipoEstructura1ID = tipo_est1_id
            target.TipoEstructura2ID = tipo_est2_id
            target.NumFracBuz30 = self.sanitize_val(c.get("frac_buz30"), int)
            target.NumFrac30a60 = self.sanitize_val(c.get("frac_buz60"), int)
            target.NumFracBuz60 = self.sanitize_val(c.get("frac_buz90"), int)
            target.Abertura = self.sanitize_val(c.get("abertura"))
            target.Rugosidad = self.sanitize_val(c.get("rugosidad"), str)
            target.JRC10 = self.sanitize_val(c.get("jrc10"))
            target.GradoIntemperismo = self.sanitize_val(c.get("intemperismo"), str)
            target.TipoRelleno1 = self.sanitize_val(c.get("relleno1"), str)
            target.TipoRelleno2 = self.sanitize_val(c.get("relleno2"), str)
            target.EspesorRelleno = self.sanitize_val(c.get("espesor"))
            target.PresenciaAgua = self.sanitize_val(c.get("agua_obs"), str)
            row_geo_id = self.resolve_geotecnico(c.get("geologo")) if (c.get("geologo") and str(c.get("geologo")).strip()) else geotecnico_id
            row_camp_id = self.resolve_campana(c.get("campana")) if (c.get("campana") and str(c.get("campana")).strip()) else campana_id
            target.GeotecnicoID = row_geo_id
            target.Comentarios = "" if c.get("comentarios") is None else str(c.get("comentarios"))
            target.Proyecto = resolved_project
            target.CampañaID = row_camp_id

            # 2. Computar RMR dinámicamente usando el calculador
            corrida_num = int(c.get("corrida"))
            used_rmr_corridas.add(corrida_num)
            rmr_res = calculate_row_rmr(c)
            v_rmr = existing_rmr.get(corrida_num)
            if "error" not in rmr_res:
                sc = rmr_res.get("scores", {})
                if v_rmr is None:
                    v_rmr = models.ValidacionRMR(
                        SondajeID=sondaje_id,
                        CampañaID=row_camp_id,
                        FechaRegistro=now,
                    )
                    self.db.add(v_rmr)
                else:
                    v_rmr.CampañaID = row_camp_id
                v_rmr.FechaValidacion = datetime.date.today()
                v_rmr.LogueadorID = row_geo_id
                v_rmr.NumeroCorrida = corrida_num
                v_rmr.Litologia1ID = l1_id
                v_rmr.Litologia2ID = l2_id
                v_rmr.Litologia3ID = l3_id
                v_rmr.IntervaloDe = de_val
                v_rmr.IntervaloA = a_val
                v_rmr.LongitudCorrida = rmr_res.get("perf")
                v_rmr.Recuperacion = self.sanitize_val(c.get("rec_m"))
                v_rmr.RecuperacionPorc = rmr_res.get("rec_pct")
                v_rmr.RQD = self.sanitize_val(c.get("rqd_m"))
                v_rmr.RQDPorc = rmr_res.get("rqd_pct")
                v_rmr.LongitudTramoFracturado = self.sanitize_val(c.get("lrf_m"))
                v_rmr.FRF = rmr_res.get("frf")
                v_rmr.FracturasNaturales = self.sanitize_val(c.get("frac_nat"), int)
                v_rmr.TotalFracturas = rmr_res.get("total_frac")
                v_rmr.FF_1m = round_half_up(rmr_res.get("total_frac") / max(0.01, rmr_res.get("perf")))
                v_rmr.Espaciamiento = rmr_res.get("spacing_mm")
                v_rmr.Resistencia = self.sanitize_val(c.get("resistencia"), str)
                v_rmr.TipoEstructura = self.sanitize_val(c.get("tipo_est1"), str)
                v_rmr.Abertura = self.sanitize_val(c.get("abertura"))
                v_rmr.Rugosidad = self.sanitize_val(c.get("rugosidad"), str)
                v_rmr.Relleno = self.sanitize_val(c.get("relleno1"), str)
                f_cls = resolve_filling_class(c.get("relleno1"))
                v_rmr.ClasificacionRelleno = str(f_cls) if f_cls is not None else None
                v_rmr.Intemperismo = self.sanitize_val(c.get("intemperismo"), str)
                v_rmr.JRC10 = self.sanitize_val(c.get("jrc10"))
                v_rmr.EspesorRelleno = self.sanitize_val(c.get("espesor"))
                v_rmr.PresenciaAgua = rmr_res.get("water_code")

                # Puntajes RMR'76
                v_rmr.RMR76_Resistencia = sc.get("resistencia")
                v_rmr.RMR76_RQD = sc.get("rqd")
                v_rmr.RMR76_Espaciamiento = sc.get("spacing_76")
                v_rmr.RMR76_Abertura = sc.get("abertura_76")
                v_rmr.RMR76_Rugosidad = sc.get("rugosidad_76")
                v_rmr.RMR76_Relleno = sc.get("relleno_76")
                v_rmr.RMR76_Intemperismo = sc.get("weathering_76")
                v_rmr.RMR76_Persistencia = sc.get("persistencia_76")
                v_rmr.RMR76_CondicionJuntas = sc.get("juntas_76")
                v_rmr.RMR76_PresenciaAgua = sc.get("agua_76")
                v_rmr.RMR76_Total = rmr_res.get("rmr_76")
                v_rmr.RMR76_CalidadRoca = rmr_res.get("class_76")

                # Puntajes RMR'89
                v_rmr.RMR89_Resistencia = sc.get("resistencia")
                v_rmr.RMR89_RQD = sc.get("rqd")
                v_rmr.RMR89_Espaciamiento = sc.get("spacing_89")
                v_rmr.RMR89_Abertura = sc.get("abertura_89")
                v_rmr.RMR89_Rugosidad = sc.get("rugosidad_89")
                v_rmr.RMR89_Relleno = sc.get("relleno_89")
                v_rmr.RMR89_Intemperismo = sc.get("weathering_89")
                v_rmr.RMR89_Persistencia = sc.get("persistencia_89")
                v_rmr.RMR89_CondicionJuntas = sc.get("juntas_89")
                v_rmr.RMR89_PresenciaAgua = sc.get("agua_89")
                v_rmr.RMR89_Total = rmr_res.get("rmr_89")
                v_rmr.RMR89_CalidadRoca = rmr_res.get("class_89")

                v_rmr.LitologiaFinal = c.get("lito1") or ""
                v_rmr.Proyecto = resolved_project
            elif v_rmr is not None:
                # La corrida quedó incompleta -> su fila de ValidacionRMR no debe existir
                self.db.delete(v_rmr)

        # 3. DELETE selectivo: solo los registros que el usuario quitó de la lista
        for lid, l in existing.items():
            if lid not in used_ids:
                self.db.delete(l)
        for cnum, v in existing_rmr.items():
            if cnum not in used_rmr_corridas:
                self.db.delete(v)

        self.db.flush()
        photo_map: dict[str, int] = {}
        for draft_key, row_obj in draft_photo_targets:
            if row_obj.LogueoGeneralID is None:
                continue
            new_id = int(row_obj.LogueoGeneralID)
            # Evitar mapear id_<X> -> <X> cuando la corrida mantuvo su mismo ID
            if draft_key == f"id_{new_id}":
                continue
            photo_map[draft_key] = new_id
        return photo_map

    def migrate_discontinuidades(
        self,
        sondaje_id: int,
        campana_id: int,
        geotecnico_id: int,
        discontinuidades: list,
        proyecto: str | None = None,
    ):
        """Guarda las estructuras puntuales en dbo.LogueoEstructural (UPSERT por id)."""
        resolved_project = normalize_concrete_project(proyecto) or (proyecto.strip() if proyecto else None)
        if not resolved_project:
            s_obj = self.db.query(models.Sondaje.Proyecto).filter_by(SondajeID=sondaje_id).first()
            if s_obj and s_obj[0]:
                resolved_project = normalize_concrete_project(s_obj[0]) or str(s_obj[0]).strip()
        now = datetime.datetime.now()
        existing = {
            d.LogueoEstructuralID: d
            for d in self.db.query(models.LogueoEstructural).filter_by(SondajeID=sondaje_id).all()
        }
        used_ids = set()

        for d in discontinuidades:
            de_val = self.sanitize_val(d.get("de"))
            a_val = self.sanitize_val(d.get("a"))
            if de_val is None or a_val is None:
                raise HTTPException(
                    status_code=400,
                    detail=f"Discontinuidad en profundidad {d.get('profundidad')}: los campos 'de' y 'a' son obligatorios y no pueden estar vacíos."
                )
            # ── Resolver registro destino (UPDATE por id; id=0/sin id -> INSERT) ──
            target = None
            did = d.get("id")
            if did and did in existing:
                target = existing[did]
                used_ids.add(did)
            if target is None:
                target = models.LogueoEstructural(SondajeID=sondaje_id, FechaRegistro=now)
                self.db.add(target)

            l1_id = self.resolve_lito(d.get("lito1") or d.get("litologia"))
            l2_id = self.resolve_lito(d.get("lito2") if d.get("lito2") is not None else d.get("litologia2"))
            l3_id = self.resolve_lito(d.get("lito3") if d.get("lito3") is not None else d.get("litologia3"))
            tipo_est_id = self.resolve_estructura(d.get("tipo_estructura"))

            target.IntervaloDe = de_val
            target.IntervaloA = a_val
            target.Profundidad = self.sanitize_val(d.get("profundidad"))
            target.Litologia1ID = l1_id
            target.Litologia2ID = l2_id
            target.Litologia3ID = l3_id
            target.TipoEstructuraID = tipo_est_id
            target.Alpha = self.sanitize_val(d.get("alfa"))
            target.Beta = self.sanitize_val(d.get("beta"))
            target.Dip = self.sanitize_val(d.get("dip"))
            target.Azimuth = self.sanitize_val(d.get("azimuth"))
            target.Forma = self.sanitize_val(d.get("forma"), str)
            target.Rugosidad = self.sanitize_val(d.get("rugosidad"), str)
            target.JRC10 = self.sanitize_val(d.get("jrc10"))
            target.Abertura = self.sanitize_val(d.get("abertura"))
            target.GradoIntemperismo = self.sanitize_val(d.get("weathering"), str)
            target.EspesorRelleno = self.sanitize_val(d.get("espesor"))
            target.TipoRelleno1 = self.sanitize_val(d.get("relleno1"), str)
            target.TipoRelleno2 = self.sanitize_val(d.get("relleno2"), str)
            target.DurezaParedEstructura = self.normalize_strength(d.get("dureza_pared"))
            target.PresenciaAgua = self.sanitize_val(d.get("agua"), str)
            target.GeotecnicoID = self.resolve_geotecnico(d.get("geotecnico"))
            target.IntervaloComentario = "" if d.get("comentario") is None else str(d.get("comentario"))
            row_camp_id = self.resolve_campana(d.get("campana")) if (d.get("campana") and str(d.get("campana")).strip()) else campana_id
            target.Proyecto = resolved_project
            target.CampañaID = row_camp_id

        # DELETE selectivo: solo los que el usuario quitó de la lista
        for lid, d in existing.items():
            if lid not in used_ids:
                self.db.delete(d)
        self.db.flush()

    def migrate_ensayos_plt(self, sondaje_id: int, campana_id: int, ensayos_plt: list):
        """Guarda los ensayos PLT (UPSERT por id).

        Los ensayos EXISTENTES se actualizan SOLO en los campos que la app maneja:
        las columnas de otros sistemas (UsuarioRegistro, DenominacionISRM, DominioID,
        VentanaID, LithoModelo2022, ZonaGeomecanica, Nivel, SectorGeotecnicoID,
        FactorK_Valor, FuenteExcel_Fila...) se PRESERVAN intactas.
        Solo se eliminan los ensayos que el usuario quitó de la lista.
        """
        now = datetime.datetime.now()
        existing = {
            p.EnsayoPLT_ID: p
            for p in self.db.query(models.EnsayoPLT)
            .filter_by(SondajeID=sondaje_id, OrigenPLT="REGULAR")
            .all()
        }
        used_ids = set()

        for idx_plt, plt in enumerate(ensayos_plt):
            l1_str = plt.get("litologia_1")
            l2_str = plt.get("litologia_2") if plt.get("litologia_2") not in ("-", "-1", "") else None
            l3_str = plt.get("litologia_3") if plt.get("litologia_3") not in ("-", "-1", "") else None

            l1_id = self.resolve_lito(l1_str)
            l2_id = self.resolve_lito(l2_str)
            l3_id = self.resolve_lito(l3_str)

            # Recuperar factor K dinámicamente del catálogo de GEMA
            factor_k_id, _factor_k_val = self.resolve_factor_k_and_id(l1_str, l2_str, l3_str)

            # Conversión de mm a cm de diámetro antes de grabar (preservando 0.0 vs None)
            d_mm_val = self.sanitize_val(plt.get("d_mm"), float)
            d_cm_val = (d_mm_val / 10.0) if d_mm_val is not None else None

            # ── Resolver registro destino (UPDATE por id; sin id -> INSERT) ──
            target = None
            pid = plt.get("id")
            if pid and pid in existing:
                target = existing[pid]
                used_ids.add(pid)
            if target is None:
                target = models.EnsayoPLT(
                    SondajeID=sondaje_id,
                    OrigenPLT="REGULAR",
                    FechaRegistro=now,
                )
                self.db.add(target)

            nro_muestra_str = "" if plt.get("nro_muestra") is None else str(plt.get("nro_muestra")).strip()
            nro_caja_val = self.sanitize_val(plt.get("nro_caja"), int)

            fecha_ensayo = None
            fecha_raw = str(plt.get("fecha") or "").strip()
            if fecha_raw and fecha_raw != "-1":
                try:
                    fecha_ensayo = datetime.date.fromisoformat(fecha_raw[:10])
                except ValueError:
                    fecha_ensayo = None

            def _resolve_cache(cache: dict, val) -> int | None:
                key = str(val or "").strip().upper()
                if not key or key in ("-1", "-1.0", "N/A", "NONE", "NULL"):
                    return None
                return cache.get(key)

            verif_long = str(plt.get("verif_de_longitud") or "").strip()
            valida_long = True if verif_long == "OK" else (False if verif_long == "Error" else None)

            target.CodigoMuestra = (nro_muestra_str or f"M{idx_plt + 1}")[:20]
            target.CampañaID = campana_id
            target.FechaEnsayo = fecha_ensayo
            target.LitologiaID_1 = l1_id
            target.LitologiaID_2 = l2_id
            target.LitologiaID_3 = l3_id
            target.TipoEnsayoPLT_ID = _resolve_cache(self.ensayo_plt_cache, plt.get("tipo_de_ensayo"))
            target.DiametroID = _resolve_cache(self.diametro_cache, plt.get("diametro_taladro_nominacion"))
            target.TipoFracturaPLT_ID = _resolve_cache(self.fractura_plt_cache, plt.get("tipo_rotura_code"))
            target.DireccionID = _resolve_cache(self.direccion_ruptura_cache, plt.get("direccion_rotura_code"))
            target.ResistenciaISRM_ID = _resolve_cache(self.resistencia_isrm_cache, plt.get("isrm_indice_r"))
            target.NroMuestra = nro_muestra_str[:8] if nro_muestra_str else None
            target.NroCaja = str(nro_caja_val) if nro_caja_val is not None else None
            target.CorridaDesde_m = self.sanitize_val(plt.get("corrida_desde"))
            target.CorridaHasta_m = self.sanitize_val(plt.get("corrida_hasta"))
            target.From_m = self.sanitize_val(plt.get("from_m"))
            target.To_m = self.sanitize_val(plt.get("to_m"))
            target.LongCorrida_m = self.sanitize_val(plt.get("long_de_corrida_m"))
            target.CoordenadaEste = self.sanitize_val(plt.get("este_m"))
            target.CoordenadaNorte = self.sanitize_val(plt.get("norte_m"))
            target.Elevacion = self.sanitize_val(plt.get("elevacion_msnm"))
            target.LongMuestra_mm = self.sanitize_val(plt.get("long_de_muestra_mm"))
            target.Espesor_D_cm = d_cm_val
            target.MuestraValidaLong = valida_long
            target.FuerzaP_kN = self.sanitize_val(plt.get("p_instr_kn"))
            target.Is_MPa = self.sanitize_val(plt.get("is_mpa"))
            target.FactorCorr = self.sanitize_val(plt.get("fact_corr"))
            target.Is50_MPa = self.sanitize_val(plt.get("is_50_mpa"))
            target.UCS_MPa = self.sanitize_val(plt.get("ucs"))
            target.FactorK_ID = factor_k_id
            target.TipoLitologico = "" if plt.get("tipo_litologico") is None else str(plt.get("tipo_litologico"))
            target.EjecutadoPor = "" if plt.get("ejecutadoPor") is None else str(plt.get("ejecutadoPor"))
            target.Observaciones = "" if plt.get("observaciones") is None else str(plt.get("observaciones"))

        # DELETE selectivo: solo los ensayos que el usuario quitó de la lista
        for pid, p in existing.items():
            if pid not in used_ids:
                self.db.delete(p)
        self.db.flush()