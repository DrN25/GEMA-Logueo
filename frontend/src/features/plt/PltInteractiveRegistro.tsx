import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  CircleDashed,
  Compass,
  Copy,
  Download,
  FlaskConical,
  GripVertical,
  Hammer,
  Info,
  Layers3,
  Lock,
  Pickaxe,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { FormulaTooltipTrigger } from '../../components/common/FormulaTooltip';
import {
  FOCUS_GRID_CELL_EVENT,
  type FocusCellEventDetail,
} from '../../components/common/grid/types';
import type { Collar, EnsayoPlt } from '../../types/taladro';
import type { ValidationAlert } from '../../types/validation';
import GeologoCombobox from '../shared/interactive/GeologoCombobox';
import { PltLithoBadge, PltUnitBadge, getLithoAccentColor } from './PltLithoBadge';
import PltLithologySelector from './PltLithologySelector';
import PltNumericField from './PltNumericField';
import PltTaladroPicker from './PltTaladroPicker';
import { fetchTaladroPicker, type PltTaladroPickerItem } from './pltApi';
import {
  ISRM_PALETTE,
  PLT_DIAMETER_OPTIONS,
  PLT_DIRECTION_OPTIONS,
  PLT_ROTURE_OPTIONS,
  PLT_TEST_TYPE_OPTIONS,
  applyPltRowFormulas,
  formatSampleCode,
  getIsrmDenom,
  getPltFieldLimits,
  getPltMaxDrillDepth,
  isPltSpecimenBlank,
  normalizePltFecha,
  resolveMatchedLggCorridaForPlt,
  safeNumOrNull,
  safePositiveNum,
  sanitizePltDecimal,
  type ApplyPltFormulasOptions,
} from './pltFormulas';

interface PltInteractiveRegistroProps {
  apiBase: string;
  activeTaladroName: string;
  pickerTaladros?: PltTaladroPickerItem[];
  pickerLoading?: boolean;
  collar: Collar | null | undefined;
  corridas: any[];
  ensayosPlt: EnsayoPlt[];
  alerts?: ValidationAlert[];
  darkMode?: boolean;
  selectedRowIndex: number | null;
  onSelectRow: (index: number | null) => void;
  onOpenTaladro: (taladro: string) => void;
  onPatchRow: (
    rowIdx: number,
    patch: Partial<EnsayoPlt>,
    options?: ApplyPltFormulasOptions
  ) => void;
  onPatchBatch: (
    patch: Partial<EnsayoPlt>,
    options?: ApplyPltFormulasOptions
  ) => void;
  onReorderRows: (fromIdx: number, toIdx: number) => void;
  onAddSpecimenFromCorrida: (corrida?: any) => void;
  onDeleteRow: (rowIdx: number) => void;
  onSwitchToTable: () => void;
  onOpenImport: () => void;
  onExportExcel: () => void;
}

const fieldCls =
  'plt-input-surface w-full min-w-0 h-[34px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold placeholder:font-normal placeholder:normal-case placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 disabled:opacity-50';

const leftChevron =
  'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)';
const midChevron =
  'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%, 10px 50%)';

const stepsMeta = [
  { id: 'plt-step-1', label: '1. Sondaje y Corrida', icon: Layers3 },
  { id: 'plt-step-2', label: '2. Lote y Litología', icon: Box },
  { id: 'plt-step-3', label: '3. Ensayos PLT', icon: FlaskConical },
] as const;

function getIsrmBannerInfo(isrm?: string | null) {
  const code = String(isrm || '').trim().toUpperCase();
  const denom = getIsrmDenom(isrm);
  const palette = ISRM_PALETTE[code] || ISRM_PALETTE[String(isrm || '')] || ISRM_PALETTE['Sin clase'];
  const Icon =
    code === 'R0' || code === 'R1'
      ? ShieldAlert
      : code === 'R2' || code === 'R3'
      ? Hammer
      : code === 'R4' || code === 'R5' || code === 'R6'
      ? ShieldCheck
      : code === 'SUELO'
      ? CircleDashed
      : Pickaxe;
  return { code: String(isrm || '').trim(), denom, palette, Icon };
}

export default function PltInteractiveRegistro({
  apiBase,
  activeTaladroName,
  pickerTaladros = [],
  pickerLoading = false,
  collar,
  corridas = [],
  ensayosPlt = [],
  alerts = [],
  selectedRowIndex,
  onSelectRow,
  onOpenTaladro,
  onPatchRow,
  onPatchBatch,
  onReorderRows,
  onAddSpecimenFromCorrida,
  onDeleteRow,
  onSwitchToTable,
  onOpenImport,
  onExportExcel,
}: PltInteractiveRegistroProps) {
  const [showSpecimenOverride, setShowSpecimenOverride] = useState(false);
  const [deleteCandidateIdx, setDeleteCandidateIdx] = useState<number | null>(null);
  const [switchTableModalOpen, setSwitchTableModalOpen] = useState(false);
  const [selectedCorridaKey, setSelectedCorridaKey] = useState<string>('');
  const [sampleListMode, setSampleListMode] = useState<
    'corrida_sondaje' | 'solo_corrida' | 'solo_sondaje'
  >('corrida_sondaje');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [fallbackPicker, setFallbackPicker] = useState<PltTaladroPickerItem[]>([]);
  const [section2Scope, setSection2Scope] = useState<'active' | 'batch'>('batch');
  const activeCardRef = useRef<HTMLElement | null>(null);
  const prevSelectedIdxRef = useRef<number | null>(null);
  const suppressCardScrollRef = useRef<boolean>(false);

  const showFormulas = true;

  useEffect(() => {
    if (pickerTaladros.length > 0 || fallbackPicker.length > 0) return;
    let alive = true;
    fetchTaladroPicker(apiBase)
      .then((items) => {
        if (alive) setFallbackPicker(items);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [apiBase, pickerTaladros.length, fallbackPicker.length]);

  const effectivePickerTaladros =
    pickerTaladros.length > 0 ? pickerTaladros : fallbackPicker;

  const selectedIdx = useMemo(() => {
    if (ensayosPlt.length === 0) return 0;
    if (
      selectedRowIndex === null ||
      selectedRowIndex < 0 ||
      selectedRowIndex >= ensayosPlt.length
    ) {
      return 0;
    }
    return selectedRowIndex;
  }, [ensayosPlt.length, selectedRowIndex]);

  const effectiveProject = collar?.proyecto || '';

  const computedRows = useMemo(
    () => ensayosPlt.map((r) => applyPltRowFormulas(r, corridas, effectiveProject)),
    [ensayosPlt, corridas, effectiveProject]
  );

  // Sincroniza selección inicial válida
  useEffect(() => {
    if (ensayosPlt.length === 0) {
      if (selectedRowIndex !== null) onSelectRow(null);
    } else if (
      selectedRowIndex === null ||
      selectedRowIndex < 0 ||
      selectedRowIndex >= ensayosPlt.length
    ) {
      onSelectRow(0);
    }
  }, [ensayosPlt.length, selectedRowIndex, onSelectRow]);

  // Mantiene visible la tarjeta activa dentro del grid con scroll cuando hay >8 muestras
  useEffect(() => {
    const alertFocusTs =
      (window as unknown as { __gemaPltAlertFocusTs?: number }).__gemaPltAlertFocusTs || 0;
    if (suppressCardScrollRef.current || Date.now() - alertFocusTs < 900) {
      suppressCardScrollRef.current = false;
      prevSelectedIdxRef.current = selectedIdx;
      return;
    }
    if (
      prevSelectedIdxRef.current !== null &&
      prevSelectedIdxRef.current !== selectedIdx &&
      computedRows.length > 8
    ) {
      activeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    prevSelectedIdxRef.current = selectedIdx;
  }, [selectedIdx, computedRows.length]);

  // Sincroniza corrida de referencia LGG respecto a la muestra activa
  useEffect(() => {
    if (!Array.isArray(corridas) || corridas.length === 0) {
      setSelectedCorridaKey('');
      return;
    }
    const cur = computedRows[selectedIdx];
    if (cur) {
      const cd = safeNumOrNull(cur.corrida_desde);
      const ch = safeNumOrNull(cur.corrida_hasta);
      if (cd !== null && ch !== null) {
        const idxMatch = corridas.findIndex(
          (c) => Math.abs(Number(c.de) - cd) < 1e-3 && Math.abs(Number(c.a) - ch) < 1e-3
        );
        if (idxMatch >= 0) {
          setSelectedCorridaKey(String(idxMatch));
          return;
        }
      }
    }
    if (selectedCorridaKey === '' || Number(selectedCorridaKey) >= corridas.length) {
      setSelectedCorridaKey('0');
    }
  }, [corridas, selectedIdx]);

  // Enfoque programático desde ValidationPanel / PltQaqcPanel
  useEffect(() => {
    const focusFieldTarget = (rawKey: string, targetIdx: number) => {
      if (
        targetIdx >= 0 &&
        targetIdx < ensayosPlt.length &&
        targetIdx !== selectedIdx
      ) {
        suppressCardScrollRef.current = true;
        onSelectRow(targetIdx);
      }

      const targetRow = ensayosPlt[targetIdx];
      const baseRow = ensayosPlt[0];
      const isIndivLito =
        (rawKey === 'litologia_1' ||
          rawKey === 'litologia_2' ||
          rawKey === 'litologia_3' ||
          rawKey === 'tipo_litologico' ||
          rawKey === 'factor_k') &&
        targetRow &&
        baseRow &&
        (String(targetRow.litologia_1 || '') !== String(baseRow.litologia_1 || '') ||
          String(targetRow.litologia_2 || '') !== String(baseRow.litologia_2 || '') ||
          String(targetRow.litologia_3 || '') !== String(baseRow.litologia_3 || ''));

      if (isIndivLito) {
        setShowSpecimenOverride(true);
      }

      const resolveCandidates = (): string[] => {
        if (rawKey === 'ejecutadoPor') {
          return ['plt-interactive-ejecutadoPor', 'plt-batch-ejecutadoPor'];
        }
        if (rawKey === 'taladro') return ['plt-step-1'];
        if (rawKey === 'campana') return ['plt-interactive-campana'];
        if (
          rawKey === 'litologia_1' ||
          rawKey === 'litologia_2' ||
          rawKey === 'litologia_3' ||
          rawKey === 'tipo_litologico'
        ) {
          return [
            isIndivLito ? 'plt-interactive-lito-specimen' : 'plt-interactive-lito-batch',
          ];
        }
        if (rawKey === 'factor_k') {
          return [
            'plt-interactive-factor_k',
            isIndivLito ? 'plt-interactive-lito-specimen' : 'plt-interactive-lito-batch',
          ];
        }
        if (rawKey === 'verif_corrida') {
          return ['plt-interactive-long_de_corrida_m', 'plt-interactive-from_m'];
        }
        if (rawKey === 'verif_de_longitud') {
          return ['plt-interactive-long_de_muestra_mm', 'plt-interactive-to_m'];
        }
        return [`plt-interactive-${rawKey}`];
      };

      const candidates = resolveCandidates();
      let tries = 0;
      const attemptFocus = () => {
        let el: HTMLElement | null = null;
        for (const cand of candidates) {
          el = document.getElementById(cand);
          if (el) break;
        }
        if (!el) {
          if (tries < 4) {
            tries += 1;
            setTimeout(attemptFocus, 70);
          }
          return;
        }
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        el.classList.remove('plt-focus-pulse');
        void el.offsetWidth;
        el.classList.add('plt-focus-pulse');
        setTimeout(() => el?.classList.remove('plt-focus-pulse'), 1900);
        if (
          el instanceof HTMLInputElement ||
          el instanceof HTMLSelectElement ||
          el instanceof HTMLButtonElement ||
          el instanceof HTMLTextAreaElement
        ) {
          el.focus({ preventScroll: true });
          if (el instanceof HTMLInputElement && el.type !== 'date' && !el.readOnly) {
            el.select();
          }
        } else {
          const inner = el.querySelector('input, select, button') as HTMLElement | null;
          if (inner) {
            inner.focus({ preventScroll: true });
          } else {
            el.focus({ preventScroll: true });
          }
        }
      };

      setTimeout(attemptFocus, 110);
    };

    const onFocusGrid = (evt: Event) => {
      const detail = (evt as CustomEvent<FocusCellEventDetail>).detail;
      if (!detail || detail.idPrefix !== 'plt-cell') return;
      focusFieldTarget(detail.colKey || 'd_mm', detail.rowIndex ?? 0);
    };

    const onFocusPlt = (evt: Event) => {
      const detail = (evt as CustomEvent<{ rowIndex?: number; colKey?: string }>).detail;
      if (!detail) return;
      focusFieldTarget(detail.colKey || 'd_mm', detail.rowIndex ?? selectedIdx);
    };

    window.addEventListener(FOCUS_GRID_CELL_EVENT, onFocusGrid);
    window.addEventListener('gema:focus-plt-field', onFocusPlt);
    return () => {
      window.removeEventListener(FOCUS_GRID_CELL_EVENT, onFocusGrid);
      window.removeEventListener('gema:focus-plt-field', onFocusPlt);
    };
  }, [ensayosPlt, selectedIdx, onSelectRow]);

  useEffect(() => {
    if (deleteCandidateIdx === null && !switchTableModalOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDeleteCandidateIdx(null);
        setSwitchTableModalOpen(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [deleteCandidateIdx, switchTableModalOpen]);

  const activeRow = computedRows[selectedIdx] ?? null;
  const activeIsrm = activeRow ? getIsrmBannerInfo(activeRow.isrm_indice_r) : null;
  const batchRef = computedRows[0] ?? null;
  const batchHeterogeneity = useMemo(() => {
    if (computedRows.length <= 1) {
      return { isMixed: false, mixedFields: [] as string[] };
    }
    const checkFields: { key: keyof EnsayoPlt; label: string; upper?: boolean }[] = [
      { key: 'fecha', label: 'Fecha' },
      { key: 'ejecutadoPor', label: 'Ejecutado por', upper: true },
      { key: 'diametro_taladro_nominacion', label: 'Diám. Nominal', upper: true },
      { key: 'tipo_de_ensayo', label: 'Tipo de ensayo', upper: true },
      { key: 'direccion_rotura_code', label: 'Dirección', upper: true },
      { key: 'litologia_1', label: 'Litología 1', upper: true },
      { key: 'litologia_2', label: 'Litología 2', upper: true },
      { key: 'litologia_3', label: 'Litología 3', upper: true },
      { key: 'factor_k', label: 'Factor K' },
    ];
    const mixedFields: string[] = [];
    for (const f of checkFields) {
      const vals = new Set(
        computedRows.map((r) => {
          const raw = (r as any)?.[f.key];
          if (raw === null || raw === undefined) return '';
          const s = String(raw).trim();
          return f.upper ? s.toUpperCase() : s;
        })
      );
      if (vals.size > 1) mixedFields.push(f.label);
    }
    return { isMixed: mixedFields.length > 0, mixedFields };
  }, [computedRows]);

  const section2InitKeyRef = useRef<string>('');
  useEffect(() => {
    const key = `${activeTaladroName}::${computedRows.length > 1 ? 'multi' : 'single'}`;
    if (section2InitKeyRef.current !== key) {
      section2InitKeyRef.current = key;
      setSection2Scope(computedRows.length > 1 && batchHeterogeneity.isMixed ? 'active' : 'batch');
    }
  }, [activeTaladroName, computedRows.length, batchHeterogeneity.isMixed]);

  const effectiveSection2Scope: 'active' | 'batch' =
    computedRows.length > 1 ? section2Scope : 'batch';
  const section2Ref =
    effectiveSection2Scope === 'active' ? (activeRow ?? batchRef) : batchRef;

  const applySection2Patch = (
    patch: Partial<EnsayoPlt>,
    opts?: ApplyPltFormulasOptions
  ) => {
    if (effectiveSection2Scope === 'active' && activeRow) {
      onPatchRow(selectedIdx, patch, opts);
    } else {
      onPatchBatch(patch, opts);
    }
  };
  const maxDrillDepth = useMemo(
    () => getPltMaxDrillDepth(corridas, collar),
    [corridas, collar]
  );
  const activeMatchedLgg = useMemo(
    () =>
      resolveMatchedLggCorridaForPlt(
        activeRow?.from_m,
        activeRow?.to_m,
        corridas
      ),
    [activeRow?.from_m, activeRow?.to_m, corridas]
  );

  const pltAlertsCount = useMemo(
    () => (alerts || []).filter((a) => (a?.fieldId || a?.field || '').startsWith('plt-')).length,
    [alerts]
  );

  const executorSuggestions = useMemo(() => {
    const out: string[] = [];
    if (collar?.geologo) out.push(String(collar.geologo));
    for (const r of ensayosPlt) {
      if (r?.ejecutadoPor) out.push(String(r.ejecutadoPor));
    }
    return out;
  }, [collar?.geologo, ensayosPlt]);

  const batchAccent = useMemo(
    () =>
      getLithoAccentColor(
        batchRef?.litologia_1,
        batchRef?.litologia_2,
        batchRef?.litologia_3,
        batchRef?.tipo_litologico,
        effectiveProject
      ),
    [
      batchRef?.litologia_1,
      batchRef?.litologia_2,
      batchRef?.litologia_3,
      batchRef?.tipo_litologico,
      effectiveProject,
    ]
  );

  const doesRowMatchCorrida = (row: EnsayoPlt | null | undefined, c: any): boolean => {
    if (!row || !c) return false;
    const cDe = safeNumOrNull(c.de);
    const cA = safeNumOrNull(c.a);
    if (cDe === null || cA === null) return false;
    const f = safeNumOrNull(row.from_m);
    const t = safeNumOrNull(row.to_m);
    if (f !== null && t !== null) {
      return cDe <= f + 1e-4 && t <= cA + 1e-4;
    }
    const rCd = safeNumOrNull(row.corrida_desde);
    const rCh = safeNumOrNull(row.corrida_hasta);
    return (
      rCd !== null &&
      rCh !== null &&
      Math.abs(rCd - cDe) < 1e-3 &&
      Math.abs(rCh - cA) < 1e-3
    );
  };

  const getRowCorridaMeta = (
    row: EnsayoPlt
  ): {
    index: number | null;
    de: number | null;
    a: number | null;
    pillText: string;
    matched: boolean;
  } => {
    const rCd = safeNumOrNull(row.corrida_desde);
    const rCh = safeNumOrNull(row.corrida_hasta);
    if (rCd !== null && rCh !== null) {
      const idxExact = corridas.findIndex(
        (c) => Math.abs(Number(c.de) - rCd) < 1e-3 && Math.abs(Number(c.a) - rCh) < 1e-3
      );
      if (idxExact >= 0) {
        return {
          index: idxExact,
          de: Number(corridas[idxExact].de),
          a: Number(corridas[idxExact].a),
          pillText: `Corrida #${idxExact + 1} · ${Number(corridas[idxExact].de).toFixed(2)}–${Number(corridas[idxExact].a).toFixed(2)} m`,
          matched: true,
        };
      }
    }
    const lggMatch = resolveMatchedLggCorridaForPlt(row.from_m, row.to_m, corridas);
    if (lggMatch.status === 'EXACT' && lggMatch.corrida) {
      const deVal = Number(lggMatch.corrida.de);
      const aVal = Number(lggMatch.corrida.a);
      return {
        index: lggMatch.index,
        de: deVal,
        a: aVal,
        pillText: `Corrida #${lggMatch.index + 1} · ${deVal.toFixed(2)}–${aVal.toFixed(2)} m`,
        matched: true,
      };
    }
    if (rCd !== null && rCh !== null && rCh > rCd) {
      return {
        index: null,
        de: rCd,
        a: rCh,
        pillText: `Corrida ${rCd.toFixed(2)}–${rCh.toFixed(2)} m`,
        matched: false,
      };
    }
    return {
      index: null,
      de: null,
      a: null,
      pillText: 'Sin corrida LGG',
      matched: false,
    };
  };

  const corridaTestCounts = useMemo(() => {
    const map = new Map<number, number>();
    corridas.forEach((c, cIdx) => {
      const count = computedRows.filter((r) => doesRowMatchCorrida(r, c)).length;
      map.set(cIdx, count);
    });
    return map;
  }, [corridas, computedRows]);

  const selectedCorridaObj = useMemo(() => {
    const idx = Number(selectedCorridaKey);
    if (!Number.isFinite(idx) || idx < 0 || idx >= corridas.length) return null;
    return corridas[idx];
  }, [corridas, selectedCorridaKey]);

  const activeCorridaItems = useMemo(() => {
    if (!selectedCorridaObj) return [];
    const out: { row: EnsayoPlt; idx: number }[] = [];
    computedRows.forEach((row, idx) => {
      if (doesRowMatchCorrida(row, selectedCorridaObj)) {
        out.push({ row, idx });
      }
    });
    return out;
  }, [computedRows, selectedCorridaObj]);

  const activeDepthBounds = useMemo(() => {
    if (activeMatchedLgg.status === 'EXACT' && activeMatchedLgg.corrida) {
      const de = safeNumOrNull(activeMatchedLgg.corrida.de);
      const a = safeNumOrNull(activeMatchedLgg.corrida.a);
      if (de !== null && a !== null && a > de) {
        return {
          min: de,
          max: a,
          corridaIndex: activeMatchedLgg.index,
          isCorridaLocked: true,
        };
      }
    }
    const rowCd = safeNumOrNull(activeRow?.corrida_desde);
    const rowCh = safeNumOrNull(activeRow?.corrida_hasta);
    const fVal = safeNumOrNull(activeRow?.from_m);
    const tVal = safeNumOrNull(activeRow?.to_m);
    if (rowCd !== null && rowCh !== null && rowCh > rowCd) {
      const rowFitsCd =
        (fVal === null || (fVal >= rowCd - 1e-4 && fVal <= rowCh + 1e-4)) &&
        (tVal === null || (tVal >= rowCd - 1e-4 && tVal <= rowCh + 1e-4));
      if (rowFitsCd) {
        const idxMatch = corridas.findIndex(
          (c) => Math.abs(Number(c.de) - rowCd) < 1e-3 && Math.abs(Number(c.a) - rowCh) < 1e-3
        );
        return {
          min: rowCd,
          max: rowCh,
          corridaIndex: idxMatch >= 0 ? idxMatch : null,
          isCorridaLocked: true,
        };
      }
    }
    if (selectedCorridaObj && fVal === null && tVal === null) {
      const selDe = safeNumOrNull(selectedCorridaObj.de);
      const selA = safeNumOrNull(selectedCorridaObj.a);
      if (selDe !== null && selA !== null && selA > selDe) {
        return {
          min: selDe,
          max: selA,
          corridaIndex: Number(selectedCorridaKey),
          isCorridaLocked: true,
        };
      }
    }
    return {
      min: 0,
      max: maxDrillDepth,
      corridaIndex: null,
      isCorridaLocked: false,
    };
  }, [activeMatchedLgg, activeRow, corridas, selectedCorridaObj, selectedCorridaKey, maxDrillDepth]);

  const handleSelectCorridaFromDropdown = (nextKey: string) => {
    setSelectedCorridaKey(nextKey);
    const cIdx = Number(nextKey);
    const targetCorrida =
      Number.isFinite(cIdx) && cIdx >= 0 && cIdx < corridas.length ? corridas[cIdx] : null;
    if (!targetCorrida) return;
    if (activeRow && doesRowMatchCorrida(activeRow, targetCorrida)) return;
    const matchIdx = computedRows.findIndex((r) => doesRowMatchCorrida(r, targetCorrida));
    if (matchIdx >= 0) {
      onSelectRow(matchIdx);
    }
  };

  const corridaRefLitos = useMemo(() => {
    if (!selectedCorridaObj) return [];
    return [selectedCorridaObj.lito1, selectedCorridaObj.lito2, selectedCorridaObj.lito3].filter(
      (v): v is string => Boolean(v && v !== '-' && v !== '-1' && v !== 'NR')
    );
  }, [selectedCorridaObj]);

  const batchLitoDiffersFromCorrida = useMemo(() => {
    if (!selectedCorridaObj?.lito1 || !batchRef?.litologia_1) return false;
    const c1 = String(selectedCorridaObj.lito1 || '').trim().toUpperCase();
    const c2 = String(selectedCorridaObj.lito2 || '').replace('-1', '').trim().toUpperCase();
    const c3 = String(selectedCorridaObj.lito3 || '').replace('-1', '').trim().toUpperCase();
    const b1 = String(batchRef.litologia_1 || '').trim().toUpperCase();
    const b2 = String(batchRef.litologia_2 || '').trim().toUpperCase();
    const b3 = String(batchRef.litologia_3 || '').trim().toUpperCase();
    return c1 !== b1 || c2 !== b2 || c3 !== b3;
  }, [selectedCorridaObj, batchRef]);

  const scrollToStep = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCardDrop = (targetIdx: number) => {
    if (dragIdx !== null && dragIdx !== targetIdx) {
      onReorderRows(dragIdx, targetIdx);
    }
    setDragIdx(null);
    setDragOverIdx(null);
  };

  const requestDeleteRow = (idx: number) => {
    const target = computedRows[idx];
    if (!target) return;
    if (isPltSpecimenBlank(target)) {
      onDeleteRow(idx);
    } else {
      setDeleteCandidateIdx(idx);
    }
  };

  const applyCollarDefaultsToBatch = () => {
    if (!collar || computedRows.length === 0) return;
    const patch: Partial<EnsayoPlt> = {};
    if (collar.fecha_registro) patch.fecha = normalizePltFecha(collar.fecha_registro);
    if (collar.geologo) patch.ejecutadoPor = String(collar.geologo).trim().toUpperCase();
    if (collar.diametro) patch.diametro_taladro_nominacion = String(collar.diametro).trim().toUpperCase();
    if (selectedCorridaObj?.lito1 && String(selectedCorridaObj.lito1) !== '-1') {
      patch.litologia_1 = String(selectedCorridaObj.lito1).trim().toUpperCase();
      patch.litologia_2 =
        selectedCorridaObj.lito2 && selectedCorridaObj.lito2 !== '-1'
          ? String(selectedCorridaObj.lito2).trim().toUpperCase()
          : '';
      patch.litologia_3 =
        selectedCorridaObj.lito3 && selectedCorridaObj.lito3 !== '-1'
          ? String(selectedCorridaObj.lito3).trim().toUpperCase()
          : '';
    }
    onPatchBatch(patch, {
      syncDiameterFromNominal: Boolean(patch.diametro_taladro_nominacion),
      recomputeLithology: Boolean(patch.litologia_1),
    });
  };

  const copyCollarCoordsToActive = () => {
    if (!collar || !activeRow) return;
    onPatchRow(selectedIdx, {
      este_m: collar.collar_este ?? ('' as any),
      norte_m: collar.collar_norte ?? ('' as any),
      elevacion_msnm: collar.collar_cota ?? ('' as any),
    });
  };

  const formatCoordDisplay = (val: unknown) => {
    const n = safeNumOrNull(val);
    return n !== null ? n.toFixed(2) : '—';
  };

  const isrmBadge = (indice?: string | null) => {
    const code = String(indice || '').trim().toUpperCase();
    return (
      ISRM_PALETTE[code] ||
      ISRM_PALETTE[String(indice || '')] ||
      ISRM_PALETTE['Sin clase']
    ).badge;
  };

  const deleteCandidateRow =
    deleteCandidateIdx !== null ? computedRows[deleteCandidateIdx] ?? null : null;

  const renderSampleCard = (
    row: EnsayoPlt,
    idx: number,
    options: { keyPrefix: string; attachRef: boolean }
  ) => {
    const isActive = idx === selectedIdx;
    const isDragging = idx === dragIdx;
    const isDragOver = idx === dragOverIdx && dragIdx !== idx;
    const blank = isPltSpecimenBlank(row);
    const sampleLabel = row.nro_muestra || `M${String(idx + 1).padStart(2, '0')}`;
    const fullCode = formatSampleCode(activeTaladroName, sampleLabel);

    const fVal = safeNumOrNull(row.from_m);
    const tVal = safeNumOrNull(row.to_m);
    const dVal = safePositiveNum(row.d_mm);
    const longVal = safePositiveNum(row.long_de_muestra_mm);
    const pVal = safePositiveNum(row.p_instr_kn);
    const is50Val = safeNumOrNull(row.is_50_mpa);
    const ucsVal = safeNumOrNull(row.ucs);
    const hasValidity = Boolean(row.verif_de_longitud);
    const isGeomValid = row.verif_de_longitud === 'OK';
    const rot = String(row.tipo_rotura_code || '').trim().toUpperCase();
    const dir = String(row.direccion_rotura_code || '').trim();
    const cMeta = getRowCorridaMeta(row);
    const inSelectedCorrida =
      selectedCorridaObj !== null && doesRowMatchCorrida(row, selectedCorridaObj);

    return (
      <article
        key={`${options.keyPrefix}-${row.id ?? idx}`}
        ref={options.attachRef && isActive ? activeCardRef : undefined}
        draggable
        onDragStart={(e) => {
          setDragIdx(idx);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(idx));
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (dragOverIdx !== idx) setDragOverIdx(idx);
        }}
        onDrop={(e) => {
          e.preventDefault();
          handleCardDrop(idx);
        }}
        onDragEnd={() => {
          setDragIdx(null);
          setDragOverIdx(null);
        }}
        className={`group flex flex-col justify-between overflow-hidden rounded-xl border text-left transition-all duration-150 ${
          isDragging ? 'opacity-50 scale-[0.98]' : ''
        } ${
          isDragOver
            ? 'border-sky-400 ring-2 ring-sky-400/50 bg-sky-500/10'
            : isActive
            ? 'plt-sample-card-active border-2 ring-2 ring-cyan-500/20'
            : 'plt-sample-card'
        }`}
      >
        {/* Cabecera contenida: ordinal badge + código completo + trash */}
        <div className="plt-sample-head flex items-center justify-between gap-1.5 border-b px-2.5 py-1.5">
          <button
            type="button"
            aria-pressed={isActive}
            onClick={() => {
              onSelectRow(idx);
              setShowSpecimenOverride(false);
            }}
            className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded-md py-0.5"
          >
            <GripVertical
              size={13}
              className="shrink-0 cursor-grab text-slate-400 opacity-55 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
              aria-hidden="true"
            />
            <span
              className={`flex h-[22px] min-w-[22px] px-1 shrink-0 items-center justify-center rounded-md font-mono text-[10.5px] font-black transition-colors ${
                isActive
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'plt-toggle-idle border'
              }`}
            >
              {idx + 1}
            </span>
            <span
              title={fullCode}
              className="truncate font-mono text-[12.5px] font-black tracking-tight text-slate-100"
            >
              {fullCode}
            </span>
          </button>

          <button
            type="button"
            onClick={() => requestDeleteRow(idx)}
            title={blank ? 'Eliminar ensayo vacío' : `Eliminar ${fullCode}`}
            aria-label={`Eliminar ${fullCode}`}
            className="plt-btn-rose shrink-0 inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer"
          >
            <Trash2 size={12} />
          </button>
        </div>

        {/* Cuerpo seleccionable */}
        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            onSelectRow(idx);
            setShowSpecimenOverride(false);
          }}
          className="flex flex-1 flex-col justify-between text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
        >
          {/* Etiqueta notable de Corrida LGG + validez */}
          <div className="px-2.5 pt-2 pb-1 flex items-center justify-between gap-1.5 font-mono text-[10px]">
            <span
              title={cMeta.pillText}
              className={`inline-flex items-center gap-1 truncate rounded-md border px-1.5 py-0.5 font-black tracking-tight ${
                !cMeta.matched && cMeta.de === null
                  ? 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : inSelectedCorrida
                  ? 'border-cyan-500/55 bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 shadow-2xs'
                  : 'border-indigo-500/35 bg-indigo-500/12 text-indigo-800 dark:text-indigo-200'
              }`}
            >
              <Layers3 size={10} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{cMeta.pillText}</span>
            </span>

            <span
              className={`shrink-0 inline-flex items-center gap-0.5 font-bold ${
                hasValidity
                  ? isGeomValid
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-400'
              }`}
              title="Validez geométrica Longitud (L ≥ D)"
            >
              {hasValidity ? (
                isGeomValid ? (
                  <CheckCircle2 size={10} />
                ) : (
                  <AlertTriangle size={10} />
                )
              ) : null}
              <span>L≥D:{hasValidity ? (isGeomValid ? 'SÍ' : 'NO') : longVal ?? '—'}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5 font-mono text-[10.5px] tabular-nums">
            <span className="truncate text-slate-400">
              <span className="text-[9.5px] font-sans uppercase opacity-75 mr-1">Muestra:</span>
              <strong className="font-bold text-slate-100">
                {fVal !== null && tVal !== null
                  ? `${fVal.toFixed(2)}–${tVal.toFixed(2)} m`
                  : 'Sin tramo'}
              </strong>
            </span>
            {dVal !== null && (
              <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                D:{dVal}
              </span>
            )}
          </div>

          <div className="plt-sample-triad grid grid-cols-3 border-t font-mono tabular-nums">
            <div className="px-2 py-2 text-center">
              <span className="block text-[9.5px] font-bold tracking-wider text-slate-400">
                <span className="uppercase">P</span> (kN)
              </span>
              <strong className="mt-0.5 block text-[14px] leading-tight font-black text-slate-100">
                {pVal !== null ? pVal.toFixed(2) : '—'}
              </strong>
            </div>
            <div className="px-2 py-2 text-center">
              <span className="block text-[9.5px] font-bold tracking-wider text-slate-400">
                <span className="uppercase">Is50</span> (MPa)
              </span>
              <strong className="mt-0.5 block text-[14px] leading-tight font-black text-sky-600 dark:text-sky-300">
                {is50Val !== null ? is50Val.toFixed(2) : '—'}
              </strong>
            </div>
            <div className="px-2 py-2 text-center">
              <span className="block text-[9.5px] font-bold tracking-wider text-slate-400">
                <span className="uppercase">UCS</span> (MPa)
              </span>
              <strong className="mt-0.5 block text-[14px] leading-tight font-black text-amber-600 dark:text-amber-300">
                {ucsVal !== null ? ucsVal.toFixed(1) : '—'}
              </strong>
            </div>
          </div>

          <div className="plt-sample-footer flex items-center justify-between gap-1.5 border-t px-2.5 py-1.5 text-[10px] font-mono">
            <div className="flex items-center gap-1 min-w-0">
              <span
                className={`rounded border px-1.5 py-0.5 font-extrabold shadow-xs ${
                  rot === 'M'
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : rot
                    ? 'border-amber-500 bg-amber-600 text-white'
                    : 'plt-toggle-idle'
                }`}
                title="Tipo de rotura"
              >
                {rot || '—'}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 font-bold shadow-xs ${
                  dir
                    ? 'border-sky-500 bg-sky-600 text-white'
                    : 'plt-toggle-idle'
                }`}
                title="Dirección de rotura"
              >
                {dir || '—'}
              </span>
              {row.tipo_de_ensayo && (
                <span className="plt-toggle-idle rounded border px-1.5 py-0.5 font-bold">
                  {row.tipo_de_ensayo}
                </span>
              )}
            </div>

            <span
              className={`shrink-0 rounded border px-1.5 py-0.5 font-black ${isrmBadge(
                row.isrm_indice_r
              )}`}
              title="Índice de resistencia ISRM"
            >
              {row.isrm_indice_r || '—'}
            </span>
          </div>
        </button>
      </article>
    );
  };

  return (
    <div className="plt-station-canvas mx-auto w-full min-w-0 max-w-7xl space-y-4 overflow-x-hidden rounded-2xl border p-2.5 sm:p-4 select-none animate-fade-in text-left">
      {/* Barra superior compacta idéntica a Mapeo PltInteractiveRegistro */}
      <div className="plt-section-card flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-100">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" />
            <span>{activeTaladroName ? `Sondaje ${activeTaladroName}` : 'Sin sondaje'}</span>
          </span>

          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
              computedRows.length > 0
                ? 'plt-computed-cyan'
                : 'border-navy-800 bg-navy-900/60 text-slate-300'
            }`}
          >
            {computedRows.length} {computedRows.length === 1 ? 'muestra' : 'muestras'}
          </span>

          {effectiveProject && (
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                String(effectiveProject).toLowerCase().includes('chalco')
                  ? 'border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                  : 'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {effectiveProject}
            </span>
          )}

          {pltAlertsCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
              <AlertTriangle size={11} />
              <span>{pltAlertsCount} alertas QA</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSwitchTableModalOpen(true)}
            className="plt-btn-amber inline-flex items-center gap-2 h-8 px-3 rounded-lg border-2 text-xs font-black tracking-wide transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            title="Cambiar al modo tabla clásica y análisis QA/QC"
          >
            <Table2 size={14} />
            <span>Vista Tabla</span>
          </button>
        </div>
      </div>

      {/* Cinta Chevron 3 Pasos en forma de flechas (idéntica a Mapeo) */}
      <nav aria-label="Secciones de registro PLT">
        <ol className="grid grid-cols-3 gap-1">
          {stepsMeta.map(({ id, label, icon: Icon }, i) => (
            <li key={id} className="min-w-0">
              <a
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToStep(id);
                }}
                style={{ clipPath: i === 0 ? leftChevron : midChevron }}
                className={`flex min-h-9 items-center justify-center gap-2 px-3 py-1.5 text-center text-xs font-bold leading-tight transition-all hover:brightness-110 sm:px-5 ${
                  i === 0
                    ? 'rounded-l-lg bg-sky-600 text-white dark:bg-sky-700'
                    : i === 1
                    ? 'bg-cyan-600 text-white dark:bg-cyan-700'
                    : 'plt-toggle-idle rounded-r-lg border'
                }`}
              >
                <Icon size={14} className="hidden shrink-0 sm:block" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* ================================================================
          SECCIÓN 1: SONDAJE, CORRIDA LGG Y REFERENCIA (idéntica a Mapeo)
          ================================================================ */}
      <section
        id="plt-step-1"
        className="plt-section-card relative z-30 overflow-visible rounded-2xl border border-l-4 border-l-sky-500 p-4 shadow-sm sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800/80 pb-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Layers3 size={16} />
            </span>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-100">
              1. Sondaje, Corrida LGG y Referencia
            </h3>
          </div>

          {collar?.fecha_registro && (
            <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 font-mono text-[11px] font-bold text-sky-700 dark:text-sky-300">
              Collar: {normalizePltFecha(collar.fecha_registro)}
            </span>
          )}
        </div>

        <div className="plt-subblock-surface rounded-xl border p-3.5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <PltTaladroPicker
                taladros={effectivePickerTaladros}
                selectedTaladro={activeTaladroName}
                loading={pickerLoading && effectivePickerTaladros.length === 0}
                label="Sondaje / Taladro"
                onSelect={(codigo) => {
                  if (codigo && codigo !== activeTaladroName) {
                    onOpenTaladro(codigo);
                  }
                }}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                Proyecto
              </label>
              <input
                readOnly
                value={effectiveProject || '—'}
                className={`${fieldCls} cursor-default font-bold`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                Corrida LGG ({corridas.length} tramos)
              </label>
              <select
                aria-label="Seleccionar corrida LGG de referencia"
                disabled={corridas.length === 0}
                value={selectedCorridaKey}
                onChange={(e) => handleSelectCorridaFromDropdown(e.target.value)}
                className={`${fieldCls} font-mono cursor-pointer`}
              >
                {corridas.length === 0 ? (
                  <option value="" className="bg-navy-950 text-slate-400">
                    Sin corridas LGG
                  </option>
                ) : (
                  corridas.map((c, idx) => {
                    const count = corridaTestCounts.get(idx) || 0;
                    return (
                      <option
                        key={c.id ?? idx}
                        value={String(idx)}
                        className="bg-navy-950 text-slate-100"
                      >
                        #{idx + 1} · {Number(c.de).toFixed(2)}–{Number(c.a).toFixed(2)} m
                        {c.lito1 ? ` · ${c.lito1}` : ''}
                        {count > 0 ? ` (${count} PLT)` : ''}
                      </option>
                    );
                  })
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Datos de Logueo - GEMA · Referencia (idéntico en distribución a Mapeo) */}
        <div className="plt-subblock-surface rounded-xl border p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold tracking-wide text-sky-700 dark:text-sky-400">
              Datos de Sondaje y Corrida – GEMA · Referencia
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              {collar && ensayosPlt.length > 0 && (
                <button
                  type="button"
                  onClick={applyCollarDefaultsToBatch}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-[11px] font-bold text-sky-700 transition-colors hover:bg-sky-500/20 dark:text-sky-300 cursor-pointer"
                >
                  <Sparkles size={12} />
                  <span>Heredar cabecera y litología al lote</span>
                </button>
              )}
            </div>
          </div>

          {collar ? (
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-start lg:justify-between lg:gap-x-6 lg:gap-y-3">
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase text-slate-400">
                  Diám. / Inclinación
                </dt>
                <dd className="mt-0.5 font-mono font-bold text-slate-100">
                  {collar.diametro || '—'} ·{' '}
                  {collar.inclinacion !== undefined && collar.inclinacion !== null
                    ? `${collar.inclinacion}°`
                    : '—'}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase text-slate-400">
                  Campaña / EOH
                </dt>
                <dd className="mt-0.5 font-mono font-bold text-slate-100">
                  {collar.campana || '—'} ·{' '}
                  {collar.prof_final_eoh !== undefined && collar.prof_final_eoh !== null
                    ? `${Number(collar.prof_final_eoh).toFixed(2)} m`
                    : '—'}
                </dd>
              </div>
              <div className="col-span-2 min-w-0 sm:col-span-2 lg:col-span-1">
                <dt className="text-[10px] font-bold uppercase text-slate-400">
                  Litología de Corrida LGG
                </dt>
                <dd className="mt-1 flex flex-wrap items-center gap-1.5">
                  {corridaRefLitos.length > 0 ? (
                    corridaRefLitos.map((code, idx) => (
                      <PltLithoBadge
                        key={`${code}-${idx}`}
                        code={code}
                        proyecto={effectiveProject}
                        fallbackCode={selectedCorridaObj?.lito1}
                      />
                    ))
                  ) : (
                    <span className="text-slate-400">Sin corrida / litología</span>
                  )}
                  {selectedCorridaObj?.de !== undefined && selectedCorridaObj?.a !== undefined && (
                    <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                      {Number(selectedCorridaObj.de).toFixed(2)}–{Number(selectedCorridaObj.a).toFixed(2)} m
                    </span>
                  )}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase text-slate-400">
                  Este / Norte (Collar)
                </dt>
                <dd className="mt-0.5 font-mono text-[11px] font-semibold text-slate-200 tabular-nums whitespace-nowrap">
                  {formatCoordDisplay(collar.collar_este)} / {formatCoordDisplay(collar.collar_norte)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase text-slate-400">
                  Cota / Geólogo
                </dt>
                <dd className="mt-0.5 font-mono font-bold text-slate-100 whitespace-nowrap">
                  {formatCoordDisplay(collar.collar_cota)} msnm · {collar.geologo || '—'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              Selecciona un sondaje para visualizar su collar y enlazar las corridas de logueo LGG.
            </p>
          )}
        </div>
      </section>

      {/* ================================================================
          SECCIÓN 2: DATOS DEL LOTE DE MUESTRAS Y CLASIFICACIÓN LITOLÓGICA
          ================================================================ */}
      <section
        id="plt-step-2"
        style={batchAccent ? { borderLeftColor: batchAccent.bg } : undefined}
        className="plt-section-card relative z-20 rounded-2xl border border-l-4 border-l-cyan-500 p-4 shadow-sm sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800/80 pb-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-500/35 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
              <Box size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-100">
                2. Datos del lote de muestras y clasificación litológica
              </h3>
              {computedRows.length > 1 && batchHeterogeneity.isMixed && (
                <p className="text-[10.5px] font-semibold text-amber-600 dark:text-amber-300">
                  Este sondaje tiene {computedRows.length} muestras con valores distintos ({batchHeterogeneity.mixedFields.slice(0, 4).join(', ')}{batchHeterogeneity.mixedFields.length > 4 ? '…' : ''}).
                </p>
              )}
            </div>
          </div>

          {computedRows.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Editar:
              </span>
              <div className="inline-flex rounded-lg border border-navy-700/80 bg-navy-950/60 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setSection2Scope('active')}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    effectiveSection2Scope === 'active'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Solo muestra activa ({activeRow?.nro_muestra || `#${selectedIdx + 1}`})
                </button>
                <button
                  type="button"
                  onClick={() => setSection2Scope('batch')}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    effectiveSection2Scope === 'batch'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Todo el lote ({computedRows.length})
                </button>
              </div>
            </div>
          )}
        </div>

        {!section2Ref ? (
          <div className="plt-subblock-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-5 text-xs text-slate-400">
            <span>El sondaje {activeTaladroName} aún no tiene ensayos PLT en sesión.</span>
            <button
              type="button"
              onClick={() => onAddSpecimenFromCorrida(selectedCorridaObj ?? undefined)}
              className="plt-btn-cyan inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold shadow-sm cursor-pointer"
            >
              <Plus size={14} />
              <span>Agregar ensayo</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-start">
            {/* Izquierda: Datos compartidos del lote en sub-bloque 2x3 compacto */}
            <div className="min-w-0 xl:col-span-6 plt-subblock-surface rounded-xl border p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-0.5">
                <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                  Datos del Lote
                </span>
              </div>

              <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Campaña (BD)
                  </label>
                  <input
                    id="plt-interactive-campana"
                    readOnly
                    value={collar?.campana || '—'}
                    className={`${fieldCls} font-mono cursor-default opacity-85`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Fecha de ensayo
                  </label>
                  <input
                    id="plt-batch-fecha"
                    type="date"
                    value={normalizePltFecha(section2Ref.fecha)}
                    onChange={(e) => applySection2Patch({ fecha: e.target.value })}
                    className={`${fieldCls} font-mono`}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="plt-batch-ejecutadoPor"
                    className="block text-[11px] font-bold uppercase tracking-wide text-slate-400"
                  >
                    Ejecutado por
                  </label>
                  <GeologoCombobox
                    id="plt-batch-ejecutadoPor"
                    apiBase={apiBase}
                    policyModule="plt"
                    policyField="ejecutadoPor"
                    disallowNumericAndMinusOne
                    suggestions={executorSuggestions}
                    placeholder="Siglas..."
                    value={section2Ref.ejecutadoPor || ''}
                    onChange={(v) => applySection2Patch({ ejecutadoPor: v })}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Diám. Nominal
                  </label>
                  <select
                    aria-label="Diámetro nominal del lote"
                    value={section2Ref.diametro_taladro_nominacion || ''}
                    onChange={(e) =>
                      applySection2Patch(
                        { diametro_taladro_nominacion: e.target.value },
                        { syncDiameterFromNominal: true }
                      )
                    }
                    className={fieldCls}
                  >
                    <option value="" className="bg-navy-950 text-slate-400">—</option>
                    {PLT_DIAMETER_OPTIONS.map((d) => (
                      <option key={d} value={d} className="bg-navy-950 text-slate-100">
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Tipo de ensayo
                  </label>
                  <select
                    aria-label="Tipo de ensayo del lote"
                    value={section2Ref.tipo_de_ensayo || ''}
                    onChange={(e) => applySection2Patch({ tipo_de_ensayo: e.target.value })}
                    className={fieldCls}
                  >
                    <option value="" className="bg-navy-950 text-slate-400">—</option>
                    {PLT_TEST_TYPE_OPTIONS.map((t) => (
                      <option key={t.code} value={t.code} className="bg-navy-950 text-slate-100">
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    {effectiveSection2Scope === 'active' ? 'Dir. muestra activa' : 'Dir. por lote'}
                  </label>
                  <select
                    aria-label="Dirección de rotura por lote"
                    value={section2Ref.direccion_rotura_code || ''}
                    onChange={(e) => applySection2Patch({ direccion_rotura_code: e.target.value })}
                    className={`${fieldCls} font-mono`}
                  >
                    <option value="" className="bg-navy-950 text-slate-400">— Por ensayo —</option>
                    {PLT_DIRECTION_OPTIONS.map((d) => (
                      <option key={d.code} value={d.code} className="bg-navy-950 text-slate-100">
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Derecha: Bloque único de Litología estilo Mapeo */}
            <div id="plt-interactive-lito-batch" className="min-w-0 xl:col-span-6 rounded-xl">
              <PltLithologySelector
                title={
                  effectiveSection2Scope === 'active'
                    ? `Clasificación Litológica · ${activeRow?.nro_muestra || 'Muestra'}`
                    : 'Clasificación Litológica (Todo el lote)'
                }
                lito1={section2Ref.litologia_1}
                lito2={section2Ref.litologia_2}
                lito3={section2Ref.litologia_3}
                grupo={section2Ref.tipo_litologico}
                factorK={section2Ref.factor_k}
                proyecto={effectiveProject}
                showFormulas={showFormulas}
                headerRight={
                  batchLitoDiffersFromCorrida ? (
                    <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      <AlertTriangle size={11} />
                      Litología distinta a corrida
                    </span>
                  ) : !section2Ref.litologia_1 || !section2Ref.litologia_2 ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-sky-600 dark:text-sky-400">
                      <Info size={11} />
                      Selecciona Lito 1 y Lito 2
                    </span>
                  ) : null
                }
                onChangeField={(k, v) => {
                  if (k === 'factor_k') {
                    applySection2Patch({ factor_k: (v ?? '') as any }, { recomputeLithology: false });
                  } else {
                    applySection2Patch({ [k]: String(v ?? '') }, { recomputeLithology: true });
                  }
                }}
              />
            </div>
          </div>
        )}
      </section>

      {/* ================================================================
          SECCIÓN 3: MUESTRAS Y ENSAYOS PLT (BAHÍA HUNDIDA CONTRASTANTE)
          ================================================================ */}
      <section
        id="plt-step-3"
        className="relative z-10 overflow-hidden rounded-2xl border border-navy-800 shadow-sm"
      >
        <div className="plt-section-card flex flex-wrap items-center justify-between gap-2 border-b border-navy-800/80 border-l-4 border-l-emerald-500 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <FlaskConical size={16} />
            </span>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-100">
              3. Muestras y Ensayos PLT
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAddSpecimenFromCorrida(selectedCorridaObj ?? undefined)}
              className="plt-btn-cyan inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus size={13} />
              <span>Agregar ensayo</span>
            </button>
          </div>
        </div>

        {/* Bahía interior contrastante idéntica a Mapeo .plt-workwell */}
        <div className="plt-workwell p-3.5 sm:p-4 space-y-4">
          {computedRows.length === 0 ? (
            <div className="plt-section-card rounded-xl border border-dashed p-8 text-center space-y-3">
              <p className="text-xs text-slate-400">
                No hay ensayos PLT registrados para {activeTaladroName}.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddSpecimenFromCorrida(selectedCorridaObj ?? undefined)}
                  className="plt-btn-cyan inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold shadow-md cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Agregar ensayo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Contenedor propio .plt-section-card con selector de modo Corrida / Sondaje */}
              <div className="plt-section-card rounded-xl border p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-200">
                      Muestras del sondaje
                    </span>
                    {selectedCorridaObj && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/12 px-2 py-0.5 font-mono text-[10.5px] font-bold text-cyan-700 dark:text-cyan-300">
                        Corrida #{Number(selectedCorridaKey) + 1} · {Number(selectedCorridaObj.de).toFixed(2)}–{Number(selectedCorridaObj.a).toFixed(2)} m ({activeCorridaItems.length})
                      </span>
                    )}
                    <span className="rounded-md border border-slate-500/30 px-2 py-0.5 font-mono text-[10.5px] font-bold text-slate-400">
                      Totales: {computedRows.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="hidden sm:inline text-[10px] font-medium text-slate-400 opacity-85">
                      Selecciona o arrastra para reordenar
                    </span>
                    <select
                      id="plt-sample-view-mode"
                      aria-label="Modo de vista de muestras"
                      value={sampleListMode}
                      onChange={(e) =>
                        setSampleListMode(
                          e.target.value as 'corrida_sondaje' | 'solo_corrida' | 'solo_sondaje'
                        )
                      }
                      className="plt-input-surface h-8 rounded-lg border px-2.5 text-xs font-bold cursor-pointer focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
                    >
                      <option value="corrida_sondaje" className="bg-navy-950 text-slate-100">
                        Vista: Corrida + Sondaje
                      </option>
                      <option value="solo_corrida" className="bg-navy-950 text-slate-100">
                        Vista: Solo Corrida activa
                      </option>
                      <option value="solo_sondaje" className="bg-navy-950 text-slate-100">
                        Vista: Todo el Sondaje
                      </option>
                    </select>
                  </div>
                </div>

                {sampleListMode === 'corrida_sondaje' ? (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 items-start">
                    {/* Panel Izquierdo: Ensayos de la Corrida LGG activa (~340px card sin truncar) */}
                    <div className="plt-subblock-surface lg:col-span-4 rounded-xl border border-cyan-500/40 p-2.5 flex flex-col gap-2 min-w-0">
                      <div className="flex items-center justify-between gap-2 px-0.5 shrink-0">
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-cyan-700 dark:text-cyan-300 truncate">
                          <Layers3 size={12} className="shrink-0" />
                          <span className="truncate">
                            {selectedCorridaObj
                              ? `Corrida #${Number(selectedCorridaKey) + 1} (${Number(selectedCorridaObj.de).toFixed(2)}–${Number(selectedCorridaObj.a).toFixed(2)} m)`
                              : 'Corrida Activa'}
                          </span>
                        </span>
                        <span className="shrink-0 rounded border border-cyan-500/35 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] font-black text-cyan-700 dark:text-cyan-300">
                          {activeCorridaItems.length}
                        </span>
                      </div>

                      {activeCorridaItems.length === 0 ? (
                        <div className="min-h-[145px] flex flex-col items-center justify-center rounded-lg border border-dashed border-cyan-500/35 p-4 text-center text-[11px] text-slate-400">
                          <span>
                            Sin ensayos registrados en la corrida activa.
                          </span>
                          <span className="mt-1 text-[10px] opacity-80">
                            Usa &ldquo;+ Agregar ensayo&rdquo; para crear una muestra en este tramo.
                          </span>
                        </div>
                      ) : (
                        <div className={activeCorridaItems.length > 2 ? 'max-h-[340px] overflow-y-auto pr-1' : ''}>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                            {activeCorridaItems.map(({ row, idx }) =>
                              renderSampleCard(row, idx, { keyPrefix: 'run', attachRef: true })
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Panel Derecho: Todos los ensayos totales del sondaje (~330px card, 2 cols limpias) */}
                    <div className="plt-subblock-surface lg:col-span-8 rounded-xl border p-2.5 flex flex-col gap-2 min-w-0">
                      <div className="flex items-center justify-between gap-2 px-0.5 shrink-0">
                        <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-300">
                          Todos los ensayos del sondaje
                        </span>
                        <span className="shrink-0 rounded border border-slate-500/35 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-400">
                          {computedRows.length} totales
                        </span>
                      </div>

                      <div className={computedRows.length > 4 ? 'max-h-[340px] overflow-y-auto pr-1' : ''}>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {computedRows.map((row, idx) =>
                            renderSampleCard(row, idx, {
                              keyPrefix: 'all',
                              attachRef: !activeCorridaItems.some((item) => item.idx === idx),
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : sampleListMode === 'solo_corrida' ? (
                  activeCorridaItems.length === 0 ? (
                    <div className="plt-subblock-surface rounded-xl border border-dashed p-6 text-center text-xs text-slate-400">
                      La corrida seleccionada ({selectedCorridaObj ? `#${Number(selectedCorridaKey) + 1} · ${Number(selectedCorridaObj.de).toFixed(2)}–${Number(selectedCorridaObj.a).toFixed(2)} m` : '—'}) aún no tiene ensayos PLT.
                    </div>
                  ) : (
                    <div className={activeCorridaItems.length > 6 ? 'max-h-[340px] overflow-y-auto pr-1' : ''}>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {activeCorridaItems.map(({ row, idx }) =>
                          renderSampleCard(row, idx, { keyPrefix: 'onlyrun', attachRef: true })
                        )}
                      </div>
                    </div>
                  )
                ) : (
                  <div className={computedRows.length > 6 ? 'max-h-[340px] overflow-y-auto pr-1' : ''}>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {computedRows.map((row, idx) =>
                        renderSampleCard(row, idx, { keyPrefix: 'allsond', attachRef: true })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Editor del Ensayo Activo (ancho completo sin diagrama lateral) */}
              {activeRow && (
                <div className="plt-section-card rounded-xl border p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800/80 pb-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-lg bg-cyan-600 px-2.5 py-1 font-mono text-sm font-black tracking-tight text-white">
                        {formatSampleCode(activeTaladroName, activeRow.nro_muestra)}
                      </span>
                      {activeRow.litologia_1 && (
                        <PltLithoBadge
                          code={activeRow.litologia_1}
                          proyecto={effectiveProject}
                          size="xs"
                        />
                      )}
                      {activeRow.litologia_2 && activeRow.litologia_2 !== '-1' && (
                        <PltLithoBadge
                          code={activeRow.litologia_2}
                          proyecto={effectiveProject}
                          fallbackCode={activeRow.litologia_1}
                          size="xs"
                        />
                      )}
                      {activeRow.litologia_3 && activeRow.litologia_3 !== '-1' && (
                        <PltLithoBadge
                          code={activeRow.litologia_3}
                          proyecto={effectiveProject}
                          fallbackCode={activeRow.litologia_2 || activeRow.litologia_1}
                          size="xs"
                        />
                      )}
                      {activeRow.tipo_litologico && (
                        <PltUnitBadge grupo={activeRow.tipo_litologico} size="xs" />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => requestDeleteRow(selectedIdx)}
                      className="plt-btn-rose inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Trash2 size={12} />
                      <span>Eliminar ensayo</span>
                    </button>
                  </div>

                      {/* Sub-bloque 1: Identificación y Tramo en Corrida LGG (estilo Logueo Estructural) */}
                      {(() => {
                        const fVal = safeNumOrNull(activeRow.from_m);
                        const tVal = safeNumOrNull(activeRow.to_m);
                        const cDeVal = safeNumOrNull(activeRow.corrida_desde);
                        const cHaVal = safeNumOrNull(activeRow.corrida_hasta);
                        const dVal = safePositiveNum(activeRow.d_mm);
                        const lMmVal = safePositiveNum(activeRow.long_de_muestra_mm);
                        const invertedInterval =
                          fVal !== null && tVal !== null && tVal <= fVal;
                        const shortForD =
                          lMmVal !== null && dVal !== null && lMmVal + 1e-6 < dVal;
                        const toWarning = invertedInterval
                          ? 'To debe ser mayor que From'
                          : shortForD
                          ? `Long. ${lMmVal!.toFixed(1)} < D (${dVal!.toFixed(1)} mm)`
                          : null;
                        const lggBadgeTone =
                          activeMatchedLgg.status === 'EXACT'
                            ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                            : activeMatchedLgg.status === 'EMPTY'
                            ? 'border-slate-500/30 bg-slate-500/10 text-slate-400'
                            : 'border-amber-500/45 bg-amber-500/10 text-amber-700 dark:text-amber-300';
                        const lggSurfaceCls =
                          activeMatchedLgg.status === 'EXACT'
                            ? 'plt-computed-cyan'
                            : activeMatchedLgg.status === 'EMPTY'
                            ? 'plt-computed-neutral'
                            : 'plt-computed-amber';
                        const cLen =
                          cDeVal !== null && cHaVal !== null && cHaVal > cDeVal
                            ? cHaVal - cDeVal
                            : null;

                        return (
                          <div className="plt-subblock-surface rounded-xl border p-3.5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                                Identificación y Tramo en Corrida LGG
                              </span>
                              <div className="flex flex-wrap items-center gap-2">
                                {activeDepthBounds.isCorridaLocked &&
                                activeDepthBounds.max !== null ? (
                                  <span className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                                    Límite Corrida: {activeDepthBounds.min.toFixed(2)} – {activeDepthBounds.max.toFixed(2)} m
                                  </span>
                                ) : maxDrillDepth !== null ? (
                                  <span className="rounded border border-slate-500/30 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-400 tabular-nums">
                                    Tope EOH: 0 – {maxDrillDepth.toFixed(2)} m
                                  </span>
                                ) : null}
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${lggBadgeTone}`}
                                >
                                  {activeMatchedLgg.status === 'EXACT' ? (
                                    <>
                                      <Lock size={10} />
                                      <span>
                                        Corrida #{activeMatchedLgg.index + 1} · LGG
                                      </span>
                                    </>
                                  ) : activeMatchedLgg.status === 'PARTIAL' ? (
                                    <>
                                      <AlertTriangle size={10} />
                                      <span>
                                        Cruza corrida #{activeMatchedLgg.index + 1}
                                      </span>
                                    </>
                                  ) : activeMatchedLgg.status === 'ORPHAN' ? (
                                    <>
                                      <AlertTriangle size={10} />
                                      <span>Tramo sin corrida LGG</span>
                                    </>
                                  ) : (
                                    <span>Ingresa From / To</span>
                                  )}
                                </span>
                              </div>
                            </div>

                            {/* Fila 1: Identificación (Muestra + Caja) y Profundidad editable (From + To) */}
                            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:grid-cols-4 items-start">
                              <div className="space-y-1 min-w-0">
                                <label
                                  htmlFor="plt-interactive-nro_muestra"
                                  className="flex h-4 items-center truncate text-[11px] font-bold leading-none uppercase tracking-wide text-slate-400"
                                >
                                  Nro Muestra
                                </label>
                                <input
                                  id="plt-interactive-nro_muestra"
                                  type="text"
                                  maxLength={20}
                                  autoComplete="off"
                                  value={activeRow.nro_muestra || ''}
                                  onChange={(e) =>
                                    onPatchRow(selectedIdx, {
                                      nro_muestra: e.target.value.toUpperCase(),
                                    })
                                  }
                                  className={`${fieldCls} text-center font-mono font-bold uppercase`}
                                />
                              </div>

                              <div className="space-y-1 min-w-0">
                                <label
                                  htmlFor="plt-interactive-nro_caja"
                                  className="flex h-4 items-center truncate text-[11px] font-bold leading-none uppercase tracking-wide text-slate-400"
                                >
                                  Nro Caja
                                </label>
                                <input
                                  id="plt-interactive-nro_caja"
                                  type="text"
                                  maxLength={10}
                                  autoComplete="off"
                                  value={activeRow.nro_caja ?? ''}
                                  onChange={(e) =>
                                    onPatchRow(selectedIdx, { nro_caja: e.target.value as any })
                                  }
                                  className={`${fieldCls} text-center font-mono`}
                                />
                              </div>

                              <PltNumericField
                                id="plt-interactive-from_m"
                                field="from_m"
                                label="From"
                                unit="m"
                                value={activeRow.from_m}
                                min={activeDepthBounds.min}
                                max={activeDepthBounds.max ?? undefined}
                                step={0.05}
                                accent="cyan"
                                error={invertedInterval ? 'Debe ser < To' : null}
                                onCommit={(val) =>
                                  onPatchRow(selectedIdx, { from_m: val ?? ('' as any) })
                                }
                              />

                              <PltNumericField
                                id="plt-interactive-to_m"
                                field="to_m"
                                label="To"
                                unit="m"
                                value={activeRow.to_m}
                                min={activeDepthBounds.min}
                                max={activeDepthBounds.max ?? undefined}
                                step={0.05}
                                accent="cyan"
                                error={invertedInterval ? 'Debe ser > From' : null}
                                warning={!invertedInterval ? toWarning : null}
                                onCommit={(val) =>
                                  onPatchRow(selectedIdx, { to_m: val ?? ('' as any) })
                                }
                              />
                            </div>

                            {/* Fila 2: Corrida Desde / Hasta autocompletada en solo lectura desde LGG */}
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 border-t border-navy-800/35 pt-2.5">
                              <div className="flex flex-col gap-1 min-w-0">
                                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                                  <Lock size={10} className="shrink-0 opacity-80" />
                                  <span className="truncate">Corrida Desde (LGG)</span>
                                </span>
                                <div
                                  id="plt-interactive-corrida_desde"
                                  tabIndex={-1}
                                  aria-readonly="true"
                                  title="Autocompletado en solo lectura desde la corrida LGG coincidente"
                                  className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2.5 flex items-center justify-between font-mono cursor-default focus:outline-none ${lggSurfaceCls}`}
                                >
                                  <span className="text-xs font-black tabular-nums">
                                    {cDeVal !== null ? cDeVal.toFixed(2) : '—'}
                                  </span>
                                  <span className="text-[10px] font-bold opacity-75 font-sans">
                                    m
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-col gap-1 min-w-0">
                                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                                  <Lock size={10} className="shrink-0 opacity-80" />
                                  <span className="truncate">Corrida Hasta (LGG)</span>
                                </span>
                                <div
                                  id="plt-interactive-corrida_hasta"
                                  tabIndex={-1}
                                  aria-readonly="true"
                                  title="Autocompletado en solo lectura desde la corrida LGG coincidente"
                                  className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2.5 flex items-center justify-between font-mono cursor-default focus:outline-none ${lggSurfaceCls}`}
                                >
                                  <span className="text-xs font-black tabular-nums">
                                    {cHaVal !== null ? cHaVal.toFixed(2) : '—'}
                                  </span>
                                  <span className="text-[10px] font-bold opacity-75 font-sans">
                                    m
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-col gap-1 min-w-0">
                                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                                  <Lock size={10} className="shrink-0 opacity-80" />
                                  <span className="truncate">Corrida LGG Asignada</span>
                                </span>
                                <div
                                  id="plt-interactive-long_de_corrida_m"
                                  tabIndex={-1}
                                  aria-readonly="true"
                                  className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2.5 flex items-center justify-center font-mono text-xs font-black truncate focus:outline-none ${lggSurfaceCls}`}
                                >
                                  {activeMatchedLgg.status === 'EXACT' && activeMatchedLgg.corrida
                                    ? `#${activeMatchedLgg.index + 1} · ${
                                        cLen !== null ? `${cLen.toFixed(2)} m` : 'OK'
                                      }${
                                        activeMatchedLgg.corrida.lito1
                                          ? ` · ${activeMatchedLgg.corrida.lito1}`
                                          : ''
                                      }`
                                    : activeMatchedLgg.status === 'PARTIAL'
                                    ? `Fuera de corrida #${activeMatchedLgg.index + 1}`
                                    : activeMatchedLgg.status === 'ORPHAN'
                                    ? 'Sin coincidencia LGG'
                                    : '—'}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Sub-bloque 2: Geometría Cilíndrica, Protocolo y Carga */}
                      <div className="plt-subblock-surface rounded-xl border p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                            Geometría, Carga P y Trazabilidad del Ensayo
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 items-start">
                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="plt-interactive-diametro_taladro_nominacion"
                              className="flex h-4 items-center truncate text-[11px] font-bold leading-none uppercase tracking-wide text-slate-400"
                            >
                              Diám. Taladro
                            </label>
                            <select
                              id="plt-interactive-diametro_taladro_nominacion"
                              value={activeRow.diametro_taladro_nominacion || ''}
                              onChange={(e) =>
                                onPatchRow(selectedIdx, {
                                  diametro_taladro_nominacion: e.target.value,
                                })
                              }
                              className={fieldCls}
                            >
                              <option value="" className="bg-navy-950 text-slate-400">—</option>
                              {PLT_DIAMETER_OPTIONS.map((d) => (
                                <option key={d} value={d} className="bg-navy-950 text-slate-100">
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>

                          <PltNumericField
                            id="plt-interactive-d_mm"
                            field="d_mm"
                            label="Diámetro D"
                            unit="mm"
                            value={activeRow.d_mm}
                            step={0.5}
                            accent="sky"
                            onCommit={(val) =>
                              onPatchRow(selectedIdx, { d_mm: val ?? ('' as any) })
                            }
                          />

                          <PltNumericField
                            id="plt-interactive-p_instr_kn"
                            field="p_instr_kn"
                            label="Fuerza P"
                            unit="kN"
                            value={activeRow.p_instr_kn}
                            step={0.25}
                            accent={
                              (safePositiveNum(activeRow.p_instr_kn) ?? 0) > 60 ? 'amber' : 'rose'
                            }
                            warning={
                              (safePositiveNum(activeRow.p_instr_kn) ?? 0) > 60
                                ? '> 60 kN · Documentar'
                                : null
                            }
                            onCommit={(val) =>
                              onPatchRow(selectedIdx, { p_instr_kn: val ?? ('' as any) })
                            }
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 border-t border-navy-800/35 pt-2.5 items-start">
                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="plt-interactive-tipo_de_ensayo"
                              className="flex h-4 items-center truncate text-[11px] font-bold leading-none uppercase tracking-wide text-slate-400"
                            >
                              Tipo de ensayo
                            </label>
                            <select
                              id="plt-interactive-tipo_de_ensayo"
                              value={activeRow.tipo_de_ensayo || ''}
                              onChange={(e) =>
                                onPatchRow(selectedIdx, { tipo_de_ensayo: e.target.value })
                              }
                              className={fieldCls}
                            >
                              <option value="" className="bg-navy-950 text-slate-400">—</option>
                              {PLT_TEST_TYPE_OPTIONS.map((t) => (
                                <option key={t.code} value={t.code} className="bg-navy-950 text-slate-100">
                                  {t.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="plt-interactive-fecha"
                              className="flex h-4 items-center truncate text-[11px] font-bold leading-none uppercase tracking-wide text-slate-400"
                            >
                              Fecha ensayo
                            </label>
                            <input
                              id="plt-interactive-fecha"
                              type="date"
                              value={normalizePltFecha(activeRow.fecha)}
                              onChange={(e) => onPatchRow(selectedIdx, { fecha: e.target.value })}
                              className={`${fieldCls} font-mono`}
                            />
                          </div>

                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="plt-interactive-ejecutadoPor"
                              className="flex h-4 items-center truncate text-[11px] font-bold leading-none uppercase tracking-wide text-slate-400"
                            >
                              Ejecutado por
                            </label>
                            <GeologoCombobox
                              id="plt-interactive-ejecutadoPor"
                              apiBase={apiBase}
                              policyModule="plt"
                              policyField="ejecutadoPor"
                              disallowNumericAndMinusOne
                              suggestions={executorSuggestions}
                              placeholder="Siglas..."
                              value={activeRow.ejecutadoPor || ''}
                              onChange={(v) => onPatchRow(selectedIdx, { ejecutadoPor: v })}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Sub-bloque 3: Modos de Rotura separados (Tipo de Rotura centrado) */}
                      <div className="grid gap-3 sm:grid-cols-2 items-stretch">
                        <div
                          id="plt-interactive-direccion_rotura_code"
                          className="plt-subblock-surface rounded-xl border p-3.5 space-y-2.5 flex flex-col justify-between"
                        >
                          <span className="block text-[11px] font-black uppercase tracking-widest text-slate-400">
                            Dirección de Rotura
                          </span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {PLT_DIRECTION_OPTIONS.map((opt) => {
                              const active =
                                String(activeRow.direccion_rotura_code || '').toUpperCase() ===
                                opt.code.toUpperCase();
                              return (
                                <button
                                  key={opt.code}
                                  type="button"
                                  onClick={() =>
                                    onPatchRow(selectedIdx, {
                                      direccion_rotura_code: active ? '' : opt.code,
                                    })
                                  }
                                  className={`rounded-lg border px-2.5 py-2 text-left text-xs font-bold transition-all cursor-pointer ${
                                    active
                                      ? 'border-sky-500 bg-sky-600 text-white shadow-sm'
                                      : 'plt-toggle-idle'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div
                          id="plt-interactive-tipo_rotura_code"
                          className="plt-subblock-surface rounded-xl border p-3.5 flex flex-col gap-2"
                        >
                          <span className="block shrink-0 text-[11px] font-black uppercase tracking-widest text-slate-400">
                            Tipo de Rotura
                          </span>
                          <div className="flex flex-1 items-center justify-center w-full">
                            <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-1.5 w-full">
                              {PLT_ROTURE_OPTIONS.map((opt) => {
                                const active =
                                  String(activeRow.tipo_rotura_code || '').toUpperCase() === opt.code;
                                return (
                                  <button
                                    key={opt.code}
                                    type="button"
                                    onClick={() =>
                                      onPatchRow(selectedIdx, {
                                        tipo_rotura_code: active ? '' : opt.code,
                                      })
                                    }
                                    className={`rounded-lg border px-1.5 py-2 text-center text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                                      active
                                        ? opt.code === 'M'
                                          ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm'
                                          : 'border-amber-500 bg-amber-600 text-white shadow-sm'
                                        : 'plt-toggle-idle'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Sub-bloque 3: Resultados Calculados con Tooltips de Fórmula + Banner ISRM */}
                      <div className="plt-subblock-surface rounded-xl border p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                            Resultados Calculados y Clasificación ISRM
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                          <div className="flex flex-col gap-1 min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                              Long. (mm)
                            </span>
                            <FormulaTooltipTrigger
                              formulaId="plt_long_muestra"
                              params={{
                                from: activeRow.from_m ?? '—',
                                to: activeRow.to_m ?? '—',
                                val: activeRow.long_de_muestra_mm ?? '—',
                              }}
                              position="top"
                              enabled={showFormulas}
                            >
                              <div
                                id="plt-interactive-long_de_muestra_mm"
                                tabIndex={-1}
                                aria-readonly="true"
                                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center gap-1 font-mono cursor-help focus:outline-none ${
                                  safeNumOrNull(activeRow.long_de_muestra_mm) !== null
                                    ? 'plt-computed-slate'
                                    : 'plt-computed-neutral'
                                }`}
                              >
                                <span className="text-xs font-black tabular-nums">
                                  {safeNumOrNull(activeRow.long_de_muestra_mm) !== null
                                    ? Number(activeRow.long_de_muestra_mm).toFixed(1)
                                    : '—'}
                                </span>
                              </div>
                            </FormulaTooltipTrigger>
                          </div>

                          <div className="flex flex-col gap-1 min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                              Factor f
                            </span>
                            <FormulaTooltipTrigger
                              formulaId="plt_fact_corr"
                              params={{
                                d: activeRow.d_mm ?? '—',
                                val: activeRow.fact_corr ?? '—',
                              }}
                              position="top"
                              enabled={showFormulas}
                            >
                              <div
                                id="plt-interactive-fact_corr"
                                tabIndex={-1}
                                aria-readonly="true"
                                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center font-mono cursor-help focus:outline-none ${
                                  safeNumOrNull(activeRow.fact_corr) !== null
                                    ? 'plt-computed-cyan'
                                    : 'plt-computed-neutral'
                                }`}
                              >
                                <span className="text-xs font-black tabular-nums">
                                  {safeNumOrNull(activeRow.fact_corr) !== null
                                    ? Number(activeRow.fact_corr).toFixed(3)
                                    : '—'}
                                </span>
                              </div>
                            </FormulaTooltipTrigger>
                          </div>

                          <div className="flex flex-col gap-1 min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                              Is (MPa)
                            </span>
                            <FormulaTooltipTrigger
                              formulaId="plt_is_mpa"
                              params={{
                                p: activeRow.p_instr_kn ?? '—',
                                d: activeRow.d_mm ?? '—',
                                val: activeRow.is_mpa ?? '—',
                              }}
                              position="top"
                              enabled={showFormulas}
                            >
                              <div
                                id="plt-interactive-is_mpa"
                                tabIndex={-1}
                                aria-readonly="true"
                                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center font-mono cursor-help focus:outline-none ${
                                  safeNumOrNull(activeRow.is_mpa) !== null
                                    ? 'plt-computed-indigo'
                                    : 'plt-computed-neutral'
                                }`}
                              >
                                <span className="text-xs font-black tabular-nums">
                                  {safeNumOrNull(activeRow.is_mpa) !== null
                                    ? Number(activeRow.is_mpa).toFixed(2)
                                    : '—'}
                                </span>
                              </div>
                            </FormulaTooltipTrigger>
                          </div>

                          <div className="flex flex-col gap-1 min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                              Is(50) (MPa)
                            </span>
                            <FormulaTooltipTrigger
                              formulaId="plt_is50"
                              params={{
                                is: activeRow.is_mpa ?? '—',
                                f: activeRow.fact_corr ?? '—',
                                val: activeRow.is_50_mpa ?? '—',
                              }}
                              position="top"
                              enabled={showFormulas}
                            >
                              <div
                                id="plt-interactive-is_50_mpa"
                                tabIndex={-1}
                                aria-readonly="true"
                                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center font-mono cursor-help focus:outline-none ${
                                  safeNumOrNull(activeRow.is_50_mpa) !== null
                                    ? 'plt-computed-slate'
                                    : 'plt-computed-neutral'
                                }`}
                              >
                                <span className="text-xs font-black tabular-nums">
                                  {safeNumOrNull(activeRow.is_50_mpa) !== null
                                    ? Number(activeRow.is_50_mpa).toFixed(2)
                                    : '—'}
                                </span>
                              </div>
                            </FormulaTooltipTrigger>
                          </div>

                          <div className="flex flex-col gap-1 min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                              Factor K
                            </span>
                            <FormulaTooltipTrigger
                              formulaId="plt_factor_k"
                              params={{
                                lito1: activeRow.litologia_1,
                                lito2: activeRow.litologia_2,
                                lito3: activeRow.litologia_3,
                                val: activeRow.factor_k ?? '—',
                              }}
                              position="top"
                              enabled={showFormulas}
                            >
                              <div
                                id="plt-interactive-factor_k"
                                tabIndex={-1}
                                aria-readonly="true"
                                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center font-mono cursor-help focus:outline-none ${
                                  safePositiveNum(activeRow.factor_k) !== null
                                    ? 'plt-computed-amber'
                                    : 'plt-computed-neutral'
                                }`}
                              >
                                <span className="text-xs font-black tabular-nums">
                                  {safePositiveNum(activeRow.factor_k) !== null
                                    ? Number(activeRow.factor_k).toFixed(2)
                                    : '—'}
                                </span>
                              </div>
                            </FormulaTooltipTrigger>
                          </div>

                          <div className="flex flex-col gap-1 min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
                              UCS (MPa)
                            </span>
                            <FormulaTooltipTrigger
                              formulaId="plt_ucs"
                              params={{
                                is50: activeRow.is_50_mpa ?? '—',
                                k: activeRow.factor_k ?? '—',
                                val: activeRow.ucs ?? '—',
                              }}
                              position="top"
                              enabled={showFormulas}
                            >
                              <div
                                id="plt-interactive-ucs"
                                tabIndex={-1}
                                aria-readonly="true"
                                className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-2 flex items-center justify-center font-mono cursor-help focus:outline-none ${
                                  safeNumOrNull(activeRow.ucs) !== null
                                    ? 'plt-computed-emerald'
                                    : 'plt-computed-neutral'
                                }`}
                              >
                                <span className="text-xs font-black tabular-nums">
                                  {safeNumOrNull(activeRow.ucs) !== null
                                    ? Number(activeRow.ucs).toFixed(1)
                                    : '—'}
                                </span>
                              </div>
                            </FormulaTooltipTrigger>
                          </div>
                        </div>

                        {activeIsrm && (
                          <FormulaTooltipTrigger
                            formulaId="plt_isrm"
                            params={{
                              ucs: safeNumOrNull(activeRow.ucs) ?? undefined,
                              val: activeIsrm.code || '—',
                            }}
                            position="top"
                            enabled={showFormulas}
                          >
                            <div
                              id="plt-interactive-isrm_indice_r"
                              tabIndex={-1}
                              aria-live="polite"
                              className={`h-[34px] rounded-lg border-[1.5px] border-dashed px-3 flex items-center justify-between gap-2 transition-colors cursor-help focus:outline-none ${activeIsrm.palette.surface}`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <activeIsrm.Icon size={15} className="shrink-0" aria-hidden="true" />
                                <span className="text-xs font-black truncate">
                                  {activeIsrm.code
                                    ? `Clasificación ISRM · ${activeIsrm.code}${
                                        activeIsrm.denom ? `: ${activeIsrm.denom}` : ''
                                      }`
                                    : 'Clasificación ISRM: Completa dimensiones D, fuerza P y factor K'}
                                </span>
                              </span>
                              {activeIsrm.code && safeNumOrNull(activeRow.ucs) !== null && (
                                <span className="shrink-0 font-mono text-[11px] font-black">
                                  {Number(activeRow.ucs).toFixed(1)} MPa
                                </span>
                              )}
                            </div>
                          </FormulaTooltipTrigger>
                        )}
                      </div>

                      {/* Sub-bloque 4: Coordenadas WGS84 + Observaciones + Litología individual opcional */}
                      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 items-stretch">
                        <div className="plt-subblock-surface rounded-xl border p-3 space-y-2 lg:col-span-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Compass size={13} className="text-sky-500" />
                              <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                                Coordenadas WGS84 · {activeRow.nro_muestra || 'Muestra'}
                              </span>
                            </div>
                            {collar && (
                              <button
                                type="button"
                                onClick={copyCollarCoordsToActive}
                                className="plt-btn-sky inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer"
                                title="Copiar coordenadas Este, Norte y Cota del collar del sondaje"
                              >
                                <Copy size={10} />
                                <span>Copiar de collar</span>
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <PltNumericField
                              id="plt-interactive-este_m"
                              field="este_m"
                              label="Este"
                              unit="m"
                              value={activeRow.este_m}
                              placeholder="Este (X)"
                              onCommit={(val) =>
                                onPatchRow(selectedIdx, { este_m: val ?? ('' as any) })
                              }
                            />
                            <PltNumericField
                              id="plt-interactive-norte_m"
                              field="norte_m"
                              label="Norte"
                              unit="m"
                              value={activeRow.norte_m}
                              placeholder="Norte (Y)"
                              onCommit={(val) =>
                                onPatchRow(selectedIdx, { norte_m: val ?? ('' as any) })
                              }
                            />
                            <PltNumericField
                              id="plt-interactive-elevacion_msnm"
                              field="elevacion_msnm"
                              label="Elevación"
                              unit="msnm"
                              value={activeRow.elevacion_msnm}
                              placeholder="Elevación"
                              onCommit={(val) =>
                                onPatchRow(selectedIdx, { elevacion_msnm: val ?? ('' as any) })
                              }
                            />
                          </div>
                        </div>

                        <div className="plt-subblock-surface rounded-xl border p-3 space-y-2 lg:col-span-7">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor="plt-interactive-observaciones"
                              className="text-[11px] font-black uppercase tracking-widest text-slate-400"
                            >
                              Observaciones del Ensayo
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowSpecimenOverride((v) => !v)}
                              className="text-[11px] font-bold text-cyan-600 hover:underline dark:text-cyan-400 cursor-pointer"
                            >
                              {showSpecimenOverride
                                ? 'Ocultar litología individual'
                                : '¿Litología distinta en este ensayo?'}
                            </button>
                          </div>
                          <input
                            id="plt-interactive-observaciones"
                            type="text"
                            maxLength={300}
                            placeholder="Notas específicas del testigo o falla..."
                            value={activeRow.observaciones || ''}
                            onChange={(e) =>
                              onPatchRow(selectedIdx, { observaciones: e.target.value })
                            }
                            className={fieldCls}
                          />
                        </div>
                      </div>

                      {showSpecimenOverride && (
                        <div id="plt-interactive-lito-specimen" className="plt-subblock-surface rounded-xl border p-3">
                          <PltLithologySelector
                            title={`Clasificación Litológica · ${activeRow.nro_muestra || 'Muestra'}`}
                            lito1={activeRow.litologia_1}
                            lito2={activeRow.litologia_2}
                            lito3={activeRow.litologia_3}
                            grupo={activeRow.tipo_litologico}
                            factorK={activeRow.factor_k}
                            proyecto={effectiveProject}
                            showFormulas={showFormulas}
                            onChangeField={(k, v) => {
                              if (k === 'factor_k') {
                                onPatchRow(
                                  selectedIdx,
                                  { factor_k: (v ?? '') as any },
                                  { recomputeLithology: false }
                                );
                              } else {
                                onPatchRow(
                                  selectedIdx,
                                  { [k]: String(v ?? '') },
                                  { recomputeLithology: true }
                                );
                              }
                            }}
                          />
                        </div>
                      )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ================================================================
          MATRIZ DE ESPECÍMENES (Importar / Exportar / Tabla limpia)
          ================================================================ */}
      {computedRows.length > 0 && (
        <section
          aria-label="Tabla de registro del lote de muestras"
          className="plt-section-card rounded-2xl border p-4 sm:p-5 space-y-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800/80 pb-3">
            <div className="flex items-center gap-2.5">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                Tabla de registro del lote de muestras
              </h4>
              <span className="rounded-md border border-navy-800 bg-navy-900/50 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-400">
                {computedRows.length} {computedRows.length === 1 ? 'ensayo' : 'ensayos'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenImport}
                className="plt-btn-teal inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer"
              >
                <Upload size={13} aria-hidden="true" />
                <span>Importar CSV / XLSX</span>
              </button>
              <button
                type="button"
                onClick={onExportExcel}
                disabled={computedRows.length === 0}
                className="plt-btn-emerald inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Download size={13} aria-hidden="true" />
                <span>Exportar Excel</span>
              </button>
              <button
                type="button"
                onClick={() => onAddSpecimenFromCorrida(selectedCorridaObj ?? undefined)}
                className="plt-btn-cyan inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold shadow-sm transition-colors cursor-pointer"
              >
                <Plus size={13} aria-hidden="true" />
                <span>Agregar ensayo</span>
              </button>
            </div>
          </div>

          <div className="plt-table-shell overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead className="plt-table-head text-xs font-bold">
                <tr>
                  <th className="w-20 px-2 py-2.5 text-center">Muestra</th>
                  <th className="min-w-[170px] px-2 py-2.5 text-center">Código</th>
                  <th className="w-20 px-1.5 py-2.5 text-center">From (m)</th>
                  <th className="w-20 px-1.5 py-2.5 text-center">To (m)</th>
                  <th className="w-20 px-1.5 py-2.5 text-center">D (mm)</th>
                  <th className="w-20 px-1.5 py-2.5 text-center">L (mm)</th>
                  <th className="w-20 px-1.5 py-2.5 text-center">P (kN)</th>
                  <th className="w-24 px-1.5 py-2.5 text-center">Dirección</th>
                  <th className="w-24 px-1.5 py-2.5 text-center">Rotura</th>
                  <th className="w-16 px-2 py-2.5 text-center">Is(50)</th>
                  <th className="w-16 px-2 py-2.5 text-center">UCS</th>
                  <th className="w-16 px-2 py-2.5 text-center">ISRM</th>
                  <th className="w-14 px-2 py-2.5 text-center">Acción</th>
                </tr>
              </thead>
              <tbody>
                {computedRows.map((row, idx) => {
                  const isSel = idx === selectedIdx;
                  const sampleLabel = row.nro_muestra || `M${String(idx + 1).padStart(2, '0')}`;
                  const isrmCls = row.isrm_indice_r || '';

                  return (
                    <tr
                      key={row.id ?? idx}
                      onClick={() => onSelectRow(idx)}
                      className={`plt-table-row border-t cursor-pointer transition-colors ${
                        isSel ? 'plt-table-row-selected' : ''
                      }`}
                    >
                      <td className="px-2 py-1.5 text-center">
                        <span
                          className={`inline-flex h-7 min-w-[2.4rem] items-center justify-center rounded-lg px-1.5 font-mono text-xs font-black ${
                            isSel ? 'bg-cyan-600 text-white' : 'plt-toggle-idle border'
                          }`}
                        >
                          {sampleLabel}
                        </span>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          readOnly
                          aria-label={`Código muestra fila ${idx + 1}`}
                          value={formatSampleCode(activeTaladroName, sampleLabel)}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectRow(idx);
                          }}
                          className="plt-input-surface w-full rounded-lg border px-2 py-1.5 font-mono text-xs font-bold focus:outline-none"
                        />
                      </td>
                      {(['from_m', 'to_m', 'd_mm'] as const).map((k) => {
                        const lim = getPltFieldLimits(k);
                        return (
                          <td key={k} className="px-1.5 py-1.5">
                            <input
                              type="text"
                              inputMode="decimal"
                              aria-label={`${k} fila ${idx + 1}`}
                              placeholder="—"
                              value={row[k] ?? ''}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectRow(idx);
                              }}
                              onChange={(e) => {
                                const s = sanitizePltDecimal(
                                  e.target.value,
                                  lim.intDigits,
                                  lim.decDigits
                                );
                                if (!s) {
                                  onPatchRow(idx, { [k]: '' as any });
                                } else if (!s.endsWith('.')) {
                                  const n = Number(s);
                                  onPatchRow(idx, { [k]: Number.isFinite(n) ? n : (s as any) });
                                } else {
                                  onPatchRow(idx, { [k]: s as any });
                                }
                              }}
                              onBlur={(e) => {
                                const clean = String(e.target.value || '')
                                  .trim()
                                  .replace(',', '.');
                                if (!clean) {
                                  onPatchRow(idx, { [k]: '' as any });
                                  return;
                                }
                                const n = Number(clean);
                                if (!Number.isFinite(n)) {
                                  onPatchRow(idx, { [k]: '' as any });
                                  return;
                                }
                                let clamped = Number(n.toFixed(lim.decDigits));
                                if (k === 'from_m' || k === 'to_m') {
                                  const rowMeta = getRowCorridaMeta(row);
                                  const minB = rowMeta.de !== null ? rowMeta.de : 0;
                                  const maxB = rowMeta.a !== null ? rowMeta.a : maxDrillDepth;
                                  if (clamped < minB) clamped = minB;
                                  if (maxB !== null && clamped > maxB) clamped = maxB;
                                }
                                onPatchRow(idx, { [k]: clamped });
                              }}
                              className="plt-input-surface w-full rounded-lg border px-2 py-1.5 text-right font-mono text-xs font-semibold tabular-nums focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
                            />
                          </td>
                        );
                      })}
                      <td className="px-1.5 py-1.5 text-right font-mono font-bold text-slate-300 tabular-nums">
                        {safeNumOrNull(row.long_de_muestra_mm) !== null
                          ? Number(row.long_de_muestra_mm).toFixed(1)
                          : '—'}
                      </td>
                      <td className="px-1.5 py-1.5">
                        {(() => {
                          const lim = getPltFieldLimits('p_instr_kn');
                          return (
                            <input
                              type="text"
                              inputMode="decimal"
                              aria-label={`p_instr_kn fila ${idx + 1}`}
                              placeholder="—"
                              value={row.p_instr_kn ?? ''}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectRow(idx);
                              }}
                              onChange={(e) => {
                                const s = sanitizePltDecimal(
                                  e.target.value,
                                  lim.intDigits,
                                  lim.decDigits
                                );
                                if (!s) {
                                  onPatchRow(idx, { p_instr_kn: '' as any });
                                } else if (!s.endsWith('.')) {
                                  const n = Number(s);
                                  onPatchRow(idx, { p_instr_kn: Number.isFinite(n) ? n : (s as any) });
                                } else {
                                  onPatchRow(idx, { p_instr_kn: s as any });
                                }
                              }}
                              onBlur={(e) => {
                                const clean = String(e.target.value || '')
                                  .trim()
                                  .replace(',', '.');
                                if (!clean) {
                                  onPatchRow(idx, { p_instr_kn: '' as any });
                                  return;
                                }
                                const n = Number(clean);
                                onPatchRow(idx, {
                                  p_instr_kn: Number.isFinite(n)
                                    ? Number(n.toFixed(lim.decDigits))
                                    : ('' as any),
                                });
                              }}
                              className="plt-input-surface w-full rounded-lg border px-2 py-1.5 text-right font-mono text-xs font-semibold tabular-nums focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
                            />
                          );
                        })()}
                      </td>
                      <td className="px-1.5 py-1.5">
                        <select
                          aria-label={`Dirección fila ${idx + 1}`}
                          value={row.direccion_rotura_code || ''}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectRow(idx);
                          }}
                          onChange={(e) =>
                            onPatchRow(idx, { direccion_rotura_code: e.target.value })
                          }
                          className="plt-input-surface w-full rounded-lg border px-2 py-1.5 font-mono text-xs font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
                        >
                          <option value="" className="bg-navy-950 text-slate-400">—</option>
                          {PLT_DIRECTION_OPTIONS.map((d) => (
                            <option key={d.code} value={d.code} className="bg-navy-950 text-slate-100">
                              {d.code}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-1.5 py-1.5">
                        <select
                          aria-label={`Rotura fila ${idx + 1}`}
                          value={row.tipo_rotura_code || ''}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectRow(idx);
                          }}
                          onChange={(e) =>
                            onPatchRow(idx, { tipo_rotura_code: e.target.value })
                          }
                          className="plt-input-surface w-full rounded-lg border px-2 py-1.5 font-mono text-xs font-extrabold focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
                        >
                          <option value="" className="bg-navy-950 text-slate-400">—</option>
                          {PLT_ROTURE_OPTIONS.map((r) => (
                            <option key={r.code} value={r.code} className="bg-navy-950 text-slate-100">
                              {r.code}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono font-bold text-sky-600 dark:text-sky-300 tabular-nums">
                        <FormulaTooltipTrigger
                          formulaId="plt_is50"
                          params={{
                            is: row.is_mpa ?? '—',
                            f: row.fact_corr ?? '—',
                            val: row.is_50_mpa ?? '—',
                          }}
                          position="top"
                          enabled={showFormulas}
                          className="cursor-help"
                        >
                          {safeNumOrNull(row.is_50_mpa) !== null
                            ? Number(row.is_50_mpa).toFixed(2)
                            : '—'}
                        </FormulaTooltipTrigger>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono font-black text-amber-600 dark:text-amber-300 tabular-nums">
                        <FormulaTooltipTrigger
                          formulaId="plt_ucs"
                          params={{
                            is50: row.is_50_mpa ?? '—',
                            k: row.factor_k ?? '—',
                            val: row.ucs ?? '—',
                          }}
                          position="top"
                          enabled={showFormulas}
                          className="cursor-help"
                        >
                          {safeNumOrNull(row.ucs) !== null ? Number(row.ucs).toFixed(1) : '—'}
                        </FormulaTooltipTrigger>
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <FormulaTooltipTrigger
                          formulaId="plt_isrm"
                          params={{
                            ucs: safeNumOrNull(row.ucs) ?? undefined,
                            val: isrmCls || '—',
                          }}
                          position="top"
                          enabled={showFormulas}
                          className="cursor-help"
                        >
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-black ${isrmBadge(
                              isrmCls
                            )}`}
                          >
                            {isrmCls || '—'}
                          </span>
                        </FormulaTooltipTrigger>
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            requestDeleteRow(idx);
                          }}
                          title="Eliminar ensayo"
                          aria-label={`Eliminar fila ${formatSampleCode(activeTaladroName, sampleLabel)}`}
                          className="plt-btn-rose inline-flex items-center justify-center rounded-md border p-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal de Confirmación al cambiar a Vista Tabla (idéntico a Mapeo / Logueo) */}
      {switchTableModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="plt-switch-table-title"
            className="fixed inset-0 view-modal z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs text-left"
            onClick={() => setSwitchTableModalOpen(false)}
          >
            <div
              className="plt-modal-in w-full max-w-md rounded-2xl border border-navy-800 bg-navy-950 p-5 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400 shrink-0">
                    <Table2 size={20} />
                  </span>
                  <div>
                    <h3 id="plt-switch-table-title" className="text-sm font-black text-slate-100">
                      ¿Cambiar a Vista Tabla?
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Modo hoja de cálculo y Análisis QA/QC PLT
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSwitchTableModalOpen(false)}
                  aria-label="Cerrar confirmación"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-navy-800/70 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5 text-xs text-emerald-400">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <p className="font-semibold leading-relaxed">
                  Todos los cambios realizados en los ensayos PLT se mantendrán intactos; no perderás ninguna edición al cambiar de vista.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSwitchTableModalOpen(false)}
                  className="plt-toggle-idle h-9 px-4 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSwitchTableModalOpen(false);
                    onSwitchToTable();
                  }}
                  className="plt-btn-amber inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border-2 text-xs font-black transition-colors cursor-pointer"
                >
                  <Table2 size={14} />
                  <span>Sí, cambiar a Vista Tabla</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal de Confirmación de Eliminación */}
      {deleteCandidateRow &&
        deleteCandidateIdx !== null &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar eliminación de ensayo PLT"
            onClick={() => setDeleteCandidateIdx(null)}
            className="fixed inset-0 view-modal z-50 flex items-center justify-center bg-navy-950/80 p-4 backdrop-blur-md animate-fade-in text-left"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="glass-panel w-full max-w-md overflow-hidden rounded-2xl border border-navy-800 bg-navy-950 text-slate-100 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-navy-800 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg bg-rose-500/15 p-2 text-rose-500">
                    <Trash2 size={17} />
                  </span>
                  <div>
                    <h4 className="text-sm font-extrabold">
                      Eliminar muestra{' '}
                      {formatSampleCode(activeTaladroName, deleteCandidateRow.nro_muestra)}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Este ensayo ya tiene datos ingresados
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteCandidateIdx(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-slate-100"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3 p-5 text-xs text-slate-300">
                <p>
                  Se eliminará el registro{' '}
                  <strong className="font-mono text-slate-100">
                    {formatSampleCode(activeTaladroName, deleteCandidateRow.nro_muestra)}
                  </strong>
                  {safePositiveNum(deleteCandidateRow.p_instr_kn) !== null && (
                    <> (Fuerza P = {Number(deleteCandidateRow.p_instr_kn).toFixed(2)} kN)</>
                  )}
                  . Recuerda guardar los cambios del sondaje para persistir en SQL Server.
                </p>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDeleteCandidateIdx(null)}
                    className="plt-toggle-idle rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = deleteCandidateIdx;
                      setDeleteCandidateIdx(null);
                      onDeleteRow(target);
                    }}
                    className="plt-btn-rose inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>Eliminar ensayo</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
