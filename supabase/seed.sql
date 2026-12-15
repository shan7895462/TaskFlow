-- TaskFlow - Seed Data (Super Admin & Intern)
-- Note: In Supabase, users must first exist in auth.users before inserting profiles.
-- Create demo auth users via Supabase Dashboard or Auth API with these UUIDs,
-- or replace the UUIDs below with your created auth.users IDs.

-- Sample Cohorts
insert into public.cohorts (id, name, department, start_date, end_date)
values
  ('11111111-1111-4111-8111-111111111101', 'Winter 2026 Engineering', 'Engineering', '2026-11-01', '2027-02-28'),
  ('11111111-1111-4111-8111-111111111102', 'Winter 2026 Product Design', 'Product & Design', '2026-11-01', '2027-02-28')
on conflict (id) do nothing;

-- Demo Accounts (create these in Supabase Auth first):
-- Super Admin: superadmin@taskflow.app (UUID: 22222222-2222-4222-8222-222222222201)
-- Intern:      intern@taskflow.app     (UUID: 22222222-2222-4222-8222-222222222203)

do $$
begin
  if exists (select 1 from auth.users where id = '22222222-2222-4222-8222-222222222201') then
    insert into public.profiles (id, email, full_name, college, phone, email_verified, role, department, title, cohort_id, start_date, end_date)
    values
      ('22222222-2222-4222-8222-222222222201', 'superadmin@taskflow.app', 'Maya Lin', 'TaskFlow HQ', '+1 415 555 0100', true, 'super_admin', 'Operations', 'Super Administrator', null, null, null),
      ('22222222-2222-4222-8222-222222222203', 'intern@taskflow.app', 'Aarav Patel', 'NIT Trichy', '+91 98765 43210', true, 'intern', 'Engineering', 'Full-Stack Intern', '11111111-1111-4111-8111-111111111101', '2026-11-01', '2027-02-28')
    on conflict (id) do nothing;

    insert into public.tasks (id, title, description, status, priority, cohort_id, assignee_id, created_by, due_date, estimated_hours, tags)
    values
      (
        '33333333-3333-4333-8333-333333333301',
        'Implement OAuth Token Refresh Flow',
        'Add silent refresh interceptor and token expiry unit tests in the mobile auth client.',
        'in_progress',
        'high',
        '11111111-1111-4111-8111-111111111101',
        '22222222-2222-4222-8222-222222222203',
        '22222222-2222-4222-8222-222222222201',
        now() + interval '2 days',
        8,
        array['auth', 'security']
      ),
      (
        '33333333-3333-4333-8333-333333333302',
        'Audit Accessibility Contrast on Onboarding',
        'Verify WCAG AA contrast ratios across all onboarding screens and submit report.',
        'in_review',
        'medium',
        '11111111-1111-4111-8111-111111111101',
        '22222222-2222-4222-8222-222222222203',
        '22222222-2222-4222-8222-222222222201',
        now() + interval '1 day',
        4,
        array['ui', 'a11y']
      ),
      (
        '33333333-3333-4333-8333-333333333303',
        'Set Up CI Workflow for Expo Web Preview',
        'Configure automated preview builds on pull requests with typecheck gate.',
        'completed',
        'medium',
        '11111111-1111-4111-8111-111111111101',
        '22222222-2222-4222-8222-222222222203',
        '22222222-2222-4222-8222-222222222201',
        now() - interval '2 days',
        6,
        array['devops', 'expo']
      )
    on conflict (id) do nothing;
  end if;
end $$;
