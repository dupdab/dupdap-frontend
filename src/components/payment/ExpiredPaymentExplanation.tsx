import type { Payment } from '@/lib/types';

interface ExpiredPaymentExplanationProps {
  payment: Pick<Payment, 'merchantName' | 'merchantEmail' | 'merchantWebsite'>;
}

function safeHttpUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

/** Explains what an expired payment means and what to do next (#938). */
export function ExpiredPaymentExplanation({
  payment,
}: ExpiredPaymentExplanationProps) {
  const website = safeHttpUrl(payment.merchantWebsite);
  const who = payment.merchantName || 'the merchant';
  return (
    <div data-testid="expired-explanation" className="mb-4">
      <p className="text-sm text-gray-500">
        This payment link has expired. Please contact {who} to generate a new
        one.
      </p>
      {payment.merchantEmail && (
        <p className="text-sm mt-2">
          <a
            href={`mailto:${payment.merchantEmail}`}
            className="text-brand-600 underline"
          >
            {payment.merchantEmail}
          </a>
        </p>
      )}
      {website && (
        <p className="text-sm mt-1">
          <a
            href={website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-600 underline"
          >
            Visit merchant website
          </a>
        </p>
      )}
    </div>
  );
}
