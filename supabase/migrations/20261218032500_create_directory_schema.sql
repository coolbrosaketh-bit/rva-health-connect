-- RVA Health Connect directory. resources.js in the repo stays the source of truth;
-- scripts/sync-supabase.mjs upserts it here. The public can read, nobody can write via the API.
-- Applied to project rqlcvvpwkelilzkjzedh on 2026-12-18.

create table public.resources (
  id                text primary key check (id ~ '^[a-z0-9-]+$'),
  name              text not null,
  aka               text[] not null default '{}',
  org               text,
  kind              text not null,
  categories        text[] not null check (cardinality(categories) > 0
                      and categories <@ array['medical','mental','dental','rx','food','coverage']),
  cost              text not null check (cost in ('free','sliding','reduced','varies')),
  cost_label        text,
  cost_note         text,
  accepts_uninsured boolean,
  accepts_medicaid  boolean,
  accepts_private   boolean,
  access            text not null check (access in ('in-person','mobile','online','phone','referral')),
  alert             text,
  summary           text not null,
  services          jsonb not null default '[]',
  eligibility       jsonb not null default '[]',
  how_to_start      jsonb not null default '[]',
  bring             jsonb not null default '[]',
  phone             text,
  phones            jsonb not null default '[]',
  sms               text,
  website           text,
  links             jsonb not null default '[]',
  tags              text[] not null default '{}',
  off_map_note      text,
  verification_status text not null check (verification_status in ('confirmed','unconfirmed')),
  verification_checked date not null,
  verification_note text,
  verification_sources jsonb not null default '[]',
  synced_at         timestamptz not null default now(),
  search            tsvector generated always as (
    setweight(to_tsvector('english', coalesce(name,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(kind,'') || ' ' || coalesce(summary,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(services::text,'') || ' ' || coalesce(eligibility::text,'')), 'C')
  ) stored,
  constraint unconfirmed_needs_note check (verification_status = 'confirmed' or verification_note is not null)
);

create table public.locations (
  id          bigint generated always as identity primary key,
  resource_id text not null references public.resources(id) on delete cascade,
  position    int not null,
  label       text,
  street      text,
  city        text,
  zip         text,
  area        text,
  phone       text,
  lat         double precision,
  lng         double precision,
  hours       jsonb not null default '[]',
  notes       text,
  unique (resource_id, position),
  -- every pin must fall inside Greater Richmond (same box the repo tests use, generously)
  constraint richmond_area check (lat is null or (lat between 37.2 and 37.9 and lng between -77.9 and -77.1))
);
create index locations_resource_idx on public.locations(resource_id);
create index resources_search_idx on public.resources using gin(search);
create index resources_categories_idx on public.resources using gin(categories);

create table public.reference_values (
  key        text primary key,
  value      jsonb not null,
  synced_at  timestamptz not null default now()
);

alter table public.resources enable row level security;
alter table public.locations enable row level security;
alter table public.reference_values enable row level security;

create policy "Directory is public" on public.resources for select to anon, authenticated using (true);
create policy "Locations are public" on public.locations for select to anon, authenticated using (true);
create policy "Reference values are public" on public.reference_values for select to anon, authenticated using (true);

revoke insert, update, delete, truncate on public.resources, public.locations, public.reference_values from anon, authenticated;
