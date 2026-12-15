import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Profile, Task } from '@/services/api';
import { colors, radii, spacing } from '@/theme/theme';
import { formatShortDate, isOverdue } from '@/utils/format';

export function TaskCard({
  task,
  assignee,
  onPress,
}: {
  task: Task;
  assignee?: Profile;
  onPress: () => void;
}) {
  const overdue = isOverdue(task.due_date, task.status);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && { opacity: 0.92 }]}>
      <Card style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.badges}>
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </View>
          <View style={[styles.duePill, overdue && styles.duePillOverdue]}>
            <Ionicons
              name="calendar-outline"
              size={12}
              color={overdue ? colors.red : colors.textSecondary}
            />
            <Text style={[styles.dueText, overdue && styles.dueTextOverdue]}>
              {overdue ? 'Overdue · ' : ''}
              {formatShortDate(task.due_date)}
            </Text>
          </View>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {task.title}
        </Text>
        <Text style={styles.desc} numberOfLines={2}>
          {task.description}
        </Text>

        {task.attachment_name ? (
          <View style={styles.fileChip}>
            <Ionicons name="document-attach-outline" size={13} color={colors.primary} />
            <Text style={styles.fileText} numberOfLines={1}>
              {task.attachment_name}
            </Text>
          </View>
        ) : null}

        {task.tags.length > 0 ? (
          <View style={styles.tagRow}>
            {task.tags.slice(0, 3).map((tag) => (
              <View key={tag} style={styles.tag}>
                <Text style={styles.tagText}>#{tag}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.footer}>
          <View style={styles.assignee}>
            <Avatar name={assignee?.full_name ?? 'Intern'} size={26} />
            <Text style={styles.assigneeName} numberOfLines={1}>
              {assignee?.full_name ?? 'Unassigned'}
            </Text>
          </View>
          <View style={styles.hoursRow}>
            <Ionicons name="time-outline" size={14} color={colors.textMuted} />
            <Text style={styles.hoursText}>{task.estimated_hours}h</Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm + 2,
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  duePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
  },
  duePillOverdue: {
    backgroundColor: colors.redTint,
  },
  dueText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dueTextOverdue: {
    color: colors.red,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.heading,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  fileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryTint,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  fileText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    backgroundColor: colors.blueTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.blue,
  },
  footer: {
    marginTop: 2,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  assignee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  assigneeName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.heading,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hoursText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
