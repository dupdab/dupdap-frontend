import { describe, expect, it } from 'vitest';

import { mergePolledPayment } from './poll-payment-merge';
import type { Payment } from './types';

const p = (o: Record<string, unknown> = {}) =>
  ({ id: '1', status: 'pending', ...o }) as unknown as Payment;

describe('mergePolledPayment', () => {
  it('keeps the previous reference when nothing changed', () => {
    const prev = p();
    expect(mergePolledPayment(prev, p())).toBe(prev);
  });
  it('returns the new payment when status changes', () => {
    const next = p({ status: 'settled' });
    expect(mergePolledPayment(p(), next)).toBe(next);
  });
  it('returns the new payment when other fields change', () => {
    const next = p({ amount: 5 });
    expect(mergePolledPayment(p(), next)).toBe(next);
  });
  it('returns next when there is no previous payment', () => {
    const next = p();
    expect(mergePolledPayment(null, next)).toBe(next);
  });
});
