import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/theme';
import { getInitials } from '@/utils/format';

const AVATAR_PALETTES = [
  { bg: colors.primaryTint, text: colors.primary },
  { bg: colors.blueTint, text: colors.blue },
  { bg: colors.greenTint, text: colors.green },
  { bg: colors.orangeTint, text: colors.orange },
];

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const hash = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palette = AVATAR_PALETTES[hash % AVATAR_PALETTES.length];

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.bg,
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: Math.max(11, Math.round(size * 0.36)), color: palette.text }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '700',
  },
});
