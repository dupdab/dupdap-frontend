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
