import { useEffect, useMemo, useState } from 'react';
import { cn } from './ui';

/**
 * 老式车站翻牌刻度盘：仅展示目的地文字，不包含任何版图或边界信息。
 * 落点字符会先快速翻动，再逐个停稳，配合下方的刻度尺形成「候车厅」质感。
 */

const FLAP_POOL = '京津沪渝冀晋辽吉黑苏浙皖闽赣鲁豫鄂湘粤桂琼川贵云藏陕甘青宁新港澳台东西南北中';

const SEPARATORS = new Set([' ', '·', '／', '/', '、']);

function randomGlyph(): string {
  return FLAP_POOL[Math.floor(Math.random() * FLAP_POOL.length)];
}

interface FlapBoardProps {
  text: string;
  className?: string;
  /** 是否显示下方刻度尺 */
  ruler?: boolean;
}

export function FlapBoard({ text, className, ruler = true }: FlapBoardProps) {
  const chars = useMemo(() => Array.from(text), [text]);
  const [shown, setShown] = useState<string[]>(() => chars.map((char) => (SEPARATORS.has(char) ? char : randomGlyph())));
  const [settled, setSettled] = useState<boolean[]>(() => chars.map(() => false));

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setShown(chars);
      setSettled(chars.map(() => true));
      return;
    }

    const startAt = Date.now();
    const durations = chars.map((char, index) => (SEPARATORS.has(char) ? 0 : 420 + index * 130));

    const timer = setInterval(() => {
      const elapsed = Date.now() - startAt;
      setShown(
        chars.map((char, index) => {
          if (SEPARATORS.has(char)) return char;
          return elapsed >= durations[index] ? char : randomGlyph();
        }),
      );
      setSettled(chars.map((char, index) => SEPARATORS.has(char) || elapsed >= durations[index]));
      if (chars.every((char, index) => SEPARATORS.has(char) || elapsed >= durations[index])) {
        clearInterval(timer);
      }
    }, 70);

    return () => clearInterval(timer);
  }, [chars]);

  return (
    <div className={cn('select-none', className)}>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`目的地 ${text}`}>
        {chars.map((char, index) =>
          SEPARATORS.has(char) ? (
            <span key={`sep-${index}`} className="w-2.5" />
          ) : (
            <span
              key={`tile-${index}`}
              className={cn(
                'relative flex h-11 w-8 items-center justify-center overflow-hidden rounded-[3px] border bg-well shadow-[inset_0_1px_0_rgba(237,231,220,0.05)] transition-colors sm:h-12 sm:w-9',
                settled[index] ? 'border-line-strong' : 'border-amber/50',
              )}
            >
              <i className="absolute inset-x-0 top-0 h-1/2 bg-white/[0.025]" aria-hidden="true" />
              <i className="absolute inset-x-0 top-1/2 h-px bg-ink/80" aria-hidden="true" />
              <span
                className={cn(
                  'relative font-serif text-lg leading-none sm:text-xl',
                  settled[index] ? 'text-gold' : 'text-muted',
                )}
              >
                {shown[index] ?? char}
              </span>
            </span>
          ),
        )}
      </div>

      {ruler && (
        <div className="mt-2.5">
          <div className="flex items-end justify-between" aria-hidden="true">
            {Array.from({ length: 29 }).map((_, index) => (
              <span
                key={`tick-${index}`}
                className={cn('w-px', index % 5 === 0 ? 'h-2 bg-line-strong' : 'h-1 bg-line')}
              />
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-foot">
            <span>起程</span>
            <span>落脚</span>
          </div>
        </div>
      )}
    </div>
  );
}
