import { api } from '../api';

/** Re-sends a single webhook delivery (#948): POST /webhooks/replay. */
export function replayWebhookDelivery(deliveryId: string) {
  return api.post('/webhooks/replay', { deliveryId });
}

/** A delivery failed when no response arrived or it was not 2xx. */
export function isFailedDelivery(statusCode: number | null | undefined) {
  return statusCode == null || statusCode < 200 || statusCode >= 300;
}
