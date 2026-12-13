import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { syncStructuralRowsWithCorridas } from '../../src/features/structural/estUiHelpers';

describe('Phase 12 Structural Hydration Preserves Measured Wall Strength', () => {
  const corridas = [
    { corrida: 1, de: 0.0, a: 1.5, lito1: 'LMT', lito2: 'LMT', lito3: 'LMT_M', resistencia: 'R2' },
  ];

  it('preserves existing dureza_pared when syncing/hydrating DB rows with preserveExistingDureza', () => {
    const synced = syncStructuralRowsWithCorridas(
      [
        { de: 0.0, a: 1.5, corrida: 1, profundidad: 0.6, lito1: 'OLD', dureza_pared: 'R5' },
        { de: 0.0, a: 1.5, corrida: 1, profundidad: 0.9, lito1: 'OLD', dureza_pared: '' },
      ],
      corridas,
      { preserveExistingDureza: true }
    );

    expect(synced[0].dureza_pared).toBe('R5');
    expect(synced[0].lito1).toBe('LMT');
    expect(synced[1].dureza_pared).toBe('R2');
  });

  it('portals FullscreenModal and IndividualDrillholeReport lightbox to document.body and maintains light-mode contrast', () => {
    const srcRoot = path.resolve(__dirname, '../../src');
    const fullscreenSrc = readFileSync(path.join(srcRoot, 'components/ui/FullscreenModal.tsx'), 'utf8');
    expect(fullscreenSrc).toContain('createPortal');
    expect(fullscreenSrc).toContain('document.body');

    const saveModalSrc = readFileSync(path.join(srcRoot, 'components/common/SaveConfirmModal.tsx'), 'utf8');
    expect(saveModalSrc).toContain('bg-rose-50 dark:bg-rose-950/80');
    expect(saveModalSrc).toContain('text-rose-900 dark:text-rose-100');
    expect(saveModalSrc).toContain('text-violet-950 dark:text-violet-100');

    const rmrChartsSrc = readFileSync(path.join(srcRoot, 'features/rmr/components/RmrCharts.tsx'), 'utf8');
    expect(rmrChartsSrc).toContain('BieniawskiChartSection');
    expect(rmrChartsSrc).toContain('PriestHudsonChartSection');
    expect(rmrChartsSrc).not.toContain('chartRect.left');

    const bienSrc = readFileSync(path.join(srcRoot, 'features/dashboard/BieniawskiChartSection.tsx'), 'utf8');
    expect(bienSrc).toContain('FloatingTooltip');
    const phSrc = readFileSync(path.join(srcRoot, 'features/dashboard/PriestHudsonChartSection.tsx'), 'utf8');
    expect(phSrc).toContain('FloatingTooltip');
  });
});
