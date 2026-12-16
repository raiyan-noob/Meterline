-- Meterline initial schema. Run in the Supabase SQL editor.
-- All access goes through server route handlers using the service role key.
-- RLS is enabled with no policies, so the anon key can read/write nothing.

create extension if not exists pgcrypto;

-- Public, shareable reports. Contains NO personal data by design.
create table if not exists public.reports (
  id               text primary key,                -- short url-safe id, e.g. nanoid(10)
  created_at       timestamptz not null default now(),
  workload         jsonb not null,                  -- validated workload lines
  result           jsonb not null,                  -- engine output (recomputed server-side)
  current_monthly  numeric(14,2) not null,
  optimised_monthly numeric(14,2) not null,
  annual_savings   numeric(14,2) not null,
  pricing_version  text not null,
  engine_version   text not null
);

-- Private lead data. Never joined into public report pages.
create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  report_id     text references public.reports(id) on delete set null,
  email         text not null check (char_length(email) <= 254),
  company       text check (char_length(company) <= 120),
  role          text check (char_length(role) <= 80),
  spend_band    text check (spend_band in ('<1k','1k-10k','10k-50k','50k+')),
  wants_call    boolean not null default false,
  price_alerts  boolean not null default false
);
create index if not exists leads_report_id_idx on public.leads(report_id);

-- Fixed-window rate limiting keyed by "<route>:<ip>".
create table if not exists public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  count        integer not null default 0,
  primary key (key, window_start)
);

-- Daily LLM spend tracking for the hard cap.
create table if not exists public.llm_usage (
  day       date primary key default (now() at time zone 'utc')::date,
  calls     integer not null default 0,
  cost_usd  numeric(10,4) not null default 0
);

alter table public.reports     enable row level security;
alter table public.leads       enable row level security;
alter table public.rate_limits enable row level security;
alter table public.llm_usage   enable row level security;

-- Atomically increment a rate-limit counter; returns true if the request is allowed.
create or replace function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count  int;
begin
  insert into rate_limits (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = rate_limits.count + 1
  returning count into v_count;
  return v_count <= p_limit;
end;
$$;

-- Reserve budget for one LLM call; returns false if it would exceed the daily cap.
create or replace function public.reserve_llm_budget(p_estimated_cost numeric, p_cap numeric)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_cost  numeric;
begin
  insert into llm_usage (day, calls, cost_usd) values (v_today, 0, 0)
  on conflict (day) do nothing;

  update llm_usage
     set calls = calls + 1, cost_usd = cost_usd + p_estimated_cost
   where day = v_today and cost_usd + p_estimated_cost <= p_cap
  returning cost_usd into v_cost;

  return v_cost is not null;
end;
$$;

revoke all on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
revoke all on function public.reserve_llm_budget(numeric, numeric) from public, anon, authenticated;
