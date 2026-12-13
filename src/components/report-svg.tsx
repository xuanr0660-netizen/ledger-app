import React, { forwardRef } from 'react';
import Svg, { Circle, Rect, Text as SvgText } from 'react-native-svg';
import { ReportLayout, SvgNode } from '../lib/export';

function renderNode(n: SvgNode, key: number) {
  if (n.kind === 'rect') {
    return <Rect key={key} x={n.x} y={n.y} width={n.w} height={n.h} rx={n.rx} fill={n.fill} />;
  }
  if (n.kind === 'circle') {
    const dash = n.dash ? n.dash.split(' ').map((v) => Number(v)) : undefined;
    return (
      <Circle
        key={key}
        cx={n.cx}
        cy={n.cy}
        r={n.r}
        fill={n.fill ?? 'none'}
        stroke={n.stroke}
        strokeWidth={n.sw}
        strokeDasharray={dash}
        strokeDashoffset={n.offset}
        rotation={n.rotate}
        origin={`${n.originCx ?? n.cx}, ${n.originCy ?? n.cy}`}
      />
    );
  }
  return (
    <SvgText
      key={key}
      x={n.x}
      y={n.y}
      fontSize={n.size}
      fill={n.fill}
      textAnchor={(n.anchor ?? 'start') as any}
      fontWeight={n.weight ?? '400'}
    >
      {n.content}
    </SvgText>
  );
}

/** 报表 SVG 组件：与 Web 端 serializeSvg 共用同一份节点数据；ref 暴露 toDataURL 供原生导出 PNG。 */
export const ReportSvg = forwardRef<any, { layout: ReportLayout }>(({ layout }, ref) => (
  <Svg
    ref={ref}
    width={layout.width}
    height={layout.height}
    viewBox={`0 0 ${layout.width} ${layout.height}`}
  >
    {layout.nodes.map((n, i) => renderNode(n, i))}
  </Svg>
));

ReportSvg.displayName = 'ReportSvg';