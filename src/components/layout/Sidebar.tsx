import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/Avatar';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { colors, radii, spacing } from '@/theme/theme';
import { ROLE_LABELS } from '@/utils/format';

interface NavItem {
  label: string;
  href: Href;
  match: string;
  icon: keyof typeof Ionicons.glyphMap;
  badgeCount?: number;
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const isDemo = useAuthStore((s) => s.isDemo);
  const signOut = useAuthStore((s) => s.signOut);
  const setDrawerOpen = useUIStore((s) => s.setDrawerOpen);
  const { data: notifications = [] } = useNotifications();

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', href: '/(app)/dashboard', match: '/dashboard', icon: 'grid-outline' },
    { label: 'Tasks', href: '/(app)/tasks', match: '/tasks', icon: 'checkbox-outline' },
    { label: 'Interns & Team', href: '/(app)/team', match: '/team', icon: 'people-outline' },
    { label: 'Analytics', href: '/(app)/analytics', match: '/analytics', icon: 'bar-chart-outline' },
    {
      label: 'Notifications',
      href: '/(app)/notifications',
      match: '/notifications',
      icon: 'notifications-outline',
      badgeCount: unreadCount,
    },
    { label: 'Personal Intro', href: '/(app)/settings', match: '/settings', icon: 'person-circle-outline' },
  ];

  const handlePress = (href: Href) => {
    setDrawerOpen(false);
    onNavigate?.();
    router.push(href);
  };

  const handleSignOut = async () => {
    setDrawerOpen(false);
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <LinearGradient
      colors={[colors.sidebarStart, colors.sidebarEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.2, y: 1 }}
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, spacing.lg),
          paddingBottom: Math.max(insets.bottom, spacing.md),
        },
      ]}
    >
      {/* Brand Header */}
      <View style={styles.brandBox}>
        <View style={styles.logoMark}>
          <Ionicons name="layers" size={19} color={colors.white} />
        </View>
        <View style={styles.brandText}>
          <Text style={styles.brandTitle}>TaskFlow</Text>
          <Text style={styles.brandTagline}>Plan. Assign. Achieve.</Text>
        </View>
      </View>

      {isDemo ? (
        <View style={styles.demoPill}>
          <View style={styles.demoDot} />
          <Text style={styles.demoText}>DEMO WORKSPACE</Text>
        </View>
      ) : null}

      {/* Navigation Links */}
      <ScrollView style={styles.navScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.navList}>
          {navItems.map((item) => {
            const active = pathname.includes(item.match);
            return (
              <Pressable
                key={item.match}
                onPress={() => handlePress(item.href)}
                style={({ pressed }) => [
                  styles.navItem,
                  active && styles.navItemActive,
                  pressed && !active && styles.navItemPressed,
                ]}
              >
                {active ? <View style={styles.activeIndicator} /> : null}
                <Ionicons
                  name={item.icon}
                  size={18}
                  color={active ? colors.sidebarIndicator : colors.sidebarText}
                />
                <Text style={[styles.navLabel, active && styles.navLabelActive]} numberOfLines={1}>
                  {item.label}
                </Text>
                {item.badgeCount && item.badgeCount > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.badgeCount}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Footer User Card */}
      {user ? (
        <View style={styles.footer}>
          <View style={styles.userRow}>
            <Avatar name={user.full_name} size={34} />
            <View style={styles.userInfo}>
              <Text style={styles.userName} numberOfLines={1}>
                {user.full_name}
              </Text>
              <Text style={styles.userRole} numberOfLines={1}>
                {ROLE_LABELS[user.role]} · {user.department}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={handleSignOut}
            style={({ pressed }) => [styles.signOutBtn, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="log-out-outline" size={15} color={colors.lightBlue} />
            <Text style={styles.signOutText}>Switch / Sign Out</Text>
          </Pressable>
        </View>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: spacing.md,
  },
  brandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm + 2,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(168, 221, 240, 0.35)',
  },
  brandText: {
    flex: 1,
  },
  brandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.3,
  },
  brandTagline: {
    fontSize: 11,
    color: colors.lightBlue,
    fontWeight: '500',
    marginTop: 1,
  },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginLeft: spacing.xs,
    marginBottom: spacing.md,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(34, 195, 214, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(34, 195, 214, 0.35)',
  },
  demoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.sidebarIndicator,
  },
  demoText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.lightBlue,
    letterSpacing: 0.5,
  },
  navScroll: {
    flex: 1,
  },
  navList: {
    gap: 3,
  },
  navItem: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
  },
  navItemActive: {
    backgroundColor: colors.sidebarActive,
  },
  navItemPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  activeIndicator: {
    position: 'absolute',
    left: 0,
    top: 7,
    bottom: 7,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: colors.sidebarIndicator,
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.sidebarText,
  },
  navLabelActive: {
    color: colors.white,
    fontWeight: '700',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: colors.sidebarIndicator,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.sidebarStart,
  },
  footer: {
    marginTop: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radii.card,
    backgroundColor: 'rgba(4, 48, 79, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(168, 221, 240, 0.16)',
    gap: spacing.sm + 2,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  userRole: {
    fontSize: 11,
    color: colors.sidebarMuted,
    marginTop: 1,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: radii.sm + 2,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  signOutText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.lightBlue,
  },
});
