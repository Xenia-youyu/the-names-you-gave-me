import { useEffect, useMemo, useState } from 'react';
import type { GameState } from '../types';
import { getBreed } from '../data/breeds';
import { buildSlideshowFrames } from '../engine';
import { lookFromFlags } from '../renderer/pixel';
import { PetCanvas } from './PetCanvas';
import { Button, SectionLabel, cn } from './ui';

export function Slideshow({ state, onFinish }: { state: GameState; onFinish: () => void }) {
  const frames = useMemo(() => buildSlideshowFrames(state), [state]);
  const [index, setIndex] = useState(0);
  const breed = getBreed(state.breedId);
  const frame = frames[Math.min(index, frames.length - 1)];
  const last = index >= frames.length - 1;

  const advance = () => {
    if (last) {
      onFinish();
    } else {
      setIndex((value) => value + 1);
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowRight') return;
      if (last) {
        onFinish();
      } else {
        setIndex((value) => value + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [last, onFinish]);

  return (
    <div className="atmosphere-night flex min-h-[100dvh] flex-col items-center justify-center px-6 pb-16 pt-8">
      <div className="flex items-center gap-3">
        <SectionLabel>像素回顾走马灯</SectionLabel>
        <span className="tabular-nums font-mono text-[11px] text-foot">
          0{index + 1} / 0{frames.length}
        </span>
      </div>

      <div className="breathe mt-8 rounded-lg border border-line bg-card p-3">
        <PetCanvas
          breed={breed}
          width={110}
          scale={10}
          look={{ ...lookFromFlags(state.flags), whiteBeard: state.flags.finishedIndoor }}
        />
      </div>

      <div key={index} className="fade-up mt-8 w-full max-w-md border-y border-line py-6 text-center">
        <p className="font-serif text-sm tracking-[0.26em] text-amber">{frame?.title}</p>
        <p className="mt-4 font-serif text-lg leading-9 text-fg/95">{frame?.text}</p>
      </div>

      <div className="mt-7 flex items-center gap-2" aria-hidden="true">
        {frames.map((item, dotIndex) => (
          <span
            key={item.title + dotIndex}
            className={cn(
              'h-1.5 rounded-full transition-all',
              dotIndex === index ? 'w-6 bg-amber' : dotIndex < index ? 'w-2 bg-gold/60' : 'w-1.5 bg-line-strong',
            )}
          />
        ))}
      </div>

      <Button className="mt-8 w-full max-w-xs" autoFocus onClick={advance}>
        {last ? '查看生命档案' : '下一幕'}
      </Button>

      {last && state.death && (
        <p className="mt-5 max-w-sm text-center font-mono text-xs leading-6 text-foot">
          {state.death.cause} · 享年 {Math.floor(state.death.ageMonths / 12)} 岁 {state.death.ageMonths % 12} 个月
        </p>
      )}
    </div>
  );
}
