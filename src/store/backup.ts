import { DB } from '../types';
import { seedDB } from './seed';

export type ImportResult = { ok: true; db: DB } | { ok: false; reason: string };

/** 导出完整数据为格式化 JSON */
export function exportJSON(db: DB): string {
  return JSON.stringify(db, null, 2);
}

function isObj(v: unknown): v is Record<string, any> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * 校验并规范化导入数据：
 * - 必须是对象且包含 txs 数组
 * - 缺失的集合用种子数据补齐
 * - 丢弃结构非法的记录
 * - 保证 activeBookId 指向存在的账本
 */
export function parseImport(text: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: '不是合法的 JSON 文件' };
  }
  if (!isObj(raw)) return { ok: false, reason: '数据结构不是对象' };

  const base = seedDB();
  const txs = Array.isArray(raw.txs) ? raw.txs.filter(isValidTx) : [];
  if (Array.isArray(raw.txs) && txs.length !== raw.txs.length) {
    // 允许部分容错，但全部非法则拒绝
    if (txs.length === 0 && raw.txs.length > 0) {
      return { ok: false, reason: '记录格式全部无法识别' };
    }
  }

  const books = Array.isArray(raw.books) && raw.books.length ? raw.books.filter(isValidBook) : base.books;
  const accounts =
    Array.isArray(raw.accounts) && raw.accounts.length
      ? raw.accounts.filter(isValidAccount)
      : base.accounts;
  const categories =
    Array.isArray(raw.categories) && raw.categories.length
      ? raw.categories.filter(isValidCategory)
      : base.categories;

  const bookIds = new Set(books.map((b: any) => b.id));
  const catIds = new Set(categories.map((c: any) => c.id));
  const accIds = new Set(accounts.map((a: any) => a.id));

  const fixedTxs = txs
    .map((t) => ({
      ...t,
      bookId: bookIds.has(t.bookId) ? t.bookId : books[0].id,
      categoryId: catIds.has(t.categoryId) ? t.categoryId : categories[0].id,
      accountId: accIds.has(t.accountId) ? t.accountId : accounts[0].id,
    }))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));

  const activeBookId =
    isObj(raw.settings) && typeof raw.settings.activeBookId === 'string' && bookIds.has(raw.settings.activeBookId)
      ? raw.settings.activeBookId
      : books[0].id;

  const rawSettings = isObj(raw.settings) ? raw.settings : {};
  const settings: DB['settings'] = { activeBookId };
  if (typeof rawSettings.lockPin === 'string' && /^\d{4}$/.test(rawSettings.lockPin)) {
    settings.lockPin = rawSettings.lockPin;
  }
  if (typeof rawSettings.lockEnabled === 'boolean') settings.lockEnabled = rawSettings.lockEnabled;
  if (typeof rawSettings.continuous === 'boolean') settings.continuous = rawSettings.continuous;

  const db: DB = {
    version: 1,
    books,
    accounts,
    categories,
    txs: fixedTxs,
    transfers: Array.isArray(raw.transfers) ? raw.transfers.filter(isValidTransfer) : [],
    debts: Array.isArray(raw.debts) ? raw.debts.filter(isValidDebt) : [],
    budgets: Array.isArray(raw.budgets) ? raw.budgets.filter(isValidBudget) : [],
    recurrings: Array.isArray(raw.recurrings) ? raw.recurrings.filter(isValidRecurring) : [],
    settings,
  };
  return { ok: true, db };
}

const isValidTx = (t: any) =>
  isObj(t) &&
  typeof t.id === 'string' &&
  typeof t.amount === 'number' &&
  t.amount > 0 &&
  (t.type === 'expense' || t.type === 'income') &&
  typeof t.date === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
  typeof t.categoryId === 'string' &&
  typeof t.accountId === 'string';

const isValidBook = (b: any) => isObj(b) && typeof b.id === 'string' && typeof b.name === 'string';
const isValidAccount = (a: any) =>
  isObj(a) && typeof a.id === 'string' && typeof a.name === 'string';
const isValidCategory = (c: any) =>
  isObj(c) &&
  typeof c.id === 'string' &&
  typeof c.name === 'string' &&
  (c.type === 'expense' || c.type === 'income');
const isValidBudget = (b: any) =>
  isObj(b) && typeof b.bookId === 'string' && typeof b.amount === 'number' && b.amount >= 0;
const isValidRecurring = (r: any) =>
  isObj(r) &&
  typeof r.id === 'string' &&
  typeof r.amount === 'number' &&
  r.amount > 0 &&
  typeof r.day === 'number' &&
  (r.type === 'expense' || r.type === 'income');

const isValidTransfer = (t: any) =>
  isObj(t) &&
  typeof t.id === 'string' &&
  typeof t.fromId === 'string' &&
  typeof t.toId === 'string' &&
  t.fromId !== t.toId &&
  typeof t.amount === 'number' &&
  t.amount > 0 &&
  typeof t.date === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(t.date);

const isValidDebt = (d: any) =>
  isObj(d) &&
  typeof d.id === 'string' &&
  (d.type === 'lend' || d.type === 'borrow') &&
  typeof d.amount === 'number' &&
  d.amount > 0 &&
  typeof d.date === 'string' &&
  typeof d.settled === 'boolean';
