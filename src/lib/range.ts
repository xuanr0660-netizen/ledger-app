/** 时间范围筛选：把「一个月一个月翻」换成一次性选区间。 */
import { currentMonth, monthEndDate, toDateStr } from './date';

export type RangeKey = 'thisMonth' | 'lastMonth' | 'last3' | 'thisYear' | 'all' | 'custom';

export interface DateRange {
  key: RangeKey;
  start: string; // YYYY-MM-DD（含）
  end: string; // YYYY-MM-DD（含）
  label: string;
}

export const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'thisMonth', label: '本月' },
  { key: 'lastMonth', label: '上月' },
  { key: 'last3', label: '近3月' },
  { key: 'thisYear', label: '今年' },
  { key: 'all', label: '全部' },
  { key: 'custom', label: '自定义' },
];

const MIN = '0000-01-01';
const MAX = '9999-12-31';

/** 把 key（+自定义区间）解析成具体的起止日期 */
export function resolveRange(
  key: RangeKey,
  custom?: { start: string; end: string },
): DateRange {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const thisMonth = currentMonth();

  switch (key) {
    case 'thisMonth':
      return { key, start: `${thisMonth}-01`, end: monthEndDate(thisMonth), label: '本月' };
    case 'lastMonth': {
      const prev = shiftMonthKey(thisMonth, -1);
      return { key, start: `${prev}-01`, end: monthEndDate(prev), label: '上月' };
    }
    case 'last3': {
      const from = shiftMonthKey(thisMonth, -2);
      return { key, start: `${from}-01`, end: monthEndDate(thisMonth), label: '近3月' };
    }
    case 'thisYear':
      return { key, start: `${y}-01-01`, end: `${y}-12-31`, label: `${y}年` };
    case 'all':
      return { key, start: MIN, end: MAX, label: '全部' };
    case 'custom':
      if (custom && custom.start && custom.end) {
        const s = custom.start <= custom.end ? custom.start : custom.end;
        const e = custom.start <= custom.end ? custom.end : custom.start;
        return { key, start: s, end: e, label: `${shortDate(s)} - ${shortDate(e)}` };
      }
      return { key, start: `${thisMonth}-01`, end: monthEndDate(thisMonth), label: '自定义' };
    default:
      return { key: 'all', start: MIN, end: MAX, label: '全部' };
  }
}

function shiftMonthKey(monthKey: string, n: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** 2026-12-01 → 12/01 */
export function shortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${Number(m)}/${Number(d)}`;
}

export function inRange(dateStr: string, range: DateRange): boolean {
  return dateStr >= range.start && dateStr <= range.end;
}

export function today(): string {
  return toDateStr();
}