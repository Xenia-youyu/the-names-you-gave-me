import { useEffect, useMemo, useRef } from 'react';
import {
  buildParallaxLayers,
  createActorCache,
  drawParallaxFrame,
  PARALLAX_H,
  surfaceToOffscreenCanvas,
  type ParallaxTheme,
} from '../renderer/parallax';
import { onPixelAssetLoaded } from '../renderer/pixelAssets';

interface ParallaxBackdropProps {
  theme: ParallaxTheme;
  /** 每当开场动画结束/切换景致递增，触发一段约 1.1s 的柔和横移入场惯性 */
  arrivalPulse?: number;
  /** 仅在无遮罩弹窗时响应鼠标/滚轮景深互动 */
  interactive?: boolean;
}

/**
 * 全屏 5 层无缝平铺像素视差舞台：
 * - 自动缓慢横移巡游 + 片头结束平滑横摇衔接
 * - 鼠标移动驱动水平/垂直景深错位
 * - 轻拨滚轮赋予物理惯性横移（不产生页面竖向滚动条）
 * - 自动遵循 prefers-reduced-motion（降级为清晰静帧）
 */
export function ParallaxBackdrop({
  theme,
  arrivalPulse = 0,
  interactive = true,
}: ParallaxBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layers = useMemo(() => buildParallaxLayers(theme), [theme]);

  const physicsRef = useRef({
    scrollX: 0,
    wheelVel: 0,
    entryBoost: 0,
    ptrTargetX: 0,
    ptrTargetY: 0,
    ptrX: 0,
    ptrY: 0,
  });

  // 当片头刚结束或玩家切换景致时注入柔和横移入场动能
  useEffect(() => {
    if (arrivalPulse > 0) {
      physicsRef.current.entryBoost = 82;
    }
  }, [arrivalPulse]);

  // 监听鼠标轻移与滚轮横移惯性
  useEffect(() => {
    if (!interactive || typeof window === 'undefined') return;

    const onPointerMove = (event: PointerEvent) => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      physicsRef.current.ptrTargetX = (event.clientX / vw - 0.5) * 2;
      physicsRef.current.ptrTargetY = (event.clientY / vh - 0.5) * 2;
    };

    const onWheel = (event: WheelEvent) => {
      // 将滚轮纵向/横向输入都转化为柔和的水平街巷巡游动量
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const next = physicsRef.current.wheelVel + delta * 0.28;
      physicsRef.current.wheelVel = Math.max(-165, Math.min(165, next));
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('wheel', onWheel);
    };
  }, [interactive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const offscreens = layers.map((layer) => surfaceToOffscreenCanvas(layer.surface));
    const actorCache = createActorCache(theme);

    const syncSize = () => {
      const vw = Math.max(320, window.innerWidth);
      const vh = Math.max(240, window.innerHeight);
      // 768×320 精细像素画布：使用 2×~3× 整数倍率铺满视口，颗粒细腻、边缘锐利
      const targetScale = Math.max(2, Math.min(3, Math.ceil(vh / PARALLAX_H)));
      const nextH = PARALLAX_H * targetScale;
      const nextW = Math.ceil((vw / vh) * nextH);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    syncSize();
    window.addEventListener('resize', syncSize);

    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      const drawStatic = () =>
        drawParallaxFrame(ctx, {
          layers,
          offscreens,
          actorCache,
          theme,
          cameraX: 24,
          cameraY: 0,
          elapsedMs: 1200,
        });
      drawStatic();
      const unsub = onPixelAssetLoaded(drawStatic);
      return () => {
        unsub();
        window.removeEventListener('resize', syncSize);
      };
    }

    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const p = physicsRef.current;
      // 基础慢速巡游 + 片头入场滑行 + 滚轮物理惯性
      const baseCruise = 14;
      p.scrollX += (baseCruise + p.entryBoost + p.wheelVel) * dt;
      p.entryBoost *= Math.exp(-dt * 2.5);
      p.wheelVel *= Math.exp(-dt * 3.6);
      if (Math.abs(p.entryBoost) < 0.08) p.entryBoost = 0;
      if (Math.abs(p.wheelVel) < 0.08) p.wheelVel = 0;

      // 鼠标景深阻尼插值
      const ease = 1 - Math.exp(-dt * 5.5);
      p.ptrX += (p.ptrTargetX - p.ptrX) * ease;
      p.ptrY += (p.ptrTargetY - p.ptrY) * ease;

      drawParallaxFrame(ctx, {
        layers,
        offscreens,
        actorCache,
        theme,
        cameraX: p.scrollX + p.ptrX * 32,
        cameraY: -p.ptrY * 6.5,
        elapsedMs: now - startTime,
      });

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
    };
  }, [layers, theme]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-ink"
    >
      <canvas
        ref={canvasRef}
        className="pixelated block h-full w-full object-cover"
      />
      {/* 电影边缘暗角与右侧菜单可读性渐隐幕布：左侧通透展露五层视差世界，右侧稳固文字对比度 */}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-transparent to-ink/85 lg:bg-gradient-to-r lg:from-ink/15 lg:via-ink/45 lg:to-ink/88" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-ink/35" />
    </div>
  );
}
