import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PaymentsList } from './payments-list';

jest.mock('./use-payments', () => ({
  usePayments: jest.fn(),
}));

import { usePayments } from './use-payments';

const mockedUsePayments = usePayments as jest.Mock;

describe('PaymentsList search debounce', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockedUsePayments.mockReturnValue({
      payments: [],
      isLoading: false,
      error: null,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it('calls the API once after typing stops, not on every character', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    render(<PaymentsList />);

    const searchInput = screen.getByRole('searchbox', { name: /search payments/i });

    await user.type(searchInput, 'invoice');

    // No API call should have fired while typing.
    expect(mockedUsePayments).toHaveBeenCalledTimes(1);

    // Advance past the 300ms debounce window.
    jest.advanceTimersByTime(300);

    await waitFor(() => {
      expect(mockedUsePayments).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'invoice' }),
      );
    });

    // Only the initial render + one debounced search call.
    expect(mockedUsePayments).toHaveBeenCalledTimes(2);
  });

  it('shows a loading indicator after the debounce fires while the request is in flight', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    mockedUsePayments.mockReturnValue({
      payments: [],
      isLoading: true,
      error: null,
    });

    render(<PaymentsList />);

    const searchInput = screen.getByRole('searchbox', { name: /search payments/i });
    await user.type(searchInput, 'invoice');

    jest.advanceTimersByTime(300);

    await waitFor(() => {
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });
});
