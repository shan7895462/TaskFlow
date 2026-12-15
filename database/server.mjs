import http from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'taskflow.db');
const PORT = Number(process.env.TASKFLOW_DB_PORT ?? 8083);

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
  create table if not exists cohorts (
    id text primary key,
    name text not null,
    department text not null,
    start_date text not null,
    end_date text not null,
    created_at text not null
  );

  create table if not exists profiles (
    id text primary key,
    email text not null unique,
    password text not null default 'demo1234',
    full_name text not null,
    college text not null default '',
    phone text not null default '',
    email_verified integer not null default 0,
    role text not null check (role in ('super_admin', 'intern')),
    department text not null default 'Engineering',
    title text not null default 'Program Intern',
    bio text not null default '',
    cohort_id text,
    start_date text,
    end_date text,
    avatar_url text,
    created_at text not null,
    updated_at text not null
  );

  create table if not exists tasks (
    id text primary key,
    title text not null,
    description text not null default '',
    status text not null default 'todo',
    priority text not null default 'medium',
    cohort_id text,
    assignee_id text not null,
    created_by text not null,
    due_date text not null,
    estimated_hours real not null default 4,
    tags text not null default '[]',
    attachment_url text,
    attachment_name text,
    completed_at text,
    created_at text not null,
    updated_at text not null
  );

  create table if not exists task_submissions (
    id text primary key,
    task_id text not null,
    intern_id text not null,
    summary text not null,
    attachment_url text,
    attachment_name text,
    status text not null default 'pending',
    reviewer_id text,
    review_notes text,
    created_at text not null,
    updated_at text not null
  );

  create table if not exists task_comments (
    id text primary key,
    task_id text not null,
    author_id text not null,
    body text not null,
    created_at text not null
  );

  create table if not exists notifications (
    id text primary key,
    user_id text not null,
    title text not null,
    body text not null,
    type text not null default 'system',
    task_id text,
    is_read integer not null default 0,
    created_at text not null
  );

  create table if not exists email_otps (
    email text primary key,
    otp text not null,
    expires_at integer not null
  );
`);

// Safe column migrations for existing taskflow.db
try { db.exec('alter table tasks add column attachment_url text;'); } catch {}
try { db.exec('alter table tasks add column attachment_name text;'); } catch {}

const makeId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function seedIfEmpty() {
  const count = db.prepare('select count(*) as cnt from profiles').get().cnt;
  if (count > 0) return;

  const now = Date.now();
  const daysFromNow = (days) => new Date(now + days * 86400_000).toISOString();
  const hoursAgo = (hours) => new Date(now - hours * 3600_000).toISOString();

  const insertCohort = db.prepare(
    'insert into cohorts (id, name, department, start_date, end_date, created_at) values (?, ?, ?, ?, ?, ?)'
  );
  insertCohort.run('cohort-eng-26', 'Winter 2026 Engineering', 'Engineering', '2026-11-01', '2027-02-28', hoursAgo(720));
  insertCohort.run('cohort-des-26', 'Winter 2026 Product & Design', 'Product & Design', '2026-11-01', '2027-02-28', hoursAgo(720));

  const insertProfile = db.prepare(`
    insert into profiles (
      id, email, password, full_name, college, phone, email_verified, role,
      department, title, bio, cohort_id, start_date, end_date, avatar_url, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedProfiles = [
    ['user-admin-1', 'superadmin@taskflow.app', 'demo1234', 'Maya Lin', 'TaskFlow HQ', '+1 415 555 0100', 1, 'super_admin', 'Operations', 'Super Administrator', 'Overseeing Winter 2026 intern cohorts, milestone planning, and deliverable reviews.', null, '2026-11-01', '2027-03-31', null, hoursAgo(700), hoursAgo(24)],
    ['user-intern-1', 'intern@taskflow.app', 'demo1234', 'Aarav Patel', 'NIT Trichy', '+91 98765 43210', 1, 'intern', 'Engineering', 'Full-Stack Intern', 'Building mobile auth flows, offline storage, and React Native UI components.', 'cohort-eng-26', '2026-11-01', '2027-02-28', null, hoursAgo(600), hoursAgo(5)],
    ['user-intern-2', 'sofia@taskflow.app', 'demo1234', 'Sofia Alvarez', 'Georgia Tech', '+1 404 555 0142', 1, 'intern', 'Engineering', 'Mobile Engineering Intern', 'Focused on Expo notifications, deep linking, and mobile list performance.', 'cohort-eng-26', '2026-11-01', '2027-02-28', null, hoursAgo(600), hoursAgo(6)],
    ['user-intern-3', 'liam@taskflow.app', 'demo1234', 'Liam O’Connor', 'UC Berkeley', '+1 510 555 0188', 1, 'intern', 'Engineering', 'Backend & Data Intern', 'Working on Supabase Postgres schemas, RLS verification, and query tuning.', 'cohort-eng-26', '2026-11-15', '2027-03-15', null, hoursAgo(590), hoursAgo(9)],
    ['user-intern-4', 'priya@taskflow.app', 'demo1234', 'Priya Nair', 'IIT Madras', '+91 98400 11223', 1, 'intern', 'Product & Design', 'UI/UX Design Intern', 'Designing accessible task cards, milestone states, and review workflows.', 'cohort-des-26', '2026-11-01', '2027-02-28', null, hoursAgo(590), hoursAgo(4)],
    ['user-intern-5', 'noah@taskflow.app', 'demo1234', 'Noah Kim', 'University of Washington', '+1 206 555 0167', 1, 'intern', 'Product & Design', 'Product Analytics Intern', 'Tracking cohort velocity metrics, sprint retros, and intern survey synthesis.', 'cohort-des-26', '2026-11-10', '2027-03-10', null, hoursAgo(580), hoursAgo(10)],
  ];
  for (const p of seedProfiles) insertProfile.run(...p);

  const insertTask = db.prepare(`
    insert into tasks (
      id, title, description, status, priority, cohort_id, assignee_id, created_by,
      due_date, estimated_hours, tags, completed_at, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const seedTasks = [
    ['task-101', 'Implement OAuth Token Refresh Interceptor', 'Add automatic silent refresh before token expiration and cover edge cases with unit tests.', 'in_progress', 'high', 'cohort-eng-26', 'user-intern-1', 'user-admin-1', daysFromNow(2), 8, JSON.stringify(['auth', 'typescript']), null, hoursAgo(72), hoursAgo(4)],
    ['task-102', 'Audit WCAG Contrast on Onboarding Screens', 'Review foreground/background contrast ratios across light cards and teal action buttons.', 'in_review', 'medium', 'cohort-eng-26', 'user-intern-1', 'user-admin-1', daysFromNow(1), 4, JSON.stringify(['accessibility', 'ui']), null, hoursAgo(96), hoursAgo(2)],
    ['task-103', 'Set Up Expo Web Preview Pipeline', 'Configure automated web export checks and TypeScript validation on pull requests.', 'completed', 'medium', 'cohort-eng-26', 'user-intern-1', 'user-admin-1', daysFromNow(-2), 6, JSON.stringify(['devops', 'expo']), hoursAgo(30), hoursAgo(168), hoursAgo(30)],
    ['task-104', 'Build Offline Task Queue Persistence', 'Cache pending task updates locally when network drops and replay cleanly on reconnect.', 'todo', 'urgent', 'cohort-eng-26', 'user-intern-1', 'user-admin-1', daysFromNow(3), 10, JSON.stringify(['offline', 'storage']), null, hoursAgo(20), hoursAgo(20)],
    ['task-105', 'Optimize FlatList Rendering for Task Feed', 'Memoize TaskCard rows and add smooth pull-to-refresh indicators on Android & iOS.', 'completed', 'low', 'cohort-eng-26', 'user-intern-2', 'user-admin-1', daysFromNow(-1), 5, JSON.stringify(['performance', 'mobile']), hoursAgo(14), hoursAgo(120), hoursAgo(14)],
    ['task-106', 'Push Notification Deep Linking Flow', 'Navigate directly to /tasks/[id] when a user taps a task assignment notification.', 'in_review', 'high', 'cohort-eng-26', 'user-intern-2', 'user-admin-1', daysFromNow(1), 6, JSON.stringify(['notifications', 'routing']), null, hoursAgo(80), hoursAgo(3)],
    ['task-107', 'Write Supabase RLS Policy Test Suite', 'Verify Super Admin and Intern boundary rules for task reads, updates, and comments.', 'in_progress', 'high', 'cohort-eng-26', 'user-intern-3', 'user-admin-1', daysFromNow(4), 7, JSON.stringify(['supabase', 'security']), null, hoursAgo(50), hoursAgo(8)],
    ['task-108', 'Database Index Tuning for Activity Feed', 'Benchmark task queries by assignee_id and status under 10k synthetic rows.', 'completed', 'medium', 'cohort-eng-26', 'user-intern-3', 'user-admin-1', daysFromNow(-3), 5, JSON.stringify(['postgres', 'perf']), hoursAgo(52), hoursAgo(190), hoursAgo(52)],
    ['task-109', 'Design Intern Milestone Card Variants', 'Create compact and expanded states for cohort KPI cards and status pills.', 'completed', 'medium', 'cohort-des-26', 'user-intern-4', 'user-admin-1', daysFromNow(-2), 6, JSON.stringify(['figma', 'components']), hoursAgo(22), hoursAgo(140), hoursAgo(22)],
    ['task-110', 'Prototype Review Feedback Drawer', 'Flow for super admins to approve deliverables or request targeted revisions inline.', 'in_progress', 'high', 'cohort-des-26', 'user-intern-4', 'user-admin-1', daysFromNow(2), 5, JSON.stringify(['ux', 'workflow']), null, hoursAgo(36), hoursAgo(7)],
    ['task-111', 'Weekly Cohort Velocity Report Template', 'Define key metrics for weekly sprint retros: on-time rate, review latency, blockers.', 'todo', 'low', 'cohort-des-26', 'user-intern-5', 'user-admin-1', daysFromNow(5), 4, JSON.stringify(['analytics', 'reporting']), null, hoursAgo(16), hoursAgo(16)],
    ['task-112', 'Cohort Mid-Point Survey Synthesis', 'Aggregate feedback from 18 interns and summarize top program improvements.', 'completed', 'medium', 'cohort-des-26', 'user-intern-5', 'user-admin-1', daysFromNow(-4), 6, JSON.stringify(['research', 'cohort']), hoursAgo(75), hoursAgo(200), hoursAgo(75)],
  ];
  for (const t of seedTasks) insertTask.run(...t);

  const insertSub = db.prepare(`
    insert into task_submissions (
      id, task_id, intern_id, summary, attachment_url, attachment_name, status, reviewer_id, review_notes, created_at, updated_at
    ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertSub.run('sub-1', 'task-102', 'user-intern-1', 'Completed full WCAG AA audit across all onboarding & dashboard cards. Updated secondary text contrast to #52627E on #FFFFFF and verified 4.8:1+ ratio.', null, 'wcag-audit-report.pdf', 'pending', null, null, hoursAgo(2), hoursAgo(2));
  insertSub.run('sub-2', 'task-106', 'user-intern-2', 'Implemented Expo Router notification response listener for both cold start and foreground taps.', null, 'deep-link-demo.mp4', 'pending', null, null, hoursAgo(3), hoursAgo(3));
  insertSub.run('sub-3', 'task-103', 'user-intern-1', 'Expo web build & TypeScript gate running cleanly on every PR.', null, 'ci-workflow.yml', 'approved', 'user-admin-1', 'Clean setup and fast build cache. Approved!', hoursAgo(32), hoursAgo(30));

  const insertCmt = db.prepare('insert into task_comments (id, task_id, author_id, body, created_at) values (?, ?, ?, ?, ?)');
  insertCmt.run('cmt-1', 'task-101', 'user-admin-1', 'Make sure concurrent 401 responses share a single in-flight refresh promise.', hoursAgo(18));
  insertCmt.run('cmt-2', 'task-101', 'user-intern-1', 'Good catch — added a mutex promise in the client wrapper and testing race conditions now.', hoursAgo(10));
  insertCmt.run('cmt-3', 'task-102', 'user-intern-1', 'Uploaded the WCAG audit summary for review.', hoursAgo(2));

  const insertNotif = db.prepare('insert into notifications (id, user_id, title, body, type, task_id, is_read, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)');
  insertNotif.run('notif-1', 'user-intern-1', 'New Urgent Task Assigned', 'Maya Lin assigned "Build Offline Task Queue Persistence" due in 3 days.', 'assignment', 'task-104', 0, hoursAgo(20));
  insertNotif.run('notif-2', 'user-intern-1', 'New Comment on OAuth Task', 'Maya Lin commented on "Implement OAuth Token Refresh Interceptor".', 'comment', 'task-101', 0, hoursAgo(18));
  insertNotif.run('notif-3', 'user-admin-1', 'Deliverable Ready for Review', 'Aarav Patel submitted "Audit WCAG Contrast on Onboarding Screens".', 'review', 'task-102', 0, hoursAgo(2));
  insertNotif.run('notif-4', 'user-admin-1', 'Deliverable Ready for Review', 'Sofia Alvarez submitted "Push Notification Deep Linking Flow".', 'review', 'task-106', 0, hoursAgo(3));
}

seedIfEmpty();

function mapProfile(row) {
  if (!row) return null;
  const { password: _pw, ...rest } = row;
  return { ...rest, email_verified: Boolean(row.email_verified) };
}

function mapTask(row) {
  return {
    ...row,
    tags: (() => {
      try {
        return JSON.parse(row.tags || '[]');
      } catch {
        return [];
      }
    })(),
  };
}

function mapNotification(row) {
  return { ...row, is_read: Boolean(row.is_read) };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function slugEmailFromName(name, domain, existingEmails) {
  const base =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .join('.') || 'intern';
  const cleanDomain = domain.trim().replace(/^@+/, '').toLowerCase() || 'taskflow.app';
  let candidate = `${base}@${cleanDomain}`;
  let idx = 2;
  while (existingEmails.has(candidate)) {
    candidate = `${base}${idx}@${cleanDomain}`;
    idx += 1;
  }
  existingEmails.add(candidate);
  return candidate;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      const cnt = db.prepare('select count(*) as cnt from profiles').get().cnt;
      return sendJson(res, 200, { ok: true, db: 'sqlite', path: DB_PATH, accounts: cnt });
    }

    if (req.method === 'GET' && pathname === '/api/dataset') {
      const cohorts = db.prepare('select * from cohorts').all();
      const profiles = db.prepare('select * from profiles order by full_name asc').all().map(mapProfile);
      const tasks = db.prepare('select * from tasks order by updated_at desc').all().map(mapTask);
      const submissions = db.prepare('select * from task_submissions order by created_at desc').all();
      const comments = db.prepare('select * from task_comments order by created_at asc').all();
      const notifications = db.prepare('select * from notifications order by created_at desc').all().map(mapNotification);
      return sendJson(res, 200, { cohorts, profiles, tasks, submissions, comments, notifications });
    }

    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const { email, password } = await readBody(req);
      const normalized = String(email || '').trim().toLowerCase();
      const row = db.prepare('select * from profiles where lower(email) = ?').get(normalized);
      if (!row || !password || String(password).length < 4 || (row.password && row.password !== password)) {
        return sendJson(res, 401, {
          error: 'Invalid credentials. Use superadmin@taskflow.app or intern@taskflow.app with "demo1234" (or your created account password).',
        });
      }
      return sendJson(res, 200, { profile: mapProfile(row) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/otp/send') {
      const body = await readBody(req);
      const normalized = String(body.email || '').trim().toLowerCase();
      const exists = db.prepare('select id from profiles where lower(email) = ?').get(normalized);
      if (exists) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = Date.now() + 10 * 60_000;
      db.prepare('insert or replace into email_otps (email, otp, expires_at) values (?, ?, ?)').run(normalized, otp, expiresAt);
      return sendJson(res, 200, {
        email: normalized,
        demoOtp: otp,
        message: `6-digit verification OTP sent to ${normalized}`,
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/otp/verify') {
      const body = await readBody(req);
      const normalized = String(body.email || '').trim().toLowerCase();
      const otpRow = db.prepare('select * from email_otps where email = ?').get(normalized);
      if (!otpRow || otpRow.otp !== String(body.otp || '').trim()) {
        return sendJson(res, 400, { error: 'Invalid OTP code. Check the code sent to your email.' });
      }
      if (Date.now() > otpRow.expires_at) {
        return sendJson(res, 400, { error: 'This OTP has expired. Please request a new code.' });
      }
      const exists = db.prepare('select id from profiles where lower(email) = ?').get(normalized);
      if (exists) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }

      const nowIso = new Date().toISOString();
      const id = makeId('user');
      const role = body.role === 'super_admin' ? 'super_admin' : 'intern';
      const title = role === 'super_admin' ? 'Super Administrator' : 'Program Intern';
      const cohortRow = db.prepare('select id from cohorts limit 1').get();
      const cohortId = role === 'intern' ? cohortRow?.id ?? null : null;

      db.prepare(`
        insert into profiles (
          id, email, password, full_name, college, phone, email_verified, role,
          department, title, bio, cohort_id, start_date, end_date, avatar_url, created_at, updated_at
        ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        normalized,
        String(body.password || 'demo1234'),
        String(body.full_name || '').trim(),
        String(body.college || '').trim(),
        String(body.phone || '').trim(),
        1,
        role,
        String(body.department || 'Engineering').trim(),
        title,
        String(body.bio || '').trim(),
        cohortId,
        body.start_date ?? null,
        body.end_date ?? null,
        null,
        nowIso,
        nowIso
      );

      db.prepare('delete from email_otps where email = ?').run(normalized);

      const admins = db.prepare("select id from profiles where role = 'super_admin'").all();
      const insNotif = db.prepare(
        'insert into notifications (id, user_id, title, body, type, task_id, is_read, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      for (const a of admins) {
        insNotif.run(
          makeId('notif'),
          a.id,
          `New ${role === 'super_admin' ? 'Super Admin' : 'Intern'} Joined`,
          `${String(body.full_name || '').trim()} (${String(body.college || '').trim()}) verified email & created an account.`,
          'system',
          null,
          0,
          nowIso
        );
      }

      const created = db.prepare('select * from profiles where id = ?').get(id);
      return sendJson(res, 201, { profile: mapProfile(created) });
    }

    if (req.method === 'POST' && pathname === '/api/admin/bulk-users') {
      const body = await readBody(req);
      const names = Array.isArray(body.names) ? body.names.map((n) => String(n).trim()).filter(Boolean) : [];
      if (names.length === 0) {
        return sendJson(res, 400, { error: 'Enter at least one name.' });
      }

      const existingRows = db.prepare('select email from profiles').all();
      const existingEmails = new Set(existingRows.map((r) => String(r.email).toLowerCase()));
      const nowIso = new Date().toISOString();
      const role = body.role === 'super_admin' ? 'super_admin' : 'intern';
      const title = role === 'super_admin' ? 'Super Administrator' : 'Program Intern';
      const cohortRow = db.prepare('select id from cohorts limit 1').get();
      const cohortId = role === 'intern' ? cohortRow?.id ?? null : null;

      const insertStmt = db.prepare(`
        insert into profiles (
          id, email, password, full_name, college, phone, email_verified, role,
          department, title, bio, cohort_id, start_date, end_date, avatar_url, created_at, updated_at
        ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const createdProfiles = [];
      db.exec('BEGIN');
      try {
        for (const name of names) {
          const id = makeId('user');
          const email = slugEmailFromName(name, body.emailDomain || 'taskflow.app', existingEmails);
          insertStmt.run(
            id,
            email,
            String(body.password || 'demo1234'),
            name,
            String(body.college || 'Program Cohort').trim(),
            '',
            1,
            role,
            String(body.department || 'Engineering').trim(),
            title,
            '',
            cohortId,
            body.start_date ?? null,
            body.end_date ?? null,
            null,
            nowIso,
            nowIso
          );
          createdProfiles.push(mapProfile(db.prepare('select * from profiles where id = ?').get(id)));
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      return sendJson(res, 201, { profiles: createdProfiles });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/profiles/')) {
      const id = decodeURIComponent(pathname.replace('/api/profiles/', ''));
      const patch = await readBody(req);
      const existing = db.prepare('select * from profiles where id = ?').get(id);
      if (!existing) return sendJson(res, 404, { error: 'Profile not found.' });

      const allowed = ['full_name', 'college', 'phone', 'department', 'title', 'bio', 'cohort_id', 'start_date', 'end_date'];
      const next = { ...existing };
      for (const k of allowed) {
        if (k in patch) next[k] = patch[k];
      }
      next.updated_at = new Date().toISOString();

      db.prepare(`
        update profiles set
          full_name = ?, college = ?, phone = ?, department = ?, title = ?,
          bio = ?, cohort_id = ?, start_date = ?, end_date = ?, updated_at = ?
        where id = ?
      `).run(
        next.full_name,
        next.college,
        next.phone,
        next.department,
        next.title,
        next.bio,
        next.cohort_id,
        next.start_date,
        next.end_date,
        next.updated_at,
        id
      );

      return sendJson(res, 200, { profile: mapProfile(db.prepare('select * from profiles where id = ?').get(id)) });
    }

    if (req.method === 'POST' && pathname === '/api/tasks/bulk') {
      const { input, assigneeIds, actorId } = await readBody(req);
      if (!Array.isArray(assigneeIds) || assigneeIds.length === 0) {
        return sendJson(res, 400, { error: 'Select at least one intern.' });
      }
      const nowIso = new Date().toISOString();
      const actor = db.prepare('select full_name from profiles where id = ?').get(actorId);
      const insTask = db.prepare(`
        insert into tasks (
          id, title, description, status, priority, cohort_id, assignee_id, created_by,
          due_date, estimated_hours, tags, attachment_url, attachment_name, completed_at, created_at, updated_at
        ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insNotif = db.prepare(
        'insert into notifications (id, user_id, title, body, type, task_id, is_read, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)'
      );
      const created = [];
      db.exec('BEGIN');
      try {
        for (const assigneeId of assigneeIds) {
          const assignee = db.prepare('select cohort_id from profiles where id = ?').get(assigneeId);
          const id = makeId('task');
          insTask.run(
            id,
            String(input.title || '').trim(),
            String(input.description || '').trim(),
            'todo',
            input.priority || 'medium',
            input.cohort_id ?? assignee?.cohort_id ?? null,
            assigneeId,
            actorId,
            input.due_date,
            Number(input.estimated_hours || 4),
            JSON.stringify(input.tags || []),
            input.attachment_uri ?? null,
            input.attachment_name ?? null,
            null,
            nowIso,
            nowIso
          );
          insNotif.run(
            makeId('notif'),
            assigneeId,
            'New Task Assigned',
            `${actor?.full_name ?? 'Super Admin'} assigned "${String(input.title || '').trim()}".`,
            'assignment',
            id,
            0,
            nowIso
          );
          created.push(mapTask(db.prepare('select * from tasks where id = ?').get(id)));
        }
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
      return sendJson(res, 201, { tasks: created });
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/tasks/')) {
      const id = decodeURIComponent(pathname.replace('/api/tasks/', ''));
      const patch = await readBody(req);
      const prev = db.prepare('select * from tasks where id = ?').get(id);
      if (!prev) return sendJson(res, 404, { error: 'Task not found.' });
      const nowIso = new Date().toISOString();
      const nextStatus = patch.status ?? prev.status;
      const completedAt =
        nextStatus === 'completed' ? prev.completed_at ?? nowIso : patch.status ? null : prev.completed_at;
      const tagsStr = patch.tags ? JSON.stringify(patch.tags) : prev.tags;

      db.prepare(`
        update tasks set
          title = ?, description = ?, status = ?, priority = ?, assignee_id = ?,
          due_date = ?, estimated_hours = ?, tags = ?, completed_at = ?, updated_at = ?
        where id = ?
      `).run(
        patch.title ?? prev.title,
        patch.description ?? prev.description,
        nextStatus,
        patch.priority ?? prev.priority,
        patch.assignee_id ?? prev.assignee_id,
        patch.due_date ?? prev.due_date,
        patch.estimated_hours ?? prev.estimated_hours,
        tagsStr,
        completedAt,
        nowIso,
        id
      );

      return sendJson(res, 200, { task: mapTask(db.prepare('select * from tasks where id = ?').get(id)) });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/tasks/')) {
      const id = decodeURIComponent(pathname.replace('/api/tasks/', ''));
      db.prepare('delete from task_submissions where task_id = ?').run(id);
      db.prepare('delete from task_comments where task_id = ?').run(id);
      db.prepare('delete from tasks where id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/submissions') {
      const body = await readBody(req);
      const nowIso = new Date().toISOString();
      const id = makeId('sub');
      db.prepare(`
        insert into task_submissions (
          id, task_id, intern_id, summary, attachment_url, attachment_name, status, reviewer_id, review_notes, created_at, updated_at
        ) values (?, ?, ?, ?, ?, ?, 'pending', null, null, ?, ?)
      `).run(
        id,
        body.task_id,
        body.intern_id,
        String(body.summary || '').trim(),
        body.attachment_uri ?? null,
        body.attachment_name ?? null,
        nowIso,
        nowIso
      );

      const task = db.prepare('select * from tasks where id = ?').get(body.task_id);
      if (task) {
        db.prepare("update tasks set status = 'in_review', updated_at = ? where id = ?").run(nowIso, task.id);
        const intern = db.prepare('select full_name from profiles where id = ?').get(body.intern_id);
        db.prepare(
          'insert into notifications (id, user_id, title, body, type, task_id, is_read, created_at) values (?, ?, ?, ?, ?, ?, 0, ?)'
        ).run(
          makeId('notif'),
          task.created_by,
          'Deliverable Submitted for Review',
          `${intern?.full_name ?? 'An intern'} submitted work on "${task.title}".`,
          'review',
          task.id,
          nowIso
        );
      }
      return sendJson(res, 201, { submission: db.prepare('select * from task_submissions where id = ?').get(id) });
    }

    if (req.method === 'POST' && pathname.endsWith('/review') && pathname.startsWith('/api/submissions/')) {
      const subId = decodeURIComponent(pathname.replace('/api/submissions/', '').replace('/review', ''));
      const body = await readBody(req);
      const nowIso = new Date().toISOString();
      db.prepare(
        'update task_submissions set status = ?, reviewer_id = ?, review_notes = ?, updated_at = ? where id = ?'
      ).run(body.decision, body.reviewer_id, String(body.review_notes || '').trim(), nowIso, subId);

      const task = db.prepare('select * from tasks where id = ?').get(body.task_id);
      if (task) {
        const approved = body.decision === 'approved';
        db.prepare('update tasks set status = ?, completed_at = ?, updated_at = ? where id = ?').run(
          approved ? 'completed' : 'in_progress',
          approved ? nowIso : null,
          nowIso,
          task.id
        );
        db.prepare(
          'insert into notifications (id, user_id, title, body, type, task_id, is_read, created_at) values (?, ?, ?, ?, ?, ?, 0, ?)'
        ).run(
          makeId('notif'),
          task.assignee_id,
          approved ? 'Deliverable Approved' : 'Changes Requested',
          approved
            ? `"${task.title}" was approved and marked completed.`
            : `Revision requested on "${task.title}": ${String(body.review_notes || '').trim()}`,
          'review',
          task.id,
          nowIso
        );
      }
      return sendJson(res, 200, { submission: db.prepare('select * from task_submissions where id = ?').get(subId) });
    }

    if (req.method === 'POST' && pathname === '/api/comments') {
      const body = await readBody(req);
      const nowIso = new Date().toISOString();
      const id = makeId('cmt');
      db.prepare('insert into task_comments (id, task_id, author_id, body, created_at) values (?, ?, ?, ?, ?)').run(
        id,
        body.task_id,
        body.author_id,
        String(body.body || '').trim(),
        nowIso
      );
      return sendJson(res, 201, { comment: db.prepare('select * from task_comments where id = ?').get(id) });
    }

    if (req.method === 'POST' && pathname === '/api/notifications/read-all') {
      const { userId } = await readBody(req);
      db.prepare('update notifications set is_read = 1 where user_id = ?').run(userId);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname.startsWith('/api/notifications/') && pathname.endsWith('/read')) {
      const id = decodeURIComponent(pathname.replace('/api/notifications/', '').replace('/read', ''));
      db.prepare('update notifications set is_read = 1 where id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/reset') {
      db.exec('delete from notifications; delete from task_comments; delete from task_submissions; delete from tasks; delete from profiles; delete from cohorts; delete from email_otps;');
      seedIfEmpty();
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return sendJson(res, 500, { error: err instanceof Error ? err.message : 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`TaskFlow SQLite database server listening on http://localhost:${PORT} (${DB_PATH})`);
});
