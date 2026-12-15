import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  CreateSubmissionInput,
  CreateTaskInput,
  Profile,
  ReviewSubmissionInput,
  Task,
  taskflowApi,
  UpdateTaskInput,
} from '@/services/api';
import { useAuthStore } from '@/stores/authStore';

export const taskKeys = {
  all: ['tasks'] as const,
  detail: (id: string) => ['tasks', id] as const,
  submissions: (taskId: string) => ['tasks', taskId, 'submissions'] as const,
  comments: (taskId: string) => ['tasks', taskId, 'comments'] as const,
};

export function filterTasksForRole(tasks: Task[], user: Profile | null): Task[] {
  if (!user) return [];
  if (user.role === 'super_admin') return tasks;
  return tasks.filter((t) => t.assignee_id === user.id);
}

export function useTasks() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: taskKeys.all,
    queryFn: () => taskflowApi.listTasks(),
    select: (data) => filterTasksForRole(data, user),
    enabled: Boolean(user),
  });
}

export function useTaskDetail(taskId: string) {
  return useQuery({
    queryKey: taskKeys.detail(taskId),
    queryFn: () => taskflowApi.getTaskById(taskId),
    enabled: Boolean(taskId),
  });
}

export function useTaskSubmissions(taskId: string) {
  return useQuery({
    queryKey: taskKeys.submissions(taskId),
    queryFn: () => taskflowApi.listSubmissions(taskId),
    enabled: Boolean(taskId),
  });
}

export function useTaskComments(taskId: string) {
  return useQuery({
    queryKey: taskKeys.comments(taskId),
    queryFn: () => taskflowApi.listComments(taskId),
    enabled: Boolean(taskId),
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);

  return useMutation({
    mutationFn: (input: CreateTaskInput) => {
      if (!user) throw new Error('Not signed in');
      return taskflowApi.createTask(input, user.id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useCreateTasksBulk() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);

  return useMutation({
    mutationFn: ({
      input,
      assigneeIds,
    }: {
      input: Omit<CreateTaskInput, 'assignee_id'>;
      assigneeIds: string[];
    }) => {
      if (!user) throw new Error('Not signed in');
      return taskflowApi.createTasksBulk(input, assigneeIds, user.id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: UpdateTaskInput }) => {
      if (!user) throw new Error('Not signed in');
      return taskflowApi.updateTask(id, patch, user.id);
    },
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
      qc.invalidateQueries({ queryKey: taskKeys.detail(updated.id) });
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => taskflowApi.deleteTask(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useCreateSubmission() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);

  return useMutation({
    mutationFn: (input: CreateSubmissionInput) => {
      if (!user) throw new Error('Not signed in');
      return taskflowApi.createSubmission(input, user.id);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
      qc.invalidateQueries({ queryKey: taskKeys.detail(vars.task_id) });
      qc.invalidateQueries({ queryKey: taskKeys.submissions(vars.task_id) });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useReviewSubmission() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);

  return useMutation({
    mutationFn: (input: ReviewSubmissionInput) => {
      if (!user) throw new Error('Not signed in');
      return taskflowApi.reviewSubmission(input, user.id);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
      qc.invalidateQueries({ queryKey: taskKeys.detail(vars.task_id) });
      qc.invalidateQueries({ queryKey: taskKeys.submissions(vars.task_id) });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useAddComment() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);

  return useMutation({
    mutationFn: ({ taskId, body }: { taskId: string; body: string }) => {
      if (!user) throw new Error('Not signed in');
      return taskflowApi.addComment(taskId, body, user.id);
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: taskKeys.comments(vars.taskId) });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
