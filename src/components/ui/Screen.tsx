import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft, X } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export const TAB_BAR_SPACE = 96;

/** Conteneur d'écran : zones de sécurité, défilement, largeur max sur web/tablette. */
export function Screen({ children, tabs = false, header, scroll = true, contentStyle, ...rest }: ScrollViewProps & { tabs?: boolean; header?: React.ReactNode; scroll?: boolean; contentStyle?: object }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const bottom = (tabs ? TAB_BAR_SPACE : space.xl) + insets.bottom;
  const inner = <View style={[styles.inner, contentStyle]}>{children}</View>;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top }}>{header}</View>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: bottom, paddingTop: header ? 0 : space.md }}
          {...rest}
        >
          {inner}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingBottom: bottom }}>{inner}</View>
      )}
    </KeyboardAvoidingView>
  );
}

/** En-tête des écrans empilés (retour + titre + action). */
export function StackHeader({ title, right, modal = false, onBack }: { title?: string; right?: React.ReactNode; modal?: boolean; onBack?: () => void }) {
  const { colors } = useTheme();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={styles.header}>
      <PressableScale onPress={back} accessibilityLabel={modal ? 'Fermer' : 'Retour'} hitSlop={12} style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {modal ? <X size={20} color={colors.text} strokeWidth={1.8} /> : <ChevronLeft size={22} color={colors.text} strokeWidth={1.8} />}
      </PressableScale>
      <Text variant="subhead" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }} accessibilityRole="header">{title ?? ''}</Text>
      <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export function SectionHeader({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: object }) {
  return (
    <View style={[styles.section, style]}>
      <Text variant="headline" accessibilityRole="header">{title}</Text>
      {action && onAction ? (
        <PressableScale onPress={onAction} hitSlop={10} accessibilityLabel={action}>
          <Text variant="callout" tone="primary">{action}</Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm, width: '100%', maxWidth: 640, alignSelf: 'center' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  section: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: space.xxl, marginBottom: space.md },
});
