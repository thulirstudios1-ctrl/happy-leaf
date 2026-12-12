-- Diary Saha's Happy Leaf Nursery: initial schema
-- Run in the Supabase SQL Editor. Safe to re-run; it does not alter existing tables.

create table if not exists public.plants (
  id           uuid primary key default gen_random_uuid(),
  plant_code   text not null unique,
  name         text not null,
  tamil_name   text,
  category     text not null,
  price_small  numeric(10,2) not null check (price_small >= 0),
  price_medium numeric(10,2) not null check (price_medium >= 0),
  price_large  numeric(10,2) not null check (price_large >= 0),
  sunlight     text,
  watering     text,
  pet_friendly boolean not null default false,
  stock_qty    integer not null default 0 check (stock_qty >= 0),
  in_stock     boolean not null default true,
  care_tip     text,
  image_url    text
);

create index if not exists plants_category_idx on public.plants (category);

create table if not exists public.orders (
  id                   uuid primary key default gen_random_uuid(),
  order_number         text not null unique,
  customer_name        text not null,
  phone                text not null,
  email                text,
  address              text not null,
  city                 text not null,
  pincode              text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  delivery_type        text not null check (delivery_type in ('local', 'outstation')),
  customer_lat         double precision,
  customer_lng         double precision,
  items_json           jsonb not null,
  subtotal             numeric(10,2) not null check (subtotal >= 0),
  shipping_fee         numeric(10,2) not null default 0 check (shipping_fee >= 0),
  total_amount         numeric(10,2) not null check (total_amount >= 0),
  payment_status       text not null default 'pending'
                       check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  razorpay_order_id    text unique,
  razorpay_payment_id  text unique,
  order_status         text not null default 'placed'
                       check (order_status in ('placed', 'confirmed', 'packed', 'out_for_delivery',
                                               'shipped', 'delivered', 'cancelled')),
  rider_name           text,
  rider_phone          text,
  rider_lat            double precision,
  rider_lng            double precision,
  courier_partner      text,
  courier_awb          text,
  courier_tracking_url text,
  -- 620xxx is always local delivery; every other pincode is outstation.
  constraint orders_delivery_matches_pincode
    check ((delivery_type = 'local') = (pincode like '620%'))
);

-- Row Level Security: the public may read the catalog only.
-- Orders hold personal data and have no public policy, so only the
-- server (service role key, which bypasses RLS) can read or write them.
alter table public.plants enable row level security;
alter table public.orders enable row level security;

drop policy if exists "Public can read plants" on public.plants;
create policy "Public can read plants"
  on public.plants for select
  to anon, authenticated
  using (true);

grant select on public.plants to anon, authenticated;
grant all on public.plants, public.orders to service_role;

-- Step 3: checkout, tracking and admin. Also upgrades tables created by the schema above.
alter table public.orders add column if not exists created_at timestamptz not null default now();
alter table public.orders add column if not exists rider_updated_at timestamptz;

alter table public.orders drop constraint if exists orders_delivery_type_check;
alter table public.orders drop constraint if exists orders_delivery_matches_pincode;
alter table public.orders drop constraint if exists orders_order_status_check;
update public.orders set delivery_type = 'trichy_local' where delivery_type = 'local';
update public.orders set delivery_type = 'outstation_courier' where delivery_type = 'outstation';
alter table public.orders add constraint orders_delivery_type_check
  check (delivery_type in ('trichy_local', 'outstation_courier'));
alter table public.orders add constraint orders_delivery_matches_pincode
  check ((delivery_type = 'trichy_local') = (pincode like '620%'));
alter table public.orders add constraint orders_order_status_check
  check (order_status in ('placed', 'confirmed', 'packed', 'picked_up', 'out_for_delivery',
                          'shipped', 'delivered', 'cancelled'));

create index if not exists orders_phone_idx on public.orders (phone);

-- Marks an order paid and takes its items out of stock, exactly once. An order
-- cancelled before the money arrived is marked paid (to be refunded) but stays
-- cancelled and leaves stock alone.
create or replace function public.confirm_order(p_order_number text, p_payment_id text)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_items jsonb;
  v_status text;
  v_item record;
begin
  update orders
     set payment_status = 'paid',
         order_status = case when order_status = 'cancelled' then order_status else 'confirmed' end,
         razorpay_payment_id = p_payment_id
   where order_number = p_order_number and payment_status in ('pending', 'failed')
  returning items_json, order_status into v_items, v_status;

  if not found then
    return false;
  end if;
  if v_status = 'cancelled' then
    return true;
  end if;

  for v_item in
    select code, sum(qty)::int as qty
      from jsonb_to_recordset(v_items) as x(code text, qty int)
     group by code
     order by code
  loop
    update plants
       set stock_qty = greatest(stock_qty - v_item.qty, 0),
           in_stock = in_stock and stock_qty > v_item.qty
     where plant_code = v_item.code;
  end loop;
  return true;
end;
$$;

revoke execute on function public.confirm_order(text, text) from public, anon, authenticated;
grant execute on function public.confirm_order(text, text) to service_role;
