'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { paymentsApi } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import toast from '@/lib/toast';
import type { Payment } from '@/lib/types';

type PaymentsListCache =
  | { payments: Payment[]; [key: string]: unknown }
  | Payment[]
  | undefined;

function patchPaymentStatus(
  payment: Payment,
  id: string,
  status: Payment['status']
): Payment {
  return payment.id === id ? { ...payment, status } : payment;
}

function patchListCache(cache: PaymentsListCache, id: string): PaymentsListCache {
  if (!cache) return cache;
  if (Array.isArray(cache)) {
    return cache.map((p) => patchPaymentStatus(p, id, 'cancelled'));
  }
  if (Array.isArray(cache.payments)) {
    return {
      ...cache,
      payments: cache.payments.map((p) => patchPaymentStatus(p, id, 'cancelled')),
    };
  }
  return cache;
}

/**
 * Cancels a payment with an optimistic UI update (#960).
 * Updates any cached payments list/detail to CANCELLED immediately, then
 * rolls back and shows an error toast if the API call fails.
 */
export function useCancelPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => paymentsApi.cancel(id).then((res) => res.data),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ['payments'] });

      const previousPayments = queryClient.getQueriesData<PaymentsListCache>({
        queryKey: ['payments'],
      });

      queryClient.setQueriesData<PaymentsListCache>({ queryKey: ['payments'] }, (old) =>
        patchListCache(old, id)
      );

      return { previousPayments };
    },
    onError: (err, _id, context) => {
      for (const [queryKey, data] of context?.previousPayments ?? []) {
        queryClient.setQueryData(queryKey, data);
      }
      toast.error(getErrorMessage(err) ?? 'Failed to cancel payment');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
}
