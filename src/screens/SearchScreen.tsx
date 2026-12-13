import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/db';
import { Tx } from '../types';
import { dateLabel, relativeDayLabel } from '../lib/date';
import { fmtYuan } from '../lib/format';
import { groupByDate, searchTxs, totals, txsInRange } from '../lib/stats';
import { RangeKey, resolveRange, today } from '../lib/range';
import { useTheme } from '../theme-context';
import { radius } from '../theme';
import { BackArrow, EmptyState, Press } from '../components/ui';
import { RangeChips } from '../components/RangeChips';
import { TxList } from '../components/TxList';
import DateWheelSheet from '../components/DateWheelSheet';

/**
 * 查账单：从明细页点 🔍 进来的二级页。
 * 时间范围 + 关键词都在这里选，明细页本身只显示「当前月」。
 */
export default function SearchScreen({
  onBack,
  onEdit,
}: {
  onBack: () => void;
  onEdit: (tx: Tx) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useStore();

  const [query, setQuery] = useState('');
  const [rangeKey, setRangeKey] = useState<RangeKey>('all');
  const [custom, setCustom] = useState<{ start: string; end: string } | null>(null);
  const [pick, setPick] = useState<null | 'start' | 'end'>(null);

  const bookId = db.settings.activeBookId;
  const book = db.books.find((b) => b.id === bookId) ?? db.books[0];

  const catMap = useMemo(() => new Map(db.categories.map((c) => [c.id, c])), [db.categories]);
  const accMap = useMemo(() => new Map(db.accounts.map((a) => [a.id, a])), [db.accounts]);

  const range = useMemo(() => resolveRange(rangeKey, custom ?? undefined), [rangeKey, custom]);
  const base = useMemo(() => txsInRange(db, bookId, range), [db, bookId, range]);
  const result = useMemo(() => searchTxs(base, query, catMap), [base, query, catMap]);
  const sum = useMemo(() => totals(result), [result]);
  const groups = useMemo(() => groupByDate(result), [result]);

  const dayLabel = (date: string) => {
    const rel = relativeDayLabel(date);
    const y = date.slice(0, 4);
    const yearPart = y !== String(new Date().getFullYear()) ? `${y}年 ` : '';
    return `${rel ? `${rel} · ` : ''}${yearPart}${dateLabel(date).replace(/\s*周.$/, '')}`;
  };

  const onPickRange = (k: RangeKey) => {
    setRangeKey(k);
    if (k !== 'custom') return;
    // 自定义：先选开始，选完自动接结束
    if (!(custom && custom.start && custom.end)) setPick('start');
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      {/* 返回 + 关键词 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 6, gap: 8 }}>
        <BackArrow onPress={onBack} />
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: t.cardAlt,
            borderRadius: radius.md,
            paddingHorizontal: 12,
            height: 40,
          }}
        >
          <Text style={{ fontSize: 13, color: t.textMuted }}>🔍</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="搜备注、分类、日期、金额"
            placeholderTextColor={t.textMuted}
            autoFocus
            returnKeyType="search"
            style={{ flex: 1, color: t.text, fontSize: 14, paddingVertical: 0 }}
          />
          {query.length > 0 ? (
            <Press onPress={() => setQuery('')} hitSlop={10}>
              <Text style={{ color: t.textMuted, fontSize: 14 }}>✕</Text>
            </Press>
          ) : null}
        </View>
      </View>

      {/* 时间范围 */}
      <View style={{ paddingHorizontal: 16, marginTop: 12 }}>
        <RangeChips active={rangeKey} onPick={onPickRange} />
      </View>

      {/* 结果摘要 */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 18,
          marginTop: 12,
          gap: 8,
        }}
      >
        <Text numberOfLines={1} style={{ color: t.textSub, fontSize: 12, flexShrink: 1 }}>
          {book?.name ?? '账本'} · {range.label}
        </Text>
        <Text
          numberOfLines={1}
          style={{ color: t.textSub, fontSize: 12, fontVariant: ['tabular-nums'], flexShrink: 1 }}
        >
          {result.length} 笔 · 支¥{fmtYuan(sum.expense)} · 收¥{fmtYuan(sum.income)}
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 36 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {result.length === 0 ? (
          <View style={{ marginTop: 56 }}>
            <EmptyState
              emoji="🔍"
              title={query.trim() ? '没有找到相关账单' : '这段时间没有账单'}
              hint={query.trim() ? '换个关键词，或把时间范围放宽试试' : '换个时间范围看看'}
            />
          </View>
        ) : (
          <TxList
            groups={groups}
            catMap={catMap}
            accMap={accMap}
            onPress={onEdit}
            dayLabel={dayLabel}
            firstGap={16}
          />
        )}
      </ScrollView>

      <DateWheelSheet
        visible={pick !== null}
        value={pick === 'end' && custom ? custom.end : custom?.start ?? today()}
        title={pick === 'end' ? '选择结束日期' : '选择开始日期'}
        onClose={() => setPick(null)}
        onPick={(v) => {
          if (pick === 'start') {
            setCustom({ start: v, end: v });
            setPick('end');
          } else {
            setCustom((c) => ({ start: c?.start ?? v, end: v }));
            setPick(null);
          }
        }}
      />
    </View>
  );
}