import React, { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useStore } from '../store/db';
import { Account, Book, Category, Recurring, TxType } from '../types';
import { useTheme } from '../theme-context';
import { catPalette } from '../theme';
import {
  BackArrow,
  Card,
  Divider,
  EmojiCircle,
  EmptyState,
  GhostButton,
  ListRow,
  Press,
  PrimaryButton,
  Screen,
  Segmented,
  Sheet,
  PageHeader,
} from '../components/ui';
import { fmtYuan, parseAmountToCents, centsToInput } from '../lib/format';
import { currentMonth } from '../lib/date';
import { accountBalance } from '../lib/stats';
import { CATEGORY_ICON_GROUPS, IconGroup } from '../lib/icons';
import { exportJSON, parseImport } from '../store/backup';
import type { Route } from '../nav';

const BOOK_EMOJIS = ['📒', '📕', '📗', '📘', '📙', '📓', '🧾', '💰'];
const ACCOUNT_EMOJIS = ['💵', '💬', '🔷', '💳', '🏦', '📱', '🪙', '💎', '🛍️', '🎫', '🏧', '📈'];
const BOOK_EMOJI_GROUPS: IconGroup[] = [{ key: 'book', label: '账本', icons: BOOK_EMOJIS }];

// ─────────────────────────── 通用外壳 ───────────────────────────
function Page({
  title,
  onBack,
  children,
  right,
}: {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <Screen
      scroll
      header={
        <PageHeader
          title={title}
          left={<BackArrow onPress={onBack} />}
          right={right}
        />
      }
    >
      {children}
    </Screen>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoFocus,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad';
  autoFocus?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 6 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.textMuted}
        keyboardType={keyboardType}
        autoFocus={autoFocus}
        style={{
          backgroundColor: t.cardAlt,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 12,
          color: t.text,
          fontSize: 15,
        }}
      />
    </View>
  );
}

function EmojiPicker({
  value,
  onChange,
  options,
  groups,
}: {
  value: string;
  onChange: (e: string) => void;
  options?: string[];
  groups?: IconGroup[];
}) {
  const t = useTheme();
  const [group, setGroup] = useState(groups?.[0]?.key ?? '');
  const list = groups
    ? groups.find((g) => g.key === group)?.icons ?? groups[0]?.icons ?? []
    : options ?? [];

  const grid = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {list.map((e) => (
        <Press
          key={e}
          onPress={() => onChange(e)}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: value === e ? t.primarySoft : t.cardAlt,
            borderWidth: value === e ? 1.5 : 0,
            borderColor: t.primary,
          }}
        >
          <Text style={{ fontSize: 19 }}>{e}</Text>
        </Press>
      ))}
    </View>
  );

  if (!groups) {
    return <View style={{ marginBottom: 14 }}>{grid}</View>;
  }

  return (
    <View style={{ marginBottom: 14 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 10 }}
      >
        {groups.map((g) => {
          const active = g.key === group;
          return (
            <Press
              key={g.key}
              onPress={() => setGroup(g.key)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: active ? t.primarySoft : t.cardAlt,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: active ? t.primary : t.textSub,
                  fontWeight: active ? '600' : '400',
                }}
              >
                {g.label}
              </Text>
            </Press>
          );
        })}
      </ScrollView>
      {grid}
    </View>
  );
}

function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
      {catPalette.map((c) => (
        <Press
          key={c}
          onPress={() => onChange(c)}
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: c,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: value === c ? 2.5 : 0,
            borderColor: t.text,
          }}
        >
          {value === c && <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>✓</Text>}
        </Press>
      ))}
    </View>
  );
}

// ─────────────────────────── 账本管理 ───────────────────────────
export function BooksScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const { db, addBook, updateBook, deleteBook, setActiveBook } = useStore();
  const [editing, setEditing] = useState<Book | 'new' | null>(null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('📒');

  const open = (b: Book | 'new') => {
    setEditing(b);
    setName(b === 'new' ? '' : b.name);
    setEmoji(b === 'new' ? '📒' : b.emoji);
  };

  const save = () => {
    const n = name.trim();
    if (!n) return;
    if (editing === 'new') addBook(n, emoji);
    else if (editing) updateBook(editing.id, { name: n, emoji });
    setEditing(null);
  };

  const remove = () => {
    if (!editing || editing === 'new') return;
    Alert.alert('删除账本', `"${editing.name}" 下的所有记录都会被删除，确定？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          const r = deleteBook(editing.id);
          setEditing(null);
          if (!r.ok) Alert.alert('无法删除', r.reason ?? '');
        },
      },
    ]);
  };

  return (
    <Page title="账本管理" onBack={onBack}>
      <Card pad={0}>
        <View style={{ paddingHorizontal: 16 }}>
          {db.books.map((b, i) => (
            <View key={b.id}>
              {i > 0 && <Divider style={{ marginLeft: 50 }} />}
              <ListRow
                icon={<EmojiCircle emoji={b.emoji} size={38} />}
                title={b.name}
                subtitle={`${db.txs.filter((x) => x.bookId === b.id).length} 笔记录`}
                right={
                  b.id === db.settings.activeBookId ? (
                    <Text style={{ color: t.primary, fontSize: 13, fontWeight: '600' }}>当前</Text>
                  ) : (
                    <Text style={{ color: t.textMuted, fontSize: 12 }}>切换</Text>
                  )
                }
                onPress={() => {
                  if (b.id !== db.settings.activeBookId) setActiveBook(b.id);
                }}
                onLongPress={() => open(b)}
              />
            </View>
          ))}
        </View>
      </Card>
      <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 10, marginLeft: 6 }}>
        点按切换当前账本，长按编辑
      </Text>
      <View style={{ marginTop: 18 }}>
        <PrimaryButton label="＋ 新建账本" onPress={() => open('new')} />
      </View>

      <Sheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? '新建账本' : '编辑账本'}
      >
        <Field label="名称" value={name} onChangeText={setName} placeholder="例如：旅行账本" autoFocus />
        <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 6 }}>图标</Text>
        <EmojiPicker value={emoji} onChange={setEmoji} groups={BOOK_EMOJI_GROUPS} />
        <PrimaryButton label="保存" onPress={save} disabled={!name.trim()} />
        {editing && editing !== 'new' && (
          <View style={{ marginTop: 10 }}>
            <GhostButton label="删除账本" color={t.danger} onPress={remove} />
          </View>
        )}
      </Sheet>
    </Page>
  );
}

// ─────────────────────────── 分类管理 ───────────────────────────
export function CategoriesScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const { db, addCategory, updateCategory, toggleCategoryArchived } = useStore();
  const [type, setType] = useState<TxType>('expense');
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('📦');
  const [color, setColor] = useState(catPalette[0]);

  const list = db.categories
    .filter((c) => c.type === type)
    .sort((a, b) => Number(a.archived ?? false) - Number(b.archived ?? false) || a.sort - b.sort);

  const open = (c: Category | 'new') => {
    setEditing(c);
    setName(c === 'new' ? '' : c.name);
    setEmoji(c === 'new' ? type === 'expense' ? '📦' : '💵' : c.emoji);
    setColor(c === 'new' ? catPalette[db.categories.length % catPalette.length] : c.color);
  };

  const save = () => {
    const n = name.trim();
    if (!n) return;
    if (editing === 'new') {
      addCategory({ name: n, emoji, color, type });
    } else if (editing) {
      updateCategory(editing.id, { name: n, emoji, color });
    }
    setEditing(null);
  };

  return (
    <Page title="分类管理" onBack={onBack}>
      <View style={{ marginBottom: 14 }}>
        <Segmented
          value={type}
          onChange={setType}
          options={[
            { value: 'expense', label: '支出分类', color: t.expense },
            { value: 'income', label: '收入分类', color: t.income },
          ]}
        />
      </View>

      <Card pad={0}>
        <View style={{ paddingHorizontal: 16 }}>
          {list.map((c, i) => {
            const used = db.txs.filter((x) => x.categoryId === c.id).length;
            return (
              <View key={c.id}>
                {i > 0 && <Divider style={{ marginLeft: 50 }} />}
                <ListRow
                  icon={<EmojiCircle emoji={c.emoji} size={38} bg={`${c.color}22`} />}
                  title={c.name}
                  subtitle={`${used} 笔记录`}
                  right={
                    <Switch
                      value={!c.archived}
                      onValueChange={() => toggleCategoryArchived(c.id)}
                      trackColor={{ true: t.primary, false: t.border }}
                      thumbColor="#FFF"
                      style={{ transform: [{ scale: 0.85 }], marginLeft: 10 }}
                    />
                  }
                  onPress={() => open(c)}
                />
              </View>
            );
          })}
        </View>
      </Card>
      <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 10, marginLeft: 6 }}>
        点按编辑，关闭开关可隐藏分类（历史记录仍保留）
      </Text>
      <View style={{ marginTop: 18 }}>
        <PrimaryButton label="＋ 新建分类" onPress={() => open('new')} />
      </View>

      <Sheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? '新建分类' : '编辑分类'}
      >
        <Field label="名称" value={name} onChangeText={setName} placeholder="例如：咖啡" autoFocus />
        <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 6 }}>图标</Text>
        <EmojiPicker value={emoji} onChange={setEmoji} groups={CATEGORY_ICON_GROUPS} />
        <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 6 }}>颜色</Text>
        <ColorPicker value={color} onChange={setColor} />
        <PrimaryButton label="保存" onPress={save} disabled={!name.trim()} />
      </Sheet>
    </Page>
  );
}

// ─────────────────────────── 账户管理 ───────────────────────────
export function AccountsScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const { db, addAccount, updateAccount, toggleAccountArchived } = useStore();
  const [editing, setEditing] = useState<Account | 'new' | null>(null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('💵');
  const [balance, setBalance] = useState('');

  const open = (a: Account | 'new') => {
    setEditing(a);
    setName(a === 'new' ? '' : a.name);
    setEmoji(a === 'new' ? '💵' : a.emoji);
    setBalance(a === 'new' ? '' : centsToInput(a.initialBalance));
  };

  const save = () => {
    const n = name.trim();
    if (!n) return;
    const cents = parseAmountToCents(balance) * (balance.trim().startsWith('-') ? -1 : 1);
    const initial = Number.isFinite(cents) ? cents : 0;
    if (editing === 'new') {
      addAccount({ name: n, emoji, initialBalance: initial });
    } else if (editing) {
      updateAccount(editing.id, { name: n, emoji, initialBalance: initial });
    }
    setEditing(null);
  };

  const total = db.accounts.filter((a) => !a.archived).reduce((s, a) => s + accountBalance(db, a.id), 0);

  return (
    <Page title="账户管理" onBack={onBack}>
      <Card style={{ marginBottom: 14 }} pad={18}>
        <Text style={{ color: t.textMuted, fontSize: 12 }}>净资产</Text>
        <Text
          style={{
            color: total >= 0 ? t.text : t.danger,
            fontSize: 26,
            fontWeight: '700',
            marginTop: 2,
            fontVariant: ['tabular-nums'],
          }}
        >
          {fmtYuan(total, { sign: total > 0 })}
        </Text>
      </Card>

      <Card pad={0}>
        <View style={{ paddingHorizontal: 16 }}>
          {db.accounts.map((a, i) => {
            const bal = accountBalance(db, a.id);
            return (
              <View key={a.id}>
                {i > 0 && <Divider style={{ marginLeft: 50 }} />}
                <ListRow
                  icon={<EmojiCircle emoji={a.emoji} size={38} />}
                  title={a.name}
                  subtitle={`期初 ${fmtYuan(a.initialBalance)}`}
                  value={fmtYuan(bal, { sign: bal > 0 })}
                  valueColor={bal < 0 ? t.danger : t.text}
                  right={
                    <Switch
                      value={!a.archived}
                      onValueChange={() => toggleAccountArchived(a.id)}
                      trackColor={{ true: t.primary, false: t.border }}
                      thumbColor="#FFF"
                      style={{ transform: [{ scale: 0.85 }], marginLeft: 10 }}
                    />
                  }
                  onPress={() => open(a)}
                />
              </View>
            );
          })}
        </View>
      </Card>
      <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 10, marginLeft: 6 }}>
        点按编辑期初余额，关闭开关可隐藏账户
      </Text>
      <View style={{ marginTop: 18 }}>
        <PrimaryButton label="＋ 新建账户" onPress={() => open('new')} />
      </View>

      <Sheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? '新建账户' : '编辑账户'}
      >
        <Field label="名称" value={name} onChangeText={setName} placeholder="例如：招商银行" autoFocus />
        <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 6 }}>图标</Text>
        <EmojiPicker value={emoji} onChange={setEmoji} options={ACCOUNT_EMOJIS} />
        <Field
          label="期初余额（元）"
          value={balance}
          onChangeText={setBalance}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />
        <PrimaryButton label="保存" onPress={save} disabled={!name.trim()} />
      </Sheet>
    </Page>
  );
}

// ─────────────────────────── 周期账单 ───────────────────────────
export function RecurringScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const { db, addRecurring, updateRecurring, deleteRecurring } = useStore();
  const [editing, setEditing] = useState<Recurring | 'new' | null>(null);
  const [type, setType] = useState<TxType>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [note, setNote] = useState('');
  const [day, setDay] = useState('1');
  const [enabled, setEnabled] = useState(true);

  const activeCats = db.categories.filter((c) => c.type === type && !c.archived);
  const activeAccounts = db.accounts.filter((a) => !a.archived);

  const open = (r: Recurring | 'new') => {
    setEditing(r);
    if (r === 'new') {
      setType('expense');
      setAmount('');
      setCategoryId('');
      setAccountId(activeAccounts[0]?.id ?? '');
      setNote('');
      setDay('1');
      setEnabled(true);
    } else {
      setType(r.type);
      setAmount(centsToInput(r.amount));
      setCategoryId(r.categoryId);
      setAccountId(r.accountId);
      setNote(r.note);
      setDay(String(r.day));
      setEnabled(r.enabled);
    }
  };

  const save = () => {
    const cents = parseAmountToCents(amount);
    if (!cents || !categoryId || !accountId) return;
    const d = Math.min(31, Math.max(1, parseInt(day, 10) || 1));
    if (editing === 'new') {
      addRecurring({
        type,
        amount: cents,
        categoryId,
        accountId,
        bookId: db.settings.activeBookId,
        note: note.trim(),
        day: d,
        startMonth: currentMonth(),
        enabled,
      });
    } else if (editing) {
      updateRecurring(editing.id, {
        type,
        amount: cents,
        categoryId,
        accountId,
        note: note.trim(),
        day: d,
        enabled,
      });
    }
    setEditing(null);
  };

  const remove = () => {
    if (!editing || editing === 'new') return;
    Alert.alert('删除周期账单', '已自动生成的记录不会被删除。', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => { deleteRecurring(editing.id); setEditing(null); } },
    ]);
  };

  return (
    <Page
      title="周期账单"
      onBack={onBack}
      right={
        <Press onPress={() => open('new')} hitSlop={12}>
          <Text style={{ color: t.primary, fontSize: 15, fontWeight: '600' }}>＋ 新建</Text>
        </Press>
      }
    >
      {db.recurrings.length === 0 ? (
        <>
          <EmptyState
            emoji="🔁"
            title="还没有周期账单"
            hint={'房租、会员订阅等每月固定支出，\n设好后到日子自动记一笔'}
          />
          <View style={{ paddingHorizontal: 24, marginTop: 4 }}>
            <PrimaryButton label="＋ 新建周期账单" onPress={() => open('new')} />
          </View>
        </>
      ) : (
        <Card pad={0}>
          <View style={{ paddingHorizontal: 16 }}>
            {db.recurrings.map((r, i) => {
              const c = db.categories.find((x) => x.id === r.categoryId);
              const a = db.accounts.find((x) => x.id === r.accountId);
              return (
                <View key={r.id}>
                  {i > 0 && <Divider style={{ marginLeft: 50 }} />}
                  <ListRow
                    icon={<EmojiCircle emoji={c?.emoji ?? '💸'} size={38} bg={`${c?.color ?? t.textMuted}22`} />}
                    title={`${c?.name ?? '已删除'} ${r.note || ''}`.trim()}
                    subtitle={`每月 ${r.day} 日 · ${a?.name ?? '-'}`}
                    value={`${r.type === 'expense' ? '-' : '+'}${fmtYuan(r.amount)}`}
                    valueColor={r.type === 'expense' ? t.expense : t.income}
                    right={
                      <Switch
                        value={r.enabled}
                        onValueChange={(v) => updateRecurring(r.id, { enabled: v })}
                        trackColor={{ true: t.primary, false: t.border }}
                        thumbColor="#FFF"
                        style={{ transform: [{ scale: 0.85 }], marginLeft: 10 }}
                      />
                    }
                    onPress={() => open(r)}
                  />
                </View>
              );
            })}
          </View>
        </Card>
      )}
      <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 10, marginLeft: 6, lineHeight: 17 }}>
        到设定日期当天打开 App 即自动补记一笔；若当天没打开，下次打开时会补上。
      </Text>

      <Sheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? '新建周期账单' : '编辑周期账单'}
      >
        <View style={{ marginBottom: 14 }}>
          <Segmented
            value={type}
            onChange={(v) => {
              setType(v);
              setCategoryId('');
            }}
            options={[
              { value: 'expense', label: '支出', color: t.expense },
              { value: 'income', label: '收入', color: t.income },
            ]}
          />
        </View>
        <Field
          label="金额（元）"
          value={amount}
          onChangeText={setAmount}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />
        <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 8 }}>分类</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {activeCats.map((c) => (
              <Press
                key={c.id}
                onPress={() => setCategoryId(c.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: categoryId === c.id ? t.primarySoft : t.cardAlt,
                  borderWidth: categoryId === c.id ? 1.5 : 0,
                  borderColor: t.primary,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Text style={{ fontSize: 13 }}>{c.emoji}</Text>
                <Text style={{ color: categoryId === c.id ? t.primary : t.textSub, fontSize: 13 }}>
                  {c.name}
                </Text>
              </Press>
            ))}
          </View>
        </ScrollView>
        <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 8 }}>账户</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {activeAccounts.map((a) => (
            <Press
              key={a.id}
              onPress={() => setAccountId(a.id)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: accountId === a.id ? t.primarySoft : t.cardAlt,
                borderWidth: accountId === a.id ? 1.5 : 0,
                borderColor: t.primary,
              }}
            >
              <Text style={{ color: accountId === a.id ? t.primary : t.textSub, fontSize: 13 }}>
                {a.emoji} {a.name}
              </Text>
            </Press>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label="每月几号" value={day} onChangeText={setDay} keyboardType="numeric" placeholder="1" />
          </View>
          <View style={{ flex: 2 }}>
            <Field label="备注（可选）" value={note} onChangeText={setNote} placeholder="例如：房租" />
          </View>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <Text style={{ color: t.text, fontSize: 14 }}>启用</Text>
          <Switch
            value={enabled}
            onValueChange={setEnabled}
            trackColor={{ true: t.primary, false: t.border }}
            thumbColor="#FFF"
          />
        </View>
        <PrimaryButton
          label="保存"
          onPress={save}
          disabled={!parseAmountToCents(amount) || !categoryId || !accountId}
        />
        {editing && editing !== 'new' && (
          <View style={{ marginTop: 10 }}>
            <GhostButton label="删除" color={t.danger} onPress={remove} />
          </View>
        )}
      </Sheet>
    </Page>
  );
}

// ─────────────────────────── 预算 ───────────────────────────
export function BudgetScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const { db, setBudget, removeBudget } = useStore();
  const bookId = db.settings.activeBookId;
  const [editing, setEditing] = useState<null | 'total' | { categoryId: string }>(null);
  const [amount, setAmount] = useState('');

  const budgets = db.budgets.filter((b) => b.bookId === bookId);
  const totalBudget = budgets.find((b) => !b.categoryId);
  const catBudgets = budgets.filter((b) => b.categoryId);

  const openTotal = () => {
    setEditing('total');
    setAmount(totalBudget ? centsToInput(totalBudget.amount) : '');
  };

  const saveTotal = () => {
    const cents = parseAmountToCents(amount);
    if (!cents) return;
    setBudget(bookId, cents);
    setEditing(null);
  };

  const addCatBudget = () => {
    const used = new Set(catBudgets.map((b) => b.categoryId));
    const cand = db.categories.find((c) => c.type === 'expense' && !c.archived && !used.has(c.id));
    if (!cand) {
      Alert.alert('没有可添加的分类', '所有支出分类都已设置预算。');
      return;
    }
    setEditing({ categoryId: cand.id });
    setAmount('');
  };

  return (
    <Page
      title="月度预算"
      onBack={onBack}
      right={
        <Press onPress={addCatBudget} hitSlop={12}>
          <Text style={{ color: t.primary, fontSize: 15, fontWeight: '600' }}>＋ 分类预算</Text>
        </Press>
      }
    >
      <Card style={{ marginBottom: 14 }} pad={18}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>每月总预算</Text>
          <Press onPress={openTotal} hitSlop={12}>
            <Text style={{ color: t.primary, fontSize: 13 }}>{totalBudget ? '修改' : '设置'}</Text>
          </Press>
        </View>
        <Text
          style={{
            color: totalBudget ? t.text : t.textMuted,
            fontSize: 26,
            fontWeight: '700',
            marginTop: 6,
            fontVariant: ['tabular-nums'],
          }}
        >
          {totalBudget ? fmtYuan(totalBudget.amount) : '未设置'}
        </Text>
        <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 4 }}>
          对当前账本「{db.books.find((b) => b.id === bookId)?.name}」生效
        </Text>
      </Card>

      <Text style={{ color: t.textMuted, fontSize: 12, marginBottom: 8, marginLeft: 4 }}>
        分类预算
      </Text>
      {catBudgets.length === 0 ? (
        <Card pad={20} style={{ alignItems: 'center' }}>
          <Text style={{ color: t.textMuted, fontSize: 13 }}>暂无分类预算</Text>
        </Card>
      ) : (
        <Card pad={0}>
          <View style={{ paddingHorizontal: 16 }}>
            {catBudgets.map((b, i) => {
              const c = db.categories.find((x) => x.id === b.categoryId);
              return (
                <View key={b.id}>
                  {i > 0 && <Divider style={{ marginLeft: 50 }} />}
                  <ListRow
                    icon={<EmojiCircle emoji={c?.emoji ?? '📦'} size={38} bg={`${c?.color ?? t.textMuted}22`} />}
                    title={c?.name ?? '已删除分类'}
                    value={fmtYuan(b.amount)}
                    onPress={() => {
                      setEditing({ categoryId: b.categoryId! });
                      setAmount(centsToInput(b.amount));
                    }}
                    onLongPress={() =>
                      Alert.alert('删除预算', `删除「${c?.name ?? ''}」的预算？`, [
                        { text: '取消', style: 'cancel' },
                        { text: '删除', style: 'destructive', onPress: () => removeBudget(b.id) },
                      ])
                    }
                  />
                </View>
              );
            })}
          </View>
        </Card>
      )}
      <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 10, marginLeft: 6 }}>
        长按分类预算可删除；首页会显示总预算使用进度
      </Text>

      <Sheet visible={editing !== null} onClose={() => setEditing(null)} title="设置预算">
        <Field
          label="预算金额（元）"
          value={amount}
          onChangeText={setAmount}
          placeholder="例如：5000"
          keyboardType="decimal-pad"
          autoFocus
        />
        <PrimaryButton
          label="保存"
          onPress={() => {
            const cents = parseAmountToCents(amount);
            if (!cents) return;
            if (editing === 'total') setBudget(bookId, cents);
            else if (editing && typeof editing === 'object') setBudget(bookId, cents, editing.categoryId);
            setEditing(null);
          }}
          disabled={!parseAmountToCents(amount)}
        />
      </Sheet>
    </Page>
  );
}

// ─────────────────────────── 数据与备份 ───────────────────────────
export function DataScreen({
  onBack,
  onNavigate,
}: {
  onBack: () => void;
  onNavigate?: (route: Route) => void;
}) {
  const t = useTheme();
  const { db, replaceAll, clearAll, loadSample } = useStore();
  const [busy, setBusy] = useState(false);

  const stamp = useMemo(() => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  }, []);

  const saveFile = async (content: string, filename: string, mime: string) => {
    if (Platform.OS === 'web') {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    const FS = await import('expo-file-system/legacy');
    const Sharing = await import('expo-sharing');
    const dir = FS.cacheDirectory;
    if (!dir) throw new Error('无缓存目录');
    const path = `${dir}${filename}`;
    await FS.writeAsStringAsync(path, content, { encoding: 'utf8' });
    await Sharing.shareAsync(path, { mimeType: mime, dialogTitle: filename });
  };

  const exportJson = async () => {
    setBusy(true);
    try {
      await saveFile(exportJSON(db), `记账备份-${stamp}.json`, 'application/json');
    } catch (e: any) {
      Alert.alert('导出失败', String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    setBusy(true);
    try {
      const header = ['日期', '类型', '分类', '金额(元)', '账户', '账本', '备注'];
      const rows: (string | number)[][] = [header];
      const sorted = [...db.txs].sort((a, b) => a.date.localeCompare(b.date));
      for (const x of sorted) {
        rows.push([
          x.date,
          x.type === 'expense' ? '支出' : '收入',
          db.categories.find((c) => c.id === x.categoryId)?.name ?? '',
          (x.amount / 100).toFixed(2),
          db.accounts.find((a) => a.id === x.accountId)?.name ?? '',
          db.books.find((b) => b.id === x.bookId)?.name ?? '',
          x.note,
        ]);
      }
      const csv = rows
        .map((r) => r.map((v) => {
          const s = String(v);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        }).join(','))
        .join('\n');
      await saveFile('\uFEFF' + csv, `记账明细-${stamp}.csv`, 'text/csv');
    } catch (e: any) {
      Alert.alert('导出失败', String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const importJson = async () => {
    try {
      const Picker = await import('expo-document-picker');
      const res = await Picker.getDocumentAsync({
        type: 'application/json',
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
      const parsed = parseImport(content);
      if (!parsed.ok) {
        Alert.alert('文件格式不对', parsed.reason);
        return;
      }
      Alert.alert(
        '导入确认',
        `备份包含 ${parsed.db.txs.length} 笔记录、${parsed.db.books.length} 个账本。\n导入会覆盖当前全部数据。`,
        [
          { text: '取消', style: 'cancel' },
          { text: '覆盖导入', style: 'destructive', onPress: () => replaceAll(parsed.db) },
        ],
      );
    } catch (e: any) {
      Alert.alert('导入失败', String(e?.message ?? e));
    }
  };

  const doClear = () => {
    Alert.alert('清空所有数据', '所有记录、账本、分类、预算都会被删除且无法撤销。\n建议先导出一份备份。', [
      { text: '取消', style: 'cancel' },
      {
        text: '全部清空',
        style: 'destructive',
        onPress: () =>
          Alert.alert('再确认一次', '真的要清空吗？', [
            { text: '取消', style: 'cancel' },
            { text: '确定清空', style: 'destructive', onPress: clearAll },
          ]),
      },
    ]);
  };

  const doSample = () => {
    if (db.txs.length > 0) {
      Alert.alert('载入示例数据', '会覆盖当前数据，确定？', [
        { text: '取消', style: 'cancel' },
        { text: '载入', style: 'destructive', onPress: loadSample },
      ]);
    } else {
      loadSample();
    }
  };

  return (
    <Page title="数据与备份" onBack={onBack}>
      <Card style={{ marginBottom: 14 }} pad={18}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: t.textMuted, fontSize: 12 }}>记录总数</Text>
            <Text style={{ color: t.text, fontSize: 22, fontWeight: '700', marginTop: 2 }}>
              {db.txs.length}
            </Text>
          </View>
          <View>
            <Text style={{ color: t.textMuted, fontSize: 12 }}>账本 / 分类</Text>
            <Text style={{ color: t.text, fontSize: 22, fontWeight: '700', marginTop: 2 }}>
              {db.books.length} / {db.categories.length}
            </Text>
          </View>
          <View>
            <Text style={{ color: t.textMuted, fontSize: 12 }}>账户</Text>
            <Text style={{ color: t.text, fontSize: 22, fontWeight: '700', marginTop: 2 }}>
              {db.accounts.length}
            </Text>
          </View>
        </View>
      </Card>

      <Card pad={0}>
        <View style={{ paddingHorizontal: 16 }}>
          <ListRow
            icon={<EmojiCircle emoji="📄" size={34} />}
            title="导出 CSV（Excel 可打开）"
            subtitle="按行明细，便于表格分析"
            onPress={exportCsv}
            showChevron
          />
          <Divider style={{ marginLeft: 46 }} />
          <ListRow
            icon={<EmojiCircle emoji="💾" size={34} />}
            title="导出完整备份 JSON"
            subtitle="用于换机或恢复，包含所有设置"
            onPress={exportJson}
            showChevron
          />
          <Divider style={{ marginLeft: 46 }} />
          <ListRow
            icon={<EmojiCircle emoji="📃" size={34} />}
            title="导入账单（合并）"
            subtitle="CSV 或粘贴文本，不会覆盖已有记录"
            onPress={() => onNavigate?.('import')}
            showChevron
          />
          <Divider style={{ marginLeft: 46 }} />
          <ListRow
            icon={<EmojiCircle emoji="📥" size={34} />}
            title="从备份文件导入"
            subtitle="会覆盖当前全部数据"
            onPress={importJson}
            showChevron
          />
        </View>
      </Card>

      <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 22, marginBottom: 8, marginLeft: 4 }}>
        其他
      </Text>
      <Card pad={0}>
        <View style={{ paddingHorizontal: 16 }}>
          <ListRow
            icon={<EmojiCircle emoji="🧪" size={34} />}
            title="载入示例数据"
            subtitle="先看看有数据时界面长什么样"
            onPress={doSample}
            showChevron
          />
          <Divider style={{ marginLeft: 46 }} />
          <ListRow
            icon={<EmojiCircle emoji="🗑️" size={34} />}
            title="清空所有数据"
            subtitle="不可恢复，建议先导出备份"
            onPress={doClear}
            showChevron
          />
        </View>
      </Card>

      <Text style={{ color: t.textMuted, fontSize: 11, marginTop: 16, marginLeft: 6, lineHeight: 18 }}>
        所有数据保存在本机应用存储中，卸载 App 会一并删除。{'\n'}换手机前请务必导出 JSON 备份。
        {busy ? '\n处理中…' : ''}
      </Text>
    </Page>
  );
}
