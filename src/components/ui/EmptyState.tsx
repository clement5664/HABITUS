import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Button } from './Button';
import { Text } from './Text';

export function EmptyState({ icon, title, message, action, onAction }: { icon?: React.ReactNode; title: string; message: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.lg, gap: space.sm }}>
      {icon ? <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs }}>{icon}</View> : null}
      <Text variant="headline" center>{title}</Text>
      <Text tone="secondary" center style={{ maxWidth: 300 }}>{message}</Text>
      {action && onAction ? <Button label={action} onPress={onAction} variant="secondary" size="sm" style={{ marginTop: space.sm }} /> : null}
    </View>
  );
}
