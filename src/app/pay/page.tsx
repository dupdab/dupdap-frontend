"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

interface PayPageProps {
  searchParams?: {
    amount?: string;
    memo?: string;
    destination?: string;
  };
}

const DEFAULT_DESTINATION = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

function buildStellarUri({
  destination,
  amount,
  memo,
}: {
  destination: string;
  amount?: string;
  memo?: string;
}): string {
  const params = new URLSearchParams();
  if (amount) params.set("amount", amount);
  if (memo) params.set("memo", memo);
  const query = params.toString();
  return `web+stellar:pay?destination=${encodeURIComponent(destination)}${
    query ? `&${query}` : ""
  }`;
}

export default function PayPage({ searchParams }: PayPageProps) {
  const destination = searchParams?.destination || DEFAULT_DESTINATION;
  const amount = searchParams?.amount;
  const memo = searchParams?.memo;

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [uriError, setUriError] = useState<string | null>(null);

  const stellarUri = useMemo(() => {
    try {
      if (!destination) {
        throw new Error("Missing destination address");
      }
      return buildStellarUri({ destination, amount, memo });
    } catch (error) {
      setUriError(
        error instanceof Error ? error.message : "Unable to generate payment URI"
      );
      return null;
    }
  }, [destination, amount, memo]);

  useEffect(() => {
    let cancelled = false;

    if (!stellarUri) {
      setQrDataUrl(null);
      return;
    }

    QRCode.toDataURL(stellarUri, { width: 256, margin: 1 })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setUriError(null);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setQrDataUrl(null);
          setUriError(
            error instanceof Error ? error.message : "Unable to render QR code"
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [stellarUri]);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Pay with Stellar</h1>

      <div
        data-testid="qr-code-container"
        className="flex h-64 w-64 items-center justify-center rounded-lg border border-gray-200 bg-white p-4"
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="Stellar payment QR code"
            width={256}
            height={256}
            data-testid="qr-code-image"
          />
        ) : uriError ? (
          <p data-testid="qr-code-fallback" className="text-center text-sm text-red-600">
            Unable to generate QR code: {uriError}
          </p>
        ) : (
          <p data-testid="qr-code-loading" className="text-center text-sm text-gray-500">
            Generating QR code…
          </p>
        )}
      </div>

      {stellarUri && (
        <p
          data-testid="stellar-uri"
          className="break-all text-center text-xs text-gray-500"
        >
          {stellarUri}
        </p>
      )}
    </main>
  );
}
