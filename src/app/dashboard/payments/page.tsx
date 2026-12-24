'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { QrCode, Link2, Layers, Plus } from 'lucide-react';
import { format } from 'date-fns';

type PaymentOrigin = 'qr' | 'link' | 'batch';

interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  origin: PaymentOrigin;
  createdAt: string;
  customerEmail?: string;
}

interface PaymentFilters {
  status: string;
  search: string;
  from: string;
  to: string;
}

const DEFAULT_FILTERS: PaymentFilters = {
  status: '',
  search: '',
  from: '',
  to: '',
};

const ORIGIN_META: Record<PaymentOrigin, { label: string; Icon: typeof QrCode }> = {
  qr: { label: 'QR payment', Icon: QrCode },
  link: { label: 'Payment link', Icon: Link2 },
  batch: { label: 'Batch payment', Icon: Layers },
};

const ORIGIN_FILTERS: { value: PaymentOrigin | 'all'; label: string }[] = [
  { value: 'all', label: 'All origins' },
  { value: 'qr', label: 'QR payment' },
  { value: 'link', label: 'Payment link' },
  { value: 'batch', label: 'Batch payment' },
];

function buildQuery(filters: PaymentFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.search) params.set('search', filters.search);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  const query = params.toString();
  return query ? `?${query}` : '';
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [filters, setFilters] = useState<PaymentFilters>(DEFAULT_FILTERS);
  const [originFilter, setOriginFilter] = useState<PaymentOrigin | 'all'>('all');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useMemo(() => buildQuery(filters), [filters]);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/payments${query}`);
      if (!res.ok) throw new Error('Failed to load payments');
      const data = await res.json();
      setPayments(Array.isArray(data) ? data : data.payments ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleExportCsv = useCallback(async () => {
    setExporting(true);
    setError(null);
    try {
      const res = await fetch(`/payments/export${query}`, {
        method: 'GET',
        headers: { Accept: 'text/csv' },
      });
      if (!res.ok) throw new Error('Failed to export payments');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `payments-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export payments');
    } finally {
      setExporting(false);
    }
  }, [query]);

  const filteredPayments = useMemo(
    () =>
      originFilter === 'all'
        ? payments
        : payments.filter((payment) => payment.origin === originFilter),
    [payments, originFilter],
  );

  return (
    <div className="p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Payments</h1>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/payments/new"
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create payment
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exporting && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent"
                aria-hidden="true"
              />
            )}
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          placeholder="Search payments"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          className="rounded-md border px-3 py-2 text-sm"
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="rounded-md border px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="succeeded">Succeeded</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
        <input
          type="date"
          value={filters.from}
          onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
          className="rounded-md border px-3 py-2 text-sm"
          aria-label="From date"
        />
        <input
          type="date"
          value={filters.to}
          onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
          className="rounded-md border px-3 py-2 text-sm"
          aria-label="To date"
        />
        <select
          id="origin-filter"
          value={originFilter}
          onChange={(event) =>
            setOriginFilter(event.target.value as PaymentOrigin | 'all')
          }
          className="rounded-md border px-3 py-2 text-sm"
          aria-label="Payment origin"
        >
          {ORIGIN_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Loading payments…</p>
      ) : filteredPayments.length === 0 ? (
        <p className="text-sm text-gray-500">No payments found.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2">ID</th>
              <th className="py-2">Origin</th>
              <th className="py-2">Amount</th>
              <th className="py-2">Status</th>
              <th className="py-2">Customer</th>
              <th className="py-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.map((payment) => {
              const { label, Icon } = ORIGIN_META[payment.origin];
              return (
                <tr key={payment.id} className="border-b">
                  <td className="py-2">{payment.id}</td>
                  <td className="py-2">
                    <span
                      className="inline-flex items-center justify-center"
                      title={label}
                      aria-label={label}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </td>
                  <td className="py-2">
                    {payment.amount} {payment.currency}
                  </td>
                  <td className="py-2">{payment.status}</td>
                  <td className="py-2">{payment.customerEmail ?? '—'}</td>
                  <td className="py-2">
                    <span title={new Date(payment.createdAt).toISOString()}>
                      {format(new Date(payment.createdAt), 'dd MMM yyyy HH:mm')}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
    </div>
  );
}
