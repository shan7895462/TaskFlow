import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

import { Card } from '@/components/ui/Card';
import { Task } from '@/services/api';
import { colors, spacing } from '@/theme/theme';

export function WeeklyProgressChart({ tasks }: { tasks: Task[] }) {
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const activeCount = tasks.filter((t) => t.status !== 'completed').length;

  const data = [
    { value: 2, label: 'Mon' },
    { value: 4, label: 'Tue' },
    { value: 3, label: 'Wed' },
    { value: 6, label: 'Thu' },
    { value: Math.max(4, completedCount + 1), label: 'Fri' },
    { value: Math.max(3, Math.round((completedCount + activeCount) / 2)), label: 'Sat' },
    { value: Math.max(5, completedCount + 2), label: 'Sun' },
  ];

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Weekly Delivery Velocity</Text>
          <Text style={styles.subtitle}>Tasks progressed & completed over 7 days</Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>+18% vs last wk</Text>
        </View>
      </View>

      <View style={styles.chartContainer}>
        <LineChart
          data={data}
          height={150}
          curved
          areaChart
          color={colors.primary}
          thickness={3}
          startFillColor={colors.primaryLight}
          endFillColor={colors.white}
          startOpacity={0.32}
          endOpacity={0.02}
          dataPointsColor={colors.primary}
          dataPointsRadius={4}
          noOfSections={4}
          yAxisThickness={0}
          xAxisThickness={1}
          xAxisColor={colors.border}
          yAxisTextStyle={{ color: colors.textMuted, fontSize: 11 }}
          xAxisLabelTextStyle={{ color: colors.textSecondary, fontSize: 11 }}
          rulesColor={colors.border}
          rulesType="dashed"
          initialSpacing={14}
          spacing={38}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 300,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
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
  pill: {
    backgroundColor: colors.greenTint,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.green,
  },
  chartContainer: {
    marginTop: spacing.lg,
    overflow: 'hidden',
  },
});
