import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { DEMO_ACCOUNTS } from '@/data/demoSeed';
import {
  LoginFormValues,
  loginSchema,
  SignUpFormValues,
  signUpSchema,
} from '@/schemas/auth.schema';
import { UserRole } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { colors, radii, shadows, spacing } from '@/theme/theme';

const ROLE_META: Record<
  UserRole,
  { icon: keyof typeof Ionicons.glyphMap; color: string; tint: string }
> = {
  super_admin: { icon: 'shield-checkmark-outline', color: colors.blue, tint: colors.blueTint },
  intern: { icon: 'rocket-outline', color: colors.green, tint: colors.greenTint },
};

const todayIso = () => new Date().toISOString().slice(0, 10);
const plusDaysIso = (days: number) => new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);

export default function LoginScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const isWide = width >= 880;

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [otpPending, setOtpPending] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [pendingValues, setPendingValues] = useState<SignUpFormValues | null>(null);

  const {
    signIn,
    signInDemo,
    sendRegistrationOtp,
    verifyRegistrationOtp,
    loading,
    error,
    isDemo,
    clearError,
  } = useAuthStore();

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const signUpForm = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      full_name: '',
      college: '',
      phone: '',
      email: '',
      password: '',
      role: 'intern',
      department: 'Engineering',
      bio: '',
      start_date: todayIso(),
      end_date: plusDaysIso(90),
    },
  });

  const handleLogin = async (values: LoginFormValues) => {
    try {
      await signIn(values.email, values.password);
      await queryClient.invalidateQueries();
      router.replace('/(app)/dashboard');
    } catch {
      // Error surfaced via authStore.error
    }
  };

  const handleSendOtp = async (values: SignUpFormValues) => {
    clearError();
    try {
      const res = await sendRegistrationOtp(values);
      setPendingValues(values);
      setOtpPending(true);
      setOtpCode('');
      setOtpPreview(res.demoOtp ?? null);
      setOtpInfo(res.message);
    } catch {
      // Error surfaced via authStore.error
    }
  };

  const handleVerifyOtp = async () => {
    if (!pendingValues || !otpCode.trim()) return;
    try {
      await verifyRegistrationOtp({ ...pendingValues, otp: otpCode.trim() });
      await queryClient.invalidateQueries();
      router.replace('/(app)/dashboard');
    } catch {
      // Error surfaced via authStore.error
    }
  };

  const handleDemoRole = async (role: UserRole) => {
    clearError();
    if (isDemo) {
      try {
        await signInDemo(role);
        await queryClient.invalidateQueries();
        router.replace('/(app)/dashboard');
      } catch {
        // Error surfaced via authStore.error
      }
      return;
    }
    const account = DEMO_ACCOUNTS[role];
    loginForm.setValue('email', account.email);
    loginForm.setValue('password', account.password);
  };

  const resetOtpFlow = () => {
    setOtpPending(false);
    setOtpCode('');
    setOtpPreview(null);
    setOtpInfo(null);
    setPendingValues(null);
    clearError();
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.shell, isWide && styles.shellWide]}>
        {/* Left Brand & Demo Accounts Column */}
        <LinearGradient
          colors={[colors.sidebarStart, colors.sidebarEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.3, y: 1 }}
          style={[styles.brandPanel, isWide && styles.brandPanelWide]}
        >
          <View style={styles.brandHeader}>
            <View style={styles.logoMark}>
              <Ionicons name="layers" size={24} color={colors.white} />
            </View>
            <View>
              <Text style={styles.brandName}>TaskFlow</Text>
              <Text style={styles.tagline}>Plan. Assign. Achieve.</Text>
            </View>
          </View>

          <Text style={styles.heroHeadline}>
            Intern task orchestration built for clarity and velocity.
          </Text>
          <Text style={styles.heroBody}>
            Assign tasks to all interns in one click, verify accounts via email OTP, and store
            start/end dates & profiles in the persistent database.
          </Text>

          <View style={styles.demoSection}>
            <View style={styles.demoHeaderRow}>
              <Text style={styles.demoHeading}>
                {isDemo ? 'One-Click Demo Logins' : 'Sample Account Presets'}
              </Text>
              <View style={styles.modeChip}>
                <Text style={styles.modeChipText}>
                  {isDemo ? 'SQLite + Demo Mode' : 'Supabase Live'}
                </Text>
              </View>
            </View>

            <View style={styles.roleList}>
              {(['super_admin', 'intern'] as UserRole[]).map((role) => {
                const account = DEMO_ACCOUNTS[role];
                const meta = ROLE_META[role];
                return (
                  <Pressable
                    key={role}
                    onPress={() => handleDemoRole(role)}
                    style={({ pressed }) => [styles.roleCard, pressed && styles.roleCardPressed]}
                  >
                    <View style={[styles.roleIcon, { backgroundColor: meta.tint }]}>
                      <Ionicons name={meta.icon} size={18} color={meta.color} />
                    </View>
                    <View style={styles.roleInfo}>
                      <View style={styles.roleTitleRow}>
                        <Text style={styles.roleLabel}>{account.label}</Text>
                        <Text style={styles.roleCreds}>{account.email}</Text>
                      </View>
                      <Text style={styles.roleSub} numberOfLines={2}>
                        {account.subtitle}
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward" size={16} color={colors.lightBlue} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </LinearGradient>

        {/* Right Auth Form Column */}
        <View style={[styles.formPanel, isWide && styles.formPanelWide]}>
          <Card style={styles.formCard}>
            <View style={styles.tabRow}>
              <Pressable
                onPress={() => {
                  resetOtpFlow();
                  setMode('login');
                }}
                style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                  Sign In
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  resetOtpFlow();
                  setMode('signup');
                }}
                style={[styles.tabBtn, mode === 'signup' && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>
                  Create Account
                </Text>
              </Pressable>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            {mode === 'login' ? (
              <View style={styles.fields}>
                <Text style={styles.formTitle}>Welcome back</Text>
                <Text style={styles.formSubtitle}>
                  Sign in with email & password (demo password: demo1234) or pick a role card.
                </Text>

                <Controller
                  control={loginForm.control}
                  name="email"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Work / College Email"
                      placeholder="superadmin@taskflow.app"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={value}
                      onChangeText={onChange}
                      error={loginForm.formState.errors.email?.message}
                    />
                  )}
                />

                <Controller
                  control={loginForm.control}
                  name="password"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Password"
                      placeholder="••••••••"
                      secureTextEntry
                      value={value}
                      onChangeText={onChange}
                      error={loginForm.formState.errors.password?.message}
                    />
                  )}
                />

                <Button
                  title="Sign In to TaskFlow"
                  loading={loading}
                  onPress={loginForm.handleSubmit(handleLogin)}
                />
              </View>
            ) : otpPending && pendingValues ? (
              <View style={styles.fields}>
                <Text style={styles.formTitle}>Verify Your Email</Text>
                <Text style={styles.formSubtitle}>
                  {otpInfo ?? `Enter the 6-digit OTP sent to ${pendingValues.email}`}
                </Text>

                {otpPreview ? (
                  <View style={styles.demoOtpBanner}>
                    <Ionicons name="mail-open-outline" size={16} color={colors.primary} />
                    <Text style={styles.demoOtpText}>
                      Demo Email Inbox ({pendingValues.email}): OTP is{' '}
                      <Text style={styles.demoOtpCode}>{otpPreview}</Text>
                    </Text>
                  </View>
                ) : null}

                <Input
                  label="6-Digit Email OTP"
                  placeholder="Enter 6-digit code"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otpCode}
                  onChangeText={setOtpCode}
                />

                <Button
                  title="Verify OTP & Create Account"
                  loading={loading}
                  disabled={otpCode.trim().length < 6}
                  onPress={handleVerifyOtp}
                />

                <View style={styles.otpActionsRow}>
                  <Button
                    title="Resend OTP"
                    variant="outline"
                    compact
                    onPress={() => handleSendOtp(pendingValues)}
                  />
                  <Button
                    title="Edit Details"
                    variant="ghost"
                    compact
                    onPress={resetOtpFlow}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.fields}>
                <Text style={styles.formTitle}>Create Verified Account</Text>
                <Text style={styles.formSubtitle}>
                  Fill your details, start & end dates, and verify your email with OTP.
                </Text>

                <Controller
                  control={signUpForm.control}
                  name="full_name"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Full Name"
                      placeholder="Jordan Blake"
                      value={value}
                      onChangeText={onChange}
                      error={signUpForm.formState.errors.full_name?.message}
                    />
                  )}
                />

                <Controller
                  control={signUpForm.control}
                  name="college"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="College / University"
                      placeholder="e.g. NIT Trichy / MIT"
                      value={value}
                      onChangeText={onChange}
                      error={signUpForm.formState.errors.college?.message}
                    />
                  )}
                />

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={signUpForm.control}
                      name="phone"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Phone Number"
                          placeholder="+91 98765 43210"
                          keyboardType="phone-pad"
                          value={value}
                          onChangeText={onChange}
                          error={signUpForm.formState.errors.phone?.message}
                        />
                      )}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={signUpForm.control}
                      name="department"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Department"
                          placeholder="Engineering"
                          value={value}
                          onChangeText={onChange}
                          error={signUpForm.formState.errors.department?.message}
                        />
                      )}
                    />
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={signUpForm.control}
                      name="start_date"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Start Date (YYYY-MM-DD)"
                          placeholder="2026-12-15"
                          value={value}
                          onChangeText={onChange}
                          error={signUpForm.formState.errors.start_date?.message}
                        />
                      )}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={signUpForm.control}
                      name="end_date"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="End Date (YYYY-MM-DD)"
                          placeholder="2027-03-15"
                          value={value}
                          onChangeText={onChange}
                          error={signUpForm.formState.errors.end_date?.message}
                        />
                      )}
                    />
                  </View>
                </View>

                <Controller
                  control={signUpForm.control}
                  name="email"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Email (OTP Verification)"
                      placeholder="jordan@college.edu"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={value}
                      onChangeText={onChange}
                      error={signUpForm.formState.errors.email?.message}
                    />
                  )}
                />

                <Controller
                  control={signUpForm.control}
                  name="bio"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Personal Intro (optional)"
                      placeholder="Briefly introduce your skills & focus area..."
                      value={value ?? ''}
                      onChangeText={onChange}
                    />
                  )}
                />

                <Controller
                  control={signUpForm.control}
                  name="role"
                  render={({ field: { value, onChange } }) => (
                    <View style={styles.rolePickGroup}>
                      <Text style={styles.rolePickLabel}>Role</Text>
                      <View style={styles.rolePickRow}>
                        {(['intern', 'super_admin'] as UserRole[]).map((r) => {
                          const active = value === r;
                          return (
                            <Pressable
                              key={r}
                              onPress={() => onChange(r)}
                              style={[styles.rolePickChip, active && styles.rolePickChipActive]}
                            >
                              <Text
                                style={[
                                  styles.rolePickChipText,
                                  active && styles.rolePickChipTextActive,
                                ]}
                              >
                                {r === 'super_admin' ? 'Super Admin' : 'Intern'}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  )}
                />

                <Controller
                  control={signUpForm.control}
                  name="password"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Password"
                      placeholder="Minimum 6 characters"
                      secureTextEntry
                      value={value}
                      onChangeText={onChange}
                      error={signUpForm.formState.errors.password?.message}
                    />
                  )}
                />

                <Button
                  title="Send Verification OTP"
                  loading={loading}
                  onPress={signUpForm.handleSubmit(handleSendOtp)}
                />
              </View>
            )}
          </Card>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  shell: {
    width: '100%',
    maxWidth: 1060,
    alignSelf: 'center',
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.elevated,
  },
  shellWide: {
    flexDirection: 'row',
  },
  brandPanel: {
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  brandPanelWide: {
    flex: 1,
    justifyContent: 'space-between',
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logoMark: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(168, 221, 240, 0.35)',
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.4,
  },
  tagline: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.lightBlue,
  },
  heroHeadline: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.white,
    lineHeight: 31,
  },
  heroBody: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.sidebarText,
  },
  demoSection: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  demoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  demoHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  modeChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(34, 195, 214, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(34, 195, 214, 0.45)',
  },
  modeChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.lightBlue,
  },
  roleList: {
    gap: spacing.sm + 2,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 14,
    backgroundColor: 'rgba(14, 85, 112, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(168, 221, 240, 0.22)',
  },
  roleCardPressed: {
    backgroundColor: colors.sidebarActive,
  },
  roleIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleInfo: {
    flex: 1,
    gap: 2,
  },
  roleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  roleLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  roleCreds: {
    fontSize: 11,
    color: colors.lightBlue,
    fontWeight: '500',
  },
  roleSub: {
    fontSize: 12,
    color: colors.sidebarText,
    lineHeight: 16,
  },
  formPanel: {
    padding: spacing.xl,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
  formPanelWide: {
    flex: 1.15,
  },
  formCard: {
    gap: spacing.md,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    padding: 4,
    borderRadius: radii.md,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: radii.sm + 2,
  },
  tabBtnActive: {
    backgroundColor: colors.white,
    ...shadows.soft,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.heading,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.redTint,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.red,
  },
  demoOtpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  demoOtpText: {
    flex: 1,
    fontSize: 12,
    color: colors.heading,
  },
  demoOtpCode: {
    fontWeight: '800',
    color: colors.primary,
    fontSize: 14,
  },
  otpActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fields: {
    gap: spacing.sm + 2,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  formTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.heading,
  },
  formSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  rolePickGroup: {
    gap: 6,
  },
  rolePickLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.heading,
  },
  rolePickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rolePickChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  rolePickChipActive: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primary,
  },
  rolePickChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  rolePickChipTextActive: {
    color: colors.primary,
  },
});
