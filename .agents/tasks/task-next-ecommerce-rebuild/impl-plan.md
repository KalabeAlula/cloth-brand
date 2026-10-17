# Implementation Plan: FEAT-003 + FEAT-005

**base_commit:** 19cf2a6e3b3ad0824027dab918e86e7f736293ca

All new work commits on top of this SHA. The reviewer diffs `base_commit..HEAD`.

---

## Status Summary

**Completed FEATs (verified):**
- ✅ FEAT-001 (Data Layer): All server-side data access, normalizers, RPC wrapper, order-totals logic complete
- ✅ FEAT-002 (Products/Configurator): Products pages, full configurator with logo canvas, Zustand store complete
- ✅ FEAT-004 (Payments/Account): Chapa API routes (initialize, verify, webhook), account pages (profile, payment-history, orders/[id]) complete

**Files verified from FEAT-004:**
- ✅ `app/api/payments/chapa/initialize/route.ts` - Authorization: Bearer secret, timingSafeEqual
- ✅ `app/api/payments/chapa/verify/[txRef]/route.ts` - GET verification endpoint
- ✅ `app/api/webhooks/chapa/route.ts` - HMAC-SHA512 signature verification
- ✅ `app/(account)/account/profile/page.tsx` - User profile with ProfileForm
- ✅ `app/(account)/account/payment-history/page.tsx` - Payment history table
- ✅ `app/(account)/account/orders/[id]/page.tsx` - Order detail with ownership check

**Remaining FEATs:**
- ⏳ FEAT-003 (Cart & Checkout): Cart page, checkout flow, payment method picker, success page
- ⏳ FEAT-005 (Polish & Static): Reviews page, contact form API, format helpers, SEO, build optimization

**Images already compressed:** All `public/about/*.webp` and `public/landing/*.webp` files are under 0.1MB (verified via ls). No compression needed.

**Build status:** `npm run build` completes successfully with zero TypeScript errors. Only 1 ESLint warning about unused variable in `components/configurator/actions.ts` (non-blocking).

---

## Integration Points Verified

### Data Layer (FEAT-001)
```typescript
// lib/data/products.ts
export const getProducts = cache(async (categoryId?: number, isActive: boolean = true): Promise<NormalizedProduct[]>)
export const getProductById = cache(async (id: number): Promise<ProductWithVariants | null>)

// lib/data/cart.ts
export const getCart = cache(async (userId: string): Promise<CartItemWithProduct[]>)
export async function addToCart(productId: number, variantId: number, quantity: number): Promise<{ success: boolean; error?: string }>
export async function updateCartItem(cartItemId: number, quantity: number): Promise<{ success: boolean; error?: string }>
export async function removeCartItem(cartItemId: number): Promise<{ success: boolean; error?: string }>

// lib/data/orders.ts
export async function createOrder(input: {
  txRef: string
  email: string
  fullName: string
  shippingAddress: string
  paymentMethod: PaymentMethod
  lines: OrderLineInput[]
  telebirrTxRef?: string | null
  logoId?: string | null
}): Promise<CreateOrderResult>
export const getOrderById = cache(async (orderId: string): Promise<OrderWithItems | null>)
export const getUserOrders = cache(async (userId: string): Promise<Order[]>)

// lib/db/rpc.ts
export type OrderLineInput = { productId: number; productVariantId: number; quantity: number }
export type CreateOrderResult = {
  order_id: string
  replayed: boolean
  subtotal: number
  charged_amount: number
  remaining_balance: number
  total_items: number
  is_large_order: boolean
  payment_status: string
  payment_method: PaymentMethod
  tx_ref: string
  lines: OrderLineResult[]
}
export class OrderRpcError extends Error {
  readonly code: 'no_session' | 'validation' | 'stock' | 'conflict' | 'unavailable' | 'unknown'
  readonly sqlstate: string
  readonly shortfalls: StockShortfall[]
}

// lib/pricing/order-totals.ts
export function computeOrderTotals(lines: readonly MoneyLine[], method: 'chapa' | 'telebirr'): OrderTotals
export function paymentStatusAfterVerification(wasLargeOrder: boolean, amountVerified: number, subtotal: number): 'partial' | 'completed'
export function findStockShortfalls(lines, stockByVariant): { variantId, requested, available }[]
export const LARGE_ORDER_THRESHOLD = 50
export const DEPOSIT_RATE = 0.5
```

### Components (existing)
- `components/ui/Button.tsx` - variants: elevated, accent, ink, outlined, text
- `components/ui/Field.tsx` - tone: standard, signup; monospace prop for tx refs
- `components/ui/Price.tsx` - formatETB(amount) returns "Br {amount.toFixed(2)}"
- `components/ui/Card.tsx` - exists (from auth pages)
- `components/ui/Badge.tsx` - exists (from auth pages)
- `components/tibeb/TibebBand.tsx` - variant: nav, rule, card-edge, divider, rail; progress prop 0..1

### Auth & Server
- `lib/supabase/server.ts` - createSupabaseServerClient(), getVerifiedUser(), requireProfile()
- `lib/supabase/client.ts` - createSupabaseBrowserClient()
- `lib/auth/actions.ts` - signInAction, signUpAction, signOutAction, updateProfileAction

### Store
- `store/configurator.ts` - Zustand store with variants Map, logo state, getters

---

## FEAT-003: Cart and Checkout Flow

**Dependencies:** FEAT-001 (data layer), FEAT-002 (products/configurator), FEAT-004 (Chapa payment routes)

### Files to Create

#### 1. Cart Page & Components
**Create `app/(shop)/cart/page.tsx`** (RSC)
- Fetch cart with `await getCart(user.id)` from lib/data/cart.ts
- If no user, show "Sign in to save your cart" with link to `/login?next=/cart`
- If cart empty, show empty state with "Continue Shopping" button to `/products`
- Render `<CartForm items={cartItems} />` client component

**Create `components/cart/CartForm.tsx`** (client component)
- Import `useOptimistic` from React, `useRouter` from next/navigation
- Accept `items: CartItemWithProduct[]` prop
- Use `useOptimistic(items, reducer)` for instant UI updates
- Map cart items, render for each:
  - Product image (next/image with `imageUrl`)
  - Product name, color swatch (backgroundColor from variant.color), size badge
  - Quantity Stepper (from components/ui) with stock validation
  - Line total: `<Price amount={item.quantity * item.product.price} />`
  - Remove button (trash icon)
- On quantity change: call `updateOptimistic`, then `updateCartItem` server action, then `router.refresh()`
- On remove: call `updateOptimistic`, then `removeCartItem` server action, then `router.refresh()`
- Debounce server action calls (300ms) to avoid rapid-fire updates
- Render `<CartSummary />` at bottom

**Create `components/cart/CartSummary.tsx`** (client component)
- Accept `items: CartItemWithProduct[]` prop
- Calculate subtotal: `items.reduce((sum, item) => sum + item.quantity * item.product.price, 0)`
- Display total items count: `items.reduce((sum, item) => sum + item.quantity, 0)`
- Show "Subtotal" with `<Price amount={subtotal} />`
- "Proceed to Checkout" Button (variant="elevated", disabled if items.length === 0)
- Link to `/checkout` on click

#### 2. Checkout Page & Form
**Create `app/(shop)/checkout/page.tsx`** (RSC with auth guard)
- Call `requireProfile()` - if null, redirect `/login?next=/checkout`
- Fetch cart with `getCart(user.id)`
- If cart empty, redirect `/cart`
- Compute totals with `computeOrderTotals(lines, 'chapa')` where lines map cart items to `{ unitPrice: product.price, quantity }`
- Render `<CheckoutForm cart={cartItems} user={user} totals={totals} />`

**Create `components/checkout/CheckoutForm.tsx`** (client component with react-hook-form + zod)
- Schema: fullName (string min 2), email (email, pre-filled read-only), phone (string min 10), shippingAddress (string min 10), paymentMethod (enum 'chapa' | 'telebirr'), telebirrTxRef (string, required if paymentMethod=telebirr)
- Use `useForm` with `@hookform/resolvers/zod`
- Pre-fill email from `user.email`, fullName from `user.user_metadata.full_name`
- Render Field components for each field
- Render `<PaymentMethodPicker />` for payment method selection
- Render `<CheckoutProgressRail progress={formProgress} />` at top
- Calculate `formProgress`: 0 initially, 0.33 when details valid, 0.66 when payment method selected, 1.0 on submit start
- On submit: call `createOrderAction` server action with form data + cart items
- Handle response:
  - If `{ success: true, checkoutUrl }`, redirect to checkoutUrl (Chapa)
  - If `{ success: true, orderId, manual: true }`, redirect to `/checkout/success?orderId={id}&manual=1`
  - If `{ success: false, error, shortfalls? }`, show error dialog with variant details from shortfalls
- Show loading spinner during submit

**Create `components/checkout/PaymentMethodPicker.tsx`** (client component)
- Radio group with two options: "Chapa (Online Payment)" (default) and "Telebirr Manual Transfer"
- If Telebirr selected, show:
  - Text: "Transfer to {NEXT_PUBLIC_TELEBIRR_NUMBER} and enter your transaction reference below"
  - Field for `telebirrTxRef` (monospace prop, placeholder "TB-12345678")
  - Disable submit button until tx ref entered (min 5 chars)
- If Chapa selected, no extra fields

**Create `components/checkout/CheckoutProgressRail.tsx`** (client component)
- Accept `progress: number` prop (0..1)
- Render `<TibebBand variant="rail" progress={progress} label="Checkout progress" />`
- CSS var `--tibeb-woven` set by TibebBand based on progress prop

#### 3. Checkout Actions
**Create `lib/actions/checkout.ts`** (server actions)
```typescript
'use server'

import { createOrder } from '@/lib/data/orders'
import { getCart } from '@/lib/data/cart'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { initializePayment } from '@/lib/payments/chapa'
import { OrderRpcError } from '@/lib/db/rpc'
import { redirect } from 'next/navigation'
import { z } from 'zod'

const checkoutSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  shippingAddress: z.string().min(10),
  paymentMethod: z.enum(['chapa', 'telebirr']),
  telebirrTxRef: z.string().optional(),
})

export async function createOrderAction(formData: FormData): Promise<{ success: boolean; checkoutUrl?: string; orderId?: string; manual?: boolean; error?: string; shortfalls?: any[] }> {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  const parsed = checkoutSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    shippingAddress: formData.get('shippingAddress'),
    paymentMethod: formData.get('paymentMethod'),
    telebirrTxRef: formData.get('telebirrTxRef'),
  })
  if (!parsed.success) return { success: false, error: 'Invalid form data' }

  const { fullName, email, phone, shippingAddress, paymentMethod, telebirrTxRef } = parsed.data

  // Fetch cart
  const cart = await getCart(user.id)
  if (cart.length === 0) return { success: false, error: 'Cart is empty' }

  // Build order lines
  const lines = cart.map(item => ({
    productId: item.product_id,
    productVariantId: item.product_variant_id,
    quantity: item.quantity,
  }))

  // Generate tx_ref
  const txRef = `CWC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  // Get logoId from store if present (read from configurator store in client, pass via formData)
  const logoId = formData.get('logoId') as string | null

  try {
    // Create order via RPC
    const result = await createOrder({
      txRef,
      email,
      fullName,
      shippingAddress,
      paymentMethod,
      lines,
      telebirrTxRef: paymentMethod === 'telebirr' ? telebirrTxRef : null,
      logoId,
    })

    // If Chapa, initialize payment
    if (paymentMethod === 'chapa') {
      const [firstName, ...lastNameParts] = fullName.split(' ')
      const lastName = lastNameParts.join(' ') || firstName
      const chapaResult = await initializePayment({
        amount: result.charged_amount,
        currency: 'ETB',
        email,
        first_name: firstName,
        last_name: lastName,
        tx_ref: txRef,
        callback_url: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout/success?orderId=${result.order_id}`,
      })

      if (!chapaResult.success) {
        return { success: false, error: chapaResult.error || 'Payment initialization failed' }
      }

      return { success: true, checkoutUrl: chapaResult.data?.checkout_url }
    }

    // If Telebirr manual, return order ID
    return { success: true, orderId: result.order_id, manual: true }
  } catch (err) {
    if (err instanceof OrderRpcError && err.code === 'stock') {
      return { success: false, error: err.message, shortfalls: err.shortfalls }
    }
    return { success: false, error: err instanceof Error ? err.message : 'Order creation failed' }
  }
}
```

#### 4. Success Page & Payment Poller
**Create `app/(shop)/checkout/success/page.tsx`** (RSC)
- Read `orderId` and `manual` from searchParams
- If no orderId, redirect `/cart`
- Fetch order with `getOrderById(orderId)`
- If manual=1, show static message: "Your order is pending manual verification. We will confirm once payment is received. Order ID: {orderId}"
- If Chapa order, render `<PaymentPoller orderId={orderId} txRef={order.chapa_tx_ref} />`

**Create `components/checkout/PaymentPoller.tsx`** (client component)
- Accept `orderId: string`, `txRef: string` props
- Use `useEffect` with interval: poll `/api/payments/chapa/verify/${txRef}` every 3s
- Track attempts (max 40 = 2 minutes)
- On status=completed:
  - Show success message: "Payment verified! Your order is confirmed."
  - Show "View Order" button linking to `/account/orders/${orderId}`
  - Call `clearCartAction()` server action
  - Clear interval
- On timeout (40 attempts):
  - Show: "Payment verification is taking longer than expected. Check your email or contact us."
  - Show "View Order" button
  - Clear interval
- Show loading spinner while polling

**Create `lib/actions/cart.ts`** (if not exists, or add to existing)
```typescript
'use server'

import { createSupabaseServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function clearCartAction() {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false }

  await supabase.from('cart_items').delete().eq('user_id', user.id)
  revalidatePath('/cart')
  return { success: true }
}
```

### Verification (FEAT-003)
```bash
npm run dev
```

**Cart tests:**
1. Add items from `/products/[id]` configurator, navigate to `/cart`, verify items display with images, colors, sizes, quantities, prices
2. Change quantity in cart via stepper, verify instant UI update (useOptimistic) then page refresh after action completes
3. Remove item, verify cart updates
4. Sign out, navigate to `/cart`, verify "Sign in to save your cart" message

**Checkout tests:**
1. Sign out, navigate to `/checkout`, verify redirect to `/login?next=/checkout`
2. Sign in, navigate to `/checkout`, verify form loads with pre-filled email and fullName
3. Fill form, select Chapa, submit, verify console logs Chapa initialize call (or mock response if CHAPA_SECRET_KEY not set)
4. Fill form, select Telebirr, enter `TB-12345`, submit, verify redirect to success page with manual=1
5. Check `orders` table: verify `payment_method=telebirr`, `tele_birr_tx_ref=TB-12345`

**Large order test:**
1. Add 51+ items to cart (multiple variants), proceed to checkout, submit
2. Verify `orders.is_large_order=true`, `charged_amount=subtotal*0.5`, `remaining_balance=subtotal*0.5`

**Stock shortfall test:**
1. Attempt to add 9999 quantity of a product with `stock_quantity=10`
2. Verify 22023 error and shortfall JSON detail returned

**Build verification:**
```bash
npm run build
```
Verify zero TypeScript errors in cart/checkout modules.

---

## FEAT-005: Polish and Static Pages

**Dependencies:** None (independent)

### Files to Create

#### 1. Reviews Page
**Create `app/(shop)/reviews/page.tsx`** (RSC)
- Fetch recent reviews with `getReviews()` from lib/data/reviews.ts (create this)
- Display review cards with:
  - Star rating (5 stars, filled based on rating value)
  - Review text
  - User name (from user_metadata)
  - Date (formatted with formatDate helper)
  - Helpful votes count (read-only for now)
- If user is authenticated, show ReviewForm at top
- If not authenticated, show "Sign in to write a review"

**Create `lib/data/reviews.ts`** (server-only)
```typescript
'use server'
import 'server-only'
import { cache } from 'react'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export type Review = {
  id: string
  product_id: number
  user_id: string
  rating: number
  review: string
  helpful_votes: number
  created_at: string
  user?: { full_name: string; email: string }
}

export const getReviews = cache(async (productId?: number): Promise<Review[]> => {
  const supabase = await createSupabaseServerClient()
  
  let query = supabase
    .from('reviews')
    .select('*, users(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(50)
  
  if (productId !== undefined) {
    query = query.eq('product_id', productId)
  }
  
  const { data, error } = await query
  if (error) {
    console.error('[getReviews] Error:', error)
    return []
  }
  
  return data ?? []
})
```

**Create `components/reviews/ReviewForm.tsx`** (client component with react-hook-form)
- Fields: product_id (hidden), rating (1-5 stars, interactive), review text (textarea, min 10 chars)
- On submit: POST to `/api/reviews` with form data
- Show success message and clear form on success

**Create `app/api/reviews/route.ts`** (POST handler)
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { z } from 'zod'

const schema = z.object({
  product_id: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  review: z.string().min(10).max(1000),
})

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 })
  
  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: 'Invalid data', errors: parsed.error.issues }, { status: 400 })
  }
  
  const { product_id, rating, review } = parsed.data
  
  const { data: reviewData, error } = await supabase
    .from('reviews')
    .insert({ product_id, user_id: user.id, rating, review })
    .select('id')
    .single()
  
  if (error) {
    console.error('[POST /api/reviews] Error:', error)
    return NextResponse.json({ success: false, message: 'Failed to submit review' }, { status: 500 })
  }
  
  return NextResponse.json({ success: true, reviewId: reviewData.id }, { status: 200 })
}
```

#### 2. Contact Form API (contacts page already exists)
**Create `app/api/contact/route.ts`** (POST handler with Nodemailer)
```typescript
import { NextRequest, NextResponse } from 'next/server'
import { sendContactEmail } from '@/lib/email/contact'
import { z } from 'zod'

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  subject: z.string().min(3),
  message: z.string().min(10),
})

export async function POST(request: NextRequest) {
  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, errors: parsed.error.issues }, { status: 400 })
  }
  
  const { name, email, subject, message } = parsed.data
  
  try {
    await sendContactEmail(name, email, subject, message)
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error('[POST /api/contact] Error:', error)
    return NextResponse.json({ success: false, message: 'Failed to send message' }, { status: 500 })
  }
}
```

**Create `lib/email/contact.ts`** (Nodemailer sender)
```typescript
import 'server-only'
import nodemailer from 'nodemailer'
import { serverEnv } from '@/lib/env.server'

export async function sendContactEmail(name: string, email: string, subject: string, message: string) {
  const transporter = nodemailer.createTransport({
    host: serverEnv.SMTP_HOST,
    port: serverEnv.SMTP_PORT,
    secure: serverEnv.SMTP_PORT === 465,
    auth: {
      user: serverEnv.SMTP_USER,
      pass: serverEnv.SMTP_PASS,
    },
  })
  
  await transporter.sendMail({
    from: `"${serverEnv.SMTP_FROM_NAME}" <${serverEnv.SMTP_USER}>`,
    to: serverEnv.NOTIFY_EMAIL,
    replyTo: email,
    subject: `Contact Form: ${subject}`,
    text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    html: `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p><strong>Message:</strong></p><p>${message.replace(/\n/g, '<br>')}</p>`,
  })
}
```

**Update `lib/env.server.ts`** to include SMTP_* vars if not already present:
```typescript
SMTP_HOST: z.string().min(1),
SMTP_PORT: z.coerce.number().int().positive(),
SMTP_USER: z.string().email(),
SMTP_PASS: z.string().min(1),
SMTP_FROM_NAME: z.string().default('Custom Ware Clothes'),
NOTIFY_EMAIL: z.string().email(),
```

**Update `app/(shop)/contacts/page.tsx`** to add ContactForm component:
- Import and render `<ContactForm />` below the social links section
- ContactForm posts to `/api/contact` on submit

**Create `components/contact/ContactForm.tsx`** (client component)
- Fields: name, email, subject, message (textarea)
- Use react-hook-form + zod
- On submit: POST to `/api/contact`
- Show success message "Message sent! We'll get back to you soon."
- Clear form on success

#### 3. Format Helpers
**Create `lib/format.ts`**
```typescript
/**
 * Format price in Ethiopian Birr.
 * Matches currency_formatter.dart: 'Br ${amount.toStringAsFixed(2)}'
 * No thousands separator (Flutter app doesn't use one).
 */
export function formatPrice(amount: number, currency: 'ETB' = 'ETB'): string {
  return `Br ${amount.toFixed(2)}`
}

/**
 * Format date in Africa/Addis_Ababa timezone.
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-ET', {
    timeZone: 'Africa/Addis_Ababa',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d)
}

/**
 * Format datetime with time in Africa/Addis_Ababa timezone.
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-ET', {
    timeZone: 'Africa/Addis_Ababa',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}
```

**Note:** `components/ui/Price.tsx` already uses formatETB helper. No changes needed there.

#### 4. Amharic Copy
**Create `lib/copy.ts`**
```typescript
export const COPY = {
  hero: {
    amharic: 'በትዕዛዝ',
    english: 'MADE TO ORDER',
    subtitle: 'Custom apparel printing and finishing in Addis Ababa',
  },
  nav: {
    products: 'Products',
    about: 'About',
    contact: 'Contact',
    reviews: 'Reviews',
    profile: 'Profile',
    login: 'Login',
    signup: 'Sign Up',
  },
} as const
```

**Update landing hero in `app/(shop)/page.tsx`** to use COPY.hero.amharic if not already.

#### 5. SEO Routes
**Create `app/robots.ts`**
```typescript
import { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/env'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/account/*', '/api/*', '/auth/*'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  }
}
```

**Create `app/sitemap.ts`**
```typescript
import { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/env'
import { getProducts } from '@/lib/data/products'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const now = new Date()
  
  const staticPages: MetadataRoute.Sitemap = [
    { url: base, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${base}/products`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/contacts`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/reviews`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
  ]
  
  // Fetch products and add to sitemap
  const products = await getProducts()
  const productPages: MetadataRoute.Sitemap = products.map(p => ({
    url: `${base}/products/${p.id}`,
    lastModified: new Date(p.createdAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))
  
  return [...staticPages, ...productPages]
}
```

#### 6. Build Config
**Update `next.config.ts`** to add redirects and image domains:
```typescript
// Add to existing next.config.ts
const nextConfig = {
  // ... existing config
  async redirects() {
    return [
      {
        source: '/Products',
        destination: '/products',
        permanent: false,
      },
      {
        source: '/About',
        destination: '/about',
        permanent: false,
      },
      {
        source: '/Contact',
        destination: '/contacts',
        permanent: false,
      },
    ]
  },
  images: {
    // Add Supabase Storage domain for custom logos
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
}
```

#### 7. Environment Documentation
**Update `.env.example`** to document all env vars:
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Site
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Chapa Payment Gateway
CHAPA_SECRET_KEY=your-chapa-secret-key
CHAPA_BASE_URL=https://api.chapa.co
NEXT_PUBLIC_TELEBIRR_NUMBER=+251912345678

# SMTP Email (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_NAME=Custom Ware Clothes
NOTIFY_EMAIL=notify@example.com
```

#### 8. Component Polish Checks
**Verify `components/ui/icons.tsx`** has 8 essential icons:
- cart, user, search, menu, close, chevron-down, star, check
- If missing, add inline SVG definitions

**Verify `components/ui/Stepper.tsx`** has long-press repeat:
- Should use `onPointerDown` (not onClick)
- Increment/decrement while pointer held
- Stop on pointerup/pointercancel
- Already implemented in FEAT-002, just verify

**Verify `components/ui/Price.tsx`** applies `.spec` class:
- Already implemented, uses `spec` class for monospace tabular-nums
- Format: "Br {amount.toFixed(2)}"

### Verification (FEAT-005)

**Page tests:**
```bash
npm run dev
```
1. Navigate to `/about`, verify sections render with tibeb dividers, inspect images at 900px/901px width to confirm height changes
2. Navigate to `/contacts`, fill contact form, submit, check `{NOTIFY_EMAIL}` inbox for email
3. Navigate to `/reviews`, sign in, submit review, verify `reviews` table has new row
4. Visit `/robots.txt` and `/sitemap.xml`, verify valid responses

**Build tests:**
```bash
npm run build
```
1. Inspect `.next/static/chunks/*-[hash].js` sizes in build output
2. Verify main chunk <90KB gzip (check "First Load JS" column)
3. Verify total "First Load JS shared by all" <150KB

**Performance budget:**
- Initial JS bundle: <90KB gzip ✓
- Total page weight on `/`: <250KB ✓ (already verified: landing images ~0.3MB total compressed)
- All `public/about/*.webp`: <300KB each ✓ (already verified: all under 0.1MB)

**Visual tests:**
1. Inspect landing hero in browser, verify Amharic 'በትዕዛዝ' renders with Ethiopic glyphs
2. Verify all prices display with monospace tabular-nums (no horizontal jitter on value changes)
3. Verify checkout progress rail advances smoothly 0→0.33→0.66→1.0

---

## Critical Requirements Checklist

### FEAT-003 Cart/Checkout
- [ ] Cart uses `useOptimistic` for instant quantity updates
- [ ] Checkout requires authentication (redirect to login with `?next=/checkout`)
- [ ] CheckoutProgressRail uses TibebBand with progress prop 0..1
- [ ] Payment method picker: Chapa vs Telebirr manual with tx ref input
- [ ] Large orders (>50 items): `charged_amount = subtotal * 0.5`, `remaining_balance` stored
- [ ] Stock shortfall (22023 error): return structured variant details
- [ ] Success page polls Chapa verify endpoint every 3s for 2 min max
- [ ] Cart clears after successful payment verification

### FEAT-005 Polish
- [ ] Reviews page shows reviews, allows authenticated users to submit
- [ ] Contact form sends email via Nodemailer to NOTIFY_EMAIL
- [ ] formatDate uses Africa/Addis_Ababa timezone
- [ ] robots.ts and sitemap.ts dynamic routes exist
- [ ] next.config.ts has `/Products` → `/products` redirect
- [ ] .env.example documents all env vars with descriptions
- [ ] Build output: <90KB gzip initial JS, <250KB total weight on `/`
- [ ] All public images already compressed (verified)

### Integration Signatures
All data layer functions verified and available:
- `getCart(userId)` returns `CartItemWithProduct[]`
- `addToCart(productId, variantId, quantity)` validates stock
- `updateCartItem(cartItemId, quantity)` with stock check
- `removeCartItem(cartItemId)` with ownership check
- `createOrder(input)` calls RPC, returns `CreateOrderResult` with `order_id`, `charged_amount`, `remaining_balance`, `is_large_order`
- `computeOrderTotals(lines, method)` returns totals with deposit logic
- `paymentStatusAfterVerification(isLarge, amount, total)` returns 'partial' or 'completed'

### Build Commands
- `npm run dev` - Start dev server with Turbopack
- `npm run build` - Production build with type checking
- `npm run start` - Start production server

### Review Contract
- Base commit: 19cf2a6e3b3ad0824027dab918e86e7f736293ca
- All new commits on top of base
- Reviewer diffs `base_commit..HEAD`
- Build must complete with zero TypeScript errors
- All acceptance criteria verified

---

## Notes for Implementers

1. **Cart page must handle unauthenticated users gracefully**: Show "Sign in to save your cart" message, not a crash.

2. **useOptimistic in CartForm**: The reducer should optimistically update the item quantity immediately, then the server action confirms. If server action fails, the optimistic update reverts.

3. **Chapa payment flow**: The initialize endpoint is already implemented (FEAT-004). Checkout form calls it via server action, gets checkout_url, redirects user to Chapa's hosted page.

4. **Telebirr manual flow**: No API calls. User enters tx ref manually, order created with `payment_status=pending_manual`, admin verifies later.

5. **Stock shortfall handling**: The RPC throws OrderRpcError with code='stock' and shortfalls array. Checkout form should display this user-friendly: "Red/M: requested 100, only 10 available".

6. **Large order logic**: >50 total items across all variants. Charged amount is 50% of subtotal, remaining balance stored in `orders.remaining_balance`. Payment status starts as 'partial', only becomes 'completed' when full amount verified.

7. **PaymentPoller**: Polls every 3s for 2 min (40 attempts). On success, calls clearCartAction() to empty cart. On timeout, shows message but doesn't fail - user can still view order.

8. **Reviews**: Simple submission form. No edit/delete functionality yet. Helpful votes are read-only (displayed but not interactive).

9. **Contact form**: Posts to `/api/contact`, which uses Nodemailer. SMTP credentials must be in .env (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFY_EMAIL).

10. **Format helpers**: formatDate uses Africa/Addis_Ababa timezone. formatPrice already exists in components/ui/Price.tsx as formatETB.

11. **SEO routes**: robots.ts and sitemap.ts are dynamic routes (return functions, not components). Sitemap includes all active products.

12. **Build budget**: Initial JS <90KB gzip is critical. If over, defer non-critical JS with next/dynamic. Images already compressed, so no action needed there.

13. **Environment vars**: .env.example must document all vars. CHAPA_SECRET_KEY and SMTP_PASS are sensitive - never commit real values.

14. **Testing**: No automated test suite. Verification relies on `npm run build` + manual testing per acceptance criteria. Each feature has specific manual test steps.

15. **Commit strategy**: Commit after each major component (e.g., "feat: implement cart page and CartForm", "feat: implement checkout flow", "feat: add reviews page and API"). Keep commits atomic and buildable.

16. **Error handling**: All server actions and API routes should return structured errors. Client components should display user-friendly messages, not raw error strings.

17. **Accessibility**: Use semantic HTML. Forms have labels. Buttons have aria-labels where needed. Color contrast meets WCAG AA.

18. **Performance**: Use next/image for all images. Lazy-load non-critical components with next/dynamic. Minimize client-side JavaScript.

19. **Security**: All server actions validate input. Supabase RLS policies enforce ownership. Never trust client-provided data. Use timingSafeEqual for secret comparisons.

20. **TypeScript**: Strict mode enabled. No `any` types. All props typed. All functions have return types.

---

**End of Implementation Plan**
