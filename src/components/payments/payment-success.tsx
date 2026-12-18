"use client";

import { useState } from "react";
import { Check, Copy, Mail } from "lucide-react";

interface PaymentSuccessProps {
  paymentId: string;
  amount?: string;
  onClose?: () => void;
}

export function PaymentSuccess({ paymentId, amount, onClose }: PaymentSuccessProps) {
  const [copied, setCopied] = useState(false);
  const paymentLink = `https://app.dupdub.xyz/pay/${paymentId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(paymentLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable; fall back to a prompt-free no-op.
    }
  };

  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    "Payment link"
  )}&body=${encodeURIComponent(
    `Here is your payment link: ${paymentLink}`
  )}`;

  return (
    <div className="flex flex-col items-center gap-4 p-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
        <Check className="h-6 w-6 text-green-600" />
      </div>
      <h2 className="text-lg font-semibold">Payment created</h2>
      {amount && <p className="text-sm text-muted-foreground">{amount}</p>}

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-medium"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy payment link
            </>
          )}
        </button>

        <a
          href={mailtoHref}
          className="inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-medium"
        >
          <Mail className="h-4 w-4" />
          Share via email
        </a>
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-muted-foreground underline"
        >
          Done
        </button>
      )}
    </div>
  );
}

export default PaymentSuccess;
