import crypto from "crypto";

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

const SIG_LENGTH = 8;

function getWebhookSecret(): string {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("WEBHOOK_SECRET is not configured");
  }
  return secret;
}

/**
 * Generate a short HMAC signature for a payment id.
 * Token = HMAC(WEBHOOK_SECRET, paymentId) truncated to 8 chars.
 */
export function generatePaymentSignature(paymentId: string): string {
  return crypto
    .createHmac("sha256", getWebhookSecret())
    .update(paymentId)
    .digest("hex")
    .slice(0, SIG_LENGTH);
}

/**
 * Validate a provided signature against the expected HMAC for a payment id.
 * Uses a constant-time comparison to avoid timing leaks.
 */
export function validatePaymentSignature(
  paymentId: string,
  sig: string | null | undefined
): boolean {
  if (!sig || typeof sig !== "string") {
    return false;
  }
  const expected = generatePaymentSignature(paymentId);
  if (sig.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

/**
 * Build a signed payment link URL: /pay/{uuid}?sig={token}
 */
export function buildPaymentLink(paymentId: string): string {
  const sig = generatePaymentSignature(paymentId);
  return `/pay/${paymentId}?sig=${sig}`;
}
}
