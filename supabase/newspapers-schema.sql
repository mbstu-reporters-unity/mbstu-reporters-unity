-- ============================================================================
-- MBSTU Reporters' Unity — All Newspapers & Tangail Local Newspapers Schema
-- Standalone & safe: does not alter any existing tables.
-- ============================================================================

create table if not exists public.newspapers (
  id uuid primary key default gen_random_uuid(),
  scope text not null default 'all',
  -- 'all' = সকল নিউজপেপার | 'tangail' = টাঙ্গাইল লোকাল নিউজপেপার
  tab_group text not null default 'bengali',
  -- all: 'bengali' | 'english' | 'local' | 'other'
  -- tangail: 'daily' | 'weekly' | 'monthly'
  sub_group text not null default '',
  -- যেমন: 'NATIONAL', 'INTERNATIONAL', 'ঢাকা', 'চট্টগ্রাম', 'TV CHANNELS', 'JOB SITES', 'MAGAZINES'
  name_bn text not null,
  name_en text,
  website_url text not null default '',
  logo_url text not null default '',
  brand_color text not null default '#0b6e7d',
  editor_info text,
  address text,
  phone text,
  email text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_newspapers_scope_tab_sort
  on public.newspapers (scope, tab_group, sort_order);

create table if not exists public.newspaper_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.newspapers enable row level security;
alter table public.newspaper_settings enable row level security;

grant select on public.newspapers to anon, authenticated;
grant insert, update, delete on public.newspapers to authenticated;

grant select on public.newspaper_settings to anon, authenticated;
grant insert, update, delete on public.newspaper_settings to authenticated;

drop policy if exists "newspapers_public_read" on public.newspapers;
create policy "newspapers_public_read"
  on public.newspapers
  for select
  using (true);

drop policy if exists "newspapers_admin_manage" on public.newspapers;
create policy "newspapers_admin_manage"
  on public.newspapers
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

drop policy if exists "newspaper_settings_public_read" on public.newspaper_settings;
create policy "newspaper_settings_public_read"
  on public.newspaper_settings
  for select
  using (true);

drop policy if exists "newspaper_settings_admin_manage" on public.newspaper_settings;
create policy "newspaper_settings_admin_manage"
  on public.newspaper_settings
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

-- ডিফল্ট UI ও ব্যাকগ্রাউন্ড কালার সেটিংস (অ্যাডমিন প্যানেল থেকে পরিবর্তনযোগ্য)
insert into public.newspaper_settings (key, value)
values
  ('all_title_bn', 'সকল নিউজপেপার'),
  ('all_subtitle_bn', 'বাংলাদেশ ও বিশ্বের সকল জনপ্রিয় সংবাদপত্র ও মিডিয়া'),
  ('all_header_bg', '#0b6e7d'),
  ('all_page_bg', '#eef6f7'),
  ('all_dark_bg', '#071a20'),
  ('tangail_title_bn', 'টাঙ্গাইল লোকাল নিউজপেপার'),
  ('tangail_subtitle_bn', 'টাঙ্গাইল জেলা থেকে ঘোষণাপত্রপ্রাপ্ত দৈনিক, সাপ্তাহিক ও মাসিক পত্রিকাসমূহ'),
  ('tangail_header_bg', '#0b6e7d'),
  ('tangail_page_bg', '#eef6f7')
on conflict (key) do nothing;
