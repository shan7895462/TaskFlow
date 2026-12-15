import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';

import { Card } from '@/components/ui/Card';
import { Task } from '@/services/api';
import { colors, spacing } from '@/theme/theme';

export function TaskStatusDonut({ tasks }: { tasks: Task[] }) {
  const counts = {
    todo: tasks.filter((t) => t.status === 'todo').length,
    in_progress: tasks.filter((t) => t.status === 'in_progress').length,
    in_review: tasks.filter((t) => t.status === 'in_review').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
  };

  const total = tasks.length;
  const completionPct = total > 0 ? Math.round((counts.completed / total) * 100) : 0;

  const pieData = [
    { value: counts.completed || 0.01, color: colors.green, label: 'Completed', count: counts.completed },
    { value: counts.in_progress || 0.01, color: colors.blue, label: 'In Progress', count: counts.in_progress },
    { value: counts.in_review || 0.01, color: colors.orange, label: 'In Review', count: counts.in_review },
    { value: counts.todo || 0.01, color: colors.lightBlue, label: 'To Do', count: counts.todo },
  ];

  const safeData =
    total === 0
      ? [{ value: 1, color: colors.border, label: 'No Tasks', count: 0 }]
      : pieData.filter((d) => d.count > 0);

  return (
    <Card style={styles.card}>
      <Text style={styles.title}>Task Status Breakdown</Text>
      <Text style={styles.subtitle}>Live distribution across workflow stages</Text>

      <View style={styles.body}>
        <View style={styles.chartWrap}>
          <PieChart
            data={safeData}
            donut
            radius={72}
            innerRadius={48}
            innerCircleColor={colors.white}
            centerLabelComponent={() => (
              <View style={styles.center}>
                <Text style={styles.centerPct}>{completionPct}%</Text>
                <Text style={styles.centerLabel}>Done</Text>
              </View>
            )}
          />
        </View>

        <View style={styles.legend}>
          {pieData.map((item) => (
            <View key={item.label} style={styles.legendRow}>
              <View style={styles.legendLeft}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <Text style={styles.legendLabel}>{item.label}</Text>
              </View>
              <Text style={styles.legendVal}>{item.count}</Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 280,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.heading,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  body: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  chartWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
  },
  centerPct: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.heading,
  },
  centerLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  legend: {
    flex: 1,
    minWidth: 140,
    gap: spacing.sm + 2,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  legendVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
});
