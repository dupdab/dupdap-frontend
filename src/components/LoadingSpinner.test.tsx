import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LoadingSpinner } from './LoadingSpinner';

describe('LoadingSpinner', () => {
  it('exposes a status role with the default label', () => {
    render(<LoadingSpinner />);
    const spinner = screen.getByRole('status');
    expect(spinner).toHaveTextContent('Loading…');
    expect(spinner).toHaveAttribute('aria-label', 'Loading…');
    expect(spinner).toHaveAttribute('aria-live', 'polite');
  });

  it('includes visually-hidden loading text for screen readers', () => {
    render(<LoadingSpinner />);
    const hidden = screen.getByText('Loading…');
    expect(hidden).toHaveClass('sr-only');
  });

  it('applies a custom className', () => {
    render(<LoadingSpinner className="custom" />);
    expect(screen.getByRole('status')).toHaveClass('custom');
  });
});
