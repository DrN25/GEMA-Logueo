import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Camera, Layers, Maximize2, X } from 'lucide-react';
import type { Discontinuidad } from '../../../types/taladro';
import { resolveLithologyStyleEntry } from '../../../utils/catalogData';
import { computeRunTelemetryMetrics } from '../../../utils/formulaEngine';
import { parseScalarState } from '../../../utils/numericCell';
import { CorridaStructuresListCard, formatDepth2 } from '../../shared/interactive';
import type { EstCorridaLike } from '../estUiHelpers';

export interface EstParentPhotoInfo {
  url: string;
  caption: string;
  pendingSync?: boolean;
}

interface EstParentPhotoCardProps {
  sondajeName: string;
  proyecto?: string;
  matchedRun: { corrida: EstCorridaLike; index: number } | null;
  discontinuidades?: Discontinuidad[];
  selectedDiscIndex?: number;
  photoInfo?: EstParentPhotoInfo;
  apiBase: string;
  darkMode?: boolean;
  /** 'stack' para carril lateral; 'fullscreen-grid' para grilla 2x2 sin scroll en pantalla completa. */
  layout?: 'stack' | 'fullscreen-grid';
  /** Tarjeta de detalle de estructura (ocupa cuadrante superior izquierdo en 'fullscreen-grid'). */
  telemetrySlot?: ReactNode;
  onOpenRunInLgg?: (corridaIndex: number) => void;
  onSelectDiscontinuidad?: (discIndex: number) => void;
}

type EnrichedEstCorrida = EstCorridaLike & {
  rec_m?: number | string;
  rqd_m?: number | string;
  rmr89Score?: number | 'ERR';
  rmr89Class?: string;
};

function getRunResistanceBadgeCls(resCode: string): string {
  const code = resCode.trim().toUpperCase();
  if (code === 'R0' || code === 'R1') return 'lgg-computed-red border';
  if (code === 'R2') return 'lgg-computed-orange border';
  if (code === 'R3') return 'lgg-computed-amber border';
  if (code === 'R4' || code === 'R5' || code === 'R6') return 'lgg-computed-emerald border';
  return 'lgg-item-surface text-slate-400 border';
}

function getPctMiniToneCls(pct: number | undefined): { cls: string; bar: string; tag: string } {
  if (pct === undefined || !Number.isFinite(pct)) {
    return {
      cls: 'lgg-item-surface text-slate-400 border',
      bar: 'bg-slate-400',
      tag: 'S/D',
    };
  }
  if (pct >= 90) {
    return { cls: 'lgg-computed-emerald border', bar: 'bg-emerald-500', tag: 'Excelente' };
  }
  if (pct >= 75) {
    return { cls: 'lgg-computed-cyan border', bar: 'bg-cyan-500', tag: 'Buena' };
  }
  if (pct >= 50) {
    return { cls: 'lgg-computed-amber border', bar: 'bg-amber-500', tag: 'Regular' };
  }
  if (pct >= 25) {
    return { cls: 'lgg-computed-orange border', bar: 'bg-orange-500', tag: 'Mala' };
  }
  return { cls: 'lgg-computed-red border', bar: 'bg-rose-500', tag: 'Muy Mala' };
}

function getRmrMiniToneCls(
  score: number | 'ERR' | undefined,
  rmrClass?: string
): { cls: string; tag: string } {
  if (score === undefined) {
    return { cls: 'lgg-item-surface text-slate-400 border', tag: rmrClass || '—' };
  }
  if (score === 'ERR' || !Number.isFinite(score)) {
    return { cls: 'lgg-computed-red border', tag: 'Error' };
  }
  if (score >= 81) return { cls: 'lgg-computed-emerald border', tag: rmrClass || 'Muy Buena' };
  if (score >= 61) return { cls: 'lgg-computed-cyan border', tag: rmrClass || 'Buena' };
  if (score >= 41) return { cls: 'lgg-computed-amber border', tag: rmrClass || 'Regular' };
  if (score >= 21) return { cls: 'lgg-computed-orange border', tag: rmrClass || 'Mala' };
  return { cls: 'lgg-computed-red border', tag: rmrClass || 'Muy Mala' };
}

function getRunMetricsFallback(corrida: EnrichedEstCorrida) {
  if (
    corrida.rec_pct !== undefined &&
    corrida.rqd_pct !== undefined &&
    corrida.rmr89Score !== undefined
  ) {
    return {
      recPct: corrida.rec_pct,
      rqdPct: corrida.rqd_pct,
      rmr89Score: corrida.rmr89Score,
      rmr89Class: corrida.rmr89Class,
    };
  }
  const metrics = computeRunTelemetryMetrics(corrida);
  return {
    recPct: corrida.rec_pct ?? metrics.rec_pct,
    rqdPct: corrida.rqd_pct ?? metrics.rqd_pct,
    rmr89Score: corrida.rmr89Score ?? metrics.rmr89Score,
    rmr89Class: corrida.rmr89Class ?? metrics.rmr89Class,
  };
}

/** Panel lateral o grilla 2x2 en pantalla completa con detalle, corrida LGG padre, estructuras y foto de caja. */
export default function EstParentPhotoCard({
  sondajeName,
  proyecto,
  matchedRun,
  discontinuidades = [],
  selectedDiscIndex = -1,
  photoInfo,
  apiBase,
  darkMode = true,
  layout = 'stack',
  telemetrySlot,
  onOpenRunInLgg,
  onSelectDiscontinuidad,
}: EstParentPhotoCardProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';
  const resolveImgUrl = (rawUrl: string) =>
    rawUrl.startsWith('http') || rawUrl.startsWith('blob:') || rawUrl.startsWith('data:')
      ? rawUrl
      : `${cleanBase}${rawUrl}`;

  const runTitle = matchedRun ? `Corrida LGG #${matchedRun.index + 1}` : 'Sin corrida LGG';
  const litoStyle = matchedRun
    ? resolveLithologyStyleEntry(matchedRun.corrida.lito1, proyecto)
    : undefined;

  const deNum = matchedRun ? Number(matchedRun.corrida.de) : NaN;
  const aNum = matchedRun ? Number(matchedRun.corrida.a) : NaN;
  const runLenNum =
    Number.isFinite(deNum) && Number.isFinite(aNum) && aNum > deNum ? aNum - deNum : NaN;
  const runLength = Number.isFinite(runLenNum) ? `${runLenNum.toFixed(2)} m` : '—';

  const runCorrida = matchedRun ? (matchedRun.corrida as EnrichedEstCorrida) : null;
  const runMetrics = runCorrida ? getRunMetricsFallback(runCorrida) : null;
  const recPct = runMetrics?.recPct;
  const rqdPct = runMetrics?.rqdPct;
  const rmr89Score = runMetrics?.rmr89Score;
  const rmr89Class = runMetrics?.rmr89Class;

  const recScalar = parseScalarState(runCorrida?.rec_m);
  const recMetersLabel =
    recScalar.status === 'VALID' && recScalar.value !== null
      ? `${recScalar.value.toFixed(2)} m`
      : recScalar.status === 'NO_DATA'
        ? 'S/I'
        : '—';

  const recTone = getPctMiniToneCls(recPct);
  const rqdTone = getPctMiniToneCls(rqdPct);
  const rmrTone = getRmrMiniToneCls(rmr89Score, rmr89Class);

  const sisterMatches = useMemo(() => {
    if (!matchedRun || !Number.isFinite(deNum) || !Number.isFinite(aNum)) return [];
    const out: { disc: Discontinuidad; index: number }[] = [];
    discontinuidades.forEach((disc, index) => {
      const st = parseScalarState(disc.profundidad);
      if (st.status !== 'VALID' || st.value === null) return;
      if (st.value >= deNum - 1e-4 && st.value <= aNum + 1e-4) {
        out.push({ disc, index });
      }
    });
    return out.sort((x, y) => Number(x.disc.profundidad) - Number(y.disc.profundidad));
  }, [matchedRun, deNum, aNum, discontinuidades]);

  const resCode = String(matchedRun?.corrida.resistencia ?? '').trim();
  const isFullscreenGrid = layout === 'fullscreen-grid';

  const runSummaryCard = (
    <section
      aria-label="Corrida LGG asociada"
      className={`lgg-subblock-surface w-full min-w-0 shrink-0 rounded-xl border overflow-hidden flex flex-col ${
        isFullscreenGrid ? 'h-full' : ''
      }`}
    >
      <div
        className="h-1 w-full shrink-0"
        style={{ backgroundColor: litoStyle?.bg || '#64748b' }}
      />

      <div className="p-2.5 flex flex-col justify-start gap-2 min-w-0 flex-1">
        {/* Cabecera alineada a 1 línea */}
        <div className="flex items-center justify-between gap-1.5 min-w-0 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5 min-w-0">
              <Layers size={14} className="text-cyan-400 shrink-0" />
              <span className="truncate">{runTitle}</span>
            </h4>
            {matchedRun && runLength !== '—' && (
              <span className="lgg-computed-cyan px-1.5 py-0.5 rounded border text-[10px] font-mono font-black tabular-nums whitespace-nowrap shrink-0">
                {runLength}
              </span>
            )}
          </div>
          {matchedRun && onOpenRunInLgg && (
            <button
              type="button"
              onClick={() => onOpenRunInLgg(matchedRun.index)}
              aria-label={`Ver corrida #${matchedRun.index + 1} en LGG`}
              title={`Abrir Corrida #${matchedRun.index + 1} en Logueo General (LGG)`}
              className="lgg-btn-cyan inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold cursor-pointer shrink-0 whitespace-nowrap transition-colors"
            >
              <span>Ver</span>
              <ArrowUpRight size={11} />
            </button>
          )}
        </div>

        {matchedRun ? (
          <div className="flex flex-col gap-2 min-w-0 flex-1">
            {/* Bloque compacto de tramo, resistencia, geólogo y litología */}
            <div className="lgg-item-surface rounded-lg border px-2.5 py-2 space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-1.5 tabular-nums min-w-0">
                <span className="font-mono text-xs font-black text-slate-100 truncate">
                  {formatDepth2(matchedRun.corrida.de)} → {formatDepth2(matchedRun.corrida.a)} m
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {matchedRun.corrida.geologo && isFullscreenGrid && (
                    <span className="lgg-computed-cyan px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border">
                      {matchedRun.corrida.geologo}
                    </span>
                  )}
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-black shrink-0 ${getRunResistanceBadgeCls(
                      resCode
                    )}`}
                  >
                    {resCode === '-1' ? 'S/I' : resCode || '—'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`inline-block w-3 h-3 rounded-sm border shrink-0 ${
                    darkMode ? 'border-white/25' : 'border-black/25'
                  }`}
                  style={{ backgroundColor: litoStyle?.bg || '#94a3b8' }}
                />
                <span className="text-xs font-bold text-slate-100 truncate">
                  {matchedRun.corrida.lito1 || 'Sin litología'}
                </span>
                {[matchedRun.corrida.lito2, matchedRun.corrida.lito3].filter(
                  (v) => v && v !== '-1'
                ).length > 0 && (
                  <span className="text-xs text-slate-400 truncate">
                    ·{' '}
                    {[matchedRun.corrida.lito2, matchedRun.corrida.lito3]
                      .filter((v) => v && v !== '-1')
                      .join(' / ')}
                  </span>
                )}
              </div>
            </div>

            {isFullscreenGrid ? (
              <div className="grid grid-cols-3 gap-2 tabular-nums flex-1 items-stretch">
                <div
                  className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1 min-w-0 ${recTone.cls}`}
                >
                  <span className="block text-[11px] font-bold opacity-85 leading-none">
                    Rec.
                  </span>
                  <span className="block text-base font-black leading-tight truncate">
                    {recPct !== undefined ? `${recPct}%` : '—'}
                  </span>
                  <div className="space-y-1">
                    <div
                      className={`h-1 w-full rounded-full overflow-hidden ${
                        darkMode ? 'bg-white/10' : 'bg-black/10'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full ${recTone.bar}`}
                        style={{
                          width: `${
                            recPct !== undefined ? Math.max(0, Math.min(100, recPct)) : 0
                          }%`,
                        }}
                      />
                    </div>
                    <span className="block text-[11px] font-mono font-bold leading-none truncate">
                      {recMetersLabel}
                    </span>
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1 min-w-0 ${rqdTone.cls}`}
                >
                  <span className="block text-[11px] font-bold opacity-85 leading-none">
                    RQD
                  </span>
                  <span className="block text-base font-black leading-tight truncate">
                    {rqdPct !== undefined ? `${rqdPct}%` : '—'}
                  </span>
                  <span className="block text-[11px] font-bold leading-none truncate">
                    {rqdTone.tag}
                  </span>
                </div>

                <div
                  className={`rounded-xl border px-2.5 py-2 flex flex-col justify-between gap-1 min-w-0 ${rmrTone.cls}`}
                >
                  <span className="block text-[11px] font-bold opacity-85 leading-none">
                    RMR &apos;89
                  </span>
                  <span className="block text-base font-black leading-tight truncate">
                    {rmr89Score ?? '—'}
                  </span>
                  <span className="block text-[11px] font-bold leading-none truncate">
                    {rmrTone.tag}
                  </span>
                </div>
              </div>
            ) : (
              <div className="est-run-metrics-grid tabular-nums">
                <div className="lgg-computed-cyan rounded-lg border px-2 py-1.5 text-center min-w-0 overflow-hidden">
                  <span className="block text-[10px] font-bold opacity-80 leading-tight truncate">
                    Tramo
                  </span>
                  <span className="block text-xs font-black font-mono leading-tight mt-0.5 truncate">
                    {runLength}
                  </span>
                </div>
                <div
                  className={`rounded-lg border px-2 py-1.5 text-center min-w-0 overflow-hidden ${recTone.cls}`}
                >
                  <span className="block text-[10px] font-bold opacity-80 leading-tight truncate">
                    Rec. %
                  </span>
                  <span className="block text-xs font-black font-mono leading-tight mt-0.5 truncate">
                    {recPct !== undefined ? `${recPct}%` : '—'}
                  </span>
                </div>
                <div
                  className={`rounded-lg border px-2 py-1.5 text-center min-w-0 overflow-hidden ${rqdTone.cls}`}
                >
                  <span className="block text-[10px] font-bold opacity-80 leading-tight truncate">
                    RQD %
                  </span>
                  <span className="block text-xs font-black font-mono leading-tight mt-0.5 truncate">
                    {rqdPct !== undefined ? `${rqdPct}%` : '—'}
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-navy-800 p-3 text-center">
            <p className="text-xs text-slate-400">
              Asigna una profundidad dentro de una corrida LGG para ver su contexto.
            </p>
          </div>
        )}
      </div>
    </section>
  );

  const structuresListCard = (
    <CorridaStructuresListCard
      title={matchedRun ? `Estructuras (#${matchedRun.index + 1})` : 'Estructuras'}
      ariaLabel={
        matchedRun
          ? `Estructuras en la corrida #${matchedRun.index + 1}`
          : 'Estructuras en la corrida'
      }
      emptyText={
        matchedRun
          ? `Sin estructuras en [${formatDepth2(matchedRun.corrida.de)} – ${formatDepth2(matchedRun.corrida.a)} m].`
          : 'Asigna profundidad dentro de una corrida LGG.'
      }
      matches={sisterMatches}
      highlightedDiscIdx={selectedDiscIndex >= 0 ? selectedDiscIndex : null}
      showStructureNumber
      activeBadgeLabel="Actual"
      actionLabel="Ver"
      actionTitle="Cambiar a esta estructura dentro de la corrida"
      className={isFullscreenGrid ? 'h-full' : ''}
      listMaxHeightClass={isFullscreenGrid ? 'max-h-[175px]' : 'max-h-44'}
      onSelectStructure={onSelectDiscontinuidad}
    />
  );

  const photoCard = (
    <section
      aria-label="Fotografía de caja de testigo"
      className={`lgg-subblock-surface w-full min-w-0 shrink-0 overflow-hidden rounded-xl border p-2.5 flex flex-col gap-2 ${
        isFullscreenGrid ? 'h-full' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 min-w-0 shrink-0">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-1.5 min-w-0">
          <Camera size={14} className="text-cyan-400 shrink-0" />
          <span className="truncate">Foto de Caja (LGG)</span>
        </h4>
        {photoInfo?.pendingSync && (
          <span className="text-[11px] text-amber-400 font-semibold shrink-0">
            Borrador local
          </span>
        )}
      </div>

      {photoInfo ? (
        <div className="space-y-1.5 min-w-0 flex-1 flex flex-col justify-center">
          <div className="relative aspect-video rounded-lg overflow-hidden border border-navy-800 bg-navy-950 group">
            <img
              src={resolveImgUrl(photoInfo.url)}
              alt={photoInfo.caption || runTitle}
              className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.03]"
              onClick={() => setLightboxOpen(true)}
            />
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Ampliar fotografía de caja"
              title="Ampliar fotografía"
              className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/75 text-white hover:bg-black/90 border border-white/25 backdrop-blur-xs shadow-md transition-colors cursor-pointer"
            >
              <Maximize2 size={13} />
            </button>
          </div>
          {photoInfo.caption && (
            <p className="text-xs text-slate-300 font-medium truncate">{photoInfo.caption}</p>
          )}
        </div>
      ) : (
        <div
          className={`lgg-input-surface w-full rounded-lg border-2 border-dashed border-navy-700 flex flex-col items-center justify-center gap-1 text-slate-400 text-center px-3 ${
            isFullscreenGrid ? 'flex-1 min-h-[120px]' : 'aspect-[16/7]'
          }`}
        >
          <Camera size={18} />
          <span className="text-xs font-bold">
            {matchedRun ? 'No se registró foto a esta corrida' : 'Sin corrida LGG asignada'}
          </span>
        </div>
      )}

      {lightboxOpen && photoInfo && createPortal(
        <div
          className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="bg-navy-900 border border-navy-700 rounded-2xl max-w-5xl w-full p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-navy-800 pb-2">
              <p className="text-sm font-bold text-slate-100">
                {sondajeName} · {runTitle} {photoInfo.caption ? `— ${photoInfo.caption}` : ''}
              </p>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Cerrar vista ampliada"
                className="p-1.5 rounded-lg border border-navy-800 bg-navy-950 text-slate-300 hover:text-red-500 hover:border-red-500/40 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <img
              src={resolveImgUrl(photoInfo.url)}
              alt={photoInfo.caption || runTitle}
              className="w-full h-auto max-h-[80vh] object-contain mx-auto rounded-lg"
            />
          </div>
        </div>,
        document.body
      )}
    </section>
  );

  if (isFullscreenGrid) {
    return (
      <div className="w-full min-w-0 grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch content-start">
        {telemetrySlot && <div className="min-w-0 flex flex-col">{telemetrySlot}</div>}
        <div className="min-w-0 flex flex-col">{structuresListCard}</div>
        <div className="min-w-0 flex flex-col">{runSummaryCard}</div>
        <div className="min-w-0 flex flex-col">{photoCard}</div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 flex flex-col gap-2.5 pb-1">
      {runSummaryCard}
      {matchedRun && structuresListCard}
      {photoCard}
    </div>
  );
}
