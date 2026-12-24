export type PaymentStatus =
  | 'PENDING'
  | 'EXPIRED'
  | 'CONFIRMED'
  | 'SETTLED'
  | 'PARTIALLY_REFUNDED';

export interface StatusColor {
  badge: string;
  label: string;
}

/**
 * Visual styling for payment statuses.
 * PENDING: yellow (attention needed)
 * EXPIRED: grey (closed, no action)
 * CONFIRMED: blue (in progress)
 * SETTLED: green (complete)
 * PARTIALLY_REFUNDED: orange (partial return)
 */
export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, StatusColor> = {
  PENDING: {
    badge: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    label: 'Pending',
  },
  EXPIRED: {
    badge: 'bg-gray-100 text-gray-600 border-gray-300',
    label: 'Expired',
  },
  CONFIRMED: {
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
    label: 'Confirmed',
  },
  SETTLED: {
    badge: 'bg-green-100 text-green-800 border-green-300',
    label: 'Settled',
  },
  PARTIALLY_REFUNDED: {
    badge: 'bg-orange-100 text-orange-800 border-orange-300',
    label: 'Partially refunded',
  },
};

export function getPaymentStatusColor(status: string): StatusColor {
  return (
    PAYMENT_STATUS_COLORS[status as PaymentStatus] ?? {
      badge: 'bg-gray-100 text-gray-600 border-gray-300',
      label: status,
    }
  );
}
