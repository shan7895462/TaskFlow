import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { isDemoMode } from '@/config/env';
import { getSupabaseClient } from '@/services/supabase';
import { useAuthStore } from '@/stores/authStore';

/**
 * Subscribes to Supabase Realtime changes on profiles, tasks, comments, and notifications
 * when running against a live Supabase project. No-op in Demo Mode.
 */
export function useRealtimeSync() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isDemoMode || !user) return;

    const supabase = getSupabaseClient();
    const channel = supabase
      .channel('taskflow-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        queryClient.invalidateQueries({ queryKey: ['profiles'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => {
        queryClient.invalidateQueries({ queryKey: ['tasks'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_comments' }, () => {
        queryClient.invalidateQueries({ queryKey: ['tasks'] });
      })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);
}
