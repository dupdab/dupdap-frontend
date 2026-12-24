import { describe, expect, it } from 'vitest';

import { validateWebhookUrl } from '@/lib/validateWebhookUrl';

describe('validateWebhookUrl', () => {
  it('accepts a valid https URL', () => {
    expect(validateWebhookUrl('https://example.com/webhooks')).toBeNull();
  });

  it('rejects non-https URLs', () => {
    expect(validateWebhookUrl('http://example.com/webhooks')).toBe(
      'Webhook URL must use https://'
    );
  });

  it('rejects localhost and loopback addresses', () => {
    expect(validateWebhookUrl('https://localhost/hook')).toContain('local or private');
    expect(validateWebhookUrl('https://127.0.0.1/hook')).toContain('local or private');
    expect(validateWebhookUrl('https://127.0.0.2/hook')).toContain('local or private');
  });

  it('rejects private IP ranges', () => {
    expect(validateWebhookUrl('https://10.0.0.1/hook')).toContain('local or private');
    expect(validateWebhookUrl('https://172.16.0.1/hook')).toContain('local or private');
    expect(validateWebhookUrl('https://192.168.1.10/hook')).toContain('local or private');
    expect(validateWebhookUrl('https://169.254.169.254/hook')).toContain('local or private');
  });

  it('rejects invalid URLs', () => {
    expect(validateWebhookUrl('not-a-url')).toBe('Enter a valid URL');
  });
});
