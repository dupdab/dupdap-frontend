import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PayOfflineBanner } from './PayOfflineBanner';

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { value, configurable: true });
}

describe('PayOfflineBanner', () => {
  afterEach(() => setOnline(true));

  it('shows the paused message on the offline event and hides it on online', () => {
    const onReconnect = vi.fn();
    setOnline(true);
    render(<PayOfflineBanner onReconnect={onReconnect} />);
    expect(screen.queryByTestId('pay-offline-banner')).toBeNull();

    act(() => {
      setOnline(false);
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByTestId('pay-offline-banner')).toHaveTextContent(
      'No internet connection — payment status paused'
    );

    act(() => {
      setOnline(true);
      window.dispatchEvent(new Event('online'));
    });
    expect(onReconnect).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('pay-offline-banner')).toBeNull();
  });
});
