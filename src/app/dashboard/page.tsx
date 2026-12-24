'use client';

import { useQueries } from '@tanstack/react-query';
import { TrendingUp, CreditCard, Percent, Clock, Plus, Info } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

import { MerchantOnboardingChecklist } from '@/components/MerchantOnboardingChecklist';
import { Skeleton, SkeletonList } from '@/components/Skeleton';
import { amlApi, paymentsApi } from '@/lib/api';
import { aggregatePaymentStats } from '@/lib/dashboard-stats';
import { useLocale } from '@/lib/locale';
import { useAuthStore } from '@/lib/store';
import { usePaymentEvents } from '@/lib/usePaymentEvents';
import type { Payment, PaymentStats } from '@/lib/types';
import {
  formatUsd,
  formatDate,
  formatDateForLocale,
  PAYMENT_STATUS_COLORS,
  STATUS_ICONS,
  DEFAULT_STATUS_COLOR,
} from '@/lib/utils';

const CHART_DAYS = 30;

interface VolumePoint {
  date: string;
  label: string;
  volume: number;
  count: number;
  prevVolume: number;
  prevCount: number;
}

function buildVolumeSeries(payments: Payment[]): VolumePoint[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const buckets = new Map<string, { volume: number; count: number }>();
  for (const p of payments) {
    const d = new Date(p.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    d.setHours(0, 0, 0, 0);
    const key = d.toISOString().slice(0, 10);
    const bucket = buckets.get(key) ?? { volume: 0, count: 0 };
    bucket.volume += p.amountUsd;
    bucket.count += 1;
    buckets.set(key, bucket);
  }

  const series: VolumePoint[] = [];
  for (let i = CHART_DAYS - 1; i >= 0; i -= 1) {
    const current = new Date(today);
    current.setDate(today.getDate() - i);
    const previous = new Date(current);
    previous.setDate(current.getDate() - CHART_DAYS);

    const currentKey = current.toISOString().slice(0, 10);
    const previousKey = previous.toISOString().slice(0, 10);
    const cur = buckets.get(currentKey) ?? { volume: 0, count: 0 };
    const prev = buckets.get(previousKey) ?? { volume: 0, count: 0 };

    series.push({
      date: currentKey,
      label: `${current.getMonth() + 1}/${current.getDate()}`,
      volume: Number(cur.volume.toFixed(2)),
      count: cur.count,
      prevVolume: Number(prev.volume.toFixed(2)),
      prevCount: prev.count,
    });
  }

  return series;
}

export default function DashboardPage() {
  const { merchant } = useAuthStore();
  const { t, locale } = useLocale();
  const [compare, setCompare] = useState(false);

  // Live payment confirmations over WebSocket (#795).
  usePaymentEvents();

  // Deduplicated, abortable queries: React Query shares in-flight requests by key
  // and passes an AbortSignal that cancels the request on unmount/navigation.
  // #983: fetch payments, stats, and settlements in parallel via useQueries so
  // the overview TTFB is the slowest request instead of the sum of all three.
  const [paymentsQuery, statsQuery, settlementsQuery, amlFlagsQuery] = useQueries({
    queries: [
      {
        queryKey: ['payments', 'list', 1, 5],
        queryFn: ({ signal }) => paymentsApi.list(1, 5, { signal }),
      },
      {
        queryKey: ['payments', 'stats'],
        queryFn: ({ signal }) => paymentsApi.stats({ signal }),
      },
      {
        queryKey: ['settlements', 'summary'],
        queryFn: ({ signal }) => paymentsApi.settlementsSummary({ signal }),
      },
      {
        queryKey: ['aml', 'flags', 'open'],
        queryFn: ({ signal }) => amlApi.listOpen({ signal }),
      },
    ],
  });

  const payments: Payment[] = paymentsQuery.data?.data.payments ?? [];
  const stats: PaymentStats[] = statsQuery.data?.data ?? [];
  const openAmlFlags = amlFlagsQuery.data?.data.flags ?? [];
  const firstOpenAmlFlag = openAmlFlags[0];
  const loading =
    paymentsQuery.isLoading || statsQuery.isLoading || settlementsQuery.isLoading;
  const error =
    paymentsQuery.isError || statsQuery.isError || settlementsQuery.isError
      ? t('dashboard.loadError')
      : '';

  // Live stats from GET /payments/stats (#794).
  const { totalVolume, conversionRate, pendingCount, totalPayments } =
    aggregatePaymentStats(stats);

  const volumeSeries = useMemo(() => buildVolumeSeries(payments), [payments]);

  const statCards = useMemo(
    () => [
      {
        label: t('dashboard.totalPayments'),
        value: totalPayments,
        icon: CreditCard,
        color: 'text-purple-600',
        description:
          'Total number of payments created by your account across all statuses.',
      },
      {
        label: t('dashboard.totalVolume'),
        value: formatUsd(totalVolume, locale),
        icon: TrendingUp,
        color: 'text-blue-600',
        description:
          'Total USD value of all payments. Calculated as the sum of payment amounts in USD.',
      },
      {
        label: t('dashboard.conversionRate'),
        value: `${conversionRate.toFixed(1)}%`,
        icon: Percent,
        color: 'text-green-600',
        description:
          'Share of payments that completed successfully. Calculated as completed payments divided by total payments.',
      },
      {
        label: t('dashboard.pendingPayments'),
        value: pendingCount,
        icon: Clock,
        color: 'text-yellow-600',
        description:
          'Number of payments currently awaiting completion (pending or processing).',
      },
    ],
    [totalVolume, conversionRate, pendingCount, totalPayments, t, locale]
  );

  return (
    <div className="p-4 md:p-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {t('dashboard.welcome')}
            {merchant?.businessName ? `, ${merchant.businessName}` : ''}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{t('dashboard.subtitle')}</p>
        </div>
        <Link
          href="/dashboard/payments/create"
          className="btn-primary inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create payment
        </Link>
      </div>

      {firstOpenAmlFlag && (
        <div
          className="mb-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
          data-testid="aml-flag-banner"
        >
          <p>
            One or more payments are under review. Contact support.{' '}
            <Link
              href={`/dashboard/payments/${firstOpenAmlFlag.paymentId}`}
              className="font-medium underline"
            >
              View payment details
            </Link>
          </p>
        </div>
      )}

      <MerchantOnboardingChecklist
        paymentCount={paymentsQuery.data?.data.total}
        merchantId={merchant?.id}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8" aria-busy={loading}>
        {statCards.map(({ label, value, icon: Icon, color, description }) => {
          const tooltipId = `stat-tooltip-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
          return (
            <div key={label} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm text-gray-500">{label}</span>
                  <div className="group relative inline-flex">
                    <button
                      type="button"
                      aria-label={`About ${label}`}
                      aria-describedby={tooltipId}
                      className="inline-flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 focus-visible:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      <Info className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <div
                      id={tooltipId}
                      role="tooltip"
                      className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 w-64 -translate-x-1/2 rounded-md bg-gray-900 px-3 py-2 text-xs leading-relaxed text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                    >
                      {description}
                    </div>
                  </div>
                </div>
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
              {loading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {value}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Payment volume chart */}
      <div className="card mb-8">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900 dark:text-gray-100">
            Payment Volume (Last 30 Days)
          </h2>
          <button
            type="button"
            onClick={() => setCompare((c) => !c)}
            aria-pressed={compare}
            className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 cursor-pointer"
          >
            Compare to previous period
          </button>
        </div>
        <div className="px-2 py-4" aria-busy={loading}>
          {loading ? (
            <Skeleton className="h-[280px] w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart
                data={volumeSeries}
                margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  yAxisId="volume"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v: number) => formatUsd(v, locale)}
                />
                <YAxis
                  yAxisId="count"
                  orientation="right"
                  tick={{ fontSize: 12 }}
                  allowDecimals={false}
                />
                <Tooltip
                  formatter={(value: number, name: string) =>
                    name.toLowerCase().includes('volume')
                      ? [formatUsd(value, locale), name]
                      : [value, name]
                  }
                />
                <Legend />
                <Line
                  yAxisId="volume"
                  type=
