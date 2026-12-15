import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { AppShell } from '@/components/layout/AppShell';
import { TaskCard } from '@/components/tasks/TaskCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useTasks } from '@/hooks/useTasks';
import { useProfiles } from '@/hooks/useTeam';
import { TaskPriority, TaskStatus } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { colors, radii, spacing } from '@/theme/theme';
import { STATUS_LABELS } from '@/utils/format';

const STATUS_TABS: { value: TaskStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'in_review', label: 'In Review' },
  { value: 'completed', label: 'Completed' },
];

const PRIORITY_CHIPS: { value: TaskPriority | 'all'; label: string }[] = [
  { value: 'all', label: 'Any Priority' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export default function TasksScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTwoCol = width >= 920;

  const user = useAuthStore((s) => s.user);
  const {
    searchQuery,
    statusFilter,
    priorityFilter,
    taskViewMode,
    setStatusFilter,
    setPriorityFilter,
    setTaskViewMode,
    setCreateTaskModalOpen,
  } = useUIStore();

  const { data: tasks = [] } = useTasks();
  const { data: profiles = [] } = useProfiles();

  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p])),
    [profiles]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (q) {
        const assigneeName = profileMap.get(t.assignee_id)?.full_name.toLowerCase() ?? '';
        const matches =
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          assigneeName.includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, searchQuery, profileMap]);

  const canAssign = user?.role === 'super_admin';

  return (
    <AppShell title="Tasks">
      {/* Controls Card */}
      <Card style={styles.controlsCard}>
        <View style={styles.topRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillRow}
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              const count =
                tab.value === 'all'
                  ? tasks.length
                  : tasks.filter((t) => t.status === tab.value).length;
              return (
                <Pressable
                  key={tab.value}
                  onPress={() => setStatusFilter(tab.value)}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                >
                  <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                    {tab.label} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.viewToggleRow}>
            <View style={styles.segmented}>
              <Pressable
                onPress={() => setTaskViewMode('list')}
                style={[styles.segBtn, taskViewMode === 'list' && styles.segBtnActive]}
              >
                <Ionicons
                  name="list-outline"
                  size={16}
                  color={taskViewMode === 'list' ? colors.primary : colors.textSecondary}
                />
                <Text style={[styles.segText, taskViewMode === 'list' && styles.segTextActive]}>
                  List
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTaskViewMode('board')}
                style={[styles.segBtn, taskViewMode === 'board' && styles.segBtnActive]}
              >
                <Ionicons
                  name="albums-outline"
                  size={16}
                  color={taskViewMode === 'board' ? colors.primary : colors.textSecondary}
                />
                <Text style={[styles.segText, taskViewMode === 'board' && styles.segTextActive]}>
                  Board
                </Text>
              </Pressable>
            </View>

            {canAssign ? (
              <Button
                title="New Task"
                compact
                icon={<Ionicons name="add" size={16} color={colors.white} />}
                onPress={() => setCreateTaskModalOpen(true)}
              />
            ) : null}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.priorityRow}
        >
          {PRIORITY_CHIPS.map((chip) => {
            const active = priorityFilter === chip.value;
            return (
              <Pressable
                key={chip.value}
                onPress={() => setPriorityFilter(chip.value)}
                style={[styles.priorityChip, active && styles.priorityChipActive]}
              >
                <Text style={[styles.priorityText, active && styles.priorityTextActive]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </Card>

      {/* Task Content */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon="checkbox-outline"
          title="No tasks found"
          description="Try clearing your search or status filter, or create a new task."
          action={
            canAssign ? (
              <Button
                title="Assign Task"
                onPress={() => setCreateTaskModalOpen(true)}
              />
            ) : undefined
          }
        />
      ) : taskViewMode === 'list' ? (
        <View style={[styles.grid, isTwoCol && styles.gridTwoCol]}>
          {filteredTasks.map((task) => (
            <View key={task.id} style={isTwoCol ? styles.gridItemHalf : styles.gridItemFull}>
              <TaskCard
                task={task}
                assignee={profileMap.get(task.assignee_id)}
                onPress={() => router.push(`/(app)/tasks/${task.id}`)}
              />
            </View>
          ))}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.board}>
          {(['todo', 'in_progress', 'in_review', 'completed'] as TaskStatus[]).map((stage) => {
            const laneTasks = filteredTasks.filter((t) => t.status === stage);
            return (
              <View key={stage} style={styles.lane}>
                <View style={styles.laneHeader}>
                  <Text style={styles.laneTitle}>{STATUS_LABELS[stage]}</Text>
                  <View style={styles.laneCountPill}>
                    <Text style={styles.laneCountText}>{laneTasks.length}</Text>
                  </View>
                </View>
                <View style={styles.laneCards}>
                  {laneTasks.length === 0 ? (
                    <Card style={styles.emptyLane}>
                      <Text style={styles.emptyLaneText}>No tasks</Text>
                    </Card>
                  ) : (
                    laneTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        assignee={profileMap.get(task.assignee_id)}
                        onPress={() => router.push(`/(app)/tasks/${task.id}`)}
                      />
                    ))
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  controlsCard: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  pillRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: colors.white,
  },
  viewToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 3,
  },
  segBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  segBtnActive: {
    backgroundColor: colors.white,
  },
  segText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segTextActive: {
    color: colors.primary,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  priorityChipActive: {
    backgroundColor: colors.blueTint,
    borderColor: colors.blue,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  priorityTextActive: {
    color: colors.blue,
  },
  grid: {
    gap: spacing.md,
  },
  gridTwoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItemFull: {
    width: '100%',
  },
  gridItemHalf: {
    width: '49%',
  },
  board: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  lane: {
    width: 300,
    gap: spacing.md,
  },
  laneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  laneTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.heading,
  },
  laneCountPill: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  laneCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  laneCards: {
    gap: spacing.md,
  },
  emptyLane: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyLaneText: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
