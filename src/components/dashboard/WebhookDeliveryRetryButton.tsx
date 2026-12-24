'use client';

import { useState } from 'react';

import { getErrorMessage } from '@/lib/errors';
import { replayWebhookDelivery } from '@/lib/api/webhook-replay';
import toast from '@/lib/toast';

/** Retry button for a failed webhook delivery row (#948). */
export default function WebhookDeliveryRetryButton({
  deliveryId,
  onRetried,
}: {
  deliveryId: string;
  onRetried: () => void;
}) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await replayWebhookDelivery(deliveryId);
      toast.success('Delivery retried');
      onRetried();
    } catch (err) {
      toast.error(getErrorMessage(err) ?? 'Failed to retry delivery');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      data-testid={`retry-delivery-${deliveryId}`}
      onClick={handleClick}
      disabled={loading}
      aria-busy={loading}
      className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:bg-gray-50 disabled:opacity-50"
    >
      {loading ? 'Retrying…' : 'Retry'}
    </button>
  );
}
