import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ExpiredPaymentExplanation } from './ExpiredPaymentExplanation';

describe('ExpiredPaymentExplanation', () => {
  it('names the merchant and shows email and website links', () => {
    render(
      <ExpiredPaymentExplanation
        payment={{
          merchantName: 'Acme',
          merchantEmail: 'hi@acme.test',
          merchantWebsite: 'https://acme.test',
        }}
      />,
    );
    expect(
      screen.getByText(
        'This payment link has expired. Please contact Acme to generate a new one.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('hi@acme.test')).toHaveAttribute(
      'href',
      'mailto:hi@acme.test',
    );
    expect(screen.getByText('Visit merchant website')).toHaveAttribute(
      'href',
      'https://acme.test/',
    );
  });

  it('falls back gracefully and ignores unsafe website URLs', () => {
    render(
      <ExpiredPaymentExplanation
        payment={{ merchantWebsite: 'javascript:alert(1)' }}
      />,
    );
    expect(screen.getByText(/contact the merchant/)).toBeInTheDocument();
    expect(screen.queryByText('Visit merchant website')).toBeNull();
  });
});
