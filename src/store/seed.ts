import { Account, Book, Category, DB } from '../types';
import { toDateStr } from '../lib/date';

/** 首次启动的种子数据：分类 / 账户 / 默认账本 */

const EXPENSE: [string, string, string][] = [
  ['餐饮', '🍜', '#FF7A59'],
  ['交通', '🚌', '#4C8DFF'],
  ['购物', '🛍️', '#B76BFF'],
  ['居住', '🏠', '#F2A03D'],
  ['娱乐', '🎮', '#FF5C8A'],
  ['医疗', '💊', '#31C48D'],
  ['学习', '📚', '#6C7CFF'],
  ['人情', '🎁', '#FF9EB5'],
  ['通讯', '📱', '#22B8CF'],
  ['其他', '📦', '#98A2B3'],
];

const INCOME: [string, string, string][] = [
  ['工资', '💰', '#0FA36B'],
  ['奖金', '🏆', '#2BB673'],
  ['理财', '📈', '#3B6EF6'],
  ['红包', '🧧', '#EE4B5F'],
  ['报销', '🧾', '#8B5CF6'],
  ['其他', '💵', '#98A2B3'],
];

const ACCOUNTS: [string, string, string][] = [
  ['现金', '💵', 'acc_cash'],
  ['微信', '💬', 'acc_wechat'],
  ['支付宝', '🔷', 'acc_alipay'],
  ['银行卡', '💳', 'acc_bank'],
];

export const DEFAULT_BOOK_ID = 'book_default';

export function seedDB(): DB {
  const categories: Category[] = [];
  EXPENSE.forEach(([name, emoji, color], i) => {
    categories.push({
      id: `c_exp_${i}`,
      name,
      emoji,
      color,
      type: 'expense',
      sort: i,
    });
  });
  INCOME.forEach(([name, emoji, color], i) => {
    categories.push({
      id: `c_inc_${i}`,
      name,
      emoji,
      color,
      type: 'income',
      sort: i,
    });
  });

  const accounts: Account[] = ACCOUNTS.map(([name, emoji, id], i) => ({
    id,
    name,
    emoji,
    initialBalance: 0,
    sort: i,
  }));

  const books: Book[] = [
    { id: DEFAULT_BOOK_ID, name: '日常', emoji: '📒', createdAt: Date.now() },
  ];

  return {
    version: 1,
    books,
    accounts,
    categories,
    txs: [],
    transfers: [],
    debts: [],
    budgets: [],
    recurrings: [],
    settings: { activeBookId: DEFAULT_BOOK_ID, continuous: true },
  };
}

/** 示例数据（用于首次预览统计效果，可选导入） */
export function sampleTxs(bookId: string): DB['txs'] {
  const today = new Date();
  const out: DB['txs'] = [];
  const plan: [number, number, string, string, string][] = [
    // 距今天数, 金额(分), 分类, 账户, 备注
    [0, 2800, 'c_exp_0', 'acc_wechat', '午饭·麻辣烫'],
    [0, 600, 'c_exp_1', 'acc_alipay', '地铁'],
    [1, 4500, 'c_exp_2', 'acc_wechat', '日用品'],
    [2, 3000, 'c_exp_0', 'acc_wechat', '咖啡'],
    [3, 12800, 'c_exp_4', 'acc_alipay', '电影票'],
    [5, 260000, 'c_exp_3', 'acc_bank', '房租'],
    [6, 1800, 'c_exp_1', 'acc_wechat', '打车'],
    [8, 1280000, 'c_inc_0', 'acc_bank', '工资'],
    [9, 9900, 'c_exp_6', 'acc_alipay', '买书'],
  ];
  plan.forEach(([ago, amount, categoryId, accountId, note], i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
    if (d.getMonth() !== today.getMonth()) return; // 只落在本月
    out.push({
      id: `t_sample_${i}`,
      type: categoryId.startsWith('c_inc') ? 'income' : 'expense',
      amount,
      categoryId,
      accountId,
      bookId,
      note,
      date: toDateStr(d),
      createdAt: Date.now() - i * 1000,
      updatedAt: Date.now() - i * 1000,
    });
  });
  return out;
}
