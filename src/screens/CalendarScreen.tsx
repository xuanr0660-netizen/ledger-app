import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useStore } from '../store/db';
import { Tx } from '../types';
import { useTheme } from '../theme-context';
import DateWheelSheet from '../components/DateWheelSheet';
import { TxList } from '../components/TxList';
import { BackArrow, PageHeader, Press } from '../components/ui';
import { currentMonth, monthGrid, monthLabel, shiftMonth, toDateStr } from '../lib/date';
import { groupByDate, txsOfMonth } from '../lib/stats';
import { fmtShort, fmtYuan } from '../lib/format';

const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

function rgba(hex: string, a: number) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/** 记账日历：按月看每天花了多少，点开看当天明细 */
export default function CalendarScreen({
  onBack,
  onPressTx,
}: {
  onBack: () => void;
  onPressTx: (tx: Tx) => void;
}) {
  const t = useTheme();
  const { db } = useStore();
  const today = toDateStr();
  const [month, setMonth] = useState(currentMonth());
  const [monthOpen, setMonthOpen] = useState(false);
  const [selected, setSelected] = useState(today);

  const catMap = useMemo(() => new Map(db.categories.map((c) => [c.id, c])), [db.categories]);
  const accMap = useMemo(() => new Map(db.accounts.map((a) => [a.id, a])), [db.accounts]);

  const txs = useMemo(() => txsOfMonth(db, db.settings.activeBookId, month), [db, month]);

  const daily = useMemo(() => {
    const m = new Map<string, { expense: number; income: number }>();
    txs.forEach((x) => {
      const cur = m.get(x.date) ?? { expense: 0, income: 0 };
      if (x.type === 'expense') cur.expense += x.amount;
      else cur.income += x.amount;
      m.set(x.date, cur);
    });
    return m;
  }, [txs]);

  const maxDay = useMemo(
    () => Math.max(1, ...Array.from(daily.values()).map((v) => v.expense)),
    [daily],
  );

  const selectedTxs = useMemo(() => txs.filter((x) => x.date === selected), [txs, selected]);
  const groups = useMemo(() => groupByDate(selectedTxs), [selectedTxs]);
  const cells = useMemo(() => monthGrid(month), [month]);
  const weeks = useMemo(() => {
    const out: typeof cells[] = [];
    for (let i = 0; i < cells.length; i += 7) out.push(cells.slice(i, i + 7));
    return out;
  }, [cells]);

  const monthTotal = useMemo(
    () =>
      txs.reduce(
        (s, x) => (x.type === 'expense' ? s + x.amount : s),
        0,
      ),
    [txs],
  );

  const pickMonth = (k: string) => {
    setMonth(k);
    setSelected(k === currentMonth() ? today : `${k}-01`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <PageHeader
        title="记账日历"
        left={<BackArrow onPress={onBack} />}
        right={
          <Text style={{ color: t.textMuted, fontSize: 11, fontVariant: ['tabular-nums'] }}>
            支出 {fmtYuan(monthTotal, { decimals: 0 })}
          </Text>
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            paddingTop: 6,
          }}
        >
          <Press onPress={() => pickMonth(shiftMonth(month, -1))} hitSlop={12} style={{ padding: 4 }}>
            <Text style={{ color: t.textSub, fontSize: 20, fontWeight: '300' }}>‹</Text>
          </Press>
          <Press
            onPress={() => setMonthOpen(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: t.cardAlt,
            }}
          >
            <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>{monthLabel(month)}</Text>
            <Text style={{ color: t.textMuted, fontSize: 11 }}>▾</Text>
          </Press>
          <Press onPress={() => pickMonth(shiftMonth(month, 1))} hitSlop={12} style={{ padding: 4 }}>
            <Text style={{ color: t.textSub, fontSize: 20, fontWeight: '300' }}>›</Text>
          </Press>
        </View>

        <View style={{ flexDirection: 'row', paddingHorizontal: 10, marginTop: 12 }}>
          {WEEK.map((w) => (
            <View key={w} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.textMuted, fontSize: 11 }}>{w}</Text>
            </View>
          ))}
        </View>

        <View style={{ paddingHorizontal: 10, marginTop: 4 }}>
          {weeks.map((week, wi) => (
            <View key={wi} style={{ flexDirection: 'row' }}>
              {week.map((c) => {
                const d = daily.get(c.date);
                const isSel = c.date === selected;
                const isToday = c.date === today;
                const heat = d?.expense ? 0.1 + 0.35 * (d.expense / maxDay) : 0;
                return (
                  <Press key={c.date} onPress={() => setSelected(c.date)} style={{ flex: 1, padding: 2 }}>
                    <View
                      style={{
                        height: 52,
                        borderRadius: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isSel
                          ? rgba(t.primary, 0.14)
                          : heat
                            ? rgba(t.expense, heat)
                            : 'transparent',
                        borderWidth: isSel ? 1.5 : 0,
                        borderColor: t.primary,
                        overflow: 'hidden',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: isToday ? '700' : '400',
                          color: !c.inMonth ? t.textMuted : t.text,
                        }}
                      >
                        {Number(c.date.slice(8))}
                      </Text>
                      {d?.expense ? (
                        <Text
                          numberOfLines={1}
                          allowFontScaling={false}
                          style={{
                            fontSize: fmtShort(d.expense).length > 5 ? 7.5 : 9,
                            color: t.expense,
                            marginTop: 1,
                          }}
                        >
                          {fmtShort(d.expense)}
                        </Text>
                      ) : d?.income ? (
                        <Text
                          numberOfLines={1}
                          allowFontScaling={false}
                          style={{
                            fontSize: `+${fmtShort(d.income)}`.length > 5 ? 7.5 : 9,
                            color: t.income,
                            marginTop: 1,
                          }}
                        >
                          +{fmtShort(d.income)}
                        </Text>
                      ) : null}
                    </View>
                  </Press>
                );
              })}
              {week.length < 7
                ? Array.from({ length: 7 - week.length }).map((_, i) => (
                    <View key={`pad${i}`} style={{ flex: 1, padding: 2 }} />
                  ))
                : null}
            </View>
          ))}
        </View>

        <View
          style={{
            marginTop: 16,
            borderTopWidth: 1,
            borderTopColor: t.border,
            paddingTop: 12,
            paddingHorizontal: 16,
          }}
        >
          {groups.length === 0 ? (
            <Text style={{ color: t.textMuted, fontSize: 13, textAlign: 'center', paddingVertical: 24 }}>
              这天没有记录
            </Text>
          ) : (
            <TxList
              groups={groups}
              catMap={catMap}
              accMap={accMap}
              onPress={onPressTx}
              dayLabel={() => monthLabel(month)}
              firstGap={0}
            />
          )}
        </View>
      </ScrollView>

      <DateWheelSheet
        visible={monthOpen}
        value={month}
        mode="ym"
        title="选择月份"
        onClose={() => setMonthOpen(false)}
        onPick={pickMonth}
      />
    </View>
  );
}
