import React, { useMemo, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/db';
import { useTheme } from '../theme-context';
import { radius } from '../theme';
import Keypad from '../components/Keypad';
import DateWheelSheet from '../components/DateWheelSheet';
import { BackArrow, PageHeader, Press, Sheet } from '../components/ui';
import { fmtYuan, parseAmountToCents } from '../lib/format';
import { dateLabel, toDateStr } from '../lib/date';
import { accountBalances } from '../lib/accounts';

type PickSide = 'from' | 'to';

export default function TransferScreen({ onBack }: { onBack: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { db, addTransfer } = useStore();

  const rows = useMemo(() => accountBalances(db).filter((r) => !r.account.archived), [db]);
  const [fromId, setFromId] = useState(rows[0]?.account.id ?? '');
  const [toId, setToId] = useState(rows[1]?.account.id ?? '');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(toDateStr());
  const [note, setNote] = useState('');
  const [pick, setPick] = useState<PickSide | null>(null);
  const [calOpen, setCalOpen] = useState(false);
  const [noteSheet, setNoteSheet] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  const cents = parseAmountToCents(amountStr);
  const from = rows.find((r) => r.account.id === fromId);
  const to = rows.find((r) => r.account.id === toId);

  const save = () => {
    if (!fromId || !toId || fromId === toId) {
      Alert.alert('账户不对', '转出和转入要选两个不同的账户');
      return;
    }
    if (cents <= 0) {
      Alert.alert('还没填金额', '先用下面的键盘输入金额');
      return;
    }
    addTransfer({ fromId, toId, amount: cents, date, note });
    onBack();
  };

  const picker = pick === 'from' ? fromId : toId;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <PageHeader
        title="转账"
        left={<BackArrow onPress={onBack} />}
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, gap: 8 }}>
        <AccountBox
          label="从"
          emoji={from?.account.emoji ?? '💳'}
          name={from?.account.name ?? '选择'}
          balance={from?.balance}
          onPress={() => setPick('from')}
        />
        <Text style={{ color: t.textMuted, fontSize: 20 }}>→</Text>
        <AccountBox
          label="到"
          emoji={to?.account.emoji ?? '💳'}
          name={to?.account.name ?? '选择'}
          balance={to?.balance}
          onPress={() => setPick('to')}
        />
      </View>

      <View style={{ alignItems: 'flex-end', paddingHorizontal: 22, paddingTop: 22 }}>
        <Text
          style={{
            fontSize: 40,
            fontWeight: '700',
            letterSpacing: -1,
            fontVariant: ['tabular-nums'],
            color: cents > 0 ? t.text : t.textMuted,
          }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          ¥ {cents > 0 ? fmtYuan(cents) : '0.00'}
        </Text>
        <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
          {dateLabel(date)}
          {note ? ` · ${note}` : ''}
        </Text>
      </View>

      <View style={{ flex: 1 }} />

      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
        <Press
          onPress={() => setCalOpen(true)}
          style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: t.cardAlt }}
        >
          <Text style={{ color: t.textSub, fontSize: 13 }}>{date.slice(5).replace('-', '/')}</Text>
        </Press>
        <Press
          onPress={() => {
            setNoteDraft(note);
            setNoteSheet(true);
          }}
          style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: t.cardAlt }}
        >
          <Text style={{ color: note ? t.textSub : t.textMuted, fontSize: 13 }} numberOfLines={1}>
            {note || '备注…'}
          </Text>
        </Press>
      </View>

      <Keypad value={amountStr} onChange={setAmountStr} onSave={save} saveLabel="转账" />
      <View style={{ height: insets.bottom, backgroundColor: t.keypad }} />

      <DateWheelSheet visible={calOpen} value={date} onClose={() => setCalOpen(false)} onPick={setDate} />

      <Sheet visible={pick !== null} onClose={() => setPick(null)} title={pick === 'from' ? '转出账户' : '转入账户'}>
        {rows.map((r) => (
          <Press
            key={r.account.id}
            onPress={() => {
              if (pick === 'from') setFromId(r.account.id);
              else setToId(r.account.id);
              setPick(null);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 }}
          >
            <Text style={{ fontSize: 20 }}>{r.account.emoji}</Text>
            <Text style={{ flex: 1, color: t.text, fontSize: 15 }}>{r.account.name}</Text>
            <Text style={{ color: t.textMuted, fontSize: 13, fontVariant: ['tabular-nums'] }}>
              {fmtYuan(r.balance)}
            </Text>
            {r.account.id === picker ? <Text style={{ color: t.primary, fontSize: 15 }}>✓</Text> : null}
          </Press>
        ))}
      </Sheet>

      <Sheet visible={noteSheet} onClose={() => setNoteSheet(false)} title="备注">
        <TextInput
          value={noteDraft}
          onChangeText={setNoteDraft}
          placeholder="例如：还信用卡"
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
            setNoteSheet(false);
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

function AccountBox({
  label,
  emoji,
  name,
  balance,
  onPress,
}: {
  label: string;
  emoji: string;
  name: string;
  balance?: number;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Press
      onPress={onPress}
      style={{
        flex: 1,
        backgroundColor: t.card,
        borderRadius: radius.md,
        padding: 12,
        gap: 4,
      }}
    >
      <Text style={{ color: t.textMuted, fontSize: 11 }}>{label}</Text>
      <Text style={{ fontSize: 20 }}>{emoji}</Text>
      <Text style={{ color: t.text, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
        {name}
      </Text>
      <Text style={{ color: t.textMuted, fontSize: 11, fontVariant: ['tabular-nums'] }}>
        {balance === undefined ? '' : fmtYuan(balance)}
      </Text>
    </Press>
  );
}
