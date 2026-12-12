import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  buildCellAlertIndex,
  computeNextCellCoordinate,
  computeStickyLayout,
  normalizeSelectOptions,
  resolveColumnWidthPx,
  resolveNumericSpecForColumn,
} from '../../src/components/common/grid/gridUtils';
import type { GridColumn } from '../../src/components/common/grid/types';
import { getLggColumns } from '../../src/features/lgg/lggColumns';
import { getStructuralColumns } from '../../src/features/structural/structuralColumns';
import { getPltColumns } from '../../src/features/plt/pltColumns';

describe('Phase 7 Virtualized Grid, FloatingEditor & Unified Keyboard Controller', () => {
  it('computes column pixel widths and recomputes cumulative sticky left/right offsets dynamically', () => {
    const cols: GridColumn<Record<string, unknown>>[] = [
      { key: 'id', label: '#', width: 'w-12', type: 'readonly', isSticky: true },
      { key: 'taladro', label: 'Taladro', width: 'w-24', type: 'readonly', isSticky: true },
      { key: 'fecha', label: 'Fecha', width: 'w-[110px]', type: 'date' },
      { key: 'de', label: 'De', width: 'w-16', type: 'number' },
      { key: 'rmr', label: 'RMR', width: 'w-16', type: 'readonly', isStickyRight: true },
      { key: 'accion', label: 'Acciones', width: 'w-20', type: 'readonly', isStickyRight: true },
    ];

    expect(resolveColumnWidthPx(cols[2])).toBe(110);

    const layout1 = computeStickyLayout(cols);
    expect(layout1.leftByCol).toEqual({ id: 0, taladro: 48 });
    expect(layout1.rightByCol).toEqual({ accion: 0, rmr: 80 });

    // Resizing '#' from 48px to 70px shifts subsequent left sticky offset cleanly
    const layoutResized = computeStickyLayout(cols, { id: 70, accion: 96 });
    expect(layoutResized.leftByCol).toEqual({ id: 0, taladro: 70 });
    expect(layoutResized.rightByCol).toEqual({ accion: 0, rmr: 96 });
  });

  it('indexes alerts O(1) by rowIdx and colKey without confusing digits in field names like jrc10', () => {
    const alerts = [
      { fieldId: 'struct-cell-jrc10-4', type: 'WARNING' as const, section: 'Estructural', message: 'JRC10 bajo' },
      { fieldId: 'struct-cell-jrc10-4', type: 'CRITICAL' as const, section: 'Estructural', message: 'JRC10 fuera de rango' },
      { fieldId: 'lgg-cell-lito1-0', type: 'VACIO' as const, section: 'LGG', message: 'Litología vacía' },
      { fieldId: 'plt-cell-from_m-12', type: 'CRITICAL' as const, section: 'PLT', message: 'From inválido' },
    ];

    const structIdx = buildCellAlertIndex(alerts.slice(0, 2), 'struct-cell');
    expect(structIdx.get(4)?.get('jrc10')?.message).toBe('JRC10 fuera de rango');
    expect(structIdx.get(10)).toBeUndefined();

    const lggIdx = buildCellAlertIndex([alerts[2]], 'lgg-cell');
    expect(lggIdx.get(0)?.get('lito1')?.type).toBe('VACIO');

    const pltIdx = buildCellAlertIndex([alerts[3]], 'plt-cell');
    expect(pltIdx.get(12)?.get('from_m')?.type).toBe('CRITICAL');
  });

  it('navigates arrows across all navigable columns and wraps Tab across editable columns only', () => {
    const allCols = ['id', 'de', 'perf', 'a', 'rec_m', 'rmr'];
    const editableCols = ['de', 'a', 'rec_m'];

    // ArrowRight can inspect readonly perf cell
    expect(
      computeNextCellCoordinate({ rowIdx: 0, colKey: 'de' }, 'right', 3, allCols, editableCols)
    ).toEqual({ coord: { rowIdx: 0, colKey: 'perf' } });

    // Tab skips readonly 'perf' directly from 'de' -> 'a'
    expect(
      computeNextCellCoordinate({ rowIdx: 0, colKey: 'de' }, 'tab-next', 3, allCols, editableCols)
    ).toEqual({ coord: { rowIdx: 0, colKey: 'a' } });

    // Tab at last editable column wraps to row 1 first editable column
    expect(
      computeNextCellCoordinate({ rowIdx: 0, colKey: 'rec_m' }, 'tab-next', 3, allCols, editableCols)
    ).toEqual({ coord: { rowIdx: 1, colKey: 'de' } });

    // Shift+Tab at row 1 first editable wraps back to row 0 last editable column
    expect(
      computeNextCellCoordinate({ rowIdx: 1, colKey: 'de' }, 'tab-prev', 3, allCols, editableCols)
    ).toEqual({ coord: { rowIdx: 0, colKey: 'rec_m' } });

    // Tab at last editable cell of last row signals reachedEndOfGrid
    expect(
      computeNextCellCoordinate({ rowIdx: 2, colKey: 'rec_m' }, 'tab-next', 3, allCols, editableCols)
    ).toEqual({ coord: null, reachedEndOfGrid: true });

    // ArrowUp / ArrowDown clamp safely at bounds
    expect(
      computeNextCellCoordinate({ rowIdx: 0, colKey: 'a' }, 'up', 3, allCols, editableCols)
    ).toEqual({ coord: { rowIdx: 0, colKey: 'a' } });
    expect(
      computeNextCellCoordinate({ rowIdx: 2, colKey: 'a' }, 'down', 3, allCols, editableCols)
    ).toEqual({ coord: { rowIdx: 2, colKey: 'a' } });
  });

  it('normalizes select options preserving blanks, -1 label, and legacy off-catalog codes', () => {
    const opts = normalizeSelectOptions(['-1', 'JN', 'F-10'], 'LEGACY_X');
    expect(opts[0]).toEqual({ value: '', label: '—' });
    expect(opts[1]).toEqual({ value: '-1', label: 'S/D (-1)' });
    expect(opts.find((o) => o.value === 'LEGACY_X')).toEqual({
      value: 'LEGACY_X',
      label: 'LEGACY_X',
    });
  });

  it('resolves SSOT numeric spec and eliminates inline row inputs/selects across LGG, Structural, and PLT', () => {
    const lggCols = getLggColumns({
      darkMode: true,
      lastRowGeologo: () => 'TA',
      lastRowFecha: () => '2026-03-01',
      lastRowTaladroName: () => 'FEGT26-001',
      deleteCorridaRow: () => {},
      insertCorridaRow: () => {},
      proyecto: 'Ferrobamba',
    });
    const lito1Col = lggCols.find((c) => c.key === 'lito1');
    const lito2Col = lggCols.find((c) => c.key === 'lito2');
    const rqdCol = lggCols.find((c) => c.key === 'rqd_m');
    expect(lito1Col?.renderCell).toBeUndefined();
    expect(typeof lito1Col?.getOptions).toBe('function');
    expect(typeof lito2Col?.getOptions).toBe('function');
    expect(rqdCol && resolveNumericSpecForColumn(rqdCol, 'lgg-cell').allow_minus_one).toBe(true);

    const estCols = getStructuralColumns({
      darkMode: true,
      activeTaladroName: 'FEGT26-001',
      corridas: [],
    });
    const profCol = estCols.find((c) => c.key === 'profundidad');
    const formaCol = estCols.find((c) => c.key === 'forma');
    const dipCol = estCols.find((c) => c.key === 'dip');
    expect(profCol?.renderCell).toBeUndefined();
    expect(formaCol?.renderCell).toBeUndefined();
    expect(dipCol?.renderCell).toBeUndefined();
    expect(formaCol?.formatCommitValue?.('3', { disc: {} as never, originalIndex: 0 })).toBe(3);
    expect(formaCol?.formatOptionLabel?.('1')).toBe('1 - Plano');

    const pltCols = getPltColumns({
      darkMode: true,
      collar: { name: 'FEGT26-001' },
      deleteRow: () => {},
    });
    const fechaCol = pltCols.find((c) => c.key === 'fecha');
    const litoPltCol = pltCols.find((c) => c.key === 'litologia_1');
    expect(fechaCol?.type).toBe('date');
    expect(fechaCol?.renderCell).toBeUndefined();
    expect(litoPltCol?.renderCell).toBeUndefined();

    // Ensure legacy per-cell keyboard handler in useStructuralState & inline row inputs in BaseEditableGrid are gone
    const structHookSrc = readFileSync(
      path.resolve(__dirname, '../../src/features/structural/useStructuralState.ts'),
      'utf-8'
    );
    expect(structHookSrc).not.toContain('handleKeyDown');

    const gridSrc = readFileSync(
      path.resolve(__dirname, '../../src/components/common/BaseEditableGrid.tsx'),
      'utf-8'
    );
    expect(gridSrc).toContain('useVirtualizer');
    expect(gridSrc).toContain('FloatingEditor');
    expect(gridSrc).not.toContain('renderLimit');
    expect(existsSync(path.resolve(__dirname, '../../src/components/common/grid/FloatingEditor.tsx'))).toBe(true);
  });

  it('enforces 100% opaque header tokens across LGG, Structural, PLT, and RMR without 100vw layout hacks', () => {
    const lggCols = getLggColumns({
      darkMode: true,
      lastRowGeologo: () => 'TA',
      lastRowFecha: () => '2026-03-01',
      lastRowTaladroName: () => 'FEGT26-001',
      deleteCorridaRow: () => {},
      insertCorridaRow: () => {},
      proyecto: 'Ferrobamba',
    });
    const estCols = getStructuralColumns({
      darkMode: true,
      activeTaladroName: 'FEGT26-001',
      corridas: [],
    });
    const pltCols = getPltColumns({
      darkMode: true,
      collar: { name: 'FEGT26-001' },
      deleteRow: () => {},
    });

    for (const c of [...lggCols, ...estCols]) {
      expect(c.headerBgClass).toMatch(/th-grid-/);
    }
    for (const c of pltCols.filter((col) => Boolean(col.headerBgClass))) {
      expect(c.headerBgClass).toMatch(/th-grid-/);
    }

    const rmrSrc = readFileSync(
      path.resolve(__dirname, '../../src/features/rmr/components/RmrGrid.tsx'),
      'utf-8'
    );
    expect(rmrSrc).toContain('GRID_HEADER_TONE');
    expect(rmrSrc).not.toContain('bg-purple-950/20');
    expect(rmrSrc).not.toContain('bg-amber-500/20');
    expect(rmrSrc).not.toContain('bg-fuchsia-500/20');

    const layoutSrc = readFileSync(
      path.resolve(__dirname, '../../src/components/layout/GeotechModuleLayout.tsx'),
      'utf-8'
    );
    expect(layoutSrc).not.toContain('100vw');
  });
});
