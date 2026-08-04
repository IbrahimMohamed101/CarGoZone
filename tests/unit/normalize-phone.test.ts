import { describe, expect, it } from 'vitest';

import { normalizePhone } from '../../src/modules/contacts/domain/normalize-phone.js';
import { AppError } from '../../src/shared/errors/app-error.js';

describe('normalizePhone', () => {
  it('normalizes common international formatting', () => {
    expect(normalizePhone('00 20 (100) 000-0000')).toBe('+201000000000');
  });

  it('rejects local numbers without a country code', () => {
    expect(() => normalizePhone('01000000000')).toThrowError(AppError);
  });
});
