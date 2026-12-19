import React from 'react';

export type SortDirection = 'ascending' | 'descending';

export interface Payment {
  id: string;
  amount: number;
  status: string;
  date: string;
}

export interface PaymentsTableProps {
  payments: Payment[];
  sortColumn?: keyof Payment;
  sortDirection?: SortDirection;
  onSort?: (column: keyof Payment) => void;
}

const columns: Array<{ key: keyof Payment; label: string }> = [
  { key: 'id', label: 'ID' },
  { key: 'amount', label: 'Amount' },
  { key: 'status', label: 'Status' },
  { key: 'date', label: 'Date' },
];

export function PaymentsTable({
  payments,
  sortColumn,
  sortDirection,
  onSort,
}: PaymentsTableProps) {
  const handleSortKeyDown = (
    event: React.KeyboardEvent<HTMLElement>,
    column: keyof Payment
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSort?.(column);
    }
  };

  return (
    <table>
      <thead>
        <tr>
          {columns.map((column) => {
            const isSorted = sortColumn === column.key;
            return (
              <th
                key={column.key}
                scope="col"
                aria-sort={isSorted ? sortDirection : undefined}
              >
                <span
                  role="button"
                  tabIndex={0}
                  onClick={() => onSort?.(column.key)}
                  onKeyDown={(event) => handleSortKeyDown(event, column.key)}
                >
                  {column.label}
                </span>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {payments.map((payment) => (
          <tr key={payment.id}>
            <td>{payment.id}</td>
            <td>{payment.amount}</td>
            <td>{payment.status}</td>
            <td>{payment.date}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default PaymentsTable;
