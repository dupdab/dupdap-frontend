import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import DisputeDetailPage from './page';

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'dp_123' }),
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));

const mockFetch = jest.fn();
global.fetch = mockFetch as unknown as typeof fetch;

describe('DisputeDetailPage evidence upload', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 'dp_123',
        status: 'needs_response',
        amount: 5000,
        currency: 'usd',
        reason: 'fraudulent',
        evidence: [],
      }),
    });
  });

  it('uploads a valid evidence file and triggers the evidence API call', async () => {
    render(<DisputeDetailPage />);

    const input = await screen.findByLabelText(/upload evidence/i);
    const file = new File(['proof'], 'receipt.pdf', { type: 'application/pdf' });

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/disputes/dp_123/evidence'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('rejects files larger than 10 MB', async () => {
    render(<DisputeDetailPage />);

    const input = await screen.findByLabelText(/upload evidence/i);
    const bigFile = new File([new Uint8Array(11 * 1024 * 1024)], 'big.pdf', {
      type: 'application/pdf',
    });

    fireEvent.change(input, { target: { files: [bigFile] } });

    expect(await screen.findByText(/10 MB/i)).toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalledWith(
      expect.stringContaining('/evidence'),
      expect.objectContaining({ method: 'POST' })
    );
  });
});
