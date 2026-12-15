import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { TaskStatusDonut } from '@/components/charts/TaskStatusDonut';
import { WeeklyProgressChart } from '@/components/charts/WeeklyProgressChart';
import { AppShell } from '@/components/layout/AppShell';
import { TaskCard } from '@/components/tasks/TaskCard';
import { RoleBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useNotifications } from '@/hooks/useNotifications';
import { useTasks } from '@/hooks/useTasks';
import { useProfiles } from '@/hooks/useTeam';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { colors, radii, spacing } from '@/theme/theme';
import { formatRelativeTime, isOverdue } from '@/utils/format';

interface KpiCardItem {
  label: string;
  value: number;
  sublabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  tint: string;
}

export default function DashboardScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isFourCol = width >= 860;

  const user = useAuthStore((s) => s.user);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const setCreateTaskModalOpen = useUIStore((s) => s.setCreateTaskModalOpen);
  const setCreateUserModalOpen = useUIStore((s) => s.setCreateUserModalOpen);

  const { data: tasks = [] } = useTasks();
  const { data: profiles = [] } = useProfiles();
  const { data: notifications = [] } = useNotifications();

  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [tasks, searchQuery]);

  const kpis: KpiCardItem[] = useMemo(() => {
    const total = filteredTasks.length;
    const inProgress = filteredTasks.filter((t) => t.status === 'in_progress').length;
    const inReview = filteredTasks.filter((t) => t.status === 'in_review').length;
    const completed = filteredTasks.filter((t) => t.status === 'completed').length;
    const overdueCount = filteredTasks.filter((t) => isOverdue(t.due_date, t.status)).length;

    return [
      {
        label: 'Assigned Tasks',
        value: total,
        sublabel: `${filteredTasks.filter((t) => t.status === 'todo').length} waiting to start`,
        icon: 'layers-outline',
        accent: colors.blue,
        tint: colors.blueTint,
      },
      {
        label: 'In Progress',
        value: inProgress,
        sublabel: 'Currently active',
        icon: 'flash-outline',
        accent: colors.primary,
        tint: colors.primaryTint,
      },
      {
        label: 'Awaiting Review',
        value: inReview,
        sublabel: overdueCount > 0 ? `${overdueCount} overdue` : 'All on schedule',
        icon: 'hourglass-outline',
        accent: overdueCount > 0 ? colors.red : colors.orange,
        tint: overdueCount > 0 ? colors.redTint : colors.orangeTint,
      },
      {
        label: 'Completed',
        value: completed,
        sublabel: `${total > 0 ? Math.round((completed / total) * 100) : 0}% completion rate`,
        icon: 'checkmark-done-outline',
        accent: colors.green,
        tint: colors.greenTint,
      },
    ];
  }, [filteredTasks]);

  const upcomingTasks = useMemo(
    () =>
      [...filteredTasks]
        .filter((t) => t.status !== 'completed')
        .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())
        .slice(0, 4),
    [filteredTasks]
  );

  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <AppShell title="Dashboard">
      {/* Greeting Banner */}
      <Card style={styles.heroCard}>
        <View style={styles.heroLeft}>
          <View style={styles.heroMetaRow}>
            {user ? <RoleBadge role={user.role} /> : null}
            <Text style={styles.heroDept}>{user?.department}</Text>
          </View>
          <Text style={styles.heroTitle}>
            Welcome back, {user?.full_name.split(' ')[0] ?? 'Team'}
          </Text>
          <Text style={styles.heroDesc}>
            {isSuperAdmin
              ? 'Create intern accounts, assign tasks to all interns in one click, and review deliverables.'
              : 'Focus on your active milestones, update progress, and submit deliverables for review.'}
          </Text>
        </View>
        <View style={styles.heroActions}>
          <Button
            title="View All Tasks"
            variant="outline"
            compact
            onPress={() => router.push('/(app)/tasks')}
          />
          {isSuperAdmin ? (
            <>
              <Button
                title="Create Accounts"
                variant="secondary"
                compact
                icon={<Ionicons name="person-add-outline" size={15} color={colors.primary} />}
                onPress={() => setCreateUserModalOpen(true)}
              />
              <Button
                title="Assign Task"
                compact
                icon={<Ionicons name="add" size={16} color={colors.white} />}
                onPress={() => setCreateTaskModalOpen(true)}
              />
            </>
          ) : null}
        </View>
      </Card>

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        {kpis.map((item) => (
          <Card
            key={item.label}
            style={[styles.kpiCard, isFourCol ? styles.kpiQuarter : styles.kpiHalf]}
          >
            <View style={styles.kpiTop}>
              <Text style={styles.kpiLabel} numberOfLines={1}>
                {item.label}
              </Text>
              <View style={[styles.kpiIcon, { backgroundColor: item.tint }]}>
                <Ionicons name={item.icon} size={17} color={item.accent} />
              </View>
            </View>
            <Text style={styles.kpiValue}>{item.value}</Text>
            <Text style={styles.kpiSub} numberOfLines={1}>
              {item.sublabel}
            </Text>
          </Card>
        ))}
      </View>

      {/* Charts Row */}
      <View style={styles.chartsRow}>
        <WeeklyProgressChart tasks={filteredTasks} />
        <TaskStatusDonut tasks={filteredTasks} />
      </View>

      {/* Priority Tasks & Activity Split */}
      <View style={styles.bottomRow}>
        <View style={styles.tasksCol}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming & Active Tasks</Text>
            <Pressable onPress={() => router.push('/(app)/tasks')}>
              <Text style={styles.sectionLink}>See all</Text>
            </Pressable>
          </View>

          {upcomingTasks.length === 0 ? (
            <EmptyState
              icon="checkmark-circle-outline"
              title="All caught up!"
              description="No active tasks match your current search filter."
            />
          ) : (
            <View style={styles.taskStack}>
              {upcomingTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  assignee={profileMap.get(task.assignee_id)}
                  onPress={() => router.push(`/(app)/tasks/${task.id}`)}
                />
              ))}
            </View>
          )}
        </View>

        <View style={styles.activityCol}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Updates</Text>
            <Pressable onPress={() => router.push('/(app)/notifications')}>
              <Text style={styles.sectionLink}>View inbox</Text>
            </Pressable>
          </View>

          <Card style={styles.activityCard}>
            {notifications.length === 0 ? (
              <Text style={styles.emptyActivity}>No recent notifications.</Text>
            ) : (
              notifications.slice(0, 5).map((n, index) => (
                <Pressable
                  key={n.id}
                  onPress={() =>
                    n.task_id
                      ? router.push(`/(app)/tasks/${n.task_id}`)
                      : router.push('/(app)/notifications')
                  }
                  style={[styles.activityItem, index > 0 && styles.activityDivider]}
                >
                  <View
                    style={[
                      styles.activityDot,
                      { backgroundColor: n.is_read ? colors.border : colors.primary },
                    ]}
                  />
                  <View style={styles.activityBody}>
                    <Text style={styles.activityTitle}>{n.title}</Text>
                    <Text style={styles.activitySub} numberOfLines={2}>
                      {n.body}
                    </Text>
                    <Text style={styles.activityTime}>{formatRelativeTime(n.created_at)}</Text>
                  </View>
                </Pressable>
              ))
            )}
          </Card>
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  heroLeft: {
    flex: 1,
    minWidth: 240,
    gap: 4,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroDept: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.heading,
  },
  heroDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  kpiCard: {
    gap: 4,
  },
  kpiQuarter: {
    flex: 1,
    minWidth: 165,
  },
  kpiHalf: {
    width: '48%',
    flexGrow: 1,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  kpiIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.heading,
  },
  kpiSub: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
  },
  chartsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md + 2,
  },
  bottomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md + 2,
  },
  tasksCol: {
    flex: 1.4,
    minWidth: 290,
    gap: spacing.sm + 2,
  },
  activityCol: {
    flex: 1,
    minWidth: 270,
    gap: spacing.sm + 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.heading,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  taskStack: {
    gap: spacing.md,
  },
  activityCard: {
    gap: 0,
    paddingVertical: spacing.xs,
  },
  emptyActivity: {
    fontSize: 13,
    color: colors.textMuted,
    padding: spacing.md,
  },
  activityItem: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  activityDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
  },
  activityBody: {
    flex: 1,
    gap: 2,
  },
  activityTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  activitySub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  activityTime: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
    borderRadius: radii.sm,
  },
});
