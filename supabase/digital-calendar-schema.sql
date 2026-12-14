-- ============================================================================
-- MBSTU Reporters' Unity — Digital Calendar & Islamic Schedule Schema
-- Standalone & safe: does not modify any existing tables or data.
-- ============================================================================

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  title_bn text not null,
  title_en text,
  event_type text not null default 'university_holiday',
  -- university_holiday | class_holiday | university_special | national_day | islamic_day | academic_event
  start_date date not null,
  end_date date not null,
  class_days integer not null default 0,
  office_days integer not null default 0,
  is_moon_dependent boolean not null default false,
  note_bn text,
  note_en text,
  year integer not null default 2026,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_calendar_events_year_start
  on public.calendar_events (year, start_date);

create table if not exists public.calendar_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.calendar_events enable row level security;
alter table public.calendar_settings enable row level security;

grant select on public.calendar_events to anon, authenticated;
grant insert, update, delete on public.calendar_events to authenticated;

grant select on public.calendar_settings to anon, authenticated;
grant insert, update, delete on public.calendar_settings to authenticated;

drop policy if exists "calendar_events_public_read" on public.calendar_events;
create policy "calendar_events_public_read"
  on public.calendar_events
  for select
  using (true);

drop policy if exists "calendar_events_admin_manage" on public.calendar_events;
create policy "calendar_events_admin_manage"
  on public.calendar_events
  for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.approved = true
        and p.role in ('admin', 'moderator')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.approved = true
        and p.role in ('admin', 'moderator')
    )
  );

drop policy if exists "calendar_settings_public_read" on public.calendar_settings;
create policy "calendar_settings_public_read"
  on public.calendar_settings
  for select
  using (true);

drop policy if exists "calendar_settings_admin_manage" on public.calendar_settings;
create policy "calendar_settings_admin_manage"
  on public.calendar_settings
  for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.approved = true
        and p.role in ('admin', 'moderator')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.approved = true
        and p.role in ('admin', 'moderator')
    )
  );

-- ডিফল্ট সেটিংস (অ্যাডমিন প্যানেল ও সাইট সেটিংস থেকে এডিটযোগ্য)
insert into public.calendar_settings (key, value)
values
  ('hijri_offset', '0'),
  ('default_district_id', 'tangail'),
  ('calendar_logo_url', '/logo.png'),
  ('calendar_title_bn', 'MBSTU ডিজিটাল ক্যালেন্ডার'),
  ('calendar_subtitle_bn', 'মাওলানা ভাসানী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়'),
  ('sehri_buffer_min', '3'),
  ('show_ramadan_tab', 'true'),
  ('show_namaz_tab', 'true'),
  ('show_hijri_tab', 'true'),
  ('show_qibla_tab', 'true'),
  ('show_tasbih_tab', 'true'),
  ('show_tracker_tab', 'true')
on conflict (key) do nothing;
