import React, { useCallback } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { radius } from '../theme';
import { useTheme } from '../theme-context';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'del'],
] as const;

function tap() {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
}

export function appendKey(value: string, key: string): string {
  if (key === 'del') return value.slice(0, -1);
  if (key === '.') {
    if (value.includes('.')) return value;
    return value === '' ? '0.' : `${value}.`;
  }
  if (!/^\d$/.test(key)) return value;
  if (value.includes('.')) {
    const [, frac = ''] = value.split('.');
    if (frac.length >= 2) return value;
    return value + key;
  }
  if (value === '0') return key;
  if (value.replace('.', '').length >= 11) return value;
  return value + key;
}

export default function Keypad({
  value,
  onChange,
  onSave,
  saveLabel = '保存',
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  saveLabel?: string;
  disabled?: boolean;
}) {
  const t = useTheme();

  const handle = useCallback(
    (k: string) => {
      tap();
      onChange(appendKey(value, k));
    },
    [value, onChange],
  );

  return (
    <View style={[styles.wrap, { backgroundColor: t.keypad, borderTopColor: t.border }]}>
      <View style={styles.grid}>
        {KEYS.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((k) => (
              <Pressable
                key={k}
                onPress={() => handle(k)}
                onLongPress={k === 'del' ? () => onChange('') : undefined}
                style={({ pressed }) => [styles.key, { backgroundColor: pressed ? t.cardAlt : 'transparent' }]}
              >
                <Text style={[styles.keyText, { color: t.text }]}>
                  {k === 'del' ? '⌫' : k}
                </Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
      <Pressable
        onPress={() => {
          tap();
          onSave();
        }}
        disabled={disabled}
        style={({ pressed }) => [
          styles.save,
          {
            backgroundColor: t.primary,
            opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text style={[styles.saveText, { color: t.onPrimary }]}>{saveLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  grid: {},
  row: { flexDirection: 'row' },
  key: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  keyText: { fontSize: 24, fontWeight: '500', fontVariant: ['tabular-nums'] },
  save: {
    marginTop: 6,
    height: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: { fontSize: 17, fontWeight: '600' },
});