import React, { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/db';
import { Tx } from '../types';
import { fmtYuan, parseAmountToCents, centsToInput } from '../lib/format';
import { dateLabel, toDateStr } from '../lib/date';
import { useTheme } from '../theme-context';
import { radius } from '../theme';
import Keypad from '../components/Keypad';
import DateWheelSheet from '../components/DateWheelSheet';
import { Press, Segmented, Sheet } from '../components/ui';

/** 把「报销 待还」或「#a,#b」拆成标签数组 */
function splitTags(text: string): string[] {
  return text
    .split(/[\s,，、]+/)
    .map((s) => s.replace(/^#/, '').trim())
    .filter(Boolean)
    .slice(0, 6);
}

export default function EntryScreen({
  editing,
  onClose,
}: {
  editing?: Tx | null;
  onClose: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { db, addTx, updateTx, deleteTx } = useStore();

  const [type, setType] = useState<Tx['type']>(editing?.type ?? 'expense');
  const [amountStr, setAmountStr] = useState(editing ? centsToInput(editing.amount) : '');
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? '');
  const [accountId, setAccountId] = useState(editing?.accountId ?? db.accounts[0]?.id ?? '');
  const [note, setNote] = useState(editing?.note ?? '');
  const [date, setDate] = useState(editing?.date ?? toDateStr());
  const [calOpen, setCalOpen] = useState(false);
  const [accOpen, setAccOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(note);
  const [tags, setTags] = useState<string[]>(editing?.tags ?? []);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [savedHint, setSavedHint] = useState('');

  const categories = useMemo(
    () => db.categories.filter((c) => c.type === type && !c.archived).sort((a, b) => a.sort - b.sort),
    [db.categories, type],
  );
  const accounts = useMemo(
    () => db.accounts.filter((a) => !a.archived).sort((a, b) => a.sort - b.sort),
    [db.accounts],
  );

  useEffect(() => {
    setCategoryId((prev) => (categories.some((c) => c.id === prev) ? prev : categories[0]?.id ?? ''));
  }, [categories]);

  useEffect(() => {
    setAccountId((prev) => (accounts.some((a) => a.id === prev) ? prev : accounts[0]?.id ?? ''));
  }, [accounts]);

  const cents = parseAmountToCents(amountStr);

  const amountText = `¥ ${cents > 0 ? fmtYuan(cents) : '0.00'}`;
  const category = categories.find((c) => c.id === categoryId);
  const account = accounts.find((a) => a.id === accountId);

  const save = () => {
    if (cents <= 0) {
      if (!savedHint) Alert.alert('还没填金额', '先用下面的键盘输入金额');
      return;
    }
    if (!categoryId) {
      Alert.alert('还没选分类', '选一个分类再保存');
      return;
    }
    if (!accountId) {
      Alert.alert('还没选账户', '选一个账户再保存');
      return;
    }
    const payload = {
      type,
      amount: cents,
      categoryId,
      accountId,
      note,
      date,
      tags,
    };
    if (editing) {
      updateTx(editing.id, payload);
      onClose();
      return;
    }
    addTx(payload);
    // 连续记账：留在当前页，清空金额，方便接着记下一笔
    if (db.settings.continuous ?? true) {
      const sign = type === 'expense' ? '-' : '+';
      setSavedHint(`已记 ${sign}${fmtYuan(cents)}`);
      setAmountStr('');
      setNote('');
      setTags([]);
      setTimeout(() => setSavedHint(''), 1800);
    } else {
      onClose();
    }
  };

  const confirmDelete = () => {
    if (!editing) return;
    Alert.alert('删除这笔记录？', '删除后无法恢复', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          deleteTx(editing.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      {/* 顶栏 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 50 }}>
        <Press onPress={onClose} style={{ width: 40 }}>
          <Text style={{ fontSize: 26, color: t.textSub }}>×</Text>
        </Press>
        <Segmented
          style={{ flex: 1, marginHorizontal: 6 }}
          value={type}
          onChange={(v) => setType(v)}
          options={[
            { value: 'expense', label: '支出', color: t.expense },
            { value: 'income', label: '收入', color: t.income },
          ]}
        />
        <Press onPress={() => setCalOpen(true)} style={{ width: 56, alignItems: 'flex-end' }}>
          <Text style={{ color: t.textSub, fontSize: 13, fontVariant: ['tabular-nums'] }}>
            {date.slice(5).replace('-', '/')}
          </Text>
        </Press>
      </View>

      {/* 金额 */}
      <View style={{ alignItems: 'flex-end', paddingHorizontal: 22, paddingTop: 18, paddingBottom: 10 }}>
        {savedHint ? (
          <Text style={{ color: t.income, fontSize: 13, marginBottom: 6, fontWeight: '600' }}>{savedHint}</Text>
        ) : null}
        <Text
          style={{
            fontSize: (() => {
              const n = amountText.length;
              if (n <= 10) return 42;
              if (n <= 13) return 34;
              if (n <= 16) return 28;
              if (n <= 19) return 24;
              return 20;
            })(),
            fontWeight: '700',
            letterSpacing: -1,
            fontVariant: ['tabular-nums'],
            color: cents > 0 ? (type === 'expense' ? t.text : t.income) : t.textMuted,
          }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {amountText}
        </Text>
        <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
          {dateLabel(date)}
          {category ? ` · ${category.name}` : ''}
          {account ? ` · ${account.name}` : ''}
          {tags.length ? ` · ${tags.map((x) => `#${x}`).join(' ')}` : ''}
        </Text>
      </View>

      {/* 分类 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 6 }}
      >
        {categories.map((c) => {
          const active = c.id === categoryId;
          return (
            <Press key={c.id} onPress={() => setCategoryId(c.id)} style={{ width: 62, alignItems: 'center' }}>
              <View
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? `${c.color}26` : t.cardAlt,
                  borderWidth: 2,
                  borderColor: active ? c.color : 'transparent',
                }}
              >
                <Text style={{ fontSize: 22 }}>{c.emoji}</Text>
              </View>
              <Text
                style={{ fontSize: 11, marginTop: 6, color: active ? t.text : t.textMuted }}
                numberOfLines={1}
              >
                {c.name}
              </Text>
            </Press>
          );
        })}
      </ScrollView>

      <View style={{ flex: 1 }} />

      {/* 账户 / 备注 */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 10, alignItems: 'center' }}>
        <Press
          onPress={() => setAccOpen(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 12,
            paddingVertical: 9,
            borderRadius: radius.pill,
            backgroundColor: t.cardAlt,
            gap: 6,
          }}
        >
          <Text style={{ fontSize: 14 }}>{account?.emoji ?? '💳'}</Text>
          <Text style={{ color: t.textSub, fontSize: 13 }}>{account?.name ?? '账户'}</Text>
          <Text style={{ color: t.textMuted, fontSize: 10 }}>▾</Text>
        </Press>
        <Press
          onPress={() => {
            setNoteDraft(note);
            setNoteOpen(true);
          }}
          style={{
            flex: 1,
            paddingHorizontal: 12,
            paddingVertical: 9,
            borderRadius: radius.pill,
            backgroundColor: t.cardAlt,
          }}
        >
          <Text style={{ color: note ? t.textSub : t.textMuted, fontSize: 13 }} numberOfLines={1}>
            {note || '添加备注…'}
          </Text>
        </Press>
        <Press
          onPress={() => {
            setTagDraft(tags.join(' '));
            setTagsOpen(true);
          }}
          style={{
            paddingHorizontal: 11,
            paddingVertical: 9,
            borderRadius: radius.pill,
            backgroundColor: tags.length ? `${t.primary}1F` : t.cardAlt,
          }}
        >
          <Text style={{ fontSize: 13 }}>🏷️{tags.length ? ` ${tags.length}` : ''}</Text>
        </Press>
        {editing ? (
          <Press onPress={confirmDelete} style={{ padding: 8 }}>
            <Text style={{ fontSize: 17 }}>🗑️</Text>
          </Press>
        ) : null}
      </View>

      <Keypad
        value={amountStr}
        onChange={setAmountStr}
        onSave={save}
        saveLabel={editing ? '保存修改' : '保存'}
      />
      <View style={{ height: insets.bottom, backgroundColor: t.keypad }} />

      <DateWheelSheet visible={calOpen} value={date} onClose={() => setCalOpen(false)} onPick={setDate} />

      <Sheet visible={accOpen} onClose={() => setAccOpen(false)} title="选择账户">
        {accounts.map((a) => (
          <Press
            key={a.id}
            onPress={() => {
              setAccountId(a.id);
              setAccOpen(false);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 14,
              gap: 12,
            }}
          >
            <Text style={{ fontSize: 20 }}>{a.emoji}</Text>
            <Text style={{ flex: 1, color: t.text, fontSize: 15 }}>{a.name}</Text>
            {a.id === accountId ? <Text style={{ color: t.primary, fontSize: 15 }}>✓</Text> : null}
          </Press>
        ))}
      </Sheet>

      <Sheet visible={noteOpen} onClose={() => setNoteOpen(false)} title="备注">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <TextInput
            value={noteDraft}
            onChangeText={setNoteDraft}
            placeholder="例如：和同事的午饭"
            placeholderTextColor={t.textMuted}
            autoFocus
            maxLength={60}
            style={{
              backgroundColor: t.card,
              borderRadius: radius.md,
              padding: 14,
              color: t.text,
              fontSize: 15,
              minHeight: 48,
            }}
          />
          <Press
            onPress={() => {
              setNote(noteDraft.trim());
              setNoteOpen(false);
            }}
            style={{
              marginTop: 14,
              backgroundColor: t.primary,
              borderRadius: radius.md,
              paddingVertical: 14,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: t.onPrimary, fontSize: 16, fontWeight: '600' }}>确定</Text>
          </Press>
        </KeyboardAvoidingView>
      </Sheet>

      <Sheet visible={tagsOpen} onClose={() => setTagsOpen(false)} title="标签">
        <TextInput
          value={tagDraft}
          onChangeText={setTagDraft}
          placeholder="例如：报销 待还"
          placeholderTextColor={t.textMuted}
          autoFocus
          maxLength={40}
          style={{
            backgroundColor: t.card,
            borderRadius: radius.md,
            padding: 14,
            color: t.text,
            fontSize: 15,
            minHeight: 48,
          }}
        />
        <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 8 }}>
          空格或逗号分开，最多 6 个
        </Text>
        <Press
          onPress={() => {
            setTags(splitTags(tagDraft));
            setTagsOpen(false);
          }}
          style={{
            marginTop: 14,
            backgroundColor: t.primary,
            borderRadius: radius.md,
            paddingVertical: 14,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: t.onPrimary, fontSize: 16, fontWeight: '600' }}>确定</Text>
        </Press>
      </Sheet>
    </View>
  );
}
