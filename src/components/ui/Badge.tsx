import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TaskPriority, TaskStatus, UserRole } from '@/services/api';
import { colors, radii, spacing } from '@/theme/theme';
import { PRIORITY_LABELS, ROLE_LABELS, STATUS_LABELS } from '@/utils/format';

type Tone = 'teal' | 'blue' | 'green' | 'orange' | 'red' | 'neutral';

const TONE_MAP: Record<Tone, { bg: string; text: string }> = {
  teal: { bg: colors.primaryTint, text: colors.primary },
  blue: { bg: colors.blueTint, text: colors.blue },
  green: { bg: colors.greenTint, text: colors.green },
  orange: { bg: colors.orangeTint, text: colors.orange },
  red: { bg: colors.redTint, text: colors.red },
  neutral: { bg: '#EEF2F8', text: colors.textSecondary },
};

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const palette = TONE_MAP[tone];
  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      <View style={[styles.dot, { backgroundColor: palette.text }]} />
      <Text style={[styles.label, { color: palette.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  const toneMap: Record<TaskStatus, Tone> = {
    todo: 'neutral',
    in_progress: 'blue',
    in_review: 'orange',
    completed: 'green',
  };
  return <Badge label={STATUS_LABELS[status]} tone={toneMap[status]} />;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const toneMap: Record<TaskPriority, Tone> = {
    low: 'neutral',
    medium: 'teal',
    high: 'orange',
    urgent: 'red',
  };
  return <Badge label={PRIORITY_LABELS[priority]} tone={toneMap[priority]} />;
}

export function RoleBadge({ role }: { role: UserRole }) {
  const toneMap: Record<UserRole, Tone> = {
    super_admin: 'blue',
    intern: 'green',
  };
  return <Badge label={ROLE_LABELS[role]} tone={toneMap[role]} />;
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.pill,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
