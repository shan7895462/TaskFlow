import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { colors, radii, shadows, spacing } from '@/theme/theme';

export function TopBar({ isDesktop, title }: { isDesktop: boolean; title: string }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const toggleDrawer = useUIStore((s) => s.toggleDrawer);
  const searchQuery = useUIStore((s) => s.searchQuery);
  const setSearchQuery = useUIStore((s) => s.setSearchQuery);
  const setCreateTaskModalOpen = useUIStore((s) => s.setCreateTaskModalOpen);
  const setCreateUserModalOpen = useUIStore((s) => s.setCreateUserModalOpen);
  const { data: notifications = [] } = useNotifications();

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <View style={styles.wrapper}>
      <View style={styles.leftRow}>
        {!isDesktop ? (
          <Pressable
            onPress={toggleDrawer}
            style={({ pressed }) => [styles.menuBtn, pressed && { opacity: 0.75 }]}
            accessibilityLabel="Open navigation menu"
          >
            <Ionicons name="menu-outline" size={22} color={colors.heading} />
          </Pressable>
        ) : null}
        <Text style={styles.pageTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {/* Pill Search Bar */}
      <View style={styles.searchPill}>
        <Ionicons name="search-outline" size={16} color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search tasks, tags, interns..."
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
        />
        {searchQuery.length > 0 ? (
          <Pressable onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={16} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* Right Actions */}
      <View style={styles.rightRow}>
        {isSuperAdmin ? (
          <>
            {isDesktop ? (
              <Button
                title="Create Accounts"
                variant="outline"
                compact
                icon={<Ionicons name="person-add-outline" size={15} color={colors.heading} />}
                onPress={() => setCreateUserModalOpen(true)}
              />
            ) : null}
            <Button
              title={isDesktop ? 'Assign Task' : 'New'}
              compact
              icon={<Ionicons name="add" size={16} color={colors.white} />}
              onPress={() => setCreateTaskModalOpen(true)}
            />
          </>
        ) : null}

        <Pressable
          onPress={() => router.push('/(app)/notifications')}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.8 }]}
          accessibilityLabel="Notifications"
        >
          <Ionicons name="notifications-outline" size={20} color={colors.heading} />
          {unreadCount > 0 ? (
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
            </View>
          ) : null}
        </Pressable>

        {user ? (
          <Pressable
            onPress={() => router.push('/(app)/settings')}
            style={({ pressed }) => [styles.avatarBtn, pressed && { opacity: 0.85 }]}
          >
            <Avatar name={user.full_name} size={34} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.heading,
  },
  searchPill: {
    flex: 1,
    minWidth: 190,
    maxWidth: 400,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md + 2,
    height: 38,
    ...shadows.soft,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.heading,
    paddingVertical: 4,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    position: 'relative',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notifBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  avatarBtn: {
    borderRadius: 17,
  },
});
