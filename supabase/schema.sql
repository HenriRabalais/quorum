-- Quorum schema, following the data model in the team hub.
-- Paste into Supabase → SQL Editor → Run. Safe to run again.
-- Prototype rules: anyone with the app can read everything and add reports.

create extension if not exists pgcrypto;

-- Neighbours. No accounts or passwords: a DNI/NIE passes a format check in the app and only its hash is kept.
create table if not exists citizens (
  id uuid primary key default gen_random_uuid(),
  dni_hash text unique not null,
  display_name text not null,
  created_at timestamptz not null default now()
);

-- A place people want changed. Reports within radius_m of it join it instead of making a duplicate.
create table if not exists spots (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('crossing','bike_lane','lighting','litter','vandalism','fallen_tree','repair','other')),
  lat double precision not null,
  lng double precision not null,
  radius_m int not null default 30,
  threshold int not null default 25,
  status text not null default 'open' check (status in ('open','drafting','sent','seen','scheduled','fixed')),
  created_at timestamptz not null default now()
);

-- One voice on a spot: a photo, a voice note or a text note.
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references spots(id) on delete cascade,
  author_id uuid references citizens(id) on delete set null,
  kind text not null check (kind in ('photo','voice','text')),
  media_url text,     -- photo or voice file in the report-media bucket
  transcript text,    -- voice notes, filled by transcription
  text text,          -- text notes, or a caption on a photo
  lat double precision not null,
  lng double precision not null,
  category text not null,
  created_at timestamptz not null default now()
);

-- The AI-drafted proposal for a spot that hit its threshold.
create table if not exists proposals (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references spots(id) on delete cascade,
  department text,
  title text not null,
  summary text not null,
  asks text[] not null default '{}',
  evidence jsonb not null default '{}'::jsonb,  -- {"voice": n, "photo": n, "text": n}
  status text not null default 'draft' check (status in ('draft','sent')),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- The formal petition letter in Catalan. One proposal per spot.
alter table proposals add column if not exists letter text;
create unique index if not exists proposals_spot_uniq on proposals(spot_id);

create index if not exists reports_spot_idx on reports(spot_id);

-- Spots with their counts: read the map and feed from this.
create or replace view spots_with_counts with (security_invoker = true) as
  select s.*,
    count(r.id)::int as report_count,
    count(r.id) filter (where r.kind = 'voice')::int as voice_count,
    count(r.id) filter (where r.kind = 'photo')::int as photo_count,
    count(r.id) filter (where r.kind = 'text')::int  as text_count,
    max(r.created_at) as last_report_at
  from spots s left join reports r on r.spot_id = s.id
  group by s.id;

-- Distance in metres between two points.
create or replace function distance_m(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns float8 language sql immutable as $$
  select 6371000 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

-- Spots near a point, nearest first: use before capture to offer "join this spot".
create or replace function nearby_spots(p_lat float8, p_lng float8, p_within_m float8 default 30)
returns setof spots_with_counts language sql stable as $$
  select * from spots_with_counts
  where distance_m(lat, lng, p_lat, p_lng) <= greatest(p_within_m, radius_m)
  order by distance_m(lat, lng, p_lat, p_lng)
$$;

-- Add a report: joins the nearest spot of the same category within its radius, or starts a new spot.
-- Returns the report row. Pass p_spot_id to join a specific spot.
create or replace function add_report(
  p_kind text, p_lat float8, p_lng float8, p_category text,
  p_text text default null, p_media_url text default null, p_transcript text default null,
  p_author_id uuid default null, p_spot_id uuid default null, p_title text default null
) returns reports language plpgsql as $$
declare
  v_spot uuid := p_spot_id;
  v_report reports;
begin
  if v_spot is null then
    select id into v_spot from spots
      where category = p_category and distance_m(lat, lng, p_lat, p_lng) <= radius_m
      order by distance_m(lat, lng, p_lat, p_lng) limit 1;
  end if;
  if v_spot is null then
    insert into spots (title, category, lat, lng)
      values (coalesce(p_title, left(coalesce(p_text, p_transcript, 'New spot'), 60)), p_category, p_lat, p_lng)
      returning id into v_spot;
  end if;
  insert into reports (spot_id, author_id, kind, media_url, transcript, text, lat, lng, category)
    values (v_spot, p_author_id, p_kind, p_media_url, p_transcript, p_text, p_lat, p_lng, p_category)
    returning * into v_report;
  return v_report;
end $$;

-- When a spot asking for a change reaches its threshold it moves to drafting, which is the cue to draft the
-- proposal. Repairs go to the city's incident service (IRIS) instead, so they never draft a petition.
create or replace function mark_spot_drafting() returns trigger language plpgsql as $$
begin
  update spots set status = 'drafting'
    where id = new.spot_id and status = 'open'
      and category not in ('lighting', 'litter', 'vandalism', 'fallen_tree', 'repair')
      and (select count(*) from reports where spot_id = new.spot_id) >= threshold;
  return new;
end $$;

drop trigger if exists reports_threshold on reports;
create trigger reports_threshold after insert on reports
  for each row execute function mark_spot_drafting();

-- A repair filed with the city's incident service: the tracking number (codi IRIS) the city gave back.
-- IRIS has no API, so a neighbour files through the city's own channels and adds the number here.
create table if not exists city_tickets (
  spot_id uuid primary key references spots(id) on delete cascade,
  code text not null,
  filed_at timestamptz not null default now()
);

-- Row-level security: open for the prototype.
alter table citizens  enable row level security;
alter table spots     enable row level security;
alter table reports   enable row level security;
alter table proposals enable row level security;
alter table city_tickets enable row level security;

do $$
declare t text;
begin
  foreach t in array array['citizens','spots','reports','proposals','city_tickets'] loop
    execute format('drop policy if exists "prototype read" on %I', t);
    execute format('drop policy if exists "prototype write" on %I', t);
    execute format('drop policy if exists "prototype update" on %I', t);
    execute format('create policy "prototype read" on %I for select using (true)', t);
    execute format('create policy "prototype write" on %I for insert with check (true)', t);
    execute format('create policy "prototype update" on %I for update using (true)', t);
  end loop;
end $$;

-- Puts the demo spot back to 24 of 25: removes voices added after seeding and any proposal.
create or replace function reset_demo() returns void language sql security definer set search_path = public as $$
  delete from reports where spot_id = '10000000-0000-0000-0000-000000000001'
    and created_at > (select created_at from spots where id = '10000000-0000-0000-0000-000000000001');
  delete from proposals where spot_id = '10000000-0000-0000-0000-000000000001';
  update spots set status = 'open' where id = '10000000-0000-0000-0000-000000000001';
$$;

-- Let the app's public key reach the tables, view and functions.
grant usage on schema public to anon, authenticated;
grant select, insert, update on citizens, spots, reports, proposals, city_tickets to anon, authenticated;
grant select on spots_with_counts to anon, authenticated;
grant execute on function distance_m, nearby_spots, add_report, reset_demo to anon, authenticated;

-- Photos and voice notes: a public bucket the app can upload to.
insert into storage.buckets (id, name, public)
  values ('report-media', 'report-media', true)
  on conflict (id) do nothing;

drop policy if exists "upload report media" on storage.objects;
drop policy if exists "read report media"   on storage.objects;
create policy "upload report media" on storage.objects for insert with check (bucket_id = 'report-media');
create policy "read report media"   on storage.objects for select using (bucket_id = 'report-media');

-- Live updates so the progress ring ticks from 24 to 25 on every screen.
do $$ begin
  alter publication supabase_realtime add table spots, reports, proposals;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table city_tickets;
exception when duplicate_object then null; end $$;

-- When a spot moves to drafting, ask the draft-proposal function for its proposal. Runs on the server,
-- so the draft starts whatever screen anyone has open. The key is the app's public key.
create extension if not exists pg_net;
create or replace function request_proposal() returns trigger language plpgsql security definer set search_path = public as $$ begin perform net.http_post(url := 'https://mwsvqcyhisaxxwvwznvm.supabase.co/functions/v1/draft-proposal', headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im13c3ZxY3loaXNheHh3dnd6bnZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzOTkyMzAsImV4cCI6MjExMTk3NTIzMH0.2bih8FjmFFDjK3W5iT4oQUv9jyKE8sC_GJY09HX8MLM'), body := jsonb_build_object('spot_id', new.id), timeout_milliseconds := 120000); return new; end $$;
drop trigger if exists spots_drafting on spots;
create trigger spots_drafting after update of status on spots for each row when (new.status = 'drafting' and old.status is distinct from 'drafting') execute function request_proposal();
