'use client';

import { useEffect } from 'react';

import { useOnlineStatus } from '@/lib/useOnlineStatus';

/**
 * Pay-page offline notice (#944). Shown while `navigator.onLine` is false.
 * `onReconnect` fires when the browser emits `online` so polling can resume.
 */
export function PayOfflineBanner({ onReconnect }: { onReconnect?: () => void }) {
  const isOnline = useOnlineStatus();

  useEffect(() => {
    if (!onReconnect) return;
    window.addEventListener('online', onReconnect);
    return () => window.removeEventListener('online', onReconnect);
  }, [onReconnect]);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pay-offline-banner"
      className="fixed inset-x-0 top-0 z-50 bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-sm text-amber-900"
    >
      No internet connection — payment status paused
    </div>
  );
}

export default PayOfflineBanner;
