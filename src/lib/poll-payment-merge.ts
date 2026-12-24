import type { Payment } from '@/lib/types';

/**
 * Returns `prev` (same reference) when a polled payment is identical to the
 * current one, so React skips the re-render; otherwise returns `next`.
 * A status change always yields `next`.
 */
export function mergePolledPayment(
  prev: Payment | null,
  next: Payment
): Payment {
  if (!prev || prev.status !== next.status) return next;
  try {
    return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
  } catch {
    return next;
  }
}
