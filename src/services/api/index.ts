import { isDemoMode } from '@/config/env';
import { demoAdapter } from '@/services/api/demoAdapter';
import { supabaseAdapter } from '@/services/api/supabaseAdapter';
import { TaskFlowApi } from '@/services/api/types';

export const taskflowApi: TaskFlowApi = isDemoMode ? demoAdapter : supabaseAdapter;
export * from '@/services/api/types';
