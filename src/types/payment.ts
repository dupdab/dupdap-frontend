export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'expired';

export interface Payment {
  id: string;
  /** Short, cryptographically random base-58 token used in the public pay URL (/pay/{shortToken}). */
  shortToken: string;
  amount: string;
  asset: string;
  status: PaymentStatus;
  createdAt: string;
  updatedAt?: string;
  memo?: string;
  expiresAt?: string;
  /** Stellar transaction hash for the on-chain deposit, present once confirmed/settled. */
  transactionHash?: string;
}

export interface CreatePaymentInput {
  amount: string;
  asset: string;
  memo?: string;
  expiresAt?: string;
}

export interface PaymentLookupResult {
  payment: Payment;
}
