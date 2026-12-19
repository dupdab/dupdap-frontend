'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';

const DESCRIPTION_MAX_LENGTH = 500;
const AMOUNT_MAX = 1_000_000;

type CreatedPayment = {
  id: string;
  shortToken?: string;
  payUrl?: string;
};

export default function NewPaymentPage() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [expiry, setExpiry] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdPayment, setCreatedPayment] = useState<CreatedPayment | null>(null);
  const [copied, setCopied] = useState(false);

  const parsedAmount = amount.trim() === '' ? NaN : Number(amount);
  const amountError =
    amount.trim() === ''
      ? null
      : Number.isNaN(parsedAmount)
        ? 'Enter a valid amount'
        : parsedAmount <= 0
          ? 'Amount must be greater than 0'
          : parsedAmount > AMOUNT_MAX
            ? 'Amount cannot exceed 1,000,000.00'
            : null;

  const descriptionTooLong = description.length > DESCRIPTION_MAX_LENGTH;

  const paymentLink = createdPayment
    ? `${window.location.origin}${createdPayment.payUrl ?? `/pay/${createdPayment.shortToken ?? createdPayment.id}`}`
    : '';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (descriptionTooLong || amountError || amount.trim() === '') return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(amount),
          description: description || undefined,
          customerEmail: customerEmail || undefined,
          expiresAt: expiry ? new Date(expiry).toISOString() : undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'Failed to create payment');
      }
      const data = await res.json().catch(() => ({}));
      const payment = (data.payment ?? data) as CreatedPayment & { payUrl?: string };
      setCreatedPayment({ ...payment, payUrl: data.payUrl ?? payment.payUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create payment');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyLink() {
    if (!paymentLink) return;
    try {
      await navigator.clipboard.writeText(paymentLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Failed to copy payment link');
    }
  }

  if (createdPayment) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <h1 className="mb-2 text-2xl font-semibold text-gray-900 dark:text-gray-100">
          Payment created
        </h1>
        <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
          Share the QR code or link with your customer to collect payment.
        </p>

        <div className="rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-900">
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-lg bg-white p-3 shadow-sm ring-1 ring-gray-100">
              <QRCodeSVG value={paymentLink} size={200} level="M" includeMargin />
            </div>
            <p className="text-xs text-gray-500">Scan to pay</p>
          </div>

          <div className="mt-6">
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Payment link
            </label>
            <div className="break-all rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
              {paymentLink}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCopyLink}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {copied ? 'Copied!' : 'Copy payment link'}
            </button>
            <Link
              href="/dashboard/payments"
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Back to payments
            </Link>
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
          Create payment
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Generate a payment link and QR code for your customer.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="amount" className="mb-1 block text-sm font-medium">
            Amount (USD) <span className="text-red-500">*</span>
          </label>
          <input
            id="amount"
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900"
            placeholder="0.00"
            required
          />
          {amountError && <p className="mt-1 text-sm text-red-600">{amountError}</p>}
        </div>

        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={3}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900"
            placeholder="What is this payment for?"
          />
          <div
            className={`mt-1 text-right text-xs ${
              descriptionTooLong ? 'text-red-600' : 'text-gray-500'
            }`}
          >
            {description.length} / {DESCRIPTION_MAX_LENGTH}
          </div>
        </div>

        <div>
          <label htmlFor="customerEmail" className="mb-1 block text-sm font-medium">
            Customer email <span className="text-gray-400">(optional)</span>
          </label>
          <input
            id="customerEmail"
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900"
            placeholder="customer@example.com"
          />
        </div>

        <div>
          <label htmlFor="expiry" className="mb-1 block text-sm font-medium">
            Expiry <span className="text-gray-400">(optional)</span>
          </label>
          <input
            id="expiry"
            type="datetime-local"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900"
          />
          <p className="mt-1 text-xs text-gray-500">
            Leave blank for a payment link that does not expire.
          </p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting || descriptionTooLong || !!amountError || amount.trim() === ''}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Creating…' : 'Create payment'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/dashboard/payments')}
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
