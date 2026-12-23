import { useMemo } from 'react';
import { Calendar, Check, RotateCcw, Sparkles, AlertTriangle } from 'lucide-react';
import { getCurrentCalendarYear, getDynamicAuditYearCodes } from '../../../utils/campanaUtils';

export const ALL_AUDIT_YEARS = getDynamicAuditYearCodes();

export function loadInitialAuditYears(
    availableYears: string[] = ALL_AUDIT_YEARS,
    storage?: Pick<Storage, 'getItem'> | null,
): string[] {
    const safeStorage =
        storage !== undefined
            ? storage
            : typeof window !== 'undefined'
              ? window.localStorage
              : null;
    if (safeStorage) {
        try {
            const saved = safeStorage.getItem('gema_selected_audit_years');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const validSet = new Set(availableYears);
                    const normalized = parsed
                        .map((item) => String(item).trim())
                        .filter((yr) => validSet.has(yr));
                    if (normalized.length > 0) return normalized;
                }
            }
        } catch {
            // Fallback a todos los años disponibles
        }
    }
    return [...availableYears];
}

interface AuditYearSelectorProps {
    selectedYears: string[];
    onYearsChange: (years: string[]) => void;
    availableCampanas?: string[];
    className?: string;
    compact?: boolean;
    title?: string;
}

export default function AuditYearSelector({
    selectedYears,
    onYearsChange,
    availableCampanas,
    className = '',
    compact = false,
    title = 'Campañas / Años a Revisar:'
}: AuditYearSelectorProps) {
    const yearOptions = useMemo(
        () => getDynamicAuditYearCodes(new Date(), availableCampanas),
        [availableCampanas],
    );
    const currentYearCode = String(getCurrentCalendarYear());
    const prevYearCode = String(getCurrentCalendarYear() - 1);
    const recentYears = yearOptions.includes(prevYearCode)
        ? [prevYearCode, currentYearCode]
        : [currentYearCode];
    const recentLabel = recentYears.length > 1 ? `${recentYears[0]}-${recentYears[1]}` : currentYearCode;
    const minYearLabel = yearOptions[0] || currentYearCode;
    const maxYearLabel = yearOptions[yearOptions.length - 1] || currentYearCode;

    const selectedSet = new Set(selectedYears);
    const isAllSelected = yearOptions.length > 0 && yearOptions.every((yr) => selectedSet.has(yr));
    const isNoneSelected = selectedYears.length === 0;

    const handleToggleYear = (year: string) => {
        if (selectedYears.includes(year)) {
            onYearsChange(selectedYears.filter(y => y !== year));
        } else {
            // Mantener orden cronológico
            const next = [...selectedYears, year].sort((a, b) => Number(a) - Number(b));
            onYearsChange(next);
        }
    };

    const handleSelectAll = () => {
        onYearsChange([...yearOptions]);
    };

    const handleSelectNone = () => {
        onYearsChange([]);
    };

    const handleSelectOnlyCurrentYear = () => {
        onYearsChange([currentYearCode]);
    };

    const handleSelectRecent = () => {
        onYearsChange(recentYears);
    };

    return (
        <div className={`rounded-xl border border-navy-800 bg-navy-900/70 p-2.5 sm:p-3 shadow-md backdrop-blur-md transition-all ${className}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                {/* Etiqueta e Indicador de Estado */}
                <div className="flex items-center gap-2 shrink-0">
                    <div className="p-1.5 bg-cyan-500/10 text-cyan-400 rounded-lg border border-cyan-500/20">
                        <Calendar size={14} />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-300 uppercase tracking-wider">
                                {title}
                            </span>
                            <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${
                                isAllSelected
                                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                                    : isNoneSelected
                                    ? 'bg-red-500/15 text-red-400 border-red-500/30'
                                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            }`}>
                                {isAllSelected
                                    ? `Todos (${yearOptions.length}/${yearOptions.length})`
                                    : isNoneSelected
                                    ? '0 seleccionados'
                                    : `${selectedYears.length}/${yearOptions.length}: ${selectedYears.join(', ')}`}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Botones de Años y Accesos Rápidos */}
                <div className="flex flex-wrap items-center gap-1.5">
                    {/* Botones de Años Individuales dinámicos */}
                    <div className="inline-flex p-1 bg-navy-950 rounded-xl border border-navy-800 shadow-inner flex-wrap gap-1">
                        {yearOptions.map(yr => {
                            const isChecked = selectedYears.includes(yr);
                            return (
                                <button
                                    key={yr}
                                    type="button"
                                    aria-pressed={isChecked}
                                    onClick={() => handleToggleYear(yr)}
                                    title={`Clic para ${isChecked ? 'deseleccionar' : 'seleccionar'} campaña ${yr}`}
                                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-black transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                                        isChecked
                                            ? 'audit-btn-primary bg-cyan-700 text-white dark:bg-cyan-400 dark:text-[#020617] shadow-sm border border-cyan-800/40 dark:border-cyan-300'
                                            : 'bg-navy-900/40 text-slate-500 hover:text-slate-300 hover:bg-navy-800/60 border border-navy-850'
                                    }`}
                                >
                                    {isChecked && <Check size={12} strokeWidth={3} className="shrink-0" aria-hidden="true" />}
                                    <span>{yr}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Presets Rápidos */}
                    {!compact && (
                        <div className="flex flex-wrap items-center gap-1 pl-1 border-l border-navy-800/80">
                            <button
                                type="button"
                                onClick={handleSelectAll}
                                title={`Seleccionar todas las campañas (${minYearLabel} - ${maxYearLabel})`}
                                className={`px-2 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                                    isAllSelected
                                        ? 'bg-navy-800 text-cyan-400 border border-cyan-500/30'
                                        : 'bg-navy-950 text-slate-400 hover:text-slate-200 hover:bg-navy-800 border border-navy-800'
                                }`}
                            >
                                Todas
                            </button>

                            <button
                                type="button"
                                onClick={handleSelectRecent}
                                title={`Revisar solo ${recentLabel}`}
                                className="px-2 py-1 rounded-lg text-xs font-black bg-navy-950 text-slate-400 hover:text-slate-200 hover:bg-navy-800 border border-navy-800 transition-all cursor-pointer"
                            >
                                {recentLabel}
                            </button>

                            <button
                                type="button"
                                onClick={handleSelectOnlyCurrentYear}
                                title={`Revisar solo campaña ${currentYearCode}`}
                                className="px-2 py-1 rounded-lg text-xs font-black bg-navy-950 text-amber-400 hover:bg-amber-500/10 border border-amber-500/30 transition-all cursor-pointer flex items-center gap-1"
                            >
                                <Sparkles size={11} />
                                <span>{currentYearCode}</span>
                            </button>

                            {!isNoneSelected && (
                                <button
                                    type="button"
                                    aria-label="Desmarcar todos los años"
                                    onClick={handleSelectNone}
                                    title="Desmarcar todos"
                                    className="inline-flex items-center justify-center w-6 h-6 rounded-lg text-slate-500 hover:text-red-500 hover:bg-red-500/10 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                                >
                                    <RotateCcw size={12} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Alerta si no hay años seleccionados */}
            {isNoneSelected && (
                <div className="mt-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-xs font-semibold flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle size={14} className="shrink-0" />
                        <span>Has deseleccionado todos los años. Activa al menos uno para visualizar los resultados.</span>
                    </span>
                    <button
                        type="button"
                        onClick={handleSelectAll}
                        className="underline font-bold text-red-700 hover:text-red-900 dark:text-red-200 dark:hover:text-white"
                    >
                        Activar todos
                    </button>
                </div>
            )}
        </div>
    );
}
