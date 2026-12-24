import type { Payment } from '@/lib/types';

export const TERMINAL_STATUSES = [
  'cancelled',
  'expired',
  'refunded',
  'settled',
] as const;

export type TerminalStatus = (typeof TERMINAL_STATUSES)[number];

export function isTerminalStatus(status?: string): status is TerminalStatus {
  return (TERMINAL_STATUSES as readonly string[]).includes(status ?? '');
}

const MESSAGES: Record<TerminalStatus, string> = {
  cancelled: 'This payment was cancelled',
  expired: 'This payment link has expired',
  refunded: 'This payment was refunded',
  settled: 'This payment has been settled',
};

interface PaymentTerminalStateProps {
  payment: Pick<Payment, 'status' | 'merchantName' | 'merchantEmail'>;
}

/** Static (non-spinner) message for terminal payment statuses (#939). */
export function PaymentTerminalState({ payment }: PaymentTerminalStateProps) {
  if (!isTerminalStatus(payment.status)) return null;
  return (
    <div
      data-testid={`payment-${payment.status}`}
      role="status"
      className="text-center py-6"
    >
      <h2 className="text-lg font-bold text-gray-900 mb-2">
        {MESSAGES[payment.status]}
      </h2>
      {payment.status === 'cancelled' && (
        <p className="text-sm text-gray-500">
          {payment.merchantName
            ? `Please contact ${payment.merchantName} if you think this is a mistake.`
            : 'Please contact the merchant if you think this is a mistake.'}
        </p>
      )}
    </div>
  );
}
