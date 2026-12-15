-- TaskFlow - Row Level Security (RLS) Policies (Super Admin & Intern)
-- Run this file after schema.sql.

-- Helper to fetch current user's role without recursive RLS evaluation
create or replace function public.get_my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Enable RLS on all tables
alter table public.cohorts enable row level security;
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.task_submissions enable row level security;
alter table public.task_comments enable row level security;
alter table public.notifications enable row level security;

-- COHORTS
create policy "Cohorts viewable by authenticated users"
  on public.cohorts for select
  to authenticated
  using (true);

create policy "Super admins manage cohorts"
  on public.cohorts for all
  to authenticated
  using (public.get_my_role() = 'super_admin')
  with check (public.get_my_role() = 'super_admin');

-- PROFILES
create policy "Profiles viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Super admins manage all profiles"
  on public.profiles for all
  to authenticated
  using (public.get_my_role() = 'super_admin')
  with check (public.get_my_role() = 'super_admin');

-- TASKS
create policy "Super admins view all tasks"
  on public.tasks for select
  to authenticated
  using (public.get_my_role() = 'super_admin');

create policy "Interns view own tasks"
  on public.tasks for select
  to authenticated
  using (assignee_id = auth.uid());

create policy "Super admins can create tasks"
  on public.tasks for insert
  to authenticated
  with check (public.get_my_role() = 'super_admin');

create policy "Super admins can update all tasks"
  on public.tasks for update
  to authenticated
  using (public.get_my_role() = 'super_admin')
  with check (public.get_my_role() = 'super_admin');

create policy "Interns can update own task progress"
  on public.tasks for update
  to authenticated
  using (assignee_id = auth.uid())
  with check (assignee_id = auth.uid());

create policy "Super admins can delete tasks"
  on public.tasks for delete
  to authenticated
  using (public.get_my_role() = 'super_admin');

-- TASK SUBMISSIONS
create policy "Participants can view task submissions"
  on public.task_submissions for select
  to authenticated
  using (public.get_my_role() = 'super_admin' or intern_id = auth.uid());

create policy "Interns can submit deliverables for own tasks"
  on public.task_submissions for insert
  to authenticated
  with check (
    intern_id = auth.uid()
    and exists (
      select 1 from public.tasks t
      where t.id = task_id and t.assignee_id = auth.uid()
    )
  );

create policy "Super admins can review submissions"
  on public.task_submissions for update
  to authenticated
  using (public.get_my_role() = 'super_admin');

-- TASK COMMENTS
create policy "Task participants can view comments"
  on public.task_comments for select
  to authenticated
  using (
    public.get_my_role() = 'super_admin'
    or exists (
      select 1 from public.tasks t
      where t.id = task_id and t.assignee_id = auth.uid()
    )
  );

create policy "Task participants can post comments"
  on public.task_comments for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and (
      public.get_my_role() = 'super_admin'
      or exists (
        select 1 from public.tasks t
        where t.id = task_id and t.assignee_id = auth.uid()
      )
    )
  );

-- NOTIFICATIONS
create policy "Users view own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users update own notifications"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Authenticated users can create notifications"
  on public.notifications for insert
  to authenticated
  with check (true);

-- STORAGE POLICIES (task-deliverables)
create policy "Authenticated users upload deliverables"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'task-deliverables');

create policy "Authenticated users read deliverables"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'task-deliverables');
