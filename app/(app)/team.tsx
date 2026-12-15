import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppShell } from '@/components/layout/AppShell';
import { Avatar } from '@/components/ui/Avatar';
import { Badge, RoleBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useTasks } from '@/hooks/useTasks';
import { useCohorts, useProfiles } from '@/hooks/useTeam';
import { UserRole } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { colors, radii, spacing } from '@/theme/theme';
import { formatShortDate } from '@/utils/format';

export default function TeamScreen() {
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const user = useAuthStore((s) => s.user);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const setCreateUserModalOpen = useUIStore((s) => s.setCreateUserModalOpen);

  const { data: profiles = [] } = useProfiles();
  const { data: cohorts = [] } = useCohorts();
  const { data: tasks = [] } = useTasks();

  const isSuperAdmin = user?.role === 'super_admin';

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profiles.filter((p) => {
      if (roleFilter !== 'all' && p.role !== roleFilter) return false;
      if (q) {
        return (
          p.full_name.toLowerCase().includes(q) ||
          p.college.toLowerCase().includes(q) ||
          p.phone.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [profiles, roleFilter, searchQuery]);

  return (
    <AppShell title="Interns & Team">
      {/* Cohorts Strip */}
      <View style={styles.cohortRow}>
        {cohorts.map((cohort) => {
          const members = profiles.filter((p) => p.cohort_id === cohort.id);
          return (
            <Card key={cohort.id} style={styles.cohortCard}>
              <View style={styles.cohortTop}>
                <View style={styles.cohortIcon}>
                  <Ionicons name="school-outline" size={18} color={colors.primary} />
                </View>
                <Text style={styles.cohortDate}>
                  {formatShortDate(cohort.start_date)} – {formatShortDate(cohort.end_date)}
                </Text>
              </View>
              <Text style={styles.cohortName}>{cohort.name}</Text>
              <Text style={styles.cohortMeta}>
                {cohort.department} · {members.length} interns
              </Text>
            </Card>
          );
        })}
      </View>

      {/* Role Filter Pills + Create Accounts Action */}
      <View style={styles.toolbarRow}>
        <View style={styles.filterRow}>
          {(['all', 'intern', 'super_admin'] as const).map((role) => {
            const active = roleFilter === role;
            const label =
              role === 'all'
                ? `All (${profiles.length})`
                : role === 'super_admin'
                  ? `Super Admins (${profiles.filter((p) => p.role === 'super_admin').length})`
                  : `Interns (${profiles.filter((p) => p.role === 'intern').length})`;
            return (
              <Pressable
                key={role}
                onPress={() => setRoleFilter(role)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        {isSuperAdmin ? (
          <Button
            title="Create / Bulk Add Accounts"
            compact
            icon={<Ionicons name="person-add-outline" size={15} color={colors.white} />}
            onPress={() => setCreateUserModalOpen(true)}
          />
        ) : null}
      </View>

      {/* Members Grid */}
      <View style={styles.memberGrid}>
        {filteredProfiles.map((member) => {
          const memberTasks = tasks.filter((t) => t.assignee_id === member.id);
          const doneCount = memberTasks.filter((t) => t.status === 'completed').length;
          const pct =
            memberTasks.length > 0 ? Math.round((doneCount / memberTasks.length) * 100) : 0;

          return (
            <Card key={member.id} style={styles.memberCard}>
              <View style={styles.memberHeader}>
                <Avatar name={member.full_name} size={42} />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.full_name}</Text>
                  <Text style={styles.memberTitle}>
                    {member.title} · {member.department}
                  </Text>
                </View>
                <RoleBadge role={member.role} />
              </View>

              {member.bio ? (
                <Text style={styles.memberBio} numberOfLines={2}>
                  {member.bio}
                </Text>
              ) : null}

              <View style={styles.metaList}>
                {member.college ? (
                  <View style={styles.metaRow}>
                    <Ionicons name="school-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.metaText}>{member.college}</Text>
                  </View>
                ) : null}
                {member.phone ? (
                  <View style={styles.metaRow}>
                    <Ionicons name="call-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.metaText}>{member.phone}</Text>
                  </View>
                ) : null}
                {member.start_date || member.end_date ? (
                  <View style={styles.metaRow}>
                    <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.metaText}>
                      {member.start_date ? formatShortDate(member.start_date) : '—'} →{' '}
                      {member.end_date ? formatShortDate(member.end_date) : '—'}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.metaRow}>
                  <Ionicons name="mail-outline" size={14} color={colors.textMuted} />
                  <Text style={styles.metaText} numberOfLines={1}>
                    {member.email}
                  </Text>
                  {member.email_verified ? <Badge label="Verified" tone="green" /> : null}
                </View>
              </View>

              {member.role === 'intern' ? (
                <View style={styles.progressBox}>
                  <View style={styles.progressTop}>
                    <Text style={styles.progressLabel}>Completion</Text>
                    <Text style={styles.progressVal}>
                      {doneCount}/{memberTasks.length} ({pct}%)
                    </Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${pct}%` }]} />
                  </View>
                </View>
              ) : null}
            </Card>
          );
        })}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  cohortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  cohortCard: {
    flex: 1,
    minWidth: 260,
    gap: 6,
  },
  cohortTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cohortIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cohortDate: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  cohortName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.heading,
    marginTop: 4,
  },
  cohortMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  toolbarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pillTextActive: {
    color: colors.white,
  },
  memberGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  memberCard: {
    flex: 1,
    minWidth: 290,
    gap: spacing.sm + 2,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.heading,
  },
  memberTitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  memberBio: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  metaList: {
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 7,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  progressBox: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  progressVal: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.heading,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
});
