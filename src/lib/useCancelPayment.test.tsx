import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { paymentsApi } from '@/lib/api';
import toast from '@/lib/toast';
import { useCancelPayment } from './useCancelPayment';

vi.mock('@/lib/api', () => ({
  paymentsApi: {
    cancel: vi.fn(),
  },
}));

vi.mock('@/lib/toast', () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { wrapper, queryClient };
}

describe('useCancelPayment', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('optimistically updates the payment status to cancelled in cache', async () => {
    let resolveCancel!: (value: unknown) => void;
    (paymentsApi.cancel as ReturnType<typeof vi.fn>).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCancel = resolve;
        })
    );

    const { wrapper, queryClient } = createWrapper();
    queryClient.setQueryData(['payments', 'list'], {
      payments: [
        { id: 'pay_1', status: 'pending' },
        { id: 'pay_2', status: 'pending' },
      ],
    });

    const { result } = renderHook(() => useCancelPayment(), { wrapper });

    act(() => {
      result.current.mutate('pay_1');
    });

    await waitFor(() => {
      const cached = queryClient.getQueryData<{ payments: Array<{ id: string; status: string }> }>([
        'payments',
        'list',
      ]);
      expect(cached?.payments.find((p) => p.id === 'pay_1')?.status).toBe('cancelled');
    });

    // The other payment is untouched.
    const cached = queryClient.getQueryData<{ payments: Array<{ id: string; status: string }> }>([
      'payments',
      'list',
    ]);
    expect(cached?.payments.find((p) => p.id === 'pay_2')?.status).toBe('pending');

    resolveCancel({ data: { id: 'pay_1', status: 'cancelled' } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('rolls back on API error and shows error toast', async () => {
    (paymentsApi.cancel as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('Cancel failed')
    );

    const { wrapper, queryClient } = createWrapper();
    const original = {
      payments: [{ id: 'pay_1', status: 'pending' }],
    };
    queryClient.setQueryData(['payments', 'list'], original);

    const { result } = renderHook(() => useCancelPayment(), { wrapper });

    act(() => {
      result.current.mutate('pay_1');
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    const cached = queryClient.getQueryData<{ payments: Array<{ id: string; status: string }> }>([
      'payments',
      'list',
    ]);
    expect(cached?.payments[0].status).toBe('pending');
    expect(toast.error).toHaveBeenCalledWith('Cancel failed');
  });
});
