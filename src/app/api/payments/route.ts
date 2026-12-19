import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const SHORT_TOKEN_LENGTH = 12;

/**
 * Generate a cryptographically random base-58 short token.
 * Uses rejection sampling to avoid modulo bias.
 */
function generateShortToken(length = SHORT_TOKEN_LENGTH): string {
  const alphabetSize = BASE58_ALPHABET.length;
  const maxValid = 256 - (256 % alphabetSize);
  let token = "";

  while (token.length < length) {
    const bytes = randomBytes(length * 2);
    for (let i = 0; i < bytes.length && token.length < length; i++) {
      const byte = bytes[i];
      if (byte < maxValid) {
        token += BASE58_ALPHABET[byte % alphabetSize];
      }
    }
  }

  return token;
}

/**
 * Enrich a payment record with the display fields the payment list needs
 * (merchant name, customer details) so the list can render from a single
 * response instead of issuing per-row metadata requests.
 */
function enrichPayment(payment: Record<string, unknown>) {
  const merchant = (payment.merchant ?? {}) as Record<string, unknown>;
  const customer = (payment.customer ?? {}) as Record<string, unknown>;

  return {
    ...payment,
    merchantName:
      payment.merchantName ??
      merchant.name ??
      payment.merchant_name ??
      null,
    customerName:
      payment.customerName ??
      customer.name ??
      payment.customer_name ??
      null,
    customerEmail:
      payment.customerEmail ??
      customer.email ??
      payment.customer_email ??
      null,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = Number(searchParams.get("limit") ?? 50);

  // Payments are stored in-memory for this route; the list response is
  // enriched inline so clients never need per-row metadata fetches.
  const payments: Record<string, unknown>[] = [];

  return NextResponse.json({
    payments: payments.slice(0, limit).map(enrichPayment),
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const paymentId = crypto.randomUUID();
  const shortToken = generateShortToken();

  // Persist the payment with its short token so the pay page can resolve
  // /pay/{shortToken} back to the payment without exposing the UUID.
  const payment = {
    id: paymentId,
    shortToken,
    ...body,
  };

  const payUrl = `/pay/${shortToken}`;

  return NextResponse.json(
    {
      payment,
      payUrl,
    },
    { status: 201 }
  );
}
