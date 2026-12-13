import React, { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BookmarkCheck, BookmarkPlus, BookOpen, ChevronLeft, ChevronRight, Quote, WifiOff } from 'lucide-react-native';
import { Card, Chip, EmptyState, PressableScale, Screen, StackHeader, Text } from '@/components/ui';
import { addDays, formatLongDate, isDateKey } from '@/domain/dates';
import { COLOR_HEX, COLOR_LABEL } from '@/domain/liturgy';
import { isQuotation, mainMassIndex, pickDailyQuote, quoteText, type Reading, type ReadingParagraph } from '@/domain/readings';
import { useDailyReadings } from '@/hooks/useDailyReadings';
import { useToday } from '@/hooks/useToday';
import { haptics } from '@/services/haptics';
import { readingsErrorMessage } from '@/services/readingsApi';
import { useReadingsStore } from '@/store/useReadingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Couleurs liturgiques telles qu'AELF les nomme */
const AELF_COLOR: Record<string, keyof typeof COLOR_HEX> = { violet: 'violet', rose: 'rose', blanc: 'white', vert: 'green', rouge: 'red' };

export default function ReadingsScreen() {
  const { colors, dark } = useTheme();
  const today = useToday();
  const params = useLocalSearchParams<{ date?: string }>();
  const [date, setDate] = useState(params.date && isDateKey(params.date) ? params.date : today);
  const { data, isLoading, error, refetch } = useDailyReadings(date);
  const chosenKey = useReadingsStore((s) => s.chosen[date]);
  const choose = useReadingsStore((s) => s.choose);
  const [massIndex, setMassIndex] = useState<number | null>(null);

  const mass = data ? data.masses[massIndex ?? mainMassIndex(data)] ?? data.masses[0] : undefined;
  const quote = useMemo(() => (data ? pickDailyQuote(data, chosenKey) : null), [data, chosenKey]);
  const color = data?.color ? AELF_COLOR[data.color.toLowerCase()] : undefined;
  const isToday = date === today;

  const go = (delta: number) => { haptics.selection(); setMassIndex(null); setDate((d) => addDays(d, delta)); };
  const keep = (r: Reading) => {
    haptics.success();
    choose(date, quote?.readingKey === r.key ? null : r.key);
  };

  return (
    <Screen header={<StackHeader title="Lectures du jour" />}>
      {/* Navigation entre les jours */}
      <View style={styles.dayNav}>
        <PressableScale onPress={() => go(-1)} hitSlop={10} style={[styles.navBtn, { borderColor: colors.border }]} accessibilityLabel="Jour précédent">
          <ChevronLeft size={20} color={colors.text} />
        </PressableScale>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="overline" tone={isToday ? 'accent' : 'secondary'}>{isToday ? 'Aujourd’hui' : formatLongDate(date)}</Text>
          {isToday ? <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>{formatLongDate(date)}</Text> : null}
        </View>
        <PressableScale onPress={() => go(1)} hitSlop={10} style={[styles.navBtn, { borderColor: colors.border }]} accessibilityLabel="Jour suivant">
          <ChevronRight size={20} color={colors.text} />
        </PressableScale>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text tone="secondary" style={{ marginTop: space.md }}>Chargement des lectures…</Text>
        </View>
      ) : !data || !mass ? (
        <View style={{ marginTop: space.xl }}>
          <EmptyState
            icon={<WifiOff size={28} color={colors.textSecondary} />}
            title="Lectures indisponibles"
            message={readingsErrorMessage(error)}
            action="Réessayer"
            onAction={() => refetch()}
          />
        </View>
      ) : (
        <>
          <Text variant="title" style={{ marginTop: space.lg }}>{data.dayName.replace(/\s*\([^)]*\)\s*$/, '')}</Text>
          {/\([^)]*\)\s*$/.test(data.dayName) ? (
            <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>{data.dayName.match(/\(([^)]*)\)\s*$/)![1]}</Text>
          ) : null}
          {color ? (
            <View style={styles.colorRow}>
              <View style={[styles.colorDot, { backgroundColor: COLOR_HEX[color] }]} />
              <Text variant="caption" tone="secondary">Couleur liturgique : {COLOR_LABEL[color].toLowerCase()}</Text>
            </View>
          ) : null}

          {/* Parole du jour */}
          {quote ? (
            <View style={[styles.quote, { backgroundColor: dark ? colors.surface : '#183D32' }]} testID="readings-quote">
              <Text variant="overline" color="#C4A66A">{isToday ? 'Parole à garder aujourd’hui' : 'Parole du jour'}</Text>
              <Quote size={20} color="#C4A66A" strokeWidth={1.5} style={{ marginTop: space.md }} />
              <Text variant="headline" color="#F7F5EF" style={{ marginTop: space.sm, fontSize: 22, lineHeight: 30 }}>« {quote.text} »</Text>
              <Text variant="callout" color="#DDE9DF" style={{ marginTop: space.md }}>{quote.reference} · {quote.readingLabel}</Text>
              <Text variant="caption" color="#A9B9AE" style={{ marginTop: space.sm }}>
                Touche « Retenir » sous une autre lecture pour choisir une autre parole.
              </Text>
            </View>
          ) : null}

          {/* Choix de la messe (Noël, Pâques, Rameaux…) */}
          {data.masses.length > 1 ? (
            <View style={styles.masses}>
              {data.masses.map((m, i) => (
                <Chip key={m.name + i} label={m.name} selected={m === mass} onPress={() => { haptics.selection(); setMassIndex(i); }} />
              ))}
            </View>
          ) : null}

          {/* Sommaire */}
          <View style={styles.summary}>
            {mass.readings.map((r) => (
              <Text key={r.key} variant="caption" tone="secondary">{r.label} · {r.reference}</Text>
            ))}
          </View>

          {mass.readings.map((r) => (
            <ReadingBlock key={r.key} reading={r} isQuote={quote?.readingKey === r.key} onKeep={() => keep(r)} />
          ))}

          <Text variant="caption" tone="tertiary" center style={{ marginTop: space.xl }}>
            Textes liturgiques : AELF (aelf.org), traduction officielle de la liturgie catholique en langue française.
          </Text>
        </>
      )}
    </Screen>
  );
}

function Paragraphs({ paragraphs, emphasis = false }: { paragraphs: ReadingParagraph[]; emphasis?: boolean }) {
  return (
    <>
      {paragraphs.map((p, i) => (
        <Text key={i} style={[styles.text, i > 0 && { marginTop: space.md }]} selectable>
          {p.map((l, j) => (
            <Text key={j} style={[styles.text, (l.bold || emphasis) && styles.bold]}>
              {l.text}{j < p.length - 1 ? '\n' : ''}
            </Text>
          ))}
        </Text>
      ))}
    </>
  );
}

function ReadingBlock({ reading: r, isQuote, onKeep }: { reading: Reading; isQuote: boolean; onKeep: () => void }) {
  const { colors } = useTheme();
  const quotable = isQuotation(r.title);
  return (
    <Card style={{ marginTop: space.lg, paddingVertical: space.xl }} testID={`reading-${r.type}`}>
      <View style={styles.readingHead}>
        <BookOpen size={16} color={colors.accent} strokeWidth={1.8} />
        <Text variant="overline" tone="accent" style={{ flex: 1 }}>{r.label}</Text>
        <Text variant="caption" tone="secondary">{r.reference}</Text>
      </View>
      {r.intro ? <Text variant="callout" tone="secondary" style={{ marginTop: space.md }}>{r.intro}</Text> : null}
      {r.title ? <Text variant="headline" style={{ marginTop: space.sm, fontSize: 20, lineHeight: 27 }}>{r.title}</Text> : null}

      {r.acclamation ? (
        <View style={[styles.refrain, { borderColor: colors.accent, backgroundColor: colors.surfaceAlt }]}>
          <Text variant="caption" tone="secondary" style={{ marginBottom: 6 }}>Acclamation{r.acclamationReference ? ` (${r.acclamationReference})` : ''}</Text>
          <Paragraphs paragraphs={r.acclamation} />
        </View>
      ) : null}
      {r.refrain ? (
        <View style={[styles.refrain, { borderColor: colors.accent, backgroundColor: colors.surfaceAlt }]}>
          <Text variant="caption" tone="secondary" style={{ marginBottom: 6 }}>Refrain{r.refrainReference ? ` (${r.refrainReference})` : ''}</Text>
          <Paragraphs paragraphs={r.refrain} emphasis />
        </View>
      ) : null}

      <View style={{ marginTop: space.lg }}>
        <Paragraphs paragraphs={r.paragraphs} />
      </View>

      {quotable ? (
        <PressableScale
          onPress={onKeep}
          style={[styles.keep, { borderColor: isQuote ? colors.accent : colors.border, backgroundColor: isQuote ? colors.accentSoft : 'transparent' }]}
          accessibilityRole="button"
          accessibilityState={{ selected: isQuote }}
          accessibilityLabel={isQuote ? 'Parole du jour retenue' : `Retenir « ${quoteText(r.title!)} » pour aujourd’hui`}
          testID={`keep-${r.type}`}
        >
          {isQuote ? <BookmarkCheck size={17} color={colors.text} /> : <BookmarkPlus size={17} color={colors.textSecondary} />}
          <Text variant="callout" tone={isQuote ? 'default' : 'secondary'}>{isQuote ? 'Parole du jour' : 'Retenir cette parole'}</Text>
        </PressableScale>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  dayNav: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.sm },
  navBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', paddingVertical: 80 },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.sm },
  colorDot: { width: 10, height: 10, borderRadius: 5 },
  quote: { marginTop: space.xl, borderRadius: radius.xl, padding: space.xl },
  masses: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: space.lg },
  summary: { marginTop: space.lg, gap: 4 },
  readingHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  refrain: { marginTop: space.lg, borderLeftWidth: 3, borderRadius: radius.sm, paddingVertical: space.md, paddingHorizontal: space.lg },
  text: { fontSize: 16, lineHeight: 26 },
  bold: { fontFamily: 'Inter_600SemiBold' },
  keep: { marginTop: space.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderRadius: radius.md, paddingVertical: 11 },
});
