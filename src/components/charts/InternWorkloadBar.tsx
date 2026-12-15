import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';

import { Card } from '@/components/ui/Card';
import { Profile, Task } from '@/services/api';
import { colors, spacing } from '@/theme/theme';

export function InternWorkloadBar({
  tasks,
  profiles,
}: {
  tasks: Task[];
  profiles: Profile[];
}) {
  const interns = profiles.filter((p) => p.role === 'intern').slice(0, 6);

  const barData = interns.map((intern, index) => {
    const count = tasks.filter((t) => t.assignee_id === intern.id).length;
    const firstName = intern.full_name.split(' ')[0];
    return {
      value: count,
      label: firstName,
      frontColor: index % 2 === 0 ? colors.primary : colors.blue,
    };
  });

  return (
    <Card style={styles.card}>
      <Text style={styles.title}>Tasks by Intern</Text>
      <Text style={styles.subtitle}>Active and completed task distribution</Text>

      <View style={styles.chartWrap}>
        {barData.length > 0 ? (
          <BarChart
            data={barData}
            height={160}
            barWidth={26}
            spacing={24}
            roundedTop
            noOfSections={4}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor={colors.border}
            rulesColor={colors.border}
            rulesType="dashed"
            yAxisTextStyle={{ color: colors.textMuted, fontSize: 11 }}
            xAxisLabelTextStyle={{ color: colors.textSecondary, fontSize: 11 }}
          />
        ) : (
          <Text style={styles.empty}>No intern data available.</Text>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 300,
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
  chartWrap: {
    marginTop: spacing.lg,
    overflow: 'hidden',
  },
  empty: {
    fontSize: 13,
    color: colors.textMuted,
    paddingVertical: spacing.xl,
  },
});
