import React from 'react';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  className,
}) => {
  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

  const handlePrev = () => {
    if (!isFirstPage) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (!isLastPage) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <nav
      className={className}
      aria-label="Pagination"
      data-testid="pagination"
    >
      <button
        type="button"
        onClick={handlePrev}
        disabled={isFirstPage}
        aria-label="Previous page"
        data-testid="pagination-prev"
      >
        Prev
      </button>
      <span data-testid="pagination-info">
        Page {currentPage} of {totalPages}
      </span>
      <button
        type="button"
        onClick={handleNext}
        disabled={isLastPage}
        aria-label="Next page"
        data-testid="pagination-next"
      >
        Next
      </button>
    </nav>
  );
};

export default Pagination;
