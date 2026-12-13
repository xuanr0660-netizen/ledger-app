import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Account, Book, Budget, Category, DB, Debt, Recurring, Transfer, Tx } from '../types';
import { seedDB, sampleTxs, DEFAULT_BOOK_ID } from './seed';
import { applyRecurrings } from './recurring';
import { parseImport } from './backup';
import { genId } from '../lib/format';
import { currentMonth, toDateStr } from '../lib/date';
import type { ImportRow } from '../lib/tximport';

const STORAGE_KEY = 'ledger.db.v1';

export type TxInput = {
  type: Tx['type'];
  amount: number;
  categoryId: string;
  accountId: string;
  note: string;
  date: string;
  bookId?: string;
  tags?: string[];
};

export type TransferInput = {
  fromId: string;
  toId: string;
  amount: number;
  date: string;
  note: string;
  bookId?: string;
};

export type DebtInput = {
  type: Debt['type'];
  person: string;
  amount: number;
  date: string;
  note: string;
  bookId?: string;
};

type Store = {
  db: DB;
  ready: boolean;
  recovered: boolean;
  autoAdded: number;
  addTx: (input: TxInput) => void;
  updateTx: (id: string, input: TxInput) => void;
  deleteTx: (id: string) => void;
  addTransfer: (input: TransferInput) => void;
  deleteTransfer: (id: string) => void;
  addDebt: (input: DebtInput) => void;
  updateDebt: (id: string, patch: Partial<Debt>) => void;
  settleDebt: (id: string, settled: boolean) => void;
  deleteDebt: (id: string) => void;
  updateSettings: (patch: Partial<DB['settings']>) => void;
  addCategory: (c: Omit<Category, 'id' | 'sort'>) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  toggleCategoryArchived: (id: string) => void;
  addAccount: (a: Omit<Account, 'id' | 'sort'>) => void;
  updateAccount: (id: string, patch: Partial<Account>) => void;
  toggleAccountArchived: (id: string) => void;
  addBook: (name: string, emoji: string) => void;
  updateBook: (id: string, patch: Partial<Book>) => void;
  deleteBook: (id: string) => { ok: boolean; reason?: string };
  setActiveBook: (id: string) => void;
  setBudget: (bookId: string, amount: number, categoryId?: string) => void;
  removeBudget: (id: string) => void;
  addRecurring: (r: Omit<Recurring, 'id' | 'createdAt' | 'lastRunMonth'>) => void;
  updateRecurring: (id: string, patch: Partial<Recurring>) => void;
  deleteRecurring: (id: string) => void;
  replaceAll: (db: DB) => void;
  clearAll: () => void;
  loadSample: () => void;
  /** 批量导入账单（合并，不覆盖）。返回实际写入数量与新创建的分类/账户名 */
  importTxs: (rows: ImportRow[], opts?: { skipDuplicates?: boolean }) => ImportStats;
};

export type ImportStats = {
  added: number;
  skipped: number;
  newCategories: string[];
  newAccounts: string[];
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);
  const [ready, setReady] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const [autoAdded, setAutoAdded] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 首次加载
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        let next: DB | null = null;
        let bad = false;
        if (raw) {
          const parsed = parseImport(raw);
          if (parsed.ok) next = parsed.db;
          else bad = true;
        }
        if (!next) next = seedDB();
        const applied = applyRecurrings(next);
        if (!alive) return;
        setDb(applied.db);
        setRecovered(bad);
        setAutoAdded(applied.created);
      } catch {
        if (!alive) return;
        setDb(seedDB());
        setRecovered(true);
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 持久化（防抖）
  useEffect(() => {
    if (!db) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(db)).catch(() => {
        /* 存储失败不阻断交互 */
      });
    }, 120);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [db]);

  const mutate = useCallback((fn: (d: DB) => DB) => {
    setDb((prev) => (prev ? fn(prev) : prev));
  }, []);

  const api = useMemo<Store | null>(() => {
    if (!db) return null;

    const activeBookId = db.settings.activeBookId;

    const addTx = (input: TxInput) => {
      const stamp = Date.now();
      const tx: Tx = {
        id: genId('tx'),
        type: input.type,
        amount: Math.max(1, Math.round(input.amount)),
        categoryId: input.categoryId,
        accountId: input.accountId,
        bookId: input.bookId ?? activeBookId,
        note: input.note.trim(),
        date: input.date,
        createdAt: stamp,
        updatedAt: stamp,
        tags: input.tags?.length ? input.tags : undefined,
      };
      mutate((d) => ({ ...d, txs: [tx, ...d.txs] }));
    };

    return {
      db,
      ready,
      recovered,
      autoAdded,
      addTx,
      updateTx: (id, input) => {
        mutate((d) => ({
          ...d,
          txs: d.txs.map((t) =>
            t.id === id
              ? {
                  ...t,
                  type: input.type,
                  amount: Math.max(1, Math.round(input.amount)),
                  categoryId: input.categoryId,
                  accountId: input.accountId,
                  note: input.note.trim(),
                  date: input.date,
                  updatedAt: Date.now(),
                  tags: input.tags?.length ? input.tags : undefined,
                }
              : t,
          ),
        }));
      },
      deleteTx: (id) => mutate((d) => ({ ...d, txs: d.txs.filter((t) => t.id !== id) })),

      addTransfer: (input) => {
        const transfer: Transfer = {
          id: genId('trf'),
          fromId: input.fromId,
          toId: input.toId,
          amount: Math.max(1, Math.round(input.amount)),
          date: input.date,
          note: input.note.trim(),
          bookId: input.bookId ?? activeBookId,
          createdAt: Date.now(),
        };
        mutate((d) => ({ ...d, transfers: [transfer, ...d.transfers] }));
      },
      deleteTransfer: (id) =>
        mutate((d) => ({ ...d, transfers: d.transfers.filter((t) => t.id !== id) })),

      addDebt: (input) => {
        const debt: Debt = {
          id: genId('debt'),
          type: input.type,
          person: input.person.trim() || '未填写',
          amount: Math.max(1, Math.round(input.amount)),
          date: input.date,
          note: input.note.trim(),
          bookId: input.bookId ?? activeBookId,
          settled: false,
          createdAt: Date.now(),
        };
        mutate((d) => ({ ...d, debts: [debt, ...d.debts] }));
      },
      updateDebt: (id, patch) =>
        mutate((d) => ({ ...d, debts: d.debts.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
      settleDebt: (id, settled) =>
        mutate((d) => ({
          ...d,
          debts: d.debts.map((x) =>
            x.id === id ? { ...x, settled, settledDate: settled ? toDateStr() : undefined } : x,
          ),
        })),
      deleteDebt: (id) => mutate((d) => ({ ...d, debts: d.debts.filter((x) => x.id !== id) })),

      updateSettings: (patch) =>
        mutate((d) => ({ ...d, settings: { ...d.settings, ...patch } })),

      addCategory: (c) => {
        mutate((d) => {
          const maxSort = d.categories.filter((x) => x.type === c.type).reduce((m, x) => Math.max(m, x.sort), -1);
          return {
            ...d,
            categories: [...d.categories, { ...c, id: genId('cat'), sort: maxSort + 1 }],
          };
        });
      },
      updateCategory: (id, patch) =>
        mutate((d) => ({
          ...d,
          categories: d.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),
      toggleCategoryArchived: (id) =>
        mutate((d) => ({
          ...d,
          categories: d.categories.map((c) => (c.id === id ? { ...c, archived: !c.archived } : c)),
        })),

      addAccount: (a) =>
        mutate((d) => ({
          ...d,
          accounts: [
            ...d.accounts,
            { ...a, id: genId('acc'), sort: d.accounts.reduce((m, x) => Math.max(m, x.sort), -1) + 1 },
          ],
        })),
      updateAccount: (id, patch) =>
        mutate((d) => ({
          ...d,
          accounts: d.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        })),
      toggleAccountArchived: (id) =>
        mutate((d) => ({
          ...d,
          accounts: d.accounts.map((a) => (a.id === id ? { ...a, archived: !a.archived } : a)),
        })),

      addBook: (name, emoji) => {
        const book: Book = { id: genId('book'), name, emoji, createdAt: Date.now() };
        mutate((d) => ({ ...d, books: [...d.books, book], settings: { ...d.settings, activeBookId: book.id } }));
      },
      updateBook: (id, patch) =>
        mutate((d) => ({ ...d, books: d.books.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),
      deleteBook: (id) => {
        if (db.books.length <= 1) return { ok: false, reason: '至少保留一个账本' };
        if (db.txs.some((t) => t.bookId === id)) return { ok: false, reason: '该账本下还有记录，请先删除记录' };
        mutate((d) => {
          const books = d.books.filter((b) => b.id !== id);
          return {
            ...d,
            books,
            budgets: d.budgets.filter((b) => b.bookId !== id),
            recurrings: d.recurrings.filter((r) => r.bookId !== id),
            settings: {
              activeBookId: d.settings.activeBookId === id ? books[0].id : d.settings.activeBookId,
            },
          };
        });
        return { ok: true };
      },
      setActiveBook: (id) => mutate((d) => ({ ...d, settings: { ...d.settings, activeBookId: id } })),

      setBudget: (bookId, amount, categoryId) =>
        mutate((d) => {
          const exist = d.budgets.find((b) => b.bookId === bookId && b.categoryId === categoryId);
          if (exist) {
            return {
              ...d,
              budgets: d.budgets.map((b) => (b.id === exist.id ? { ...b, amount } : b)),
            };
          }
          return { ...d, budgets: [...d.budgets, { id: genId('bud'), bookId, categoryId, amount }] };
        }),
      removeBudget: (id) => mutate((d) => ({ ...d, budgets: d.budgets.filter((b) => b.id !== id) })),

      addRecurring: (r) =>
        mutate((d) => ({
          ...d,
          recurrings: [
            ...d.recurrings,
            {
              ...r,
              id: genId('rec'),
              createdAt: Date.now(),
              // 当月不立即补记，从下月起生效
              lastRunMonth: currentMonth(),
            },
          ],
        })),
      updateRecurring: (id, patch) =>
        mutate((d) => ({
          ...d,
          recurrings: d.recurrings.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        })),
      deleteRecurring: (id) =>
        mutate((d) => ({ ...d, recurrings: d.recurrings.filter((r) => r.id !== id) })),

      replaceAll: (next) => setDb(next),
      clearAll: () => {
        const fresh = seedDB();
        setDb(fresh);
      },
      loadSample: () =>
        mutate((d) => ({ ...d, txs: [...sampleTxs(d.settings.activeBookId), ...d.txs] })),

      importTxs: (rows, opts) => {
        const cats = [...db.categories];
        const accs = [...db.accounts];
        const stats: ImportStats = { added: 0, skipped: 0, newCategories: [], newAccounts: [] };
        const picked: Tx[] = [];
        const stamp = Date.now();

        const catFallback = (type: Tx['type']) =>
          cats.find((c) => c.type === type && !c.archived) ?? cats.find((c) => c.type === type) ?? cats[0];

        for (const r of rows) {
          if (
            opts?.skipDuplicates &&
            db.txs.some(
              (t) =>
                t.date === r.date &&
                t.type === r.type &&
                t.amount === r.amount &&
                t.note.trim() === r.note.trim(),
            )
          ) {
            stats.skipped += 1;
            continue;
          }

          let cat = cats.find((c) => c.name.trim() === r.category.trim() && c.type === r.type);
          if (!cat && r.category.trim()) {
            cat = {
              id: genId('cat'),
              name: r.category.trim(),
              emoji: '📦',
              color: '#A0A6B5',
              type: r.type,
              sort: 900,
            };
            cats.push(cat);
            stats.newCategories.push(cat.name);
          }
          if (!cat) cat = catFallback(r.type);

          let acc = accs.find((a) => a.name.trim() === r.account.trim());
          if (!acc && r.account.trim()) {
            acc = {
              id: genId('acc'),
              name: r.account.trim(),
              emoji: '💳',
              initialBalance: 0,
              sort: 900,
              group: 'asset',
            };
            accs.push(acc);
            stats.newAccounts.push(acc.name);
          }
          if (!acc) acc = accs[0];

          const book =
            db.books.find((b) => b.name.trim() === r.book.trim()) ??
            db.books.find((b) => b.id === db.settings.activeBookId) ??
            db.books[0];

          picked.push({
            id: genId('tx'),
            type: r.type,
            amount: Math.max(1, Math.round(r.amount)),
            categoryId: cat.id,
            accountId: acc.id,
            bookId: book?.id ?? db.settings.activeBookId,
            note: r.note.trim(),
            date: r.date,
            createdAt: stamp,
            updatedAt: stamp,
          });
          stats.added += 1;
        }

        mutate((d) => ({
          ...d,
          categories: cats,
          accounts: accs,
          txs: [...picked, ...d.txs],
        }));
        return stats;
      },
    };
  }, [db, ready, recovered, autoAdded, mutate]);

  if (!api) {
    return <>{null}</>;
  }
  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export { DEFAULT_BOOK_ID, STORAGE_KEY };
