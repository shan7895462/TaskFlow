import { Platform, ViewStyle } from 'react-native';

export const colors = {
  // Sidebar / Drawer
  sidebarStart: '#04304F',
  sidebarEnd: '#075A72',
  sidebarActive: '#0E5570',
  sidebarIndicator: '#22C3D6',
  sidebarText: '#D7ECF2',
  sidebarMuted: '#8AB4C4',

  // Brand
  primary: '#138F9F',
  primaryLight: '#3FB4C8',
  primaryTint: '#E4F6F8',

  // Surfaces & Neutrals
  background: '#F3F7FC',
  card: '#FFFFFF',
  border: '#E2E9F3',
  heading: '#0B1F45',
  textSecondary: '#52627E',
  textMuted: '#7E8CA6',

  // Semantic Accents
  blue: '#0B6FD3',
  blueTint: '#E3F0FD',
  green: '#0F9D6C',
  greenTint: '#E2F6EE',
  orange: '#E8961C',
  orangeTint: '#FDF1DF',
  red: '#E5485D',
  redTint: '#FDE8EC',
  lightBlue: '#A8DDF0',

  white: '#FFFFFF',
  overlay: 'rgba(4, 48, 79, 0.45)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  card: 16,
  pill: 9999,
} as const;

export const shadows: Record<'card' | 'soft' | 'elevated', ViewStyle> = {
  card: Platform.select({
    web: {
      boxShadow: '0px 4px 16px rgba(11, 31, 69, 0.05)',
    } as ViewStyle,
    default: {
      shadowColor: '#0B1F45',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 2,
    },
  })!,
  soft: Platform.select({
    web: {
      boxShadow: '0px 2px 8px rgba(11, 31, 69, 0.04)',
    } as ViewStyle,
    default: {
      shadowColor: '#0B1F45',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 1,
    },
  })!,
  elevated: Platform.select({
    web: {
      boxShadow: '0px 10px 28px rgba(4, 48, 79, 0.14)',
    } as ViewStyle,
    default: {
      shadowColor: '#04304F',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 16,
      elevation: 6,
    },
  })!,
};

export const typography = {
  h1: { fontSize: 26, fontWeight: '700' as const, color: colors.heading, letterSpacing: -0.4 },
  h2: { fontSize: 20, fontWeight: '700' as const, color: colors.heading, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '600' as const, color: colors.heading },
  body: { fontSize: 14, fontWeight: '400' as const, color: colors.heading },
  bodySecondary: { fontSize: 14, fontWeight: '400' as const, color: colors.textSecondary },
  caption: { fontSize: 12, fontWeight: '500' as const, color: colors.textSecondary },
  label: { fontSize: 12, fontWeight: '600' as const, color: colors.heading },
};

export const theme = {
  colors,
  spacing,
  radii,
  shadows,
  typography,
} as const;

export type AppTheme = typeof theme;
