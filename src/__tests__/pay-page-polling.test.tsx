import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import PayPage from '../pages/PayPage';

const mockFetch = jest.fn();

global.fetch = mockFetch as unknown as typeof fetch;

describe('PayPage settlement export flow', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('triggers the export API call when the export button is clicked', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ jobId: 'job-1', status: 'pending' }),
    });

    render(<PayPage />);

    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/export'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('shows progress while the export job is pending', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ jobId: 'job-1', status: 'pending' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ jobId: 'job-1', status: 'pending', progress: 40 }),
      });

    render(<PayPage />);

    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    await waitFor(() => {
      expect(screen.getByText(/exporting|progress|pending/i)).toBeInTheDocument();
    });
  });

  it('shows a download link when the export job is ready', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ jobId: 'job-1', status: 'pending' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          jobId: 'job-1',
          status: 'ready',
          downloadUrl: 'https://example.com/export.csv',
        }),
      });

    render(<PayPage />);

    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    const link = await screen.findByRole('link', { name: /download/i });
    expect(link).toHaveAttribute('href', 'https://example.com/export.csv');
  });

  it('shows an error state when the export job fails', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ jobId: 'job-1', status: 'pending' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ jobId: 'job-1', status: 'failed', error: 'Export failed' }),
      });

    render(<PayPage />);

    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    await waitFor(() => {
      expect(screen.getByText(/export failed|error/i)).toBeInTheDocument();
    });
  });
});

describe('PayPage loading and error states', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('shows a loading skeleton while payment data is being fetched', async () => {
    let resolveFetch: (value: unknown) => void = () => {};
    mockFetch.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFetch = resolve;
      })
    );

    render(<PayPage />);

    expect(screen.getByTestId('pay-page-skeleton')).toBeInTheDocument();

    resolveFetch({
      ok: true,
      json: async () => ({ id: 'pay-1', status: 'pending', amount: 100 }),
    });

    await waitFor(() => {
      expect(screen.queryByTestId('pay-page-skeleton')).not.toBeInTheDocument();
    });
  });

  it('shows an error state when the payments API returns 404', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ error: 'Payment not found' }),
    });

    render(<PayPage />);

    await waitFor(() => {
      expect(screen.getByText(/not found|error/i)).toBeInTheDocument();
    });
  });

  it('shows an error state when the payments API returns 500', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Internal server error' }),
    });

    render(<PayPage />);

    await waitFor(() => {
      expect(screen.getByText(/error|failed/i)).toBeInTheDocument();
    });
  });
});
