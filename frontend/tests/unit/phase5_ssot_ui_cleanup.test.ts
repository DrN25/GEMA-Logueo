import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import type { QaQcAlert, ValidationAlert } from '../../src/types/validation';

describe('Phase 5 SSOT UI cleanup & fieldId routing', () => {
  it('verifies legacy client rule engines have been removed', () => {
    const utilsDir = path.resolve(__dirname, '../../src/utils');
    expect(existsSync(path.join(utilsDir, 'qaQcRules.ts'))).toBe(false);
    expect(existsSync(path.join(utilsDir, 'mandatoryRules.ts'))).toBe(false);
    expect(existsSync(path.join(utilsDir, 'qaqcValidator.ts'))).toBe(false);
    expect(existsSync(path.join(utilsDir, 'qaQcTouch.ts'))).toBe(false);
  });

  it('supports shared QaQcAlert and ValidationAlert types independently of removed modules', () => {
    const q: QaQcAlert = {
      fieldId: 'plt-cell-from_m-0',
      type: 'CRITICA',
      message: 'Profundidad inicial mayor que final',
      ruleId: 'PLT_FROM_MAYOR_TO',
      section: 'PLT',
    };
    const v: ValidationAlert = {
      type: q.type,
      fieldId: q.fieldId,
      section: q.section,
      message: q.message,
    };
    expect(v.fieldId).toBe('plt-cell-from_m-0');
  });
});
