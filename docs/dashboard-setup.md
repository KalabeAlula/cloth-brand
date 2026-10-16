# Dashboard setup — read this before the first `npm run dev` that touches data

## ⚠ Blocking finding: the Supabase project does not resolve

The plan was approved on the premise *"keep the existing Supabase backend; no data migration"*.
That premise currently fails a check, and it is not a local network problem.

`Custom_clothes-/lib/config.dart:2` points at:

```
https://ugalvkgvvczccdgvxbgp.supabase.co
```

Evidence gathered 2026-10-16:

| Check | Result |
|---|---|
| `curl https://ugalvkgvvczccdgvxbgp.supabase.co/rest/v1/products` | exit 6 — could not resolve host (×3 attempts) |
| `curl https://supabase.com` | 200 — general connectivity fine |
| DoH `cloudflare-dns.com/dns-query?name=ugalvkgvvczccdgvxbgp.supabase.co` | `Status: 3` (NXDOMAIN), authority SOA from `christina.ns.cloudflare.com` |
| Same query for a deliberately invented ref `zzzq-nope-9182736` | `Status: 3` — **identical** |
| `nslookup` against 1.1.1.1 and 8.8.8.8 | NXDOMAIN |

The DNS-over-HTTPS query is the decisive one: it asks Cloudflare's resolver directly, bypassing this
machine's resolver and any ISP interference, and the answer comes from the authoritative nameservers
for `supabase.co`.

### Most likely cause: the project is PAUSED, not deleted

Supabase pauses free-tier projects after **7 days with no database traffic**
([Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing)), and a paused
project's subdomain stops resolving — [a community report of exactly this](https://github.com/orgs/supabase/discussions/37649)
describes continuous NXDOMAIN after a free-tier restart, with no staff answer and no suggestion that it
means deletion.

**This project depends on a manual heartbeat to stay awake**:
`Custom_clothes-/scripts/supabase-heartbeat.js` exists precisely because of that, and it only works if
something runs it weekly. If it has never been in a cron / Task Scheduler / GitHub Actions job, pausing
was a matter of time.

Good news, and the reason to check this before assuming the worst: **paused projects can be restored
for 12 months and the restore preserves all data** — same configuration, same rows.

### Do this first (5 minutes, no code)

1. Sign in at <https://supabase.com/dashboard>. If the project is listed, open it.
2. **Settings → General → Status**. `PAUSED` confirms this branch. `AVAILABLE` while DNS still fails
   means Supabase-side propagation — see step 5.
3. Click **Resume project**. Restore typically completes in a few minutes, but the thread above reports
   DNS taking much longer after a resume — plan for hours, not seconds, and re-check with:
   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" \
     https://ugalvkgvvczccdgvxbgp.supabase.co/rest/v1/products
   ```
   Expect `401` (reachable, needs the `apikey` header) or `200` with one. `000` means still unresolved.
4. **Fix the root cause or this recurs mid-development.** Add a real scheduled heartbeat — GitHub
   Actions cron weekly is free and needs no machine of yours to stay on:
   ```yaml
   # .github/workflows/keep-supabase-awake.yml (in the Flutter repo, or a new private repo)
   on:
     schedule: [{ cron: '17 4 * * *' }]   # daily, 04:17 UTC
   jobs:
     ping:
       runs-on: ubuntu-latest
       steps:
         - run: |
             curl -sf "https://ugalvkgvvczccdgvxbgp.supabase.co/rest/v1/products?select=id&limit=1" \
               -H "apikey: ${{ secrets.SUPABASE_ANON_KEY }}" \
               -H "Authorization: Bearer ${{ secrets.SUPABASE_ANON_KEY }}"
   ```
   Note the anon key is public, so this is not a secret leak — but keeping it in repo *settings* rather
   than the workflow file means one place to change it.
5. If the dashboard does **not** list the project, or status is `DELETED`/`UNAVAILABLE` past 24 h, then
   branch B below applies.

### Branch A — resumed: nothing else changes

```bash
npx supabase link --project-ref ugalvkgvvczccdgvxbgp
npx supabase gen types typescript --linked --schema public > lib/db/types.ts
```

`lib/db/types.ts` is currently hand-written and provisional; this replaces it, and because it is
shaped exactly like the generator's output the swap touches no imports.

### Branch B — actually gone: a new free-tier project, and the premise changes
 A new free-tier project must be created and the schema rebuilt.
The stored dump is not sufficient on its own:

```bash
# from the Flutter repo
cp ../Flutter/Custom_clothes-/supabase/migrations/current_database_tables.sql supabase/migrations/
# then apply 0001, which adds the four columns that dump is missing
psql "$DB_URL" -f supabase/migrations/0001_create_order_with_items.sql
```

`0001` is written to run in either branch — every `alter table` is `add column if not exists`, so it's
a no-op on a project that already has them. Data loss in branch B is limited to rows in the old
project (orders, users, reviews); product images live in Storage and are gone with it, so if the old
project is *paused* rather than deleted, download the buckets before resuming anything.

Ask before going down branch B: it changes the plan's premise, and the plan file should be updated to
say so rather than quietly diverging.

## Auth configuration

Supabase dashboard → **Authentication → URL Configuration**.

- **Site URL**: `https://<your-project>.vercel.app`
- **Additional Redirect URLs** — all four, exactly:

  ```
  http://localhost:3000/auth/callback
  http://localhost:3000/**
  https://<your-project>.vercel.app/auth/callback
  https://<your-project>.vercel.app/**
  ```

  The bare `/**` entries are what let `?next=` deep links survive the OAuth round-trip; without them
  Supabase rejects the redirect and the user lands on the site root mid-checkout.

- **Reset-password email template** must use `{{ .ConfirmationURL }}`. A hand-built
  `{{ .SiteURL }}/#/reset-password` is the Flutter-era format — it puts the recovery token in a URL
  *fragment*, which never reaches a server, and is the reason `@supabase/ssr` on PKCE cannot complete
  the flow.

**Google Cloud OAuth: nothing to change.** Supabase's own callback host is what Google sees, so the
authorised redirect URI in Google Cloud Console stays as it was for the Flutter app.

## Why the token flow changed

`main.dart:41-46` forces `AuthFlowType.implicit`, which returns tokens in the URL fragment. That is why
the Flutter app carries `oauth_callback_processor.dart`, `url_cleaner_web.dart`,
`url_parameter_analyzer.dart` and `error_recovery_manager.dart` — roughly 600 lines whose only job is to
read a fragment client-side. `@supabase/ssr` stores the PKCE code verifier in a cookie, so Supabase
returns `?code=` in the **query string**, which reaches the server. None of that machinery is ported.

## Storage

Three buckets: `temp-logos`, `custom-uploads`, `product-images`.

| Bucket | Read | Write |
|---|---|---|
| `temp-logos` | owner only | `temp-logos/{auth.uid()}/...` only |
| `custom-uploads` | public | service role (on finalization) |
| `product-images` | public | authenticated, admin role |

Add a **1-day expiration lifecycle rule** on `temp-logos` (Storage → Policies → Lifecycle rules).
Abandoned uploads currently accumulate forever, and on the free tier that's a 1 GB/s month ceiling
burned by files nobody will ever pay for.

## RLS

`create_order_with_items` is `security invoker`, so the caller's own policies decide whether the rows it
inserts are visible back to them. The policy shapes the storefront assumes are commented at the bottom
of `0001_create_order_with_items.sql` — compare against what's live before running them, since a
name clash will fail.

## Chapa

Update the callback URL to the new webhook once it deploys:

- The Flutter app sends `callback_url` per-initialize (`config.dart:10-11` currently points at a
  Supabase Edge Function that will no longer be the destination).
- The dashboard's **webhook URL** setting is separate and must also be pointed at
  `https://<host>/api/webhooks/chapa`.
- `x-chapa-signature` is an HMAC-SHA512 of the **raw request body** keyed by `CHAPA_SECRET_KEY`. Read
  the body with `await req.text()` *before* any `JSON.parse`; re-serialising it reorders keys and
  changes whitespace so the hash can never match.

## Vercel

Environment variables: everything from `.env.example`, minus `NEXT_PUBLIC_TELEBIRR_NUMBER` if unused.
Set them for Production **and** Preview, or preview builds render with `undefined` URLs and the auth
redirect silently fails in a way that looks like a code bug.
