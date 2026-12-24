'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';

type DisputeStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | string;

type Dispute = {
  id: string;
  paymentId?: string;
  paymentReference?: string;
  reason?: string;
  status: DisputeStatus;
  createdAt: string;
};

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'RESOLVED', label: 'Resolved' },
];

function formatStatus(status: string) {
  return status.replace(/_/g, ' ');
}

function statusClasses(status: string) {
  switch (status) {
    case 'OPEN':
      return 'bg-red-50 text-red-700 ring-red-600/20';
    case 'UNDER_REVIEW':
      return 'bg-amber-50 text-amber-700 ring-amber-600/20';
    case 'RESOLVED':
      return 'bg-green-50 text-green-700 ring-green-600/20';
    default:
      return 'bg-gray-50 text-gray-700 ring-gray-600/20';
  }
}

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDisputes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/disputes');
      if (!res.ok) throw new Error('Failed to load disputes');
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.disputes ?? data.data ?? [];
      setDisputes(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load disputes');
      setDisputes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

  const filtered = useMemo(
    () =>
      statusFilter === 'ALL'
        ? disputes
        : disputes.filter((d) => d.status === statusFilter),
    [disputes, statusFilter]
  );

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Disputes
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track and respond to payment disputes.
          </p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label htmlFor="dispute-status-filter" className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Status
        </label>
        <select
          id="dispute-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900"
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
            <tr>
              <th className="px-4 py-3 font-medium">Dispute ID</th>
              <th className="px-4 py-3 font-medium">Payment reference</th>
              <th className="px-4 py-3 font-medium">Reason</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Created at</th>
              <th className="px-4 py-3 font-medium">Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {loading ? (
              <tr>
                <td className="px-4 py-6 text-gray-500" colSpan={6}>
                  Loading disputes…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-gray-500" colSpan={6}>
                  No disputes found.
                </td>
              </tr>
            ) : (
              filtered.map((dispute) => {
                const paymentRef = dispute.paymentReference ?? dispute.paymentId ?? '—';
                const paymentHref = dispute.paymentId
                  ? `/dashboard/payments/${dispute.paymentId}`
                  : null;
                return (
                  <tr key={dispute.id} className="text-gray-700 dark:text-gray-200">
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/disputes/${dispute.id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {dispute.id}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{paymentRef}</td>
                    <td className="px-4 py-3">{dispute.reason ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${statusClasses(
                          dispute.status
                        )}`}
                      >
                        {formatStatus(dispute.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {dispute.createdAt
                        ? new Date(dispute.createdAt).toLocaleString()
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {paymentHref ? (
                        <Link
                          href={paymentHref}
                          className="text-blue-600 hover:underline"
                        >
                          View payment
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
