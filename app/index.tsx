import { Redirect } from 'expo-router';
import React from 'react';

import { useAuthStore } from '@/stores/authStore';

export default function IndexRoute() {
  const user = useAuthStore((s) => s.user);
  if (user) {
    return <Redirect href="/(app)/dashboard" />;
  }
  return <Redirect href="/(auth)/login" />;
}
