import { render, screen } from '@testing-library/react';
import PaymentDetailPage from './page';

const mockPayment = {
  id: 'pay_123',
  status: 'confirmed',
  amount: '100.00',
  asset: 'USDC',
  transactionHash: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
  createdAt: '2024-01-01T00:00:00.000Z',
};

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'pay_123' }),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

jest.mock('@/lib/payments', () => ({
  getPayment: jest.fn(() => Promise.resolve(mockPayment)),
}));

describe('PaymentDetailPage', () => {
  it('renders the Stellar transaction hash with an explorer link for confirmed payments', async () => {
    render(<PaymentDetailPage />);

    const link = await screen.findByRole('link', {
      name: mockPayment.transactionHash,
    });

    expect(link).toHaveAttribute(
      'href',
      `https://stellar.expert/explorer/public/tx/${mockPayment.transactionHash}`
    );
  });
});
