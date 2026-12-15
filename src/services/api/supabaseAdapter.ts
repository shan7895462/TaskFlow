import { createClient } from '@supabase/supabase-js';

import { env } from '@/config/env';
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
} from '@/services/api/types';
import { getSupabaseClient } from '@/services/supabase';

export const supabaseAdapter: TaskFlowApi = {
  async getSessionProfile(): Promise<Profile | null> {
    const supabase = getSupabaseClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error || !session?.user) return null;

    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (profileError) return null;
    return data as Profile;
  },

  async signInWithEmail(email: string, password: string): Promise<Profile> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      throw new Error(error?.message ?? 'Unable to sign in with Supabase.');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError || !profile) {
      throw new Error(profileError?.message ?? 'Signed in, but profile record is missing.');
    }
    return profile as Profile;
  },

  async sendRegistrationOtp(input: SignUpWithOtpInput): Promise<SendOtpResult> {
    const supabase = getSupabaseClient();
    const normalized = input.email.trim().toLowerCase();

    const { error } = await supabase.auth.signInWithOtp({
      email: normalized,
      options: {
        shouldCreateUser: true,
        data: {
          full_name: input.full_name.trim(),
          college: input.college.trim(),
          phone: input.phone.trim(),
          role: input.role,
          department: input.department.trim(),
          bio: (input.bio ?? '').trim(),
          start_date: input.start_date ?? '',
          end_date: input.end_date ?? '',
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    return {
      email: normalized,
      message: `Verification OTP sent to ${normalized}. Check your inbox.`,
    };
  },

  async verifyRegistrationOtp(input): Promise<Profile> {
    const supabase = getSupabaseClient();
    const normalized = input.email.trim().toLowerCase();

    const { data, error } = await supabase.auth.verifyOtp({
      email: normalized,
      token: input.otp.trim(),
      type: 'email',
    });

    if (error || !data.user) {
      throw new Error(error?.message ?? 'Invalid or expired email OTP.');
    }

    await supabase.auth.updateUser({ password: input.password });

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: data.user.id,
        email: normalized,
        full_name: input.full_name.trim(),
        college: input.college.trim(),
        phone: input.phone.trim(),
        email_verified: true,
        role: input.role,
        department: input.department.trim(),
        title: input.role === 'super_admin' ? 'Super Administrator' : 'Program Intern',
        bio: (input.bio ?? '').trim(),
        start_date: input.start_date ?? null,
        end_date: input.end_date ?? null,
      })
      .select('*')
      .single();

    if (profileError || !profile) {
      throw new Error(profileError?.message ?? 'Verified email, but failed to save profile.');
    }
    return profile as Profile;
  },

  async createAccountByAdmin(input, switchSession = false): Promise<Profile> {
    const supabase = getSupabaseClient();
    const normalized = input.email.trim().toLowerCase();

    const tempClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await tempClient.auth.verifyOtp({
      email: normalized,
      token: input.otp.trim(),
      type: 'email',
    });

    if (error || !data.user) {
      throw new Error(error?.message ?? 'Invalid or expired email OTP.');
    }

    await tempClient.auth.updateUser({ password: input.password });

    const targetClient = switchSession ? supabase : supabase;
    const { data: profile, error: profileError } = await targetClient
      .from('profiles')
      .upsert({
        id: data.user.id,
        email: normalized,
        full_name: input.full_name.trim(),
        college: input.college.trim(),
        phone: input.phone.trim(),
        email_verified: true,
        role: input.role,
        department: input.department.trim(),
        title: input.role === 'super_admin' ? 'Super Administrator' : 'Program Intern',
        bio: (input.bio ?? '').trim(),
        start_date: input.start_date ?? null,
        end_date: input.end_date ?? null,
      })
      .select('*')
      .single();

    if (profileError || !profile) {
      throw new Error(profileError?.message ?? 'Failed to save created user profile.');
    }
    return profile as Profile;
  },

  async createAccountsBulkByNames(input: BulkCreateByNamesInput): Promise<Profile[]> {
    const supabase = getSupabaseClient();
    const tempClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const created: Profile[] = [];
    for (const rawName of input.names) {
      const fullName = rawName.trim();
      if (!fullName) continue;
      const slug =
        fullName
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .split(/\s+/)
          .filter(Boolean)
          .join('.') || 'intern';
      const email = `${slug}@${input.emailDomain.trim().replace(/^@+/, '').toLowerCase()}`;

      const { data, error } = await tempClient.auth.signUp({
        email,
        password: input.password,
        options: {
          data: {
            full_name: fullName,
            college: input.college.trim(),
            phone: '',
            role: input.role,
            department: input.department.trim(),
            start_date: input.start_date,
            end_date: input.end_date,
          },
        },
      });
      if (error || !data.user) {
        throw new Error(error?.message ?? `Failed creating account for ${fullName}`);
      }

      const { data: profile } = await supabase
        .from('profiles')
        .upsert({
          id: data.user.id,
          email,
          full_name: fullName,
          college: input.college.trim(),
          phone: '',
          email_verified: false,
          role: input.role,
          department: input.department.trim(),
          title: input.role === 'super_admin' ? 'Super Administrator' : 'Program Intern',
          bio: '',
          start_date: input.start_date,
          end_date: input.end_date,
        })
        .select('*')
        .single();
      if (profile) created.push(profile as Profile);
    }

    return created;
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },

  async listProfiles(): Promise<Profile[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('full_name', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Profile[];
  },

  async listCohorts(): Promise<Cohort[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('cohorts')
      .select('*')
      .order('start_date', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Cohort[];
  },

  async updateProfile(id, patch): Promise<Profile> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Profile;
  },

  async listTasks(): Promise<Task[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Task[];
  },

  async getTaskById(id: string): Promise<Task | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.from('tasks').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Task | null) ?? null;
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

    const supabase = getSupabaseClient();
    let attachmentUrl: string | null = null;
    if (input.attachment_uri && input.attachment_name) {
      try {
        const response = await fetch(input.attachment_uri);
        const blob = await response.blob();
        const path = `assignments/${actorId}-${Date.now()}-${input.attachment_name}`;
        const { error: uploadError } = await supabase.storage
          .from('task-deliverables')
          .upload(path, blob, {
            contentType: input.attachment_mime ?? 'application/octet-stream',
          });
        if (!uploadError) {
          attachmentUrl = path;
        }
      } catch {
        // Ignore upload error and still create task
      }
    }

    const rows = assigneeIds.map((assigneeId) => ({
      title: input.title.trim(),
      description: input.description.trim(),
      priority: input.priority,
      cohort_id: input.cohort_id ?? null,
      assignee_id: assigneeId,
      created_by: actorId,
      due_date: input.due_date,
      estimated_hours: input.estimated_hours,
      tags: input.tags ?? [],
      attachment_url: attachmentUrl,
      attachment_name: input.attachment_name ?? null,
    }));

    const { data, error } = await supabase.from('tasks').insert(rows).select('*');
    if (error) throw new Error(error.message);

    const createdTasks = (data ?? []) as Task[];
    await supabase.from('notifications').insert(
      createdTasks.map((t) => ({
        user_id: t.assignee_id,
        title: 'New Task Assigned',
        body: `You were assigned "${t.title}".`,
        type: 'assignment',
        task_id: t.id,
      }))
    );

    return createdTasks;
  },

  async updateTask(id: string, patch: UpdateTaskInput): Promise<Task> {
    const supabase = getSupabaseClient();
    const payload: Record<string, unknown> = { ...patch };
    if (patch.status === 'completed') {
      payload.completed_at = new Date().toISOString();
    } else if (patch.status) {
      payload.completed_at = null;
    }

    const { data, error } = await supabase
      .from('tasks')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Task;
  },

  async deleteTask(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listSubmissions(taskId: string): Promise<TaskSubmission[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('task_submissions')
      .select('*')
      .eq('task_id', taskId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as TaskSubmission[];
  },

  async createSubmission(input: CreateSubmissionInput, internId: string): Promise<TaskSubmission> {
    const supabase = getSupabaseClient();
    let attachmentUrl: string | null = null;

    if (input.attachment_uri && input.attachment_name) {
      const response = await fetch(input.attachment_uri);
      const blob = await response.blob();
      const path = `${input.task_id}/${internId}-${Date.now()}-${input.attachment_name}`;
      const { error: uploadError } = await supabase.storage
        .from('task-deliverables')
        .upload(path, blob, {
          contentType: input.attachment_mime ?? 'application/octet-stream',
        });
      if (!uploadError) {
        attachmentUrl = path;
      }
    }

    const { data, error } = await supabase
      .from('task_submissions')
      .insert({
        task_id: input.task_id,
        intern_id: internId,
        summary: input.summary.trim(),
        attachment_url: attachmentUrl,
        attachment_name: input.attachment_name ?? null,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('tasks').update({ status: 'in_review' }).eq('id', input.task_id);
    return data as TaskSubmission;
  },

  async reviewSubmission(input: ReviewSubmissionInput, reviewerId: string): Promise<TaskSubmission> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('task_submissions')
      .update({
        status: input.decision,
        reviewer_id: reviewerId,
        review_notes: input.review_notes.trim(),
      })
      .eq('id', input.submission_id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);

    const approved = input.decision === 'approved';
    await supabase
      .from('tasks')
      .update({
        status: approved ? 'completed' : 'in_progress',
        completed_at: approved ? new Date().toISOString() : null,
      })
      .eq('id', input.task_id);

    return data as TaskSubmission;
  },

  async listComments(taskId: string): Promise<TaskComment[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('task_comments')
      .select('*')
      .eq('task_id', taskId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as TaskComment[];
  },

  async addComment(taskId: string, body: string, authorId: string): Promise<TaskComment> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('task_comments')
      .insert({
        task_id: taskId,
        author_id: authorId,
        body: body.trim(),
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as TaskComment;
  },

  async listNotifications(userId: string): Promise<AppNotification[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as AppNotification[];
  },

  async markNotificationRead(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    if (error) throw new Error(error.message);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  },
};
