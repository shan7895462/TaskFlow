import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  useBulkCreateAccountsByNames,
  useCreateAccountByAdmin,
  useSendAccountOtp,
} from '@/hooks/useTeam';
import {
  BulkCreateNamesFormValues,
  bulkCreateNamesSchema,
  SignUpFormValues,
  signUpSchema,
} from '@/schemas/auth.schema';
import { Profile, UserRole } from '@/services/api';
import { useUIStore } from '@/stores/uiStore';
import { colors, radii, shadows, spacing } from '@/theme/theme';

const todayIso = () => new Date().toISOString().slice(0, 10);
const plusDaysIso = (days: number) => new Date(Date.now() + days * 86400_000).toISOString().slice(0, 10);

function parseNamesList(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((n) => n.trim())
    .filter((n) => n.length >= 2);
}

export function CreateAccountModal() {
  const open = useUIStore((s) => s.createUserModalOpen);
  const setOpen = useUIStore((s) => s.setCreateUserModalOpen);

  const sendOtp = useSendAccountOtp();
  const createAccount = useCreateAccountByAdmin();
  const bulkCreate = useBulkCreateAccountsByNames();

  const [tab, setTab] = useState<'bulk' | 'single'>('bulk');
  const [otpPending, setOtpPending] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingValues, setPendingValues] = useState<SignUpFormValues | null>(null);
  const [createdUsers, setCreatedUsers] = useState<Profile[]>([]);

  const bulkForm = useForm<BulkCreateNamesFormValues>({
    resolver: zodResolver(bulkCreateNamesSchema),
    defaultValues: {
      namesText: '',
      role: 'intern',
      college: 'Program Cohort',
      department: 'Engineering',
      emailDomain: 'taskflow.app',
      password: 'demo1234',
      start_date: todayIso(),
      end_date: plusDaysIso(90),
    },
  });

  const singleForm = useForm<SignUpFormValues>({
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

  const namesTextValue = bulkForm.watch('namesText');
  const emailDomainValue = bulkForm.watch('emailDomain');
  const parsedNames = useMemo(() => parseNamesList(namesTextValue || ''), [namesTextValue]);

  const resetSingleForm = () => {
    setOtpPending(false);
    setOtpCode('');
    setOtpPreview(null);
    setPendingValues(null);
    setErrorMsg(null);
    singleForm.reset({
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
    });
  };

  const handleClose = () => {
    resetSingleForm();
    bulkForm.reset({
      namesText: '',
      role: 'intern',
      college: 'Program Cohort',
      department: 'Engineering',
      emailDomain: 'taskflow.app',
      password: 'demo1234',
      start_date: todayIso(),
      end_date: plusDaysIso(90),
    });
    setCreatedUsers([]);
    setOpen(false);
  };

  const handleBulkCreate = async (values: BulkCreateNamesFormValues) => {
    setErrorMsg(null);
    const names = parseNamesList(values.namesText);
    if (names.length === 0) {
      setErrorMsg('Enter at least one name (separate names by new lines or commas).');
      return;
    }
    try {
      const created = await bulkCreate.mutateAsync({
        names,
        role: values.role,
        college: values.college,
        department: values.department,
        emailDomain: values.emailDomain,
        password: values.password,
        start_date: values.start_date,
        end_date: values.end_date,
      });
      setCreatedUsers((prev) => [...created, ...prev]);
      bulkForm.setValue('namesText', '');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bulk account creation failed');
    }
  };

  const handleSendOtp = async (values: SignUpFormValues) => {
    setErrorMsg(null);
    try {
      const res = await sendOtp.mutateAsync(values);
      setPendingValues(values);
      setOtpPending(true);
      setOtpCode('');
      setOtpPreview(res.demoOtp ?? null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send verification OTP');
    }
  };

  const handleVerifyAndCreate = async (keepOpenForAnother: boolean) => {
    if (!pendingValues || !otpCode.trim()) return;
    setErrorMsg(null);
    try {
      const created = await createAccount.mutateAsync({
        ...pendingValues,
        otp: otpCode.trim(),
      });
      setCreatedUsers((prev) => [created, ...prev]);
      if (keepOpenForAnother) {
        resetSingleForm();
      } else {
        handleClose();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to verify OTP and create account');
    }
  };

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Create User Accounts</Text>
              <Text style={styles.subtitle}>
                Bulk-create N accounts by entering names, or create an OTP-verified account
              </Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Mode Tabs */}
          <View style={styles.tabWrap}>
            <Pressable
              onPress={() => {
                setErrorMsg(null);
                setTab('bulk');
              }}
              style={[styles.tabBtn, tab === 'bulk' && styles.tabBtnActive]}
            >
              <Ionicons
                name="people-outline"
                size={15}
                color={tab === 'bulk' ? colors.primary : colors.textSecondary}
              />
              <Text style={[styles.tabText, tab === 'bulk' && styles.tabTextActive]}>
                Quick Bulk by Names
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setErrorMsg(null);
                setTab('single');
              }}
              style={[styles.tabBtn, tab === 'single' && styles.tabBtnActive]}
            >
              <Ionicons
                name="mail-outline"
                size={15}
                color={tab === 'single' ? colors.primary : colors.textSecondary}
              />
              <Text style={[styles.tabText, tab === 'single' && styles.tabTextActive]}>
                Single (Email OTP)
              </Text>
            </Pressable>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
            {createdUsers.length > 0 ? (
              <View style={styles.createdBox}>
                <Text style={styles.createdTitle}>
                  Saved {createdUsers.length} account(s) to database:
                </Text>
                <View style={styles.createdList}>
                  {createdUsers.map((u) => (
                    <View key={u.id} style={styles.createdRow}>
                      <Badge label={u.full_name} tone="green" />
                      <Text style={styles.createdEmail}>{u.email}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
                <Text style={styles.errorBannerText}>{errorMsg}</Text>
              </View>
            ) : null}

            {tab === 'bulk' ? (
              <View style={styles.fields}>
                <Controller
                  control={bulkForm.control}
                  name="namesText"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label={`Enter Names (one per line or comma-separated) · ${parsedNames.length} ready`}
                      placeholder={'Ananya Rao\nKarthik Sundaram\nMeera Krishnan\nVikram Joshi'}
                      multiline
                      value={value}
                      onChangeText={onChange}
                      error={bulkForm.formState.errors.namesText?.message}
                    />
                  )}
                />

                {parsedNames.length > 0 ? (
                  <View style={styles.previewBox}>
                    <Text style={styles.previewTitle}>
                      Auto-generated emails preview (@{emailDomainValue || 'taskflow.app'}):
                    </Text>
                    <Text style={styles.previewText} numberOfLines={3}>
                      {parsedNames
                        .slice(0, 5)
                        .map(
                          (n) =>
                            `${n} -> ${n.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean).join('.')}@${emailDomainValue || 'taskflow.app'}`
                        )
                        .join('  •  ')}
                      {parsedNames.length > 5 ? `  +${parsedNames.length - 5} more` : ''}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={bulkForm.control}
                      name="college"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="College / Cohort"
                          placeholder="NIT Trichy"
                          value={value}
                          onChangeText={onChange}
                          error={bulkForm.formState.errors.college?.message}
                        />
                      )}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={bulkForm.control}
                      name="department"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Department"
                          placeholder="Engineering"
                          value={value}
                          onChangeText={onChange}
                          error={bulkForm.formState.errors.department?.message}
                        />
                      )}
                    />
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={bulkForm.control}
                      name="start_date"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Start Date (YYYY-MM-DD)"
                          placeholder="2026-12-15"
                          value={value}
                          onChangeText={onChange}
                          error={bulkForm.formState.errors.start_date?.message}
                        />
                      )}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={bulkForm.control}
                      name="end_date"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="End Date (YYYY-MM-DD)"
                          placeholder="2027-03-15"
                          value={value}
                          onChangeText={onChange}
                          error={bulkForm.formState.errors.end_date?.message}
                        />
                      )}
                    />
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={bulkForm.control}
                      name="emailDomain"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Email Domain"
                          placeholder="taskflow.app"
                          autoCapitalize="none"
                          value={value}
                          onChangeText={onChange}
                          error={bulkForm.formState.errors.emailDomain?.message}
                        />
                      )}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={bulkForm.control}
                      name="password"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Default Password"
                          placeholder="demo1234"
                          value={value}
                          onChangeText={onChange}
                          error={bulkForm.formState.errors.password?.message}
                        />
                      )}
                    />
                  </View>
                </View>

                <Controller
                  control={bulkForm.control}
                  name="role"
                  render={({ field: { value, onChange } }) => (
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>Role for Created Accounts</Text>
                      <View style={styles.chipRow}>
                        {(['intern', 'super_admin'] as UserRole[]).map((r) => {
                          const active = value === r;
                          return (
                            <Pressable
                              key={r}
                              onPress={() => onChange(r)}
                              style={[styles.chip, active && styles.chipActive]}
                            >
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {r === 'super_admin' ? 'Super Admin' : 'Intern'}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  )}
                />
              </View>
            ) : otpPending && pendingValues ? (
              <View style={styles.fields}>
                <Text style={styles.otpHeading}>
                  Verify Email OTP for {pendingValues.full_name}
                </Text>
                <Text style={styles.otpSub}>
                  A 6-digit OTP was sent to {pendingValues.email}.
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
                    onPress={() => setOtpPending(false)}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.fields}>
                <Controller
                  control={singleForm.control}
                  name="full_name"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Full Name"
                      placeholder="e.g. Kavya Sharma"
                      value={value}
                      onChangeText={onChange}
                      error={singleForm.formState.errors.full_name?.message}
                    />
                  )}
                />

                <Controller
                  control={singleForm.control}
                  name="college"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="College / University"
                      placeholder="e.g. Anna University / NIT Surathkal"
                      value={value}
                      onChangeText={onChange}
                      error={singleForm.formState.errors.college?.message}
                    />
                  )}
                />

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={singleForm.control}
                      name="phone"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Phone Number"
                          placeholder="+91 98765 43210"
                          keyboardType="phone-pad"
                          value={value}
                          onChangeText={onChange}
                          error={singleForm.formState.errors.phone?.message}
                        />
                      )}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={singleForm.control}
                      name="department"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Department"
                          placeholder="Engineering"
                          value={value}
                          onChangeText={onChange}
                          error={singleForm.formState.errors.department?.message}
                        />
                      )}
                    />
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={singleForm.control}
                      name="start_date"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Start Date (YYYY-MM-DD)"
                          placeholder="2026-12-15"
                          value={value}
                          onChangeText={onChange}
                          error={singleForm.formState.errors.start_date?.message}
                        />
                      )}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Controller
                      control={singleForm.control}
                      name="end_date"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="End Date (YYYY-MM-DD)"
                          placeholder="2027-03-15"
                          value={value}
                          onChangeText={onChange}
                          error={singleForm.formState.errors.end_date?.message}
                        />
                      )}
                    />
                  </View>
                </View>

                <Controller
                  control={singleForm.control}
                  name="email"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Email (OTP Verification)"
                      placeholder="kavya@college.edu"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      value={value}
                      onChangeText={onChange}
                      error={singleForm.formState.errors.email?.message}
                    />
                  )}
                />

                <Controller
                  control={singleForm.control}
                  name="role"
                  render={({ field: { value, onChange } }) => (
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>Role</Text>
                      <View style={styles.chipRow}>
                        {(['intern', 'super_admin'] as UserRole[]).map((r) => {
                          const active = value === r;
                          return (
                            <Pressable
                              key={r}
                              onPress={() => onChange(r)}
                              style={[styles.chip, active && styles.chipActive]}
                            >
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>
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
                  control={singleForm.control}
                  name="password"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Initial Password"
                      placeholder="Minimum 6 characters"
                      secureTextEntry
                      value={value}
                      onChangeText={onChange}
                      error={singleForm.formState.errors.password?.message}
                    />
                  )}
                />
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Button title="Done" variant="outline" onPress={handleClose} />
            {tab === 'bulk' ? (
              <Button
                title={
                  parsedNames.length > 0
                    ? `Create ${parsedNames.length} Account${parsedNames.length > 1 ? 's' : ''}`
                    : 'Create Accounts'
                }
                loading={bulkCreate.isPending}
                disabled={parsedNames.length === 0}
                onPress={bulkForm.handleSubmit(handleBulkCreate)}
              />
            ) : otpPending ? (
              <>
                <Button
                  title="Verify & Add Another"
                  variant="secondary"
                  loading={createAccount.isPending}
                  disabled={otpCode.trim().length < 6}
                  onPress={() => handleVerifyAndCreate(true)}
                />
                <Button
                  title="Verify & Finish"
                  loading={createAccount.isPending}
                  disabled={otpCode.trim().length < 6}
                  onPress={() => handleVerifyAndCreate(false)}
                />
              </>
            ) : (
              <Button
                title="Send Email OTP"
                loading={sendOtp.isPending}
                onPress={singleForm.handleSubmit(handleSendOtp)}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 580,
    maxHeight: '92%',
    backgroundColor: colors.white,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.elevated,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.heading,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabWrap: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtnActive: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  body: {
    maxHeight: 460,
  },
  bodyContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  createdBox: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.greenTint,
    gap: spacing.sm,
  },
  createdTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.green,
  },
  createdList: {
    gap: 6,
  },
  createdRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  createdEmail: {
    fontSize: 12,
    color: colors.heading,
    fontWeight: '600',
  },
  previewBox: {
    padding: spacing.sm + 2,
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    gap: 4,
  },
  previewTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.blue,
  },
  previewText: {
    fontSize: 12,
    color: colors.heading,
    lineHeight: 17,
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
  fields: {
    gap: spacing.sm + 2,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.heading,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primary,
  },
  otpHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.heading,
  },
  otpSub: {
    fontSize: 13,
    color: colors.textSecondary,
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
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
});
