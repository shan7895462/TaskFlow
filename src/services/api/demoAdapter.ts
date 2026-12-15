import AsyncStorage from '@react-native-async-storage/async-storage';

import { env } from '@/config/env';
import { createInitialDemoDataset, DEMO_ACCOUNTS, DemoDataset } from '@/data/demoSeed';
import {
  AppNotification,
  BulkCreateByNamesInput,
  Cohort,
  CreateSubmissionInput,
  CreateTaskInput,
  Profile,
  ReviewSubmissionInput,
  SendOtpResult,
  SignUpWithOtpInput,
  Task,
  TaskComment,
  TaskFlowApi,
  TaskSubmission,
  UpdateTaskInput,
  UserRole,
} from '@/services/api/types';
import { triggerLocalNotification } from '@/services/notifications';

const DATASET_KEY = 'taskflow:demo:dataset:v4';
const SESSION_KEY = 'taskflow:demo:session:v4';
const OTP_KEY = 'taskflow:demo:otps:v4';

interface StoredOtp {
  otp: string;
  expiresAt: number;
}

class ApiHttpError extends Error {}

async function tryLocalDb<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!env.localDbUrl) return null;
  let res: Response;
  try {
    res = await fetch(`${env.localDbUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    // Local SQLite server unreachable -> gracefully fall back to AsyncStorage
    return null;
  }

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new ApiHttpError(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function slugEmailFromName(name: string, domain: string, existingEmails: Set<string>): string {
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

async function loadDataset(): Promise<DemoDataset> {
  const remote = await tryLocalDb<DemoDataset>('/api/dataset');
  if (remote) {
    await AsyncStorage.setItem(DATASET_KEY, JSON.stringify(remote));
    return remote;
  }

  const raw = await AsyncStorage.getItem(DATASET_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as DemoDataset;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  const initial = createInitialDemoDataset();
  await AsyncStorage.setItem(DATASET_KEY, JSON.stringify(initial));
  return initial;
}

async function saveDataset(dataset: DemoDataset): Promise<void> {
  await AsyncStorage.setItem(DATASET_KEY, JSON.stringify(dataset));
}

async function loadOtpMap(): Promise<Record<string, StoredOtp>> {
  const raw = await AsyncStorage.getItem(OTP_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, StoredOtp>;
  } catch {
    return {};
  }
}

async function saveOtpMap(map: Record<string, StoredOtp>): Promise<void> {
  await AsyncStorage.setItem(OTP_KEY, JSON.stringify(map));
}

async function createProfileFromVerifiedInput(
  input: SignUpWithOtpInput & { otp: string }
): Promise<Profile> {
  const remote = await tryLocalDb<{ profile: Profile }>('/api/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  if (remote) {
    return remote.profile;
  }

  const normalized = input.email.trim().toLowerCase();
  const otpMap = await loadOtpMap();
  const record = otpMap[normalized];

  if (!record || record.otp !== input.otp.trim()) {
    throw new Error('Invalid OTP code. Check the code sent to your email and try again.');
  }
  if (Date.now() > record.expiresAt) {
    throw new Error('This OTP has expired. Please request a new code.');
  }

  const db = await loadDataset();
  if (db.profiles.some((p) => p.email.toLowerCase() === normalized)) {
    throw new Error('An account with this email already exists.');
  }

  const nowIso = new Date().toISOString();
  const newProfile: Profile = {
    id: makeId('user'),
    email: normalized,
    full_name: input.full_name.trim(),
    college: input.college.trim(),
    phone: input.phone.trim(),
    email_verified: true,
    role: input.role,
    department: input.department.trim() || 'Engineering',
    title: input.role === 'super_admin' ? 'Super Administrator' : 'Program Intern',
    bio: (input.bio ?? '').trim(),
    cohort_id: input.role === 'intern' ? db.cohorts[0]?.id ?? null : null,
    start_date: input.start_date ?? null,
    end_date: input.end_date ?? null,
    avatar_url: null,
    created_at: nowIso,
    updated_at: nowIso,
  };

  db.profiles.push(newProfile);

  db.profiles
    .filter((p) => p.role === 'super_admin')
    .forEach((admin) => {
      db.notifications.unshift({
        id: makeId('notif'),
        user_id: admin.id,
        title: `New ${newProfile.role === 'super_admin' ? 'Super Admin' : 'Intern'} Joined`,
        body: `${newProfile.full_name} (${newProfile.college}) verified email & created an account.`,
        type: 'system',
        task_id: null,
        is_read: false,
        created_at: nowIso,
      });
    });

  await saveDataset(db);

  delete otpMap[normalized];
  await saveOtpMap(otpMap);

  return newProfile;
}

export const demoAdapter: TaskFlowApi = {
  async getSessionProfile(): Promise<Profile | null> {
    const userId = await AsyncStorage.getItem(SESSION_KEY);
    if (!userId) return null;
    const db = await loadDataset();
    return db.profiles.find((p) => p.id === userId) ?? null;
  },

  async signInWithEmail(email: string, password: string): Promise<Profile> {
    const remote = await tryLocalDb<{ profile: Profile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (remote) {
      await AsyncStorage.setItem(SESSION_KEY, remote.profile.id);
      return remote.profile;
    }

    const normalized = email.trim().toLowerCase();
    const db = await loadDataset();
    const profile = db.profiles.find((p) => p.email.toLowerCase() === normalized);
    if (!profile || password.length < 4) {
      throw new Error(
        'Invalid credentials. Use superadmin@taskflow.app or intern@taskflow.app with "demo1234".'
      );
    }
    await AsyncStorage.setItem(SESSION_KEY, profile.id);
    return profile;
  },

  async signInDemoRole(role: UserRole): Promise<Profile> {
    const target = DEMO_ACCOUNTS[role];
    const db = await loadDataset();
    const profile =
      db.profiles.find((p) => p.id === target.id) ?? db.profiles.find((p) => p.role === role);
    if (!profile) {
      throw new Error(`Demo profile for role "${role}" was not found.`);
    }
    await AsyncStorage.setItem(SESSION_KEY, profile.id);
    return profile;
  },

  async sendRegistrationOtp(input: SignUpWithOtpInput): Promise<SendOtpResult> {
    const remote = await tryLocalDb<SendOtpResult>('/api/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (remote) {
      await triggerLocalNotification('TaskFlow Email OTP', `Your verification code is ${remote.demoOtp}`);
      return remote;
    }

    const normalized = input.email.trim().toLowerCase();
    const db = await loadDataset();
    if (db.profiles.some((p) => p.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email already exists.');
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpMap = await loadOtpMap();
    otpMap[normalized] = {
      otp,
      expiresAt: Date.now() + 10 * 60_000,
    };
    await saveOtpMap(otpMap);

    await triggerLocalNotification('TaskFlow Email OTP', `Your verification code is ${otp}`);

    return {
      email: normalized,
      demoOtp: otp,
      message: `6-digit verification OTP sent to ${normalized}`,
    };
  },

  async verifyRegistrationOtp(input): Promise<Profile> {
    const profile = await createProfileFromVerifiedInput(input);
    await AsyncStorage.setItem(SESSION_KEY, profile.id);
    return profile;
  },

  async createAccountByAdmin(input, switchSession = false): Promise<Profile> {
    const profile = await createProfileFromVerifiedInput(input);
    if (switchSession) {
      await AsyncStorage.setItem(SESSION_KEY, profile.id);
    }
    return profile;
  },

  async createAccountsBulkByNames(input: BulkCreateByNamesInput): Promise<Profile[]> {
    const remote = await tryLocalDb<{ profiles: Profile[] }>('/api/admin/bulk-users', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (remote) {
      return remote.profiles;
    }

    const db = await loadDataset();
    const existingEmails = new Set(db.profiles.map((p) => p.email.toLowerCase()));
    const nowIso = new Date().toISOString();
    const created: Profile[] = [];

    for (const rawName of input.names) {
      const fullName = rawName.trim();
      if (!fullName) continue;
      const email = slugEmailFromName(fullName, input.emailDomain, existingEmails);
      const profile: Profile = {
        id: makeId('user'),
        email,
        full_name: fullName,
        college: input.college.trim(),
        phone: '',
        email_verified: true,
        role: input.role,
        department: input.department.trim() || 'Engineering',
        title: input.role === 'super_admin' ? 'Super Administrator' : 'Program Intern',
        bio: '',
        cohort_id: input.role === 'intern' ? db.cohorts[0]?.id ?? null : null,
        start_date: input.start_date,
        end_date: input.end_date,
        avatar_url: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      db.profiles.push(profile);
      created.push(profile);
    }

    await saveDataset(db);
    return created;
  },

  async signOut(): Promise<void> {
    await AsyncStorage.removeItem(SESSION_KEY);
  },

  async listProfiles(): Promise<Profile[]> {
    const db = await loadDataset();
    return [...db.profiles].sort((a, b) => a.full_name.localeCompare(b.full_name));
  },

  async listCohorts(): Promise<Cohort[]> {
    const db = await loadDataset();
    return [...db.cohorts];
  },

  async updateProfile(id, patch): Promise<Profile> {
    const remote = await tryLocalDb<{ profile: Profile }>(`/api/profiles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (remote) {
      return remote.profile;
    }

    const db = await loadDataset();
    const idx = db.profiles.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Profile not found.');
    const updated: Profile = {
      ...db.profiles[idx],
      ...patch,
      updated_at: new Date().toISOString(),
    };
    db.profiles[idx] = updated;
    await saveDataset(db);
    return updated;
  },

  async listTasks(): Promise<Task[]> {
    const db = await loadDataset();
    return [...db.tasks].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  },

  async getTaskById(id: string): Promise<Task | null> {
    const db = await loadDataset();
    return db.tasks.find((t) => t.id === id) ?? null;
  },

  async createTask(input: CreateTaskInput, actorId: string): Promise<Task> {
    const [created] = await this.createTasksBulk(
      {
        title: input.title,
        description: input.description,
        priority: input.priority,
        cohort_id: input.cohort_id,
        due_date: input.due_date,
        estimated_hours: input.estimated_hours,
        tags: input.tags,
      },
      [input.assignee_id],
      actorId
    );
    return created;
  },

  async createTasksBulk(
    input: Omit<CreateTaskInput, 'assignee_id'>,
    assigneeIds: string[],
    actorId: string
  ): Promise<Task[]> {
    if (assigneeIds.length === 0) {
      throw new Error('Select at least one intern to assign this task.');
    }

    const remote = await tryLocalDb<{ tasks: Task[] }>('/api/tasks/bulk', {
      method: 'POST',
      body: JSON.stringify({ input, assigneeIds, actorId }),
    });
    if (remote) {
      await triggerLocalNotification(
        'Tasks Assigned',
        `Assigned "${input.title.trim()}" to ${remote.tasks.length} intern(s).`
      );
      return remote.tasks;
    }

    const db = await loadDataset();
    const nowIso = new Date().toISOString();
    const actor = db.profiles.find((p) => p.id === actorId);
    const createdTasks: Task[] = [];

    for (const assigneeId of assigneeIds) {
      const assignee = db.profiles.find((p) => p.id === assigneeId);
      const task: Task = {
        id: makeId('task'),
        title: input.title.trim(),
        description: input.description.trim(),
        status: 'todo',
        priority: input.priority,
        cohort_id: input.cohort_id ?? assignee?.cohort_id ?? db.cohorts[0]?.id ?? null,
        assignee_id: assigneeId,
        created_by: actorId,
        due_date: input.due_date,
        estimated_hours: input.estimated_hours,
        tags: input.tags ?? [],
        attachment_url: input.attachment_uri ?? null,
        attachment_name: input.attachment_name ?? null,
        completed_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      db.tasks.unshift(task);
      createdTasks.push(task);

      const notif: AppNotification = {
        id: makeId('notif'),
        user_id: assigneeId,
        title: 'New Task Assigned',
        body: `${actor?.full_name ?? 'Super Admin'} assigned "${task.title}".`,
        type: 'assignment',
        task_id: task.id,
        is_read: false,
        created_at: nowIso,
      };
      db.notifications.unshift(notif);
    }

    await saveDataset(db);
    await triggerLocalNotification(
      'Tasks Assigned',
      `Assigned "${input.title.trim()}" to ${createdTasks.length} intern(s).`
    );

    return createdTasks;
  },

  async updateTask(id: string, patch: UpdateTaskInput): Promise<Task> {
    const remote = await tryLocalDb<{ task: Task }>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (remote) {
      return remote.task;
    }

    const db = await loadDataset();
    const idx = db.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Task not found.');
    const prev = db.tasks[idx];
    const nowIso = new Date().toISOString();
    const nextStatus = patch.status ?? prev.status;

    const updated: Task = {
      ...prev,
      ...patch,
      completed_at:
        nextStatus === 'completed'
          ? prev.completed_at ?? nowIso
          : patch.status
            ? null
            : prev.completed_at,
      updated_at: nowIso,
    };
    db.tasks[idx] = updated;
    await saveDataset(db);
    return updated;
  },

  async deleteTask(id: string): Promise<void> {
    const remote = await tryLocalDb<{ ok: boolean }>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (remote) return;

    const db = await loadDataset();
    db.tasks = db.tasks.filter((t) => t.id !== id);
    db.submissions = db.submissions.filter((s) => s.task_id !== id);
    db.comments = db.comments.filter((c) => c.task_id !== id);
    await saveDataset(db);
  },

  async listSubmissions(taskId: string): Promise<TaskSubmission[]> {
    const db = await loadDataset();
    return db.submissions
      .filter((s) => s.task_id === taskId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async createSubmission(input: CreateSubmissionInput, internId: string): Promise<TaskSubmission> {
    const remote = await tryLocalDb<{ submission: TaskSubmission }>('/api/submissions', {
      method: 'POST',
      body: JSON.stringify({ ...input, intern_id: internId }),
    });
    if (remote) return remote.submission;

    const db = await loadDataset();
    const nowIso = new Date().toISOString();
    const submission: TaskSubmission = {
      id: makeId('sub'),
      task_id: input.task_id,
      intern_id: internId,
      summary: input.summary.trim(),
      attachment_url: input.attachment_uri ?? null,
      attachment_name: input.attachment_name ?? null,
      status: 'pending',
      reviewer_id: null,
      review_notes: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    db.submissions.unshift(submission);

    const taskIdx = db.tasks.findIndex((t) => t.id === input.task_id);
    if (taskIdx !== -1) {
      const task = db.tasks[taskIdx];
      db.tasks[taskIdx] = {
        ...task,
        status: 'in_review',
        updated_at: nowIso,
      };
      const intern = db.profiles.find((p) => p.id === internId);
      const notif: AppNotification = {
        id: makeId('notif'),
        user_id: task.created_by,
        title: 'Deliverable Submitted for Review',
        body: `${intern?.full_name ?? 'An intern'} submitted work on "${task.title}".`,
        type: 'review',
        task_id: task.id,
        is_read: false,
        created_at: nowIso,
      };
      db.notifications.unshift(notif);
      await triggerLocalNotification(notif.title, notif.body);
    }

    await saveDataset(db);
    return submission;
  },

  async reviewSubmission(input: ReviewSubmissionInput, reviewerId: string): Promise<TaskSubmission> {
    const remote = await tryLocalDb<{ submission: TaskSubmission }>(
      `/api/submissions/${encodeURIComponent(input.submission_id)}/review`,
      {
        method: 'POST',
        body: JSON.stringify({ ...input, reviewer_id: reviewerId }),
      }
    );
    if (remote) return remote.submission;

    const db = await loadDataset();
    const nowIso = new Date().toISOString();
    const subIdx = db.submissions.findIndex((s) => s.id === input.submission_id);
    if (subIdx === -1) throw new Error('Submission not found.');

    const updatedSub: TaskSubmission = {
      ...db.submissions[subIdx],
      status: input.decision,
      reviewer_id: reviewerId,
      review_notes: input.review_notes.trim(),
      updated_at: nowIso,
    };
    db.submissions[subIdx] = updatedSub;

    const taskIdx = db.tasks.findIndex((t) => t.id === input.task_id);
    if (taskIdx !== -1) {
      const task = db.tasks[taskIdx];
      const approved = input.decision === 'approved';
      db.tasks[taskIdx] = {
        ...task,
        status: approved ? 'completed' : 'in_progress',
        completed_at: approved ? nowIso : null,
        updated_at: nowIso,
      };
      const notif: AppNotification = {
        id: makeId('notif'),
        user_id: task.assignee_id,
        title: approved ? 'Deliverable Approved' : 'Changes Requested',
        body: approved
          ? `"${task.title}" was approved and marked completed.`
          : `Revision requested on "${task.title}": ${input.review_notes.trim()}`,
        type: 'review',
        task_id: task.id,
        is_read: false,
        created_at: nowIso,
      };
      db.notifications.unshift(notif);
      await triggerLocalNotification(notif.title, notif.body);
    }

    await saveDataset(db);
    return updatedSub;
  },

  async listComments(taskId: string): Promise<TaskComment[]> {
    const db = await loadDataset();
    return db.comments
      .filter((c) => c.task_id === taskId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  },

  async addComment(taskId: string, body: string, authorId: string): Promise<TaskComment> {
    const remote = await tryLocalDb<{ comment: TaskComment }>('/api/comments', {
      method: 'POST',
      body: JSON.stringify({ task_id: taskId, body, author_id: authorId }),
    });
    if (remote) return remote.comment;

    const db = await loadDataset();
    const nowIso = new Date().toISOString();
    const comment: TaskComment = {
      id: makeId('cmt'),
      task_id: taskId,
      author_id: authorId,
      body: body.trim(),
      created_at: nowIso,
    };
    db.comments.push(comment);

    const task = db.tasks.find((t) => t.id === taskId);
    const author = db.profiles.find((p) => p.id === authorId);
    if (task) {
      const targetUserId = authorId === task.assignee_id ? task.created_by : task.assignee_id;
      db.notifications.unshift({
        id: makeId('notif'),
        user_id: targetUserId,
        title: 'New Task Comment',
        body: `${author?.full_name ?? 'Teammate'} commented on "${task.title}".`,
        type: 'comment',
        task_id: task.id,
        is_read: false,
        created_at: nowIso,
      });
    }

    await saveDataset(db);
    return comment;
  },

  async listNotifications(userId: string): Promise<AppNotification[]> {
    const db = await loadDataset();
    return db.notifications
      .filter((n) => n.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async markNotificationRead(id: string): Promise<void> {
    const remote = await tryLocalDb<{ ok: boolean }>(
      `/api/notifications/${encodeURIComponent(id)}/read`,
      { method: 'POST' }
    );
    if (remote) return;

    const db = await loadDataset();
    db.notifications = db.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n));
    await saveDataset(db);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    const remote = await tryLocalDb<{ ok: boolean }>('/api/notifications/read-all', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    if (remote) return;

    const db = await loadDataset();
    db.notifications = db.notifications.map((n) =>
      n.user_id === userId ? { ...n, is_read: true } : n
    );
    await saveDataset(db);
  },

  async resetDemoData(): Promise<void> {
    await tryLocalDb<{ ok: boolean }>('/api/reset', { method: 'POST' });
    const initial = createInitialDemoDataset();
    await saveDataset(initial);
  },
};
