import { beforeEach, describe, expect, it, vi } from 'vitest';

const get = vi.fn().mockResolvedValue({ data: { payments: [], total: 0 } });
const post = vi.fn();
const interceptors = {
  request: { use: vi.fn() },
  response: { use: vi.fn() },
};

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({ get, post, interceptors })),
  },
}));

describe('paymentsApi.list', () => {
  beforeEach(() => {
    get.mockClear();
    vi.resetModules();
  });

  it('passes filter params to GET /payments', async () => {
    const { paymentsApi } = await import('./api');

    await paymentsApi.list(2, 10, undefined, {
      status: 'settled',
      search: 'alice@example.com',
      dateFrom: '2026-01-01',
      dateTo: '2026-01-31',
    });

    expect(get).toHaveBeenCalledTimes(1);
    const [url] = get.mock.calls[0];
    expect(url).toContain('/payments?');
    expect(url).toContain('page=2');
    expect(url).toContain('limit=10');
    expect(url).toContain('status=settled');
    expect(url).toContain('search=alice%40example.com');
    expect(url).toContain('dateFrom=2026-01-01');
    expect(url).toContain('dateTo=2026-01-31');
  });
});
