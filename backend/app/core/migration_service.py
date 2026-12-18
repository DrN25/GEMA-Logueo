import datetime
import math
from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException
from app import models
from app.calculator import calculate_row_rmr, resolve_filling_class, round_half_up
from app.core.catalog_cache import get_cached_catalog, invalidate_catalog, set_if_changed
from app.core.campana_service import (
    current_calendar_year,
    ensure_campana_in_db,
    format_campana_name,
)
from app.core.projects import normalize_concrete_project


class GemaMigrationEngine:
    def __init__(self, db: Session):
        self.db = db
        self._litologia_cache: dict[str, int] | None = None
        self._estructura_cache: dict[str, int] | None = None
        self._geotecnico_cache: dict[str, int] | None = None
        self._campana_cache: dict[str, int] | None = None
        self._diametro_cache: dict[str, int] | None = None
        self._ensayo_plt_cache: dict[str, int] | None = None
        self._fractura_plt_cache: dict[str, int] | None = None
        self._direccion_ruptura_cache: dict[str, int] | None = None
        self._resistencia_isrm_cache: dict[str, int] | None = None
        self._turno_cache: dict[str, int] | None = None
        self._factor_k_map: dict[tuple[str, str | None, str | None], tuple[int, float]] | None = None

    @property
    def litologia_cache(self) -> dict[str, int]:
        if self._litologia_cache is None:
            self._litologia_cache = dict(
                get_cached_catalog(
                    self.db,
                    "litologia_forward",
                    lambda: {l.CodigoLitologia.strip().upper(): l.LitologiaID for l in self.db.query(models.Litologia).all()},
                )
            )
        return self._litologia_cache

    @property
    def estructura_cache(self) -> dict[str, int]:
        if self._estructura_cache is None:
            self._estructura_cache = dict(
                get_cached_catalog(
                    self.db,
                    "estructura_forward",
                    lambda: {e.CodigoEstructura.strip().upper(): e.TipoEstructuraID for e in self.db.query(models.TipoEstructura).all()},
                )
            )
        return self._estructura_cache

    @property
    def geotecnico_cache(self) -> dict[str, int]:
        if self._geotecnico_cache is None:
            self._geotecnico_cache = dict(
                get_cached_catalog(
                    self.db,
                    "geotecnico_forward",
                    lambda: {g.NombreCompleto.strip().upper(): g.GeotecnicoID for g in self.db.query(models.Geotecnico).all()},
                )
            )
        return self._geotecnico_cache

    @property
    def campana_cache(self) -> dict[str, int]:
        if self._campana_cache is None:
            self._campana_cache = dict(
                get_cached_catalog(
                    self.db,
                    "campana_forward",
                    lambda: {c.NombreCampaña.strip().upper(): c.CampañaID for c in self.db.query(models.Campaña).all()},
                )
            )
        return self._campana_cache

    @property
    def diametro_cache(self) -> dict[str, int]:
        if self._diametro_cache is None:
            self._diametro_cache = dict(
                get_cached_catalog(
                    self.db,
                    "diametro_forward",
                    lambda: {d.Codigo.strip().upper(): d.DiametroID for d in self.db.query(models.DiametroPerfora).all()},
                )
            )
        return self._diametro_cache

    @property
    def ensayo_plt_cache(self) -> dict[str, int]:
        if self._ensayo_plt_cache is None:
            self._ensayo_plt_cache = dict(
                get_cached_catalog(
                    self.db,
                    "ensayo_plt_forward",
                    lambda: {t.Codigo.strip().upper(): t.TipoEnsayoPLT_ID for t in self.db.query(models.TipoEnsayoPLT).all()},
                )
            )
        return self._ensayo_plt_cache

    @property
    def fractura_plt_cache(self) -> dict[str, int]:
        if self._fractura_plt_cache is None:
            self._fractura_plt_cache = dict(
                get_cached_catalog(
                    self.db,
                    "fractura_plt_forward",
                    lambda: {f.Codigo.strip().upper(): f.TipoFracturaPLT_ID for f in self.db.query(models.TipoFracturaPLT).all()},
                )
            )
        return self._fractura_plt_cache

    @property
    def direccion_ruptura_cache(self) -> dict[str, int]:
        if self._direccion_ruptura_cache is None:
            self._direccion_ruptura_cache = dict(
                get_cached_catalog(
                    self.db,
                    "direccion_ruptura_forward",
                    lambda: {d.Codigo.strip().upper(): d.DireccionID for d in self.db.query(models.DireccionRuptura).all()},
                )
            )
        return self._direccion_ruptura_cache

    @property
    def resistencia_isrm_cache(self) -> dict[str, int]:
        if self._resistencia_isrm_cache is None:
            self._resistencia_isrm_cache = dict(
                get_cached_catalog(
                    self.db,
                    "resistencia_isrm_forward",
                    lambda: {r.Codigo.strip().upper(): r.ResistenciaISRM_ID for r in self.db.query(models.ResistenciaISRM).all()},
                )
            )
        return self._resistencia_isrm_cache

    @property
    def turno_cache(self) -> dict[str, int]:
        if self._turno_cache is None:
            self._turno_cache = dict(
                get_cached_catalog(
                    self.db,
                    "turno_forward",
                    lambda: {t.Codigo.strip().upper(): t.TurnoID for t in self.db.query(models.Turno).all()},
                )
            )
        return self._turno_cache

    def _get_factor_k_map(self) -> dict[tuple[str, str | None, str | None], tuple[int, float]]:
        if self._factor_k_map is None:
            def _load() -> dict[tuple[str, str | None, str | None], tuple[int, float]]:
                out: dict[tuple[str, str | None, str | None], tuple[int, float]] = {}
                for row in self.db.query(models.FactorK_PLT).all():
                    k1 = str(row.Lito1 or "").strip().upper()
                    k2 = str(row.Lito2).strip().upper() if row.Lito2 is not None and str(row.Lito2).strip() else None
                    k3 = str(row.Lito3).strip().upper() if row.Lito3 is not None and str(row.Lito3).strip() else None
                    if k1:
                        out.setdefault((k1, k2, k3), (row.FactorK_ID, float(row.FactorK)))
                return out

            self._factor_k_map = get_cached_catalog(self.db, "factor_k_lookup", _load)
        return self._factor_k_map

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
        invalidate_catalog(self.db, "campana_forward", "campana_reverse")
        if campana_row.NombreCampaña:
            self.campana_cache[campana_row.NombreCampaña.strip().upper()] = campana_row.CampañaID
        self.campana_cache[cache_key] = campana_row.CampañaID
        return campana_row.CampañaID

    def resolve_turno(self, code_str: str | None) -> int | None:
        """Resuelve dinámicamente el TurnoID a partir de cadenas del Excel o JSON sin inventar default."""
        if not code_str or not str(code_str).strip():
            return None
        clean = str(code_str).strip().upper()
        if clean in ("-1", "-1.0", "NONE", "NULL", "N/A"):
            return None
        if clean in ["DIA", "DAY", "D"]:
            return self.turno_cache.get("D")
        if clean in ["NOCHE", "NIGHT", "N"]:
            return self.turno_cache.get("N")
        return self.turno_cache.get(clean)

    def resolve_geotecnico(self, name_str: str) -> int:
        if not name_str:
            return None
        clean_name = str(name_str).strip().upper()
        if clean_name in self.geotecnico_cache:
            return self.geotecnico_cache[clean_name]
            
        nuevo = models.Geotecnico(NombreCompleto=clean_name, FechaRegistro=datetime.datetime.now())
        self.db.add(nuevo)
        self.db.flush()
        invalidate_catalog(self.db, "geotecnico_forward", "geotecnico_reverse")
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
        """Busca en caché de cat.FactorK_PLT con fallback (L1,L2,L3) -> (L1,L2,None) -> (L1,None,None)."""
        clean = lambda v: str(v).strip().upper() if v is not None and str(v).strip() not in ("", "-", "-1", "None") else None
        c1, c2, c3 = clean(l1), clean(l2), clean(l3)
        if not c1:
            return None, None

        fk_map = self._get_factor_k_map()
        for key in ((c1, c2, c3), (c1, c2, None), (c1, None, None)):
            hit = fk_map.get(key)
            if hit is not None:
                return hit
        return None, None

    def migrate_sondaje_collar(self, data: dict) -> int:
        """Migra la metadata y coordenadas del pozo a GEMA preservando SondajeID al renombrar y NULLs reales."""
        sondaje_code = str(data.get("name") or "").strip()
        original_name = str(data.get("original_name") or "").strip()
        camp_id = self.resolve_campana(data.get("campana") or str(current_calendar_year()))

        def _find_sondaje_ci(code: str):
            return (
                self.db.query(models.Sondaje)
                .filter(func.upper(func.trim(models.Sondaje.CodigoSondaje)) == code.upper())
                .first()
            )

        is_rename = bool(original_name) and original_name.upper() != sondaje_code.upper()
        if is_rename:
            sondaje = _find_sondaje_ci(original_name)
            conflict = _find_sondaje_ci(sondaje_code)
            if conflict and (not sondaje or conflict.SondajeID != sondaje.SondajeID):
                raise HTTPException(
                    status_code=409,
                    detail=f"No se puede renombrar '{original_name}' a '{sondaje_code}' porque ya existe un sondaje con ese código ('{conflict.CodigoSondaje}').",
                )
        else:
            sondaje = _find_sondaje_ci(sondaje_code)

        resolved_turno_id = self.resolve_turno(data.get("turno"))
        diam_val = self.sanitize_val(data.get("diametro"), str)
        geo_val = self.sanitize_val(data.get("geologo"), str)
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
                DiametroPerfora=diam_val,
                InclinacionTaladro=incl_val,
                Proyecto=resolved_project,
                Geotecnico=geo_val,
                TurnoID=resolved_turno_id,
                FechaRegistro=datetime.datetime.now()
            )
            self.db.add(sondaje)
            self.db.flush()
        else:
            incl_val = self.sanitize_val(data.get("inclinacion"))
            if is_rename or sondaje.CodigoSondaje != sondaje_code:
                set_if_changed(sondaje, "CodigoSondaje", sondaje_code)
            set_if_changed(sondaje, "CampañaID", camp_id)
            set_if_changed(sondaje, "DiametroPerfora", diam_val)
            set_if_changed(sondaje, "InclinacionTaladro", incl_val, numeric=True)
            set_if_changed(sondaje, "Proyecto", resolved_project)
            set_if_changed(sondaje, "Geotecnico", geo_val)
            set_if_changed(sondaje, "TurnoID", resolved_turno_id)

        # Guardar Collar (Oficial y Proyectado — sin mutar 0.0 a fallback ni -1 a 0)
        este_of = self.sanitize_val(data.get("collar_este"))
        norte_of = self.sanitize_val(data.get("collar_norte"))
        cota_of = self.sanitize_val(data.get("collar_cota"))
        eoh_of = self.sanitize_val(data.get("prof_final_eoh"))
        com_of = self.sanitize_val(data.get("comentarios"), str)
        com_proy = self.sanitize_val(data.get("comentarios_proyectado"), str)
        este_p = self.sanitize_val(data.get("collar_este_proyectado"))
        norte_p = self.sanitize_val(data.get("collar_norte_proyectado"))
        cota_p = self.sanitize_val(data.get("collar_cota_proyectado"))
        eoh_p = self.sanitize_val(data.get("prof_final_eoh_proyectada"))

        if este_of is None or norte_of is None or cota_of is None or eoh_of is None:
            raise HTTPException(
                status_code=422,
                detail="Las coordenadas oficiales del Collar (Este, Norte, Cota) y EOH son obligatorias.",
            )

        collar = self.db.query(models.Collar).filter_by(SondajeID=sondaje.SondajeID).first()
        if not collar:
            collar = models.Collar(
                SondajeID=sondaje.SondajeID,
                CoordenadaEste=este_of,
                CoordenadaNorte=norte_of,
                Elevacion=cota_of,
                ProfundidadTotal=eoh_of,
                Comentarios=com_of,
                CoordenadaEsteProyectado=este_p,
                CoordenadaNorteProyectado=norte_p,
                ElevacionProyectado=cota_p,
                ProfundidadTotalProyectada=eoh_p,
                ComentariosProyectado=com_proy,
                FechaRegistro=datetime.datetime.now()
            )
            self.db.add(collar)
            self.db.flush()
        else:
            set_if_changed(collar, "CoordenadaEste", este_of, numeric=True)
            set_if_changed(collar, "CoordenadaNorte", norte_of, numeric=True)
            set_if_changed(collar, "Elevacion", cota_of, numeric=True)
            set_if_changed(collar, "ProfundidadTotal", eoh_of, numeric=True)
            set_if_changed(collar, "Comentarios", com_of)
            set_if_changed(collar, "CoordenadaEsteProyectado", este_p, numeric=True)
            set_if_changed(collar, "CoordenadaNorteProyectado", norte_p, numeric=True)
            set_if_changed(collar, "ElevacionProyectado", cota_p, numeric=True)
            set_if_changed(collar, "ProfundidadTotalProyectada", eoh_p, numeric=True)
            set_if_changed(collar, "ComentariosProyectado", com_proy)
        return sondaje.SondajeID

    def migrate_surveys(self, sondaje_id: int, surveys: list):
        """Guarda las trayectorias de Survey (UPSERT por id o Profundidad).

        - Rechaza profundidades duplicadas con HTTP 422 (evita error 2627 / 500).
        - Empareja por SurveyID y, si no llega id, por Profundidad redondeada a
          2 decimales (evita choque UQ_Survey_SondajeProfundidad al re-guardar
          estaciones recién agregadas antes de recargar).
        - Elimina y hace flush() de filas quitadas antes de insertar nuevas.
        """
        now = datetime.datetime.now()
        existing = {
            s.SurveyID: s
            for s in self.db.query(models.Survey).filter_by(SondajeID=sondaje_id).all()
        }
        existing_by_depth: dict[float, models.Survey] = {}
        for s_obj in existing.values():
            if s_obj.Profundidad is not None:
                existing_by_depth[round(float(s_obj.Profundidad), 2)] = s_obj

        cleaned_rows = []
        seen_depths: set[float] = set()
        for idx, s in enumerate(surveys):
            depth_v = self.sanitize_val(s.get("depth"))
            dip_v = self.sanitize_val(s.get("dip"))
            az_v = self.sanitize_val(s.get("azimuth"))
            # Omitir filas completamente vacantes para no materializar fantasmas (0.0, 0.0, 0.0)
            if depth_v is None and dip_v is None and az_v is None:
                continue
            new_depth = depth_v if depth_v is not None else 0.0
            new_dip = dip_v if dip_v is not None else 0.0
            new_az = az_v if az_v is not None else 0.0
            depth_key = round(float(new_depth), 2)
            if depth_key in seen_depths:
                raise HTTPException(
                    status_code=422,
                    detail=f"Profundidad duplicada en Survey ({depth_key:.2f} m, fila {idx + 1}).",
                )
            seen_depths.add(depth_key)
            cleaned_rows.append((s.get("id"), depth_key, new_depth, new_dip, new_az))

        # Paso 1: resolver emparejamientos (primero por SurveyID explícito, luego fallback por Profundidad)
        used_ids: set[int] = set()
        matched: list[tuple[models.Survey | None, float, float, float]] = [None] * len(cleaned_rows)  # type: ignore[list-item]
        for i, (sid, _dk, new_depth, new_dip, new_az) in enumerate(cleaned_rows):
            if sid and sid in existing and sid not in used_ids:
                used_ids.add(sid)
                matched[i] = (existing[sid], new_depth, new_dip, new_az)
        for i, (sid, depth_key, new_depth, new_dip, new_az) in enumerate(cleaned_rows):
            if matched[i] is not None:
                continue
            by_d = existing_by_depth.get(depth_key)
            if by_d is not None and by_d.SurveyID not in used_ids:
                used_ids.add(by_d.SurveyID)
                matched[i] = (by_d, new_depth, new_dip, new_az)
            else:
                matched[i] = (None, new_depth, new_dip, new_az)

        # Paso 2: eliminar filas quitadas + flush() ANTES de insertar/actualizar para liberar UQ_Survey_SondajeProfundidad
        deleted_any = False
        for sid, s_obj in existing.items():
            if sid not in used_ids:
                self.db.delete(s_obj)
                deleted_any = True
        if deleted_any:
            self.db.flush()

        # Paso 3: actualizar existentes e insertar nuevas
        has_mutations = False
        for target, new_depth, new_dip, new_az in matched:
            if target is None:
                self.db.add(
                    models.Survey(
                        SondajeID=sondaje_id,
                        FechaRegistro=now,
                        Profundidad=new_depth,
                        Inclinacion=new_dip,
                        Azimut=new_az,
                    )
                )
                has_mutations = True
            else:
                if set_if_changed(target, "Profundidad", new_depth, numeric=True):
                    has_mutations = True
                if set_if_changed(target, "Inclinacion", new_dip, numeric=True):
                    has_mutations = True
                if set_if_changed(target, "Azimut", new_az, numeric=True):
                    has_mutations = True

        if has_mutations:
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
        has_mutations = False
        has_new_lgg_for_photos = False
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
            is_new_target = target is None
            if target is None:
                target = models.LogueoGeotecnicoGeneral(SondajeID=sondaje_id, FechaRegistro=now)
                self.db.add(target)
                has_mutations = True
            else:
                used_ids.add(target.LogueoGeneralID)

            raw_photo_key = str(c.get("photo_key") or "").strip()
            if raw_photo_key:
                draft_photo_targets.append((raw_photo_key, target))
                if is_new_target:
                    has_new_lgg_for_photos = True
            if cid is not None:
                draft_photo_targets.append((f"id_{int(cid)}", target))
                if is_new_target:
                    has_new_lgg_for_photos = True
            corrida_num_raw = c.get("corrida")
            if corrida_num_raw is not None and not raw_photo_key:
                draft_photo_targets.append((f"temp_{corrida_num_raw}", target))
                if is_new_target:
                    has_new_lgg_for_photos = True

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

            row_geo_id = self.resolve_geotecnico(c.get("geologo")) if (c.get("geologo") and str(c.get("geologo")).strip()) else geotecnico_id
            row_camp_id = self.resolve_campana(c.get("campana")) if (c.get("campana") and str(c.get("campana")).strip()) else campana_id
            rec_v = self.sanitize_val(c.get("rec_m"))
            rqd_v = self.sanitize_val(c.get("rqd_m"))
            sf_v = self.sanitize_val(c.get("small_frag_m"))
            fnat_v = self.sanitize_val(c.get("frac_nat"), int)
            fb30_v = self.sanitize_val(c.get("frac_buz30"), int)
            fb60_v = self.sanitize_val(c.get("frac_buz60"), int)
            fb90_v = self.sanitize_val(c.get("frac_buz90"), int)
            ab_v = self.sanitize_val(c.get("abertura"))
            rug_v = self.sanitize_val(c.get("rugosidad"), str)
            jrc_v = self.sanitize_val(c.get("jrc10"))
            intemp_v = self.sanitize_val(c.get("intemperismo"), str)
            rel1_v = self.sanitize_val(c.get("relleno1"), str)
            rel2_v = self.sanitize_val(c.get("relleno2"), str)
            esp_v = self.sanitize_val(c.get("espesor"))
            agua_v = self.sanitize_val(c.get("agua_obs"), str)
            res_v = self.normalize_strength(c.get("resistencia"))
            com_v = "" if c.get("comentarios") is None else str(c.get("comentarios"))
            corrida_num = int(c.get("corrida"))

            # 1. Grabar / actualizar Logueo Geotécnico General (LGG) solo si cambió
            lgg_fields = (
                ("NumeroRegistro", corrida_num, False),
                ("IntervaloDe", de_val, True),
                ("IntervaloA", a_val, True),
                ("LongitudRecuperada", rec_v, True),
                ("SumaFragmentos10cm", rqd_v, True),
                ("LongitudRocaFracturada", lrf_val, True),
                ("SmallFrag_m", sf_v, True),
                ("FRF", frf_val, True),
                ("NumFracturasNaturales", fnat_v, False),
                ("Litologia1ID", l1_id, False),
                ("Litologia2ID", l2_id, False),
                ("Litologia3ID", l3_id, False),
                ("ResistenciaEstimada", res_v, False),
                ("TipoEstructura1ID", tipo_est1_id, False),
                ("TipoEstructura2ID", tipo_est2_id, False),
                ("NumFracBuz30", fb30_v, False),
                ("NumFrac30a60", fb60_v, False),
                ("NumFracBuz60", fb90_v, False),
                ("Abertura", ab_v, True),
                ("Rugosidad", rug_v, False),
                ("JRC10", jrc_v, True),
                ("GradoIntemperismo", intemp_v, False),
                ("TipoRelleno1", rel1_v, False),
                ("TipoRelleno2", rel2_v, False),
                ("EspesorRelleno", esp_v, True),
                ("PresenciaAgua", agua_v, False),
                ("GeotecnicoID", row_geo_id, False),
                ("Comentarios", com_v, False),
                ("Proyecto", resolved_project, False),
                ("CampañaID", row_camp_id, False),
            )
            if is_new_target:
                for attr, val, _is_num in lgg_fields:
                    setattr(target, attr, val)
            else:
                for attr, val, is_num in lgg_fields:
                    if set_if_changed(target, attr, val, numeric=is_num):
                        has_mutations = True

            # 2. Computar RMR dinámicamente usando el calculador
            used_rmr_corridas.add(corrida_num)
            rmr_res = calculate_row_rmr(c)
            v_rmr = existing_rmr.get(corrida_num)
            if "error" not in rmr_res:
                sc = rmr_res.get("scores", {})
                is_new_rmr = v_rmr is None
                if v_rmr is None:
                    v_rmr = models.ValidacionRMR(
                        SondajeID=sondaje_id,
                        CampañaID=row_camp_id,
                        FechaRegistro=now,
                    )
                    self.db.add(v_rmr)
                    has_mutations = True

                f_cls = resolve_filling_class(c.get("relleno1"))
                rmr_fields = (
                    ("CampañaID", row_camp_id, False),
                    ("LogueadorID", row_geo_id, False),
                    ("NumeroCorrida", corrida_num, False),
                    ("Litologia1ID", l1_id, False),
                    ("Litologia2ID", l2_id, False),
                    ("Litologia3ID", l3_id, False),
                    ("IntervaloDe", de_val, True),
                    ("IntervaloA", a_val, True),
                    ("LongitudCorrida", rmr_res.get("perf"), True),
                    ("Recuperacion", rec_v, True),
                    ("RecuperacionPorc", rmr_res.get("rec_pct"), True),
                    ("RQD", rqd_v, True),
                    ("RQDPorc", rmr_res.get("rqd_pct"), True),
                    ("LongitudTramoFracturado", lrf_val, True),
                    ("FRF", rmr_res.get("frf"), True),
                    ("FracturasNaturales", fnat_v, False),
                    ("TotalFracturas", rmr_res.get("total_frac"), False),
                    ("FF_1m", round_half_up(rmr_res.get("total_frac") / max(0.01, rmr_res.get("perf"))), True),
                    ("Espaciamiento", rmr_res.get("spacing_mm"), True),
                    ("Resistencia", res_v, False),
                    ("TipoEstructura", self.sanitize_val(c.get("tipo_est1"), str), False),
                    ("Abertura", ab_v, True),
                    ("Rugosidad", rug_v, False),
                    ("Relleno", rel1_v, False),
                    ("ClasificacionRelleno", str(f_cls) if f_cls is not None else None, False),
                    ("Intemperismo", intemp_v, False),
                    ("JRC10", jrc_v, True),
                    ("EspesorRelleno", esp_v, True),
                    ("PresenciaAgua", rmr_res.get("water_code"), False),
                    ("RMR76_Resistencia", sc.get("resistencia"), False),
                    ("RMR76_RQD", sc.get("rqd"), False),
                    ("RMR76_Espaciamiento", sc.get("spacing_76"), False),
                    ("RMR76_Abertura", sc.get("abertura_76"), False),
                    ("RMR76_Rugosidad", sc.get("rugosidad_76"), False),
                    ("RMR76_Relleno", sc.get("relleno_76"), False),
                    ("RMR76_Intemperismo", sc.get("weathering_76"), False),
                    ("RMR76_Persistencia", sc.get("persistencia_76"), False),
                    ("RMR76_CondicionJuntas", sc.get("juntas_76"), False),
                    ("RMR76_PresenciaAgua", sc.get("agua_76"), False),
                    ("RMR76_Total", rmr_res.get("rmr_76"), False),
                    ("RMR76_CalidadRoca", rmr_res.get("class_76"), False),
                    ("RMR89_Resistencia", sc.get("resistencia"), False),
                    ("RMR89_RQD", sc.get("rqd"), False),
                    ("RMR89_Espaciamiento", sc.get("spacing_89"), False),
                    ("RMR89_Abertura", sc.get("abertura_89"), False),
                    ("RMR89_Rugosidad", sc.get("rugosidad_89"), False),
                    ("RMR89_Relleno", sc.get("relleno_89"), False),
                    ("RMR89_Intemperismo", sc.get("weathering_89"), False),
                    ("RMR89_Persistencia", sc.get("persistencia_89"), False),
                    ("RMR89_CondicionJuntas", sc.get("juntas_89"), False),
                    ("RMR89_PresenciaAgua", sc.get("agua_89"), False),
                    ("RMR89_Total", rmr_res.get("rmr_89"), False),
                    ("RMR89_CalidadRoca", rmr_res.get("class_89"), False),
                    ("LitologiaFinal", c.get("lito1") or "", False),
                    ("Proyecto", resolved_project, False),
                )
                if is_new_rmr:
                    for attr, val, _is_num in rmr_fields:
                        setattr(v_rmr, attr, val)
                    v_rmr.FechaValidacion = datetime.date.today()
                else:
                    rmr_changed = False
                    for attr, val, is_num in rmr_fields:
                        if set_if_changed(v_rmr, attr, val, numeric=is_num):
                            rmr_changed = True
                    if rmr_changed:
                        set_if_changed(v_rmr, "FechaValidacion", datetime.date.today())
                        has_mutations = True
            elif v_rmr is not None:
                # La corrida quedó incompleta -> su fila de ValidacionRMR no debe existir
                self.db.delete(v_rmr)
                has_mutations = True

        # 3. DELETE selectivo: solo los registros que el usuario quitó de la lista
        for lid, l in existing.items():
            if lid not in used_ids:
                self.db.delete(l)
                has_mutations = True
        for cnum, v in existing_rmr.items():
            if cnum not in used_rmr_corridas:
                self.db.delete(v)
                has_mutations = True

        if has_mutations and has_new_lgg_for_photos:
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
        has_mutations = False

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
            is_new_est = target is None
            if target is None:
                target = models.LogueoEstructural(SondajeID=sondaje_id, FechaRegistro=now)
                self.db.add(target)

            l1_id = self.resolve_lito(d.get("lito1") or d.get("litologia"))
            l2_id = self.resolve_lito(d.get("lito2") if d.get("lito2") is not None else d.get("litologia2"))
            l3_id = self.resolve_lito(d.get("lito3") if d.get("lito3") is not None else d.get("litologia3"))
            tipo_est_id = self.resolve_estructura(d.get("tipo_estructura"))
            row_camp_id = self.resolve_campana(d.get("campana")) if (d.get("campana") and str(d.get("campana")).strip()) else campana_id
            est_fields = (
                ("IntervaloDe", de_val, True),
                ("IntervaloA", a_val, True),
                ("Profundidad", self.sanitize_val(d.get("profundidad")), True),
                ("Litologia1ID", l1_id, False),
                ("Litologia2ID", l2_id, False),
                ("Litologia3ID", l3_id, False),
                ("TipoEstructuraID", tipo_est_id, False),
                ("Alpha", self.sanitize_val(d.get("alfa")), True),
                ("Beta", self.sanitize_val(d.get("beta")), True),
                ("Dip", self.sanitize_val(d.get("dip")), True),
                ("Azimuth", self.sanitize_val(d.get("azimuth")), True),
                ("Forma", self.sanitize_val(d.get("forma"), str), False),
                ("Rugosidad", self.sanitize_val(d.get("rugosidad"), str), False),
                ("JRC10", self.sanitize_val(d.get("jrc10")), True),
                ("Abertura", self.sanitize_val(d.get("abertura")), True),
                ("GradoIntemperismo", self.sanitize_val(d.get("weathering"), str), False),
                ("EspesorRelleno", self.sanitize_val(d.get("espesor")), True),
                ("TipoRelleno1", self.sanitize_val(d.get("relleno1"), str), False),
                ("TipoRelleno2", self.sanitize_val(d.get("relleno2"), str), False),
                ("DurezaParedEstructura", self.normalize_strength(d.get("dureza_pared")), False),
                ("PresenciaAgua", self.sanitize_val(d.get("agua"), str), False),
                ("GeotecnicoID", self.resolve_geotecnico(d.get("geotecnico")), False),
                ("IntervaloComentario", "" if d.get("comentario") is None else str(d.get("comentario")), False),
                ("Proyecto", resolved_project, False),
                ("CampañaID", row_camp_id, False),
            )
            if is_new_est:
                for attr, val, _is_num in est_fields:
                    setattr(target, attr, val)
                has_mutations = True
            else:
                for attr, val, is_num in est_fields:
                    if set_if_changed(target, attr, val, numeric=is_num):
                        has_mutations = True

        # DELETE selectivo: solo los que el usuario quitó de la lista
        for lid, d in existing.items():
            if lid not in used_ids:
                self.db.delete(d)
                has_mutations = True
        if has_mutations:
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
        has_mutations = False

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
            is_new_plt = target is None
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

            plt_fields = (
                ("CodigoMuestra", (nro_muestra_str or f"M{idx_plt + 1}")[:30], False),
                ("CampañaID", campana_id, False),
                ("FechaEnsayo", fecha_ensayo, False),
                ("LitologiaID_1", l1_id, False),
                ("LitologiaID_2", l2_id, False),
                ("LitologiaID_3", l3_id, False),
                ("TipoEnsayoPLT_ID", _resolve_cache(self.ensayo_plt_cache, plt.get("tipo_de_ensayo")), False),
                ("DiametroID", _resolve_cache(self.diametro_cache, plt.get("diametro_taladro_nominacion")), False),
                ("TipoFracturaPLT_ID", _resolve_cache(self.fractura_plt_cache, plt.get("tipo_rotura_code")), False),
                ("DireccionID", _resolve_cache(self.direccion_ruptura_cache, plt.get("direccion_rotura_code")), False),
                ("ResistenciaISRM_ID", _resolve_cache(self.resistencia_isrm_cache, plt.get("isrm_indice_r")), False),
                ("NroMuestra", nro_muestra_str if nro_muestra_str else None, False),
                ("NroCaja", str(nro_caja_val) if nro_caja_val is not None else None, False),
                ("CorridaDesde_m", self.sanitize_val(plt.get("corrida_desde")), True),
                ("CorridaHasta_m", self.sanitize_val(plt.get("corrida_hasta")), True),
                ("From_m", self.sanitize_val(plt.get("from_m")), True),
                ("To_m", self.sanitize_val(plt.get("to_m")), True),
                ("LongCorrida_m", self.sanitize_val(plt.get("long_de_corrida_m")), True),
                ("CoordenadaEste", self.sanitize_val(plt.get("este_m")), True),
                ("CoordenadaNorte", self.sanitize_val(plt.get("norte_m")), True),
                ("Elevacion", self.sanitize_val(plt.get("elevacion_msnm")), True),
                ("LongMuestra_mm", self.sanitize_val(plt.get("long_de_muestra_mm")), True),
                ("Espesor_D_cm", d_cm_val, True),
                ("MuestraValidaLong", valida_long, False),
                ("FuerzaP_kN", self.sanitize_val(plt.get("p_instr_kn")), True),
                ("Is_MPa", self.sanitize_val(plt.get("is_mpa")), True),
                ("FactorCorr", self.sanitize_val(plt.get("fact_corr")), True),
                ("Is50_MPa", self.sanitize_val(plt.get("is_50_mpa")), True),
                ("UCS_MPa", self.sanitize_val(plt.get("ucs")), True),
                ("FactorK_ID", factor_k_id, False),
                ("TipoLitologico", self.sanitize_val(plt.get("tipo_litologico"), str), False),
                ("EjecutadoPor", self.sanitize_val(plt.get("ejecutadoPor"), str), False),
                ("Observaciones", self.sanitize_val(plt.get("observaciones"), str), False),
            )
            if is_new_plt:
                for attr, val, _is_num in plt_fields:
                    setattr(target, attr, val)
                has_mutations = True
            else:
                for attr, val, is_num in plt_fields:
                    if set_if_changed(target, attr, val, numeric=is_num):
                        has_mutations = True

        # DELETE selectivo: solo los ensayos que el usuario quitó de la lista
        for pid, p in existing.items():
            if pid not in used_ids:
                self.db.delete(p)
                has_mutations = True
        if has_mutations:
            self.db.flush()