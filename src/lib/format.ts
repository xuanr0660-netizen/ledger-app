/** 金额、ID 与 CSV 工具 */

/** 分 → 带千分位的字符串，不含货币符号。例如 123456 → "1,234.56" */
export function fmtYuan(cents: number, opts: { sign?: boolean; decimals?: number } = {}): string {
  const decimals = opts.decimals ?? 2;
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const yuan = Math.floor(abs / 100);
  const frac = abs % 100;
  const y = yuan.toLocaleString('en-US');
  let out = decimals === 0 ? y : `${y}.${String(frac).padStart(2, '0')}`;
  if (neg) out = `-${out}`;
  else if (opts.sign) out = `+${out}`;
  return out;
}

/** 分 → 紧凑展示：超过 1 万显示 1.2万 */
export function fmtCompact(cents: number): string {
  const abs = Math.abs(cents);
  if (abs >= 10000000000) return `${(cents / 10000000000).toFixed(1)}亿`;
  if (abs >= 1000000) return `${(cents / 1000000).toFixed(1)}万`;
  return fmtYuan(cents, { decimals: 2 });
}

/**
 * 分 → 坐标轴 / 柱状图用的极短标签。
 * 刻意把最坏输出控制在 6 个字符以内（万亿档），否则 12 根柱子每根只有 ~28px，必被截成省略号。
 * 1e12 元 = 1 万亿 = 1e14 分。
 */
export function fmtShort(cents: number): string {
  const abs = Math.abs(cents);
  if (abs >= 100000000000000000) return `${Math.round(cents / 1000000000000000)}亿亿`;
  if (abs >= 10000000000000000) return `${(cents / 1000000000000000).toFixed(0)}亿亿`;
  if (abs >= 1000000000000000) return `${(cents / 1000000000000000).toFixed(1)}亿亿`;
  if (abs >= 100000000000000) return `${(cents / 100000000000000).toFixed(0)}万亿`;
  if (abs >= 10000000000000) return `${(cents / 10000000000000).toFixed(1)}万亿`;
  if (abs >= 1000000000000) return `${Math.round(cents / 10000000000)}亿`;
  if (abs >= 10000000000) return `${(cents / 10000000000).toFixed(1)}亿`;
  if (abs >= 100000000) return `${Math.round(cents / 1000000)}万`;
  if (abs >= 1000000) return `${(cents / 1000000).toFixed(1)}万`;
  return String(Math.round(cents / 100));
}

/**
 * 分 → 日历格子用的短金额。
 * 一万以下保留一位小数（35.50 → 35.5），整数不带小数点；一万以上走万 / 亿。
 */
export function fmtCell(cents: number): string {
  const abs = Math.abs(cents);
  if (abs >= 10000000000) return `${(cents / 10000000000).toFixed(1)}亿`;
  if (abs >= 100000000) return `${Math.round(cents / 1000000)}万`;
  if (abs >= 1000000) return `${(cents / 1000000).toFixed(1)}万`;
  const yuan = cents / 100;
  if (Number.isInteger(yuan)) return String(yuan);
  const one = yuan.toFixed(1);
  return one.endsWith('.0') ? String(Math.round(yuan)) : one;
}

/** 输入框文本 → 分。非法输入返回 0 */
export function parseAmountToCents(input: string): number {
  const clean = input.replace(/[^\d.]/g, '');
  if (!clean) return 0;
  const [intPart, fracPart = ''] = clean.split('.');
  const int = parseInt(intPart || '0', 10);
  const frac = parseInt((fracPart + '00').slice(0, 2), 10);
  if (!Number.isFinite(int) || !Number.isFinite(frac)) return 0;
  return int * 100 + frac;
}

/** 分 → 键盘输入态字符串，例如 12300 → "123"（无多余小数） */
export function centsToInput(cents: number): string {
  if (!cents) return '';
  const yuan = Math.floor(cents / 100);
  const frac = cents % 100;
  if (frac === 0) return String(yuan);
  return `${yuan}.${frac % 10 === 0 ? String(frac / 10) : String(frac).padStart(2, '0')}`;
}

let seq = 0;
export function genId(prefix = 'id'): string {
  seq = (seq + 1) % 100000;
  return `${prefix}_${Date.now().toString(36)}${seq.toString(36).padStart(3, '0')}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/* ---------------------------------- CSV ---------------------------------- */

function csvCell(v: unknown): string {
  const s = v == null ? '' : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCSV(rows: (string | number)[][]): string {
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

/** 解析 CSV，支持引号包裹、转义双引号与 \r\n */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cur);
      cur = '';
    } else if (ch === '\n') {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else if (ch === '\r') {
      // 忽略，等 \n
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
