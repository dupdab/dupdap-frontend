# Settlement payments drill-down (#946) — note to maintainers

`src/app/dashboard/settlements/page.tsx` on `main` already renders a
per-row payment-count button (table row and mobile card) wired to
`onShowPayments`, plus `paymentsOpen` / `selectedSettlement` / `linkedPayments`
state and a `showPayments` handler, so the slide-over/modal drill-down appears
to be implemented.

The file in the repository is truncated partway through `showPayments` (the
file literally contains a "… truncated … edit only what you need near the top"
marker), so the modal markup cannot be seen or safely edited. Please confirm
that each linked payment in the modal links to `/dashboard/payments/<id>`; the
same truncation affects `src/lib/api.ts` (no `webhooksApi` export or tail of
`settlementsApi`).
