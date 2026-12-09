-- DRMHUS ORGNLS. — orders table for Paystack webhook persistence.
-- Run this once in Supabase: Dashboard → SQL Editor → New query.

create table if not exists public.orders (
  id           text primary key,
  reference    text unique not null,
  email        text,
  name         text,
  amount       bigint not null default 0,          -- kobo
  currency     text not null default 'NGN',
  status       text not null default 'success',
  paid_at      timestamptz,
  items        jsonb,
  created_at   timestamptz not null default now()
);

-- The webhook writes using the service-role key, which bypasses RLS.
-- Keep RLS enabled so the public (anon) key can never read orders directly.
alter table public.orders enable row level security;

create index if not exists orders_reference_idx on public.orders (reference);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- Website settings (single row) — hero images, tagline, store info.
create table if not exists public.site_settings (
  id         integer primary key default 1 check (id = 1),
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id, data) values (1, '{}'::jsonb)
on conflict (id) do nothing;

alter table public.site_settings enable row level security;