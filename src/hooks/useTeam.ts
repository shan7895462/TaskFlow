import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  BulkCreateByNamesInput,
  Profile,
  SignUpWithOtpInput,
  taskflowApi,
} from '@/services/api';
import { useAuthStore } from '@/stores/authStore';

export const teamKeys = {
  profiles: ['profiles'] as const,
  cohorts: ['cohorts'] as const,
};

export function useProfiles() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: teamKeys.profiles,
    queryFn: () => taskflowApi.listProfiles(),
    enabled: Boolean(user),
  });
}

export function useCohorts() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: teamKeys.cohorts,
    queryFn: () => taskflowApi.listCohorts(),
    enabled: Boolean(user),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  return useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<
        Pick<
          Profile,
          'full_name' | 'college' | 'phone' | 'department' | 'title' | 'bio' | 'cohort_id' | 'start_date' | 'end_date'
        >
      >;
    }) => taskflowApi.updateProfile(id, patch),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: teamKeys.profiles });
      await refreshProfile();
    },
  });
}

export function useSendAccountOtp() {
  return useMutation({
    mutationFn: (input: SignUpWithOtpInput) => taskflowApi.sendRegistrationOtp(input),
  });
}

export function useCreateAccountByAdmin() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (input: SignUpWithOtpInput & { otp: string }) =>
      taskflowApi.createAccountByAdmin(input, false),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: teamKeys.profiles });
      await qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useBulkCreateAccountsByNames() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (input: BulkCreateByNamesInput) => taskflowApi.createAccountsBulkByNames(input),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: teamKeys.profiles });
      await qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
