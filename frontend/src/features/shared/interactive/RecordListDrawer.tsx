import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import './interactive.css';

interface RecordListDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  ariaLabel: string;
  closeAriaLabel?: string;
  query: string;
  onQueryChange: (nextQuery: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: ReactNode;
}

/**
 * Cajón lateral deslizante genérico para navegar corridas LGG o estructuras LG EST.
 * Conserva la animación .lgg-drawer-backdrop / .lgg-drawer-panel y bloqueo de scroll del body.
 */
export default function RecordListDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  ariaLabel,
  closeAriaLabel = 'Cerrar lista',
  query,
  onQueryChange,
  searchPlaceholder = 'Buscar registro...',
  filters,
  isEmpty = false,
  emptyMessage = 'No hay registros que coincidan con el filtro.',
  children,
}: RecordListDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-hidden={!isOpen}
      className={`lgg-drawer-backdrop fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex justify-end ${
        isOpen ? 'open' : ''
      }`}
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal={isOpen}
        aria-label={ariaLabel}
        className={`lgg-drawer-panel w-full max-w-md h-full bg-navy-950 border-l border-navy-800 shadow-2xl flex flex-col ${
          isOpen ? 'open' : ''
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-navy-800 bg-navy-900">
          <div>
            <h3 className="text-sm font-black text-slate-100">{title}</h3>
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            tabIndex={isOpen ? 0 : -1}
            aria-label={closeAriaLabel}
            className="p-1.5 rounded-lg border border-navy-700 text-slate-300 hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-3 border-b border-navy-800 space-y-2.5 bg-navy-900/50">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              tabIndex={isOpen ? 0 : -1}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-navy-700 bg-navy-950 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {filters && <div className="flex flex-wrap gap-1.5">{filters}</div>}
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {isEmpty ? (
            <p className="text-xs text-slate-400 text-center py-8">{emptyMessage}</p>
          ) : (
            children
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
}
