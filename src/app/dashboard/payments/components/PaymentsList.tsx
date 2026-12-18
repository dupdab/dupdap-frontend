'use client';

import { useCallback, useState } from 'react';

export interface PaymentFilters {
  status?: string;
  search?: string;
  from?: string;
  to?: string;
}

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
}

interface PaymentsListProps {
  payments: Payment[];
  filters?: PaymentFilters;
}

function buildExportQuery(filters?: PaymentFilters): string {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    });
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export default function PaymentsList({ payments, filters }: PaymentsListProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleExportCsv = useCallback(async () => {
    setIsExporting(true);
    setExportError(null);
    try {
      const response = await fetch(`/payments/export${buildExportQuery(filters)}`, {
        method: 'GET',
        headers: { Accept: 'text/csv' },
      });

      if (!response.ok) {
        throw new Error(`Export failed with status ${response.status}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'payments.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'Unable to export payments.'
      );
    } finally {
      setIsExporting(false);
    }
  }, [filters]);

  return (
    <div className="payments-list">
      <div className="payments-list__toolbar">
        <button
          type="button"
          className="payments-list__export-button"
          onClick={handleExportCsv}
          disabled={isExporting}
          aria-busy={isExporting}
        >
          {isExporting ? 'Exporting…' : 'Export CSV'}
        </button>
        {isExporting && (
          <span className="payments-list__export-progress" role="status">
            Preparing CSV export…
          </span>
        )}
        {exportError && (
          <span className="payments-list__export-error" role="alert">
            {exportError}
          </span>
        )}
      </div>

      <table className="payments-list__table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Amount</th>
            <th>Currency</th>
            <th>Status</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id}>
              <td>{payment.id}</td>
              <td>{payment.amount}</td>
              <td>{payment.currency}</td>
              <td>{payment.status}</td>
              <td>{payment.createdAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
