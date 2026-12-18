import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PaymentsPage from './page';

const mockFetch = jest.fn();

global.fetch = mockFetch as unknown as typeof fetch;

beforeEach(() => {
  mockFetch.mockReset();
});

describe('PaymentsPage CSV export', () => {
  it('renders an Export CSV button', () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ payments: [], total: 0 }),
    });

    render(<PaymentsPage />);

    expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
  });

  it('calls GET /payments/export with current filters and triggers download', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ payments: [], total: 0 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        blob: async () => new Blob(['id,amount\n1,100'], { type: 'text/csv' }),
        headers: new Headers({ 'content-disposition': 'attachment; filename="payments.csv"' }),
      });

    const createObjectURL = jest.fn(() => 'blob:mock-url');
    const revokeObjectURL = jest.fn();
    Object.defineProperty(window.URL, 'createObjectURL', { value: createObjectURL, writable: true });
    Object.defineProperty(window.URL, 'revokeObjectURL', { value: revokeObjectURL, writable: true });

    render(<PaymentsPage />);

    const exportButton = screen.getByRole('button', { name: /export csv/i });
    fireEvent.click(exportButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/payments/export'),
        expect.any(Object)
      );
    });

    await waitFor(() => {
      expect(createObjectURL).toHaveBeenCalled();
    });
  });

  it('shows a progress indicator while export is in flight', async () => {
    let resolveExport: (value: unknown) => void;
    const exportPromise = new Promise((resolve) => {
      resolveExport = resolve;
    });

    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ payments: [], total: 0 }),
      })
      .mockReturnValueOnce(exportPromise);

    render(<PaymentsPage />);

    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));

    expect(await screen.findByText(/exporting/i)).toBeInTheDocument();

    resolveExport!({ ok: true, blob: async () => new Blob([''], { type: 'text/csv' }) });
  });
});

