import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import { CreateAccountModal } from '@/components/team/CreateAccountModal';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { useUIStore } from '@/stores/uiStore';
import { colors, spacing } from '@/theme/theme';

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  useRealtimeSync();

  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const drawerOpen = useUIStore((s) => s.drawerOpen);
  const setDrawerOpen = useUIStore((s) => s.setDrawerOpen);

  return (
    <View style={styles.root}>
      {isDesktop ? (
        <View style={styles.desktopSidebar}>
          <Sidebar />
        </View>
      ) : null}

      <View style={styles.main}>
        <TopBar isDesktop={isDesktop} title={title} />
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </View>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {!isDesktop ? (
        <Modal
          visible={drawerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setDrawerOpen(false)}
        >
          <View style={styles.drawerBackdrop}>
            <View style={styles.drawerPanel}>
              <Sidebar onNavigate={() => setDrawerOpen(false)} />
            </View>
            <Pressable style={styles.drawerDismiss} onPress={() => setDrawerOpen(false)} />
          </View>
        </Modal>
      ) : null}

      <TaskFormModal />
      <CreateAccountModal />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.background,
  },
  desktopSidebar: {
    width: 240,
    flexShrink: 0,
    flexGrow: 0,
  },
  main: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.md + 2,
    paddingBottom: spacing.xxl,
    gap: spacing.md + 2,
    width: '100%',
  },
  drawerBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.overlay,
  },
  drawerPanel: {
    width: 240,
    height: '100%',
  },
  drawerDismiss: {
    flex: 1,
  },
});
