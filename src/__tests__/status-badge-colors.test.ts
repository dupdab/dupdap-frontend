import { describe, expect, it } from 'vitest';
import { DEFAULT_STATUS_COLOR, STATUS_COLORS } from '@/lib/utils';
import type { PaymentStatus } from '@/lib/types';

const PAYMENT_STATUSES: PaymentStatus[] = [
  'pending',
  'confirmed',
  'settling',
  'settled',
  'completed',
  'failed',
  'expired',
  'partially_refunded',
  'refunded',
  'cancelled',
];

describe('payment status badge colors', () => {
  it('maps every payment status to a non-default color', () => {
    for (const status of PAYMENT_STATUSES) {
      expect(STATUS_COLORS[status]).toBeDefined();
      expect(STATUS_COLORS[status]).not.toBe(DEFAULT_STATUS_COLOR);
    }
  });

  it('uses orange styling for partially_refunded', () => {
    expect(STATUS_COLORS['partially_refunded']).toMatch(/orange/i);
  });
});
