import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { monthGrid, monthLabel, shiftMonth, toDateStr } from '../lib/date';
import { useTheme } from '../theme-context';
import { Sheet, Press } from './ui';

const WEEK_SHORT = ['日', '一', '二', '三', '四', '五', '六'];

/** 底部日历选择器 */
export default function CalendarSheet({
  visible,
  value,
  onClose,
  onPick,
}: {
  visible: boolean;
  value: string;
  onClose: () => void;
  onPick: (date: string) => void;
}) {
  const t = useTheme();
  const [month, setMonth] = useState(value.slice(0, 7));

  useEffect(() => {
    if (visible) setMonth(value.slice(0, 7));
  }, [visible, value]);

  const cells = useMemo(() => monthGrid(month), [month]);
  const today = toDateStr();

  return (
    <Sheet visible={visible} onClose={onClose} title="选择日期">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
        <Press onPress={() => setMonth((m) => shiftMonth(m, -1))} style={{ padding: 8 }}>
          <Text style={{ color: t.primary, fontSize: 22 }}>‹</Text>
        </Press>
        <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>{monthLabel(month)}</Text>
        <Press onPress={() => setMonth((m) => shiftMonth(m, 1))} style={{ padding: 8 }}>
          <Text style={{ color: t.primary, fontSize: 22 }}>›</Text>
        </Press>
      </View>

      <View style={{ flexDirection: 'row', marginBottom: 4 }}>
        {WEEK_SHORT.map((w) => (
          <View key={w} style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}>
            <Text style={{ color: t.textMuted, fontSize: 12 }}>{w}</Text>
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((c) => {
          const selected = c.date === value;
          const isToday = c.date === today;
          return (
            <View key={c.date} style={{ width: `${100 / 7}%`, paddingVertical: 3 }}>
              <Press
                onPress={() => {
                  onPick(c.date);
                  onClose();
                }}
                style={{
                  height: 42,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 12,
                  backgroundColor: selected ? t.primary : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    color: selected ? t.onPrimary : c.inMonth ? t.text : t.textMuted,
                    fontWeight: selected || isToday ? '600' : '400',
                  }}
                >
                  {Number(c.date.slice(8))}
                </Text>
                {isToday && !selected ? (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 5,
                      width: 4,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: t.primary,
                    }}
                  />
                ) : null}
              </Press>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}