/**
 * Unified, 100% opaque table header & cell accent tokens shared across LGG, Estructural, PLT, and RMR.
 * Backs every sticky/scrollable <th> with solid dark/light surfaces defined in index.css so scrolling
 * rows never bleed through table headers in dark or light mode.
 */
export const GRID_HEADER_TONE = {
  sticky: 'th-grid-sticky font-bold border-b-2',
  neutral: 'th-grid-neutral font-semibold border-b-2',
  blue: 'th-grid-blue font-semibold border-b-2',
  purple: 'th-grid-purple font-semibold border-b-2',
  indigo: 'th-grid-indigo font-semibold border-b-2',
  amber: 'th-grid-amber font-bold border-b-2',
  fuchsia: 'th-grid-fuchsia font-bold border-b-2',
  emerald: 'th-grid-emerald font-semibold border-b-2',
} as const;

export type GridHeaderToneKey = keyof typeof GRID_HEADER_TONE;
