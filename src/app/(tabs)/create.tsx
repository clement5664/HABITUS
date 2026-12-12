import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ListChecks, Mountain, Plus, Sparkles } from 'lucide-react-native';
import { Group, Icon, LinkRow, PressableScale, Screen, Text } from '@/components/ui';
import { todayKey } from '@/domain/dates';
import { CATEGORY_LABEL } from '@/domain/stats';
import { HABIT_TEMPLATES } from '@/data/habitTemplates';
import { haptics } from '@/services/haptics';
import { useAppStore } from '@/store/useAppStore';
import { toast } from '@/store/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function CreateScreen() {
  const { colors } = useTheme();
  const habits = useAppStore((s) => s.habits);
  const upsertHabit = useAppStore((s) => s.upsertHabit);
  const used = new Set(habits.filter((h) => !h.archivedOn).map((h) => h.templateId));
  const suggestions = HABIT_TEMPLATES.filter((t) => !used.has(t.id)).slice(0, 8);

  const quickAdd = (id: string) => {
    const t = HABIT_TEMPLATES.find((x) => x.id === id)!;
    upsertHabit({
      title: t.title, description: t.description, category: t.category, icon: t.icon, frequency: t.frequency ?? { kind: 'daily' }, timesPerDay: 1,
      reminderTime: t.reminderTime, reminderEnabled: false, xpReward: t.xp, startDate: todayKey(), isActive: true, templateId: t.id,
    });
    haptics.success();
    toast(`« ${t.title} » ajoutée à ta journée`);
  };

  return (
    <Screen tabs>
      <Text variant="hero" accessibilityRole="header" style={{ marginTop: space.xs }}>Créer</Text>
      <Text tone="secondary" style={{ marginTop: 4, marginBottom: space.xl }}>Ajoute une habitude ou lance ton propre défi.</Text>

      <View style={styles.bigRow}>
        <PressableScale onPress={() => router.push('/habit/new')} style={[styles.big, { backgroundColor: colors.primary }]} accessibilityLabel="Nouvelle habitude" testID="create-habit">
          <View style={[styles.bigIcon, { backgroundColor: 'rgba(247,245,239,0.14)' }]}><Plus size={22} color={colors.onPrimary} /></View>
          <Text variant="headline" color={colors.onPrimary} style={{ marginTop: space.lg }}>Nouvelle habitude</Text>
          <Text variant="caption" color={colors.onPrimary} style={{ opacity: 0.75, marginTop: 4 }}>Un geste régulier pour ta journée</Text>
        </PressableScale>
        <PressableScale onPress={() => router.push('/challenge/new')} style={[styles.big, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]} accessibilityLabel="Nouveau défi" testID="create-challenge-tab">
          <View style={[styles.bigIcon, { backgroundColor: colors.accentSoft }]}><Mountain size={22} color={colors.accent} /></View>
          <Text variant="headline" style={{ marginTop: space.lg }}>Nouveau défi</Text>
          <Text variant="caption" tone="secondary" style={{ marginTop: 4 }}>Une résolution sur plusieurs jours</Text>
        </PressableScale>
      </View>

      {suggestions.length ? (
        <>
          <View style={styles.sectionTitle}>
            <Sparkles size={16} color={colors.accent} />
            <Text variant="headline">Ajouter en un geste</Text>
          </View>
          <View style={{ gap: space.xs }}>
            {suggestions.map((t) => (
              <PressableScale key={t.id} onPress={() => quickAdd(t.id)} scaleTo={0.985} style={[styles.suggest, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel={`Ajouter ${t.title}`} accessibilityHint="Ajoute cette habitude à ta journée">
                <View style={[styles.sIcon, { backgroundColor: colors.primarySoft }]}><Icon name={t.icon} size={18} color={colors.primary} /></View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyMedium">{t.title}</Text>
                  <Text variant="caption" tone="secondary">{CATEGORY_LABEL[t.category]} · {t.xp} XP</Text>
                </View>
                <View style={[styles.add, { borderColor: colors.borderStrong }]}><Plus size={16} color={colors.text} /></View>
              </PressableScale>
            ))}
          </View>
        </>
      ) : null}

      <Text variant="overline" tone="secondary" style={{ marginTop: space.xxl, marginBottom: space.xs }}>Organiser</Text>
      <Group>
        <LinkRow label="Gérer mes habitudes" value={`${habits.filter((h) => !h.archivedOn).length}`} icon={<ListChecks size={18} color={colors.textSecondary} />} onPress={() => router.push('/habits')} testID="manage-habits" />
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bigRow: { flexDirection: 'row', gap: space.sm },
  big: { flex: 1, borderRadius: radius.xl, padding: space.lg, minHeight: 180 },
  bigIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.xxl, marginBottom: space.md },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingRight: space.md, borderRadius: radius.lg, borderWidth: 1 },
  sIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  add: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
