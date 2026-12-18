import React from 'react';

export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'SETTLED' | 'EXPIRED';

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
  className?: string;
}

const STATUS_STYLES: Record<PaymentStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  CONFIRMED: 'bg-blue-100 text-blue-800 border-blue-300',
  SETTLED: 'bg-green-100 text-green-800 border-green-300',
  EXPIRED: 'bg-gray-100 text-gray-600 border-gray-300',
};

const STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  SETTLED: 'Settled',
  EXPIRED: 'Expired',
};

export function PaymentStatusBadge({ status, className = '' }: PaymentStatusBadgeProps) {
  const styles = STATUS_STYLES[status] ?? STATUS_STYLES.EXPIRED;
  const label = STATUS_LABELS[status] ?? status;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles} ${className}`.trim()}
      data-status={status}
    >
      {label}
    </span>
  );
}

export default PaymentStatusBadge;
