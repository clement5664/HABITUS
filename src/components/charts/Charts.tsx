import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { Text } from '../ui/Text';

export interface Datum {
  key: string;
  label: string; // libellé d'axe (court)
  value: number;
  detail?: string; // libellé de l'info-bulle
}

function useWidth(): [number, (e: LayoutChangeEvent) => void] {
  const [w, setW] = useState(0);
  return [w, (e) => setW(Math.round(e.nativeEvent.layout.width))];
}

/** Barres verticales, une seule série, une seule teinte. Toucher une barre affiche sa valeur. */
export function BarChart({ data, height = 150, unit = '', maxLabels = 7, highlightLast = true, format }: { data: Datum[]; height?: number; unit?: string; maxLabels?: number; highlightLast?: boolean; format?: (v: number) => string }) {
  const { colors } = useTheme();
  const [w, onLayout] = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const n = data.length;
  const slot = w ? w / Math.max(1, n) : 0;
  const barW = Math.max(2, Math.min(slot - 2, slot * 0.62, 26));
  const plotH = height - 22;
  const step = Math.ceil(n / maxLabels);
  const fmt = format ?? ((v: number) => `${v}${unit}`);
  const active = sel ?? (highlightLast ? n - 1 : null);
  const d = active !== null ? data[active] : null;

  return (
    <View onLayout={onLayout} accessibilityRole="image" accessibilityLabel={data.map((x) => `${x.detail ?? x.label} : ${fmt(x.value)}`).join(', ')}>
      <View style={styles.tooltipRow}>
        {d ? (
          <Text variant="caption" tone="secondary">
            <Text variant="caption" style={{ fontFamily: 'Inter_600SemiBold' }}>{fmt(d.value)}</Text>  ·  {d.detail ?? d.label}
          </Text>
        ) : null}
      </View>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {/* ligne de base discrète */}
          <Line x1={0} x2={w} y1={plotH + 0.5} y2={plotH + 0.5} stroke={colors.border} strokeWidth={1} />
          {data.map((x, i) => {
            const h = x.value > 0 ? Math.max(3, (x.value / max) * (plotH - 6)) : 0;
            const xPos = i * slot + (slot - barW) / 2;
            const r = Math.min(4, barW / 2, h);
            const y = plotH - h;
            const fill = active === i ? colors.primary : colors.heat[2];
            return h > 0 ? (
              <Path key={x.key} d={`M${xPos},${plotH} V${y + r} Q${xPos},${y} ${xPos + r},${y} H${xPos + barW - r} Q${xPos + barW},${y} ${xPos + barW},${y + r} V${plotH} Z`} fill={fill} />
            ) : (
              <Rect key={x.key} x={xPos} y={plotH - 1} width={barW} height={1} fill={colors.borderStrong} />
            );
          })}
        </Svg>
      ) : <View style={{ height }} />}
      {/* zones tactiles plus larges que les barres */}
      <View style={[StyleSheet.absoluteFill, { top: 24, flexDirection: 'row' }]}>
        {data.map((x, i) => (
          <Pressable key={x.key} style={{ flex: 1 }} onPress={() => setSel(i === sel ? null : i)} accessibilityLabel={`${x.detail ?? x.label} : ${fmt(x.value)}`} />
        ))}
      </View>
      <View style={styles.labels} pointerEvents="none">
        {data.map((x, i) => (
          <Text key={x.key} variant="caption" tone="tertiary" style={{ width: slot, textAlign: 'center', fontSize: 10.5 }} numberOfLines={1}>
            {i % step === 0 || i === n - 1 ? x.label : ''}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Courbe (série unique) : ligne 2px, point sélectionné ≥ 8px avec anneau de surface. */
export function LineChart({ data, height = 140, unit = '' }: { data: Datum[]; height?: number; unit?: string }) {
  const { colors } = useTheme();
  const [w, onLayout] = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const n = data.length;
  const max = Math.max(1, ...data.map((d) => d.value));
  const plotH = height - 20;
  const xAt = (i: number) => (n <= 1 ? w / 2 : 4 + (i * (w - 8)) / (n - 1));
  const yAt = (v: number) => 6 + (plotH - 12) * (1 - v / max);
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${xAt(i).toFixed(1)},${yAt(d.value).toFixed(1)}`).join(' ');
  const active = sel ?? n - 1;
  const d = data[active];
  return (
    <View onLayout={onLayout} accessibilityRole="image" accessibilityLabel={`Maximum ${max}${unit}, dernière valeur ${data[n - 1]?.value ?? 0}${unit}`}>
      <View style={styles.tooltipRow}>
        {d ? <Text variant="caption" tone="secondary"><Text variant="caption" style={{ fontFamily: 'Inter_600SemiBold' }}>{d.value}{unit}</Text>  ·  {d.detail ?? d.label}</Text> : null}
      </View>
      {w > 0 && n > 0 ? (
        <Svg width={w} height={height}>
          <Line x1={0} x2={w} y1={plotH + 0.5} y2={plotH + 0.5} stroke={colors.border} strokeWidth={1} />
          <Line x1={0} x2={w} y1={yAt(max)} y2={yAt(max)} stroke={colors.border} strokeWidth={1} strokeDasharray="3 4" />
          <Path d={`${path} L${xAt(n - 1)},${plotH} L${xAt(0)},${plotH} Z`} fill={colors.primarySoft} opacity={0.6} />
          <Path d={path} stroke={colors.primary} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {d ? (
            <>
              <Line x1={xAt(active)} x2={xAt(active)} y1={0} y2={plotH} stroke={colors.borderStrong} strokeWidth={1} />
              <Circle cx={xAt(active)} cy={yAt(d.value)} r={5.5} fill={colors.primary} stroke={colors.surface} strokeWidth={2} />
            </>
          ) : null}
        </Svg>
      ) : <View style={{ height }} />}
      <View style={[StyleSheet.absoluteFill, { top: 24, flexDirection: 'row' }]}>
        {data.map((x, i) => <Pressable key={x.key} style={{ flex: 1 }} onPress={() => setSel(i)} accessibilityLabel={`${x.detail ?? x.label} : ${x.value}${unit}`} />)}
      </View>
      <View style={[styles.labels, { justifyContent: 'space-between' }]} pointerEvents="none">
        <Text variant="caption" tone="tertiary" style={{ fontSize: 10.5 }}>{data[0]?.label}</Text>
        <Text variant="caption" tone="tertiary" style={{ fontSize: 10.5 }}>{data[n - 1]?.label}</Text>
      </View>
    </View>
  );
}

/** Barres horizontales triées (répartition) : une teinte, valeur en texte. */
export function HBarList({ data, unit = '' }: { data: Datum[]; unit?: string }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  return (
    <View style={{ gap: space.sm }}>
      {data.map((d) => (
        <View key={d.key} accessible accessibilityLabel={`${d.label} : ${d.value}${unit}, ${Math.round((d.value / total) * 100)} pour cent`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
            <Text variant="callout">{d.label}</Text>
            <Text variant="callout" tone="secondary">{d.value}{unit} · {Math.round((d.value / total) * 100)} %</Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
            <View style={{ width: `${(d.value / max) * 100}%`, height: 8, borderRadius: 4, backgroundColor: colors.primary }} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tooltipRow: { height: 20, justifyContent: 'center', marginBottom: 4 },
  labels: { flexDirection: 'row', marginTop: 4 },
});
