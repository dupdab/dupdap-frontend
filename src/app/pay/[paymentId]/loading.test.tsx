import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PayLoading from './loading';

describe('pay page loading skeleton', () => {
  it('renders a skeleton immediately', () => {
    render(<PayLoading />);
    expect(screen.getByTestId('pay-loading-skeleton')).toBeInTheDocument();
  });
});
