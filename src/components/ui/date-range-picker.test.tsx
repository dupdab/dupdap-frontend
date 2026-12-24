import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Calendar } from './calendar';

describe('Date range picker week start', () => {
  it('forces Monday as the first day of the week (ISO 8601)', () => {
    render(<Calendar mode="range" month={new Date(2026, 0, 1)} />);

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(7);
    expect(headers[0].textContent?.toLowerCase()).toMatch(/^mo/);
    expect(headers[6].textContent?.toLowerCase()).toMatch(/^su/);
  });
});
