import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Plus, UserCheck } from 'lucide-react';
import { getFieldSpec, sanitizeTextTyping } from '../../../utils/numericCell';

interface GeologoComboboxProps {
  id: string;
  value: string;
  placeholder?: string;
  suggestions: string[];
  onChange: (value: string) => void;
}

/**
 * Selector editable de geólogo con menú flotante estilizado (reemplaza el <datalist> nativo).
 * Mantiene el límite de longitud y formato del SSOT de LGG.
 */
export default function GeologoCombobox({
  id,
  value,
  placeholder = 'Iniciales',
  suggestions,
  onChange,
}: GeologoComboboxProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 220 });
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const geoSpec = useMemo(() => getFieldSpec('lgg', 'geologo'), []);

  const updateCoords = () => {
    if (!containerRef.current) return;
    const r = containerRef.current.getBoundingClientRect();
    setCoords({
      top: r.bottom + 4,
      left: r.left,
      width: Math.max(r.width, 190),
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

  const normalizedQuery = value.trim().toUpperCase();
  const filtered = useMemo(
    () =>
      suggestions.filter((s) => !normalizedQuery || s.toUpperCase().includes(normalizedQuery)),
    [suggestions, normalizedQuery]
  );

  const exactMatch = suggestions.some((s) => s.toUpperCase() === normalizedQuery);

  const handleSelect = (val: string) => {
    const res = sanitizeTextTyping(val.toUpperCase(), geoSpec);
    onChange(res.accepted ? res.value : val.toUpperCase());
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="lgg-input-surface flex items-center rounded-lg border overflow-hidden focus-within:border-emerald-500 transition-colors">
        <span className="pl-2.5 text-emerald-400 shrink-0" aria-hidden="true">
          <UserCheck size={14} />
        </span>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const res = sanitizeTextTyping(e.target.value.toUpperCase(), geoSpec);
            if (res.accepted) onChange(res.value);
            if (!open) setOpen(true);
          }}
          placeholder={placeholder}
          maxLength={25}
          className="w-full min-w-0 bg-transparent px-2 py-2 font-mono text-xs font-black text-slate-100 placeholder-slate-500 focus:outline-none uppercase"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Mostrar opciones de geólogo"
          onClick={() => setOpen((v) => !v)}
          className="px-2 py-2 text-slate-400 hover:text-slate-200 border-l border-navy-800/70 transition-colors cursor-pointer shrink-0"
        >
          <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              zIndex: 180,
            }}
            className="lgg-popover-in lgg-dropdown-surface max-h-52 overflow-y-auto rounded-xl border p-1.5 text-xs"
          >
            {filtered.length > 0 ? (
              filtered.map((opt) => {
                const selected = normalizedQuery === opt.toUpperCase();
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleSelect(opt)}
                    className={`lgg-menu-item w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left font-mono font-bold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'text-slate-200'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {selected && <Check size={13} className="shrink-0 text-emerald-400" />}
                  </button>
                );
              })
            ) : (
              <div className="px-2.5 py-2 text-xs text-slate-400">
                Sin geólogos guardados en el sondaje.
              </div>
            )}

            {normalizedQuery && !exactMatch && (
              <button
                type="button"
                onClick={() => handleSelect(normalizedQuery)}
                className="w-full mt-1 pt-1.5 border-t border-navy-800 flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold text-left cursor-pointer transition-colors"
              >
                <Plus size={13} className="shrink-0" />
                <span className="truncate">Usar &quot;{normalizedQuery}&quot;</span>
              </button>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
