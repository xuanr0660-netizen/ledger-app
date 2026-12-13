import React from 'react';
import { Text, View } from 'react-native';
import { Account, Category, Tx } from '../types';
import { DayGroup } from '../lib/stats';
import { fmtYuan } from '../lib/format';
import { useTheme } from '../theme-context';
import { Card, Divider, Press } from './ui';

/** 某一天的收支合计文案，例如「支¥1,234.00  收¥5,600.00」 */
function daySumText(g: DayGroup): string {
  return `${g.expense > 0 ? `支¥${fmtYuan(g.expense)}` : ''}${
    g.expense > 0 && g.income > 0 ? '  ' : ''
  }${g.income > 0 ? `收¥${fmtYuan(g.income)}` : ''}`;
}

/**
 * 按日期分组的账单列表。
 * 明细页、查账单页、将来的账本预览都共用这一份渲染，避免各写一遍。
 */
export function TxList({
  groups,
  catMap,
  accMap,
  onPress,
  onLongPress,
  dayLabel,
  firstGap = 18,
}: {
  groups: readonly DayGroup[];
  catMap: Map<string, Category>;
  accMap: Map<string, Account>;
  onPress: (tx: Tx) => void;
  onLongPress?: (tx: Tx) => void;
  dayLabel: (date: string) => string;
  /** 第一组与上方内容的间距 */
  firstGap?: number;
}) {
  const t = useTheme();

  return (
    <>
      {groups.map((g, gi) => {
        const sumText = daySumText(g);
        return (
          <View key={g.date} style={{ marginTop: gi === 0 ? firstGap : 18 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
                paddingHorizontal: 4,
              }}
            >
              <Text
                numberOfLines={1}
                style={{ color: t.textSub, fontSize: 12, fontWeight: '500', flex: 1, flexShrink: 1 }}
              >
                {dayLabel(g.date)}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: t.textSub,
                  fontSize: 11,
                  fontVariant: ['tabular-nums'],
                  marginLeft: 8,
                  flexShrink: 1,
                  textAlign: 'right',
                }}
              >
                {sumText}
              </Text>
            </View>

            <Card pad={0} style={{ overflow: 'hidden' }}>
              {g.txs.map((tx, i) => {
                const cat = catMap.get(tx.categoryId);
                const acc = accMap.get(tx.accountId);
                return (
                  <View key={tx.id}>
                    {i > 0 ? <Divider style={{ marginLeft: 64 }} /> : null}
                    <Press
                      onPress={() => onPress(tx)}
                      onLongPress={onLongPress ? () => onLongPress(tx) : undefined}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 14,
                        paddingRight: 16,
                      }}
                    >
                      <View style={{ width: 28, alignItems: 'center' }}>
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: cat?.color ?? '#98A2B3',
                          }}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: t.text, fontSize: 15, fontWeight: '500' }} numberOfLines={1}>
                          {cat?.name ?? '未分类'}
                          {tx.note ? <Text style={{ color: t.textMuted, fontSize: 13 }}>  {tx.note}</Text> : null}
                        </Text>
                        <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 2 }}>
                          {acc?.emoji} {acc?.name ?? '账户'}
                          {tx.recurringId ? ' · 自动' : ''}
                        </Text>
                      </View>
                      <Text
                        numberOfLines={1}
                        style={{
                          color: tx.type === 'expense' ? t.text : t.income,
                          fontSize: 15,
                          fontWeight: '500',
                          fontVariant: ['tabular-nums'],
                          marginLeft: 8,
                          maxWidth: '45%',
                        }}
                      >
                        {tx.type === 'expense' ? '-' : '+'}
                        {fmtYuan(tx.amount)}
                      </Text>
                    </Press>
                  </View>
                );
              })}
            </Card>
          </View>
        );
      })}
    </>
  );
}
