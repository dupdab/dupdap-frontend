/**
 * Tests for /pay/[paymentId] page UI states
 * Issue: loading spinner, "Payment not found", and success QR/status UI
 * Issue #310: countdown timer must not re-render the whole page every tick
 * Issue #499: Freighter wallet integration (detect, pay, tx hash, QR fallback)
 * Issue #545: Download QR button (SVG + optional PNG 512x512)
 * Issue #579: copy buttons for Stellar memo and deposit address
 * Issue #575: settled status shows a one-shot, reduced-motion-aware success animation
 * Issue #558: expired payment links render a dedicated expired state
 * Issue #817: axe-core accessibility checks (no violations above minor severity)
 * Issue #819: interactive elements expose a visible :focus-visible ring (Safari)
 * Issue #990: loading skeleton and API error states (404/500) are covered
 * Issue #1033: visual/snapshot coverage for the pay page QR code container
 * Issue #1044: progress steps expose aria-current='step' and descriptive aria-labels
 * Issue #1053: settlement dates render with a UTC suffix and a local-time tooltip
 * Issue #1037: deep link to wallet apps on mobile devices
 */
import {
  render,
  screen,
  waitFor,
  act,
  fireEvent,
} from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import * as matchers from 'vitest-axe/matchers';

expect.extend(matchers);

import PayPage from '@/app/pay/[paymentId]/page';
import { paymentsApi } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  paymentsApi: {
    getByReference: vi.fn(),
  },
}));

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <div data-testid="qr-code" data-value={value} />
  ),
}));

const mockedGetByReference = vi.mocked(paymentsApi.getByReference);

const basePayment = {
  id: 'pay_1',
  reference: 'ref_1',
  status: 'pending' as const,
  amountUsd: 25,
  amountXlm: 100,
  description: 'Test payment',
  stellarDepositAddress: 'GDESTINATIONADDRESS123',
  stellarMemo: 'memo-123',
  createdAt: new Date().toISOString(),
  expiryMinutes: 30,
};

const expectedStellarUri =
  'web+stellar:pay?destination=GDESTINATIONADDRESS123&amount=100&memo=memo-123&memo_type=text';

/**
 * Stub `window.matchMedia` so the page's mobile detection resolves to the
 * requested viewport. Returns a restore function.
 */
function mockViewport(isMobile: boolean): () => void {
  const original = window.matchMedia;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: isMobile,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

describe('PayPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: no Freighter extension present.
    delete (window as unknown as { freighter?: unknown }).freighter;
  });

  afterEach(() => {
    delete (window as unknown as { freighter?: unknown }).freighter;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows a loading skeleton while the payment is being fetched (#990)', async () => {
    let resolveFetch: (value: unknown) => void = () => {};
    mockedGetByReference.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }) as never
    );

    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    // While the request is pending, the loading skeleton is rendered and the
    // payment details are not yet shown.
    expect(screen.getByTestId('pay-page-skeleton')).toBeInTheDocument();
    expect(screen.queryByText('$25.00')).not.toBeInTheDocument();

    await act(async () => {
      resolveFetch({ data: basePayment });
    });

    await waitFor(() => expect(screen.getByText('$25.00')).toBeInTheDocument());
    expect(screen.queryByTestId('pay-page-skeleton')).not.toBeInTheDocument();
  });

  it('shows the error state when the payments API returns 404 (#990)', async () => {
    mockedGetByReference.mockRejectedValue({
      response: { status: 404 },
      message: 'Not Found',
    });

    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await waitFor(() =>
      expect(screen.getByText(/payment not found/i)).toBeInTheDocument()
    );
    expect(screen.queryByTestId('qr-code')).not.toBeInTheDocument();
  });

  it('shows the error state when the payments API returns 500 (#990)', async () => {
    mockedGetByReference.mockRejectedValue({
      response: { status: 500 },
      message: 'Internal Server Error',
    });

    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await waitFor(() =>
      expect(screen.getByText(/payment not found/i)).toBeInTheDocument()
    );
    expect(screen.queryByTestId('qr-code')).not.toBeInTheDocument();
  });

  it('renders the payment amount', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);
    await waitFor(() => expect(screen.getByText('$25.00')).toBeInTheDocument());
  });

  it('marks the active progress step with aria-current="step" and labels each step (#1044)', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await waitFor(() => expect(screen.getByText('$25.00')).toBeInTheDocument());

    const steps = screen.getAllByRole('listitem');
    expect(steps.length).toBeGreaterThan(0);

    // Every step exposes a descriptive aria-label.
    for (const step of steps) {
      expect(step).toHaveAttribute('aria-label');
      expect(step.getAttribute('aria-label')?.trim().length).toBeGreaterThan(0);
    }

    // Exactly one step is the current step.
    const currentSteps = steps.filter(
      (step) => step.getAttribute('aria-current') === 'step'
    );
    expect(currentSteps).toHaveLength(1);
  });

  it('builds the expected web+stellar URI for the QR code', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    const qr = await screen.findByTestId('qr-code');
    expect(qr).toHaveAttribute('data-value', expectedStellarUri);
  });

  it('encodeURIComponent-escapes special characters in the memo', async () => {
    mockedGetByReference.mockResolvedValue({
      data: { ...basePayment, stellarMemo: 'memo with spaces & symbols/+=?' },
    } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    const qr = await screen.findByTestId('qr-code');
    expect(qr).toHaveAttribute(
      'data-value',
      'web+stellar:pay?destination=GDESTINATIONADDRESS123&amount=100&memo=memo%20with%20spaces%20%26%20symbols%2F%2B%3D%3F&memo_type=text'
    );
  });

  it('does not render the QR code or deep link when amountXlm is missing', async () => {
    mockedGetByReference.mockResolvedValue({
      data: { ...basePayment, amountXlm: undefined },
    } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await waitFor(() => expect(screen.getByText('$25.00')).toBeInTheDocument());
    expect(screen.queryByTestId('qr-code')).not.toBeInTheDocument();
  });

  it('renders a deep link anchor to wallet apps on a mobile viewport (#1037)', async () => {
    const restore = mockViewport(true);
    try {
      mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
      render(<PayPage params={{ paymentId: 'ref_1' }} />);

      const link = await screen.findByRole('link', {
        name: /open in wallet|pay with wallet|deep link/i,
      });
      expect(link).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it('points the mobile deep link href at the payment stellarUri (#1037)', async () => {
    const restore = mockViewport(true);
    try {
      mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
      render(<PayPage params={{ paymentId: 'ref_1' }} />);

      const link = await screen.findByRole('link', {
        name: /open in wallet|pay with wallet|deep link/i,
      });
      expect(link).toHaveAttribute('href', expectedStellarUri);
    } finally {
      restore();
    }
  });

  it('does not render the deep link anchor on a desktop viewport (#1037)', async () => {
    const restore = mockViewport(false);
    try {
      mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
      render(<PayPage params={{ paymentId: 'ref_1' }} />);

      await screen.findByTestId('qr-code');
      expect(
        screen.queryByRole('link', {
          name: /open in wallet|pay with wallet|deep link/i,
        })
      ).not.toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it('renders a Download QR button below the QR code (#545)', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await screen.findByTestId('qr-code');
    expect(
      screen.getByRole('button', { name: /download qr/i })
    ).toBeInTheDocument();
  });

  it('downloads the QR code as payment-[reference].svg (#545)', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);

    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
    });

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')


/* … truncated 5915 chars — edit only what you need near the top … */
