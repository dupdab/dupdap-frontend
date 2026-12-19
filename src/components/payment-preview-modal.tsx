import Image from "next/image";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

interface PaymentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  merchantName: string;
  merchantLogo?: string | null;
  amount: string;
  currency: string;
  description?: string;
}

export function PaymentPreviewModal({
  isOpen,
  onClose,
  merchantName,
  merchantLogo,
  amount,
  currency,
  description,
}: PaymentPreviewModalProps) {
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setLogoError(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const showLogo = Boolean(merchantLogo) && !logoError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Payment preview"
    >
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          aria-label="Close payment preview"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gray-100">
            {showLogo ? (
              <Image
                src={merchantLogo as string}
                alt={`${merchantName} logo`}
                width={64}
                height={64}
                sizes="64px"
                className="h-16 w-16 object-cover"
                onError={() => setLogoError(true)}
              />
            ) : (
              <span className="text-xl font-semibold text-gray-500">
                {merchantName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div>
            <p className="text-sm text-gray-500">Pay to</p>
            <h2 className="text-lg font-semibold text-gray-900">
              {merchantName}
            </h2>
          </div>

          <div className="w-full rounded-lg bg-gray-50 p-4">
            <p className="text-sm text-gray-500">Amount</p>
            <p className="text-2xl font-bold text-gray-900">
              {amount} {currency}
            </p>
          </div>

          {description ? (
            <p className="text-sm text-gray-600">{description}</p>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
