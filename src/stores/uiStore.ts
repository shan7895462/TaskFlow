import { create } from 'zustand';

import { TaskPriority, TaskStatus } from '@/services/api';

interface UIState {
  drawerOpen: boolean;
  searchQuery: string;
  statusFilter: TaskStatus | 'all';
  priorityFilter: TaskPriority | 'all';
  taskViewMode: 'list' | 'board';
  createTaskModalOpen: boolean;
  createUserModalOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  toggleDrawer: () => void;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (status: TaskStatus | 'all') => void;
  setPriorityFilter: (priority: TaskPriority | 'all') => void;
  setTaskViewMode: (mode: 'list' | 'board') => void;
  setCreateTaskModalOpen: (open: boolean) => void;
  setCreateUserModalOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  drawerOpen: false,
  searchQuery: '',
  statusFilter: 'all',
  priorityFilter: 'all',
  taskViewMode: 'list',
  createTaskModalOpen: false,
  createUserModalOpen: false,
  setDrawerOpen: (open) => set({ drawerOpen: open }),
  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setStatusFilter: (status) => set({ statusFilter: status }),
  setPriorityFilter: (priority) => set({ priorityFilter: priority }),
  setTaskViewMode: (mode) => set({ taskViewMode: mode }),
  setCreateTaskModalOpen: (open) => set({ createTaskModalOpen: open }),
  setCreateUserModalOpen: (open) => set({ createUserModalOpen: open }),
}));
