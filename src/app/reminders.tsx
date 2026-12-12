import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { BellRing } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button, Card, Chip, FieldLabel, Group, LinkRow, Screen, StackHeader, SwitchRow, Text } from '@/components/ui';
import { isValidTime } from '@/domain/dates';
import { frequencyLabel } from '@/domain/schedule';
import { getPermissionStatus, notificationsSupported, planReminders, requestPermission } from '@/services/notifications';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function RemindersScreen() {
  const { colors } = useTheme();
  const { habits, userChallenges, prefs, update, upsertHabit } = useAppStore(useShallow((s) => ({ habits: s.habits, userChallenges: s.userChallenges, prefs: s.preferences, update: s.updatePreferences, upsertHabit: s.upsertHabit })));
  const [perm, setPerm] = useState<string>('undetermined');
  useEffect(() => { getPermissionStatus().then(setPerm); }, []);
  const active = habits.filter((h) => h.isActive && !h.archivedOn).sort((a, b) => a.sortOrder - b.sortOrder);
  const planned = planReminders(habits, userChallenges, prefs);

  const ask = async () => { await requestPermission(); setPerm(await getPermissionStatus()); };

  return (
    <Screen header={<StackHeader title="Rappels" />}>
      <Text tone="secondary" style={{ marginTop: space.sm, marginBottom: space.lg }}>Des rappels doux, jamais culpabilisants. Tu choisis lesquels, et quand.</Text>

      {!notificationsSupported ? (
        <Card style={{ marginBottom: space.lg }}><Text variant="callout" tone="secondary">Les notifications sont disponibles dans l’application iOS et Android. Tes réglages sont conservés.</Text></Card>
      ) : perm !== 'granted' ? (
        <Card style={{ marginBottom: space.lg, backgroundColor: colors.accentSoft, borderColor: 'transparent' }}>
          <BellRing size={20} color={colors.accent} />
          <Text variant="bodyMedium" style={{ marginTop: space.xs }}>{perm === 'denied' ? 'Notifications bloquées' : 'Autoriser les notifications'}</Text>
          <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>{perm === 'denied' ? 'Active-les dans les réglages de ton téléphone pour recevoir tes rappels.' : 'HABITUS a besoin de ton accord pour t’envoyer tes rappels.'}</Text>
          {perm !== 'denied' ? <Button label="Autoriser" size="sm" onPress={ask} style={{ alignSelf: 'flex-start', marginTop: space.md }} /> : null}
        </Card>
      ) : null}

      <Group>
        <SwitchRow label="Activer les rappels" description={`${planned.length} rappel${planned.length > 1 ? 's' : ''} programmé${planned.length > 1 ? 's' : ''}`} value={prefs.notificationsEnabled} onValueChange={(v) => { update({ notificationsEnabled: v }); if (v) ask(); }} />
      </Group>

      <FieldLabel>Habitudes</FieldLabel>
      <Group>
        {active.map((h) => (
          <View key={h.id}>
            <SwitchRow
              label={h.title}
              description={h.reminderTime ? `${h.reminderTime} · ${frequencyLabel(h.frequency)}` : 'Aucune heure définie'}
              value={h.reminderEnabled && !!h.reminderTime}
              disabled={!prefs.notificationsEnabled}
              onValueChange={(v) => {
                if (v && !h.reminderTime) return router.push({ pathname: '/habit/[id]', params: { id: h.id } });
                upsertHabit({ ...h, reminderEnabled: v });
              }}
            />
          </View>
        ))}
      </Group>
      <Text variant="caption" tone="tertiary" style={{ marginTop: space.xs }}>Pour changer l’heure ou les jours, modifie l’habitude.</Text>

      <FieldLabel>Fin de journée</FieldLabel>
      <Group>
        <SwitchRow label="Un instant pour Dieu le soir" description="« Prends quelques instants pour Dieu avant de terminer ta journée. »" value={prefs.eveningReminderEnabled} disabled={!prefs.notificationsEnabled} onValueChange={(v) => update({ eveningReminderEnabled: v })} />
      </Group>
      {prefs.eveningReminderEnabled ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.sm }}>
          {['20:00', '20:30', '21:00', '21:30', '22:00', '22:30'].filter(isValidTime).map((t) => <Chip key={t} label={t} selected={prefs.eveningReminderTime === t} onPress={() => update({ eveningReminderTime: t })} />)}
        </View>
      ) : null}

      <FieldLabel>Défis</FieldLabel>
      <Group>
        <SwitchRow label="Rappels des défis" description="Pour les défis dont tu as choisi une heure" value={prefs.challengeRemindersEnabled} disabled={!prefs.notificationsEnabled} onValueChange={(v) => update({ challengeRemindersEnabled: v })} />
        <LinkRow label="Voir mes défis" onPress={() => router.push('/challenges')} />
      </Group>
    </Screen>
  );
}
