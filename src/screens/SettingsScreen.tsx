import React, { useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/db';
import { Route } from '../nav';
import { useTheme, useThemeMode } from '../theme-context';
import { Card, Divider, EmojiCircle, GhostButton, ListRow, Press, Segmented, Sheet } from '../components/ui';
import { fmtYuan } from '../lib/format';
import { accountBalances, summaryOf } from '../lib/accounts';
import appJson from '../../app.json';

const APP_VERSION = (appJson as any)?.expo?.version ?? '1.2.0';

export default function SettingsScreen({ onNavigate }: { onNavigate: (r: Route) => void }) {
  const t = useTheme();
  const { mode: themeMode, setMode: setThemeMode } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { db, updateSettings } = useStore();
  const [lockSheet, setLockSheet] = useState(false);
  const [pinA, setPinA] = useState('');
  const [pinB, setPinB] = useState('');

  const sum = summaryOf(db);
  const rows = accountBalances(db).filter((r) => !r.account.archived);
  const lockOn = Boolean(db.settings.lockEnabled && db.settings.lockPin);

  const saveLock = () => {
    if (!/^\d{4}$/.test(pinA)) {
      Alert.alert('密码不对', '请输入 4 位数字');
      return;
    }
    if (pinA !== pinB) {
      Alert.alert('两次输入不一致', '重新输一遍');
      return;
    }
    updateSettings({ lockPin: pinA, lockEnabled: true });
    setPinA('');
    setPinB('');
    setLockSheet(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 }}>
        <Text style={{ color: t.text, fontSize: 22, fontWeight: '700' }}>设置</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 资产概览 */}
        <Card style={{ marginTop: 12 }} pad={18}>
          <Text style={{ color: t.textSub, fontSize: 13, textAlign: 'center' }}>净资产（资产 − 负债）</Text>
          <Text
            style={{
              color: sum.net >= 0 ? t.text : t.danger,
              fontSize: 34,
              fontWeight: '600',
              marginTop: 10,
              textAlign: 'center',
              fontVariant: ['tabular-nums'],
              letterSpacing: -0.5,
            }}
          >
            {fmtYuan(sum.net, { sign: sum.net > 0 })}
          </Text>

          <View style={{ flexDirection: 'row', marginTop: 18 }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.textMuted, fontSize: 11 }}>总资产</Text>
              <Text
                style={{
                  color: t.text,
                  fontSize: 16,
                  fontWeight: '600',
                  marginTop: 4,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {fmtYuan(sum.assets)}
              </Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.textMuted, fontSize: 11 }}>总负债</Text>
              <Text
                style={{
                  color: t.text,
                  fontSize: 16,
                  fontWeight: '600',
                  marginTop: 4,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {fmtYuan(sum.liabilities)}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, gap: 10 }}>
            {rows.map(({ account: a, balance }) => (
                <View
                  key={a.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: t.cardAlt,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                  }}
                >
                  <Text style={{ fontSize: 12 }}>{a.emoji}</Text>
                  <Text style={{ color: t.textSub, fontSize: 12 }}>{a.name}</Text>
                  <Text style={{ color: t.textMuted, fontSize: 11, fontVariant: ['tabular-nums'] }}>
                    {fmtYuan(balance, { decimals: 0 })}
                  </Text>
                </View>
              ))}
          </View>
        </Card>

        {/* 记账 */}
        <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 22, marginBottom: 8, marginLeft: 4 }}>
          记账
        </Text>
        <Card pad={0}>
          <View style={{ paddingHorizontal: 16 }}>
            <ListRow
              icon={<EmojiCircle emoji="📒" size={34} />}
              title="账本管理"
              subtitle={`${db.books.length} 个账本 · 当前 ${db.books.find((b) => b.id === db.settings.activeBookId)?.name ?? '-'}`}
              onPress={() => onNavigate('books')}
              showChevron
            />
            <Divider style={{ marginLeft: 46 }} />
            <ListRow
              icon={<EmojiCircle emoji="🏷️" size={34} />}
              title="分类管理"
              subtitle={`${db.categories.filter((c) => !c.archived).length} 个启用分类`}
              onPress={() => onNavigate('categories')}
              showChevron
            />
            <Divider style={{ marginLeft: 46 }} />
            <ListRow
              icon={<EmojiCircle emoji="💳" size={34} />}
              title="账户管理"
              subtitle={`${db.accounts.filter((a) => !a.archived).length} 个账户`}
              onPress={() => onNavigate('accounts')}
              showChevron
            />
            <Divider style={{ marginLeft: 46 }} />
            <ListRow
              icon={<EmojiCircle emoji="🔁" size={34} />}
              title="账户转账"
              subtitle="账户之间转钱，不算收支"
              onPress={() => onNavigate('transfer')}
              showChevron
            />
            <Divider style={{ marginLeft: 46 }} />
            <ListRow
              icon={<EmojiCircle emoji="🤝" size={34} />}
              title="债务借还"
              subtitle={
                db.debts.filter((d) => !d.settled).length
                  ? `${db.debts.filter((d) => !d.settled).length} 笔未结清 · 别人欠我 ${fmtYuan(sum.receivable)}`
                  : '借出 / 借入单独记，不混进收支'
              }
              onPress={() => onNavigate('debts')}
              showChevron
            />
            <Divider style={{ marginLeft: 46 }} />
            <ListRow
              icon={<EmojiCircle emoji="➕" size={34} />}
              title="连续记账"
              subtitle={
                (db.settings.continuous ?? true)
                  ? '已开启：保存后留在页面，接着记下一笔'
                  : '已关闭：保存后关闭记账页'
              }
              onPress={() => updateSettings({ continuous: !(db.settings.continuous ?? true) })}
            />
            <Divider style={{ marginLeft: 46 }} />
            <ListRow
              icon={<EmojiCircle emoji="🔒" size={34} />}
              title="应用锁"
              subtitle={lockOn ? '已开启 · 下次打开 App 需要密码' : '设置 4 位密码，防止别人翻账单'}
              onPress={() => setLockSheet(true)}
              showChevron
            />
            <Divider style={{ marginLeft: 46 }} />
            <ListRow
              icon={<EmojiCircle emoji="📅" size={34} />}
              title="记账日历"
              subtitle="按月看每天花了多少，点日期看明细"
              onPress={() => onNavigate('calendar')}
              showChevron
            />
          </View>
        </Card>

        {/* 自动化 */}
        <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 22, marginBottom: 8, marginLeft: 4 }}>
          自动化
        </Text>
        <Card pad={0}>
          <View style={{ paddingHorizontal: 16 }}>
            <ListRow
              icon={<EmojiCircle emoji="🔁" size={34} />}
              title="周期账单"
              subtitle={
                db.recurrings.length
                  ? `${db.recurrings.filter((r) => r.enabled).length} 个启用 · 每月自动记账`
                  : '房租、订阅等每月自动记一笔'
              }
              onPress={() => onNavigate('recurring')}
              showChevron
            />
            <Divider style={{ marginLeft: 46 }} />
            <ListRow
              icon={<EmojiCircle emoji="🎯" size={34} />}
              title="月度预算"
              subtitle={
                db.budgets.length ? `${db.budgets.length} 项预算` : '设置预算，首页显示超支提醒'
              }
              onPress={() => onNavigate('budget')}
              showChevron
            />
          </View>
        </Card>

        {/* 数据 */}
        <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 22, marginBottom: 8, marginLeft: 4 }}>
          数据
        </Text>
        <Card pad={0}>
          <View style={{ paddingHorizontal: 16 }}>
            <ListRow
              icon={<EmojiCircle emoji="💾" size={34} />}
              title="数据与备份"
              subtitle={`共 ${db.txs.length} 笔记录 · 导出 / 导入 / 清空`}
              onPress={() => onNavigate('data')}
              showChevron
            />
          </View>
        </Card>

        {/* 外观 */}
        <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 22, marginBottom: 8, marginLeft: 4 }}>
          外观
        </Text>
        <Card pad={12}>
          <Segmented
            value={themeMode}
            onChange={setThemeMode}
            options={[
              { value: 'system', label: '跟随系统' },
              { value: 'light', label: '浅色' },
              { value: 'dark', label: '深色' },
            ]}
          />
        </Card>

        <Text style={{ color: t.textMuted, fontSize: 11, textAlign: 'center', marginTop: 26, lineHeight: 18 }}>
          记一笔 · 本地优先{'\n'}数据只保存在本机，不会上传到任何服务器
        </Text>
        <Text style={{ color: t.textMuted, fontSize: 11, textAlign: 'center', marginTop: 4 }}>
          v{APP_VERSION}
        </Text>
      </ScrollView>

      <Sheet visible={lockSheet} onClose={() => setLockSheet(false)} title="应用锁">
        <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 12 }}>
          {lockOn ? '输入新密码可修改；关闭后下次直接进入' : '设置后，冷启动打开 App 需要输入这个密码'}
        </Text>
        <TextInput
          value={pinA}
          onChangeText={(v) => setPinA(v.replace(/\D/g, '').slice(0, 4))}
          placeholder="4 位数字"
          placeholderTextColor={t.textMuted}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
          style={{
            backgroundColor: t.card,
            borderRadius: 12,
            padding: 14,
            color: t.text,
            fontSize: 18,
            letterSpacing: 8,
            textAlign: 'center',
          }}
        />
        <TextInput
          value={pinB}
          onChangeText={(v) => setPinB(v.replace(/\D/g, '').slice(0, 4))}
          placeholder="再输一次"
          placeholderTextColor={t.textMuted}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
          style={{
            marginTop: 10,
            backgroundColor: t.card,
            borderRadius: 12,
            padding: 14,
            color: t.text,
            fontSize: 18,
            letterSpacing: 8,
            textAlign: 'center',
          }}
        />
        <Press
          onPress={saveLock}
          style={{
            marginTop: 14,
            backgroundColor: t.primary,
            borderRadius: 12,
            paddingVertical: 14,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: t.onPrimary, fontSize: 16, fontWeight: '600' }}>
            {lockOn ? '修改密码' : '开启应用锁'}
          </Text>
        </Press>
        {lockOn ? (
          <View style={{ marginTop: 12, alignItems: 'center' }}>
            <GhostButton
              label="关闭应用锁"
              color={t.danger}
              onPress={() => {
                updateSettings({ lockEnabled: false });
                setLockSheet(false);
              }}
            />
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}
