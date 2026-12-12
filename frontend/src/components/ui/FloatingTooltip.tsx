import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getChartTheme } from '../../features/dashboard/rqdDashboardHelpers';
import { useIsDarkMode } from '../../hooks/useIsDarkMode';

interface FloatingTooltipProps {
  visible: boolean;
  clientX: number;
  clientY: number;
  borderColor?: string;
  maxWidth?: number;
  onAutoHide?: () => void;
  children: ReactNode;
}

/**
 * Tooltip renderizado vía Portal sobre document.body con position:fixed
 * y reposicionamiento automático antes del pintado para evitar recortes en bordes o scrollbars.
 */
export default function FloatingTooltip({
  visible,
  clientX,
  clientY,
  borderColor,
  maxWidth = 300,
  onAutoHide,
  children,
}: FloatingTooltipProps) {
  const tipRef = useRef<HTMLDivElement | null>(null);
  const darkMode = useIsDarkMode();
  const theme = getChartTheme(darkMode);

  useEffect(() => {
    if (!visible || !onAutoHide) return;
    const hide = () => onAutoHide();
    window.addEventListener('scroll', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('blur', hide);
    };
  }, [visible, onAutoHide]);

  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!visible || !el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const gap = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = clientX + gap;
    if (left + rect.width > vw - 12) {
      left = clientX - rect.width - gap;
    }
    left = Math.max(8, Math.min(left, vw - rect.width - 8));

    let top = clientY + gap;
    if (top + rect.height > vh - 12) {
      top = clientY - rect.height - gap;
    }
    top = Math.max(8, Math.min(top, vh - rect.height - 8));

    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }, [visible, clientX, clientY, children]);

  if (!visible || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={tipRef}
      role="tooltip"
      className="pointer-events-none fixed z-[9999] rounded-xl border px-3 py-2.5 text-xs leading-snug shadow-2xl backdrop-blur-sm"
      style={{
        left: `${Math.max(8, clientX + 14)}px`,
        top: `${Math.max(8, clientY + 14)}px`,
        maxWidth: `${maxWidth}px`,
        backgroundColor: theme.tooltipBg,
        borderColor: borderColor || theme.tooltipBorder,
        color: theme.tooltipText,
      }}
    >
      {children}
    </div>,
    document.body
  );
}
