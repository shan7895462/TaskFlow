import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import * as DocumentPicker from 'expo-document-picker';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useCreateSubmission, useReviewSubmission } from '@/hooks/useTasks';
import {
  ReviewFormValues,
  reviewSchema,
  SubmissionFormValues,
  submissionSchema,
} from '@/schemas/task.schema';
import { Profile, Task, TaskSubmission } from '@/services/api';
import { colors, radii, spacing } from '@/theme/theme';
import { formatRelativeTime } from '@/utils/format';

export function SubmissionReviewBox({
  task,
  user,
  submissions,
}: {
  task: Task;
  user: Profile;
  submissions: TaskSubmission[];
}) {
  const createSubmission = useCreateSubmission();
  const reviewSubmission = useReviewSubmission();
  const [pickedFile, setPickedFile] = useState<{
    name: string;
    uri: string;
    mimeType?: string;
  } | null>(null);

  const isInternOwner = user.id === task.assignee_id;
  const canReview = user.role === 'super_admin';
  const latestPending = submissions.find((s) => s.status === 'pending');

  const submitForm = useForm<SubmissionFormValues>({
    resolver: zodResolver(submissionSchema),
    defaultValues: { summary: '' },
  });

  const reviewForm = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { review_notes: '' },
  });

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setPickedFile({
          name: asset.name,
          uri: asset.uri,
          mimeType: asset.mimeType,
        });
      }
    } catch {
      // Ignore picker cancel
    }
  };

  const handleSubmitDeliverable = async (values: SubmissionFormValues) => {
    await createSubmission.mutateAsync({
      task_id: task.id,
      summary: values.summary,
      attachment_name: pickedFile?.name ?? null,
      attachment_uri: pickedFile?.uri ?? null,
      attachment_mime: pickedFile?.mimeType ?? null,
    });
    submitForm.reset();
    setPickedFile(null);
  };

  const handleReview = (decision: 'approved' | 'changes_requested') =>
    reviewForm.handleSubmit(async (values) => {
      if (!latestPending) return;
      await reviewSubmission.mutateAsync({
        submission_id: latestPending.id,
        task_id: task.id,
        decision,
        review_notes: values.review_notes,
      });
      reviewForm.reset();
    });

  return (
    <Card style={styles.card}>
      <Text style={styles.sectionTitle}>Deliverables & Review</Text>

      {/* Intern Deliverable Submission Form */}
      {isInternOwner && task.status !== 'completed' ? (
        <View style={styles.formBox}>
          <Controller
            control={submitForm.control}
            name="summary"
            render={({ field: { value, onChange } }) => (
              <Input
                label="Submit Deliverable for Review"
                placeholder="Summarize your solution, PR link, or verification notes..."
                multiline
                value={value}
                onChangeText={onChange}
                error={submitForm.formState.errors.summary?.message}
              />
            )}
          />

          <View style={styles.attachRow}>
            <Pressable onPress={handlePickDocument} style={styles.attachBtn}>
              <Ionicons name="attach-outline" size={16} color={colors.primary} />
              <Text style={styles.attachText}>
                {pickedFile ? pickedFile.name : 'Attach deliverable file (optional)'}
              </Text>
            </Pressable>
            <Button
              title="Submit for Review"
              loading={createSubmission.isPending}
              onPress={submitForm.handleSubmit(handleSubmitDeliverable)}
            />
          </View>
        </View>
      ) : null}

      {/* Super Admin Review Actions */}
      {canReview && latestPending ? (
        <View style={styles.reviewBox}>
          <Text style={styles.reviewHeading}>Pending Submission Review</Text>
          <Controller
            control={reviewForm.control}
            name="review_notes"
            render={({ field: { value, onChange } }) => (
              <Input
                label="Reviewer Feedback"
                placeholder="Write approval notes or requested changes..."
                multiline
                value={value}
                onChangeText={onChange}
                error={reviewForm.formState.errors.review_notes?.message}
              />
            )}
          />
          <View style={styles.reviewActions}>
            <Button
              title="Request Changes"
              variant="outline"
              loading={reviewSubmission.isPending}
              onPress={handleReview('changes_requested')}
            />
            <Button
              title="Approve & Complete"
              loading={reviewSubmission.isPending}
              onPress={handleReview('approved')}
            />
          </View>
        </View>
      ) : null}

      {/* Submission History */}
      {submissions.length === 0 ? (
        <Text style={styles.emptyText}>No deliverables submitted yet.</Text>
      ) : (
        <View style={styles.list}>
          {submissions.map((sub) => (
            <View key={sub.id} style={styles.item}>
              <View style={styles.itemTop}>
                <Badge
                  label={
                    sub.status === 'approved'
                      ? 'Approved'
                      : sub.status === 'changes_requested'
                        ? 'Changes Requested'
                        : 'Pending Review'
                  }
                  tone={
                    sub.status === 'approved'
                      ? 'green'
                      : sub.status === 'changes_requested'
                        ? 'orange'
                        : 'blue'
                  }
                />
                <Text style={styles.timeText}>{formatRelativeTime(sub.created_at)}</Text>
              </View>
              <Text style={styles.summaryText}>{sub.summary}</Text>
              {sub.attachment_name ? (
                <View style={styles.fileChip}>
                  <Ionicons name="document-outline" size={14} color={colors.blue} />
                  <Text style={styles.fileText}>{sub.attachment_name}</Text>
                </View>
              ) : null}
              {sub.review_notes ? (
                <View style={styles.noteBox}>
                  <Text style={styles.noteLabel}>Super Admin Feedback:</Text>
                  <Text style={styles.noteBody}>{sub.review_notes}</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.heading,
  },
  formBox: {
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  attachRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  attachText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  reviewBox: {
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.orangeTint,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#F6D9A7',
  },
  reviewHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.heading,
  },
  reviewActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  list: {
    gap: spacing.md,
  },
  item: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    gap: spacing.sm,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  summaryText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.heading,
  },
  fileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.blueTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  fileText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.blue,
  },
  noteBox: {
    marginTop: 2,
    padding: spacing.sm + 2,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    gap: 2,
  },
  noteLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  noteBody: {
    fontSize: 13,
    color: colors.heading,
  },
});
