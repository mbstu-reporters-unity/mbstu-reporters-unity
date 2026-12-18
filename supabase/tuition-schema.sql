-- MBSTURU: Tutor & Tuition System Schema
-- Existing tables and data are 100% untouched.

create table if not exists public.mbstu_tutors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  department text not null default '',
  session_batch text not null default '',
  student_id text,
  phone text not null default '',
  email text,
  streams text[] not null default '{}',
  subjects text[] not null default '{}',
  classes text[] not null default '{}',
  expected_salary text not null default '',
  current_salary text,
  preferred_area text,
  experience text,
  bio text,
  is_available boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists mbstu_tutors_user_id_unique
  on public.mbstu_tutors (user_id)
  where user_id is not null;

create index if not exists mbstu_tutors_status_idx
  on public.mbstu_tutors (status, created_at desc);

create table if not exists public.mbstu_tuition_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  poster_name text not null default '',
  poster_avatar text,
  poster_department text,
  poster_session text,
  title text not null default '',
  stream text,
  subjects text[] not null default '{}',
  target_class text not null default '',
  salary_offer text not null default '',
  days_per_week text,
  location text,
  contact_phone text not null default '',
  details text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists mbstu_tuition_posts_status_idx
  on public.mbstu_tuition_posts (status, created_at desc);

-- Helper: check if logged-in user is an active (not banned/suspended) student
create or replace function public.is_approved_student()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.approved = true
      and p.user_type = 'student'
  );
$$;

-- Helper: hide posts automatically if admin suspends/bans the student profile
create or replace function public.is_active_tutor_owner(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    target_user_id is null
    or exists (
      select 1
      from public.profiles p
      where p.id = target_user_id
        and p.approved = true
    );
$$;

revoke all on function public.is_approved_student() from public;
revoke all on function public.is_active_tutor_owner(uuid) from public;
grant execute on function public.is_approved_student() to authenticated;
grant execute on function public.is_active_tutor_owner(uuid) to anon, authenticated;

-- RLS: mbstu_tutors
alter table public.mbstu_tutors enable row level security;
grant select on public.mbstu_tutors to anon, authenticated;
grant insert, update, delete on public.mbstu_tutors to authenticated;

drop policy if exists mbstu_tutors_public_read on public.mbstu_tutors;
create policy mbstu_tutors_public_read
  on public.mbstu_tutors
  for select to anon, authenticated
  using (
    (status = 'approved' and public.is_active_tutor_owner(user_id))
    or user_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists mbstu_tutors_student_insert on public.mbstu_tutors;
create policy mbstu_tutors_student_insert
  on public.mbstu_tutors
  for insert to authenticated
  with check (
    (
      user_id = auth.uid()
      and public.is_approved_student()
      and status = 'pending'
    )
    or public.is_admin()
  );

drop policy if exists mbstu_tutors_student_update on public.mbstu_tutors;
create policy mbstu_tutors_student_update
  on public.mbstu_tutors
  for update to authenticated
  using (
    (user_id = auth.uid() and public.is_approved_student())
    or public.is_admin()
  )
  with check (
    (
      user_id = auth.uid()
      and public.is_approved_student()
      and status = 'pending'
    )
    or public.is_admin()
  );

drop policy if exists mbstu_tutors_student_or_admin_delete on public.mbstu_tutors;
create policy mbstu_tutors_student_or_admin_delete
  on public.mbstu_tutors
  for delete to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
  );

-- RLS: mbstu_tuition_posts
alter table public.mbstu_tuition_posts enable row level security;
grant select on public.mbstu_tuition_posts to anon, authenticated;
grant insert, update, delete on public.mbstu_tuition_posts to authenticated;

drop policy if exists mbstu_tuition_posts_public_read on public.mbstu_tuition_posts;
create policy mbstu_tuition_posts_public_read
  on public.mbstu_tuition_posts
  for select to anon, authenticated
  using (
    (status = 'approved' and public.is_active_tutor_owner(user_id))
    or user_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists mbstu_tuition_posts_student_insert on public.mbstu_tuition_posts;
create policy mbstu_tuition_posts_student_insert
  on public.mbstu_tuition_posts
  for insert to authenticated
  with check (
    (
      user_id = auth.uid()
      and public.is_approved_student()
      and status = 'pending'
    )
    or public.is_admin()
  );

drop policy if exists mbstu_tuition_posts_student_update on public.mbstu_tuition_posts;
create policy mbstu_tuition_posts_student_update
  on public.mbstu_tuition_posts
  for update to authenticated
  using (
    (user_id = auth.uid() and public.is_approved_student())
    or public.is_admin()
  )
  with check (
    (
      user_id = auth.uid()
      and public.is_approved_student()
      and status = 'pending'
    )
    or public.is_admin()
  );

drop policy if exists mbstu_tuition_posts_student_or_admin_delete on public.mbstu_tuition_posts;
create policy mbstu_tuition_posts_student_or_admin_delete
  on public.mbstu_tuition_posts
  for delete to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
  );
