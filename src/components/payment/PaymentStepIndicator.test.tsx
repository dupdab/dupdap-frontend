import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  PaymentStepIndicator,
  getPaymentStep,
} from './PaymentStepIndicator';

describe('PaymentStepIndicator', () => {
  it('announces step 1 for pending payments via a polite live region', () => {
    render(<PaymentStepIndicator status="pending" />);
    const el = screen.getByRole('status');
    expect(el).toHaveTextContent('Step 1 of 3: Approve');
    expect(el).toHaveAttribute('aria-live', 'polite');
  });

  it('shows step 2 when explicitly provided', () => {
    render(<PaymentStepIndicator status="pending" step={2} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Step 2 of 3: Deposit',
    );
  });

  it('shows step 3 while confirming', () => {
    render(<PaymentStepIndicator status="settling" />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Step 3 of 3: Confirming',
    );
  });

  it('renders nothing for terminal statuses', () => {
    const { container } = render(<PaymentStepIndicator status="expired" />);
    expect(container).toBeEmptyDOMElement();
    expect(getPaymentStep('settled')).toBeNull();
  });
});
