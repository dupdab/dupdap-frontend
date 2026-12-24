import { describe, expect, it } from 'vitest';

import { isFailedDelivery } from './webhook-replay';

describe('isFailedDelivery', () => {
  it('treats missing and non-2xx codes as failed', () => {
    expect(isFailedDelivery(null)).toBe(true);
    expect(isFailedDelivery(500)).toBe(true);
    expect(isFailedDelivery(404)).toBe(true);
  });
  it('treats 2xx as successful', () => {
    expect(isFailedDelivery(200)).toBe(false);
    expect(isFailedDelivery(204)).toBe(false);
  });
});
