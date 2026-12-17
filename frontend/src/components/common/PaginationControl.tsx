import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationControlProps {
  page: number;
  pageSize: number;
  totalPages: number;
  totalFiltered?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

export const PaginationControl: React.FC<PaginationControlProps> = ({
  page,
  pageSize,
  totalPages,
  totalFiltered,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [50, 100, 250, 500, 1000],
  className = '',
}) => {
  if (totalPages <= 1 && (!pageSizeOptions || pageSizeOptions.length === 0)) {
    return null;
  }

  const renderPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 7;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    const end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    if (start > 1) {
      pages.push(1);
      if (start > 2) pages.push('dots1');
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (end < totalPages) {
      if (end < totalPages - 1) pages.push('dots2');
      pages.push(totalPages);
    }

    return pages;
  };

  return (
    <div className={`flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pt-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <span>Filas por página:</span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="rounded-lg border border-navy-800 bg-navy-950 px-2 py-1 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer"
        >
          {pageSizeOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {totalFiltered !== undefined && (
          <span className="ml-1 text-[11px] font-medium text-slate-400">
            ({totalFiltered.toLocaleString()} {totalFiltered === 1 ? 'resultado' : 'resultados'})
          </span>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="rounded border border-navy-800 bg-navy-900/40 p-1.5 text-slate-400 transition-all hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
            title="Página anterior"
          >
            <ChevronLeft size={14} />
          </button>

          {renderPageNumbers().map((item, idx) => {
            if (typeof item === 'string') {
              return (
                <span key={`${item}-${idx}`} className="px-1 text-slate-500">
                  ...
                </span>
              );
            }
            return (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                className={`rounded px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                  item === page
                    ? 'border border-cyan-500/45 bg-cyan-500/15 text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.18)]'
                    : 'text-slate-400 hover:bg-navy-900/40 hover:text-slate-100'
                }`}
              >
                {item}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="rounded border border-navy-800 bg-navy-900/40 p-1.5 text-slate-400 transition-all hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
            title="Página siguiente"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

export default PaginationControl;
