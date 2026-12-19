import { useQuery } from '@tanstack/react-query';

import { api } from '../lib/api';
import type {
  AnalyticsSummary,
  PaymentsSummary,
  SettlementsSummary,
} from '../types/dashboard';

export function useDashboardOverview() {
  return useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: async () => {
      const [analytics, payments, settlements] = await Promise.all([
        api.get<AnalyticsSummary>('/analytics/summary'),
        api.get<PaymentsSummary>('/payments/summary'),
        api.get<SettlementsSummary>('/settlements/summary'),
      ]);

      return { analytics, payments, settlements };
    },
  });
}
