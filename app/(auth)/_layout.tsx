import { Redirect, Stack } from 'expo-router';
import React from 'react';

import { useAuthStore } from '@/stores/authStore';

export default function AuthLayout() {
  const user = useAuthStore((s) => s.user);
  if (user) {
    return <Redirect href="/(app)/dashboard" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
