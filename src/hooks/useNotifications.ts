import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { taskflowApi } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';

export function useNotifications() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['notifications', user?.id ?? 'anon'],
    queryFn: () => {
      if (!user) return [];
      return taskflowApi.listNotifications(user.id);
    },
    enabled: Boolean(user),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => taskflowApi.markNotificationRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: () => {
      if (!user) return Promise.resolve();
      return taskflowApi.markAllNotificationsRead(user.id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
