import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { useAppStore } from '@/store/useAppStore';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChartColumn, House, Mountain, Plus, User } from 'lucide-react-native';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/services/haptics';
import { useTheme } from '@/theme/ThemeProvider';

const ITEMS: Record<string, { label: string; Icon: typeof House }> = {
  index: { label: 'Accueil', Icon: House },
  challenges: { label: 'Défis', Icon: Mountain },
  create: { label: 'Créer', Icon: Plus },
  progress: { label: 'Progrès', Icon: ChartColumn },
  profile: { label: 'Profil', Icon: User },
};

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { colors, dark } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, 10), backgroundColor: colors.tabBar, borderTopColor: colors.border },
        !dark && { shadowColor: colors.shadow, shadowOpacity: 0.05, shadowRadius: 16, shadowOffset: { width: 0, height: -4 } },
      ]}
      accessibilityRole="tablist"
    >
      <View style={styles.inner}>
        {state.routes.map((route, index) => {
          const item = ITEMS[route.name];
          if (!item) return null;
          const focused = state.index === index;
          const onPress = () => {
            if (!focused) {
              haptics.selection();
              navigateToTab(route.key);
            }
          };
          const isCreate = route.name === 'create';
          const color = focused ? colors.primary : colors.textTertiary;
          return (
            <PressableScale
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={item.label}
              testID={`tab-${route.name}`}
              style={styles.item}
              scaleTo={0.92}
            >
              {isCreate ? (
                <View style={[styles.create, { backgroundColor: focused ? colors.primaryPressed : colors.primary }]}>
                  <item.Icon size={22} color={colors.onPrimary} strokeWidth={2} />
                </View>
              ) : (
                <>
                  <item.Icon size={22} color={color} strokeWidth={focused ? 2 : 1.6} />
                  <Text variant="caption" style={{ fontSize: 11, marginTop: 3, fontFamily: focused ? 'Inter_600SemiBold' : 'Inter_500Medium' }} color={color}>
                    {item.label}
                  </Text>
                </>
              )}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const onboarded = useAppStore((s) => s.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="challenges" />
      <Tabs.Screen name="create" />
      <Tabs.Screen name="progress" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  inner: { flexDirection: 'row', width: '100%', maxWidth: 640, alignSelf: 'center' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  create: { width: 50, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
