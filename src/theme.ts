/**
 * 设计令牌：颜色 / 圆角 / 间距。
 * 浅色与深色两套，跟随系统。
 */

export type ThemeName = 'light' | 'dark';

export type Theme = {
  name: ThemeName;
  bg: string;
  card: string;
  cardAlt: string;
  text: string;
  textSub: string;
  textMuted: string;
  border: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  expense: string;
  income: string;
  warn: string;
  danger: string;
  overlay: string;
  keypad: string;
};

export const light: Theme = {
  name: 'light',
  bg: '#F5F6F7',
  card: '#FFFFFF',
  cardAlt: '#F2F3F5',
  text: '#1A1A1A',
  textSub: '#8A8F99',
  textMuted: '#B0B4BC',
  border: '#F0F1F3',
  primary: '#3D7EFF',
  primarySoft: '#EAF1FF',
  onPrimary: '#FFFFFF',
  expense: '#E8503A',
  income: '#2FB47C',
  warn: '#F0A030',
  danger: '#E8503A',
  overlay: 'rgba(20,20,20,0.35)',
  keypad: '#FFFFFF',
};

export const dark: Theme = {
  name: 'dark',
  bg: '#0E1014',
  card: '#171A21',
  cardAlt: '#21252F',
  text: '#F2F4F8',
  textSub: '#A6ADBD',
  textMuted: '#6E7686',
  border: '#262A34',
  primary: '#5B8CFF',
  primarySoft: '#1B2440',
  onPrimary: '#0B0D12',
  expense: '#FF6B7D',
  income: '#2ECC8F',
  warn: '#F0B25A',
  danger: '#FF6B6B',
  overlay: 'rgba(0,0,0,0.6)',
  keypad: '#12151B',
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const space = (n: number) => n * 4;

/** 分类可选色板 */
export const catPalette = [
  '#FF7A59',
  '#4C8DFF',
  '#B76BFF',
  '#F2A03D',
  '#FF5C8A',
  '#31C48D',
  '#6C7CFF',
  '#FF9EB5',
  '#22B8CF',
  '#8B5CF6',
  '#84CC16',
  '#98A2B3',
];
