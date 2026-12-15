import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppShell } from '@/components/layout/AppShell';
import { SubmissionReviewBox } from '@/components/tasks/SubmissionReviewBox';
import { Avatar } from '@/components/ui/Avatar';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import {
  useAddComment,
  useDeleteTask,
  useTaskComments,
  useTaskDetail,
  useTaskSubmissions,
  useUpdateTask,
} from '@/hooks/useTasks';
import { useProfiles } from '@/hooks/useTeam';
import { TaskStatus } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { colors, radii, spacing } from '@/theme/theme';
import { formatRelativeTime, formatShortDate, isOverdue, STATUS_LABELS } from '@/utils/format';

const STATUS_FLOW: TaskStatus[] = ['todo', 'in_progress', 'in_review', 'completed'];

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const taskId = Array.isArray(id) ? id[0] : id ?? '';
  const router = useRouter();

  const user = useAuthStore((s) => s.user);
  const { data: task, isLoading } = useTaskDetail(taskId);
  const { data: submissions = [] } = useTaskSubmissions(taskId);
  const { data: comments = [] } = useTaskComments(taskId);
  const { data: profiles = [] } = useProfiles();

  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const addComment = useAddComment();

  const [commentText, setCommentText] = useState('');

  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles]
  );

  if (isLoading) {
    return (
      <AppShell title="Task Detail">
        <View style={styles.centerLoader}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </AppShell>
    );
  }

  if (!task || !user) {
    return (
      <AppShell title="Task Detail">
        <EmptyState
          icon="alert-circle-outline"
          title="Task not found"
          description="This task may have been removed or is unavailable."
          action={<Button title="Back to Tasks" onPress={() => router.replace('/(app)/tasks')} />}
        />
      </AppShell>
    );
  }

  const assignee = profileMap.get(task.assignee_id);
  const creator = profileMap.get(task.created_by);
  const overdue = isOverdue(task.due_date, task.status);
  const canDelete = user.role === 'super_admin' || user.id === task.created_by;
  const canChangeStatus = user.role === 'super_admin' || user.id === task.assignee_id;

  const handleStatusChange = async (next: TaskStatus) => {
    if (next === task.status) return;
    await updateTask.mutateAsync({ id: task.id, patch: { status: next } });
  };

  const handleDelete = async () => {
    await deleteTask.mutateAsync(task.id);
    router.replace('/(app)/tasks');
  };

  const handleSendComment = async () => {
    if (!commentText.trim()) return;
    await addComment.mutateAsync({ taskId: task.id, body: commentText });
    setCommentText('');
  };

  return (
    <AppShell title="Task Detail">
      <View style={styles.topNav}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={16} color={colors.heading} />
          <Text style={styles.backText}>Back to Tasks</Text>
        </Pressable>
        {canDelete ? (
          <Button
            title="Delete Task"
            variant="danger"
            compact
            loading={deleteTask.isPending}
            onPress={handleDelete}
          />
        ) : null}
      </View>

      {/* Main Task Card */}
      <Card style={styles.headerCard}>
        <View style={styles.badgesRow}>
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          <View style={[styles.duePill, overdue && styles.duePillOverdue]}>
            <Ionicons
              name="calendar-outline"
              size={13}
              color={overdue ? colors.red : colors.textSecondary}
            />
            <Text style={[styles.dueText, overdue && styles.dueTextOverdue]}>
              Due {formatShortDate(task.due_date)}
            </Text>
          </View>
          <View style={styles.duePill}>
            <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
            <Text style={styles.dueText}>{task.estimated_hours} hrs est.</Text>
          </View>
        </View>

        <Text style={styles.title}>{task.title}</Text>
        <Text style={styles.description}>{task.description}</Text>

        {task.attachment_name ? (
          <Pressable
            onPress={() => {
              if (!task.attachment_url) return;
              if (Platform.OS === 'web' && typeof document !== 'undefined') {
                const a = document.createElement('a');
                a.href = task.attachment_url;
                a.download = task.attachment_name ?? 'attachment';
                a.target = '_blank';
                a.click();
              } else {
                Linking.openURL(task.attachment_url).catch(() => {});
              }
            }}
            style={styles.attachmentCard}
          >
            <View style={styles.attachmentIcon}>
              <Ionicons name="document-attach-outline" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.attachmentName}>{task.attachment_name}</Text>
              <Text style={styles.attachmentHint}>
                {task.attachment_url ? 'Click to open / download attached file' : 'Attached brief'}
              </Text>
            </View>
            {task.attachment_url ? (
              <Ionicons name="download-outline" size={18} color={colors.primary} />
            ) : null}
          </Pressable>
        ) : null}

        {task.tags.length > 0 ? (
          <View style={styles.tagRow}>
            {task.tags.map((tag) => (
              <View key={tag} style={styles.tag}>
                <Text style={styles.tagText}>#{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.peopleGrid}>
          <View style={styles.personCard}>
            <Text style={styles.personLabel}>Assigned Intern</Text>
            <View style={styles.personRow}>
              <Avatar name={assignee?.full_name ?? 'Intern'} size={34} />
              <View>
                <Text style={styles.personName}>{assignee?.full_name ?? 'Unknown'}</Text>
                <Text style={styles.personRole}>
                  {assignee?.college ? `${assignee.college} · ` : ''}
                  {assignee?.title ?? 'Intern'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.personCard}>
            <Text style={styles.personLabel}>Assigned By</Text>
            <View style={styles.personRow}>
              <Avatar name={creator?.full_name ?? 'Super Admin'} size={34} />
              <View>
                <Text style={styles.personName}>{creator?.full_name ?? 'Super Admin'}</Text>
                <Text style={styles.personRole}>{creator?.title ?? 'Super Administrator'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Workflow Stage Switcher */}
        {canChangeStatus ? (
          <View style={styles.stageBox}>
            <Text style={styles.stageLabel}>Update Workflow Stage</Text>
            <View style={styles.stageRow}>
              {STATUS_FLOW.map((stage) => {
                if (user.role === 'intern' && stage === 'completed' && task.status !== 'completed') {
                  return null;
                }
                const active = task.status === stage;
                return (
                  <Pressable
                    key={stage}
                    onPress={() => handleStatusChange(stage)}
                    style={[styles.stageChip, active && styles.stageChipActive]}
                  >
                    <Text style={[styles.stageChipText, active && styles.stageChipTextActive]}>
                      {STATUS_LABELS[stage]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </Card>

      {/* Deliverables & Super Admin Review */}
      <SubmissionReviewBox task={task} user={user} submissions={submissions} />

      {/* Discussion / Comments */}
      <Card style={styles.commentsCard}>
        <Text style={styles.sectionTitle}>Discussion ({comments.length})</Text>

        {comments.length === 0 ? (
          <Text style={styles.emptyComments}>No comments yet. Start a thread below.</Text>
        ) : (
          <View style={styles.commentList}>
            {comments.map((comment) => {
              const author = profileMap.get(comment.author_id);
              return (
                <View key={comment.id} style={styles.commentItem}>
                  <Avatar name={author?.full_name ?? 'User'} size={30} />
                  <View style={styles.commentBubble}>
                    <View style={styles.commentHeader}>
                      <Text style={styles.commentAuthor}>
                        {author?.full_name ?? 'Teammate'}
                      </Text>
                      <Text style={styles.commentTime}>
                        {formatRelativeTime(comment.created_at)}
                      </Text>
                    </View>
                    <Text style={styles.commentBody}>{comment.body}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.composerRow}>
          <View style={{ flex: 1 }}>
            <Input
              placeholder="Write an update or question..."
              value={commentText}
              onChangeText={setCommentText}
            />
          </View>
          <Button
            title="Send"
            loading={addComment.isPending}
            disabled={!commentText.trim()}
            onPress={handleSendComment}
          />
        </View>
      </Card>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  centerLoader: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.heading,
  },
  headerCard: {
    gap: spacing.md,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  duePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
  },
  duePillOverdue: {
    backgroundColor: colors.redTint,
  },
  dueText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dueTextOverdue: {
    color: colors.red,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.heading,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  attachmentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  attachmentHint: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    backgroundColor: colors.blueTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.blue,
  },
  peopleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: 4,
  },
  personCard: {
    flex: 1,
    minWidth: 220,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  personLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  personName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.heading,
  },
  personRole: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  stageBox: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  stageLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  stageRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  stageChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  stageChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stageChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  stageChipTextActive: {
    color: colors.white,
  },
  commentsCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.heading,
  },
  emptyComments: {
    fontSize: 13,
    color: colors.textMuted,
  },
  commentList: {
    gap: spacing.md,
  },
  commentItem: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    alignItems: 'flex-start',
  },
  commentBubble: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 4,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  commentTime: {
    fontSize: 11,
    color: colors.textMuted,
  },
  commentBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.heading,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginTop: 4,
  },
});
