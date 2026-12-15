import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/ui/Avatar';
import { Badge, RoleBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { hasSupabaseConfig } from '@/config/env';
import { useUpdateProfile } from '@/hooks/useTeam';
import { taskflowApi, UserRole } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { colors, radii, spacing } from '@/theme/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isDemo, signInDemo, signOut } = useAuthStore();
  const updateProfile = useUpdateProfile();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [college, setCollege] = useState(user?.college ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [title, setTitle] = useState(user?.title ?? '');
  const [startDate, setStartDate] = useState(user?.start_date ?? '');
  const [endDate, setEndDate] = useState(user?.end_date ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setCollege(user.college);
      setPhone(user.phone);
      setDepartment(user.department);
      setTitle(user.title);
      setStartDate(user.start_date ?? '');
      setEndDate(user.end_date ?? '');
      setBio(user.bio ?? '');
    }
  }, [user?.id]);

  if (!user) return null;

  const handleSaveProfile = async () => {
    setStatusMessage(null);
    await updateProfile.mutateAsync({
      id: user.id,
      patch: {
        full_name: fullName.trim() || user.full_name,
        college: college.trim() || user.college,
        phone: phone.trim(),
        department: department.trim() || user.department,
        title: title.trim() || user.title,
        start_date: startDate.trim() || null,
        end_date: endDate.trim() || null,
        bio: bio.trim(),
      },
    });
    setStatusMessage('Personal info & intro saved to database.');
  };

  const handleSwitchDemoRole = async (role: UserRole) => {
    await signInDemo(role);
    queryClient.invalidateQueries();
    router.replace('/(app)/dashboard');
  };

  const handleResetDemo = async () => {
    if (!taskflowApi.resetDemoData) return;
    await taskflowApi.resetDemoData();
    await queryClient.invalidateQueries();
    setStatusMessage('Database restored to initial seed.');
  };

  return (
    <AppShell title="Personal Intro & Settings">
      <View style={styles.grid}>
        {/* Personal Info & Intro Card */}
        <Card style={styles.card}>
          <View style={styles.profileHeader}>
            <Avatar name={user.full_name} size={52} />
            <View style={styles.profileMeta}>
              <Text style={styles.profileName}>{user.full_name}</Text>
              <Text style={styles.profileEmail}>{user.email}</Text>
            </View>
            <RoleBadge role={user.role} />
          </View>

          <Text style={styles.sectionHeading}>Personal Info & Intro</Text>

          <Input label="Full Name" value={fullName} onChangeText={setFullName} />
          <Input label="College / University" value={college} onChangeText={setCollege} />

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Input label="Phone Number" value={phone} onChangeText={setPhone} />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="Department" value={department} onChangeText={setDepartment} />
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Input
                label="Start Date (YYYY-MM-DD)"
                placeholder="2026-11-01"
                value={startDate}
                onChangeText={setStartDate}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                label="End Date (YYYY-MM-DD)"
                placeholder="2027-02-28"
                value={endDate}
                onChangeText={setEndDate}
              />
            </View>
          </View>

          <Input label="Role Title" value={title} onChangeText={setTitle} />
          <Input
            label="Personal Intro / Bio"
            placeholder="Share your background, goals, and key focus areas..."
            multiline
            value={bio}
            onChangeText={setBio}
          />

          {statusMessage ? (
            <View style={styles.savedBanner}>
              <Ionicons name="checkmark-circle" size={16} color={colors.green} />
              <Text style={styles.savedText}>{statusMessage}</Text>
            </View>
          ) : null}

          <View style={styles.actionsRow}>
            <Button
              title="Save Personal Intro"
              loading={updateProfile.isPending}
              onPress={handleSaveProfile}
            />
            <Button
              title="Sign Out"
              variant="outline"
              onPress={async () => {
                await signOut();
                router.replace('/(auth)/login');
              }}
            />
          </View>
        </Card>

        {/* Backend / Database Card */}
        <Card style={styles.card}>
          <View style={styles.backendHeader}>
            <Text style={styles.sectionTitle}>Database & Demo Mode</Text>
            <Badge
              label={isDemo ? 'SQLite + Demo DB' : 'Supabase Live'}
              tone={isDemo ? 'teal' : 'green'}
            />
          </View>

          <Text style={styles.desc}>
            {isDemo
              ? 'TaskFlow persists created accounts, start/end dates, tasks, and submissions in the local SQLite database (database/taskflow.db) with AsyncStorage fallback.'
              : 'Connected to your live Supabase Postgres database (Auth Email OTP, Profiles, Tasks, Storage, and Realtime).'}
          </Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>How to switch to live Supabase:</Text>
            <Text style={styles.infoStep}>
              1. Run supabase/schema.sql, rls.sql, and seed.sql in your Supabase SQL Editor.
            </Text>
            <Text style={styles.infoStep}>
              2. Enable Email OTP (Magic Link / OTP template using {'{{ .Token }}'}) in Supabase Auth.
            </Text>
            <Text style={styles.infoStep}>
              3. Copy .env.example to .env, add EXPO_PUBLIC_SUPABASE_URL & EXPO_PUBLIC_SUPABASE_ANON_KEY, and set EXPO_PUBLIC_DEMO_MODE=false.
            </Text>
            <Text style={styles.configStatus}>
              Supabase env detected: {hasSupabaseConfig ? 'Yes' : 'Not yet configured'}
            </Text>
          </View>

          {isDemo ? (
            <>
              <Text style={styles.switchTitle}>Quick Switch Demo Role</Text>
              <View style={styles.roleSwitchRow}>
                {(['super_admin', 'intern'] as UserRole[]).map((role) => (
                  <Button
                    key={role}
                    title={role === 'super_admin' ? 'Super Admin' : 'Intern'}
                    variant={user.role === role ? 'primary' : 'outline'}
                    compact
                    onPress={() => handleSwitchDemoRole(role)}
                  />
                ))}
              </View>

              <Button
                title="Reset Database to Initial Seed"
                variant="secondary"
                onPress={handleResetDemo}
              />
            </>
          ) : null}
        </Card>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md + 2,
  },
  card: {
    flex: 1,
    minWidth: 300,
    gap: spacing.md,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileMeta: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.heading,
  },
  profileEmail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.heading,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  savedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.sm + 2,
    borderRadius: radii.md,
    backgroundColor: colors.greenTint,
  },
  savedText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.green,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 4,
  },
  backendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.heading,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  infoBox: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  infoStep: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  configStatus: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  roleSwitchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
