/** 数据模型。金额一律以「分」为单位的整数存储，避免浮点误差。 */

export type TxType = 'expense' | 'income';

export interface Book {
  id: string;
  name: string;
  emoji: string;
  createdAt: number;
}

export interface Account {
  id: string;
  name: string;
  emoji: string;
  /** 期初余额（分），可为负 */
  initialBalance: number;
  sort: number;
  archived?: boolean;
  /** 资产 / 负债。信用卡、贷款记负债；缺省算资产 */
  group?: AccountGroup;
}

export type AccountGroup = 'asset' | 'liability';

export interface Category {
  id: string;
  name: string;
  emoji: string;
  color: string;
  type: TxType;
  sort: number;
  archived?: boolean;
}

export interface Tx {
  id: string;
  type: TxType;
  /** 金额（分，正数；方向由 type 决定） */
  amount: number;
  categoryId: string;
  accountId: string;
  bookId: string;
  note: string;
  /** YYYY-MM-DD */
  date: string;
  createdAt: number;
  updatedAt: number;
  /** 由周期账单自动生成时记录来源 */
  recurringId?: string;
  /** 标签，例如 #报销 #待还 */
  tags?: string[];
}

/** 账户之间的转账：不算收支，只改两个账户的余额 */
export interface Transfer {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  note: string;
  bookId: string;
  createdAt: number;
}

/** 借出 / 借入。lend = 别人欠我；borrow = 我欠别人 */
export interface Debt {
  id: string;
  type: 'lend' | 'borrow';
  /** 对方名字 */
  person: string;
  amount: number;
  date: string;
  note: string;
  bookId: string;
  settled: boolean;
  settledDate?: string;
  createdAt: number;
}

/** 月度预算；categoryId 为空表示该账本的总预算 */
export interface Budget {
  id: string;
  bookId: string;
  categoryId?: string;
  amount: number;
}

/** 每月固定账单，按月自动补记 */
export interface Recurring {
  id: string;
  type: TxType;
  amount: number;
  categoryId: string;
  accountId: string;
  bookId: string;
  note: string;
  /** 每月几号（1-31，遇小月取月末） */
  day: number;
  /** 生效起始月 YYYY-MM */
  startMonth: string;
  /** 最近一次自动记账的月份 YYYY-MM */
  lastRunMonth?: string;
  enabled: boolean;
  createdAt: number;
}

export interface Settings {
  activeBookId: string;
  /** 应用锁：4 位数字 PIN。仅存在本机，不做加密 */
  lockPin?: string;
  lockEnabled?: boolean;
  /** 记账保存后不关闭页面，方便连着记几笔 */
  continuous?: boolean;
}

export interface DB {
  version: number;
  books: Book[];
  accounts: Account[];
  categories: Category[];
  txs: Tx[];
  transfers: Transfer[];
  debts: Debt[];
  budgets: Budget[];
  recurrings: Recurring[];
  settings: Settings;
}
