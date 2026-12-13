import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X, Loader2, AlertTriangle } from 'lucide-react';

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
  };
  sec01: {
    rows: { identificacion: string; dato: string; fuente: string }[];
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
      className="bg-white text-[#243848] border border-[#CBD5E1] shadow-md rounded-sm px-7 py-6 sm:px-10 sm:py-8 space-y-4"
      style={{ fontFamily: 'Calibri, "Segoe UI", Arial, sans-serif' }}
    >
      <header className="flex items-center justify-between text-xs text-[#586B7A] pb-1 border-b border-[#E2E8F0]">
        <span>{meta.header_text}</span>
        <span className="font-semibold">{meta.codigo}</span>
      </header>

      <div className="space-y-3">{children}</div>

      <footer className="flex justify-end text-xs text-[#586B7A] pt-2 border-t border-[#E2E8F0]">
        <span>
          {meta.footer_prefix} &nbsp;|&nbsp; Página {pageNumber}
        </span>
      </footer>
    </article>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[19px] font-bold text-[#173B55] border-b border-[#173B55] pb-1 pt-1 leading-tight">
      {children}
    </h2>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[13px] font-bold text-[#173B55] pt-2 leading-snug">{children}</h3>;
}

function ReportTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[12px] text-[#243848]">
        <thead>
          <tr className="bg-[#173B55] text-white text-left">
            {headers.map((h, i) => (
              <th key={i} className="px-2.5 py-1.5 font-bold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-[#EEF4F6]' : 'bg-white'}>
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-2.5 py-1.5 align-middle">
                  {cell}
                </td>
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
  return (
    <figure className="space-y-1.5 pt-1">
      <div className="relative group bg-white border border-[#E2E8F0] rounded p-1.5">
        <img src={src} alt={alt} className="w-full h-auto block mx-auto" />
        <button
          type="button"
          onClick={() => onExpand({ src, caption })}
          title="Ver gráfico en pantalla completa"
          aria-label="Ver gráfico en pantalla completa"
          className="no-print absolute top-2 right-2 p-1.5 rounded-lg bg-[#173B55]/85 hover:bg-[#173B55] text-white opacity-80 group-hover:opacity-100 transition-opacity cursor-pointer shadow"
        >
          <Maximize2 size={14} />
        </button>
      </div>
      <figcaption className="text-[11px] font-semibold text-[#586B7A] leading-snug">
        {caption}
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

  return (
    <div className="space-y-6 py-1 relative">
      {loading && (
        <div className="no-print sticky top-2 z-20 flex items-center gap-2 bg-[#173B55] text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-md w-fit ml-auto">
          <Loader2 size={13} className="animate-spin" />
          <span>Actualizando informe...</span>
        </div>
      )}

      {/* Página 1: Portada + 01 Datos generales */}
      <ReportPageSheet pageNumber={1} meta={meta}>
        <div className="border-b-2 border-[#4F81BD] pb-2">
          <h1 className="text-[24px] font-bold text-[#173B55] leading-tight">{meta.codigo}</h1>
        </div>
        <p className="text-[13px] font-bold text-[#243848]">{meta.titulo_documento}</p>
        <p className="text-[12px] text-[#586B7A] pb-1">{meta.subtitulo_portada}</p>

        <SectionHeading>01 &nbsp;Datos generales del sondaje</SectionHeading>
        <ReportTable
          headers={['Identificación', 'Dato', 'Fuente']}
          rows={sec01.rows.map((r) => [r.identificacion, r.dato, r.fuente])}
        />

        <SubHeading>Trayectoria y ubicación del sondaje</SubHeading>
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec01.trajectory_note}</p>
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
        <p className="text-[11px] font-semibold text-[#586B7A] leading-snug">{sec01.fuente_caption}</p>
      </ReportPageSheet>

      {/* Página 2: 02 Registros estructurales */}
      <ReportPageSheet pageNumber={2} meta={meta}>
        <SectionHeading>02 &nbsp;Registros estructurales</SectionHeading>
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
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec02.resumen_texto}</p>
        <FigureBlock
          src={figures.fig1}
          alt="Figura 1. Registros estructurales por profundidad"
          caption={sec02.fig1_caption}
          onExpand={setExpandedImg}
        />
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec02.conteos_lgg_texto}</p>
      </ReportPageSheet>

      {/* Página 3: 03 Caracterización de discontinuidades */}
      <ReportPageSheet pageNumber={3} meta={meta}>
        <SectionHeading>03 &nbsp;Caracterización de discontinuidades</SectionHeading>
        <SubHeading>3.1 Orientación registrada</SubHeading>
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec03.orientacion_texto}</p>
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
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec03.condicion_nota}</p>

        <SubHeading>3.3 Análisis estructural a completar</SubHeading>
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec03.analisis_completar_texto}</p>
      </ReportPageSheet>

      {/* Página 4: 04 Logueo geológico y geotécnico */}
      <ReportPageSheet pageNumber={4} meta={meta}>
        <SectionHeading>04 &nbsp;Logueo geológico y geotécnico</SectionHeading>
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
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec04.dom_texto}</p>
        <p className="text-[11px] font-semibold text-[#586B7A] leading-snug">{sec04.formulas_caption}</p>
      </ReportPageSheet>

      {/* Página 5: 05 Clasificación geomecánica */}
      <ReportPageSheet pageNumber={5} meta={meta}>
        <SectionHeading>05 &nbsp;Clasificación geomecánica</SectionHeading>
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
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec05.priority_summary}</p>
        <p className="text-[11px] font-semibold text-[#586B7A] leading-snug">{sec05.rmr_caption}</p>
      </ReportPageSheet>

      {/* Página 6: 06 Ensayos, QA/QC y conclusiones */}
      <ReportPageSheet pageNumber={6} meta={meta}>
        <SectionHeading>06 &nbsp;Ensayos, QA/QC y conclusiones</SectionHeading>
        <SubHeading>6.1 Ensayos asociados al sondaje</SubHeading>
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec06.ensayos_intro}</p>
        {sec06.plt_rows.length > 0 && (
          <ReportTable
            headers={['Muestra', 'Tramo (m)', 'Lito', 'Is(50) (MPa)', 'UCS (MPa)', 'ISRM', 'Rotura']}
            rows={sec06.plt_rows.map((r) => [
              r.muestra,
              r.tramo,
              r.lito,
              r.is50,
              r.ucs,
              r.isrm,
              r.rotura,
            ])}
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
        <p className="text-[12.5px] leading-relaxed text-[#243848]">{sec06.conclusion_text}</p>
        <p className="text-[11px] font-semibold text-[#586B7A] leading-snug">{sec06.anexos_caption}</p>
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
                <p className="text-sm font-bold text-[#173B55]">{expandedImg.caption}</p>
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
