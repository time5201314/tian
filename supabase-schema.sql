-- SmartLink V1 cloud schema for Supabase/Postgres.
-- Run this in the Supabase SQL editor after creating a project.

create extension if not exists pgcrypto;

create table if not exists public.merchants (
  merchant_id text primary key,
  name text not null,
  region text not null,
  contact_name text,
  contact_channel text,
  qualification_status text not null default 'submitted',
  cooperation_status text not null default 'prospect',
  commission_type text not null default 'rate',
  commission_value numeric not null default 0,
  fulfillment_sla_days integer,
  after_sales_policy text,
  payment_method text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  product_id text primary key,
  merchant_id text references public.merchants(merchant_id),
  name text not null,
  category text not null,
  short_description text,
  specs jsonb,
  use_cases text[] not null default '{}',
  display_price numeric,
  currency text not null default 'USD',
  stock_status text not null default 'unknown',
  warranty_summary text,
  return_policy_summary text,
  image_urls text[] not null default '{}',
  status text not null default 'draft',
  source_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  customer_id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_type text not null default 'other',
  contact_value text not null,
  region text not null,
  consent_status text not null default 'granted',
  source text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  lead_id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(customer_id),
  product_id text references public.products(product_id),
  name text not null,
  contact_value text not null,
  quantity integer not null default 1,
  use_case text not null,
  budget_range text,
  region text not null,
  notes text,
  consent_status text not null default 'granted',
  status text not null default 'new',
  assigned_merchant_id text references public.merchants(merchant_id),
  owner text,
  next_follow_up_at timestamptz,
  last_contact_at timestamptz,
  loss_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  order_id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(lead_id),
  customer_id uuid references public.customers(customer_id),
  product_id text references public.products(product_id),
  merchant_id text references public.merchants(merchant_id),
  quantity integer not null default 1,
  confirmed_unit_price numeric not null,
  total_amount numeric not null,
  currency text not null default 'USD',
  payment_status text not null default 'unconfirmed',
  fulfillment_status text not null default 'pending',
  tracking_no text,
  after_sales_status text not null default 'none',
  merchant_confirmed_at timestamptz,
  shipped_at timestamptz,
  delivered_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.commissions (
  commission_id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(order_id),
  merchant_id text references public.merchants(merchant_id),
  commission_type text not null default 'rate',
  commission_value numeric not null default 0,
  commission_base numeric not null default 0,
  commission_amount numeric not null default 0,
  currency text not null default 'USD',
  settlement_status text not null default 'pending',
  statement_ref text,
  due_at timestamptz,
  settled_at timestamptz,
  notes text
);

alter table public.merchants enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.leads enable row level security;
alter table public.orders enable row level security;
alter table public.commissions enable row level security;

create policy "public can read published products" on public.products for select using (status = 'published');
create policy "public can read active merchants" on public.merchants for select using (qualification_status = 'verified' and cooperation_status = 'active');
create policy "public can submit leads" on public.leads for insert with check (consent_status = 'granted');

-- The founder workspace uses Supabase Auth. Keep customer contact data out of the public API.
create policy "authenticated can read leads" on public.leads for select to authenticated using (true);
create policy "authenticated can update leads" on public.leads for update to authenticated using (true) with check (true);
create policy "authenticated can read orders" on public.orders for select to authenticated using (true);
create policy "authenticated can update orders" on public.orders for update to authenticated using (true) with check (true);
create policy "authenticated can read commissions" on public.commissions for select to authenticated using (true);

-- RLS policies do not grant SQL privileges by themselves. Keep the anonymous
-- browser role limited to public catalog reads and purchase-lead submission.
grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.merchants to anon, authenticated;
grant insert on public.leads to anon;
grant select, update on public.leads to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.commissions to authenticated;


