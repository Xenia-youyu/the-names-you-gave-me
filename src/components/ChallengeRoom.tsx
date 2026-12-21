import type { ChallengeMap } from '../types';
import { ACHIEVEMENTS } from '../data/achievements';
import { CHALLENGES } from '../data/challenges';
import { Button, SectionLabel, cn } from './ui';

const GLYPHS: Record<string, string> = {
  spring: '春',
  snow: '雪',
  shield: '盾',
  names: '名',
  campus: '校',
  factory: '厂',
  crown: '王',
  truck: '车',
  door: '门',
  beard: '须',
  collar: '圈',
  litter: '窝',
};

export function ChallengeRoom({
  challenges,
  onBack,
  onOpenCodex,
}: {
  challenges: ChallengeMap;
  onBack: () => void;
  onOpenCodex?: () => void;
}) {
  const unlockedCount = CHALLENGES.filter((item) => challenges[item.id]?.unlocked).length;

  return (
    <div className="atmosphere-night mx-auto min-h-[100dvh] w-full max-w-2xl px-5 pb-20 pt-5 sm:px-7">
      <header className="flex items-center justify-between border-b border-line pb-3.5">
        <button type="button" onClick={onBack} className="min-h-[36px] text-xs text-muted hover:text-fg">
          ← 返回
        </button>
        <SectionLabel>见证册</SectionLabel>
        <span className="tabular-nums font-mono text-xs text-gold">{unlockedCount}/12</span>
      </header>

      <h1 className="mt-6 font-serif text-2xl font-normal text-fg sm:text-3xl">命运见证录</h1>
      <p className="mt-2 text-xs leading-6 text-muted">
        12 项隐藏见证。它们不改变数值，只证明某一种活法确实存在过。
      </p>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {CHALLENGES.map((item) => {
          const unlocked = challenges[item.id]?.unlocked;
          return (
            <div
              key={item.id}
              className={cn(
                'rounded-md border px-3.5 py-3 transition-colors',
                unlocked ? 'border-gold/45 bg-gold/[0.06]' : 'border-line bg-card/55',
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border font-serif text-sm',
                    unlocked ? 'border-gold/65 bg-gold/[0.1] text-gold' : 'border-line-strong text-foot',
                  )}
                >
                  {GLYPHS[item.glyph] ?? '·'}
                </span>
                <div className="min-w-0">
                  <p className={cn('font-serif text-sm', unlocked ? 'text-fg' : 'text-muted')}>{item.name}</p>
                  <p className="mt-1 text-xs leading-5 text-foot">{unlocked ? item.description : item.hint}</p>
                </div>
              </div>
              {unlocked && challenges[item.id]?.unlockedAt && (
                <p className="tabular-nums mt-2.5 font-mono text-[10px] text-foot">
                  点亮于 {new Date(challenges[item.id].unlockedAt as string).toLocaleDateString('zh-CN')}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-7 flex flex-wrap gap-2.5">
        <Button variant="ghost" className="min-w-[120px] flex-1" onClick={onBack}>
          返回
        </Button>
        {onOpenCodex && (
          <Button
            variant="ghost"
            className="min-w-[200px] flex-[1.5] border-amber/50 text-fg hover:border-amber"
            onClick={onOpenCodex}
          >
            前往图鉴与 {ACHIEVEMENTS.length} 项成就总览 →
          </Button>
        )}
      </div>
    </div>
  );
}
