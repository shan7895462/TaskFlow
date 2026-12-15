-- TaskFlow ("Plan. Assign. Achieve.") - Supabase Postgres Schema (Super Admin & Intern)
-- Run this file first in your Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Enums
do $$ begin
  create type public.user_role as enum ('super_admin', 'intern');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_status as enum ('todo', 'in_progress', 'in_review', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.submission_status as enum ('pending', 'approved', 'changes_requested');
exception when duplicate_object then null; end $$;

-- 2. Tables
create table if not exists public.cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  department text not null,
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  college text not null default '',
  phone text not null default '',
  email_verified boolean not null default false,
  role public.user_role not null default 'intern',
  department text not null default 'Engineering',
  title text not null default 'Intern',
  bio text not null default '',
  cohort_id uuid references public.cohorts(id) on delete set null,
  start_date date,
  end_date date,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  cohort_id uuid references public.cohorts(id) on delete set null,
  assignee_id uuid not null references public.profiles(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  due_date timestamptz not null,
  estimated_hours numeric(5,1) not null default 4,
  tags text[] not null default '{}',
  attachment_url text,
  attachment_name text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.task_submissions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  intern_id uuid not null references public.profiles(id) on delete cascade,
  summary text not null,
  attachment_url text,
  attachment_name text,
  status public.submission_status not null default 'pending',
  reviewer_id uuid references public.profiles(id) on delete set null,
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  type text not null default 'task',
  task_id uuid references public.tasks(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Indexes
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_tasks_assignee on public.tasks(assignee_id);
create index if not exists idx_tasks_created_by on public.tasks(created_by);
create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_tasks_due_date on public.tasks(due_date);
create index if not exists idx_submissions_task on public.task_submissions(task_id);
create index if not exists idx_comments_task on public.task_comments(task_id);
create index if not exists idx_notifications_user on public.notifications(user_id, is_read);

-- 4. Updated-at Trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

drop trigger if exists trg_submissions_updated_at on public.task_submissions;
create trigger trg_submissions_updated_at
  before update on public.task_submissions
  for each row execute function public.set_updated_at();

-- 5. Auto-create profile when a new Supabase auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id, email, full_name, college, phone, email_verified, role, department, title, bio, start_date, end_date
  )
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'college', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.email_confirmed_at is not null, false),
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'intern'),
    coalesce(new.raw_user_meta_data ->> 'department', 'Engineering'),
    coalesce(new.raw_user_meta_data ->> 'title', 'Intern'),
    coalesce(new.raw_user_meta_data ->> 'bio', ''),
    nullif(new.raw_user_meta_data ->> 'start_date', '')::date,
    nullif(new.raw_user_meta_data ->> 'end_date', '')::date
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. Storage Bucket for Deliverable Uploads
insert into storage.buckets (id, name, public)
values ('task-deliverables', 'task-deliverables', false)
on conflict (id) do nothing;

-- 7. Realtime Publication
alter publication supabase_realtime add table public.profiles;
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.task_comments;
alter publication supabase_realtime add table public.notifications;
