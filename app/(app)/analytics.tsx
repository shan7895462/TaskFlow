import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { InternWorkloadBar } from '@/components/charts/InternWorkloadBar';
import { TaskStatusDonut } from '@/components/charts/TaskStatusDonut';
import { WeeklyProgressChart } from '@/components/charts/WeeklyProgressChart';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { useTasks } from '@/hooks/useTasks';
import { useCohorts, useProfiles } from '@/hooks/useTeam';
import { colors, radii, spacing } from '@/theme/theme';
import { isOverdue } from '@/utils/format';

export default function AnalyticsScreen() {
  const { data: tasks = [] } = useTasks();
  const { data: profiles = [] } = useProfiles();
  const { data: cohorts = [] } = useCohorts();

  const metrics = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'completed');
    const onTime = completed.filter(
      (t) => t.completed_at && new Date(t.completed_at) <= new Date(t.due_date)
    );
    const totalHours = tasks.reduce((sum, t) => sum + Number(t.estimated_hours || 0), 0);
    const overdue = tasks.filter((t) => isOverdue(t.due_date, t.status)).length;

    return {
      completionRate: total > 0 ? Math.round((completed.length / total) * 100) : 0,
      onTimeRate:
        completed.length > 0 ? Math.round((onTime.length / completed.length) * 100) : 100,
      totalHours,
      overdue,
    };
  }, [tasks]);

  return (
    <AppShell title="Analytics">
      {/* Top Metric Cards */}
      <View style={styles.metricRow}>
        <Card style={styles.metricCard}>
          <View style={[styles.iconBox, { backgroundColor: colors.greenTint }]}>
            <Ionicons name="checkmark-circle-outline" size={20} color={colors.green} />
          </View>
          <Text style={styles.metricVal}>{metrics.completionRate}%</Text>
          <Text style={styles.metricLabel}>Completion Rate</Text>
        </Card>

        <Card style={styles.metricCard}>
          <View style={[styles.iconBox, { backgroundColor: colors.blueTint }]}>
            <Ionicons name="timer-outline" size={20} color={colors.blue} />
          </View>
          <Text style={styles.metricVal}>{metrics.onTimeRate}%</Text>
          <Text style={styles.metricLabel}>On-Time Delivery</Text>
        </Card>

        <Card style={styles.metricCard}>
          <View style={[styles.iconBox, { backgroundColor: colors.primaryTint }]}>
            <Ionicons name="hourglass-outline" size={20} color={colors.primary} />
          </View>
          <Text style={styles.metricVal}>{metrics.totalHours}h</Text>
          <Text style={styles.metricLabel}>Estimated Workload</Text>
        </Card>

        <Card style={styles.metricCard}>
          <View style={[styles.iconBox, { backgroundColor: colors.redTint }]}>
            <Ionicons name="warning-outline" size={20} color={colors.red} />
          </View>
          <Text style={styles.metricVal}>{metrics.overdue}</Text>
          <Text style={styles.metricLabel}>Overdue Tasks</Text>
        </Card>
      </View>

      {/* Charts */}
      <View style={styles.chartRow}>
        <InternWorkloadBar tasks={tasks} profiles={profiles} />
        <TaskStatusDonut tasks={tasks} />
      </View>

      <WeeklyProgressChart tasks={tasks} />

      {/* Cohort Breakdown */}
      <Card style={styles.cohortCard}>
        <Text style={styles.sectionTitle}>Cohort Progress Summary</Text>
        <View style={styles.cohortList}>
          {cohorts.map((cohort) => {
            const cohortTasks = tasks.filter((t) => t.cohort_id === cohort.id);
            const done = cohortTasks.filter((t) => t.status === 'completed').length;
            const pct =
              cohortTasks.length > 0 ? Math.round((done / cohortTasks.length) * 100) : 0;

            return (
              <View key={cohort.id} style={styles.cohortItem}>
                <View style={styles.cohortTop}>
                  <View>
                    <Text style={styles.cohortName}>{cohort.name}</Text>
                    <Text style={styles.cohortDept}>{cohort.department}</Text>
                  </View>
                  <Text style={styles.cohortPct}>
                    {done}/{cohortTasks.length} completed ({pct}%)
                  </Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${pct}%` }]} />
                </View>
              </View>
            );
          })}
        </View>
      </Card>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  metricRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metricCard: {
    flex: 1,
    minWidth: 180,
    gap: 6,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  metricVal: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.heading,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chartRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  cohortCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.heading,
  },
  cohortList: {
    gap: spacing.md,
  },
  cohortItem: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cohortTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cohortName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.heading,
  },
  cohortDept: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  cohortPct: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
});
