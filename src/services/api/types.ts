export type UserRole = 'super_admin' | 'intern';

export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'completed';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type SubmissionStatus = 'pending' | 'approved' | 'changes_requested';

export interface Cohort {
  id: string;
  name: string;
  department: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  college: string;
  phone: string;
  email_verified: boolean;
  role: UserRole;
  department: string;
  title: string;
  bio: string;
  cohort_id: string | null;
  start_date: string | null;
  end_date: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  cohort_id: string | null;
  assignee_id: string;
  created_by: string;
  due_date: string;
  estimated_hours: number;
  tags: string[];
  attachment_url?: string | null;
  attachment_name?: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskSubmission {
  id: string;
  task_id: string;
  intern_id: string;
  summary: string;
  attachment_url: string | null;
  attachment_name: string | null;
  status: SubmissionStatus;
  reviewer_id: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: 'assignment' | 'review' | 'comment' | 'deadline' | 'system';
  task_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  priority: TaskPriority;
  assignee_id: string;
  cohort_id?: string | null;
  due_date: string;
  estimated_hours: number;
  tags?: string[];
  attachment_name?: string | null;
  attachment_uri?: string | null;
  attachment_mime?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string;
  due_date?: string;
  estimated_hours?: number;
  tags?: string[];
}

export interface CreateSubmissionInput {
  task_id: string;
  summary: string;
  attachment_name?: string | null;
  attachment_uri?: string | null;
  attachment_mime?: string | null;
}

export interface ReviewSubmissionInput {
  submission_id: string;
  task_id: string;
  decision: 'approved' | 'changes_requested';
  review_notes: string;
}

export interface SignUpWithOtpInput {
  email: string;
  password: string;
  full_name: string;
  college: string;
  phone: string;
  role: UserRole;
  department: string;
  bio?: string;
  start_date?: string | null;
  end_date?: string | null;
}

export interface BulkCreateByNamesInput {
  names: string[];
  role: UserRole;
  college: string;
  department: string;
  emailDomain: string;
  password: string;
  start_date: string;
  end_date: string;
}

export interface SendOtpResult {
  email: string;
  /** Returned only in Demo/Local DB Mode so the user can inspect the simulated email OTP */
  demoOtp?: string;
  message: string;
}

export interface TaskFlowApi {
  // Auth & OTP Account Creation
  getSessionProfile(): Promise<Profile | null>;
  signInWithEmail(email: string, password: string): Promise<Profile>;
  signInDemoRole?(role: UserRole): Promise<Profile>;
  sendRegistrationOtp(input: SignUpWithOtpInput): Promise<SendOtpResult>;
  verifyRegistrationOtp(input: SignUpWithOtpInput & { otp: string }): Promise<Profile>;
  createAccountByAdmin(input: SignUpWithOtpInput & { otp: string }, switchSession?: boolean): Promise<Profile>;
  createAccountsBulkByNames(input: BulkCreateByNamesInput): Promise<Profile[]>;
  signOut(): Promise<void>;

  // Directory
  listProfiles(): Promise<Profile[]>;
  listCohorts(): Promise<Cohort[]>;
  updateProfile(
    id: string,
    patch: Partial<
      Pick<
        Profile,
        'full_name' | 'college' | 'phone' | 'department' | 'title' | 'bio' | 'cohort_id' | 'start_date' | 'end_date'
      >
    >
  ): Promise<Profile>;

  // Tasks
  listTasks(): Promise<Task[]>;
  getTaskById(id: string): Promise<Task | null>;
  createTask(input: CreateTaskInput, actorId: string): Promise<Task>;
  createTasksBulk(
    input: Omit<CreateTaskInput, 'assignee_id'>,
    assigneeIds: string[],
    actorId: string
  ): Promise<Task[]>;
  updateTask(id: string, patch: UpdateTaskInput, actorId: string): Promise<Task>;
  deleteTask(id: string): Promise<void>;

  // Submissions & Comments
  listSubmissions(taskId: string): Promise<TaskSubmission[]>;
  createSubmission(input: CreateSubmissionInput, internId: string): Promise<TaskSubmission>;
  reviewSubmission(input: ReviewSubmissionInput, reviewerId: string): Promise<TaskSubmission>;
  listComments(taskId: string): Promise<TaskComment[]>;
  addComment(taskId: string, body: string, authorId: string): Promise<TaskComment>;

  // Notifications
  listNotifications(userId: string): Promise<AppNotification[]>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;

  // Demo helpers
  resetDemoData?(): Promise<void>;
}
