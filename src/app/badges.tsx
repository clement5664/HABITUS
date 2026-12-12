import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BadgeMedal } from '@/components/BadgeMedal';
import { Card, ProgressBar, Screen, StackHeader, Text } from '@/components/ui';
import { BADGES } from '@/domain/badges';
import { formatFullDate } from '@/domain/dates';
import { useAppStore } from '@/store/useAppStore';
import { space } from '@/theme/tokens';

export default function BadgesScreen() {
  const state = useAppStore();
  const owned = new Map(state.badges.map((b) => [b.badgeId, b.unlockedAt]));
  return (
    <Screen header={<StackHeader title="Badges" />}>
      <Text tone="secondary" style={{ marginTop: space.sm, marginBottom: space.lg }}>
        {owned.size} sur {BADGES.length} débloqués. Chaque badge salue un pas de persévérance.
      </Text>
      <View style={styles.grid}>
        {BADGES.map((b) => {
          const at = owned.get(b.id);
          const p = b.evaluate(state);
          return (
            <Card key={b.id} style={styles.cell} accessible accessibilityLabel={`${b.name}. ${b.description} ${at ? 'Débloqué' : `Progression ${p.value} sur ${p.target}`}`}>
              <BadgeMedal badge={b} unlocked={!!at} size={84} />
              <Text variant="subhead" center style={{ marginTop: space.sm }}>{b.name}</Text>
              <Text variant="caption" tone="secondary" center style={{ marginTop: 2 }}>{b.description}</Text>
              {at ? (
                <Text variant="caption" tone="accent" center style={{ marginTop: space.sm }}>{formatFullDate(at.slice(0, 10))}</Text>
              ) : (
                <View style={{ alignSelf: 'stretch', marginTop: space.sm, gap: 4 }}>
                  <ProgressBar value={p.value / p.target} height={4} />
                  <Text variant="caption" tone="tertiary" center>{p.value} / {p.target}</Text>
                </View>
              )}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  cell: { flexBasis: '48%', flexGrow: 1, alignItems: 'center', paddingVertical: space.xl },
});
