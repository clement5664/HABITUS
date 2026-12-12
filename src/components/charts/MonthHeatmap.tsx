import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { compareKeys, monthLabel, monthMatrix, parseKey, weekdayShort } from '@/domain/dates';
import { intensity, type DayStat } from '@/domain/stats';
import type { DateKey } from '@/domain/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { PressableScale } from '../ui/PressableScale';
import { Text } from '../ui/Text';

/** Calendrier mensuel : intensité de vert selon la part d'habitudes accomplies (données réelles uniquement). */
export function MonthHeatmap({ year, month, stats, today, onPrev, onNext, onSelect, canNext, weekStartsOn }: {
  year: number; month: number; stats: Map<DateKey, DayStat>; today: DateKey; onPrev: () => void; onNext: () => void; onSelect: (d: DateKey) => void; canNext: boolean; weekStartsOn: 0 | 1;
}) {
  const { colors, dark: darkMode } = useTheme();
  const rows = monthMatrix(year, month, weekStartsOn);
  const headers = Array.from({ length: 7 }, (_, i) => weekdayShort((i + weekStartsOn) % 7));
  return (
    <View>
      <View style={styles.head}>
        <PressableScale onPress={onPrev} accessibilityLabel="Mois précédent" hitSlop={10} style={styles.nav}><ChevronLeft size={20} color={colors.text} /></PressableScale>
        <Text variant="subhead" accessibilityRole="header">{monthLabel(year, month)}</Text>
        <PressableScale onPress={onNext} disabled={!canNext} accessibilityLabel="Mois suivant" hitSlop={10} style={[styles.nav, !canNext && { opacity: 0.25 }]}><ChevronRight size={20} color={colors.text} /></PressableScale>
      </View>
      <View style={styles.row}>
        {headers.map((h, i) => <Text key={i} variant="caption" tone="tertiary" style={styles.headCell}>{h}</Text>)}
      </View>
      {rows.map((r, ri) => (
        <View key={ri} style={styles.row}>
          {r.map((d, ci) => {
            if (!d) return <View key={ci} style={styles.cellWrap} />;
            const future = compareKeys(d, today) > 0;
            const st = stats.get(d);
            // Aucun suivi ce jour-là (avant le début, ou rien de prévu) : case vide, jamais comptée comme « manquée ».
            const empty = future || !st || st.due === 0;
            const lvl = empty ? 0 : intensity(st);
            const isToday = d === today;
            // Encre lisible sur chaque palier (clair : crème sur vert foncé ; sombre : vert nuit sur le palier le plus clair).
            const ink = darkMode ? (lvl === 4 ? '#151B18' : colors.text) : lvl >= 3 ? '#F7F5EF' : colors.text;
            return (
              <View key={ci} style={styles.cellWrap}>
                <PressableScale
                  disabled={future}
                  onPress={() => onSelect(d)}
                  accessibilityLabel={`${parseKey(d).getDate()} : ${st && st.due > 0 ? `${st.done} sur ${st.due} habitudes` : 'aucune habitude prévue'}`}
                  style={[styles.cell, { backgroundColor: empty ? 'transparent' : colors.heat[lvl], borderColor: isToday ? colors.accent : 'transparent' }]}
                >
                  <Text variant="caption" color={empty ? colors.textTertiary : ink} style={{ fontSize: 12, fontFamily: isToday ? 'Inter_700Bold' : 'Inter_500Medium' }}>
                    {parseKey(d).getDate()}
                  </Text>
                </PressableScale>
              </View>
            );
          })}
        </View>
      ))}
      <View style={styles.legend} accessibilityLabel="Légende : de aucune activité à toutes les habitudes accomplies">
        <Text variant="caption" tone="tertiary">Moins</Text>
        {colors.heat.map((c, i) => <View key={i} style={[styles.legendCell, { backgroundColor: c }]} />)}
        <Text variant="caption" tone="tertiary">Toutes</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  nav: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  headCell: { flex: 1, textAlign: 'center', marginBottom: 6, fontSize: 11 },
  cellWrap: { flex: 1, aspectRatio: 1, padding: 2.5 },
  cell: { flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: space.sm },
  legendCell: { width: 12, height: 12, borderRadius: 3 },
});
