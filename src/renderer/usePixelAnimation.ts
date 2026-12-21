import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

const REACTION_DURATION_MS = 1100;
const IDLE_FRAME_INTERVAL_MS = 125; // 8 FPS 经典像素动画节拍，低功耗且质感纯粹
const ACTIVE_FRAME_INTERVAL_MS = 80; // 互动反馈期间提升至 ~12.5 FPS

export interface PixelAnimState {
  timeMs: number;
  petReaction: number;
}

/**
 * 统一像素画布帧驱动 Hook：
 * 1. 严格遵循 prefers-reduced-motion: reduce（开启系统减动效时回退至静态第 0 帧）；
 * 2. 通过 IntersectionObserver 与页面可见性自动暂停屏幕外画布，杜绝列表长滚空耗 CPU；
 * 3. 支持点击或外部布尔信号（如「轻触」按钮）触发 1.1s 欢快摆尾与浮心反馈。
 */
export function usePixelAnimation(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  options: {
    animated?: boolean;
    excited?: boolean;
    /** 自定义常驻帧间隔（毫秒，默认 125ms ≈ 8 FPS；舞台自主漫步可设为 75ms ≈ 13 FPS） */
    idleIntervalMs?: number;
    onDraw: (anim: PixelAnimState) => void;
  },
): { triggerReaction: () => void } {
  const { animated = true, excited = false, idleIntervalMs = IDLE_FRAME_INTERVAL_MS, onDraw } = options;
  const onDrawRef = useRef(onDraw);
  onDrawRef.current = onDraw;

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const reactionUntilRef = useRef<number>(0);
  const [reactionSeed, setReactionSeed] = useState(0);

  const triggerReaction = useCallback(() => {
    if (reducedMotion) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    reactionUntilRef.current = now + REACTION_DURATION_MS;
    setReactionSeed((v) => v + 1);
  }, [reducedMotion]);

  // 外部 excited（例如 StrayView「轻触」按钮）同步触发互动帧
  useEffect(() => {
    if (excited) {
      triggerReaction();
    }
  }, [excited, triggerReaction]);

  // 监听系统减动效偏好
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // 监听标签页前后台切换
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setPageVisible(document.visibilityState !== 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // 监听画布是否在视口内
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [canvasRef]);

  // 首次与依赖变化时立即同步重绘一帧，避免首屏闪烁空白
  useEffect(() => {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const remaining = Math.max(0, reactionUntilRef.current - now);
    const petReaction = reducedMotion ? 0 : Math.min(1, remaining / REACTION_DURATION_MS);
    onDrawRef.current({
      timeMs: animated && !reducedMotion ? now : 0,
      petReaction,
    });
  });

  // 节流像素动画主循环
  useEffect(() => {
    if (!animated || reducedMotion || !inView || !pageVisible) return;
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') return;

    let rafId = 0;
    let lastPaint = 0;

    const tick = (timestamp: number) => {
      const remaining = Math.max(0, reactionUntilRef.current - timestamp);
      const interval = remaining > 0 ? Math.min(ACTIVE_FRAME_INTERVAL_MS, idleIntervalMs) : idleIntervalMs;
      if (timestamp - lastPaint >= interval) {
        lastPaint = timestamp;
        onDrawRef.current({
          timeMs: timestamp,
          petReaction: Math.min(1, remaining / REACTION_DURATION_MS),
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [animated, reducedMotion, inView, pageVisible, reactionSeed, idleIntervalMs]);

  return { triggerReaction };
}
