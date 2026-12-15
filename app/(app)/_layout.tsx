import { Redirect, Stack } from 'expo-router';
import React from 'react';

import { useAuthStore } from '@/stores/authStore';

export default function AppGroupLayout() {
  const user = useAuthStore((s) => s.user);
  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
