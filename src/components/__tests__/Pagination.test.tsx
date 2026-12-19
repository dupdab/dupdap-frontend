import { render, screen, fireEvent } from '@testing-library/react';
import Pagination from '../Pagination';

describe('Pagination', () => {
  it('disables both Prev and Next on a single page', () => {
    const onPageChange = jest.fn();
    render(<Pagination currentPage={1} totalPages={1} onPageChange={onPageChange} />);

    const prev = screen.getByRole('button', { name: /prev/i });
    const next = screen.getByRole('button', { name: /next/i });

    expect(prev).toBeDisabled();
    expect(next).toBeDisabled();

    fireEvent.click(next);
    fireEvent.click(prev);
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('disables Prev on the first page and allows Next', () => {
    const onPageChange = jest.fn();
    render(<Pagination currentPage={1} totalPages={5} onPageChange={onPageChange} />);

    const prev = screen.getByRole('button', { name: /prev/i });
    const next = screen.getByRole('button', { name: /next/i });

    expect(prev).toBeDisabled();
    expect(next).not.toBeDisabled();

    fireEvent.click(next);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('disables Next on the last page and allows Prev', () => {
    const onPageChange = jest.fn();
    render(<Pagination currentPage={5} totalPages={5} onPageChange={onPageChange} />);

    const prev = screen.getByRole('button', { name: /prev/i });
    const next = screen.getByRole('button', { name: /next/i });

    expect(next).toBeDisabled();
    expect(prev).not.toBeDisabled();

    fireEvent.click(next);
    expect(onPageChange).not.toHaveBeenCalled();

    fireEvent.click(prev);
    expect(onPageChange).toHaveBeenCalledWith(4);
  });
});
