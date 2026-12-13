import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/db';
import { TxType } from '../types';
import { currentMonth, monthLabel, monthLabelShort, recentMonths, shiftMonth } from '../lib/date';
import { fmtShort, fmtYuan } from '../lib/format';
import { categoryTotals, monthlySeries, totals, txsOfMonth } from '../lib/stats';
import {
  buildCsv,
  buildReportLayout,
  ReportLayout,
  saveBinaryFile,
  saveTextFile,
  serializeSvg,
  svgToPngBase64Web,
} from '../lib/export';
import { useTheme } from '../theme-context';
import { Card, EmojiCircle, EmptyState, Press, Segmented, Sheet } from '../components/ui';
import { BarChart, RingChart } from '../components/charts';
import { ReportSvg } from '../components/report-svg';
import DateWheelSheet from '../components/DateWheelSheet';
import { radius } from '../theme';

/** 统计小结数字的字号（金额大时自动缩小，避免撑破布局） */
function statSize(text: string): number {
  const n = text.length;
  if (n <= 7) return 15;
  if (n <= 10) return 13;
  if (n <= 13) return 11;
  return 10;
}

export default function StatsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useStore();
  const [month, setMonth] = useState(currentMonth());
  const [mode, setMode] = useState<'month' | 'year'>('month');
  const [year, setYear] = useState(() => currentMonth().slice(0, 4));
  const [monthOpen, setMonthOpen] = useState(false);
  const [type, setType] = useState<TxType>('expense');
  const [exportOpen, setExportOpen] = useState(false);
  const [reportLayout, setReportLayout] = useState<ReportLayout | null>(null);
  const [exporting, setExporting] = useState(false);
  const svgRef = useRef<any>(null);

  const bookId = db.settings.activeBookId;
  const txs = useMemo(
    () =>
      mode === 'month'
        ? txsOfMonth(db, bookId, month)
        : db.txs.filter((x) => x.bookId === bookId && x.date.startsWith(year)),
    [db, bookId, month, year, mode],
  );
  const sum = useMemo(() => totals(txs), [txs]);
  const { items, total } = useMemo(
    () => categoryTotals(txs, db.categories, type),
    [txs, db.categories, type],
  );
  const seriesMonths = useMemo(
    () =>
      mode === 'month'
        ? recentMonths(6, month)
        : Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`),
    [mode, month, year],
  );
  const series = useMemo(
    () => monthlySeries(db, bookId, seriesMonths, type),
    [db, bookId, seriesMonths, type],
  );

  // 环形图：前 6 名 + 其他
  const ring = useMemo(() => {
    const top = items.slice(0, 6).map((i) => ({
      label: i.category.name,
      value: i.value,
      color: i.category.color,
    }));
    const rest = items.slice(6).reduce((s, i) => s + i.value, 0);
    if (rest > 0) top.push({ label: '其他', value: rest, color: t.textMuted });
    return top;
  }, [items, t.textMuted]);

  const accent = type === 'expense' ? t.expense : t.income;
  const avg = items.length ? total / Math.max(1, new Set(txs.filter((x) => x.type === type).map((x) => x.date)).size) : 0;

  const bookName = db.books.find((b) => b.id === bookId)?.name ?? '账本';
  const typeLabel = type === 'expense' ? '支出' : '收入';
  const safeName = (s: string) => s.replace(/[\\/:*?"<>|]/g, '_');
  const rangeKey = mode === 'year' ? year : month;
  const rangeText = mode === 'year' ? `${year} 年` : monthLabel(month);
  const fileName = (ext: string) =>
    `记一笔-${safeName(bookName)}-${rangeKey}-${typeLabel}.${ext}`;

  const catName = useMemo(() => {
    const m = new Map(db.categories.map((c) => [c.id, c.name]));
    return (id: string) => m.get(id) ?? '未分类';
  }, [db.categories]);
  const accName = useMemo(() => {
    const m = new Map(db.accounts.map((a) => [a.id, a.name]));
    return (id: string) => m.get(id) ?? '账户';
  }, [db.accounts]);

  async function exportCsv() {
    setExportOpen(false);
    try {
      setExporting(true);
      const csv = buildCsv(txs, catName, accName);
      const name = fileName('csv');
      await saveTextFile(name, csv, 'text/csv');
      Alert.alert('已导出', `${name}\n\n共 ${txs.length} 笔。Android 里一般存到「下载」目录。`);
    } catch (e: any) {
      Alert.alert('导出失败', e?.message ?? String(e));
    } finally {
      setExporting(false);
    }
  }

  function exportImage() {
    setExportOpen(false);
    setReportLayout(
      buildReportLayout({
        bookName,
        rangeLabel: mode === 'year' ? `${year} 年` : monthLabel(month),
        typeLabel,
        expense: sum.expense,
        income: sum.income,
        balance: sum.income - sum.expense,
        total,
        ring,
        ranks: items.map((i) => ({
          name: i.category.name,
          value: i.value,
          ratio: i.ratio,
          color: i.category.color,
        })),
        series: series.map((s) => ({
          label: monthLabelShort(s.month),
          value: s.value,
          highlight: mode === 'month' ? s.month === month : false,
        })),
      }),
    );
  }

  // 布局就绪 → 渲染成 PNG 并保存
  useEffect(() => {
    if (!reportLayout) return;
    let alive = true;
    (async () => {
      setExporting(true);
      try {
        let b64: string;
        if (Platform.OS === 'web') {
          b64 = await svgToPngBase64Web(
            serializeSvg(reportLayout),
            reportLayout.width,
            reportLayout.height,
          );
        } else {
          b64 = await new Promise<string>((resolve, reject) => {
            requestAnimationFrame(() => {
              const node = svgRef.current;
              if (!node || typeof node.toDataURL !== 'function') {
                reject(new Error('当前设备不支持导出图片'));
                return;
              }
              node.toDataURL((data: string) => resolve(data));
            });
          });
        }
        if (!alive) return;
        const name = fileName('png');
        await saveBinaryFile(name, b64, 'image/png');
        Alert.alert('已导出', `${name}\n\n图片可以直接发微信。Android 里一般存到「下载」目录。`);
      } catch (e: any) {
        if (alive) Alert.alert('导出失败', e?.message ?? String(e));
      } finally {
        if (alive) {
          setExporting(false);
          setReportLayout(null);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [reportLayout]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '700' }}>统计</Text>
          <Press
            onPress={() => setExportOpen(true)}
            disabled={exporting}
            hitSlop={10}
            style={{ padding: 4, opacity: exporting ? 0.5 : 1 }}
          >
            <Text style={{ fontSize: 18, color: t.textSub }}>{exporting ? '…' : '⤴'}</Text>
          </Press>
        </View>

        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 10 }}
        >
          <Segmented
            style={{ width: 92 }}
            value={mode}
            onChange={(v) => setMode(v as 'month' | 'year')}
            options={[
              { value: 'month', label: '月' },
              { value: 'year', label: '年' },
            ]}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Press
              onPress={() => {
                if (mode === 'month') {
                  const [y, m] = month.split('-').map(Number);
                  const d = new Date(y, m - 2, 1);
                  setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
                } else {
                  setYear(String(Number(year) - 1));
                }
              }}
              hitSlop={10}
              style={{ paddingHorizontal: 8, paddingVertical: 6 }}
            >
              <Text style={{ color: t.textSub, fontSize: 18, lineHeight: 20 }}>‹</Text>
            </Press>
            <Press
              onPress={() => setMonthOpen(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: radius.pill,
                backgroundColor: t.cardAlt,
              }}
            >
              <Text style={{ color: t.text, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                {mode === 'month' ? monthLabel(month) : `${year} 年`}
              </Text>
              <Text style={{ color: t.textMuted, fontSize: 9 }}>▾</Text>
            </Press>
            <Press
              onPress={() => {
                if (mode === 'month') {
                  const [y, m] = month.split('-').map(Number);
                  const d = new Date(y, m, 1);
                  setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
                } else {
                  setYear(String(Number(year) + 1));
                }
              }}
              hitSlop={10}
              style={{ paddingHorizontal: 8, paddingVertical: 6 }}
            >
              <Text style={{ color: t.textSub, fontSize: 18, lineHeight: 20 }}>›</Text>
            </Press>
          </View>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        {txs.length === 0 ? (
          <EmptyState emoji="📊" title="还没有数据" hint="记几笔之后这里会出现图表" />
        ) : (
          <>
            <Card pad={20} style={{ alignItems: 'center' }}>
              <View style={{ alignSelf: 'flex-end', marginBottom: 2 }}>
                <Segmented
                  style={{ width: 132 }}
                  value={type}
                  onChange={setType}
                  options={[
                    { value: 'expense', label: '支出', color: t.expense },
                    { value: 'income', label: '收入', color: t.income },
                  ]}
                />
              </View>
              {items.length === 0 ? (
                <View style={{ paddingVertical: 44, alignItems: 'center' }}>
                  <Text style={{ fontSize: 30 }}>🧾</Text>
                  <Text style={{ color: t.textMuted, fontSize: 13, marginTop: 12 }}>
                    {mode === 'year' ? '本年' : '本月'}没有{typeLabel}记录
                  </Text>
                  <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 4 }}>
                    点上面「支出」就能切回去
                  </Text>
                </View>
              ) : (
                <>
                  <RingChart
                    data={ring}
                    size={200}
                    thickness={20}
                    centerLabel={`${mode === 'year' ? '本年' : '本月'}${
                      type === 'expense' ? '支出' : '收入'
                    }`}
                    centerValue={fmtYuan(total)}
                  />
                  <View style={{ flexDirection: 'row', gap: 24, marginTop: 18 }}>
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ color: t.textMuted, fontSize: 11 }}>
                        {type === 'expense' ? '支出笔数' : '收入笔数'}
                      </Text>
                      <Text
                        style={{
                          color: t.text,
                          fontSize: statSize(String(txs.filter((x) => x.type === type).length)),
                          fontWeight: '600',
                          marginTop: 2,
                        }}
                        numberOfLines={1}
                      >
                        {txs.filter((x) => x.type === type).length}
                      </Text>
                    </View>
                    <View style={{ width: 1, backgroundColor: t.border }} />
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ color: t.textMuted, fontSize: 11 }}>日均</Text>
                      <Text
                        style={{
                          color: t.text,
                          fontSize: statSize(fmtYuan(Math.round(avg))),
                          fontWeight: '600',
                          marginTop: 2,
                        }}
                        numberOfLines={1}
                      >
                        {fmtYuan(Math.round(avg))}
                      </Text>
                    </View>
                    <View style={{ width: 1, backgroundColor: t.border }} />
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ color: t.textMuted, fontSize: 11 }}>最大单笔</Text>
                      <Text
                        style={{
                          color: t.text,
                          fontSize: statSize(
                            fmtYuan(Math.max(0, ...txs.filter((x) => x.type === type).map((x) => x.amount))),
                          ),
                          fontWeight: '600',
                          marginTop: 2,
                        }}
                        numberOfLines={1}
                      >
                        {fmtYuan(Math.max(0, ...txs.filter((x) => x.type === type).map((x) => x.amount)))}
                      </Text>
                    </View>
                  </View>
                </>
              )}
            </Card>

            {items.length > 0 ? (
            <Card style={{ marginTop: 12 }} pad={16}>
              <Text style={{ color: t.text, fontSize: 15, fontWeight: '600', marginBottom: 14 }}>
                分类排行
              </Text>
              {items.map((it) => (
                <View key={it.category.id} style={{ marginBottom: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <EmojiCircle emoji={it.category.emoji} size={28} bg={`${it.category.color}22`} />
                    <Text style={{ flex: 1, color: t.text, fontSize: 14, marginLeft: 10 }}>
                      {it.category.name}
                    </Text>
                    <Text style={{ color: t.textMuted, fontSize: 11, marginRight: 8 }}>
                      {Math.round(it.ratio * 100)}%
                    </Text>
                    <Text
                      style={{
                        color: t.text,
                        fontSize: 14,
                        fontWeight: '600',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {fmtYuan(it.value)}
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: t.cardAlt,
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        width: `${Math.max(it.ratio * 100, 2)}%`,
                        height: '100%',
                        borderRadius: 3,
                        backgroundColor: it.category.color,
                      }}
                    />
                  </View>
                </View>
              ))}
            </Card>
            ) : null}

            <Card style={{ marginTop: 12 }} pad={16}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
                <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>
                  {mode === 'year' ? `全年 12 个月` : '近 6 个月'}
                </Text>
                <Text style={{ color: t.textMuted, fontSize: 12 }}>
                  {type === 'expense' ? '支出' : '收入'}
                </Text>
              </View>
              <BarChart
                height={110}
                gap={mode === 'year' ? 4 : 8}
                valueFontSize={mode === 'year' ? 9 : 10}
                formatValue={(v) => fmtShort(v)}
                data={series.map((s) => ({
                  label: monthLabelShort(s.month),
                  value: s.value,
                  highlight: mode === 'month' ? s.month === month : false,
                }))}
              />
            </Card>

            <View style={{ height: 8 }} />
            <Text style={{ color: t.textMuted, fontSize: 11, textAlign: 'center', marginTop: 8 }}>
              {mode === 'year' ? '本年' : '本月'}共 {txs.length} 笔 · 支出 {fmtYuan(sum.expense)} · 收入{' '}
              {fmtYuan(sum.income)}
            </Text>
          </>
        )}
      </ScrollView>

      <Sheet visible={exportOpen} onClose={() => setExportOpen(false)} title="导出报表">
        <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 12 }}>
          {rangeText} · {typeLabel} · 共 {txs.length} 笔
        </Text>
        <Press
          onPress={exportImage}
          style={{
            paddingVertical: 14,
            borderBottomWidth: 1,
            borderBottomColor: t.border,
          }}
        >
          <Text style={{ color: t.text, fontSize: 16 }}>导出图片（PNG）</Text>
          <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 3 }}>
            一张完整报表长图，适合直接发给朋友或存相册
          </Text>
        </Press>
        <Press onPress={exportCsv} style={{ paddingVertical: 14 }}>
          <Text style={{ color: t.text, fontSize: 16 }}>导出 CSV</Text>
          <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 3 }}>
            {mode === 'year' ? '全年' : '当月'}全部 {txs.length} 笔明细，可用 Excel / 表格软件打开
          </Text>
        </Press>
      </Sheet>

      <DateWheelSheet
        visible={monthOpen}
        value={month}
        mode="ym"
        title="选择月份"
        onClose={() => setMonthOpen(false)}
        onPick={(m) => {
          setMonth(m);
          setMode('month');
          setYear(m.slice(0, 4));
        }}
      />

      {Platform.OS !== 'web' && reportLayout ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: -10000, top: 0, width: reportLayout.width, height: reportLayout.height }}
        >
          <ReportSvg ref={svgRef} layout={reportLayout} />
        </View>
      ) : null}
    </View>
  );
}
