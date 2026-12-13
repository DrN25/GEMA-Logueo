import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X, Loader2, AlertTriangle } from 'lucide-react';
import gemaLogo from '../../assets/gema-report-logo.png';
import './individualReport.css';

export interface IndividualReportData {
  meta: {
    codigo: string;
    proyecto: string;
    campana: string;
    campana_year: string;
    titulo_documento: string;
    subtitulo_portada: string;
    header_text: string;
    footer_prefix: string;
    fecha_emision?: string;
  };
  sec01: {
    rows: { identificacion: string; dato: string; fuente: string }[];
    ficha_rows?: { identificacion: string; dato: string }[];
    trajectory_points: {
      depth: number;
      azimuth: number;
      dip: number;
      este: number;
      norte: number;
      cota: number;
    }[];
    trajectory_note: string;
    fuente_caption: string;
  };
  sec02: {
    kpis: {
      corridas_lgg: number;
      registros_est: number;
      tipos_informados: number;
      dip_azimuth_rango: string;
    };
    tipo_paired_rows: {
      left: { tipo: string; count: number | string; pct_str: string };
      right: { tipo: string; count: number | string; pct_str: string };
    }[];
    resumen_texto: string;
    fig1_caption: string;
    conteos_lgg_texto: string;
  };
  sec03: {
    orientacion_texto: string;
    fig2_caption: string;
    condicion_rows: { parametro: string; distribucion: string }[];
    condicion_nota: string;
    analisis_completar_texto: string;
  };
  sec04: {
    kpis: {
      longitud_logueada: string;
      recuperacion_ponderada: string;
      rqd_ponderado: string;
      roca_fracturada: string;
    };
    fig3_caption: string;
    lito_res_paired_rows: { lito: string; lito_m: string; resistencia: string; res_m: string }[];
    dom_texto: string;
    formulas_caption: string;
  };
  sec05: {
    summary_rows: { clasificacion: string; rango: string; promedio: string }[];
    fig4_caption: string;
    quality_rows: { calidad: string; rmr76_str: string; rmr89_str: string }[];
    priority_rows: { desde: string; hasta: string; rmr_rango: string }[];
    priority_summary: string;
    rmr_caption: string;
  };
  sec06: {
    plt_count: number;
    plt_rows: {
      muestra: string;
      tramo: string;
      lito: string;
      is50: string;
      ucs: string;
      isrm: string;
      rotura: string;
    }[];
    ensayos_intro: string;
    ensayos_pendientes_rows: { ensayo: string; resultados: string }[];
    qaqc_rows: { verificacion: string; resultado: string }[];
    conclusion_text: string;
    anexos_caption: string;
  };
}

export interface IndividualReportFigures {
  fig1: string;
  fig2: string;
  fig3: string;
  fig4: string;
}

interface IndividualDrillholeReportProps {
  report: IndividualReportData | null;
  figures: IndividualReportFigures | null;
  loading: boolean;
  error: string | null;
}

const TOTAL_PAGES = 6;

function ReportPageSheet({
  pageNumber,
  meta,
  children,
}: {
  pageNumber: number;
  meta: IndividualReportData['meta'];
  children: React.ReactNode;
}) {
  return (
    <article
      className={`hoja ${pageNumber === 1 ? 'hoja-portada' : ''}`}
      aria-label={`${meta.codigo} — Página ${pageNumber} de ${TOTAL_PAGES}`}
    >
      {pageNumber > 1 && (
        <header className="hoja-cabecera">
          <span>{meta.header_text}</span>
        </header>
      )}
      <div className="contenido">{children}</div>
      <footer className="hoja-pie">
        <span>{meta.footer_prefix}</span>
        <span>
          Página {pageNumber} de {TOTAL_PAGES}
        </span>
      </footer>
    </article>
  );
}

function SectionTitle({ num, title }: { num: string; title: string }) {
  return (
    <h2 className="seccion-titulo">
      <span className="seccion-barra-principal">
        <span>{num}.</span>
        <span>{title}</span>
      </span>
      <span className="seccion-barra-ext" aria-hidden="true" />
    </h2>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="subtitulo">{children}</h3>;
}

function PairsTable({ items }: { items: { label: string; value: string; hint?: string }[] }) {
  const rows: [(typeof items)[number], (typeof items)[number] | undefined][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push([items[i], items[i + 1]]);

  const cells = (item?: (typeof items)[number]) => {
    if (!item) return [<td key="l" className="etq" />, <td key="v" className="val" />];
    const pending = item.value.toLowerCase().includes('pendiente');
    return [
      <td key="l" className="etq">{item.label}</td>,
      <td key="v" className={`val ${pending ? 'valor-pendiente' : ''}`} title={item.hint}>{item.value}</td>,
    ];
  };

  return (
    <div className="tabla-wrap">
      <table className="tabla-tecnica tabla-ficha">
        <tbody>
          {rows.map(([a, b], idx) => (
            <tr key={idx}>
              {cells(a)}
              {cells(b)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReportTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="tabla-wrap">
      <table className="tabla-tecnica">
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {row.map((cell, cIdx) => (
                <td key={cIdx}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FigureBlock({
  src,
  alt,
  caption,
  onExpand,
}: {
  src: string;
  alt: string;
  caption: string;
  onExpand: (img: { src: string; caption: string }) => void;
}) {
  const match = caption.match(/^(Figura\s+\d+\.)\s*([\s\S]*)$/);
  return (
    <figure className="figura">
      <img src={src} alt={alt} />
      <button
        type="button"
        className="btn-ampliar no-print"
        onClick={() => onExpand({ src, caption })}
        title="Ver figura en pantalla completa"
        aria-label="Ver figura en pantalla completa"
      >
        <Maximize2 size={14} />
      </button>
      <figcaption className="figura-pie">
        {match ? (
          <>
            <strong>{match[1]}</strong> {match[2]}
          </>
        ) : (
          caption
        )}
      </figcaption>
    </figure>
  );
}

export default function IndividualDrillholeReport({
  report,
  figures,
  loading,
  error,
}: IndividualDrillholeReportProps) {
  const [expandedImg, setExpandedImg] = useState<{ src: string; caption: string } | null>(null);

  useEffect(() => {
    if (!expandedImg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedImg(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedImg]);

  if (loading && !report) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
        <Loader2 size={28} className="animate-spin text-cyan-600" />
        <p className="text-sm font-semibold">Generando informe técnico y gráficos geomecánicos...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-xl border border-red-300 bg-red-50 text-red-800 flex items-start gap-3">
        <AlertTriangle size={20} className="shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-bold">No se pudo generar la vista previa del informe individual</p>
          <p className="text-xs">{error}</p>
        </div>
      </div>
    );
  }

  if (!report || !figures) return null;

  const { meta, sec01, sec02, sec03, sec04, sec05, sec06 } = report;
  const fichaItems = (
    sec01.ficha_rows && sec01.ficha_rows.length > 0
      ? sec01.ficha_rows.map((r) => ({ label: r.identificacion, value: r.dato }))
      : sec01.rows.map((r) => ({ label: r.identificacion, value: r.dato, hint: `Fuente: ${r.fuente}` }))
  );

  return (
    <div className="logueo-reporte-a4 py-1 relative">
      {loading && (
        <div className="chip-actualizando no-print">
          <Loader2 size={13} className="animate-spin" />
          <span>Actualizando informe...</span>
        </div>
      )}

      {/* Hoja 1: Carátula institucional 4x4 + 1. Datos generales del sondaje */}
      <ReportPageSheet pageNumber={1} meta={meta}>
        <table className="portada-tabla" aria-label="Encabezado técnico del informe">
          <tbody>
            <tr>
              <td rowSpan={4} className="portada-logo-celda">
                <img src={gemaLogo} alt="Logo GEMA" className="portada-logo" />
              </td>
              <td rowSpan={4} className="portada-centro">
                <p className="portada-etiqueta">{meta.titulo_documento}</p>
                <h1 className="portada-sondaje">Sondaje {meta.codigo}</h1>
                <p className="portada-sub">{meta.subtitulo_portada}</p>
              </td>
              <td className="portada-meta-etq">Versión</td>
              <td className="portada-meta-val">01</td>
            </tr>
            <tr>
              <td className="portada-meta-etq">Código</td>
              <td className="portada-meta-val">{meta.codigo}</td>
            </tr>
            <tr>
              <td className="portada-meta-etq">Estado</td>
              <td className="portada-meta-val">Preliminar</td>
            </tr>
            <tr>
              <td className="portada-meta-etq">Fecha</td>
              <td className="portada-meta-val">{meta.fecha_emision || '—'}</td>
            </tr>
          </tbody>
        </table>

        <section className="seccion">
          <SectionTitle num="1" title="DATOS GENERALES DEL SONDAJE" />
          <PairsTable items={fichaItems} />

          <SubHeading>1.1 Trayectoria y ubicación del sondaje</SubHeading>
          <p className="parrafo">{sec01.trajectory_note}</p>
          {sec01.trajectory_points.length > 0 && (
            <ReportTable
              headers={['Prof. (m)', 'Azimut (°)', 'Inclinación (°)', 'Este (m)', 'Norte (m)', 'Cota (m)']}
              rows={sec01.trajectory_points.slice(0, 8).map((p) => [
                p.depth.toFixed(2),
                p.azimuth.toFixed(1),
                p.dip.toFixed(1),
                p.este.toFixed(2),
                p.norte.toFixed(2),
                p.cota.toFixed(2),
              ])}
            />
          )}
          <p className="pie-nota">{sec01.fuente_caption}</p>
        </section>
      </ReportPageSheet>

      {/* Hoja 2: 2. Registros estructurales */}
      <ReportPageSheet pageNumber={2} meta={meta}>
        <section className="seccion">
          <SectionTitle num="2" title="REGISTROS ESTRUCTURALES" />
          <ReportTable
            headers={['Corridas LGG', 'Registros LG EST', 'Tipos informados', 'Dip y Azimuth en rango']}
            rows={[
              [
                sec02.kpis.corridas_lgg,
                sec02.kpis.registros_est,
                sec02.kpis.tipos_informados,
                sec02.kpis.dip_azimuth_rango,
              ],
            ]}
          />
          <ReportTable
            headers={['Tipo', 'N° registros', '% total', 'Tipo', 'N° registros', '% total']}
            rows={sec02.tipo_paired_rows.map((p) => [
              p.left.tipo,
              p.left.count,
              p.left.pct_str,
              p.right.tipo,
              p.right.count,
              p.right.pct_str,
            ])}
          />
          <p className="parrafo">{sec02.resumen_texto}</p>
          <FigureBlock
            src={figures.fig1}
            alt="Figura 1. Registros estructurales por profundidad"
            caption={sec02.fig1_caption}
            onExpand={setExpandedImg}
          />
          <p className="parrafo">{sec02.conteos_lgg_texto}</p>
        </section>
      </ReportPageSheet>

      {/* Hoja 3: 3. Caracterización de discontinuidades */}
      <ReportPageSheet pageNumber={3} meta={meta}>
        <section className="seccion">
          <SectionTitle num="3" title="CARACTERIZACIÓN DE DISCONTINUIDADES" />
          <SubHeading>3.1 Orientación registrada</SubHeading>
          <p className="parrafo">{sec03.orientacion_texto}</p>
          <FigureBlock
            src={figures.fig2}
            alt="Figura 2. Pares Dip-Azimuth e intemperismo estructural"
            caption={sec03.fig2_caption}
            onExpand={setExpandedImg}
          />

          <SubHeading>3.2 Condición de las discontinuidades</SubHeading>
          <ReportTable
            headers={['Parámetro (LG EST)', 'Distribución de códigos más frecuentes']}
            rows={sec03.condicion_rows.map((r) => [r.parametro, r.distribucion])}
          />
          <p className="parrafo">{sec03.condicion_nota}</p>

          <SubHeading>3.3 Análisis estructural a completar</SubHeading>
          <p className="parrafo">{sec03.analisis_completar_texto}</p>
        </section>
      </ReportPageSheet>

      {/* Hoja 4: 4. Logueo geológico y geotécnico */}
      <ReportPageSheet pageNumber={4} meta={meta}>
        <section className="seccion">
          <SectionTitle num="4" title="LOGUEO GEOLÓGICO Y GEOTÉCNICO" />
          <ReportTable
            headers={['Longitud logueada', 'Recuperación ponderada', 'RQD ponderado', 'Roca fracturada']}
            rows={[
              [
                sec04.kpis.longitud_logueada,
                sec04.kpis.recuperacion_ponderada,
                sec04.kpis.rqd_ponderado,
                sec04.kpis.roca_fracturada,
              ],
            ]}
          />
          <FigureBlock
            src={figures.fig3}
            alt="Figura 3. Perfil LGG por profundidad"
            caption={sec04.fig3_caption}
            onExpand={setExpandedImg}
          />

          <SubHeading>4.1 Litología principal y resistencia de campo</SubHeading>
          <ReportTable
            headers={['LITO 1', 'Longitud (m)', 'Resistencia ISRM', 'Longitud (m)']}
            rows={sec04.lito_res_paired_rows.map((r) => [r.lito, r.lito_m, r.resistencia, r.res_m])}
          />
          <p className="parrafo">{sec04.dom_texto}</p>
          <p className="pie-nota">{sec04.formulas_caption}</p>
        </section>
      </ReportPageSheet>

      {/* Hoja 5: 5. Clasificación geomecánica */}
      <ReportPageSheet pageNumber={5} meta={meta}>
        <section className="seccion">
          <SectionTitle num="5" title="CLASIFICACIÓN GEOMECÁNICA" />
          <ReportTable
            headers={['Clasificación', 'Rango registrado', 'Promedio ponderado']}
            rows={sec05.summary_rows.map((r) => [r.clasificacion, r.rango, r.promedio])}
          />
          <FigureBlock
            src={figures.fig4}
            alt="Figura 4. Longitudes por calidad RMR"
            caption={sec05.fig4_caption}
            onExpand={setExpandedImg}
          />

          <SubHeading>5.1 Calidad del macizo rocoso</SubHeading>
          <ReportTable
            headers={['Calidad', 'RMR 1976 (m)', 'RMR 1989 (m)']}
            rows={sec05.quality_rows.map((r) => [r.calidad, r.rmr76_str, r.rmr89_str])}
          />

          <SubHeading>5.2 Tramos prioritarios: RMR 1989 ≤ 40</SubHeading>
          {sec05.priority_rows.length > 0 && (
            <ReportTable
              headers={['Desde (m)', 'Hasta (m)', 'RMR 1989 mín.–máx.']}
              rows={sec05.priority_rows.map((r) => [r.desde, r.hasta, r.rmr_rango])}
            />
          )}
          <p className="parrafo">{sec05.priority_summary}</p>
          <p className="pie-nota">{sec05.rmr_caption}</p>
        </section>
      </ReportPageSheet>

      {/* Hoja 6: 6. Ensayos, QA/QC, conclusiones y firmas */}
      <ReportPageSheet pageNumber={6} meta={meta}>
        <section className="seccion">
          <SectionTitle num="6" title="ENSAYOS, QA/QC Y CONCLUSIONES" />
          <SubHeading>6.1 Ensayos asociados al sondaje</SubHeading>
          <p className="parrafo">{sec06.ensayos_intro}</p>
          {sec06.plt_rows.length > 0 && (
            <ReportTable
              headers={['Muestra', 'Tramo (m)', 'Lito', 'Is(50) (MPa)', 'UCS (MPa)', 'ISRM', 'Rotura']}
              rows={sec06.plt_rows.map((r) => [r.muestra, r.tramo, r.lito, r.is50, r.ucs, r.isrm, r.rotura])}
            />
          )}
          <ReportTable
            headers={['Ensayo', 'Resultados a vincular']}
            rows={sec06.ensayos_pendientes_rows.map((r) => [r.ensayo, r.resultados])}
          />

          <SubHeading>6.2 Control de calidad de registros</SubHeading>
          <ReportTable
            headers={['Verificación', 'Resultado']}
            rows={sec06.qaqc_rows.map((r) => [r.verificacion, r.resultado])}
          />

          <SubHeading>6.3 Conclusión técnica preliminar</SubHeading>
          <p className="parrafo">{sec06.conclusion_text}</p>
          <p className="pie-nota">{sec06.anexos_caption}</p>

          <div className="firmas" role="group" aria-label="Firmas técnicas">
            <div className="firma">
              <strong>Elaborado por</strong>
              <div className="firma-linea" aria-hidden="true" />
              <span>Firma</span>
              <span>Responsable de logueo geotécnico</span>
            </div>
            <div className="firma">
              <strong>Revisado por</strong>
              <div className="firma-linea" aria-hidden="true" />
              <span>Firma</span>
              <span>Supervisión geomecánica</span>
            </div>
          </div>
        </section>
      </ReportPageSheet>

      {expandedImg && (() => {
        const imgLightbox = (
          <div
            className="fixed inset-0 z-[130] bg-slate-900/75 dark:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
            onClick={() => setExpandedImg(null)}
          >
            <div
              className="bg-white rounded-xl max-w-6xl w-full p-4 sm:p-6 shadow-2xl space-y-3 border border-[#E2E8F0]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] pb-2">
                <p className="text-sm font-bold text-[#1a1a1a]">{expandedImg.caption}</p>
                <button
                  type="button"
                  onClick={() => setExpandedImg(null)}
                  aria-label="Cerrar vista ampliada"
                  className="p-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <img src={expandedImg.src} alt={expandedImg.caption} className="w-full h-auto max-h-[80vh] object-contain mx-auto" />
            </div>
          </div>
        );
        return typeof document !== 'undefined' ? createPortal(imgLightbox, document.body) : imgLightbox;
      })()}
    </div>
  );
}
