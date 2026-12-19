import React from 'react';

export type SortDirection = 'ascending' | 'descending' | null;

export interface SortState {
  column: string;
  direction: SortDirection;
}

export interface PaymentsTableHeaderProps {
  sort: SortState;
  onSort: (column: string) => void;
}

interface Column {
  key: string;
  label: string;
  sortable?: boolean;
}

const COLUMNS: Column[] = [
  { key: 'date', label: 'Date', sortable: true },
  { key: 'recipient', label: 'Recipient', sortable: true },
  { key: 'amount', label: 'Amount', sortable: true },
  { key: 'status', label: 'Status', sortable: true },
];

export function PaymentsTableHeader({ sort, onSort }: PaymentsTableHeaderProps) {
  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLTableCellElement>,
    columnKey: string
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSort(columnKey);
    }
  };

  return (
    <thead>
      <tr>
        {COLUMNS.map((column) => {
          const isSorted = sort.column === column.key && sort.direction !== null;
          const ariaSort = isSorted ? sort.direction ?? undefined : undefined;

          return (
            <th
              key={column.key}
              scope="col"
              aria-sort={ariaSort}
            >
              {column.sortable ? (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={() => onSort(column.key)}
                  onKeyDown={(event) => handleKeyDown(event, column.key)}
                  aria-label={`Sort by ${column.label}${
                    isSorted ? `, currently ${sort.direction}` : ''
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  {column.label}
                  {isSorted ? (sort.direction === 'ascending' ? ' \u2191' : ' \u2193') : ''}
                </span>
              ) : (
                column.label
              )}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

export default PaymentsTableHeader;
