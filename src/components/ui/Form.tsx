import React from 'react';
import { StyleSheet, Switch, TextInput, View, type TextInputProps } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export function FieldLabel({ children, hint }: { children: string; hint?: string }) {
  return (
    <View style={{ marginBottom: space.xs, marginTop: space.lg }}>
      <Text variant="overline" tone="secondary">{children}</Text>
      {hint ? <Text variant="caption" tone="tertiary" style={{ marginTop: 2 }}>{hint}</Text> : null}
    </View>
  );
}

export function TextField({ error, label, hint, style, multiline, ...rest }: TextInputProps & { error?: string; label?: string; hint?: string }) {
  const { colors } = useTheme();
  return (
    <View>
      {label ? <FieldLabel hint={hint}>{label}</FieldLabel> : null}
      <TextInput
        placeholderTextColor={colors.textTertiary}
        accessibilityLabel={label}
        multiline={multiline}
        maxFontSizeMultiplier={1.5}
        {...rest}
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.surface, borderColor: error ? colors.danger : colors.border },
          multiline && { minHeight: 96, paddingTop: 14, textAlignVertical: 'top' },
          style,
        ]}
      />
      {error ? <Text variant="caption" tone="danger" style={{ marginTop: 6 }} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

export function Group({ children, style }: { children: React.ReactNode; style?: object }) {
  const { colors } = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>
      {items.map((child, i) => (
        <View key={i} style={i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: colors.border } : undefined}>{child}</View>
      ))}
    </View>
  );
}

export function SwitchRow({ label, description, value, onValueChange, icon, disabled }: { label: string; description?: string; value: boolean; onValueChange: (v: boolean) => void; icon?: React.ReactNode; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, disabled && { opacity: 0.5 }]}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text variant="bodyMedium">{label}</Text>
        {description ? <Text variant="caption" tone="secondary">{description}</Text> : null}
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        trackColor={{ false: colors.borderStrong, true: colors.primary }}
        thumbColor="#FFFFFF"
        {...({ activeThumbColor: '#FFFFFF' } as object)}
        ios_backgroundColor={colors.borderStrong}
      />
    </View>
  );
}

export function LinkRow({ label, value, onPress, icon, tone, testID }: { label: string; value?: string; onPress: () => void; icon?: React.ReactNode; tone?: 'danger'; testID?: string }) {
  const { colors } = useTheme();
  return (
    <PressableScale testID={testID} scaleTo={0.99} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.row}>
      {icon}
      <Text variant="bodyMedium" tone={tone === 'danger' ? 'danger' : 'default'} style={{ flex: 1 }}>{label}</Text>
      {value ? <Text variant="callout" tone="secondary">{value}</Text> : null}
      <ChevronRight size={18} color={colors.textTertiary} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.md, minHeight: 50, fontFamily: fonts.regular, fontSize: 16 },
  group: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth * 2, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, minHeight: 56, paddingVertical: space.sm },
});
