import { Account, DB } from '../types';

export type AccountRow = {
  account: Account;
  /** 当前余额（分）：期初 + 收入 - 支出 + 转入 - 转出 */
  balance: number;
};

/**
 * 每个账户的实时余额。
 * 账户是全局的（不按账本隔离），账本只用来给记录分组。
 */
export function accountBalances(db: DB): AccountRow[] {
  const map = new Map<string, number>();
  db.accounts.forEach((a) => map.set(a.id, a.initialBalance));
  const bump = (id: string, delta: number) => map.set(id, (map.get(id) ?? 0) + delta);

  db.txs.forEach((t) => bump(t.accountId, t.type === 'income' ? t.amount : -t.amount));
  db.transfers.forEach((tr) => {
    bump(tr.fromId, -tr.amount);
    bump(tr.toId, tr.amount);
  });

  return db.accounts.map((a) => ({ account: a, balance: map.get(a.id) ?? 0 }));
}

export type Summary = {
  /** 资产合计（分） */
  assets: number;
  /** 负债合计（分，正数） */
  liabilities: number;
  /** 净资产 = 资产 - 负债 */
  net: number;
  /** 别人欠我的（借出未收回） */
  receivable: number;
  /** 我欠别人的（借入未还清） */
  payable: number;
};

export function summaryOf(db: DB): Summary {
  let assets = 0;
  let liabilities = 0;
  accountBalances(db)
    .filter((r) => !r.account.archived)
    .forEach(({ account, balance }) => {
      // 负债类账户（信用卡、贷款）余额记作欠款
      if (account.group === 'liability') liabilities += Math.abs(balance);
      else assets += balance;
    });

  let receivable = 0;
  let payable = 0;
  db.debts
    .filter((d) => !d.settled)
    .forEach((d) => {
      if (d.type === 'lend') receivable += d.amount;
      else payable += d.amount;
    });

  return { assets, liabilities, net: assets - liabilities, receivable, payable };
}

/** 某个账户在某月的转入转出（用于账户详情） */
export function transfersOfAccount(db: DB, accountId: string) {
  return db.transfers.filter((t) => t.fromId === accountId || t.toId === accountId);
}