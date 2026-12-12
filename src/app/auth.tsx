import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Cloud, Mail } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button, Card, Screen, Segmented, StackHeader, Text, TextField } from '@/components/ui';
import { emailSchema, passwordSchema } from '@/domain/validation';
import { useAppStore } from '@/store/useAppStore';
import { useNetwork } from '@/store/useNetwork';
import { toast } from '@/store/useToast';
import { getSupabase, isSupabaseConfigured } from '@/sync/supabase';
import { flushOutbox, pullFromServer, queueFullUpload } from '@/sync/syncEngine';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Mode = 'signin' | 'signup' | 'magic';

/** Connexion Supabase : e-mail + mot de passe, ou lien magique. */
export default function AuthScreen() {
  const { colors } = useTheme();
  const online = useNetwork((s) => s.online);
  const st = useAppStore(useShallow((s) => ({ mode: s.mode, onboarded: s.onboarded, setMode: s.setMode, outbox: s.outbox.length, lastSyncAt: s.lastSyncAt, syncError: s.syncError, habits: s.habits.length })));
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const sb = getSupabase();

  if (!isSupabaseConfigured || !sb) {
    return (
      <Screen header={<StackHeader title="Compte" modal />}>
        <Card style={{ marginTop: space.lg }}>
          <Text variant="subhead">Synchronisation non configurée</Text>
          <Text tone="secondary" style={{ marginTop: space.xs }}>Cette version fonctionne en local : tes données restent sur cet appareil. Pour activer les comptes, renseigne les variables Supabase (voir README).</Text>
        </Card>
      </Screen>
    );
  }

  const afterLogin = async () => {
    // Première connexion depuis un appareil déjà utilisé : on envoie les données locales.
    const hadLocal = st.mode === 'local' && st.onboarded && st.habits > 0;
    useAppStore.getState().setMode('account');
    const { count } = await sb.from('habits').select('id', { count: 'exact', head: true });
    if (hadLocal && !count) {
      queueFullUpload();
      await flushOutbox();
    }
    await pullFromServer();
    useAppStore.setState({ onboarded: true });
    toast('Connecté · données synchronisées');
    router.replace('/');
  };

  const submit = async () => {
    const e = emailSchema.safeParse(email);
    const p = mode === 'magic' ? { success: true as const } : passwordSchema.safeParse(password);
    const next: typeof errors = {};
    if (!e.success) next.email = e.error.issues[0]?.message;
    if (!p.success && 'error' in p) next.password = p.error?.issues[0]?.message;
    setErrors(next);
    if (next.email || next.password) return;
    if (!online) return setErrors({ form: 'Connexion Internet requise.' });
    setLoading(true);
    try {
      if (mode === 'magic') {
        const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: 'habitus://auth' } });
        if (error) throw error;
        setSent(true);
      } else if (mode === 'signup') {
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        if (!data.session) setSent(true);
        else await afterLogin();
      } else {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        await afterLogin();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur inconnue';
      setErrors({ form: /invalid login/i.test(msg) ? 'E-mail ou mot de passe incorrect.' : msg });
    } finally {
      setLoading(false);
    }
  };

  if (st.mode === 'account') {
    return (
      <Screen header={<StackHeader title="Compte" modal />}>
        <Card style={{ marginTop: space.lg, alignItems: 'center', gap: space.xs }}>
          <Cloud size={28} color={colors.primary} />
          <Text variant="subhead">Synchronisation active</Text>
          <Text variant="callout" tone="secondary" center>
            {st.outbox ? `${st.outbox} action${st.outbox > 1 ? 's' : ''} en attente d’envoi` : 'Tout est à jour'}
            {st.lastSyncAt ? ` · dernière synchro ${new Date(st.lastSyncAt).toLocaleString('fr-FR')}` : ''}
          </Text>
          {st.syncError ? <Text variant="caption" tone="danger" center>{st.syncError}</Text> : null}
        </Card>
        <Button label="Synchroniser maintenant" variant="secondary" style={{ marginTop: space.lg }} onPress={async () => { await flushOutbox(); await pullFromServer().catch((e) => toast(String(e.message ?? e), 'error')); toast('Synchronisé'); }} />
        <Button label="Se déconnecter" variant="danger" style={{ marginTop: space.sm }} onPress={async () => { await sb.auth.signOut(); st.setMode('local'); toast('Déconnecté. Tes données restent sur cet appareil.'); router.back(); }} />
      </Screen>
    );
  }

  return (
    <Screen header={<StackHeader title="Compte" modal />}>
      <Text variant="title" style={{ marginTop: space.sm }}>Retrouve ton chemin partout</Text>
      <Text tone="secondary" style={{ marginTop: 4, marginBottom: space.xl }}>Un compte sauvegarde tes habitudes et les synchronise entre tes appareils.</Text>
      <Segmented<Mode> value={mode} onChange={(m) => { setMode(m); setErrors({}); setSent(false); }} options={[{ value: 'signin', label: 'Connexion' }, { value: 'signup', label: 'Inscription' }, { value: 'magic', label: 'Lien magique' }]} />
      {sent ? (
        <Card style={{ marginTop: space.xl, alignItems: 'center', gap: space.xs }}>
          <Mail size={28} color={colors.primary} />
          <Text variant="subhead">Vérifie ta boîte mail</Text>
          <Text variant="callout" tone="secondary" center>Un lien t’a été envoyé à {email.trim()}. Ouvre-le sur cet appareil pour te connecter.</Text>
        </Card>
      ) : (
        <View>
          <TextField label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" error={errors.email} testID="auth-email" />
          {mode !== 'magic' ? (
            <TextField label="Mot de passe" hint={mode === 'signup' ? '8 caractères minimum' : undefined} value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} textContentType={mode === 'signup' ? 'newPassword' : 'password'} error={errors.password} />
          ) : null}
          {errors.form ? <Text variant="callout" tone="danger" style={{ marginTop: space.md }} accessibilityLiveRegion="assertive">{errors.form}</Text> : null}
          <Button label={mode === 'signin' ? 'Se connecter' : mode === 'signup' ? 'Créer mon compte' : 'Recevoir le lien'} size="lg" loading={loading} onPress={submit} style={{ marginTop: space.xl }} />
        </View>
      )}
      <Text variant="caption" tone="tertiary" style={{ marginTop: space.xl }}>
        En créant un compte, tes données sont stockées de façon sécurisée (accès strictement limité à ton compte). Tu peux les exporter ou les supprimer à tout moment.
      </Text>
    </Screen>
  );
}
