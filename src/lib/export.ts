/** 导出：CSV 账单 + 报表长图（同一套节点既渲染 React 组件，也序列化成 SVG 供 Web 转 PNG）。 */
import { Platform } from 'react-native';
import { Tx } from '../types';
import { fmtYuan } from './format';

/* -------------------------------- CSV -------------------------------- */

const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export function buildCsv(
  txs: Tx[],
  catName: (id: string) => string,
  accName: (id: string) => string,
): string {
  const head = ['日期', '类型', '分类', '金额', '账户', '备注'].map(esc).join(',');
  const rows = [...txs]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt))
    .map((t) =>
      [
        t.date,
        t.type === 'expense' ? '支出' : '收入',
        catName(t.categoryId),
        (t.amount / 100).toFixed(2),
        accName(t.accountId),
        t.note ?? '',
      ]
        .map(esc)
        .join(','),
    );
  // BOM 让 Excel 正确识别 UTF-8
  return '\uFEFF' + [head, ...rows].join('\r\n');
}

/* ---------------------------- 文件落地 ---------------------------- */

function downloadWeb(filename: string, blob: Blob) {
  const g = globalThis as any;
  const url = g.URL.createObjectURL(blob);
  const a = g.document.createElement('a');
  a.href = url;
  a.download = filename;
  g.document.body.appendChild(a);
  a.click();
  g.document.body.removeChild(a);
  setTimeout(() => g.URL.revokeObjectURL(url), 2000);
}

async function shareNative(filename: string, content: string, mime: string, base64: boolean) {
  const FileSystem = await import('expo-file-system/legacy');
  const Sharing = await import('expo-sharing');
  const path = `${FileSystem.cacheDirectory}${filename}`;
  if (base64) {
    await FileSystem.writeAsStringAsync(path, content, { encoding: 'base64' });
  } else {
    await FileSystem.writeAsStringAsync(path, content);
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, { mimeType: mime, dialogTitle: filename });
  } else {
    throw new Error('当前设备不支持分享');
  }
}

/** 保存文本文件（CSV 等） */
export async function saveTextFile(filename: string, content: string, mime: string): Promise<void> {
  if (Platform.OS === 'web') {
    downloadWeb(filename, new Blob([content], { type: `${mime};charset=utf-8` }));
    return;
  }
  await shareNative(filename, content, mime, false);
}

/** 保存 base64 二进制（PNG 等） */
export async function saveBinaryFile(
  filename: string,
  base64: string,
  mime: string,
): Promise<void> {
  if (Platform.OS === 'web') {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    downloadWeb(filename, new Blob([bytes], { type: mime }));
    return;
  }
  await shareNative(filename, base64, mime, true);
}

/* ---------------------------- 报表节点 ---------------------------- */

export interface ReportData {
  bookName: string;
  rangeLabel: string;
  typeLabel: string;
  expense: number;
  income: number;
  balance: number;
  total: number;
  ring: { label: string; value: number; color: string }[];
  ranks: { name: string; value: number; ratio: number; color: string }[];
  series: { label: string; value: number; highlight?: boolean }[];
}

export type SvgNode =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill: string }
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      fill?: string;
      stroke?: string;
      sw?: number;
      dash?: string;
      offset?: number;
      rotate?: number;
      originCx?: number;
      originCy?: number;
    }
  | {
      kind: 'text';
      x: number;
      y: number;
      size: number;
      fill: string;
      anchor?: 'start' | 'middle' | 'end';
      weight?: '400' | '600' | '700';
      content: string;
    };

export interface ReportLayout {
  width: number;
  height: number;
  nodes: SvgNode[];
}

const W = 750;
const PAD = 48;
const CONTENT = W - PAD * 2;

const xesc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function fmtCompactSvg(v: number): string {
  const yuan = v / 100;
  if (yuan >= 10000) return `${(yuan / 10000).toFixed(1)}万`;
  if (yuan >= 1000) return `${(yuan / 1000).toFixed(1)}k`;
  return String(Math.round(yuan));
}

export function buildReportLayout(d: ReportData): ReportLayout {
  const cx = W / 2;
  const R = 108;
  const TH = 26;
  const ringCY = 282 + 22 + R;
  const nodes: SvgNode[] = [];

  /* 背景 */
  nodes.push({ kind: 'rect', x: 0, y: 0, w: W, h: 0, fill: '#FFFFFF' }); // h 稍后回填

  /* 标题 */
  nodes.push({ kind: 'text', x: PAD, y: 64, size: 30, fill: '#111111', weight: '700', content: '记一笔 · 账单报表' });
  nodes.push({
    kind: 'text',
    x: PAD,
    y: 100,
    size: 17,
    fill: '#8A8F98',
    content: `${d.bookName} · ${d.rangeLabel} · ${d.typeLabel}`,
  });

  /* 三列汇总 */
  nodes.push({ kind: 'rect', x: PAD, y: 126, w: CONTENT, h: 104, rx: 20, fill: '#F7F8FA' });
  nodes.push({ kind: 'text', x: 157, y: 166, size: 15, fill: '#8A8F98', anchor: 'middle', content: '支出' });
  nodes.push({ kind: 'text', x: 157, y: 204, size: 26, fill: '#E5484D', weight: '700', anchor: 'middle', content: fmtYuan(d.expense) });
  nodes.push({ kind: 'text', x: cx, y: 166, size: 15, fill: '#8A8F98', anchor: 'middle', content: '收入' });
  nodes.push({ kind: 'text', x: cx, y: 204, size: 26, fill: '#2F9E44', weight: '700', anchor: 'middle', content: fmtYuan(d.income) });
  nodes.push({ kind: 'text', x: 593, y: 166, size: 15, fill: '#8A8F98', anchor: 'middle', content: '结余' });
  nodes.push({
    kind: 'text',
    x: 593,
    y: 204,
    size: 26,
    fill: d.balance >= 0 ? '#111111' : '#E5484D',
    weight: '700',
    anchor: 'middle',
    content: fmtYuan(d.balance),
  });

  /* 环形图 */
  nodes.push({ kind: 'text', x: PAD, y: 282, size: 20, fill: '#111111', weight: '700', content: `${d.typeLabel}构成` });
  const visible = d.ring.filter((s) => s.value > 0);
  const gap = visible.length > 1 ? 2 : 0;
  const C = 2 * Math.PI * R;
  let acc = 0;
  for (const s of visible) {
    const frac = d.total > 0 ? s.value / d.total : 0;
    const len = Math.max(frac * C - gap, 0);
    nodes.push({
      kind: 'circle',
      cx,
      cy: ringCY,
      r: R,
      fill: 'none',
      stroke: s.color,
      sw: TH,
      dash: `${len.toFixed(2)} ${C.toFixed(2)}`,
      offset: -acc,
      rotate: -90,
      originCx: cx,
      originCy: ringCY,
    });
    acc += frac * C;
  }
  nodes.push({ kind: 'text', x: cx, y: ringCY - 14, size: 14, fill: '#8A8F98', anchor: 'middle', content: '合计' });
  nodes.push({ kind: 'text', x: cx, y: ringCY + 14, size: 22, fill: '#111111', weight: '700', anchor: 'middle', content: fmtYuan(d.total) });

  /* 分类排行 */
  const rankStart = 610;
  nodes.push({ kind: 'text', x: PAD, y: rankStart - 44, size: 20, fill: '#111111', weight: '700', content: '分类排行' });
  d.ranks.forEach((r, i) => {
    const y = rankStart + i * 56;
    const nameW = r.name.length * 19;
    nodes.push({ kind: 'text', x: PAD, y, size: 19, fill: '#222222', content: r.name });
    nodes.push({ kind: 'text', x: PAD + nameW + 8, y, size: 14, fill: '#999999', content: `${Math.round(r.ratio * 100)}%` });
    nodes.push({ kind: 'text', x: W - PAD, y, size: 19, fill: '#222222', weight: '600', anchor: 'end', content: fmtYuan(r.value) });
    nodes.push({ kind: 'rect', x: PAD, y: y + 14, w: CONTENT, h: 7, rx: 3.5, fill: '#F0F1F3' });
    nodes.push({ kind: 'rect', x: PAD, y: y + 14, w: Math.max(r.ratio * CONTENT, 4), h: 7, rx: 3.5, fill: r.color });
  });

  /* 近 6 个月柱状 */
  const barTitleY = rankStart + d.ranks.length * 56 + 26;
  const barTop = barTitleY + 26;
  const barH = 170;
  nodes.push({ kind: 'text', x: PAD, y: barTitleY, size: 20, fill: '#111111', weight: '700', content: '近 6 个月' });
  const n = Math.max(d.series.length, 1);
  const slot = CONTENT / n;
  const bw = Math.min(slot * 0.5, 46);
  const maxV = Math.max(...d.series.map((s) => s.value), 1);
  d.series.forEach((s, i) => {
    const h = Math.max((s.value / maxV) * barH, s.value > 0 ? 6 : 3);
    const x = PAD + i * slot + (slot - bw) / 2;
    const y = barTop + barH - h;
    if (s.value > 0) {
      nodes.push({
        kind: 'text',
        x: x + bw / 2,
        y: y - 8,
        size: 13,
        fill: '#999999',
        anchor: 'middle',
        content: fmtCompactSvg(s.value),
      });
    }
    nodes.push({ kind: 'rect', x, y, w: bw, h, rx: 8, fill: s.highlight ? '#4F8EF7' : '#E4E6EB' });
    nodes.push({ kind: 'text', x: x + bw / 2, y: barTop + barH + 24, size: 14, fill: '#999999', anchor: 'middle', content: s.label });
  });

  const footerY = barTop + barH + 34 + 40;
  nodes.push({ kind: 'text', x: cx, y: footerY, size: 13, fill: '#B0B4BB', anchor: 'middle', content: `由「记一笔」生成 · ${d.bookName}` });

  const height = footerY + 36;
  // 回填背景高度
  (nodes[0] as { h: number }).h = height;
  return { width: W, height, nodes };
}

/* --------------------------- 序列化（Web 用） --------------------------- */

function serializeNode(n: SvgNode): string {
  if (n.kind === 'rect') {
    return `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}"${n.rx ? ` rx="${n.rx}"` : ''} fill="${n.fill}"/>`;
  }
  if (n.kind === 'circle') {
    const a = [`cx="${n.cx}"`, `cy="${n.cy}"`, `r="${n.r}"`, `fill="${n.fill ?? 'none'}"`];
    if (n.stroke) a.push(`stroke="${n.stroke}"`);
    if (n.sw) a.push(`stroke-width="${n.sw}"`);
    if (n.dash) a.push(`stroke-dasharray="${n.dash}"`);
    if (n.offset !== undefined) a.push(`stroke-dashoffset="${n.offset}"`);
    if (n.rotate !== undefined) {
      a.push(`transform="rotate(${n.rotate} ${n.originCx ?? n.cx} ${n.originCy ?? n.cy})"`);
    }
    return `<circle ${a.join(' ')}/>`;
  }
  const a = [`x="${n.x}"`, `y="${n.y}"`, `font-size="${n.size}"`, `fill="${n.fill}"`];
  if (n.anchor) a.push(`text-anchor="${n.anchor}"`);
  if (n.weight) a.push(`font-weight="${n.weight}"`);
  return `<text ${a.join(' ')}>${xesc(n.content)}</text>`;
}

export function serializeSvg(layout: ReportLayout): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}">${layout.nodes
    .map(serializeNode)
    .join('')}</svg>`;
}

/* --------------------------- Web: SVG → PNG --------------------------- */

export async function svgToPngBase64Web(svg: string, w: number, h: number): Promise<string> {
  const g = globalThis as any;
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = g.URL.createObjectURL(blob);
  const img = new g.Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('SVG 渲染失败'));
    img.src = url;
  });
  const canvas = g.document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  g.URL.revokeObjectURL(url);
  return canvas.toDataURL('image/png').split(',')[1];
}

export const REPORT_WIDTH = W;
