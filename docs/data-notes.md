# Data notes — the columns that will surprise you

Why `lib/db/normalizers.ts` exists, and what the schema does that a first read of it wouldn't predict.

## `supabase/migrations/current_database_tables.sql` is stale

It is the only schema file in the Flutter repo, and it is missing at least four columns the live
database has — proven because the running app reads and writes them:

| Column | Evidence |
|---|---|
| `products.is_active` | `Product_type_provider.dart` toggles it; the storefront filters on it |
| `orders.payment_method` | `checkout_page.dart:225` sets it on the model |
| `orders.tele_birr_tx_ref` | same |
| `order_items.size` | `OrderItem` carries `size`; `orderView.createOrder` writes it |

Its own header says *"This schema is for context only and is not meant to be run."* So **generate from
the live project** (`docs/dashboard-setup.md`); `lib/db/types.ts` is hand-written only until that's
possible. `0001_create_order_with_items.sql` re-adds all four with `add column if not exists`, which
makes the migration safe in both directions.

## `products.sizes` is `text`, and holds three shapes

```
"[S, M, L, XL]"      ← bracketed, unquoted. The common case.
["S","M","L"]        ← valid JSON array as text
"S"                  ← single value, no brackets
```

`product.dart:204-231` handles all three with string surgery rather than `jsonDecode`, because the
admin writes the first form by hand. `parseSizes()` ports that exactly and additionally tolerates
bare `S,M,L`. It never throws.

`sortSizes()` orders `XS → S → M → L → XL → XXL → 2XL…` because the grid would otherwise reorder
whenever the admin re-saves a product.

## `products.available_colors` is `json` holding two vocabularies

Admin-era rows are hex (`Product_type_provider.dart:53` writes `c.toHex()` → `#RRGGBB`). Hand-entered
legacy rows are Material colour names (`"Red"`, `"Blue Grey"`, even `"Red 500"`), and a map-shaped value
occurs too. `parseAvailableColors()` accepts all of them and always returns lowercase `#rrggbb`,
deduplicated.

Resolution order for a non-hex token:
1. `color_mappings` lookup — pass it as `knownNames`. This is what the table exists for: it stores
   `color_name` → `color_value`, so the *database* decides what "Terracotta" looks like.
2. The 21-entry Material 500 table ported from `product.dart:88-110`.
3. `#9e9e9e` grey — the same fallback the Dart returned.

The shade **ramp** is deliberately not ported. `"Red 700"` resolves to red's primary, not to
`#d32f2f`. Nothing in the current admin writes a shaded name, and where exactness matters the row
should be in `color_mappings`. If real shaded entries turn up in the live data, add the ramp there
rather than hardcoding 210 hex literals into the bundle.

`color_mappings.color_value` is a **bigint holding Flutter's 32-bit ARGB integer** — `0xFFE53935`
stored as `4293147957`. `argbToHex()` drops the alpha byte; `hexToArgb()` adds `0xff` back. The alpha
matters for nothing here because swatches render opaque.

## `custom_logos` position columns are incoherent as stored, and are being redefined

The Flutter render path is:

```dart
// product_card_customizable.dart:222-230
widthFactor: width / 100,
alignment: Alignment((left / 50) - 1, (top / 50) - 1)
```

while the **clamp is `0..400`** (`customizable_product_page.dart`). Those don't agree: pushing `left`
toward 400 drives the logo *outside the garment*. Rows near the middle of the range happen to look
right, which is why nobody noticed.

**Fix: the same `double` columns now store normalised fractions `0..1`.** No schema change. `x/y` become
the top-left of the box rather than an alignment centre, and aspect ratio is locked so a resize can't
distort the logo.

Consequence to expect: rows created by the *old* Flutter app render in the wrong place in the new
admin preview. They are all pre-payment rows (`is_paid = false`), so the blast radius is a draft nobody
ordered — but say so in the admin UI rather than letting it look like a rendering bug.

## `orders.order_date` is `UNIQUE`

The client supplies `DateTime.now()` (`checkout_page.dart:229`), so two orders in the same second
collide with `23505` on a brand-new order. `0001` drops the constraint via an attnum lookup because the
constraint's name isn't knowable in advance, and dropping the bare index too in case it was created
that way.

## Legacy defaults that are still live

`orders.email`, `orders.status`, `orders.payment_status`, `orders.chapa_tx_ref`, `orders.full_name`,
`orders.shipping_address`, `order_items.name`, `payments.order_number`, `payments.status`,
`payments.chapa_tx_ref`, `payments.payment_method` and `categories.name` all carry
`DEFAULT 'not null'::text`. Someone once wrote the string `not null` into a default clause, and it
means a row inserted without a value silently contains the literal text `"not null"`.

Two consequences the code has to respect:

- `orders_chapa_tx_ref_uniq` is a **partial** index excluding `'not null'`, so the constraint is
  enforceable without rewriting rows the live Flutter admin still reads. The `ON CONFLICT` clause
  repeats that predicate exactly — inference requires an exact match.
- Never treat a non-empty string as "has a value" in these columns.

## `orders.payment_status` vs `payments.status` are different vocabularies

Both are plain `text`. `payments.status` has a real `CHECK` allowing
`pending|completed|failed|refunded|cancelled`; `orders.payment_status` has none, and needs values
`payments` can't hold — `pending_manual` and `partial`. So a Telebirr order is `pending_manual` on the
order and `pending` on the payment row, and the RPC writes both deliberately rather than pretending
they're the same field. `PaymentStatus` in `lib/db/types.ts` is the union the app may use; it is not
enforced by the database.

## Stock is checked and never decremented

`CartView` validates `variant.stock_quantity >= quantity`; nothing reduces it after payment. Preserved
as-is — the deferred admin pass owns it. The RPC validates inside the transaction and stops there, so
nobody "fixes" this silently in a checkout PR.

## `order_logos` is an orphan table

It exists in the schema and `Core/order_processor.dart` is its only writer — inside a class that cannot
run (see below). So it has no rows from real orders. Decide in the admin pass whether to use it or drop
it; `custom_logos` is what actually carries logo data today.

## Do not port `Core/order_processor.dart`

It inserts `customer_id`, `total_amount`, `subtotal`, `tax`, `currency`, `shipping_method`,
`transaction_id`, `customer_name`, `customer_email`, `customer_phone`, `shipping_city`,
`shipping_state`, `shipping_postal_code`, `shipping_country`, `notes` — **none of those columns exist on
`public.orders`**. Every call would fail. The live path is `View/orderView.dart:51`.
