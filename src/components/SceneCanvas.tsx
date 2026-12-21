import { useCallback, useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import type { BreedDefinition, ClimateZone, TerritoryId, TimeOfDay, UrbanTier } from '../types';
import { drawScene } from '../renderer/scene';
import { drawPet, type PetLook } from '../renderer/pixel';
import { onPixelAssetLoaded } from '../renderer/pixelAssets';
import { PetStageAgent } from '../renderer/petStageAgent';
import { usePixelAnimation, type PixelAnimState } from '../renderer/usePixelAnimation';
import { cn } from './ui';

interface SceneCanvasProps {
  urban: UrbanTier;
  month: number;
  climateZone: ClimateZone;
  indoor?: boolean;
  indoorChapter?: number;
  shelterLevel?: 0 | 1 | 2;
  seed?: number;
  breed?: BreedDefinition;
  look?: PetLook;
  territory?: TerritoryId;
  timeOfDay?: TimeOfDay;
  /** 是否启用环境与宠物微动效（默认开启） */
  animated?: boolean;
  /** 外部轻触兴奋信号（如状态栏「轻触」按钮） */
  excited?: boolean;
  className?: string;
  onClick?: () => void;
}

export function SceneCanvas({
  urban,
  month,
  climateZone,
  indoor,
  indoorChapter,
  shelterLevel,
  seed,
  breed,
  look,
  territory,
  timeOfDay,
  animated = true,
  excited = false,
  className,
  onClick,
}: SceneCanvasProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const agentRef = useRef<PetStageAgent>(new PetStageAgent(seed ?? 42));
  const lastAnimRef = useRef<PixelAnimState>({ timeMs: 0, petReaction: 0 });

  useEffect(() => {
    agentRef.current.reset((seed ?? 42) + (indoor ? 97 : 13));
  }, [seed, breed?.id, territory, indoor]);

  useEffect(() => {
    if (excited && breed) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      agentRef.current.triggerPet(now);
    }
  }, [excited, breed]);

  const renderFrame = useCallback(
    ({ timeMs, petReaction }: PixelAnimState) => {
      lastAnimRef.current = { timeMs, petReaction };
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawScene(ctx, {
        urban,
        month,
        climateZone,
        indoor,
        indoorChapter,
        shelterLevel,
        seed,
        territory,
        timeOfDay,
        timeMs,
      });
      if (breed) {
        const petScale = 4;
        const state = agentRef.current.step({
          timeMs,
          species: breed.species,
          indoor: Boolean(indoor),
          night: timeOfDay === 'night',
          look,
        });
        agentRef.current.drawPropsAndParticles(ctx, timeMs);
        ctx.save();
        ctx.translate(state.leftX, state.topY);
        drawPet(ctx, breed, {
          scale: petScale,
          look,
          timeMs,
          petReaction,
          pose: state.pose,
          facing: state.facing,
          hopPx: state.hopPx,
          bubble: state.bubble,
          bubbleProgress: state.bubbleProgress,
        });
        ctx.restore();
      }
    },
    [urban, month, climateZone, indoor, indoorChapter, shelterLevel, seed, breed, look, territory, timeOfDay],
  );

  const { triggerReaction } = usePixelAnimation(ref, {
    animated,
    excited,
    idleIntervalMs: breed ? 75 : 125,
    onDraw: renderFrame,
  });

  useEffect(() => {
    return onPixelAssetLoaded(() => {
      renderFrame(lastAnimRef.current);
    });
  }, [renderFrame]);

  const toStageCoords = (clientX: number, clientY: number) => {
    const canvas = ref.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleCanvasClick = (event: MouseEvent<HTMLCanvasElement>) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const pos = toStageCoords(event.clientX, event.clientY);
    if (breed && pos) {
      if (agentRef.current.isHitPet(pos.x, pos.y, Boolean(indoor))) {
        agentRef.current.triggerPet(now);
        triggerReaction();
        onClick?.();
      } else {
        agentRef.current.dropTreatOrToy(pos.x, Boolean(indoor), breed.species, now);
        triggerReaction();
      }
      return;
    }
    triggerReaction();
    onClick?.();
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!breed) return;
    const pos = toStageCoords(event.clientX, event.clientY);
    agentRef.current.setHoverX(pos ? pos.x : null);
  };

  const handlePointerLeave = () => {
    agentRef.current.setHoverX(null);
  };

  return (
    <canvas
      ref={ref}
      width={640}
      height={288}
      title={breed ? '轻点抚摸 · 点空地抛下小零食/玩具' : undefined}
      onClick={handleCanvasClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn('pixelated block h-auto w-full select-none', (onClick || breed) && 'cursor-pointer', className)}
    />
  );
}
