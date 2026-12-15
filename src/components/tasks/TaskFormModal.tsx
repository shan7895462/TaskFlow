import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import * as DocumentPicker from 'expo-document-picker';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useCreateTasksBulk } from '@/hooks/useTasks';
import { useProfiles } from '@/hooks/useTeam';
import { CreateTaskFormValues, createTaskSchema } from '@/schemas/task.schema';
import { TaskPriority } from '@/services/api';
import { useUIStore } from '@/stores/uiStore';
import { colors, radii, shadows, spacing } from '@/theme/theme';

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

function defaultDueDate(): string {
  const d = new Date(Date.now() + 3 * 86400_000);
  return d.toISOString().slice(0, 10);
}

async function toPersistableUri(uri: string, size?: number): Promise<string> {
  if (Platform.OS !== 'web' || (size && size > 1_500_000)) {
    return uri;
  }
  try {
    const res = await fetch(uri);
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : uri);
      reader.onerror = () => resolve(uri);
      reader.readAsDataURL(blob);
    });
  } catch {
    return uri;
  }
}

export function TaskFormModal() {
  const open = useUIStore((s) => s.createTaskModalOpen);
  const setOpen = useUIStore((s) => s.setCreateTaskModalOpen);
  const { data: profiles = [] } = useProfiles();
  const createTasksBulk = useCreateTasksBulk();

  const [pickedFile, setPickedFile] = useState<{
    name: string;
    uri: string;
    mimeType?: string;
  } | null>(null);

  const interns = profiles.filter((p) => p.role === 'intern');

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CreateTaskFormValues>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      assignee_ids: [],
      due_date: defaultDueDate(),
      estimated_hours: 4,
      tagsText: '',
    },
  });

  const selectedIds = watch('assignee_ids') ?? [];
  const allSelected = interns.length > 0 && selectedIds.length === interns.length;

  useEffect(() => {
    if (open) {
      setPickedFile(null);
      reset({
        title: '',
        description: '',
        priority: 'medium',
        assignee_ids: [],
        due_date: defaultDueDate(),
        estimated_hours: 4,
        tagsText: '',
      });
    }
  }, [open]);

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const persistUri = await toPersistableUri(asset.uri, asset.size);
        setPickedFile({
          name: asset.name,
          uri: persistUri,
          mimeType: asset.mimeType,
        });
      }
    } catch {
      // Ignore picker cancellation
    }
  };

  const onSubmit = async (values: CreateTaskFormValues) => {
    const parsedDate = new Date(values.due_date);
    const dueIso = Number.isNaN(parsedDate.getTime())
      ? new Date(Date.now() + 3 * 86400_000).toISOString()
      : parsedDate.toISOString();

    const tags = (values.tagsText ?? '')
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    await createTasksBulk.mutateAsync({
      input: {
        title: values.title,
        description: values.description,
        priority: values.priority,
        cohort_id: null,
        due_date: dueIso,
        estimated_hours: values.estimated_hours,
        tags,
        attachment_name: pickedFile?.name ?? null,
        attachment_uri: pickedFile?.uri ?? null,
        attachment_mime: pickedFile?.mimeType ?? null,
      },
      assigneeIds: values.assignee_ids,
    });

    setPickedFile(null);
    setOpen(false);
  };

  const assignButtonTitle =
    selectedIds.length === 0
      ? 'Assign Task'
      : allSelected
        ? `Assign to All (${selectedIds.length})`
        : `Assign to ${selectedIds.length} Intern${selectedIds.length > 1 ? 's' : ''}`;

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Assign New Task</Text>
              <Text style={styles.subtitle}>
                Select 1, 2 or more interns — or select All Interns in one click
              </Text>
            </View>
            <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
            <Controller
              control={control}
              name="title"
              render={({ field: { value, onChange } }) => (
                <Input
                  label="Task Title"
                  placeholder="e.g. Build User Onboarding Checklist"
                  value={value}
                  onChangeText={onChange}
                  error={errors.title?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="description"
              render={({ field: { value, onChange } }) => (
                <Input
                  label="Instructions & Acceptance Criteria"
                  placeholder="Describe expected output, repos, or review criteria..."
                  multiline
                  value={value}
                  onChangeText={onChange}
                  error={errors.description?.message}
                />
              )}
            />

            {/* Upload Reference File */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Upload File (optional)</Text>
              <View style={styles.uploadRow}>
                <Pressable onPress={handlePickFile} style={styles.uploadBtn}>
                  <Ionicons name="cloud-upload-outline" size={16} color={colors.primary} />
                  <Text style={styles.uploadBtnText} numberOfLines={1}>
                    {pickedFile ? pickedFile.name : 'Choose brief, spec, or reference file'}
                  </Text>
                </Pressable>
                {pickedFile ? (
                  <Pressable onPress={() => setPickedFile(null)} style={styles.removeFileBtn}>
                    <Ionicons name="close-circle" size={18} color={colors.red} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            <Controller
              control={control}
              name="priority"
              render={({ field: { value, onChange } }) => (
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Priority</Text>
                  <View style={styles.chipRow}>
                    {PRIORITIES.map((p) => {
                      const active = value === p.value;
                      return (
                        <Pressable
                          key={p.value}
                          onPress={() => onChange(p.value)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {p.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            />

            <Controller
              control={control}
              name="assignee_ids"
              render={({ field: { value, onChange } }) => {
                const toggleIntern = (id: string) => {
                  if (value.includes(id)) {
                    onChange(value.filter((item) => item !== id));
                  } else {
                    onChange([...value, id]);
                  }
                };

                const toggleAll = () => {
                  if (allSelected) {
                    onChange([]);
                  } else {
                    onChange(interns.map((i) => i.id));
                  }
                };

                return (
                  <View style={styles.fieldGroup}>
                    <View style={styles.assignHeaderRow}>
                      <Text style={styles.fieldLabel}>
                        Assign to Intern(s) · {value.length} selected
                      </Text>
                      <View style={styles.quickSelectRow}>
                        {value.length > 0 ? (
                          <Pressable onPress={() => onChange([])} style={styles.clearBtn}>
                            <Text style={styles.clearBtnText}>Clear</Text>
                          </Pressable>
                        ) : null}
                        {interns.length > 0 ? (
                          <Pressable
                            onPress={toggleAll}
                            style={[styles.allBtn, allSelected && styles.allBtnActive]}
                          >
                            <Ionicons
                              name="people"
                              size={13}
                              color={allSelected ? colors.white : colors.blue}
                            />
                            <Text
                              style={[styles.allBtnText, allSelected && styles.allBtnTextActive]}
                            >
                              All Interns ({interns.length})
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.chipRow}>
                      {interns.map((intern) => {
                        const active = value.includes(intern.id);
                        return (
                          <Pressable
                            key={intern.id}
                            onPress={() => toggleIntern(intern.id)}
                            style={[styles.chip, active && styles.chipActive]}
                          >
                            <Ionicons
                              name={active ? 'checkmark-circle' : 'ellipse-outline'}
                              size={14}
                              color={active ? colors.primary : colors.textMuted}
                            />
                            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                              {intern.full_name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {errors.assignee_ids ? (
                      <Text style={styles.errText}>{errors.assignee_ids.message}</Text>
                    ) : null}
                  </View>
                );
              }}
            />

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="due_date"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Due Date (YYYY-MM-DD)"
                      placeholder="2026-12-20"
                      value={value}
                      onChangeText={onChange}
                      error={errors.due_date?.message}
                    />
                  )}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="estimated_hours"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Est. Hours"
                      keyboardType="numeric"
                      value={String(value ?? '')}
                      onChangeText={(txt) => {
                        const num = Number(txt);
                        onChange(Number.isNaN(num) ? 0 : num);
                      }}
                      error={errors.estimated_hours?.message}
                    />
                  )}
                />
              </View>
            </View>

            <Controller
              control={control}
              name="tagsText"
              render={({ field: { value, onChange } }) => (
                <Input
                  label="Tags (comma-separated)"
                  placeholder="auth, mobile, ui"
                  value={value ?? ''}
                  onChangeText={onChange}
                />
              )}
            />
          </ScrollView>

          <View style={styles.footer}>
            <Button title="Cancel" variant="outline" onPress={() => setOpen(false)} />
            <Button
              title={assignButtonTitle}
              loading={createTasksBulk.isPending}
              disabled={interns.length === 0}
              onPress={handleSubmit(onSubmit)}
            />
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
    maxWidth: 540,
    maxHeight: '90%',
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
  body: {
    maxHeight: 460,
  },
  bodyContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  fieldGroup: {
    gap: 6,
  },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primaryLight,
    backgroundColor: colors.primaryTint,
  },
  uploadBtnText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  removeFileBtn: {
    padding: 4,
  },
  assignHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.heading,
  },
  allBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
    borderWidth: 1,
    borderColor: colors.blue,
  },
  allBtnActive: {
    backgroundColor: colors.blue,
  },
  allBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.blue,
  },
  allBtnTextActive: {
    color: colors.white,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primary,
  },
  errText: {
    fontSize: 12,
    color: colors.red,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
});
