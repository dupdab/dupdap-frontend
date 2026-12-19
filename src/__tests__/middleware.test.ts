import { NextRequest } from 'next/server';
import { middleware } from '../middleware';

jest.mock('next/server', () => {
  const actual = jest.requireActual('next/server');
  return {
    ...actual,
    NextResponse: {
      ...actual.NextResponse,
      redirect: jest.fn((url: URL | string) => ({
        status: 307,
        headers: new Map([['location', url.toString()]]),
      })),
      next: jest.fn(() => ({ status: 200, headers: new Map() })),
    },
  };
});

describe('middleware route protection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('redirects unauthenticated users from /dashboard to /auth/login', () => {
    const request = new NextRequest('http://localhost:3000/dashboard');

    const response = middleware(request);

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toContain('/auth/login');
  });

  it('allows unauthenticated users to access public /pay/:id routes', () => {
    const request = new NextRequest('http://localhost:3000/pay/123');

    const response = middleware(request);

    expect(response.status).toBe(200);
  });
});
