function isPrivateIpv4(hostname: string): boolean {
  const m = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const parts = m.slice(1).map(Number);
  if (parts.some((n) => n > 255)) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true; // 127.x.x.x
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

function isPrivateHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h === '[::1]' || h.endsWith('.localhost')) return true;
  if (isPrivateIpv4(h)) return true;
  // IPv6 unique local (fc00::/7) and link-local (fe80::/10)
  if (h.includes(':') && (h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe8') || h.startsWith('fe9') || h.startsWith('fea') || h.startsWith('feb'))) {
    return true;
  }
  return false;
}

export function validateWebhookUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Endpoint URL is required';
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return 'Enter a valid URL';
  }
  if (url.protocol !== 'https:') {
    return 'Webhook URL must use https://';
  }
  if (isPrivateHostname(url.hostname)) {
    return 'Webhook URL must not point to a local or private address';
  }
  return null;
}
