import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Plus, UserCheck } from 'lucide-react';
import {
  getFieldSpec,
  sanitizeTextTyping,
  type PolicyModuleKey,
} from '../../../utils/numericCell';

interface GeologoComboboxProps {
  id: string;
  value: string;
  placeholder?: string;
  suggestions: string[];
  apiBase?: string;
  policyModule?: PolicyModuleKey;
  policyField?: string;
  disabled?: boolean;
  disallowNumericAndMinusOne?: boolean;
  onChange: (value: string) => void;
}

/**
 * Selector editable de geólogo/geotécnico conectado al catálogo dbo.Geotecnicos (patrón MapeadorCombobox de Mapeo).
 * Permite elegir cualquier geólogo registrado o crear uno nuevo en la base de datos.
 */
export default function GeologoCombobox({
  id,
  value,
  placeholder = 'Iniciales',
  suggestions,
  apiBase = '',
  policyModule = 'lgg',
  policyField = 'geologo',
  disabled = false,
  disallowNumericAndMinusOne = false,
  onChange,
}: GeologoComboboxProps) {
  const [open, setOpen] = useState(false);
  const [catalogOptions, setCatalogOptions] = useState<string[]>([]);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
    openUp: boolean;
  }>({ top: 0, left: 0, width: 220, maxHeight: 224, openUp: false });
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const geoSpec = useMemo(
    () => getFieldSpec(policyModule, policyField),
    [policyModule, policyField]
  );
  const cleanBase = apiBase ? apiBase.replace(/\/+$/, '') : '';

  useEffect(() => {
    if (typeof fetch !== 'function') return;
    const controller = new AbortController();
    fetch(`${cleanBase}/api/catalogs/geotecnicos`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.geotecnicos)) {
          setCatalogOptions(
            data.geotecnicos
              .map((g: unknown) => String(g ?? '').trim().toUpperCase())
              .filter((g: string) => g && g !== '-1')
          );
        }
      })
      .catch(() => {
        // Fallback silencioso a las sugerencias locales del sondaje
      });
    return () => controller.abort();
  }, [cleanBase]);

  const updateCoords = () => {
    if (!containerRef.current) return;
    const r = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom - 8;
    const spaceAbove = r.top - 8;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(110, Math.min(224, openUp ? spaceAbove : spaceBelow));
    const width = Math.min(Math.max(r.width, 210), window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    setCoords({
      top: openUp ? undefined : r.bottom + 4,
      bottom: openUp ? window.innerHeight - r.top + 4 : undefined,
      left,
      width,
      maxHeight,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updateCoords();
    window.addEventListener('resize', updateCoords);
    window.addEventListener('scroll', updateCoords, true);
    return () => {
      window.removeEventListener('resize', updateCoords);
      window.removeEventListener('scroll', updateCoords, true);
    };
  }, [open]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!t) return;
      if (containerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onEsc);
    };
  }, []);

  const allOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of [...catalogOptions, ...suggestions]) {
      const clean = String(s || '').trim().toUpperCase();
      if (clean && clean !== '-1' && !/^\d+$/.test(clean)) {
        set.add(clean);
      }
    }
    return Array.from(set).sort();
  }, [catalogOptions, suggestions]);

  const normalizedQuery = value.trim().toUpperCase();
  const isNumericQuery = /^\d+$/.test(normalizedQuery);
  const filtered = useMemo(
    () =>
      allOptions.filter((s) => !normalizedQuery || s.includes(normalizedQuery)),
    [allOptions, normalizedQuery]
  );

  const exactMatch = allOptions.some((s) => s === normalizedQuery);

  const sanitizeCandidate = (rawVal: string) => {
    const upper = rawVal.toUpperCase();
    if (!geoSpec) return { accepted: true, value: upper.slice(0, 25) };
    return sanitizeTextTyping(upper, geoSpec);
  };

  const handleSelect = (val: string) => {
    const res = sanitizeCandidate(val);
    onChange(res.accepted ? res.value : val.toUpperCase());
    setOpen(false);
  };

  const handleCreateNew = async () => {
    if (!normalizedQuery || isNumericQuery || normalizedQuery === '-1') return;
    const clean = normalizedQuery.slice(0, 25);
    setCatalogOptions((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    handleSelect(clean);

    if (typeof fetch !== 'function') return;
    try {
      const res = await fetch(`${cleanBase}/api/catalogs/geotecnicos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: clean }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.geotecnicos)) {
          setCatalogOptions(
            data.geotecnicos
              .map((g: unknown) => String(g ?? '').trim().toUpperCase())
              .filter((g: string) => g && g !== '-1')
          );
        }
      }
    } catch {
      // El guardado principal de corrida también creará el geólogo si es necesario
    }
  };

  return (
    <div ref={containerRef} className={`relative ${disabled ? 'opacity-60' : ''}`}>
      <div className="lgg-input-surface h-[34px] flex items-center rounded-lg border overflow-hidden focus-within:border-sky-500 transition-colors">
        <span className="pl-2.5 text-sky-400 shrink-0" aria-hidden="true">
          <UserCheck size={14} />
        </span>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open && !disabled}
          aria-autocomplete="list"
          disabled={disabled}
          value={value}
          onFocus={() => {
            if (!disabled) setOpen(true);
          }}
          onChange={(e) => {
            if (disabled) return;
            const res = sanitizeCandidate(e.target.value);
            if (res.accepted) onChange(res.value);
            if (!open) setOpen(true);
          }}
          onBlur={() => {
            if (disabled) return;
            const cleaned = value.replace(/[\r\n]+/g, ' ').trim().toUpperCase().slice(0, 25);
            if (cleaned === 'NONE' || cleaned === 'NULL' || cleaned === 'NAN' || cleaned === 'N/A') {
              onChange('');
              return;
            }
            if (disallowNumericAndMinusOne && (cleaned === '-1' || /^-?\d+(?:\.\d+)?$/.test(cleaned))) {
              onChange('');
              return;
            }
            if (cleaned !== value) {
              onChange(cleaned);
            }
          }}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === 'Enter' && normalizedQuery) {
              e.preventDefault();
              if (exactMatch) {
                const match = allOptions.find((o) => o === normalizedQuery);
                if (match) handleSelect(match);
              } else if (!isNumericQuery) {
                void handleCreateNew();
              }
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          maxLength={25}
          className="w-full min-w-0 bg-transparent px-2 py-1 font-mono text-xs font-black text-slate-100 placeholder-slate-500 focus:outline-none uppercase"
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="Mostrar opciones de geólogo"
          onClick={() => {
            if (!disabled) setOpen((v) => !v);
          }}
          className="px-2 h-full inline-flex items-center text-slate-400 hover:text-slate-200 border-l border-navy-800/70 transition-colors cursor-pointer shrink-0 disabled:cursor-not-allowed"
        >
          <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open &&
        !disabled &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              ...(coords.openUp ? { bottom: `${coords.bottom}px` } : { top: `${coords.top}px` }),
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              maxHeight: `${coords.maxHeight}px`,
              zIndex: 180,
            }}
            className="lgg-popover-in lgg-dropdown-surface overflow-y-auto rounded-xl border p-1.5 text-xs"
          >
            {filtered.length > 0 ? (
              filtered.map((opt) => {
                const selected = normalizedQuery === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleSelect(opt)}
                    className={`lgg-menu-item w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left font-mono font-bold transition-colors cursor-pointer ${
                      selected ? 'bg-sky-500/15 text-sky-400' : 'text-slate-200'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {selected && <Check size={13} className="shrink-0 text-sky-400" />}
                  </button>
                );
              })
            ) : (
              <div className="px-2.5 py-2 text-xs text-slate-400">
                Sin coincidencias en catálogo.
              </div>
            )}

            {normalizedQuery && !exactMatch && !isNumericQuery && normalizedQuery !== '-1' && (
              <button
                type="button"
                onClick={() => void handleCreateNew()}
                className="w-full mt-1 pt-1.5 border-t border-navy-800 flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 font-bold text-left cursor-pointer transition-colors"
              >
                <Plus size={13} className="shrink-0" />
                <span className="truncate">Crear geólogo &quot;{normalizedQuery}&quot;</span>
              </button>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
