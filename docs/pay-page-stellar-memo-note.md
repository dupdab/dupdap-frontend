# Note to maintainers: Stellar URI memo (#943)

`src/app/pay/[paymentId]/page.tsx` already builds the SEP-7 URI as
`web+stellar:pay?destination=...&amount=...&memo=<encoded>&memo_type=text`,
and `src/__tests__/pay-page-stellar-uri.test.tsx` already asserts memo presence
and encoding. No code change was needed; this note records the audit. The memo
is also displayed as text on the page, covering the manual-send fallback.
