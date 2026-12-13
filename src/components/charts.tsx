import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useTheme } from '../theme-context';

/* -------------------------------- RingChart ------------------------------- */

export type RingSlice = { label: string; value: number; color: string };

/** 金额位数越多字号越小，保证长金额也能完整落在圆环中间。 */
function centerFontSize(text: string): number {
  const n = text.length;
  if (n <= 7) return 24;
  if (n <= 9) return 21;
  if (n <= 11) return 18;
  if (n <= 14) return 15;
  return 13;
}

export function RingChart({
  data,
  size = 190,
  thickness = 18,
  centerLabel,
  centerValue,
}: {
  data: RingSlice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const t = useTheme();
  const total = data.reduce((s, d) => s + Math.max(0, d.value), 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;

  const visible = data.filter((d) => d.value > 0);
  const gap = visible.length > 1 ? 2 : 0;
  let offset = 0;

  const slices = visible.map((d, i) => {
      const frac = total > 0 ? d.value / total : 0;
      const len = Math.max(frac * c - gap, 0);
      const el = (
        <Circle
          key={i}
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={d.color}
          strokeWidth={thickness}
          fill="none"
          strokeDasharray={`${len} ${c}`}
          strokeDashoffset={-offset}
          strokeLinecap="butt"
        />
      );
      offset += frac * c;
      return el;
    });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={t.cardAlt}
            strokeWidth={thickness}
            fill="none"
          />
          {slices}
        </G>
      </Svg>
      <View style={StyleSheet.absoluteFill as any} pointerEvents="none">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {centerLabel ? (
            <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 2 }}>{centerLabel}</Text>
          ) : null}
          {centerValue ? (
            <Text
              numberOfLines={1}
              style={{
                color: t.text,
                fontSize: centerFontSize(centerValue),
                fontWeight: '700',
                fontVariant: ['tabular-nums'],
                letterSpacing: -0.5,
                maxWidth: size - thickness * 2 - 16,
                textAlign: 'center',
              }}
            >
              {centerValue}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/* -------------------------------- BarChart ------------------------------- */

export function BarChart({
  data,
  height = 120,
  formatValue,
  gap = 8,
  valueFontSize = 10,
}: {
  data: { label: string; value: number; highlight?: boolean }[];
  height?: number;
  formatValue?: (v: number) => string;
  gap?: number;
  valueFontSize?: number;
}) {
  const t = useTheme();
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: height + 48, gap }}>
      {data.map((d) => {
        const h = Math.max((d.value / max) * height, d.value > 0 ? 4 : 2);
        return (
          <View key={d.label} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
            {d.value > 0 ? (
              (() => {
                const text = formatValue ? formatValue(d.value) : String(d.value);
                // 12 根柱子时每列只有 ~28px，字长了会变省略号：按字符数缩字号保证完整
                const fs =
                  text.length > 7 ? 6.5 : text.length > 5 ? 7.5 : text.length > 3 ? 8.5 : valueFontSize;
                return (
                  <Text
                    style={{
                      color: d.highlight ? t.primary : t.textSub,
                      fontSize: fs,
                      marginBottom: 4,
                      width: '100%',
                      textAlign: 'center',
                      fontVariant: ['tabular-nums'],
                    }}
                    numberOfLines={1}
                    allowFontScaling={false}
                  >
                    {text}
                  </Text>
                );
              })()
            ) : null}
            <View
              style={{
                width: '100%',
                maxWidth: gap < 6 ? 22 : 34,
                height: h,
                borderRadius: 7,
                backgroundColor: d.highlight ? t.primary : t.cardAlt,
              }}
            />
            <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 6 }}>{d.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

/* ------------------------------- ProgressBar ----------------------------- */

export function ProgressBar({
  ratio,
  color,
  track,
  height = 8,
}: {
  ratio: number;
  color: string;
  track?: string;
  height?: number;
}) {
  const t = useTheme();
  const clamped = Math.max(0, Math.min(ratio, 1));
  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: track ?? t.cardAlt,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${(clamped * 100).toFixed(2)}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}
