import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  PaymentTerminalState,
  TERMINAL_STATUSES,
  isTerminalStatus,
} from './PaymentTerminalState';

describe('PaymentTerminalState', () => {
  it.each([
    ['cancelled', 'This payment was cancelled'],
    ['expired', 'This payment link has expired'],
    ['refunded', 'This payment was refunded'],
    ['settled', 'This payment has been settled'],
  ] as const)('renders a message for %s without a spinner', (status, text) => {
    render(<PaymentTerminalState payment={{ status }} />);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByTestId(`payment-${status}`)).toBeInTheDocument();
  });

  it('recognises every terminal status and rejects others', () => {
    TERMINAL_STATUSES.forEach((s) => expect(isTerminalStatus(s)).toBe(true));
    expect(isTerminalStatus('pending')).toBe(false);
  });

  it('renders nothing for non-terminal statuses', () => {
    const { container } = render(
      <PaymentTerminalState payment={{ status: 'pending' }} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
