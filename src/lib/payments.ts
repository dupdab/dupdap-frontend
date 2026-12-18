const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export const SHORT_TOKEN_LENGTH = 12;

/**
 * Generate a short, cryptographically random base-58 token used to obfuscate
 * payment UUIDs in shared pay-page URLs.
 */
export function generateShortToken(length: number = SHORT_TOKEN_LENGTH): string {
  const bytes = new Uint8Array(length);
  const cryptoObj = globalThis.crypto;

  if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
    cryptoObj.getRandomValues(bytes);
  } else {
    // Fallback for environments without Web Crypto (should not happen in
    // supported runtimes, but avoids a hard crash).
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let token = "";
  for (let i = 0; i < length; i++) {
    token += BASE58_ALPHABET[bytes[i] % BASE58_ALPHABET.length];
  }
  return token;
}

export interface PaymentRecord {
  id: string;
  shortToken?: string;
  [key: string]: unknown;
}

/**
 * Ensure a payment has a short token, generating one if missing.
 */
export function ensureShortToken<T extends PaymentRecord>(payment: T): T & { shortToken: string } {
  if (payment.shortToken && payment.shortToken.length > 0) {
    return payment as T & { shortToken: string };
  }
  return { ...payment, shortToken: generateShortToken() };
}

/**
 * Build the public pay-page URL using the short token instead of the UUID.
 */
export function buildPayUrl(shortToken: string, baseUrl: string = ""): string {
  const trimmedBase = baseUrl.replace(/\/+$/, "");
  return `${trimmedBase}/pay/${shortToken}`;
}

/**
 * Resolve a payment by its short token. Returns undefined if not found.
 */
export function findPaymentByShortToken<T extends PaymentRecord>(
  payments: T[],
  shortToken: string
): T | undefined {
  return payments.find((p) => p.shortToken === shortToken);
}
