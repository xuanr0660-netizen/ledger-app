import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Keyboard, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/db';
import { useFilter } from '../store/filter';
import { Tx } from '../types';
import { currentMonth, dateLabel, relativeDayLabel } from '../lib/date';
import { fmtYuan } from '../lib/format';
import { groupByDate, searchTxs, totals, txsInRange } from '../lib/stats';
import { resolveRange } from '../lib/range';
import { summaryOf } from '../lib/accounts';
import { useTheme } from '../theme-context';
import { radius } from '../theme';
import { Card, Divider, EmptyState, Press, Sheet } from '../components/ui';
import { ProgressBar } from '../components/charts';
import { TxList } from '../components/TxList';
import { RangeChips } from '../components/RangeChips';
import DateWheelSheet from '../components/DateWheelSheet';

export default function ListScreen({ onAdd, onEdit }: { onAdd: () => void; onEdit: (tx: Tx) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { db, deleteTx, setActiveBook } = useStore();
  const { rangeKey, custom, query, setRangeKey, setCustom, setQuery, reset } = useFilter();
  const [bookOpen, setBookOpen] = useState(false);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // 键盘弹起时隐藏「记一笔」按钮：否则 adjustResize 会把它顶到屏幕中间
  const [kbOpen, setKbOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKbOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const bookId = db.settings.activeBookId;
  const book = db.books.find((b) => b.id === bookId) ?? db.books[0];

  const range = useMemo(() => resolveRange(rangeKey, custom), [rangeKey, custom]);
  const catMap = useMemo(() => new Map(db.categories.map((c) => [c.id, c])), [db.categories]);
  const accMap = useMemo(() => new Map(db.accounts.map((a) => [a.id, a])), [db.accounts]);

  const ranged = useMemo(() => txsInRange(db, bookId, range), [db, bookId, range]);
  const txs = useMemo(() => searchTxs(ranged, query, catMap), [ranged, query, catMap]);
  const sum = useMemo(() => totals(txs), [txs]);
  const groups = useMemo(() => groupByDate(txs), [txs]);

  const budget = db.budgets.find((b) => b.bookId === bookId && !b.categoryId);
  const budgetRatio = budget && budget.amount > 0 ? sum.expense / budget.amount : 0;
  const budgetColor = budgetRatio >= 1 ? t.danger : budgetRatio >= 0.8 ? t.warn : t.primary;

  const searching = query.trim().length > 0;
  const dirty = rangeKey !== 'thisMonth' || searching;
  const isCurrentMonth =
    range.start.slice(0, 7) === currentMonth() && range.end.slice(0, 7) === currentMonth();

  const dayTitle = (date: string) => {
    const rel = relativeDayLabel(date);
    const y = date.slice(0, 4);
    const yearPart = y !== String(new Date().getFullYear()) ? `${y}年 ` : '';
    return `${rel ? `${rel} · ` : ''}${yearPart}${dateLabel(date)}`;
  };

  const onLongPress = (tx: Tx) => {
    Alert.alert(`${catMap.get(tx.categoryId)?.name ?? '记录'}  ${fmtYuan(tx.amount)}`, '', [
      { text: '取消', style: 'cancel' },
      { text: '编辑', onPress: () => onEdit(tx) },
      { text: '删除', style: 'destructive', onPress: () => deleteTx(tx.id) },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      {/* 账本 + 计数 */}
      <View style={{ paddingHorizontal: 16, paddingTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Press
            onPress={() => setBookOpen(true)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingRight: 8 }}
          >
            <Text style={{ fontSize: 16 }}>{book?.emoji ?? '📒'}</Text>
            <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>{book?.name ?? '账本'}</Text>
            <Text style={{ color: t.textMuted, fontSize: 10 }}>▾</Text>
          </Press>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Press onPress={() => setSearchOpen((v) => !v)} hitSlop={10} style={{ padding: 2 }}>
              <Text style={{ fontSize: 17, color: searchOpen ? t.primary : t.textSub }}>🔍</Text>
            </Press>
            <Text style={{ color: t.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
              {txs.length} 笔
            </Text>
            {dirty ? (
              <Press onPress={reset} hitSlop={10}>
                <Text style={{ color: t.primary, fontSize: 13 }}>重置</Text>
              </Press>
            ) : null}
          </View>
        </View>

        {/* 关键词 */}
        {searchOpen ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: t.cardAlt,
            borderRadius: radius.md,
            paddingHorizontal: 12,
            height: 40,
            marginTop: 4,
          }}
        >
          <Text style={{ fontSize: 13, color: t.textMuted }}>🔍</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="搜备注、分类、日期、金额"
            placeholderTextColor={t.textMuted}
            style={{ flex: 1, color: t.text, fontSize: 14, paddingVertical: 0 }}
          />
          {query.length > 0 ? (
            <Press onPress={() => setQuery('')} hitSlop={10}>
              <Text style={{ color: t.textMuted, fontSize: 14 }}>✕</Text>
            </Press>
          ) : null}
        </View>
        ) : null}

        {/* 时间范围 */}
        <View style={{ marginTop: 10 }}>
          <RangeChips active={rangeKey} onPick={setRangeKey} />
        </View>

        {/* 自定义起止 */}
        {rangeKey === 'custom' ? (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            {(
              [
                ['start', '开始'],
                ['end', '结束'],
              ] as const
            ).map(([key, label]) => (
              <Press
                key={key}
                onPress={() => setPicking(key)}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: t.card,
                  borderRadius: radius.md,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderWidth: 1,
                  borderColor: t.border,
                }}
              >
                <Text style={{ color: t.textMuted, fontSize: 12 }}>{label}</Text>
                <Text style={{ color: t.primary, fontSize: 13, fontVariant: ['tabular-nums'] }}>
                  {custom[key].slice(5)}
                </Text>
              </Press>
            ))}
          </View>
        ) : null}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 150 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* 收支总览（钱迹式三列居中） */}
        <Card pad={18}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '500', textAlign: 'center', marginBottom: 16 }}>
            收支总览
          </Text>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.textMuted, fontSize: 12 }}>支出</Text>
              <Text
                style={{
                  color: t.text,
                  fontSize: 20,
                  fontWeight: '600',
                  marginTop: 6,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {fmtYuan(sum.expense)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.textMuted, fontSize: 12 }}>结余</Text>
              <Text
                style={{
                  color: sum.balance >= 0 ? t.text : t.danger,
                  fontSize: 20,
                  fontWeight: '600',
                  marginTop: 6,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {fmtYuan(sum.balance, { sign: sum.balance > 0 })}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.textMuted, fontSize: 12 }}>收入</Text>
              <Text
                style={{
                  color: t.text,
                  fontSize: 20,
                  fontWeight: '600',
                  marginTop: 6,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {fmtYuan(sum.income)}
              </Text>
            </View>
          </View>
          {(() => {
            const s = summaryOf(db);
            return (
              <>
                <Divider style={{ marginVertical: 14 }} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={{ color: t.textMuted, fontSize: 13 }}>净值</Text>
                    <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 2, fontVariant: ['tabular-nums'] }}>
                      资产 {fmtYuan(s.assets)} · 负债 {fmtYuan(s.liabilities)}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: s.net >= 0 ? t.text : t.danger,
                      fontSize: 18,
                      fontWeight: '700',
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {fmtYuan(s.net, { sign: s.net > 0 })}
                  </Text>
                </View>
                {s.receivable > 0 || s.payable > 0 ? (
                  <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 8 }}>
                    {s.receivable > 0 ? `别人欠我 ${fmtYuan(s.receivable)}` : ''}
                    {s.receivable > 0 && s.payable > 0 ? ' · ' : ''}
                    {s.payable > 0 ? `我欠别人 ${fmtYuan(s.payable)}` : ''}
                  </Text>
                ) : null}
              </>
            );
          })()}
        </Card>

        {/* 预算（仅本月有意义） */}
        {budget && isCurrentMonth && !searching ? (
          <Card style={{ marginTop: 12 }} pad={16}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: t.textSub, fontSize: 13, fontWeight: '500' }}>本月预算</Text>
              <Text style={{ color: t.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                {fmtYuan(sum.expense)} / {fmtYuan(budget.amount)}
              </Text>
            </View>
            <ProgressBar ratio={budgetRatio} color={budgetColor} />
            <Text style={{ color: budgetRatio >= 1 ? t.danger : t.textMuted, fontSize: 12, marginTop: 8 }}>
              {budgetRatio >= 1
                ? `已超支 ${fmtYuan(sum.expense - budget.amount)}`
                : `还剩 ${fmtYuan(budget.amount - sum.expense)}（${Math.round(budgetRatio * 100)}%）`}
            </Text>
          </Card>
        ) : null}

        {/* 明细 */}
        {groups.length === 0 ? (
          searching ? (
            <EmptyState emoji="🔍" title="没有匹配的记录" hint="换个关键词或时间范围" />
          ) : (
            <EmptyState
              emoji="🪙"
              title="这段时间还没有记录"
              hint={rangeKey === 'thisMonth' ? '点下面的 + 记第一笔' : '换个时间范围看看'}
            />
          )
        ) : (
          <TxList
            groups={groups}
            catMap={catMap}
            accMap={accMap}
            onPress={onEdit}
            onLongPress={onLongPress}
            dayLabel={dayTitle}
          />
        )}
      </ScrollView>

      {/* 记一笔 */}
      {kbOpen ? null : (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: insets.bottom + 78,
            alignItems: 'center',
          }}
        >
          <Press
            onPress={onAdd}
            style={{
              width: 58,
              height: 58,
              borderRadius: 29,
              backgroundColor: t.primary,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: t.primary,
              shadowOpacity: 0.35,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 6 },
              elevation: 6,
            }}
          >
            <Text style={{ color: t.onPrimary, fontSize: 30, marginTop: -2, fontWeight: '400' }}>+</Text>
          </Press>
        </View>
      )}

      {/* 账本切换 */}
      <Sheet visible={bookOpen} onClose={() => setBookOpen(false)} title="切换账本">
        {db.books.map((b) => {
          const count = db.txs.filter((x) => x.bookId === b.id).length;
          return (
            <Press
              key={b.id}
              onPress={() => {
                setActiveBook(b.id);
                setBookOpen(false);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12 }}
            >
              <Text style={{ fontSize: 20 }}>{b.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: t.text, fontSize: 15 }}>{b.name}</Text>
                <Text style={{ color: t.textMuted, fontSize: 11 }}>{count} 笔记录</Text>
              </View>
              {b.id === bookId ? <Text style={{ color: t.primary, fontSize: 15 }}>✓</Text> : null}
            </Press>
          );
        })}
      </Sheet>

      <DateWheelSheet
        visible={picking !== null}
        value={picking === 'end' ? custom.end : custom.start}
        onClose={() => setPicking(null)}
        onPick={(d) => {
          setCustom(picking === 'end' ? { ...custom, end: d } : { ...custom, start: d });
          setPicking(null);
        }}
      />
    </View>
  );
}
