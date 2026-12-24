import { describe, expect, it } from 'vitest';

import { validateAmount } from './validation';

describe('validateAmount', () => {
  it('accepts amounts with up to 2 decimal places', () => {
    expect(validateAmount('25')).toEqual({ value: 25, error: null });
    expect(validateAmount('25.1')).toEqual({ value: 25.1, error: null });
    expect(validateAmount('25.12')).toEqual({ value: 25.12, error: null });
  });

  it('rejects amounts with more than 2 decimal places', () => {
    expect(validateAmount('25.123')).toEqual({
      value: null,
      error: 'Maximum 2 decimal places',
    });
    expect(validateAmount('0.999')).toEqual({
      value: null,
      error: 'Maximum 2 decimal places',
    });
  });
});
