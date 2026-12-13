import React, { createContext, useContext, useMemo, useState } from 'react';
import { RangeKey, today } from '../lib/range';

export type CustomRange = { start: string; end: string };

interface FilterState {
  rangeKey: RangeKey;
  custom: CustomRange;
  query: string;
  setRangeKey: (k: RangeKey) => void;
  setCustom: (c: CustomRange) => void;
  setQuery: (q: string) => void;
  reset: () => void;
}

const Ctx = createContext<FilterState | null>(null);

/** 明细页的筛选条件（时间范围 + 关键词）提升到全局，
 *  首页只显示摘要，具体设置放在「查历史账单」二级页里。 */
export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [rangeKey, setRangeKey] = useState<RangeKey>('thisMonth');
  const [custom, setCustom] = useState<CustomRange>({ start: today(), end: today() });
  const [query, setQuery] = useState('');

  const value = useMemo<FilterState>(
    () => ({
      rangeKey,
      custom,
      query,
      setRangeKey,
      setCustom,
      setQuery,
      reset: () => {
        setRangeKey('thisMonth');
        setQuery('');
      },
    }),
    [rangeKey, custom, query]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFilter(): FilterState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFilter 必须在 FilterProvider 内使用');
  return v;
}