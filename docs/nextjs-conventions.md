# Next.js App Router conventions

This project uses the Next.js App Router (`src/app`). This document describes how routes are organised and when to use each file or component type.

## `layout.tsx` vs `page.tsx`

- `page.tsx` renders the UI that is unique to a route and makes the route publicly addressable. A folder without a `page.tsx` is not a route.
- `layout.tsx` wraps a route segment and all of its children. It persists across navigation between child routes (state is preserved, it does not re-mount), so put shared chrome there: for example `src/app/dashboard/layout.tsx` holds the dashboard sidebar and mobile drawer, and `src/app/layout.tsx` holds the root HTML shell, fonts and global providers.
- Layouts receive `children` and must not fetch per-page data. Per-page data and state belong in `page.tsx` (or components it renders).
- Several auth routes (`auth/login`, `auth/register`, ...) have a small `layout.tsx` whose only job is to export route-specific `metadata`, because `page.tsx` is a client component and cannot export it.

## Server vs client components

- Components are server components by default. Add `'use client'` only when the file needs state, effects, event handlers, browser APIs, or client-only libraries.
- Almost all dashboard pages are client components because they use hooks (`useState`, `useEffect`) and the axios client in `src/lib/api.ts`.
- Keep the `'use client'` boundary as low in the tree as possible. Prefer extracting a small interactive component over marking an entire page as client.
- Heavy browser-only libraries (recharts) are loaded with `next/dynamic` and `ssr: false`, see `src/app/dashboard/analytics/page.tsx`.
- Metadata (`export const metadata`) can only be exported from server components.

## Route groups

Route groups are folders wrapped in parentheses, e.g. `(marketing)`. They organise routes or give a subset of routes a shared layout without changing the URL. This project does not currently use any; if one is introduced, document its purpose here. Nesting by real segment (`dashboard/settings`) is used when the URL should change.

## Dynamic segments

Folders in square brackets map to URL params, e.g. `src/app/pay/[paymentId]/page.tsx` and `src/app/dashboard/settlements/[settlementId]/page.tsx`. Read them with `useParams()` in client components.

## Parallel routes

Parallel routes (`@slot` folders rendered as props of the parent layout) are not used in this project. Reach for them only when a layout must render several independent sections that load or fail separately, or for modal-over-page patterns together with intercepting routes. Otherwise use ordinary components.

## Content Security Policy (CSP) and nonces

Scripts are protected with a strict, nonce-based Content Security Policy instead of `'unsafe-inline'`.

- `src/middleware.ts` generates a fresh, per-request nonce (a random base64 value) and sets the `Content-Security-Policy` response header. The script directive uses `'nonce-<value>'` (plus `'strict-dynamic'`) rather than `'unsafe-inline'`.
- The nonce is forwarded to the app through a request header (e.g. `x-nonce`) so server components can read it with `headers()` and pass it to Next.js inline scripts (for example `<Script nonce={nonce}>` or the `nonce` prop on the root layout's script tags).
- Because the nonce changes on every request, routes that rely on it must be rendered dynamically; do not statically cache pages that embed the nonce.
- Keep the CSP in one place (the middleware) so the header and the nonce passed to the app can never drift apart.

### Testing the CSP

1. Run the app locally and load a page, then inspect the response headers to confirm `Content-Security-Policy` contains `'nonce-...'` and no `'unsafe-inline'` in `script-src`.
2. Paste the deployed URL (or the header value) into a CSP evaluator such as <https://csp-evaluator.withgoogle.com> and confirm there are no high-severity findings for `script-src`.
3. Check the browser console for CSP violations; inline scripts emitted by Next.js should carry the nonce and load without errors.

## Related conventions

- Tests sit next to the code (`*.test.tsx`) or in `src/__tests__`.
- Next.js navigation hooks are mocked through `src/__mocks__/next/navigation.ts`.
- Shared hooks and helpers live in `src/lib`; shared UI in `src/components`.
- Modals and dialogs must trap focus with `useFocusTrap` (`src/lib/useFocusTrap.ts`), see below.

## Note to maintainers on the focus trap (#597)

`useFocusTrap` already exists in `src/lib/useFocusTrap.ts` and is used by `Modal`, `ConfirmDialog` and the dashboard mobile drawer. It implements initial focus, Tab / Shift+Tab cycling and focus restore with a built-in selector, so the `tabbable` dependency was not added.

## Environment variables (`.env.local.example`)

`.env.local.example` documents every variable the app reads, grouped by purpose. Copy it to `.env.local` and fill in the required values. Each entry is annotated with `# REQUIRED` or `# OPTIONAL (default: ...)` so new developers can tell at a glance what must be set.

- **API** — backend base URL and request settings. See `src/lib/api.ts` for how `NEXT_PUBLIC_API_URL` is consumed.
- **Auth** — session and OAuth credentials. See the auth routes under `src/app/auth` and `src/lib` for usage.
- **Analytics** — optional telemetry keys; the app runs without them.
- **Feature Flags** — optional toggles that default to off.

When adding a new variable, add it to the matching group in `.env.local.example` with a `# REQUIRED` or `# OPTIONAL (default: ...)` comment and, for non-obvious vars, a link to the relevant docs.
