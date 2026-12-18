-- MBSTURU: TutorSheba-style UI/UX & Homepage Tuition News Upgrade
-- Safe to run on top of existing tuition-schema.sql (no data loss).

alter table public.mbstu_tutors
  add column if not exists tutor_code text,
  add column if not exists gender text not null default 'Male',
  add column if not exists mediums text[] not null default '{Bangla Medium}',
  add column if not exists tutoring_styles text[] not null default '{Private}',
  add column if not exists preferred_times text[] not null default '{}',
  add column if not exists days_per_week text default '3 Days/Week',
  add column if not exists university_name text not null default 'MBSTU',
  add column if not exists is_mbstu_student boolean not null default true,
  add column if not exists is_featured boolean not null default false,
  add column if not exists district text not null default 'Tangail',
  add column if not exists education_hsc text,
  add column if not exists education_ssc text,
  add column if not exists view_count bigint not null default 0;

alter table public.mbstu_tuition_posts
  add column if not exists job_code text,
  add column if not exists medium text not null default 'Bangla Medium',
  add column if not exists tutor_gender text not null default 'Any',
  add column if not exists tutoring_type text not null default 'Home Tutoring',
  add column if not exists district text not null default 'Tangail',
  add column if not exists student_count text default '1',
  add column if not exists duration text default '1.5 Hours',
  add column if not exists show_on_home boolean not null default false,
  add column if not exists home_image_url text,
  add column if not exists is_mbstu_only boolean not null default false;

create table if not exists public.mbstu_tutor_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  student_name text not null default '',
  phone text not null default '',
  medium text not null default 'Bangla Medium',
  target_class text not null default '',
  district text not null default 'Tangail',
  area text not null default '',
  subjects text[] not null default '{}',
  salary_offer text,
  details text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.mbstu_tutor_contacts (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.mbstu_tutors(id) on delete cascade,
  tutor_name text not null default '',
  sender_name text not null default '',
  sender_phone text not null default '',
  details text,
  status text not null default 'pending' check (status in ('pending', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

-- RLS for mbstu_tutor_requests
alter table public.mbstu_tutor_requests enable row level security;
grant select, insert on public.mbstu_tutor_requests to anon, authenticated;
grant update, delete on public.mbstu_tutor_requests to authenticated;

drop policy if exists mbstu_tutor_requests_insert_any on public.mbstu_tutor_requests;
create policy mbstu_tutor_requests_insert_any
  on public.mbstu_tutor_requests
  for insert to anon, authenticated
  with check (status = 'pending');

drop policy if exists mbstu_tutor_requests_admin_read on public.mbstu_tutor_requests;
create policy mbstu_tutor_requests_admin_read
  on public.mbstu_tutor_requests
  for select to authenticated
  using (public.is_admin() or user_id = auth.uid());

drop policy if exists mbstu_tutor_requests_admin_manage on public.mbstu_tutor_requests;
create policy mbstu_tutor_requests_admin_manage
  on public.mbstu_tutor_requests
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS for mbstu_tutor_contacts
alter table public.mbstu_tutor_contacts enable row level security;
grant insert on public.mbstu_tutor_contacts to anon, authenticated;
grant select, update, delete on public.mbstu_tutor_contacts to authenticated;

drop policy if exists mbstu_tutor_contacts_insert_any on public.mbstu_tutor_contacts;
create policy mbstu_tutor_contacts_insert_any
  on public.mbstu_tutor_contacts
  for insert to anon, authenticated
  with check (status = 'pending');

drop policy if exists mbstu_tutor_contacts_read_owner_or_admin on public.mbstu_tutor_contacts;
create policy mbstu_tutor_contacts_read_owner_or_admin
  on public.mbstu_tutor_contacts
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.mbstu_tutors t
      where t.id = tutor_id and t.user_id = auth.uid()
    )
  );

drop policy if exists mbstu_tutor_contacts_admin_manage on public.mbstu_tutor_contacts;
create policy mbstu_tutor_contacts_admin_manage
  on public.mbstu_tutor_contacts
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
