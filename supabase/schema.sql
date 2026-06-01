-- ============================================================
--  Steven & Stephanie — Wedding site schema
--  Run this in the Supabase SQL editor.
-- ============================================================

-- ---------- RSVPs ----------
create table if not exists public.rsvps (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null,
  email       text,
  attending   boolean not null,
  party_size  int not null default 1 check (party_size between 1 and 12),
  meal        text,            -- meat | fish | veg | vegan
  song        text,
  message     text,
  lang        text default 'en'
);

-- ---------- Seating ----------
create table if not exists public.tables_config (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null,           -- e.g. "Table 1", "Head Table"
  capacity    int not null default 8,
  position    int not null default 0   -- display order
);

create table if not exists public.seat_assignments (
  id          uuid primary key default gen_random_uuid(),
  rsvp_id     uuid references public.rsvps(id) on delete cascade,
  guest_label text not null,           -- supports +1s that aren't separate rsvp rows
  table_id    uuid references public.tables_config(id) on delete set null,
  position    int not null default 0
);

-- ============================================================
--  Row Level Security
-- ============================================================
alter table public.rsvps           enable row level security;
alter table public.tables_config   enable row level security;
alter table public.seat_assignments enable row level security;

-- Guests (anon) may INSERT an RSVP, but may not read anyone's data.
create policy "anon can insert rsvp"
  on public.rsvps for insert
  to anon
  with check (true);

-- NOTE: Admin read/write is done from the admin page using the
-- service-relevant flow below. For a simple single-couple setup,
-- the admin dashboard authenticates with a Supabase Auth user
-- (you + Stephanie). Grant that authenticated user full access:

create policy "authed full access rsvps"
  on public.rsvps for all
  to authenticated using (true) with check (true);

create policy "authed full access tables"
  on public.tables_config for all
  to authenticated using (true) with check (true);

create policy "authed full access seats"
  on public.seat_assignments for all
  to authenticated using (true) with check (true);

-- ============================================================
--  Guests — master invite list (who we INVITED).
--  Distinct from `rsvps` (who RESPONDED). Populated via the
--  CSV import tool in the admin Guests tab.
-- ============================================================
create table if not exists public.guests (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null,
  email       text,
  party_size  int default 1,
  group_name  text,        -- e.g. "Rodriguez family", "Steven's college friends"
  lang        text default 'en',
  side        text,        -- optional: "bride" | "groom" | "both"
  notes       text
);

alter table public.guests enable row level security;
create policy "authed full access guests"
  on public.guests for all to authenticated using (true) with check (true);

-- ============================================================
--  Site content — per-language copy overrides keyed by dot-path.
--  The public site deep-merges these over the file defaults in
--  src/i18n/translations.js, so the couple can edit nearly all
--  copy from the admin Content tab with no redeploy.
-- ============================================================
create table if not exists public.site_content (
  id          uuid primary key default gen_random_uuid(),
  updated_at  timestamptz not null default now(),
  lang        text not null,    -- en | es | pt
  key         text not null,    -- dot path, e.g. "hero.kicker"
  value       text not null,
  unique (lang, key)
);

alter table public.site_content enable row level security;
-- Public site must READ overrides (anon):
create policy "anyone can read content"
  on public.site_content for select to anon using (true);
-- Couple edits copy (authenticated):
create policy "authed write content"
  on public.site_content for all to authenticated using (true) with check (true);

-- ============================================================
--  Site config — non-translated, single-value settings the
--  couple controls (registry URL, countdown date, photo-share
--  QR + link). Keyed by a reserved string key; value is text.
-- ============================================================
create table if not exists public.site_config (
  id          uuid primary key default gen_random_uuid(),
  updated_at  timestamptz not null default now(),
  key         text not null unique,   -- e.g. "registryUrl", "weddingDate", "photoShareQrUrl", "photoShareUrl"
  value       text
);

alter table public.site_config enable row level security;
-- Public site reads config (anon); couple writes (authenticated):
create policy "anyone can read config"
  on public.site_config for select to anon using (true);
create policy "authed write config"
  on public.site_config for all to authenticated using (true) with check (true);

-- ============================================================
--  Storage bucket for the curated slideshow (admin-uploaded)
-- ============================================================
-- In the Supabase dashboard → Storage, create a PUBLIC bucket
-- named "gallery". Guests only read; you upload via the admin UI
-- (or directly in the dashboard).
