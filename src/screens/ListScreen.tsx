import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/db';
import { useFilter } from '../store/filter';
import { Tx } from '../types';
import { currentMonth, dateLabel, monthLabel, relativeDayLabel } from '../lib/date';
import { fmtYuan } from '../lib/format';
import { groupByDate, searchTxs, totals, txsOfMonth } from '../lib/stats';
import { summaryOf } from '../lib/accounts';
import { useTheme } from '../theme-context';
import { radius } from '../theme';
import { Card, Divider, EmptyState, Press, Sheet } from '../components/ui';
import { ProgressBar } from '../components/charts';
import { TxList } from '../components/TxList';
import { ChevronIcon } from '../components/TabIcons';
import DateWheelSheet from '../components/DateWheelSheet';

/** 三列金额字数多了就缩字号，避免撑出列宽。 */
function overviewSize(text: string): number {
  const n = text.length;
  if (n <= 7) return 20;
  if (n <= 9) return 17;
  if (n <= 11) return 15;
  if (n <= 14) return 13;
  if (n <= 17) return 11;
  return 10;
}

/** 净值数字的字号：长了就缩小，避免把左边的标签挤变形 */
function netSize(text: string): number {
  if (text.length <= 10) return 18;
  if (text.length <= 13) return 16;
  if (text.length <= 16) return 14;
  return 12;
}

export default function ListScreen({ onAdd, onEdit }: { onAdd: () => void; onEdit: (tx: Tx) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { db, deleteTx, setActiveBook } = useStore();
  const { query, setQuery } = useFilter();
  const [bookOpen, setBookOpen] = useState(false);
  const [month, setMonth] = useState(currentMonth());
  const [monthOpen, setMonthOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  // RN 0.88 的 ScrollView ref 实际类型是 ScrollViewInstance（不是组件类型），这里按实例用 any
  const scrollRef = useRef<any>(null);
  const bottomTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const catMap = useMemo(() => new Map(db.categories.map((c) => [c.id, c])), [db.categories]);
  const accMap = useMemo(() => new Map(db.accounts.map((a) => [a.id, a])), [db.accounts]);

  /** 有记账记录的月份（升序），用于「滚到边界自动换月」时跳过空月份 */
  const monthsWithData = useMemo(() => {
    const s = new Set<string>();
    for (const x of db.txs) if (x.bookId === bookId) s.add(x.date.slice(0, 7));
    return Array.from(s).sort();
  }, [db.txs, bookId]);

  const prevMonth = useMemo(() => {
    const arr = monthsWithData.filter((m) => m < month);
    return arr.length ? arr[arr.length - 1] : null;
  }, [monthsWithData, month]);

  const nextMonth = useMemo(() => {
    const arr = monthsWithData.filter((m) => m > month);
    return arr.length ? arr[0] : null;
  }, [monthsWithData, month]);

  const monthTxs = useMemo(() => txsOfMonth(db, bookId, month), [db, bookId, month]);
  const txs = useMemo(() => searchTxs(monthTxs, query, catMap), [monthTxs, query, catMap]);
  const sum = useMemo(() => totals(txs), [txs]);
  const groups = useMemo(() => groupByDate(txs), [txs]);

  const budget = db.budgets.find((b) => b.bookId === bookId && !b.categoryId);
  const budgetRatio = budget && budget.amount > 0 ? sum.expense / budget.amount : 0;
  const budgetColor = budgetRatio >= 1 ? t.danger : budgetRatio >= 0.8 ? t.warn : t.primary;

  const searching = query.trim().length > 0;
  const isCurrentMonth = month === currentMonth();

  // 三列用同一个字号（按最长的那列来缩），否则一个字大一个字小，看着像排版坏了
  const overviewColSize = Math.min(
    overviewSize(fmtYuan(sum.expense)),
    overviewSize(fmtYuan(sum.balance, { sign: sum.balance > 0 })),
    overviewSize(fmtYuan(sum.income)),
  );

  /** 换月并把列表拉回顶部 */
  const switchMonth = (m: string) => {
    if (m === month) return;
    if (bottomTimer.current) {
      clearTimeout(bottomTimer.current);
      bottomTimer.current = null;
    }
    setMonth(m);
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: false }), 0);
  };

  /** 顶部下拉 = 更早的月份（跳过没有记录的月份） */
  const onRefresh = () => {
    if (!prevMonth) {
      setRefreshing(false);
      return;
    }
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      switchMonth(prevMonth);
    }, 220);
  };

  /** 滚到底部停留片刻 = 更晚的月份 */
  const onScroll = (e: any) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const scrollable = contentSize.height - layoutMeasurement.height;
    // 内容不足一屏时不做底部切换，否则会一路自动翻月
    if (scrollable < 40) return;
    const atBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 6;
    if (!atBottom) {
      if (bottomTimer.current) {
        clearTimeout(bottomTimer.current);
        bottomTimer.current = null;
      }
      return;
    }
    if (bottomTimer.current) return;
    bottomTimer.current = setTimeout(() => {
      bottomTimer.current = null;
      if (nextMonth) switchMonth(nextMonth);
    }, 620);
  };

  useEffect(
    () => () => {
      if (bottomTimer.current) clearTimeout(bottomTimer.current);
    },
    [],
  );

  const dayTitle = (date: string) => {
    const rel = relativeDayLabel(date);
    const y = date.slice(0, 4);
    const yearPart = y !== String(new Date().getFullYear()) ? `${y}年 ` : '';
    // 去掉星期：日期占位少一点，右边那行「支¥… 收¥…」才放得下
    return `${rel ? `${rel} · ` : ''}${yearPart}${dateLabel(date).replace(/\s*周.$/, '')}`;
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
            {searching ? (
              <Press onPress={() => setQuery('')} hitSlop={10}>
                <Text style={{ color: t.primary, fontSize: 13 }}>清除</Text>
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

        {/* 月份：点开可选月；列表下拉/滑到底自动翻到最近有记录的月份 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Press
            onPress={() => setMonthOpen(true)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingRight: 10 }}
          >
            <Text style={{ color: t.text, fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
              {monthLabel(month)}
            </Text>
            <Text style={{ color: t.textMuted, fontSize: 10 }}>▾</Text>
          </Press>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
            <Press
              onPress={() => prevMonth && switchMonth(prevMonth)}
              disabled={!prevMonth}
              hitSlop={8}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: t.border,
                backgroundColor: t.cardAlt,
                opacity: prevMonth ? 1 : 0.4,
              }}
            >
              <ChevronIcon dir="left" color={t.text} size={17} />
            </Press>
            <Press
              onPress={() => nextMonth && switchMonth(nextMonth)}
              disabled={!nextMonth}
              hitSlop={8}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: t.border,
                backgroundColor: t.cardAlt,
                opacity: nextMonth ? 1 : 0.4,
              }}
            >
              <ChevronIcon dir="right" color={t.text} size={17} />
            </Press>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 150 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={onScroll}
        scrollEventThrottle={64}
        refreshControl={
          prevMonth ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={t.primary}
              colors={[t.primary]}
              title={`${monthLabel(prevMonth)}`}
            />
          ) : undefined
        }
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
                numberOfLines={1}
                style={{
                  color: t.text,
                  fontSize: overviewColSize,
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
                numberOfLines={1}
                style={{
                  color: sum.balance >= 0 ? t.text : t.danger,
                    fontSize: overviewColSize,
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
                numberOfLines={1}
                style={{
                  color: t.text,
                  fontSize: overviewColSize,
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
                  <View style={{ flexShrink: 1, marginRight: 10 }}>
                    <Text style={{ color: t.textMuted, fontSize: 13 }}>净值</Text>
                    <Text
                      numberOfLines={1}
                      style={{ color: t.textMuted, fontSize: 11, marginTop: 2, fontVariant: ['tabular-nums'] }}
                    >
                      资产 {fmtYuan(s.assets)} · 负债 {fmtYuan(s.liabilities)}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: s.net >= 0 ? t.text : t.danger,
                      fontSize: netSize(fmtYuan(s.net, { sign: s.net > 0 })),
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

        {/* 预算：额度和查看的月份无关，进度按当前查看月份的支出算 */}
        {budget && !searching ? (
          <Card style={{ marginTop: 12 }} pad={16}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: t.textSub, fontSize: 13, fontWeight: '500' }}>
                {isCurrentMonth ? '本月预算' : `${Number(month.slice(5))}月预算`}
              </Text>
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
            <EmptyState emoji="🔍" title="没有匹配的记录" hint="换个关键词试试" />
          ) : (
            <EmptyState
              emoji="🪙"
              title={`${monthLabel(month)}还没有记录`}
              hint={isCurrentMonth ? '点下面的 + 记第一笔' : '上下滑动可以换到有记录的月份'}
            />
          )
        ) : (
          <>
            <TxList
              groups={groups}
              catMap={catMap}
              accMap={accMap}
              onPress={onEdit}
              onLongPress={onLongPress}
              dayLabel={dayTitle}
            />
            {!searching ? (
              nextMonth ? (
                <Press
                  onPress={() => switchMonth(nextMonth)}
                  style={{
                    alignSelf: 'center',
                    marginTop: 16,
                    marginBottom: 8,
                    paddingVertical: 7,
                    paddingHorizontal: 14,
                    borderRadius: 999,
                    backgroundColor: t.cardAlt,
                  }}
                >
                  <Text style={{ textAlign: 'center', color: t.textSub, fontSize: 11 }}>
                    滑到底部切换 · 或点这里到 {monthLabel(nextMonth)}
                  </Text>
                </Press>
              ) : (
                <Text
                  style={{
                    textAlign: 'center',
                    color: t.textMuted,
                    fontSize: 11,
                    marginTop: 16,
                    marginBottom: 8,
                  }}
                >
                  已经是最近的一个月
                </Text>
              )
            ) : null}
          </>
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
            bottom: 18,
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
        visible={monthOpen}
        value={month}
        mode="ym"
        title="选择月份"
        onClose={() => setMonthOpen(false)}
        onPick={(d) => {
          setMonthOpen(false);
          switchMonth(d);
        }}
      />
    </View>
  );
}
