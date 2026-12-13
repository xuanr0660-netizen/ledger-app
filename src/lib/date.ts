/** 日期工具。对外日期字符串统一 YYYY-MM-DD，月份 YYYY-MM。 */

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

/** 本地时区的 YYYY-MM-DD */
export function toDateStr(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** 本地时区的 YYYY-MM */
export function toMonthKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function currentMonth(): string {
  return toMonthKey(new Date());
}

export function monthOf(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(year, month1, 0).getDate();
}

/** 月份加减，n 可为负 */
export function shiftMonth(monthKey: string, n: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return toMonthKey(d);
}

export function monthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return `${y}年${Number(m)}月`;
}

export function monthLabelShort(monthKey: string): string {
  const [, m] = monthKey.split('-');
  return `${Number(m)}月`;
}

/** 12月13日 周六 */
export function dateLabel(dateStr: string): string {
  const d = parseDate(dateStr);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}`;
}

export function weekdayLabel(dateStr: string): string {
  return WEEK[parseDate(dateStr).getDay()];
}

/** 今天 / 昨天 / 前天，否则返回空 */
export function relativeDayLabel(dateStr: string): string {
  const today = toDateStr();
  if (dateStr === today) return '今天';
  const t = parseDate(today);
  const y = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1);
  if (dateStr === toDateStr(y)) return '昨天';
  const b = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 2);
  if (dateStr === toDateStr(b)) return '前天';
  return '';
}

/** 某月最后一天对应的日期串 */
export function monthEndDate(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${y}-${pad2(m)}-${pad2(daysInMonth(y, m))}`;
}

/** 生成某月日历网格（含前后补位），返回按周排列的日期串 */
export function monthGrid(monthKey: string): { date: string; inMonth: boolean }[] {
  const [y, m] = monthKey.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = first.getDay(); // 周日开头
  const total = daysInMonth(y, m);
  const cells: { date: string; inMonth: boolean }[] = [];
  for (let i = lead; i > 0; i--) {
    const d = new Date(y, m - 1, 1 - i);
    cells.push({ date: toDateStr(d), inMonth: false });
  }
  for (let i = 1; i <= total; i++) {
    cells.push({ date: `${y}-${pad2(m)}-${pad2(i)}`, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = parseDate(cells[cells.length - 1].date);
    cells.push({
      date: toDateStr(new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1)),
      inMonth: false,
    });
  }
  return cells;
}

/** 最近 n 个月（升序，含当月） */
export function recentMonths(n: number, endMonth = currentMonth()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(shiftMonth(endMonth, -i));
  return out;
}

export { WEEK };