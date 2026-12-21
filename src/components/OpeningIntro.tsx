import { useEffect, useRef, useState } from 'react';
import {
  drawIntroFrame,
  INTRO_DURATION_MS,
  INTRO_HEIGHT,
  INTRO_WIDTH,
  type IntroConfig,
} from '../renderer/intro';
import { onPixelAssetLoaded } from '../renderer/pixelAssets';
import { cn } from './ui';

interface OpeningIntroProps {
  config: IntroConfig;
  onFinish: () => void;
  onSwitchVariant?: () => void;
}

/**
 * 独立游戏电影冷开场：
 * 播放 ~4.2s 320×180 原创手绘像素短片（墙根纸箱四小猫 / 乡道黄昏三小狗），
 * 支持一键切换另一幕，以及任意点击、空格、回车、Esc 秒跳过。
 */
export function OpeningIntro({ config, onFinish, onSwitchVariant }: OpeningIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const mountedAtRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : Date.now(),
  );
  const [phase, setPhase] = useState<'playing' | 'title' | 'exiting'>('playing');

  const finishOnce = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishRef.current();
  };

  const handleBackdropClick = () => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - mountedAtRef.current < 240) return;
    finishOnce();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (now - mountedAtRef.current < 180) return;
        event.preventDefault();
        finishOnce();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    finishedRef.current = false;
    setPhase('playing');

    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      drawIntroFrame(ctx, config, 1700);
      const unsub = onPixelAssetLoaded(() => drawIntroFrame(ctx, config, 1700));
      setPhase('title');
      const timer = window.setTimeout(finishOnce, 900);
      return () => {
        unsub();
        window.clearTimeout(timer);
      };
    }

    const start = performance.now();
    let rafId = 0;
    let lastDraw = -100;

    // 立即绘制首帧，并在真像素 PNG 解码完成后立刻刷新
    drawIntroFrame(ctx, config, 0);
    const unsub = onPixelAssetLoaded(() => {
      const elapsed = Math.max(0, performance.now() - start);
      drawIntroFrame(ctx, config, elapsed);
    });

    const tick = (now: number) => {
      const elapsed = now - start;
      // 约 12.5 FPS（80ms 步进）保持纯粹像素逐帧动画质感
      if (elapsed - lastDraw >= 80) {
        lastDraw = elapsed;
        drawIntroFrame(ctx, config, elapsed);
      }
      if (elapsed >= 2350 && elapsed < 3800) {
        setPhase((prev) => (prev === 'playing' ? 'title' : prev));
      }
      if (elapsed >= 3800) {
        setPhase((prev) => (prev !== 'exiting' ? 'exiting' : prev));
      }
      if (elapsed >= INTRO_DURATION_MS) {
        finishOnce();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      unsub();
      window.cancelAnimationFrame(rafId);
    };
  }, [config]);

  const caption =
    config.variant === 'cat-box'
      ? '老小区一楼墙根下，敞开的纸箱里探出几颗绒绒的小猫头。'
      : '日落前的乡下水泥路上，三两只小狗在余晖里打盹、摇尾、追着风。';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="游戏片头动画，点击任意处可跳过"
      onClick={handleBackdropClick}
      className={cn(
        'fixed inset-0 z-50 flex cursor-pointer select-none flex-col items-center justify-center bg-ink px-4 transition-opacity duration-300 sm:px-6',
        phase === 'exiting' ? 'opacity-0' : 'opacity-100',
      )}
    >
      <div className="w-full max-w-3xl">
        <div className="relative overflow-hidden rounded-lg border border-line-strong/80 bg-card shadow-2xl">
          <canvas
            ref={canvasRef}
            width={INTRO_WIDTH * 3}
            height={INTRO_HEIGHT * 3}
            className="pixelated block h-auto w-full"
          />

          {/* 片尾渐显题名叠层 */}
          <div
            className={cn(
              'pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/95 via-ink/60 to-transparent px-5 pb-4 pt-12 transition-opacity duration-500 sm:px-6 sm:pb-5',
              phase === 'title' || phase === 'exiting' ? 'opacity-100' : 'opacity-0',
            )}
          >
            <p className="font-serif text-xl tracking-[0.14em] text-fg sm:text-2xl">人间曾叫我</p>
            <p className="mt-1 font-serif text-xs text-muted sm:text-sm">
              {config.memoryName
                ? `记忆余温 · 曾有人这样唤过「${config.memoryName}」`
                : caption}
            </p>
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-3 px-1">
          <span className="font-mono text-[11px] text-foot">
            {config.variant === 'cat-box' ? '序幕 · 墙根纸箱' : '序幕 · 乡道黄昏'}
          </span>
          <div className="flex items-center gap-2">
            {onSwitchVariant && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onSwitchVariant();
                }}
                className="min-h-[36px] rounded-[4px] border border-line-strong/60 px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:border-amber/60 hover:text-fg"
              >
                切换另一幕
              </button>
            )}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                finishOnce();
              }}
              className="min-h-[36px] rounded-[4px] px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:text-amber"
            >
              跳过片头 →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
