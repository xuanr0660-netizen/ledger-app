import { DB, Tx } from '../types';
import { daysInMonth, pad2, toDateStr, toMonthKey } from '../lib/date';
import { genId } from '../lib/format';

/**
 * 补记周期账单：对每个启用的周期项，若本月尚未补记且触发日已到，则生成一笔交易。
 * 创建周期项时会把 lastRunMonth 置为当前月，因此当月不会立即补记。
 */
export function applyRecurrings(db: DB, now: Date = new Date()): { db: DB; created: number } {
  const month = toMonthKey(now);
  const today = toDateStr(now);
  let created = 0;
  const txs: Tx[] = [...db.txs];

  const recurrings = db.recurrings.map((r) => {
    if (!r.enabled) return r;
    if (r.lastRunMonth === month) return r;
    if (month < r.startMonth) return r;

    const [y, m] = month.split('-').map(Number);
    const day = Math.min(r.day, daysInMonth(y, m));
    const target = `${month}-${pad2(day)}`;
    if (target > today) return r; // 还没到日子

    const stamp = now.getTime();
    txs.push({
      id: genId('tx'),
      type: r.type,
      amount: r.amount,
      categoryId: r.categoryId,
      accountId: r.accountId,
      bookId: r.bookId,
      note: r.note,
      date: target,
      createdAt: stamp,
      updatedAt: stamp,
      recurringId: r.id,
    });
    created++;
    return { ...r, lastRunMonth: month };
  });

  if (!created) return { db, created: 0 };
  return { db: { ...db, txs, recurrings }, created };
}