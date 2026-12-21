import { useEffect, useRef, useState } from 'react';
import type { CoreStats } from '../types';
import { cn } from './ui';

interface BarConfig {
  key: keyof CoreStats;
  label: string;
  color: string;
  invertDelta?: boolean;
  warnWhen?: (value: number) => string | null;
}

const BARS: BarConfig[] = [
  { key: 'hunger', label: '饱腹', color: '#D9A04E', warnWhen: (v) => (v < 25 ? '偏饿' : null) },
  { key: 'health', label: '健康', color: '#C96A6A', warnWhen: (v) => (v < 30 ? '危急' : null) },
  { key: 'energy', label: '精力', color: '#6C92B0', warnWhen: (v) => (v < 20 ? '疲惫' : null) },
  { key: 'trust', label: '亲人度', color: '#6A9985' },
  { key: 'mood', label: '心情', color: '#DFB46C', warnWhen: (v) => (v < 25 ? '低落' : null) },
];

const HEAT_BAR: BarConfig = {
  key: 'enforcementHeat',
  label: '执法警戒',
  color: '#D46A7E',
  invertDelta: true,
  warnWhen: (v) => (v >= 65 ? '高危' : null),
};

export function StatBars({ stats, showHeat }: { stats: CoreStats; showHeat?: boolean }) {
  const rows = showHeat ? [...BARS, HEAT_BAR] : BARS;
  const prevRef = useRef<CoreStats>(stats);
  const [deltas, setDeltas] = useState<Partial<Record<keyof CoreStats, number>>>({});
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    const prev = prevRef.current;
    const nextDeltas: Partial<Record<keyof CoreStats, number>> = {};
    let changed = false;
    (Object.keys(stats) as (keyof CoreStats)[]).forEach((key) => {
      const diff = Math.round(stats[key]) - Math.round(prev[key]);
      if (diff !== 0) {
        nextDeltas[key] = diff;
        changed = true;
      }
    });
    prevRef.current = stats;
    if (!changed) return;
    setDeltas(nextDeltas);
    setPulseKey((k) => k + 1);
    const timer = setTimeout(() => setDeltas({}), 1800);
    return () => clearTimeout(timer);
  }, [stats]);

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3">
      {rows.map((row) => {
        const value = Math.round(stats[row.key]);
        const warning = row.warnWhen?.(value);
        const delta = deltas[row.key];
        const positiveDelta = delta !== undefined && (row.invertDelta ? delta < 0 : delta > 0);
        return (
          <div key={row.key}>
            <div className="mb-1.5 flex items-baseline justify-between gap-1.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-muted">{row.label}</span>
                {warning && (
                  <span className="font-mono text-[10px] tracking-wide text-danger">{warning}</span>
                )}
              </div>
              <div className="flex items-baseline gap-1">
                {delta !== undefined && delta !== 0 && (
                  <span
                    key={`${row.key}-${pulseKey}`}
                    aria-hidden="true"
                    className={cn(
                      'delta-pop tabular-nums font-mono text-[10px]',
                      positiveDelta ? 'text-gold' : 'text-danger',
                    )}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                )}
                <span className={cn('tabular-nums font-mono text-xs', warning ? 'text-danger' : 'text-foot')}>
                  {value}
                </span>
              </div>
            </div>
            <div
              role="progressbar"
              aria-label={row.label}
              aria-valuenow={value}
              aria-valuemin={0}
              aria-valuemax={100}
              className="relative h-[4px] overflow-hidden rounded-[2px] bg-well"
            >
              <div
                className="h-full rounded-[2px] transition-[width] duration-500 ease-out"
                style={{ width: `${Math.max(2, Math.min(100, value))}%`, backgroundColor: row.color }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-ink/50"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
