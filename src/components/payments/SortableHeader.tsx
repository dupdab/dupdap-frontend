import React from 'react';

export type SortDirection = 'ascending' | 'descending' | null;

export interface SortableHeaderProps {
  label: string;
  sortKey: string;
  activeSortKey: string | null;
  sortDirection: SortDirection;
  onSort: (key: string) => void;
  className?: string;
}

export function SortableHeader({
  label,
  sortKey,
  activeSortKey,
  sortDirection,
  onSort,
  className,
}: SortableHeaderProps) {
  const isSorted = activeSortKey === sortKey && sortDirection !== null;
  const ariaSort = isSorted ? sortDirection : undefined;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTableCellElement>) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      onSort(sortKey);
    }
  };

  return (
    <th
      scope="col"
      role="button"
      tabIndex={0}
      aria-sort={ariaSort}
      onClick={() => onSort(sortKey)}
      onKeyDown={handleKeyDown}
      className={className}
    >
      {label}
      {isSorted && (
        <span aria-hidden="true">
          {sortDirection === 'ascending' ? ' \u25B2' : ' \u25BC'}
        </span>
      )}
    </th>
  );
}

export default SortableHeader;
