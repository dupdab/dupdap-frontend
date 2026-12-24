import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { QueryProvider } from './QueryProvider';

function PaymentsPage({ fetcher }: { fetcher: () => Promise<string> }) {
  const { data } = useQuery({
    queryKey: ['payments'],
    queryFn: fetcher,
  });

  return <div>{data ?? 'loading'}</div>;
}

function App({ fetcher }: { fetcher: () => Promise<string> }) {
  const [page, setPage] = useState<'payments' | 'other'>('payments');

  return (
    <QueryProvider>
      <button type="button" onClick={() => setPage('other')}>
        go-other
      </button>
      <button type="button" onClick={() => setPage('payments')}>
        go-payments
      </button>
      {page === 'payments' ? <PaymentsPage fetcher={fetcher} /> : <div>other</div>}
    </QueryProvider>
  );
}

describe('QueryProvider', () => {
  it('does not refetch when navigating back to a page within staleTime', async () => {
    const user = userEvent.setup();
    const fetcher = vi.fn().mockResolvedValue('payments-data');

    render(<App fetcher={fetcher} />);

    await waitFor(() => {
      expect(screen.getByText('payments-data')).toBeInTheDocument();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'go-other' }));
    expect(screen.getByText('other')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'go-payments' }));
    await waitFor(() => {
      expect(screen.getByText('payments-data')).toBeInTheDocument();
    });

    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
