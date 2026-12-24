import { render, screen } from '@testing-library/react';
import { format } from 'date-fns';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PaymentsPage from './page';

const mockFetch = vi.fn();
global.fetch = mockFetch as unknown as typeof fetch;

describe('PaymentsPage date/time rendering', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('shows formatted date and time with ISO tooltip for a payment row', async () => {
    const createdAt = '2026-03-10T14:32:00.000Z';
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        payments: [
          {
            id: 'p1',
            amount: 100,
            currency: 'USD',
            status: 'succeeded',
            origin: 'qr',
            createdAt,
            customerEmail: 'a@example.com',
          },
        ],
      }),
    });

    render(<PaymentsPage />);

    const expected = format(new Date(createdAt), 'dd MMM yyyy HH:mm');
    const dateCell = await screen.findByText(expected);
    expect(dateCell).toBeInTheDocument();
    expect(dateCell).toHaveAttribute('title', new Date(createdAt).toISOString());
  });
});
