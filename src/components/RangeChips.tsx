import React from 'react';
import { ScrollView, Text } from 'react-native';
import { RANGE_OPTIONS, RangeKey } from '../lib/range';
import { useTheme } from '../theme-context';
import { radius } from '../theme';
import { Press } from './ui';

/** 时间范围一行（横向滚动，不换行），明细页与查询场景共用 */
export function RangeChips({
  active,
  onPick,
}: {
  active: RangeKey;
  onPick: (key: RangeKey) => void;
}) {
  const t = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 8 }}
    >
      {RANGE_OPTIONS.map((opt) => {
        const on = active === opt.key;
        return (
          <Press
            key={opt.key}
            onPress={() => onPick(opt.key)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: radius.pill,
              backgroundColor: on ? t.primary : t.cardAlt,
            }}
          >
            <Text
              style={{
                color: on ? t.onPrimary : t.textSub,
                fontSize: 13,
                fontWeight: on ? '600' : '500',
              }}
            >
              {opt.label}
            </Text>
          </Press>
        );
      })}
    </ScrollView>
  );
}