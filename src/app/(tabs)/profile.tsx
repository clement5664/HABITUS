import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Calendar, Cloud, CloudOff, Lock, Pencil, Settings2 } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { BadgeMedal } from '@/components/BadgeMedal';
import { Button, Card, Group, Icon, LinkRow, PressableScale, ProgressBar, Screen, SectionHeader, Text, TextField } from '@/components/ui';
import { BADGES } from '@/domain/badges';
import { challengeProgress } from '@/domain/challenges';
import { formatFullDate } from '@/domain/dates';
import { firstNameSchema } from '@/domain/validation';
import { useXp } from '@/hooks/useDerived';
import { useToday } from '@/hooks/useToday';
import { useAppStore } from '@/store/useAppStore';
import { isSupabaseConfigured } from '@/sync/supabase';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const AVATARS = ['', '🕊️', '🌿', '✨', '🌾', '⛰️', '🌅', '📖'];

export default function ProfileScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const xp = useXp();
  const s = useAppStore(useShallow((st) => ({
    profile: st.profile, badges: st.badges, habits: st.habits, completions: st.completions, userChallenges: st.userChallenges,
    challengeCompletions: st.challengeCompletions, mode: st.mode, outbox: st.outbox.length, lastSyncAt: st.lastSyncAt, syncError: st.syncError,
    updateProfile: st.updateProfile,
  })));
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(s.profile.firstName);
  const [err, setErr] = useState<string>();
  const owned = new Set(s.badges.map((b) => b.badgeId));

  const favorites = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of s.completions) counts.set(c.habitId, (counts.get(c.habitId) ?? 0) + 1);
    return s.habits.filter((h) => counts.has(h.id) && !h.archivedOn).map((h) => ({ h, n: counts.get(h.id)! })).sort((a, b) => b.n - a.n).slice(0, 3);
  }, [s.completions, s.habits]);
  const active = s.userChallenges.filter((u) => u.status === 'active' || u.status === 'paused');

  const save = () => {
    const r = firstNameSchema.safeParse(name);
    if (!r.success) return setErr(r.error.issues[0]?.message);
    s.updateProfile({ firstName: r.data });
    setEditing(false);
    setErr(undefined);
  };

  return (
    <Screen tabs>
      <View style={styles.head}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text variant="hero" color={colors.onPrimary} style={{ fontSize: 36, lineHeight: 44 }}>{s.profile.avatarEmoji || s.profile.firstName?.[0]?.toUpperCase() || 'H'}</Text>
        </View>
        {editing ? (
          <View style={{ alignSelf: 'stretch', marginTop: space.md }}>
            <TextField value={name} onChangeText={setName} placeholder="Ton prénom" maxLength={40} error={err} autoFocus accessibilityLabel="Prénom" />
            <Text variant="overline" tone="secondary" style={{ marginTop: space.md, marginBottom: space.xs }}>Avatar</Text>
            <View style={styles.avatars}>
              {AVATARS.map((a) => (
                <PressableScale key={a || 'initial'} onPress={() => s.updateProfile({ avatarEmoji: a || undefined })} accessibilityLabel={a ? `Avatar ${a}` : 'Initiale du prénom'} accessibilityState={{ selected: (s.profile.avatarEmoji ?? '') === a }} style={[styles.avatarOpt, { borderColor: (s.profile.avatarEmoji ?? '') === a ? colors.primary : colors.border, backgroundColor: colors.surface }]}>
                  <Text variant="subhead">{a || (name[0]?.toUpperCase() ?? 'H')}</Text>
                </PressableScale>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
              <Button label="Annuler" variant="secondary" onPress={() => { setEditing(false); setName(s.profile.firstName); }} style={{ flex: 1 }} />
              <Button label="Enregistrer" onPress={save} style={{ flex: 1 }} />
            </View>
          </View>
        ) : (
          <>
            <PressableScale onPress={() => setEditing(true)} style={styles.nameRow} accessibilityLabel="Modifier le prénom et l’avatar">
              <Text variant="title">{s.profile.firstName || 'Mon profil'}</Text>
              <Pencil size={16} color={colors.textTertiary} />
            </PressableScale>
            <Text variant="callout" tone="secondary">Sur le chemin depuis le {formatFullDate(s.profile.createdAt.slice(0, 10))}</Text>
          </>
        )}
      </View>

      <PressableScale onPress={() => router.push('/xp-history')} scaleTo={0.99} accessibilityLabel={`Niveau ${xp.level}, ${xp.name}`}>
        <Card style={{ marginTop: space.xl }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text variant="subhead">Niveau {xp.level} · {xp.name}</Text>
            <Text variant="callout" tone="accent">{xp.xp.toLocaleString('fr-FR')} XP</Text>
          </View>
          <ProgressBar value={xp.ratio} style={{ marginTop: space.md }} color={colors.accent} label="Progression du niveau" />
        </Card>
      </PressableScale>

      <SectionHeader title="Badges" action="Tout voir" onAction={() => router.push('/badges')} />
      <Card style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md }}>
        {BADGES.map((b) => <BadgeMedal key={b.id} badge={b} unlocked={owned.has(b.id)} size={64} />)}
      </Card>

      {favorites.length ? (
        <>
          <SectionHeader title="Habitudes favorites" />
          <Card padded={false}>
            {favorites.map(({ h, n }, i) => (
              <View key={h.id} style={[styles.fav, { borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }]}>
                <View style={[styles.favIcon, { backgroundColor: colors.primarySoft }]}><Icon name={h.icon} size={17} color={colors.primary} /></View>
                <Text variant="bodyMedium" style={{ flex: 1 }}>{h.title}</Text>
                <Text variant="callout" tone="secondary">{n} fois</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {active.length ? (
        <>
          <SectionHeader title="Défis actifs" />
          <Card padded={false}>
            {active.map((u, i) => {
              const p = challengeProgress(u, s.challengeCompletions, today);
              return (
                <PressableScale key={u.id} onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: u.id } })} style={[styles.fav, { borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }]} accessibilityLabel={u.title}>
                  <Text variant="bodyMedium" style={{ flex: 1 }} numberOfLines={1}>{u.title}</Text>
                  <Text variant="callout" tone="secondary">{p.target ? `${p.completed}/${p.target}` : p.completed}</Text>
                </PressableScale>
              );
            })}
          </Card>
        </>
      ) : null}

      <Text variant="overline" tone="secondary" style={{ marginTop: space.xxl, marginBottom: space.xs }}>Réglages</Text>
      <Group>
        <LinkRow label="Préférences" icon={<Settings2 size={18} color={colors.textSecondary} />} onPress={() => router.push('/settings')} testID="open-settings" />
        <LinkRow label="Rappels" icon={<Bell size={18} color={colors.textSecondary} />} onPress={() => router.push('/reminders')} />
        <LinkRow label="Calendrier liturgique" icon={<Calendar size={18} color={colors.textSecondary} />} onPress={() => router.push('/liturgy')} />
        <LinkRow label="Confidentialité et données" icon={<Lock size={18} color={colors.textSecondary} />} onPress={() => router.push('/settings')} />
        {isSupabaseConfigured && s.mode !== 'demo' ? (
          <LinkRow
            label={s.mode === 'account' ? 'Compte et synchronisation' : 'Créer un compte / se connecter'}
            value={s.mode === 'account' ? (s.outbox ? `${s.outbox} en attente` : 'À jour') : undefined}
            icon={s.mode === 'account' ? <Cloud size={18} color={colors.textSecondary} /> : <CloudOff size={18} color={colors.textSecondary} />}
            onPress={() => router.push('/auth')}
          />
        ) : null}
      </Group>
      {!isSupabaseConfigured ? (
        <Text variant="caption" tone="tertiary" style={{ marginTop: space.sm }}>Tes données sont enregistrées uniquement sur cet appareil.</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', marginTop: space.lg },
  avatar: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.md },
  avatars: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  avatarOpt: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  fav: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, minHeight: 56 },
  favIcon: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
});
