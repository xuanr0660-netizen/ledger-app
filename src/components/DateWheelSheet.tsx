import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme-context';
import { Press } from './ui';

const ITEM_H = 38;
const VISIBLE_ROWS = 5;
const HEIGHT = ITEM_H * VISIBLE_ROWS;

const pad2 = (n: number) => String(n).padStart(2, '0');
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export type WheelMode = 'ym' | 'ymd';

function parseValue(value: string) {
  const [ys, ms, ds] = value.split('-');
  return {
    y: Number(ys) || new Date().getFullYear(),
    m: Number(ms) || 1,
    d: Number(ds) || 1,
  };
}

/** 单列滚轮：滚动结束后吸附到整格 */
function WheelColumn({
  items,
  index,
  onChange,
  resetKey,
  suffix = '',
}: {
  items: number[];
  index: number;
  onChange: (i: number) => void;
  resetKey: string;
  suffix?: string;
}) {
  const t = useTheme();
  const ref = useRef<any>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cur = useRef(index);

  // 只在「重新打开」或「列长变化」时重新定位，用户自己滚动时不打扰
  useEffect(() => {
    cur.current = index;
    ref.current?.scrollTo({ y: index * ITEM_H, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, items.length]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const settle = (y: number) => {
    const i = clamp(Math.round(y / ITEM_H), 0, items.length - 1);
    if (i !== cur.current) {
      cur.current = i;
      onChange(i);
    }
    ref.current?.scrollTo({ y: i * ITEM_H, animated: true });
  };

  return (
    <ScrollView
      ref={ref}
      style={{ flex: 1, height: HEIGHT }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_H}
      decelerationRate="fast"
      scrollEventThrottle={16}
      contentContainerStyle={{ paddingVertical: (HEIGHT - ITEM_H) / 2 }}
      onScroll={(e) => {
        const y = e.nativeEvent.contentOffset.y;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => settle(y), 180);
      }}
      onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.y)}
      onScrollEndDrag={(e) => settle(e.nativeEvent.contentOffset.y)}
    >
      {items.map((v, i) => (
        <Pressable
          key={v}
          onPress={() => settle(i * ITEM_H)}
          style={{ height: ITEM_H, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text
            style={{
              fontSize: i === index ? 18 : 15,
              fontWeight: i === index ? '600' : '400',
              color: i === index ? t.text : t.textMuted,
            }}
          >
            {v}
            {suffix}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** 滚轮式日期选择：mode='ymd' 选年月日，mode='ym' 选年月 */
export default function DateWheelSheet({
  visible,
  value,
  mode = 'ymd',
  title = '选择日期',
  onClose,
  onPick,
}: {
  visible: boolean;
  value: string;
  mode?: WheelMode;
  title?: string;
  onClose: () => void;
  onPick: (v: string) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  const [y, setY] = useState(() => parseValue(value).y);
  const [m, setM] = useState(() => parseValue(value).m);
  const [d, setD] = useState(() => parseValue(value).d);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const p = parseValue(value);
    setY(p.y);
    setM(p.m);
    setD(p.d);
    setResetKey((k) => k + 1);
  }, [visible, value]);

  const years = useMemo(() => {
    const out: number[] = [];
    for (let i = 1970; i <= 2100; i++) out.push(i);
    return out;
  }, []);
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);
  const days = useMemo(
    () => Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => i + 1),
    [y, m]
  );

  useEffect(() => {
    if (d > days.length) setD(days.length);
  }, [days.length, d]);

  const confirm = () => {
    const mm = pad2(m);
    onPick(mode === 'ym' ? `${y}-${mm}` : `${y}-${mm}-${pad2(Math.min(d, days.length))}`);
    onClose();
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={onClose} />
        <View
          style={{
            backgroundColor: t.bg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingBottom: insets.bottom + 14,
          }}
        >
          <View
            style={{
              height: 52,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 20,
            }}
          >
            <Press onPress={onClose} hitSlop={12}>
              <Text style={{ color: t.textMuted, fontSize: 15 }}>取消</Text>
            </Press>
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>{title}</Text>
            <Press onPress={confirm} hitSlop={12}>
              <Text style={{ color: t.primary, fontSize: 15, fontWeight: '600' }}>确定</Text>
            </Press>
          </View>

          {/* 选中高亮条 */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 52 + (HEIGHT - ITEM_H) / 2,
              left: 16,
              right: 16,
              height: ITEM_H,
              borderRadius: 12,
              backgroundColor: t.cardAlt,
            }}
          />

          <View style={{ flexDirection: 'row', paddingHorizontal: 16 }}>
            <WheelColumn
              items={years}
              index={Math.max(0, years.indexOf(y))}
              onChange={(i) => setY(years[i])}
              resetKey={`${resetKey}`}
              suffix="年"
            />
            <WheelColumn
              items={months}
              index={Math.max(0, months.indexOf(m))}
              onChange={(i) => setM(months[i])}
              resetKey={`${resetKey}`}
              suffix="月"
            />
            {mode === 'ymd' ? (
              <WheelColumn
                items={days}
                index={Math.max(0, days.indexOf(d))}
                onChange={(i) => setD(days[i])}
                resetKey={`${resetKey}`}
                suffix="日"
              />
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
