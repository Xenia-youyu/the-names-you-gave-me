import { useCallback, useEffect, useRef } from 'react';
import type { BreedDefinition } from '../types';
import { drawPet, PET_GRID, type PetLook } from '../renderer/pixel';
import { onPixelAssetLoaded } from '../renderer/pixelAssets';
import { usePixelAnimation, type PixelAnimState } from '../renderer/usePixelAnimation';
import { cn } from './ui';

interface PetCanvasProps {
  breed: BreedDefinition;
  look?: PetLook;
  scale?: number;
  /** 展示宽度（CSS 像素） */
  width?: number;
  /** 是否启用呼吸/眨眼/摆尾微动效（默认开启；未解锁灰阶图章可传 false） */
  animated?: boolean;
  /** 外部轻触兴奋态 */
  excited?: boolean;
  className?: string;
  onClick?: () => void;
  title?: string;
}

export function PetCanvas({
  breed,
  look,
  scale = 4,
  width,
  animated = true,
  excited = false,
  className,
  onClick,
  title,
}: PetCanvasProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const lastAnimRef = useRef<PixelAnimState>({ timeMs: 0, petReaction: 0 });

  const renderFrame = useCallback(
    ({ timeMs, petReaction }: PixelAnimState) => {
      lastAnimRef.current = { timeMs, petReaction };
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawPet(ctx, breed, { scale, look, timeMs, petReaction });
    },
    [breed, look, scale],
  );

  const { triggerReaction } = usePixelAnimation(ref, {
    animated,
    excited,
    onDraw: renderFrame,
  });

  useEffect(() => {
    return onPixelAssetLoaded(() => {
      renderFrame(lastAnimRef.current);
    });
  }, [renderFrame]);

  const handleClick = () => {
    triggerReaction();
    onClick?.();
  };

  return (
    <canvas
      ref={ref}
      width={PET_GRID * scale}
      height={PET_GRID * scale}
      title={title}
      onClick={onClick || animated ? handleClick : undefined}
      style={width ? { width, height: width } : undefined}
      className={cn('pixelated select-none', onClick && 'cursor-pointer', className)}
    />
  );
}
