import React, { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import type { PltTaladroPickerItem } from './pltApi';
import { getProjectBadgeClass } from '../../utils/projectScope';

interface PltTaladroPickerProps {
  taladros: PltTaladroPickerItem[];
  selectedTaladro: string | null;
  loading?: boolean;
  label?: string;
  labelClassName?: string;
  inputClassName?: string;
  placeholder?: string;
  allowClear?: boolean;
  filterMode?: boolean;
  headerAction?: React.ReactNode;
  onSelect: (codigo: string) => void;
}

export default function PltTaladroPicker({
  taladros,
  selectedTaladro,
  loading = false,
  label = 'Sondaje / Taladro',
  labelClassName = 'block text-[10px] font-bold uppercase tracking-wider text-slate-400',
  inputClassName = 'w-full min-w-0 rounded-lg border border-navy-800 bg-navy-950 py-1.5 pl-8 pr-8 font-mono text-xs font-semibold text-slate-200 placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-slate-400 hover:border-slate-400 dark:hover:border-navy-600 focus:border-cyan-500 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none',
  placeholder = 'Buscar sondaje (ej. FEGT25-001, CHGT...)...',
  allowClear = false,
  filterMode = false,
  headerAction,
  onSelect,
}: PltTaladroPickerProps) {
  const id = useId();
  const safeUid = id.replace(/[^a-zA-Z0-9_-]/g, '');
  const listId = `${id}-options`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(-1);
  const [displayLimit, setDisplayLimit] = useState(120);
  const pickerRef = useRef<HTMLDivElement>(null);

  const selectedItem = useMemo(() => {
    if (!selectedTaladro) return null;
    const up = selectedTaladro.trim().toUpperCase();
    return (
      taladros.find((t) => t.codigo.toUpperCase() === up) ?? {
        codigo: up,
        proyecto: null,
        campana: null,
        diametro: null,
        plt_count: 0,
        corridas_count: 0,
      }
    );
  }, [taladros, selectedTaladro]);

  const term = query.trim().toUpperCase();
  const { visibleMatches, totalMatches } = useMemo(() => {
    if (!term) {
      return {
        visibleMatches: taladros.slice(0, displayLimit),
        totalMatches: taladros.length,
      };
    }
    const exact: PltTaladroPickerItem[] = [];
    const prefix: PltTaladroPickerItem[] = [];
    const codeContains: PltTaladroPickerItem[] = [];
    const metaContains: PltTaladroPickerItem[] = [];
    for (const item of taladros) {
      const codeUp = item.codigo.toUpperCase();
      if (codeUp === term) exact.push(item);
      else if (codeUp.startsWith(term)) prefix.push(item);
      else if (codeUp.includes(term)) codeContains.push(item);
      else if (
        (item.proyecto || '').toUpperCase().includes(term) ||
        (item.diametro || '').toUpperCase().includes(term) ||
        (item.campana || '').toUpperCase().includes(term)
      ) {
        metaContains.push(item);
      }
    }
    const ordered = [...exact, ...prefix, ...codeContains, ...metaContains];
    return {
      visibleMatches: ordered.slice(0, displayLimit),
      totalMatches: ordered.length,
    };
  }, [taladros, term, displayLimit]);

  const matches = visibleMatches;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (ev: PointerEvent) => {
      if (ev.target instanceof Node && !pickerRef.current?.contains(ev.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [open]);

  const openList = () => {
    setQuery('');
    setActiveIdx(-1);
    setDisplayLimit(120);
    setOpen(true);
  };

  const commitSelection = (codigo: string) => {
    const clean = codigo.trim().toUpperCase();
    if (!clean) return;
    onSelect(clean);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        openList();
        return;
      }
      if (!matches.length) return;
      const next =
        activeIdx < 0
          ? e.key === 'ArrowDown'
            ? 0
            : matches.length - 1
          : Math.max(
              0,
              Math.min(matches.length - 1, activeIdx + (e.key === 'ArrowDown' ? 1 : -1))
            );
      setActiveIdx(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (open && matches[activeIdx]) {
        commitSelection(matches[activeIdx].codigo);
      } else if (term) {
        const exact = matches.find((m) => m.codigo.toUpperCase() === term);
        commitSelection(exact ? exact.codigo : term);
      }
    }
  };

  const displayValue = open ? query : selectedItem ? selectedItem.codigo : '';

  return (
    <div ref={pickerRef} className="relative z-40 min-w-0 space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className={labelClassName}>
          {label}
        </label>
        {headerAction}
      </div>

      <div className="relative flex items-center">
        <Search size={13} className="pointer-events-none absolute left-2.5 text-slate-400" />
        <input
          id={id}
          name={`gema_plt_taladro_nobf_${safeUid}`}
          type="search"
          role="combobox"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          data-lpignore="true"
          data-form-type="other"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          value={displayValue}
          placeholder={loading ? 'Cargando sondajes…' : placeholder}
          onFocus={openList}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
            setDisplayLimit(120);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={inputClassName}
        />

        {allowClear && selectedTaladro && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Limpiar sondaje seleccionado"
            onClick={() => {
              onSelect('');
              setQuery('');
              setOpen(false);
            }}
            className="absolute right-7 rounded p-0.5 text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            <X size={12} />
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          aria-label="Abrir listado de sondajes"
          onClick={() => (open ? setOpen(false) : openList())}
          className="absolute right-1.5 rounded p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
        >
          <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <ul
          id={listId}
          role="listbox"
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40 && visibleMatches.length < totalMatches) {
              setDisplayLimit((n) => n + 150);
            }
          }}
          className="plt-dropdown-menu absolute left-0 z-[80] mt-1 max-h-72 w-full min-w-[330px] max-w-[90vw] sm:min-w-[370px] overflow-y-auto rounded-xl border p-1.5"
        >
          <li className="mb-1 flex items-center justify-between border-b border-navy-800/40 px-2.5 py-1 text-[10px] font-semibold text-slate-400">
            <span>
              {totalMatches} {totalMatches === 1 ? 'sondaje encontrado' : 'sondajes disponibles'}
              {totalMatches > visibleMatches.length ? ` (mostrando ${visibleMatches.length})` : ''}
            </span>
            {totalMatches > visibleMatches.length && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setDisplayLimit((n) => n + 250)}
                className="font-bold text-cyan-600 hover:underline dark:text-cyan-400 cursor-pointer"
              >
                Cargar más
              </button>
            )}
          </li>

          {matches.length === 0 && !term && (
            <li className="px-3 py-2 text-xs text-slate-400">Sin sondajes registrados.</li>
          )}

          {matches.length === 0 && term && (
            <li>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commitSelection(term)}
                className="plt-menu-create flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-bold cursor-pointer"
              >
                <span>
                  {filterMode ? 'Filtrar por código' : 'Seleccionar código'} <span className="font-mono">{term}</span>
                </span>
                <span className="text-[10px] uppercase">Enter</span>
              </button>
            </li>
          )}

          {matches.map((item, idx) => {
            const isSelected = selectedTaladro?.toUpperCase() === item.codigo.toUpperCase();
            const isHighlighted = idx === activeIdx;
            return (
              <li key={item.codigo} id={`${listId}-${idx}`} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commitSelection(item.codigo)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'plt-menu-item-selected font-bold'
                      : isHighlighted
                      ? 'plt-menu-item'
                      : 'plt-menu-item'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 font-mono text-xs font-black">{item.codigo}</span>
                    {item.proyecto && (
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold ${getProjectBadgeClass(
                          item.proyecto
                        )}`}
                      >
                        {item.proyecto}
                      </span>
                    )}
                    {item.diametro && (
                      <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-400">
                        {item.diametro}
                      </span>
                    )}
                    {item.campana && (
                      <span className="shrink-0 font-mono text-[10px] text-slate-400">
                        · {item.campana}
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        item.plt_count > 0
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-500/15 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.plt_count} PLT
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
