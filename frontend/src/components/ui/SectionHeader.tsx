import React from 'react';

interface SectionHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Cabecera estándar unificada para todos los módulos y vistas de GEMA Logueo.
 * Mantiene tipografía (>=12px), bordes, ícono cyan y distribución consistentes
 * tanto en modo oscuro como en modo claro.
 */
export default function SectionHeader({
  icon,
  title,
  subtitle,
  badge,
  actions,
  children,
  className = '',
}: SectionHeaderProps) {
  return (
    <div
      className={`glass-panel p-3.5 sm:p-4 rounded-xl border border-navy-800/80 bg-navy-900/40 shadow-md backdrop-blur-md space-y-3 ${className}`}
    >
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div className="p-2.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shrink-0 flex items-center justify-center">
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-tight break-words leading-tight">
                {title}
              </h2>
              {badge}
            </div>
            {subtitle && (
              <p className="text-xs text-slate-400 mt-0.5 leading-snug">{subtitle}</p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 min-w-0 xl:justify-end">{actions}</div>
        )}
      </div>

      {children && (
        <div className="pt-3 border-t border-navy-800/70">{children}</div>
      )}
    </div>
  );
}
