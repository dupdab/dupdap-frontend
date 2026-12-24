const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Ranges for the "today" analytics period (#947): current is today 00:00 UTC
 * through now (so today's payments are included); previous is the whole prior
 * UTC day.
 */
export function todayRanges(now: number) {
  const startOfTodayUtc = Math.floor(now / DAY_MS) * DAY_MS;
  const iso = (ms: number) => new Date(ms).toISOString();
  return {
    current: { from: iso(startOfTodayUtc), to: iso(now) },
    previous: { from: iso(startOfTodayUtc - DAY_MS), to: iso(startOfTodayUtc) },
  };
}
