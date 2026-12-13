import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';

interface FullscreenButtonProps {
  onClick: () => void;
  title?: string;
  className?: string;
}

/** Botón uniforme únicamente con icono (sin texto) para abrir gráficos o imágenes en pantalla completa. */
export const FullscreenButton: React.FC<FullscreenButtonProps> = ({
  onClick,
  title = 'Pantalla completa',
  className = '',
}) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={title}
    className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border border-navy-800 bg-navy-900/90 text-slate-300 hover:text-cyan-400 hover:border-cyan-500/50 hover:bg-cyan-500/10 transition-colors cursor-pointer shrink-0 shadow-sm ${className}`}
  >
    <Maximize2 size={15} />
  </button>
);

interface FullscreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/** Modal unificado a pantalla completa para gráficos interactivos e imágenes de referencia. */
export const FullscreenModal: React.FC<FullscreenModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/65 dark:bg-black/80 backdrop-blur-md p-3 sm:p-6 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl border border-navy-800 bg-navy-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-navy-800 bg-navy-900/90 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-slate-100 truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-400 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Cerrar (Esc)"
            aria-label="Cerrar pantalla completa"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-navy-800 bg-navy-950 text-slate-300 hover:text-red-500 dark:hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-6 bg-navy-950">
          {children}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
