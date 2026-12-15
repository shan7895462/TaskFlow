import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/useNotifications';
import { colors, radii, spacing } from '@/theme/theme';
import { formatRelativeTime } from '@/utils/format';

export default function NotificationsScreen() {
  const router = useRouter();
  const { data: notifications = [] } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <AppShell title="Notifications">
      <View style={styles.headerRow}>
        <Text style={styles.subtitle}>
          {unreadCount > 0 ? `${unreadCount} unread updates` : 'All notifications caught up'}
        </Text>
        {unreadCount > 0 ? (
          <Button
            title="Mark all as read"
            variant="outline"
            compact
            loading={markAllRead.isPending}
            onPress={() => markAllRead.mutate()}
          />
        ) : null}
      </View>

      {notifications.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title="No notifications yet"
          description="Task assignments, review decisions, and comments will appear here."
        />
      ) : (
        <Card style={styles.listCard} padded={false}>
          {notifications.map((item, idx) => (
            <Pressable
              key={item.id}
              onPress={async () => {
                if (!item.is_read) {
                  await markRead.mutateAsync(item.id);
                }
                if (item.task_id) {
                  router.push(`/(app)/tasks/${item.task_id}`);
                }
              }}
              style={[
                styles.row,
                idx > 0 && styles.divider,
                !item.is_read && styles.unreadRow,
              ]}
            >
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: item.is_read ? colors.background : colors.primaryTint },
                ]}
              >
                <Ionicons
                  name={
                    item.type === 'review'
                      ? 'checkmark-done-outline'
                      : item.type === 'comment'
                        ? 'chatbubble-ellipses-outline'
                        : 'flash-outline'
                  }
                  size={18}
                  color={item.is_read ? colors.textMuted : colors.primary}
                />
              </View>
              <View style={styles.body}>
                <View style={styles.titleRow}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.time}>{formatRelativeTime(item.created_at)}</Text>
                </View>
                <Text style={styles.desc}>{item.body}</Text>
              </View>
              {!item.is_read ? <View style={styles.unreadDot} /> : null}
            </Pressable>
          ))}
        </Card>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  listCard: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  unreadRow: {
    backgroundColor: '#F7FBFE',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.heading,
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
  },
  desc: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
});
