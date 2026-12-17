import React from 'react';
import { Check } from 'lucide-react';
import {
  LITHOLOGY_CATALOG,
  LITHOLOGY_GROUP_COLORS,
  resolveLithologyStyleEntry,
} from '../../utils/catalogData';
import {
  UNIFIED_LITHO_UNIT_PALETTE,
  normalizeLithologyUnitKey,
} from '../../utils/lithologyUnitPalette';
import { ensureChartContrast } from '../../features/dashboard/rqdDashboardHelpers';
import { useIsDarkMode } from '../../hooks/useIsDarkMode';

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [14, 116, 144];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function resolveTagColors(
  code: string,
  darkMode: boolean
): {
  bgSoft: string;
  bgActive: string;
  border: string;
  borderActive: string;
  text: string;
  name?: string;
} {
  const clean = (code || '').trim().toUpperCase();
  const unitKey = normalizeLithologyUnitKey(code);
  const directGroupMatch = LITHOLOGY_GROUP_COLORS[clean];
  const unitGroupMatch =
    directGroupMatch || (!LITHOLOGY_CATALOG[clean] && unitKey !== 'DESCONOCIDO' ? UNIFIED_LITHO_UNIT_PALETTE[unitKey] : null);
  const entry = unitGroupMatch ? null : resolveLithologyStyleEntry(clean);
  const rawHex =
    (directGroupMatch ? directGroupMatch.solid || directGroupMatch.bg : null) ||
    (unitKey !== 'DESCONOCIDO' && unitGroupMatch ? UNIFIED_LITHO_UNIT_PALETTE[unitKey].hex : null) ||
    entry?.bg ||
    '#0891b2';
  const accentHex = ensureChartContrast(rawHex, darkMode);
  const [r, g, b] = hexToRgbTuple(accentHex);

  return {
    bgSoft: `rgba(${r}, ${g}, ${b}, ${darkMode ? 0.14 : 0.1})`,
    bgActive: `rgba(${r}, ${g}, ${b}, ${darkMode ? 0.28 : 0.2})`,
    border: `rgba(${r}, ${g}, ${b}, ${darkMode ? 0.42 : 0.4})`,
    borderActive: accentHex,
    text: accentHex,
    name: unitGroupMatch?.label || entry?.name,
  };
}

interface LithologyTagProps {
  code: string;
  count?: number;
  suffix?: string;
  active?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  title?: string;
  className?: string;
}

/**
 * Etiqueta / botón de litología consistente con el estilo de "Catálogo de Logueo" y "Todo guardado":
 * fondo translúcido suave, borde definido y texto de alto contraste en el tono de la roca.
 */
export const LithologyTag: React.FC<LithologyTagProps> = ({
  code,
  count,
  suffix,
  active = false,
  dimmed = false,
  onClick,
  title,
  className = '',
}) => {
  const darkMode = useIsDarkMode();
  const display = (code || 'S/D').trim();
  const colors = resolveTagColors(display, darkMode);
  const fullTitle =
    title || (colors.name && colors.name !== display ? `${display} — ${colors.name}` : display);

  const inner = (
    <>
      {active && <Check size={12} className="shrink-0 stroke-[2.75]" />}
      <span className="truncate font-bold tracking-wide">{display}</span>
      {typeof count === 'number' && (
        <span className="opacity-80 font-mono text-xs tabular-nums">({count})</span>
      )}
      {suffix && <span className="opacity-85 text-xs font-semibold">{suffix}</span>}
    </>
  );

  const baseCls = `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold border shrink-0 max-w-[190px] transition-all shadow-sm ${
    dimmed ? 'opacity-45 hover:opacity-95' : ''
  } ${className}`;

  const style: React.CSSProperties = {
    backgroundColor: active ? colors.bgActive : colors.bgSoft,
    color: colors.text,
    borderColor: active ? colors.borderActive : colors.border,
    boxShadow: active ? `0 0 0 1px ${colors.borderActive}` : undefined,
  };

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        title={fullTitle}
        style={style}
        className={`${baseCls} cursor-pointer hover:brightness-95 dark:hover:brightness-110 active:scale-95`}
      >
        {inner}
      </button>
    );
  }

  return (
    <span title={fullTitle} style={style} className={baseCls}>
      {inner}
    </span>
  );
};
