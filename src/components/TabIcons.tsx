import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

type IconProps = { color: string; size?: number };

/** 换月箭头 */
export function ChevronIcon({ color, size = 16, dir = 'left' }: IconProps & { dir?: 'left' | 'right' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={dir === 'left' ? 'M14.6 5.4 L8 12 L14.6 18.6' : 'M9.4 5.4 L16 12 L9.4 18.6'}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** 明细：账本 / 列表 */
export function ListIcon({ color, size = 23 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3.6" y="4.2" width="16.8" height="15.6" rx="3.4" stroke={color} strokeWidth="1.8" />
      <Line x1="7.4" y1="9" x2="16.6" y2="9" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Line x1="7.4" y1="12.4" x2="16.6" y2="12.4" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Line x1="7.4" y1="15.8" x2="12.6" y2="15.8" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  );
}

/** 统计：柱状图 */
export function ChartIcon({ color, size = 23 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="3.4" y1="20" x2="20.6" y2="20" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Rect x="5" y="11.4" width="3.8" height="6.6" rx="1.4" fill={color} />
      <Rect x="10.1" y="6.6" width="3.8" height="11.4" rx="1.4" fill={color} />
      <Rect x="15.2" y="13.6" width="3.8" height="4.4" rx="1.4" fill={color} />
    </Svg>
  );
}

/** 设置：滑块 */
export function SlidersIcon({ color, size = 23 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="3.6" y1="7" x2="20.4" y2="7" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Circle cx="15.2" cy="7" r="2.6" fill={color} />
      <Line x1="3.6" y1="12" x2="20.4" y2="12" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Circle cx="8.8" cy="12" r="2.6" fill={color} />
      <Line x1="3.6" y1="17" x2="20.4" y2="17" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <Circle cx="16" cy="17" r="2.6" fill={color} />
    </Svg>
  );
}