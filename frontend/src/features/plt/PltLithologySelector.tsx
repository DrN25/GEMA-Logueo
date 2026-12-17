import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { FormulaTooltipTrigger } from '../../components/common/FormulaTooltip';
import {
  LITHOLOGY_GROUP_COLORS,
  normalizeLithologyGroup,
  resolveLithologyStyleEntry,
} from '../../utils/catalogData';
import { getProjectLithologyOptions, resolveLithologyDerived } from '../lgg/lggUiHelpers';
import { getContrastTextForHex } from './PltLithoBadge';
import { getPltFieldLimits, sanitizePltDecimal } from './pltFormulas';

interface PltLithologySelectorProps {
  title?: string;
  lito1?: string | null;
  lito2?: string | null;
  lito3?: string | null;
  grupo?: string | null;
  factorK?: number | string | null;
  proyecto?: string | null;
  showFormulas?: boolean;
  headerRight?: ReactNode;
  onChangeField: (
    field: 'litologia_1' | 'litologia_2' | 'litologia_3' | 'factor_k',
    value: string | number | null
  ) => void;
}

export default function PltLithologySelector({
  title = 'Clasificación Litológica',
  lito1,
  lito2,
  lito3,
  grupo,
  factorK,
  proyecto,
  showFormulas = true,
  headerRight,
  onChangeField,
}: PltLithologySelectorProps) {
  const uid = useId();
  const l1Clean = String(lito1 || '').trim().toUpperCase();
  const l2Clean = String(lito2 || '').trim().toUpperCase();
  const l3Clean = String(lito3 || '').trim().toUpperCase();

  const { lito1Options, lito2Options, lito3Options } = useMemo(
    () => getProjectLithologyOptions(proyecto, l1Clean, l2Clean),
    [proyecto, l1Clean, l2Clean]
  );

  const l1List =
    l1Clean && !lito1Options.includes(l1Clean) ? [l1Clean, ...lito1Options] : lito1Options;
  const l2List =
    l2Clean && !lito2Options.includes(l2Clean) ? [l2Clean, ...lito2Options] : lito2Options;
  const l3List =
    l3Clean && !lito3Options.includes(l3Clean) ? [l3Clean, ...lito3Options] : lito3Options;

  const isLito2Disabled = (!l1Clean || l1Clean === '-1') && !l2Clean;
  const isLito3Disabled =
    (!l1Clean || l1Clean === '-1' || !l2Clean || l2Clean === '-1') && !l3Clean;

  const derived = useMemo(
    () => resolveLithologyDerived(l1Clean, l2Clean, l3Clean, proyecto),
    [l1Clean, l2Clean, l3Clean, proyecto]
  );

  const groupRaw = String(grupo || derived.grupo || '').trim();
  const groupClean = groupRaw.toUpperCase();
  const groupKey = normalizeLithologyGroup(groupRaw);
  const groupPalette = LITHOLOGY_GROUP_COLORS[groupKey];
  const hasGroupColor = Boolean(groupClean && groupKey !== 'DESCONOCIDO' && groupPalette);
  const groupContrastText = useMemo(
    () => (hasGroupColor ? getContrastTextForHex(groupPalette.bg) : '#0f172a'),
    [hasGroupColor, groupPalette]
  );

  const kLimits = useMemo(() => getPltFieldLimits('factor_k'), []);
  const formatK = (v: unknown) => {
    if (v === null || v === undefined || v === '') return '';
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? String(n) : '';
  };

  const [kDraft, setKDraft] = useState<string>(() => formatK(factorK));
  const [kFocused, setKFocused] = useState(false);

  useEffect(() => {
    if (!kFocused) {
      setKDraft(formatK(factorK));
    }
  }, [factorK, kFocused]);

  const kNum = useMemo(() => {
    const t = kDraft.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [kDraft]);

  const kOutOfBounds = kNum !== null && (kNum < 5 || kNum > 30);

  const boxStyle = hasGroupColor
    ? {
        backgroundColor: groupPalette.bg,
        borderColor: groupPalette.solid,
      }
    : undefined;

  return (
    <div className="plt-subblock-surface rounded-xl border p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-0.5">
        <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">
          {title}
        </span>
        {headerRight}
      </div>

      {/* Selects Lito 1 / Lito 2 / Lito 3 con barra lateral cromática izquierda */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(
          [
            {
              key: 'litologia_1' as const,
              label: 'Lito 1',
              val: l1Clean,
              opts: l1List,
              disabled: false,
            },
            {
              key: 'litologia_2' as const,
              label: 'Lito 2',
              val: l2Clean,
              opts: l2List,
              disabled: isLito2Disabled,
            },
            {
              key: 'litologia_3' as const,
              label: 'Lito 3',
              val: l3Clean,
              opts: l3List,
              disabled: isLito3Disabled,
            },
          ] as const
        ).map((item) => {
          const style = resolveLithologyStyleEntry(item.val, proyecto);
          const selectId = `${uid}-${item.key}`;
          return (
            <div
              key={item.key}
              className={`min-w-0 space-y-1 ${item.disabled ? 'opacity-55' : ''}`}
              title={style?.name || item.label}
            >
              <label
                htmlFor={selectId}
                className="flex min-h-[18px] items-center truncate text-[11px] font-bold uppercase tracking-wider text-slate-400"
              >
                {item.label}
              </label>
              <div className="plt-input-surface flex h-[34px] items-stretch overflow-hidden rounded-lg border transition-colors focus-within:ring-1 focus-within:ring-cyan-500/60">
                <span
                  aria-hidden="true"
                  className="w-2.5 shrink-0 border-r border-navy-800 transition-colors"
                  style={{ backgroundColor: style?.bg || '#94a3b8' }}
                />
                <select
                  id={selectId}
                  value={item.val}
                  disabled={item.disabled}
                  onChange={(e) => onChangeField(item.key, e.target.value)}
                  className={`w-full min-w-0 bg-transparent px-2 py-1 font-mono text-xs font-black text-slate-100 focus:outline-none ${
                    item.disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <option value="" className="bg-navy-950 text-slate-400">
                    {item.disabled ? 'Bloq.' : '—'}
                  </option>
                  {item.opts.map((opt) => (
                    <option
                      key={opt}
                      value={opt}
                      className="bg-navy-950 text-slate-100"
                    >
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Grupo Litológico + Factor K */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="min-w-0 space-y-1">
          <span className="flex min-h-[18px] items-center truncate text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Tipo Litológico
          </span>
          <div
            aria-readonly="true"
            style={boxStyle}
            className={`flex h-[36px] items-center justify-center rounded-lg border-[1.5px] px-2 font-mono text-xs font-black uppercase tracking-wide transition-colors ${
              hasGroupColor
                ? 'border-solid shadow-xs'
                : 'plt-computed-neutral border-dashed'
            }`}
          >
            <span style={hasGroupColor ? { color: groupContrastText } : undefined} className="truncate">
              {groupClean || '—'}
            </span>
          </div>
        </div>

        <div className="min-w-0 space-y-1">
          <label
            htmlFor={`${uid}-factor_k`}
            className="flex min-h-[18px] items-center justify-between gap-1 truncate text-[11px] font-bold uppercase tracking-wider text-slate-400"
          >
            <span>
              Factor K{proyecto ? ` (${proyecto})` : ''}
            </span>
            {kOutOfBounds && (
              <span className="text-[10px] font-bold text-rose-500">Rango 5–30</span>
            )}
          </label>
          <FormulaTooltipTrigger
            formulaId="plt_factor_k"
            params={{
              lito1: l1Clean,
              lito2: l2Clean,
              lito3: l3Clean,
              val: kNum ?? (factorK !== null && factorK !== undefined && String(factorK).trim() !== '' ? factorK : '—'),
            }}
            position="top"
            enabled={showFormulas}
          >
            <div
              style={kNum !== null && hasGroupColor ? boxStyle : undefined}
              className={`flex h-[36px] items-center justify-center rounded-lg border-[1.5px] px-2 transition-colors focus-within:ring-1 focus-within:ring-cyan-500/60 ${
                kOutOfBounds
                  ? 'border-rose-500 bg-rose-500/15'
                  : kNum !== null && hasGroupColor
                  ? 'border-solid shadow-xs'
                  : kNum !== null
                  ? 'plt-computed-amber border-dashed'
                  : 'plt-computed-neutral border-dashed'
              }`}
            >
              <input
                id={`${uid}-factor_k`}
                aria-label={`Factor K${proyecto ? ` (${proyecto})` : ''}`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={kDraft}
                placeholder="—"
                title={showFormulas ? undefined : 'Factor K derivado por litología y proyecto (5–30)'}
                style={
                  kNum !== null && hasGroupColor && !kOutOfBounds
                    ? { color: groupContrastText }
                    : undefined
                }
                onFocus={() => setKFocused(true)}
                onChange={(e) => {
                  const san = sanitizePltDecimal(
                    e.target.value,
                    kLimits.intDigits,
                    kLimits.decDigits
                  );
                  setKDraft(san);
                  if (!san) {
                    onChangeField('factor_k', null);
                  } else if (!san.endsWith('.')) {
                    const n = Number(san);
                    if (Number.isFinite(n)) onChangeField('factor_k', n);
                  }
                }}
                onBlur={() => {
                  setKFocused(false);
                  const t = kDraft.trim();
                  if (!t) {
                    onChangeField('factor_k', null);
                    return;
                  }
                  const n = Number(t);
                  if (Number.isFinite(n) && n > 0) {
                    const rounded = Number(n.toFixed(kLimits.decDigits));
                    setKDraft(String(rounded));
                    onChangeField('factor_k', rounded);
                  } else {
                    setKDraft(formatK(factorK));
                  }
                }}
                className={`w-full bg-transparent text-center font-mono text-sm font-black tabular-nums placeholder:font-normal placeholder:text-slate-400 focus:outline-none ${
                  kNum !== null && !hasGroupColor ? 'text-amber-400' : 'text-slate-100'
                }`}
              />
            </div>
          </FormulaTooltipTrigger>
        </div>
      </div>
    </div>
  );
}
