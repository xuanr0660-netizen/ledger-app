import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View } from 'react-native';
import { useStore } from '../store/db';
import { Debt } from '../types';
import { useTheme } from '../theme-context';
import { radius } from '../theme';
import DateWheelSheet from '../components/DateWheelSheet';
import { BackArrow, Card, EmptyState, GhostButton, PageHeader, Press, Segmented } from '../components/ui';
import { fmtYuan, parseAmountToCents } from '../lib/format';
import { dateLabel, toDateStr } from '../lib/date';

type FormState = {
  id?: string;
  type: Debt['type'];
  person: string;
  amount: string;
  date: string;
  note: string;
};

const emptyForm = (): FormState => ({
  type: 'lend',
  person: '',
  amount: '',
  date: toDateStr(),
  note: '',
});

export default function DebtsScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const { db, addDebt, updateDebt, settleDebt, deleteDebt } = useStore();
  const [form, setForm] = useState<FormState | null>(null);
  const [calOpen, setCalOpen] = useState(false);

  const open = db.debts.filter((d) => !d.settled);
  const done = db.debts.filter((d) => d.settled);
  const receivable = open.filter((d) => d.type === 'lend').reduce((s, d) => s + d.amount, 0);
  const payable = open.filter((d) => d.type === 'borrow').reduce((s, d) => s + d.amount, 0);

  const cents = form ? parseAmountToCents(form.amount) : 0;

  const save = () => {
    if (!form) return;
    if (!form.person.trim()) {
      Alert.alert('还没填对方', '写个名字，方便以后对账');
      return;
    }
    if (cents <= 0) {
      Alert.alert('还没填金额', '金额要大于 0');
      return;
    }
    if (form.id) {
      updateDebt(form.id, {
        type: form.type,
        person: form.person.trim(),
        amount: cents,
        date: form.date,
        note: form.note.trim(),
      });
    } else {
      addDebt({
        type: form.type,
        person: form.person,
        amount: cents,
        date: form.date,
        note: form.note,
      });
    }
    setForm(null);
  };

  const confirmDelete = (d: Debt) => {
    Alert.alert('删除这条债务记录？', d.person, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => deleteDebt(d.id) },
    ]);
  };

  if (form) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <PageHeader
          title={form.id ? '修改债务' : '记一笔债务'}
          left={<BackArrow onPress={() => setForm(null)} />}
        />

        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
          <Segmented
            value={form.type}
            onChange={(v) => setForm({ ...form, type: v as Debt['type'] })}
            options={[
              { value: 'lend', label: '借出（别人欠我）', color: t.primary },
              { value: 'borrow', label: '借入（我欠别人）', color: t.expense },
            ]}
          />

          <Field label="对方">
            <TextInput
              value={form.person}
              onChangeText={(v) => setForm({ ...form, person: v })}
              placeholder="姓名或称呼"
              placeholderTextColor={t.textMuted}
              maxLength={20}
              style={inputStyle(t)}
            />
          </Field>

          <Field label="金额">
            <TextInput
              value={form.amount}
              onChangeText={(v) => setForm({ ...form, amount: v })}
              placeholder="0.00"
              placeholderTextColor={t.textMuted}
              keyboardType="decimal-pad"
              style={inputStyle(t)}
            />
          </Field>

          <Field label="日期">
            <Press onPress={() => setCalOpen(true)} style={{ ...inputStyle(t), justifyContent: 'center' }}>
              <Text style={{ color: t.text, fontSize: 15 }}>{dateLabel(form.date)}</Text>
            </Press>
          </Field>

          <Field label="备注">
            <TextInput
              value={form.note}
              onChangeText={(v) => setForm({ ...form, note: v })}
              placeholder="可不填"
              placeholderTextColor={t.textMuted}
              maxLength={60}
              style={inputStyle(t)}
            />
          </Field>

          <Press
            onPress={save}
            style={{
              marginTop: 6,
              backgroundColor: t.primary,
              borderRadius: radius.md,
              paddingVertical: 15,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: t.onPrimary, fontSize: 16, fontWeight: '600' }}>保存</Text>
          </Press>
        </ScrollView>

        <DateWheelSheet
          visible={calOpen}
          value={form.date}
          onClose={() => setCalOpen(false)}
          onPick={(d) => setForm({ ...form, date: d })}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <PageHeader
        title="债务"
        left={<BackArrow onPress={onBack} />}
        right={
          <Press onPress={() => setForm(emptyForm())} style={{ paddingVertical: 6, paddingHorizontal: 4 }}>
            <Text style={{ color: t.primary, fontSize: 15 }}>+ 新增</Text>
          </Press>
        }
      />

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: t.textMuted, fontSize: 12 }}>别人欠我</Text>
            <Text style={{ color: t.primary, fontSize: 20, fontWeight: '700' }}>{fmtYuan(receivable)}</Text>
          </Card>
          <Card style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: t.textMuted, fontSize: 12 }}>我欠别人</Text>
            <Text style={{ color: t.expense, fontSize: 20, fontWeight: '700' }}>{fmtYuan(payable)}</Text>
          </Card>
        </View>

        {open.length === 0 && done.length === 0 ? (
          <EmptyState emoji="🤝" title="还没有债务记录" hint="借出去的钱、借进来的钱记在这里，不混进日常收支" />
        ) : null}

        {open.length ? (
          <View style={{ gap: 10 }}>
            <Text style={{ color: t.textMuted, fontSize: 12 }}>未结清 {open.length}</Text>
            {open.map((d) => (
              <DebtRow
                key={d.id}
                debt={d}
                onSettle={() => settleDebt(d.id, true)}
                onEdit={() =>
                  setForm({
                    id: d.id,
                    type: d.type,
                    person: d.person,
                    amount: (d.amount / 100).toFixed(2),
                    date: d.date,
                    note: d.note,
                  })
                }
                onDelete={() => confirmDelete(d)}
              />
            ))}
          </View>
        ) : null}

        {done.length ? (
          <View style={{ gap: 10 }}>
            <Text style={{ color: t.textMuted, fontSize: 12 }}>已结清 {done.length}</Text>
            {done.map((d) => (
              <DebtRow
                key={d.id}
                debt={d}
                onSettle={() => settleDebt(d.id, false)}
                onEdit={() =>
                  setForm({
                    id: d.id,
                    type: d.type,
                    person: d.person,
                    amount: (d.amount / 100).toFixed(2),
                    date: d.date,
                    note: d.note,
                  })
                }
                onDelete={() => confirmDelete(d)}
              />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function DebtRow({
  debt,
  onSettle,
  onEdit,
  onDelete,
}: {
  debt: Debt;
  onSettle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTheme();
  const isLend = debt.type === 'lend';
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isLend ? `${t.primary}1F` : `${t.expense}1F`,
          }}
        >
          <Text style={{ fontSize: 18 }}>{isLend ? '📤' : '📥'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
            {debt.person}
            <Text style={{ color: t.textMuted, fontSize: 12, fontWeight: '400' }}>
              {'  '}
              {isLend ? '借出' : '借入'} · {dateLabel(debt.date)}
            </Text>
          </Text>
          {debt.note ? (
            <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
              {debt.note}
            </Text>
          ) : null}
        </View>
        <Text
          style={{
            color: debt.settled ? t.textMuted : isLend ? t.primary : t.expense,
            fontSize: 15,
            fontWeight: '600',
            textDecorationLine: debt.settled ? 'line-through' : 'none',
          }}
        >
          {fmtYuan(debt.amount)}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
        <GhostButton label={debt.settled ? '撤销结清' : '标记结清'} onPress={onSettle} />
        <GhostButton label="编辑" onPress={onEdit} />
        <GhostButton label="删除" color={t.expense} onPress={onDelete} />
      </View>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: t.textMuted, fontSize: 12 }}>{label}</Text>
      {children}
    </View>
  );
}

function inputStyle(t: ReturnType<typeof useTheme>) {
  return {
    backgroundColor: t.card,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: t.text,
    fontSize: 15,
    minHeight: 46,
  } as const;
}
