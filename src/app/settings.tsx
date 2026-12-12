import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Download, LogOut, RotateCcw, Trash2 } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { Chip, FieldLabel, Group, LinkRow, Screen, Segmented, StackHeader, SwitchRow, Text } from '@/components/ui';
import { REGIONS } from '@/domain/liturgy';
import { confirmDialog } from '@/services/confirm';
import { exportData } from '@/services/dataExport';
import { useAppStore } from '@/store/useAppStore';
import { toast } from '@/store/useToast';
import { getSupabase } from '@/sync/supabase';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const s = useAppStore(useShallow((st) => ({
    prefs: st.preferences, update: st.updatePreferences, mode: st.mode, stashed: !!st.stashedUserData,
    resetDemo: st.resetDemo, leaveDemo: st.leaveDemo, startDemo: st.startDemo, wipe: st.wipeAllData, setMode: st.setMode,
  })));
  const [busy, setBusy] = useState(false);

  const onExport = async () => {
    try {
      setBusy(true);
      const r = await exportData();
      toast(r === 'downloaded' ? 'Export téléchargé' : 'Export prêt');
    } catch (e) {
      toast(`Export impossible : ${e instanceof Error ? e.message : 'erreur'}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = () => {
    const account = s.mode === 'account';
    confirmDialog(
      account ? 'Supprimer mon compte ?' : 'Effacer toutes mes données ?',
      account
        ? 'Ton compte et toutes tes données seront définitivement supprimés de nos serveurs et de cet appareil. Cette action est irréversible.'
        : 'Toutes tes habitudes, défis, statistiques et notes seront effacés de cet appareil. Cette action est irréversible.',
      async () => {
        try {
          if (account) {
            const sb = getSupabase();
            if (sb) {
              const { error } = await sb.rpc('delete_my_account');
              if (error) throw new Error(error.message);
              await sb.auth.signOut();
            }
          }
          s.wipe();
          router.replace('/onboarding');
        } catch (e) {
          toast(`Suppression impossible : ${e instanceof Error ? e.message : 'erreur réseau'}. Réessaie connecté à Internet.`, 'error');
        }
      },
      'Supprimer',
    );
  };

  return (
    <Screen header={<StackHeader title="Préférences" />}>
      {s.mode === 'demo' ? (
        <>
          <FieldLabel>Mode démo</FieldLabel>
          <Group>
            <LinkRow label="Réinitialiser la démo" icon={<RotateCcw size={18} color={colors.textSecondary} />} onPress={() => { s.resetDemo(); toast('Démo réinitialisée'); router.replace('/'); }} testID="reset-demo" />
            <LinkRow label={s.stashed ? 'Quitter la démo et retrouver mes données' : 'Quitter la démo et commencer'} icon={<LogOut size={18} color={colors.textSecondary} />} onPress={() => { s.leaveDemo(); router.replace('/'); }} testID="leave-demo" />
          </Group>
          <Text variant="caption" tone="tertiary" style={{ marginTop: space.xs }}>Les données de démonstration ne sont jamais mélangées à tes données réelles ni synchronisées.</Text>
        </>
      ) : null}

      <FieldLabel>Apparence</FieldLabel>
      <Segmented value={s.prefs.theme} onChange={(theme) => s.update({ theme })} options={[{ value: 'light', label: 'Clair' }, { value: 'dark', label: 'Sombre' }, { value: 'system', label: 'Système' }]} />

      <FieldLabel>Langue</FieldLabel>
      <View style={{ flexDirection: 'row', gap: space.xs }}><Chip label="Français" selected /></View>
      <Text variant="caption" tone="tertiary" style={{ marginTop: space.xs }}>L’application est actuellement disponible en français.</Text>

      <FieldLabel>Premier jour de la semaine</FieldLabel>
      <Segmented value={String(s.prefs.weekStartsOn) as '0' | '1'} onChange={(v) => s.update({ weekStartsOn: v === '0' ? 0 : 1 })} options={[{ value: '1', label: 'Lundi' }, { value: '0', label: 'Dimanche' }]} />

      <FieldLabel>Calendrier liturgique</FieldLabel>
      <Group><LinkRow label="Région" value={REGIONS[s.prefs.liturgicalRegion].label} onPress={() => router.push('/liturgy')} /></Group>

      <FieldLabel>Interactions</FieldLabel>
      <Group>
        <SwitchRow label="Retour haptique" description="Légères vibrations lors des validations" value={s.prefs.haptics} onValueChange={(haptics) => s.update({ haptics })} />
        <LinkRow label="Rappels" onPress={() => router.push('/reminders')} />
      </Group>

      <FieldLabel>Confidentialité et données</FieldLabel>
      <Group>
        <LinkRow label={busy ? 'Préparation…' : 'Exporter mes données (JSON)'} icon={<Download size={18} color={colors.textSecondary} />} onPress={onExport} />
        {s.mode !== 'demo' ? (
          <LinkRow label={s.mode === 'account' ? 'Supprimer mon compte' : 'Effacer toutes mes données'} tone="danger" icon={<Trash2 size={18} color={colors.danger} />} onPress={onDelete} />
        ) : null}
        {s.mode === 'local' ? <LinkRow label="Explorer la démo" onPress={() => { s.startDemo(); router.replace('/'); }} /> : null}
      </Group>
      <Text variant="caption" tone="tertiary" style={{ marginTop: space.sm }}>
        HABITUS ne vend ni ne partage tes données. Aucun traceur publicitaire. Ton carnet et tes statistiques ne sont visibles que par toi. Conformément au RGPD, tu peux exporter ou supprimer tes données à tout moment.
      </Text>
      <Text variant="caption" tone="tertiary" center style={{ marginTop: space.xxl }}>HABITUS 1.0 · Photographies : Unsplash</Text>
    </Screen>
  );
}
