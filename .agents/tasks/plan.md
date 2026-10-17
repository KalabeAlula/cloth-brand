# Implementation Plan: Next.js E-Commerce Rebuild

This plan decomposes the 11-step specification into 5 independently implementable and verifiable features (FEAT-001 through FEAT-005). Each feature leaves the codebase in a buildable state and can be verified in isolation.

**Task artifacts location:** `d:\Project\cloth brand\.agents\tasks\task-next-ecommerce-rebuild/`

**Implementation order:** FEAT-001 (data layer) → FEAT-002 (products/configurator) + FEAT-004 (payments/account, can run parallel) → FEAT-003 (cart/checkout) → FEAT-005 (polish/static pages)

---

## FEAT-001: Data Layer & Server Infrastructure

**Type:** feat  
**Status:** pending  
**Dependencies:** None (can start immediately)

### What to build

Complete the data layer foundation: generate or finalize database types, implement all data normalizers (products.sizes 3 formats, available_colors hex/Material names/ARGB), RPC wrapper with SQLSTATE error handling, server-side data access functions with React.cache(), verify order-totals.ts matches SQL RPC logic.

### Files to create or modify

**Create:**
- `lib/db/types.generated.ts` (via `npx supabase gen types` if connectivity restored)

**Modify:**
- `lib/db/types.ts` (finalize as authoritative if generation blocked)
- `lib/db/normalizers.ts` (add sortSizes, verify all formats)
- `lib/db/rpc.ts` (createOrderWithItems wrapper with SQLSTATE parsing)
- `lib/data/products.ts` (getProducts, getProductById with React.cache)
- `lib/data/cart.ts` (getCart, addToCart, updateCartItem, removeCartItem server actions)
- `lib/data/orders.ts` (createOrder, getOrderById, getUserOrders)
- `lib/pricing/order-totals.ts` (verify deposit logic, add paymentStatusAfterVerification, findStockShortfalls)

### Verification

```bash
npm run build
```

Expected: Zero TypeScript errors in data layer modules.

Check:
- `lib/db/types.generated.ts` exists OR `lib/db/types.ts` documented as authoritative
- Inspect `lib/pricing/order-totals.ts` deposit logic matches `supabase/migrations/0001_create_order_with_items.sql` lines 381-391

---

## FEAT-002: Product Catalog & Configurator

**Type:** feat  
**Status:** pending  
**Dependencies:** FEAT-001 (needs data layer for getProducts/getProductById)

### What to build

Products list and detail pages. Full configurator with color×size quantity grid (React.memo, Zustand slice subscriptions), logo upload with canvas drag/resize (pointer events, zero renders during drag, 0..1 fraction positions), D-pad keyboard fallback, downscale to 512×512 PNG, Zustand store for draft state.

### Files to create

**New directories:**
- `store/`
- `components/configurator/`
- `components/configurator/logo-canvas/`

**New files:**
- `app/(shop)/products/page.tsx` (RSC list)
- `app/(shop)/products/[id]/page.tsx` (RSC detail with configurator)
- `store/configurator.ts` (Zustand with slice pattern)
- `components/configurator/Configurator.tsx` (client shell)
- `components/configurator/ProductConfigureCard.tsx` (React.memo)
- `components/configurator/VariantQuantityGrid.tsx`
- `components/configurator/VariantQuantityRow.tsx` (React.memo per color)
- `components/configurator/logo-canvas/LogoCanvas.tsx` (pointer events, rAF drag)
- `components/configurator/logo-canvas/DpadFallback.tsx` (keyboard controls)
- `lib/storage/logo-upload.ts` (downscale + Supabase Storage upload)

**Modify:**
- `components/ui/Stepper.tsx` (add long-press repeat on pointerdown)

### Verification

```bash
npm run dev
```

Navigate to `/products`, verify list loads.  
Click a product, verify detail page loads with configurator.

**Zero-render drag test:**
- Open React DevTools Profiler
- Start recording, drag logo, stop recording
- Verify **zero** Configurator component renders during drag (only on pointerup)

**Upload test:**
- Select image >512px, upload
- Check Supabase Storage `custom_logos` bucket: verify 512×512 PNG
- Check `custom_logos` table: verify `position_x`, `position_y`, `width`, `height` are 0..1 decimals

**Quantity grid test:**
- Select Red/M qty 3, Blue/L qty 2, click Add to Cart
- Verify `cart_items` has 2 rows with correct `product_variant_id` and quantities

---

## FEAT-003: Cart & Checkout Flow

**Type:** feat  
**Status:** pending  
**Dependencies:** FEAT-001 (RPC, order-totals), FEAT-002 (products to add to cart)

### What to build

Cart page with useOptimistic updates, quantity steppers, totals. Checkout page (auth-protected, react-hook-form + zod), payment method picker (Chapa vs Telebirr manual), CheckoutProgressRail (tibeb band with progress prop), success page with payment poller, server actions for cart mutations and order creation.

### Files to create

- `app/(shop)/cart/page.tsx` (RSC)
- `components/cart/CartForm.tsx` (useOptimistic client component)
- `components/cart/CartSummary.tsx`
- `lib/actions/cart.ts` (updateQuantity, removeFromCart server actions)
- `app/(shop)/checkout/page.tsx` (RSC with auth guard)
- `components/checkout/CheckoutForm.tsx` (react-hook-form + zod)
- `components/checkout/PaymentMethodPicker.tsx` (Chapa / Telebirr radio)
- `components/checkout/CheckoutProgressRail.tsx` (TibebBand progress)
- `lib/actions/orders.ts` (createOrder server action calling RPC)
- `app/(shop)/checkout/success/page.tsx` (RSC)
- `components/checkout/PaymentPoller.tsx` (poll verify endpoint)

### Verification

```bash
npm run dev
```

**Cart tests:**
- Add items from configurator, verify cart page displays them
- Change quantity, verify instant UI update (useOptimistic) then server refresh
- Remove item, verify cart updates

**Checkout tests:**
- Sign out, navigate to `/checkout`, verify redirect to `/login?next=/checkout`
- Sign in, fill form, select Chapa, submit
- Verify console shows Chapa initialize call (or mock response in test mode)
- Fill form, select Telebirr, enter `TB-12345`, submit
- Verify `orders` table: `payment_method=telebirr`, `tele_birr_tx_ref=TB-12345`

**Large order test:**
- Create order with 51 items
- Verify `orders.is_large_order=true`, `charged_amount=subtotal*0.5`, `remaining_balance=subtotal*0.5`

**Stock shortfall test:**
- Attempt to order 9999 of product with `stock_quantity=10`
- Verify 22023 error and shortfall JSON detail returned

---

## FEAT-004: Payments Integration & Account Pages

**Type:** feat  
**Status:** pending  
**Dependencies:** FEAT-001 (data layer), FEAT-003 (order creation)  
**Note:** Can be implemented in parallel with FEAT-002 (no dependency on products/configurator)

### What to build

Chapa API routes (initialize with secret in Authorization header, verify endpoint, webhook with HMAC-SHA512 signature verification). Account pages: profile (edit user_metadata), payment history (completed/partial payments), order details (with logo preview).

### Files to create

- `lib/payments/chapa.ts` (initializePayment, verifyPayment helpers)
- `lib/env.server.ts` (server-only env with Proxy lazy validation, requireSecret())
- `app/api/payments/chapa/initialize/route.ts` (POST with Authorization header)
- `app/api/payments/chapa/verify/[txRef]/route.ts` (GET)
- `app/api/webhooks/chapa/route.ts` (POST with HMAC signature verification)
- `app/(account)/layout.tsx` (auth guard + NavigationShell)
- `app/(account)/profile/page.tsx` (RSC)
- `components/profile/ProfileForm.tsx` (react-hook-form for user_metadata)
- `app/(account)/payment-history/page.tsx` (RSC)
- `app/(account)/orders/[id]/page.tsx` (RSC with ownership check)
- `components/profile/OrdersList.tsx`
- `components/profile/OrderDetails.tsx` (show items, logo preview)

### Verification

**API tests (use curl or Postman):**

```bash
# Initialize with correct secret
curl -X POST http://localhost:3000/api/payments/chapa/initialize \
  -H "Authorization: Bearer {CHAPA_SECRET_KEY}" \
  -H "Content-Type: application/json" \
  -d '{"amount":"100","currency":"ETB","email":"test@example.com","first_name":"Test","last_name":"User","tx_ref":"tx-test-001","callback_url":"http://localhost:3000/checkout/success"}'
# Expected: 200 with checkout_url

# Initialize with wrong secret
curl -X POST http://localhost:3000/api/payments/chapa/initialize \
  -H "Authorization: Bearer wrong" \
  -H "Content-Type: application/json" \
  -d '{...}'
# Expected: 401

# Verify payment
curl http://localhost:3000/api/payments/chapa/verify/tx-test-001
# Expected: 200 with payment data

# Webhook with valid signature
# (compute HMAC-SHA512 of body with CHAPA_SECRET_KEY)
curl -X POST http://localhost:3000/api/webhooks/chapa \
  -H "x-chapa-signature: {computed_hmac}" \
  -H "Content-Type: application/json" \
  -d '{"tx_ref":"tx-test-001","status":"success","amount":100}'
# Expected: 200, verify orders.payment_status updated
```

**Account page tests:**
- Sign in, navigate to `/profile`, verify user data displays
- Edit fullname, verify `user_metadata` updates persist
- Navigate to `/account/payment-history`, verify paid orders list
- Click an order, verify `/orders/[id]` shows all details, items, logo preview
- Create order with 51 items, verify order detail shows `remaining_balance > 0`

---

## FEAT-005: Static Pages, UI Polish & Build Optimization

**Type:** chore  
**Status:** pending  
**Dependencies:** None (independent, can be implemented last)

### What to build

About page (sections with tibeb dividers), contact page (Nodemailer form), reviews page (submission form). Missing UI components (icons, Stepper long-press, Price formatting). Format helpers (price, date with Africa/Addis_Ababa timezone). Amharic copy. SEO (robots.ts, sitemap.ts). Build config (redirects, image domains). Compress public images.

### Files to create

- `app/(shop)/about/page.tsx` (RSC)
- `components/about/AboutSection.tsx` (responsive images with .about-figure)
- `app/(shop)/contacts/page.tsx` (RSC)
- `components/contact/ContactForm.tsx` (react-hook-form)
- `app/api/contact/route.ts` (POST with Nodemailer)
- `lib/email/contact.ts` (sendContactEmail via SMTP)
- `app/(shop)/reviews/page.tsx` (RSC)
- `app/api/reviews/route.ts` (POST to reviews table)
- `lib/format.ts` (formatPrice, formatDate with Africa/Addis_Ababa)
- `lib/copy.ts` (Amharic/English strings for hero)
- `app/robots.ts` (dynamic route)
- `app/sitemap.ts` (dynamic route)

### Files to modify

- `components/ui/icons.tsx` (verify 8 essential SVGs: cart, user, search, menu, close, chevron-down, star, check)
- `components/ui/Stepper.tsx` (verify long-press repeat on pointerdown)
- `components/ui/Price.tsx` (verify .spec class, format as 'Br {amount}')
- `next.config.ts` (add redirects: `/Products` → `/products`, images.domains for Supabase)
- `.env.example` (document all vars with descriptions)
- `public/about/*.webp` (compress all images to <300KB each)

### Verification

```bash
npm run dev
```

**Page tests:**
- Navigate to `/about`, verify sections render with tibeb dividers, inspect at 900px/901px width for image height changes
- Navigate to `/contacts`, fill form, submit, check `{NOTIFY_EMAIL}` inbox for email
- Navigate to `/reviews`, sign in, submit review, verify `reviews` table has new row
- Visit `/robots.txt` and `/sitemap.xml`, verify valid responses

**Build tests:**

```bash
npm run build
```

- Inspect `.next/static/chunks/*-[hash].js` sizes, verify main chunk <90KB gzip
- Run Lighthouse on `http://localhost:3000/`, verify Performance score
- Check `public/about/` directory: `ls -lh`, verify all `.webp` files <300KB

**Visual tests:**
- Inspect landing hero in browser, verify Amharic 'በትዕዛዝ' renders with Ethiopic glyphs and correct line-height (1.35)
- Verify all prices display with monospace tabular-nums (no horizontal jitter on value changes)

---

## Cross-cutting concerns

### Already implemented (verified during exploration)

- **Design foundation (Step 1):** `styles/fonts.ts`, `app/globals.css` @theme tokens, `components/tibeb/*`, `hooks/use-weave-in.ts`, `components/ui/icons.tsx` — all exist and verified
- **Auth system (Step 3):** `lib/supabase/*`, `lib/auth/actions.ts`, auth pages in `app/(auth)/*`, middleware with PKCE flow — all exist
- **Layout (Step 4):** `components/layout/NavigationShell.tsx`, nav bars, `(shop)` and `(account)` layouts — all exist
- **Landing (partial Step 5):** `app/(shop)/page.tsx`, hero, sections — exist

### Missing pieces by feature

- **FEAT-001:** Complete data normalizers, RPC wrapper, React.cache data access
- **FEAT-002:** Products pages, configurator, logo canvas, Zustand store
- **FEAT-003:** Cart, checkout, payment method picker, progress rail, poller
- **FEAT-004:** Chapa API routes, webhook, account pages (profile, payment history, order detail)
- **FEAT-005:** About, contact, reviews pages, format helpers, SEO routes, image compression

### Blockers noted

- **Supabase connectivity:** Project ref in Flutter config (ugalvkgvvczccdgvxbgp) resolves NXDOMAIN. Type generation blocked until connectivity restored. Workaround: finalize hand-written `lib/db/types.ts`.
- **Secret rotation required before deploy:** Chapa secret and Gmail SMTP password are committed in Flutter repo git history. Must rotate both per docs/env.md before public launch.
- **No test framework:** No unit/integration tests wired. Verification relies on `npm run build` + manual testing per feature acceptance criteria.

---

## Implementation notes

1. **Order of work:** FEAT-001 must be implemented first (all others depend on data layer). FEAT-002 and FEAT-004 can run in parallel (no interdependency). FEAT-003 requires FEAT-001 and FEAT-002 complete. FEAT-005 is independent and can be done last.

2. **Verification strategy:** Each feature ends with `npm run build` to catch TypeScript errors, plus feature-specific verification (page loads, API calls, database checks). No automated test suite, so manual verification is critical.

3. **Already-built components reuse:** Existing Button, Field, Card, Badge, Price, TibebBand, AuthForm components are reused. No need to rebuild design system.

4. **Database schema:** `supabase/migrations/0001_create_order_with_items.sql` is already written and tested (per its test script comments). RPC exists and is the only write path for orders.

5. **Build targets:** <90KB gzip initial JS, <250KB total weight on `/`. Defer non-critical JS, lazy-load images if needed.

6. **Flutter source reference:** D:\Project\Flutter\Custom_clothes- used for reference during implementation (data models, UI patterns, business logic).
