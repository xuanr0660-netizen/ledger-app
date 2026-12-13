/**
 * 导入账单（合并，不覆盖）。
 *
 * 支持两条路径：
 *  1. 粘贴文本（从聊天记录、备忘录里复制过来的账单行）
 *  2. 选择文件（CSV / TXT，本应用或其他记账 App 导出的都行）
 *
 * 解析后先给预览，确认无误再落库，避免写错数据。
 */

import React, { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import {
  BackArrow,
  Card,
  GhostButton,
  PageHeader,
  Press,
  PrimaryButton,
  Screen,
} from '../components/ui';
import { useTheme } from '../theme-context';
import { useStore } from '../store/db';
import { fmtYuan } from '../lib/format';
import { parseBillText } from '../lib/tximport';
import type { ImportRow } from '../lib/tximport';

const SAMPLE = `日期,类型,分类,金额(元),账户,备注
2026-12-01,支出,餐饮,35.50,微信,午饭
2026-12-02,支出,交通,6.00,支付宝,地铁
2026-12-03,收入,工资,12000.00,银行卡,12月工资`;

export function ImportScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const { importTxs } = useStore();
  const [text, setText] = useState('');
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [skipDup, setSkipDup] = useState(true);
  const [busy, setBusy] = useState(false);

  const summary = useMemo(() => {
    if (!rows || rows.length === 0) return null;
    const expense = rows.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
    const income = rows.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0);
    const dates = rows.map((r) => r.date).sort();
    return { expense, income, from: dates[0], to: dates[dates.length - 1] };
  }, [rows]);

  const doParse = () => {
    const parsed = parseBillText(text, new Date().getFullYear());
    setRows(parsed.rows);
    setErrors(parsed.errors);
  };

  const pickFile = async () => {
    try {
      setBusy(true);
      const Picker = await import('expo-document-picker');
      const res = await Picker.getDocumentAsync({
        type: Platform.OS === 'web' ? '*/*' : ['text/csv', 'text/plain', 'text/comma-separated-values'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled || !res.assets?.length) return;
      const uri = res.assets[0].uri;
      let content = '';
      if (Platform.OS === 'web') {
        content = await (await fetch(uri)).text();
      } else {
        const FS = await import('expo-file-system/legacy');
        content = await FS.readAsStringAsync(uri, { encoding: 'utf8' });
      }
      setText(content);
      const parsed = parseBillText(content, new Date().getFullYear());
      setRows(parsed.rows);
      setErrors(parsed.errors);
    } catch (e: any) {
      Alert.alert('读取失败', String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const doImport = () => {
    if (!rows || rows.length === 0) return;
    const stats = importTxs(rows, { skipDuplicates: skipDup });
    const lines = [`成功导入 ${stats.added} 笔`];
    if (stats.skipped) lines.push(`跳过重复 ${stats.skipped} 笔`);
    if (stats.newCategories.length) lines.push(`新建分类：${stats.newCategories.slice(0, 5).join('、')}`);
    if (stats.newAccounts.length) lines.push(`新建账户：${stats.newAccounts.join('、')}`);
    Alert.alert('导入完成', lines.join('\n'), [{ text: '好的', onPress: onBack }]);
  };

  return (
    <Screen>
      <PageHeader title="导入账单" left={<BackArrow onPress={onBack} />} />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Card pad={14} style={{ marginBottom: 12 }}>
          <Text style={{ color: t.text, fontSize: 14, fontWeight: '600', marginBottom: 6 }}>
            格式说明
          </Text>
          <Text style={{ color: t.textMuted, fontSize: 12, lineHeight: 18 }}>
            一行一笔，用逗号分隔。带表头时按表头名识别列，没表头就按「日期,类型,分类,金额,账户,账本,备注」的顺序解析。类型写「支出」或「收入」。{'\n'}
            账户和分类不存在时会自动创建。
          </Text>
          <View
            style={{
              backgroundColor: t.cardAlt,
              borderRadius: 10,
              padding: 10,
              marginTop: 10,
            }}
          >
            <Text style={{ color: t.text, fontSize: 11, lineHeight: 18, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) }}>
              {SAMPLE}
            </Text>
          </View>
        </Card>

        <Card pad={14} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: t.text, fontSize: 14, fontWeight: '600' }}>粘贴内容</Text>
            <GhostButton label="选择文件" onPress={pickFile} />
          </View>
          <TextInput
            value={text}
            onChangeText={(v) => {
              setText(v);
              setRows(null);
            }}
            multiline
            placeholder="把账单行粘贴到这里，或点右上角选择 CSV 文件"
            placeholderTextColor={t.textMuted}
            style={{
              marginTop: 8,
              minHeight: 150,
              backgroundColor: t.cardAlt,
              borderRadius: 10,
              padding: 12,
              color: t.text,
              fontSize: 12,
              lineHeight: 18,
              textAlignVertical: 'top',
            }}
          />
        </Card>

        <PrimaryButton label={busy ? '读取中…' : '解析预览'} onPress={doParse} disabled={busy || !text.trim()} />

        {rows !== null && (
          <View style={{ marginTop: 14 }}>
            <Card pad={14} style={{ marginBottom: 10 }}>
              <Text style={{ color: t.text, fontSize: 14, fontWeight: '600', marginBottom: 8 }}>
                {rows.length > 0 ? `识别到 ${rows.length} 笔` : '没有识别到有效记录'}
              </Text>
              {summary && (
                <>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ color: t.textMuted, fontSize: 12 }}>日期范围</Text>
                    <Text style={{ color: t.text, fontSize: 12 }}>
                      {summary.from} → {summary.to}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Text style={{ color: t.textMuted, fontSize: 12 }}>合计支出</Text>
                    <Text style={{ color: t.expense, fontSize: 12, fontWeight: '600' }}>
                      {fmtYuan(summary.expense)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: t.textMuted, fontSize: 12 }}>合计收入</Text>
                    <Text style={{ color: t.income, fontSize: 12, fontWeight: '600' }}>
                      {fmtYuan(summary.income)}
                    </Text>
                  </View>
                </>
              )}

              {rows.length > 0 && (
                <Press
                  onPress={() => setSkipDup((v) => !v)}
                  style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}
                >
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      borderWidth: 1.5,
                      borderColor: skipDup ? t.primary : t.border,
                      backgroundColor: skipDup ? t.primary : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 8,
                    }}
                  >
                    {skipDup && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>✓</Text>}
                  </View>
                  <Text style={{ color: t.textMuted, fontSize: 12 }}>跳过完全相同的已有记录</Text>
                </Press>
              )}
            </Card>

            {rows.length > 0 && (
              <Card pad={0} style={{ marginBottom: 10 }}>
                <View style={{ paddingHorizontal: 14 }}>
                  {rows.slice(0, 8).map((r, i) => (
                    <View
                      key={`${r.line}-${i}`}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 9,
                        borderTopWidth: i === 0 ? 0 : 0.5,
                        borderTopColor: t.border,
                      }}
                    >
                      <Text style={{ color: t.textMuted, fontSize: 11, width: 78 }}>{r.date}</Text>
                      <Text
                        style={{
                          color: r.type === 'expense' ? t.expense : t.income,
                          fontSize: 11,
                          width: 34,
                        }}
                      >
                        {r.type === 'expense' ? '支出' : '收入'}
                      </Text>
                      <Text style={{ color: t.text, fontSize: 12, flex: 1 }} numberOfLines={1}>
                        {r.category || '未分类'}
                        {r.note ? ` · ${r.note}` : ''}
                      </Text>
                      <Text style={{ color: t.text, fontSize: 12, fontWeight: '600' }}>
                        {fmtYuan(r.amount)}
                      </Text>
                    </View>
                  ))}
                </View>
                {rows.length > 8 && (
                  <Text style={{ color: t.textMuted, fontSize: 11, padding: 12 }}>
                    还有 {rows.length - 8} 笔未显示…
                  </Text>
                )}
              </Card>
            )}

            {errors.length > 0 && (
              <Card pad={14} style={{ marginBottom: 10 }}>
                <Text style={{ color: t.expense, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>
                  {errors.length} 行没看懂（不会导入）
                </Text>
                {errors.slice(0, 10).map((e, i) => (
                  <Text key={i} style={{ color: t.textMuted, fontSize: 11, lineHeight: 18 }}>
                    {e}
                  </Text>
                ))}
                {errors.length > 10 && (
                  <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 4 }}>
                    还有 {errors.length - 10} 条…
                  </Text>
                )}
              </Card>
            )}

            {rows.length > 0 && (
              <PrimaryButton label={`确认导入 ${rows.length} 笔`} onPress={doImport} />
            )}
          </View>
        )}

        <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 18, lineHeight: 17 }}>
          导入是合并操作，不会影响已有记录。导错了可以在明细里逐笔删除。
        </Text>
      </ScrollView>
    </Screen>
  );
}