# Environment

Two modules, because Next and the browser disagree about what `process.env` means.

| File | Importable from | Holds |
|---|---|---|
| `lib/env.ts` | anywhere | `NEXT_PUBLIC_*` only |
| `lib/env.server.ts` | server components, route handlers, server actions, middleware | the service role key, Chapa secret, SMTP |

`lib/env.server.ts` starts with `import 'server-only'`, so a client component that pulls it in gets a
build error rather than a leaked secret.

## Why each variable is read as a literal

```ts
process.env.NEXT_PUBLIC_SUPABASE_URL            // ✅ inlined into the bundle
Object.entries(process.env)                     // ❌ empty object in the browser
```

Next replaces literal `process.env.X` member expressions at build time. Iteration is invisible to that
transform, so a "tidier" loop-based env reader compiles to an empty object in the client and every
request goes to `undefined`. Both modules therefore spell out every key.

## Why validation is lazy

Both use a `Proxy` that validates on first property read instead of throwing at import.

`next build` prerenders `/`, which is fully static and never touches Supabase. Throwing at import time
would fail the deploy over a variable that page doesn't need — and on Vercel that looks like a
configuration problem in a file that has no bug. The failure still happens, just at the line that
required the value, with the variable name and where to set it.

`requireSecret('CHAPA_SECRET_KEY')` is the exception: it throws by design at the point of use, which
for the Chapa webhook is exactly right.

## Setup

```bash
cp .env.example .env.local
```

`.env*` is gitignored. Never add a secret to `NEXT_PUBLIC_*` — it is compiled into the JavaScript we
ship to every visitor.

### What goes where

**Public**
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — the anon key is a *client* key. RLS is
  the enforcement point; the key only permits requests the policies already allow. It is already inside
  the shipped Flutter bundle, so treating it as secret buys nothing.
- `NEXT_PUBLIC_SITE_URL` — canonical origin, used for auth redirects and absolute metadata URLs.
- `NEXT_PUBLIC_TELEBIRR_NUMBER` — shown on the manual-transfer instructions page. Optional; if blank
  the page degrades to "contact us for the number" instead of throwing.

**Server**
- `SUPABASE_SERVICE_ROLE_KEY` — bypasses RLS. Webhook writes and storage finalization only.
- `CHAPA_SECRET_KEY` — also the HMAC-SHA512 key for `x-chapa-signature` verification, so a wrong value
  shows up as every webhook returning 401, not as a payment failure.
- `SMTP_*`, `NOTIFY_EMAIL`.

## Rotation is mandatory, not cleanup

`Custom_clothes-/lib/config.dart` commits a live Chapa secret key and a Gmail app password, and that
file is in git history. Deleting the lines does not revoke them.

1. `myaccount.google.com/apppasswords` → revoke the old one, issue a new one, put it in `SMTP_PASS`.
2. Chapa dashboard → roll the secret key.
3. Update the `chapa-webhook` Edge Function's `CHAPA_SECRET_KEY` **at the same time** — it is both the
   API credential and the signature key, so a half-rotation makes every genuine webhook fail
   verification.
4. Until all three are done, keep the project's Vercel URL out of any public launch post.
