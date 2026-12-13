import React, { useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/db';
import { useTheme } from '../theme-context';
import { Press } from '../components/ui';

const KEYS: string[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', '⌫'],
];

/** 应用锁：输 4 位 PIN 解锁 */
export default function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useStore();
  const pin = db.settings.lockPin ?? '';
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;

  const wrong = () => {
    setError(true);
    setInput('');
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true, easing: Easing.linear }),
      Animated.timing(shake, { toValue: -1, duration: 60, useNativeDriver: true, easing: Easing.linear }),
      Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true, easing: Easing.linear }),
      Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true, easing: Easing.linear }),
    ]).start();
    setTimeout(() => setError(false), 700);
  };

  const push = (k: string) => {
    if (k === '⌫') {
      setInput((v) => v.slice(0, -1));
      return;
    }
    if (k === '' || input.length >= 4) return;
    const next = input + k;
    setInput(next);
    if (next.length === 4) {
      if (next === pin) {
        setTimeout(onUnlock, 120);
      } else {
        setTimeout(wrong, 120);
      }
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.bg,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        alignItems: 'center',
      }}
    >
      <View style={{ alignItems: 'center', marginTop: 70 }}>
        <Text style={{ fontSize: 46 }}>🔒</Text>
        <Text style={{ color: t.text, fontSize: 20, fontWeight: '700', marginTop: 14 }}>记一笔</Text>
        <Text style={{ color: error ? t.danger : t.textMuted, fontSize: 13, marginTop: 8 }}>
          {error ? '密码不对，再试一次' : '输入 4 位密码'}
        </Text>
      </View>

      <Animated.View
        style={{
          flexDirection: 'row',
          gap: 18,
          marginTop: 34,
          transform: [{ translateX: Animated.multiply(shake, 10) }],
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: i < input.length ? (error ? t.danger : t.primary) : t.cardAlt,
              borderWidth: 1,
              borderColor: i < input.length ? 'transparent' : t.border,
            }}
          />
        ))}
      </Animated.View>

      <View style={{ flex: 1 }} />

      <View style={{ width: '100%', maxWidth: 300, paddingHorizontal: 24 }}>
        {KEYS.map((row, ri) => (
          <View key={ri} style={{ flexDirection: 'row', marginBottom: 12 }}>
            {row.map((k, ci) => (
              <Press
                key={ci}
                onPress={() => push(k)}
                style={{
                  flex: 1,
                  marginHorizontal: 6,
                  height: 62,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: k === '' ? 'transparent' : t.card,
                }}
              >
                <Text style={{ color: t.text, fontSize: 24, fontWeight: '500' }}>{k}</Text>
              </Press>
            ))}
          </View>
        ))}
      </View>

      <View style={{ height: 40 }} />
    </View>
  );
}