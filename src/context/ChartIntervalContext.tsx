import { useState, useCallback } from 'react';

export type ChartInterval = 'D' | 'W' | 'M';

const STORAGE_KEY = 'finverse-chart-interval';

const VALID: ChartInterval[] = ['D', 'W', 'M'];

export function useChartInterval() {
  const [interval, setIntervalState] = useState<ChartInterval>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'W' || saved === 'M' || saved === 'D' ? (saved as ChartInterval) : 'D';
  });

  const setInterval = useCallback((i: ChartInterval) => {
    setIntervalState(i);
    localStorage.setItem(STORAGE_KEY, i);
  }, []);

  return { interval, setInterval };
}
