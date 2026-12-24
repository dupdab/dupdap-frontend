import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePaymentEvents } from './usePaymentEvents';

vi.mock('./env', () => ({
  getWsUrl: () => 'ws://localhost/ws',
}));

vi.mock('./toast', () => ({
  default: { success: vi.fn() },
}));

class MockWebSocket {
  static instances: MockWebSocket[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  url: string;
  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }
  close() {}
}

function Harness() {
  usePaymentEvents();
  return null;
}

describe('usePaymentEvents', () => {
  const originalWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    MockWebSocket.instances = [];
    // @ts-expect-error - test stub
    globalThis.WebSocket = MockWebSocket;
  });

  afterEach(() => {
    globalThis.WebSocket = originalWebSocket;
    vi.restoreAllMocks();
  });

  it('invalidates analytics cache when a payment.confirmed event arrives', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    render(
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>
    );

    expect(MockWebSocket.instances).toHaveLength(1);
    const socket = MockWebSocket.instances[0];

    socket.onmessage?.({
      data: JSON.stringify({
        type: 'payment.confirmed',
        payment: { id: 'pay_1', reference: 'REF-1', status: 'confirmed' },
      }),
    });

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['payments', 'stats'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['analytics'] });
  });
});
