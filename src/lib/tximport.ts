/**
 * 把「账单文本」解析成可以合并进账本的交易行。
 *
 * 支持三种来源：
 *  1. 本应用导出的 CSV（表头：日期,类型,分类,金额(元),账户,账本,备注）
 *  2. 其他记账 App 导出的 CSV / TSV（靠表头关键字猜列）
 *  3. 手打或从聊天记录里复制的纯文本，一行一笔
 *
 * 设计原则：宁可报「第几行看不懂」，也不要把错的行悄悄写进账本。
 */

import type { TxType } from '../types';

export interface ImportRow {
  /** 原始行号，用于提示 */
  line: number;
  /** YYYY-MM-DD */
  date: string;
  type: TxType;
  /** 金额（分，正数） */
  amount: number;
  category: string;
  account: string;
  book: string;
  note: string;
}

export interface ImportParse {
  rows: ImportRow[];
  /** 看不懂的行：`第 3 行：金额「abc」不是数字` */
  errors: string[];
}

const TYPE_KEYS: Record<string, TxType> = {
  支出: 'expense',
  花费: 'expense',
  出账: 'expense',
  收入: 'income',
  进账: 'income',
  入账: 'income',
  expense: 'expense',
  income: 'income',
};

type ColKey = 'date' | 'type' | 'category' | 'amount' | 'account' | 'book' | 'note';

const HEADER_MAP: [RegExp, ColKey][] = [
  [/日期|时间|date|time/i, 'date'],
  [/类型|收支|方向|type/i, 'type'],
  [/分类|类别|category/i, 'category'],
  [/金额|钱|amount|money/i, 'amount'],
  [/账户|账号|account/i, 'account'],
  [/账本|book/i, 'book'],
  [/备注|说明|摘要|note|remark|memo/i, 'note'],
];

/** 按表头名分配列号；认不出的列返回 -1 */
function mapHeader(cells: string[]): Partial<Record<ColKey, number>> {
  const map: Partial<Record<ColKey, number>> = {};
  cells.forEach((raw, i) => {
    const c = raw.trim().replace(/^["']|["']$/g, '');
    for (const [re, key] of HEADER_MAP) {
      if (map[key] === undefined && re.test(c)) {
        map[key] = i;
        return;
      }
    }
  });
  return map;
}

/** 按引号规则切分一行 CSV（支持 "" 转义） */
function splitCsv(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cur += ch;
      }
      continue;
    }
    if (ch === '"') {
      quoted = true;
    } else if (ch === sep) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function detectSep(line: string): string {
  const counts: [string, number][] = [
    [',', (line.match(/,/g) ?? []).length],
    ['\t', (line.match(/\t/g) ?? []).length],
    [';', (line.match(/;/g) ?? []).length],
    ['|', (line.match(/\|/g) ?? []).length],
  ];
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 把各种日期写法归一成 YYYY-MM-DD；认不出返回 null */
export function normalizeDate(raw: string, defaultYear: number): string | null {
  const s = raw.trim().replace(/[年月]/g, '-').replace(/[日号]/g, '').replace(/[./\\]/g, '-');
  // 2026-12-01 / 2026-12-01 12:30:00
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) {
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      return `${m[1]}-${pad(mo)}-${pad(d)}`;
    }
    return null;
  }
  // 12-01 / 12-1（用当年）
  m = /^(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) {
    const mo = Number(m[1]);
    const d = Number(m[2]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      return `${defaultYear}-${pad(mo)}-${pad(d)}`;
    }
  }
  return null;
}

/** 「¥1,234.50」「1234.5元」「-35.50」→ 分 */
export function normalizeAmount(raw: string): number | null {
  const s = raw
    .trim()
    .replace(/[¥￥$,，\s]/g, '')
    .replace(/元$/, '')
    .replace(/^\+/, '');
  if (!s) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.abs(n) * 100);
}

function cell(cells: string[], idx: number | undefined): string {
  if (idx === undefined) return '';
  return (cells[idx] ?? '').trim();
}

/**
 * 主解析入口。
 * @param raw 账单全文
 * @param defaultYear 只有「月-日」时补的年份，一般传当前年
 */
export function parseBillText(raw: string, defaultYear: number): ImportParse {
  const rows: ImportRow[] = [];
  const errors: string[] = [];

  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');

  let sep = ',';
  let headerMap: Partial<Record<ColKey, number>> | null = null;
  let headerSeen = false;

  lines.forEach((rawLine, i) => {
    const line = rawLine.trim();
    if (!line) return;
    // 注释行
    if (line.startsWith('#')) return;

    if (sep === ',' && !headerSeen) sep = detectSep(line);
    const cells = splitCsv(line, sep);

    if (!headerSeen) {
      const guess = mapHeader(cells);
      // 至少认出日期或金额，才当成表头
      if (guess.date !== undefined || guess.amount !== undefined) {
        headerMap = guess;
        headerSeen = true;
        return;
      }
    }

    const get = (key: ColKey): string => {
      if (headerMap) return cell(cells, headerMap[key]);
      // 无表头：按导出顺序 日期,类型,分类,金额,账户,账本,备注
      const fallback: Record<ColKey, number> = {
        date: 0,
        type: 1,
        category: 2,
        amount: 3,
        account: 4,
        book: 5,
        note: 6,
      };
      return cell(cells, fallback[key]);
    };

    const lineNo = i + 1;

    const date = normalizeDate(get('date'), defaultYear);
    if (!date) {
      errors.push(`第 ${lineNo} 行：日期「${get('date')}」认不出来`);
      return;
    }

    const amount = normalizeAmount(get('amount'));
    if (amount === null || amount <= 0) {
      errors.push(`第 ${lineNo} 行：金额「${get('amount')}」不是正数`);
      return;
    }

    const typeRaw = get('type').trim();
    const type: TxType =
      TYPE_KEYS[typeRaw] ?? TYPE_KEYS[typeRaw.toLowerCase()] ?? 'expense';

    rows.push({
      line: lineNo,
      date,
      type,
      amount,
      category: get('category'),
      account: get('account'),
      book: get('book'),
      note: get('note'),
    });
  });

  return { rows, errors };
}