import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CustomerEmailCell, truncateEmail } from './CustomerEmailCell';

describe('CustomerEmailCell', () => {
  it('renders the customer email in the row', () => {
    render(<CustomerEmailCell email="jane@example.com" />);
    expect(screen.getByTestId('customer-email')).toHaveTextContent('jane@example.com');
  });

  it('truncates long emails to 30 chars and keeps the full value as tooltip', () => {
    const email = 'a-very-long-customer-name-here@example.com';
    render(<CustomerEmailCell email={email} />);
    const el = screen.getByTestId('customer-email');
    expect(el).toHaveAttribute('title', email);
    expect(el.textContent).toBe(`${email.slice(0, 30)}…`);
    expect(truncateEmail('short@x.io')).toBe('short@x.io');
  });

  it('renders a dash when no email is present', () => {
    render(<CustomerEmailCell />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
