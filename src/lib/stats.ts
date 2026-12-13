import { Category, DB, Tx, TxType } from '../types';
import { DateRange, inRange } from './range';

export function txsOfMonth(db: DB, bookId: string, month: string): Tx[] {
  return db.txs.filter((t) => t.bookId === bookId && t.date.startsWith(month));
}

/** 按日期区间取账（含首尾） */
export function txsInRange(db: DB, bookId: string, range: DateRange): Tx[] {
  return db.txs.filter((t) => t.bookId === bookId && inRange(t.date, range));
}

/** 关键词过滤：备注 / 分类名 / 日期 / 金额 */
export function searchTxs(
  txs: Tx[],
  query: string,
  catMap: Map<string, Category>,
): Tx[] {
  const q = query.trim().toLowerCase();
  if (!q) return txs;
  return txs.filter((tx) => {
    if (tx.note && tx.note.toLowerCase().includes(q)) return true;
    if (catMap.get(tx.categoryId)?.name.toLowerCase().includes(q)) return true;
    if (tx.date.includes(q)) return true;
    const yuan = (tx.amount / 100).toFixed(2);
    return yuan.includes(q) || String(tx.amount).includes(q);
  });
}

export function totals(txs: Tx[]) {
  let expense = 0;
  let income = 0;
  for (const t of txs) {
    if (t.type === 'expense') expense += t.amount;
    else income += t.amount;
  }
  return { expense, income, balance: income - expense };
}

export interface DayGroup {
  date: string;
  txs: Tx[];
  expense: number;
  income: number;
}

export function groupByDate(txs: Tx[]): DayGroup[] {
  const map = new Map<string, Tx[]>();
  for (const t of txs) {
    const arr = map.get(t.date);
    if (arr) arr.push(t);
    else map.set(t.date, [t]);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, list]) => {
      list.sort((a, b) => b.createdAt - a.createdAt);
      const s = totals(list);
      return { date, txs: list, expense: s.expense, income: s.income };
    });
}

export interface CategoryTotal {
  category: Category;
  value: number;
  ratio: number;
}

export function categoryTotals(
  txs: Tx[],
  categories: Category[],
  type: TxType,
): { items: CategoryTotal[]; total: number } {
  const map = new Map<string, number>();
  let total = 0;
  for (const t of txs) {
    if (t.type !== type) continue;
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
    total += t.amount;
  }
  const byId = new Map(categories.map((c) => [c.id, c]));
  const items = [...map.entries()]
    .map(([id, value]) => {
      const category =
        byId.get(id) ??
        ({ id, name: '未分类', emoji: '❓', color: '#98A2B3', type, sort: 999 } as Category);
      return { category, value, ratio: total > 0 ? value / total : 0 };
    })
    .sort((a, b) => b.value - a.value);
  return { items, total };
}

export function monthlySeries(
  db: DB,
  bookId: string,
  months: string[],
  type: TxType,
): { month: string; value: number }[] {
  const base = new Map(months.map((m) => [m, 0]));
  for (const t of db.txs) {
    if (t.bookId !== bookId || t.type !== type) continue;
    const m = t.date.slice(0, 7);
    if (base.has(m)) base.set(m, (base.get(m) ?? 0) + t.amount);
  }
  return months.map((m) => ({ month: m, value: base.get(m) ?? 0 }));
}

/** 账户余额 = 期初 + 收入 - 支出（全部历史） */
export function accountBalance(db: DB, accountId: string): number {
  const acc = db.accounts.find((a) => a.id === accountId);
  let sum = acc?.initialBalance ?? 0;
  for (const t of db.txs) {
    if (t.accountId !== accountId) continue;
    sum += t.type === 'income' ? t.amount : -t.amount;
  }
  return sum;
}