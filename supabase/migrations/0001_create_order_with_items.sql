-- =============================================================================
-- 0001_create_order_with_items.sql
--
-- The only write path for an order. Run it in Supabase Dashboard → SQL Editor
-- (paste, Run) — no CLI, no migration history, free. Committed here so a rebuild
-- of the project is reproducible.
--
-- WHY AN RPC RATHER THAN SEQUENTIAL JS INSERTS
--   Today `order_items` are inserted from the browser in an awaited `for` loop
--   (`View/orderView.dart:89-105`). A tab closed at item 3 of 12 leaves a paid-for
--   order with nine lines missing and nothing detects it. One function, one
--   transaction: either every line lands or none does.
--
-- WHY IT BUYS FOUR FIXES AT ONCE
--   1. PRICES ARE RE-READ FROM `products`. The client sends only
--      (product_id, variant_id, quantity) — never a price. `checkout_page.dart:198`
--      sends `item.price` and the database stores whatever it is told, so anyone
--      can order 40 hoodies at Br 0.10 by editing the request. No amount of client
--      validation closes that; reading the price server-side does.
--   2. STOCK IS VALIDATED IN THE SAME TRANSACTION that would consume it, with an
--      aggregate check per variant so two lines for the same variant can't each
--      pass individually and exceed it together.
--   3. `is_large_order` / `remaining_balance` / `payment_status` are computed
--      exactly ONCE, here. The Flutter code computes them twice from different
--      inputs (`checkout_page.dart:167-169` and `orderView.dart:66-83`).
--   4. `orders.payment_method`, `orders.tele_birr_tx_ref` and `order_items.size`
--      are actually written. `orderView.createOrder` drops all three, which is why
--      a Telebirr order is unidentifiable afterwards and every line loses its size.
--
-- `security invoker` (the default, stated explicitly) is deliberate: RLS on
-- `orders`, `order_items` and `payments` still applies and `auth.uid()` is still
-- the caller. `security definer` would bypass both and is the wrong tool here.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Reconcile columns the dump is missing.
--
-- `supabase/migrations/current_database_tables.sql` omits all four of these; they
-- are proven to exist because the live Flutter models read and write them
-- (`Product_type_provider.dart`, `checkout_page.dart:225`, `product.dart:69`).
-- `if not exists` makes this block harmless on the existing project and required
-- on a fresh one, so the same file works either way.
-- -----------------------------------------------------------------------------
alter table public.products   add column if not exists is_active        boolean not null default true;
alter table public.orders     add column if not exists payment_method    text;
alter table public.orders     add column if not exists tele_birr_tx_ref  text;
alter table public.order_items add column if not exists size             text;

comment on column public.custom_logos.position_x is
  'Normalised fraction 0..1 of the garment canvas, not pixels. See docs/data-notes.md.';

-- -----------------------------------------------------------------------------
-- 2. Drop the UNIQUE on `orders.order_date`.
--
-- The client supplies `DateTime.now()` (`checkout_page.dart:229`), so two orders
-- placed in the same second collide with 23505 on a *fresh* order — a real,
-- unreproducible-in-dev failure. It's a timestamp, not an identity.
-- -----------------------------------------------------------------------------
do $$
declare
  v_attnum smallint;
  r        record;
begin
  select attnum into v_attnum
    from pg_attribute
   where attrelid = 'public.orders'::regclass
     and attname  = 'order_date'
     and attnum   > 0;

  if v_attnum is null then
    return;
  end if;

  -- A unique CONSTRAINT owns its index; dropping the index alone errors, so drop
  -- the constraint first and any bare unique index second.
  for r in
    select conname
      from pg_constraint
     where conrelid = 'public.orders'::regclass
       and contype  = 'u'
       and v_attnum = any (conkey)
  loop
    execute format('alter table public.orders drop constraint %I', r.conname);
  end loop;

  for r in
    select indexname
      from pg_indexes
     where schemaname = 'public'
       and tablename  = 'orders'
       and indexdef ~* '^create unique'
       and position('order_date' in lower(indexdef)) > 0
  loop
    execute format('drop index if exists public.%I', r.indexname);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 3. Idempotency key: one live order per transaction reference.
--
-- PARTIAL, and the predicate is not cosmetic. `orders.chapa_tx_ref` is
-- `NOT NULL DEFAULT 'not null'::text`, so legacy rows carry that literal
-- placeholder; a plain unique index would fail on the first two such rows.
-- Leaving them out avoids rewriting data the live Flutter admin still reads.
-- The `on conflict` clause below repeats the same predicate — inference requires
-- an exact match.
-- -----------------------------------------------------------------------------
create unique index if not exists orders_chapa_tx_ref_uniq
  on public.orders (chapa_tx_ref)
  where chapa_tx_ref is not null and chapa_tx_ref <> 'not null';

-- -----------------------------------------------------------------------------
-- 4. The function.
-- -----------------------------------------------------------------------------
create or replace function public.create_order_with_items(
  p_tx_ref           text,                    -- generated client-side, one per checkout attempt
  p_email            text,
  p_full_name        text,
  p_shipping_address text,
  p_payment_method   text,                    -- 'chapa' | 'telebirr'
  p_items            jsonb,                   -- [{product_id, product_variant_id, quantity}]
  p_tele_birr_tx_ref text   default null,
  p_logo_id          uuid   default null      -- draft custom_logos row to attach
) returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp             -- blocks search_path hijack via a shadowing `temporary` schema
as $fn$
declare
  v_caller      uuid := auth.uid();
  v_order_id    uuid;
  v_existing    uuid;
  v_lines       jsonb := '[]'::jsonb;
  v_line        jsonb;
  v_product     record;
  v_variant     record;
  v_shortfalls  jsonb;
  v_subtotal    numeric(12,2) := 0;
  v_quantity    integer       := 0;
  v_is_large    boolean;
  v_charged     numeric(12,2);
  v_remaining   numeric(12,2);
  v_pay_status  text;
  v_index       integer       := 0;
  v_product_id  integer;
  v_variant_id  integer;
  v_qty         integer;
  v_logo_owner  uuid;
begin
  ---------------------------------------------------------------------------
  -- Guards. Custom SQLSTATEs so `lib/db/rpc.ts` can branch on the code rather
  -- than string-match a message: 28000 no session, P0001 bad input (PostgREST
  -- maps class P0 → HTTP 400), 22023 stock shortfall (class 22 → 400 too), and
  -- the detail carries structured json for the UI.
  ---------------------------------------------------------------------------
  if v_caller is null then
    raise exception 'create_order_with_items requires an authenticated caller'
      using errcode = '28000';
  end if;

  if p_payment_method is null or p_payment_method not in ('chapa', 'telebirr') then
    raise exception 'p_payment_method must be chapa or telebirr'
      using errcode = 'P0001';
  end if;

  if p_tx_ref is null or length(btrim(p_tx_ref)) not between 8 and 120
     or btrim(p_tx_ref) !~ '^[A-Za-z0-9_.:-]+$' then
    raise exception 'p_tx_ref must be 8-120 characters of [A-Za-z0-9_.:-]'
      using errcode = 'P0001';
  end if;

  if p_email is null or btrim(p_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then
    raise exception 'p_email is not a valid address'
      using errcode = 'P0001';
  end if;

  if btrim(coalesce(p_full_name, '')) = '' or length(btrim(p_full_name)) > 200 then
    raise exception 'p_full_name is required and must be under 200 characters'
      using errcode = 'P0001';
  end if;

  if btrim(coalesce(p_shipping_address, '')) = ''
     or length(btrim(p_shipping_address)) > 600 then
    raise exception 'p_shipping_address is required and must be under 600 characters'
      using errcode = 'P0001';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0
     or jsonb_array_length(p_items) > 200 then
    raise exception 'p_items must be a jsonb array of 1-200 lines'
      using errcode = 'P0001';
  end if;

  ---------------------------------------------------------------------------
  -- Pass 1 — validate every line and re-price it. Nothing is written yet, so a
  -- bad line anywhere fails the whole order with a line number.
  ---------------------------------------------------------------------------
  for v_index, v_line in
    select l.n, l.elem
      from jsonb_array_elements(p_items) with ordinality as l(elem, n)
  loop
    if jsonb_typeof(v_line) <> 'object' then
      raise exception 'line % must be an object', v_index using errcode = 'P0001';
    end if;

    begin
      v_product_id := (v_line->>'product_id')::integer;
      v_variant_id := (v_line->>'product_variant_id')::integer;
      v_qty        := (v_line->>'quantity')::integer;
    exception when others then
      raise exception 'line %: product_id, product_variant_id and quantity must be integers',
        v_index using errcode = 'P0001';
    end;

    if v_product_id is null or v_variant_id is null then
      raise exception 'line %: product_id and product_variant_id are required', v_index
        using errcode = 'P0001';
    end if;

    if v_qty is null or v_qty < 1 or v_qty > 10000 then
      raise exception 'line %: quantity must be between 1 and 10000', v_index
        using errcode = 'P0001';
    end if;

    -- The variant must belong to the product it is ordered under. Without this
    -- join a caller could attach a cheap variant to an expensive product id.
    select pv.id, pv.color, pv.size, pv.stock_quantity, pv.product_id
      into v_variant
      from product_variants pv
     where pv.id = v_variant_id;

    if not found then
      raise exception 'line %: unknown product_variant_id %', v_index, v_variant_id
        using errcode = 'P0001';
    end if;

    if v_variant.product_id is distinct from v_product_id then
      raise exception 'line %: variant % does not belong to product %',
        v_index, v_variant_id, v_product_id using errcode = 'P0001';
    end if;

    select p.id, p.name, p.price, p.is_active
      into v_product
      from products p
     where p.id = v_product_id;

    if not found then
      raise exception 'line %: unknown product_id %', v_index, v_product_id
        using errcode = 'P0001';
    end if;

    if v_product.is_active is not true then
      raise exception 'line %: % is no longer available', v_index, v_product.name
        using errcode = 'P0001';
    end if;

    v_subtotal := v_subtotal + round(v_product.price * v_qty, 2);
    v_quantity := v_quantity + v_qty;

    -- name/color/size come from the database, never from the request.
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'product_id',  v_product_id,
      'variant_id',  v_variant.id,
      'name',        v_product.name,
      'price',       round(v_product.price, 2),
      'quantity',    v_qty,
      'color',       v_variant.color,
      'size',        v_variant.size,
      'line_total',  round(v_product.price * v_qty, 2)
    ));
  end loop;

  ---------------------------------------------------------------------------
  -- Stock, aggregated per variant across the whole order.
  ---------------------------------------------------------------------------
  select jsonb_agg(t)
    into v_shortfalls
    from (
      select (item.elem->>'variant_id')::integer    as variant_id,
             sum((item.elem->>'quantity')::integer) as requested,
             max(pv.stock_quantity)                 as available
        from jsonb_array_elements(v_lines) as item(elem)
        join product_variants pv on pv.id = (item.elem->>'variant_id')::integer
       group by 1
      having sum((item.elem->>'quantity')::integer) > max(pv.stock_quantity)
    ) t;

  if coalesce(jsonb_array_length(v_shortfalls), 0) > 0 then
    -- 22023 → the UI shows the existing "insufficient stock — Contact Us" dialog
    -- and `detail` says which swatch ran out.
    raise exception 'insufficient stock for one or more variants'
      using errcode = '22023', detail = v_shortfalls::text;
  end if;

  ---------------------------------------------------------------------------
  -- The money split, computed once. Mirrors lib/pricing/order-totals.ts.
  -- `total_price` keeps the FULL subtotal (as the Flutter app already does);
  -- `charged_amount` is what the provider is asked for right now.
  ---------------------------------------------------------------------------
  v_subtotal  := round(v_subtotal, 2);
  v_is_large  := v_quantity > 50;
  v_charged   := case when v_is_large then round(v_subtotal * 0.5, 2) else v_subtotal end;
  v_remaining := case when v_is_large then round(v_subtotal - v_charged, 2) else 0 end;

  v_pay_status := case
    when p_payment_method = 'telebirr' then 'pending_manual'
    when v_is_large                    then 'partial'
    else 'pending'
  end;

  ---------------------------------------------------------------------------
  -- Insert the order. `on conflict do nothing` makes a replayed tx_ref return the
  -- original order instead of double-placing it — Chapa retries, and a customer
  -- double-tapping Pay must not create two debts.
  ---------------------------------------------------------------------------
  insert into public.orders as o (
    user_id, email, full_name, shipping_address, total_price, status, payment_status,
    chapa_tx_ref, order_date, is_large_order, remaining_balance, total_items,
    payment_method, tele_birr_tx_ref, updated_at
  ) values (
    v_caller, lower(btrim(p_email)), btrim(p_full_name), btrim(p_shipping_address),
    v_subtotal::double precision, 'pending', v_pay_status, btrim(p_tx_ref),
    now(), v_is_large, v_remaining::double precision, v_quantity,
    p_payment_method, nullif(btrim(coalesce(p_tele_birr_tx_ref, '')), ''), now()
  )
  on conflict (chapa_tx_ref)
    where chapa_tx_ref is not null and chapa_tx_ref <> 'not null'
  do nothing
  returning o.id into v_order_id;

  if v_order_id is null then
    select id into v_existing from public.orders where chapa_tx_ref = btrim(p_tx_ref);

    if v_existing is null then
      -- The only way here is a concurrent insert between the conflict and the
      -- select; the caller's retry will find the row.
      raise exception 'order % vanished, retry', p_tx_ref using errcode = '40001';
    end if;

    return jsonb_build_object(
      'order_id', v_existing,
      'replayed', true,
      'lines', coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', oi.name, 'price', oi.price, 'quantity', oi.quantity,
          'color', oi.color, 'size', oi.size))
          from public.order_items oi
         where oi.order_id = v_existing), '[]'::jsonb),
      'order', (select to_jsonb(o) from public.orders o where o.id = v_existing)
    );
  end if;

  insert into public.order_items (order_id, name, price, quantity, product_id,
                                  product_variant_id, color, size)
  select v_order_id,
         item.elem->>'name',
         (item.elem->>'price')::double precision,
         (item.elem->>'quantity')::integer,
         (item.elem->>'product_id')::integer,
         (item.elem->>'variant_id')::integer,
         item.elem->>'color',
         item.elem->>'size'
    from jsonb_array_elements(v_lines) as item(elem);

  ---------------------------------------------------------------------------
  -- The payment intent, so /account/payment-history has a row to show before any
  -- verification lands. `payments.status` has a CHECK allowing only
  -- pending|completed|failed|refunded|cancelled, so telebirr's 'pending_manual'
  -- lives on orders.payment_status and this stays 'pending'.
  ---------------------------------------------------------------------------
  insert into public.payments (
    user_id, amount, order_number, status, chapa_tx_ref, created_at, order_id,
    payment_method, tele_birr_tx_ref, is_verified, metadata
  ) values (
    v_caller, v_charged, 'CWC-' || upper(left(v_order_id::text, 8)), 'pending',
    btrim(p_tx_ref), now(), v_order_id, p_payment_method,
    nullif(btrim(coalesce(p_tele_birr_tx_ref, '')), ''), false,
    jsonb_build_object(
      'subtotal',          v_subtotal,
      'charged_amount',    v_charged,
      'remaining_balance', v_remaining,
      'is_large_order',    v_is_large,
      'source',            'cwc-web'
    )
  );

  ---------------------------------------------------------------------------
  -- Attach the draft logo. Ownership is re-checked here rather than trusted from
  -- the client, so p_logo_id can't graft someone else's upload onto your order.
  -- `is_paid` is left alone: the logo is not paid for until verification lands,
  -- and app/auth/logos/finalize is what flips it.
  ---------------------------------------------------------------------------
  if p_logo_id is not null then
    select cl.user_id into v_logo_owner
      from public.custom_logos cl
     where cl.id = p_logo_id
       and cl.order_id is null
       for update;

    if v_logo_owner is distinct from v_caller then
      raise exception 'logo % is not an unclaimed draft owned by the caller', p_logo_id
        using errcode = 'P0001';
    end if;

    update public.custom_logos set order_id = v_order_id where id = p_logo_id;
  end if;

  return jsonb_build_object(
    'order_id',          v_order_id,
    'replayed',          false,
    'subtotal',          v_subtotal,
    'charged_amount',    v_charged,
    'remaining_balance', v_remaining,
    'total_items',       v_quantity,
    'is_large_order',    v_is_large,
    'payment_status',    v_pay_status,
    'payment_method',    p_payment_method,
    'tx_ref',            btrim(p_tx_ref),
    'lines', (
      select jsonb_agg(jsonb_build_object(
        'name', oi.name, 'price', oi.price, 'quantity', oi.quantity,
        'color', oi.color, 'size', oi.size, 'product_id', oi.product_id,
        'product_variant_id', oi.product_variant_id))
        from public.order_items oi
       where oi.order_id = v_order_id
    )
  );
end
$fn$;

comment on function public.create_order_with_items(text, text, text, text, text, jsonb, text, uuid) is
  'Atomic order + line creation for the storefront. Re-prices from products, validates stock per '
  'variant, applies the >50-unit 50% deposit rule once, and is idempotent on chapa_tx_ref.';

-- -----------------------------------------------------------------------------
-- 5. Execute only for signed-in users. `anon` must not be able to place orders —
--    a guest would fail on auth.uid() anyway, but leaving the grant open makes the
--    failure a 500 instead of a 401 and invites enumeration.
-- -----------------------------------------------------------------------------
revoke all on function public.create_order_with_items(text, text, text, text, text, jsonb, text, uuid)
  from public, anon;
grant execute on function public.create_order_with_items(text, text, text, text, text, jsonb, text, uuid)
  to authenticated;

-- -----------------------------------------------------------------------------
-- 6. RLS prerequisites — this function is `security invoker`, so the caller's own
--    policies decide whether these inserts are visible back to them. Verify in the
--    dashboard; these are the shapes the storefront assumes. Do not run blindly:
--    if the live project already has policies with different names, adjust.
-- -----------------------------------------------------------------------------
-- alter table public.orders       enable row level security;
-- alter table public.order_items  enable row level security;
-- alter table public.payments     enable row level security;
-- alter table public.custom_logos enable row level security;
--
-- create policy "owner inserts order"  on public.orders
--   for insert to authenticated with check (user_id = auth.uid());
-- create policy "owner reads order"    on public.orders
--   for select to authenticated using (user_id = auth.uid());
-- create policy "owner reads items"    on public.order_items
--   for select to authenticated using (exists (
--     select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
-- create policy "owner reads payments" on public.payments
--   for select to authenticated using (user_id = auth.uid());
-- create policy "owner updates own logo draft" on public.custom_logos
--   for update to authenticated using (user_id = auth.uid());

-- =============================================================================
-- TEST SCRIPT — run in the SQL Editor before any UI exists (plan §11).
-- Wrap each in `begin; ... rollback;` so the probe leaves no rows behind.
--
--   1. valid order
--      select public.create_order_with_items('tx-test-0001','a@b.co','Kaleab','Addis',
--        'chapa','[{"product_id":1,"product_variant_id":1,"quantity":2}]'::jsonb);
--      → charged_amount = subtotal, payment_status = 'pending', lines carry size.
--
--   2. tampered client price — the field does not exist any more
--      select public.create_order_with_items('tx-test-0002','a@b.co','Kaleab','Addis',
--        'chapa','[{"product_id":1,"product_variant_id":1,"quantity":2,"price":0.1}]'::jsonb);
--      → identical total to (1). The extra key is ignored, not trusted.
--
--   3. over-stock line
--      select public.create_order_with_items('tx-test-0003','a@b.co','Kaleab','Addis',
--        'chapa','[{"product_id":1,"product_variant_id":1,"quantity":99999}]'::jsonb);
--      → error code 22023, detail lists {variant_id, requested, available},
--        and zero rows are written.
--
--   4. 51 units
--      select public.create_order_with_items('tx-test-0004','a@b.co','Kaleab','Addis',
--        'chapa','[{"product_id":1,"product_variant_id":1,"quantity":51}]'::jsonb);
--      → is_large_order = true, charged_amount = subtotal/2,
--         remaining_balance = subtotal/2, payment_status = 'partial'.
--         NOT 'completed' — that is bug 1 in plan §8.
--
--   5. replay
--      select public.create_order_with_items('tx-test-0001', ... same as (1) ...);
--      → replayed = true, order_id equals (1)'s, and
--         select count(*) from order_items where order_id = '<that id>'
--         is unchanged.
--
--   6. cross-product variant
--      select public.create_order_with_items('tx-test-0006','a@b.co','Kaleab','Addis',
--        'chapa','[{"product_id":2,"product_variant_id":1,"quantity":1}]'::jsonb);
--      → P0001 'variant 1 does not belong to product 2'.
--
--   7. telebirr
--      select public.create_order_with_items('tx-test-0007','a@b.co','Kaleab','Addis',
--        'telebirr','[{"product_id":1,"product_variant_id":1,"quantity":1}]'::jsonb,
--        'TB-99887');
--      → payment_status = 'pending_manual', orders.payment_method = 'telebirr',
--         orders.tele_birr_tx_ref = 'TB-99887'.
--
--   8. order_date is no longer unique
--      begin;
--        insert into public.orders (email,full_name,total_price,shipping_address,
--          payment_status,chapa_tx_ref,order_date) values
--          ('a@b.co','A',1,'x','pending','tx-uniq-1',now()),
--          ('a@b.co','A',1,'x','pending','tx-uniq-2',now());
--        select count(*) from public.orders where chapa_tx_ref in ('tx-uniq-1','tx-uniq-2');
--      rollback;  -- → 2, and previously this raised 23505
-- =============================================================================
