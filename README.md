# Project

## Content Security Policy (CSP) with nonces

This app uses a strict, nonce-based Content Security Policy for scripts instead of `'unsafe-inline'`.

### How it works

1. **Per-request nonce** — `src/middleware.ts` generates a fresh, cryptographically random nonce for every request (via `crypto.randomUUID()` / `crypto.getRandomValues`) and sets it on the request headers so the app can read it.
2. **CSP header** — The middleware builds the `Content-Security-Policy` response header using `script-src 'self' 'nonce-<value>' 'strict-dynamic'` (no `'unsafe-inline'` for scripts).
3. **Next.js inline scripts** — Next.js automatically applies the nonce from the CSP header to its own hydration/bootstrap inline scripts, so they are allowed without weakening the policy.
4. **Config** — `next.config.js` no longer sets `'unsafe-inline'` for `script-src`; the CSP is emitted by the middleware.

### Testing with a CSP evaluator

1. Start the app locally (`npm run dev`) and open it in a browser.
2. Open DevTools → Network → select the document request → inspect the `Content-Security-Policy` response header. Confirm it contains `'nonce-...'` and does **not** contain `'unsafe-inline'` in `script-src`.
3. Copy the CSP header value into a CSP evaluator such as:
   - https://csp-evaluator.withgoogle.com/
   - https://securityheaders.com/
4. Verify there are no high-severity findings for `script-src` (e.g. no `'unsafe-inline'`, no `'unsafe-eval'` in production).
5. Reload the page and confirm there are no CSP violation errors in the browser console and that hydration works normally.

> Note: Nonces are per-request, so the header value changes on every load — this is expected and required for nonce-based CSP.
