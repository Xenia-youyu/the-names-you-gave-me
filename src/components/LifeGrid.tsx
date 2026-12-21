import type { MonthRecord } from '../types';
import { cn } from './ui';

function moodColor(mood: number): string {
  if (mood >= 80) return '#DFB46C';
  if (mood >= 60) return '#B89045';
  if (mood >= 40) return '#7E7265';
  if (mood >= 20) return '#575B61';
  return '#36332E';
}

interface LifeGridProps {
  months: MonthRecord[];
  cell?: number;
  className?: string;
}

/** 按月着色的生命网格：家养岁月带暖金边框 */
export function LifeGrid({ months, cell = 9, className }: LifeGridProps) {
  return (
    <div className={cn('flex flex-wrap gap-[3px]', className)}>
      {months.map((month, index) => (
        <div
          key={`${month.ageMonths}-${index}`}
          title={`${month.ageMonths} 月龄 · ${month.note}`}
          style={{
            width: cell,
            height: cell,
            backgroundColor: month.phase === 'indoor' ? '#383022' : moodColor(month.mood),
            boxShadow: month.phase === 'indoor' ? 'inset 0 0 0 1px #DFB46C' : undefined,
          }}
          className="rounded-[2px]"
        />
      ))}
      {months.length === 0 && <span className="text-xs text-foot">还没有走过任何一个月。</span>}
    </div>
  );
}

export function LifeGridLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-foot">
      <span className="flex items-center gap-1.5">
        <i className="inline-block h-2 w-2 rounded-[2px]" style={{ background: '#DFB46C' }} aria-hidden="true" />
        心情明亮
      </span>
      <span className="flex items-center gap-1.5">
        <i className="inline-block h-2 w-2 rounded-[2px]" style={{ background: '#575B61' }} aria-hidden="true" />
        低落
      </span>
      <span className="flex items-center gap-1.5">
        <i className="inline-block h-2 w-2 rounded-[2px] bg-[#383022] ring-1 ring-inset ring-gold" aria-hidden="true" />
        家养岁月
      </span>
    </div>
  );
}
