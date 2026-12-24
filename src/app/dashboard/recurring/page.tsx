'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

type RecurringStatus = 'active' | 'paused' | 'cancelled' | string;

type RecurringPayment = {
  id: string;
  schedule: string;
  amount: number;
  currency?: string;
  nextRunAt?: string;
  status: RecurringStatus;
  description?: string;
  customerEmail?: string;
};

type FormState = {
  schedule: string;
  amount: string;
  currency: string;
  nextRunAt: string;
  description: string;
  customerEmail: string;
};

const EMPTY_FORM: FormState = {
  schedule: 'weekly',
  amount: '',
  currency: 'USD',
  nextRunAt: '',
  description: '',
  customerEmail: '',
};

function formatAmount(amount: number, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function formatDate(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function statusClasses(status: string) {
  switch (status) {
    case 'active':
      return 'bg-green-50 text-green-700 ring-green-600/20';
    case 'paused':
      return 'bg-amber-50 text-amber-700 ring-amber-600/20';
    case 'cancelled':
      return 'bg-gray-100 text-gray-700 ring-gray-600/20';
    default:
      return 'bg-gray-50 text-gray-700 ring-gray-600/20';
  }
}

export default function RecurringPaymentsPage() {
  const [items, setItems] = useState<RecurringPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/recurring-payments');
      if (!res.ok) throw new Error('Failed to load recurring payments');
      const data = await res.json();
      const list = Array.isArray(data)
        ? data
        : data.recurringPayments ?? data.data ?? [];
      setItems(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recurring payments');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const sortedItems = useMemo(
    () =>
      [...items].sort((a, b) => {
        const aTime = a.nextRunAt ? new Date(a.nextRunAt).getTime() : 0;
        const bTime = b.nextRunAt ? new Date(b.nextRunAt).getTime() : 0;
        return aTime - bTime;
      }),
    [items]
  );

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function startEdit(item: RecurringPayment) {
    setEditingId(item.id);
    setForm({
      schedule: item.schedule || 'weekly',
      amount: String(item.amount ?? ''),
      currency: item.currency || 'USD',
      nextRunAt: item.nextRunAt ? item.nextRunAt.slice(0, 16) : '',
      description: item.description || '',
      customerEmail: item.customerEmail || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      schedule: form.schedule,
      amount: Number(form.amount),
      currency: form.currency,
      nextRunAt: form.nextRunAt ? new Date(form.nextRunAt).toISOString() : undefined,
      description: form.description || undefined,
      customerEmail: form.customerEmail || undefined,
    };

    try {
      if (editingId) {
        const res = await fetch(`/api/recurring-payments/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Failed to update recurring payment');
        const updated = await res.json().catch(() => ({ id: editingId, ...payload }));
        setItems((prev) =>
          prev.map((item) =>
            item.id === editingId ? { ...item, ...updated, ...payload } : item
          )
        );
      } else {
        const res = await fetch('/api/recurring-payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Failed to create recurring payment');
        const created = await res.json().catch(() => null);
        const newItem: RecurringPayment = created?.recurringPayment ??
          created ?? {
            id: `rp_${Date.now()}`,
            ...payload,
            status: 'active',
          };
        setItems((prev) => [newItem, ...prev]);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save recurring payment');
    } finally {
      setSaving(false);
    }
  }

  async function handleAction(
    item: RecurringPayment,
    action: 'pause' | 'resume' | 'cancel'
  ) {
    setActionId(item.id);
    setError(null);
    const nextStatus = action === 'pause' ? 'paused' : action === 'resume' ? 'active' : 'cancelled';
    try {
      const res = await fetch(`/api/recurring-payments/${item.id}/${action}`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error(`Failed to ${action} recurring payment`);
      setItems((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, status: nextStatus } : p))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} recurring payment`);
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
          Recurring payments
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage recurring payment schedules for your customers.
        </p>
      </div>

      <div className="mb-8 rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900">
        <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">
          {editingId ? 'Edit recurring payment' : 'Create recurring payment'}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="rp-amount" className="mb-1 block text-sm font-medium">
              Amount (USD) <span className="text-red-500">*</span>
            </label>
            <input
              id="rp-amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-950"
              placeholder="0.00"
            />
          </div>

          <div>
            <label htmlFor="rp-schedule" className="mb-1 block text-sm font-medium">
              Schedule <span className="text-red-500">*</span>
            </label>
            <select
              id="rp-schedule"
              value={form.schedule}
              onChange={(e) => setForm((f) => ({ ...f, schedule: e.target.value }))}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-950"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Biweekly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
            </select>
          </div>

          <div>
            <label htmlFor="rp-next-run" className="mb-1 block text-sm font-medium">
              Next run date
            </label>
            <input
              id="rp-next-run"
              type="datetime-local"
              value={form.nextRunAt}
              onChange={(e) => setForm((f) => ({ ...f, nextRunAt: e.target.value }))}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-950"
            />
          </div>

          <div>
            <label htmlFor="rp-email" className="mb-1 block text-sm font-medium">
              Customer email <span className="text-gray-400">(optional)</span>
            </label>
            <input
              id="rp-email"
              type="email"
              value={form.customerEmail}
              onChange={(e) => setForm((f) => ({ ...f, customerEmail: e.target.value }))}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-950"
              placeholder="customer@example.com"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="rp-description" className="mb-1 block text-sm font-medium">
              Description <span className="text-gray-400">(optional)</span>
            </label>
            <input
              id="rp-description"
              type="text"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-950"
              placeholder="Subscription, retainer, etc."
            />
          </div>

          <div className="md:col-span-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving || !form.amount}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create recurring payment'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200"
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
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
              <th className="px-4 py-3 font-medium">Schedule</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Next run date</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {loading ? (
              <tr>
                <td className="px-4 py-6 text-gray-500" colSpan={5}>
                  Loading recurring payments…
                </td>
              </tr>
            ) : sortedItems.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-gray-500" colSpan={5}>
                  No recurring payments found.
                </td>
              </tr>
            ) : (
              sortedItems.map((item) => {
                const busy = actionId === item.id;
                const isPaused = item.status === 'paused';
                const isCancelled = item.status === 'cancelled';
                return (
                  <tr key={item.id} className="text-gray-700 dark:text-gray-200">
                    <td className="px-4 py-3 capitalize">{item.schedule}</td>
                    <td className="px-4 py-3">{formatAmount(item.amount, item.currency)}</td>
                    <td className="px-4 py-3">{formatDate(item.nextRunAt)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${statusClasses(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          disabled={busy || isCancelled}
                          className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-800"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(item, isPaused ? 'resume' : 'pause')}
                          disabled={busy || isCancelled}
                          className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-800"
                        >
                          {isPaused ? 'Resume' : 'Pause'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(item, 'cancel')}
                          disabled={busy || isCancelled}
                          className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                          Cancel
                        </button>
                      </div>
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
