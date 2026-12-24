const STEPS = ['Approve', 'Deposit', 'Confirming'] as const;

/** Maps a payment status to the 1-based step shown to the customer. */
export function getPaymentStep(status?: string): number | null {
  switch (status ?? 'pending') {
    case 'pending':
      return 1;
    case 'confirmed':
    case 'settling':
      return 3;
    default:
      return null;
  }
}

interface PaymentStepIndicatorProps {
  status?: string;
  /** Overrides the step derived from status (e.g. 2 once a deposit is seen). */
  step?: number;
}

export function PaymentStepIndicator({
  status,
  step,
}: PaymentStepIndicatorProps) {
  const current = step ?? getPaymentStep(status);
  if (current === null) return null;
  return (
    <div data-testid="payment-step-indicator" className="mb-4">
      <p
        role="status"
        aria-live="polite"
        className="text-xs font-medium text-gray-700 text-center mb-2"
      >
        Step {current} of {STEPS.length}: {STEPS[current - 1]}
      </p>
      <ol className="flex gap-1" aria-hidden="true">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ease-in-out motion-reduce:transition-none ${
              i < current ? 'bg-brand-500' : 'bg-gray-200'
            }`}
          />
        ))}
      </ol>
    </div>
  );
}
