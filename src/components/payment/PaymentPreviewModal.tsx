import React, { useEffect, useRef } from 'react';

export interface PaymentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  closeOnOutsideClick?: boolean;
  title?: string;
  children?: React.ReactNode;
}

export function PaymentPreviewModal({
  open,
  onClose,
  closeOnOutsideClick = true,
  title,
  children,
}: PaymentPreviewModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!closeOnOutsideClick) return;
    if (panelRef.current && panelRef.current.contains(event.target as Node)) {
      return;
    }
    onClose();
  };

  return (
    <div
      className="payment-preview-modal-overlay"
      data-testid="payment-preview-modal-overlay"
      role="presentation"
      onClick={handleOverlayClick}
    >
      <div
        ref={panelRef}
        className="payment-preview-modal-panel"
        data-testid="payment-preview-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {title ? <h2 className="payment-preview-modal-title">{title}</h2> : null}
        {children}
      </div>
    </div>
  );
}

export default PaymentPreviewModal;
