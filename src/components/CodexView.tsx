import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react';
import type {
  AchievementMap,
  CodexCategory,
  CodexEntryDefinition,
  CodexEntryState,
  CodexProgressMap,
  CodexRarity,
  LegacyEcho,
  LifeArchive,
  TerritoryId,
  TerritoryPerkId,
} from '../types';
import { ACHIEVEMENT_MAP, ACHIEVEMENTS } from '../data/achievements';
import { BREED_MAP } from '../data/breeds';
import { CODEX_ENTRIES } from '../data/codex';
import { URBAN_MAP } from '../data/regions';
import { TERRITORY_MAP } from '../data/territories';
import { ageLabel, computeCareerStats, computeCodexProgress } from '../engine';
import { PetCanvas } from './PetCanvas';
import { SceneCanvas } from './SceneCanvas';
import { Button, Chip, Panel, SectionLabel, cn } from './ui';

export interface CodexViewProps {
  codex: CodexProgressMap;
  achievements: AchievementMap;
  archives: LifeArchive[];
  echoes?: LegacyEcho[];
  initialCategory?: CodexCategory | 'all';
  onBack: () => void;
}

type CategoryFilter = CodexCategory | 'all';
type StatusFilter = 'all' | 'unlocked' | 'locked';

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: '全部展架' },
  { id: 'breed', label: '品种' },
  { id: 'territory', label: '领地' },
  { id: 'ending', label: '结局轨迹' },
  { id: 'milestone', label: '里程碑' },
  { id: 'badge', label: '成就徽章' },
];

const SHELF_META: {
  id: CodexCategory;
  volume: string;
  title: string;
  note: string;
  twoRow?: boolean;
}[] = [
  {
    id: 'breed',
    volume: '卷一',
    title: '品种标本签',
    note: '二十四副猫犬皮囊与生存天赋',
  },
  {
    id: 'territory',
    volume: '卷二',
    title: '街巷与熟人饭点',
    note: '十四处落脚街角与十四种烟火印记',
  },
  {
    id: 'ending',
    volume: '卷三',
    title: '终局暗房底片',
    note: '每一段生命最后定格的归宿与身份',
  },
  {
    id: 'milestone',
    volume: '卷四',
    title: '生命岁月书签',
    note: '街头寒暑与进屋岁月里跨过的刻度',
  },
  {
    id: 'badge',
    volume: '卷五',
    title: '成就篆刻印章',
    note: '双排陈列的四十八枚命运见证与生涯印记',
    twoRow: true,
  },
];

const CATEGORY_NAME: Record<CodexCategory, string> = {
  breed: '品种',
  territory: '领地',
  ending: '结局轨迹',
  milestone: '里程碑',
  badge: '成就徽章',
};

const RARITY_META: Record<CodexRarity, { label: string; tone: 'muted' | 'amber' | 'gold' }> = {
  common: { label: '常见', tone: 'muted' },
  uncommon: { label: '少见', tone: 'amber' },
  rare: { label: '珍稀', tone: 'gold' },
};

/** 14 项生态饭点印记对应的主场微领地，用于渲染对应的街景明信片底画 */
const PERK_HOME_TERRITORY: Record<TerritoryPerkId, TerritoryId> = {
  'campus-feeding': 'campus',
  'river-angler-bond': 'riverbank-bridge',
  'compound-auntie-bowl': 'old-compound',
  'market-stall-scrap': 'wet-market',
  'store-clerk-night': 'commercial-street',
  'yard-watch-meal': 'industrial-yard',
  'alley-breakfast-regular': 'town-alley',
  'rural-granny-hearth': 'rural-field',
  'park-feeder-group': 'city-park',
  'village-stall-night': 'urban-village',
  'hospital-bench-elder': 'hospital-yard',
  'temple-vegetarian-bowl': 'temple-hill',
  'hub-vent-shelter': 'transit-hub',
  'garage-guard-corner': 'underground-garage',
};

const GLYPH_SEAL: Record<string, string> = {
  cat: '猫',
  dog: '犬',
  'territory-old-compound': '院',
  'territory-wet-market': '市',
  'territory-commercial-street': '街',
  'territory-campus': '校',
  'territory-industrial-yard': '厂',
  'territory-riverbank-bridge': '桥',
  'territory-town-alley': '巷',
  'territory-rural-field': '野',
  'territory-city-park': '园',
  'territory-urban-village': '村',
  'territory-hospital-yard': '医',
  'territory-temple-hill': '寺',
  'territory-transit-hub': '站',
  'territory-underground-garage': '库',
  home: '归',
  moon: '夜',
  flash: '灯',
  collar: '圈',
  campus: '校',
  factory: '厂',
  crown: '王',
  truck: '车',
  spark: '红',
  'ear-notch': '耳',
  litter: '窝',
  hardened: '韧',
  sun: '夏',
  'moon-cat': '玄',
  fold: '折',
  eye: '眸',
  star5: '星',
  'cat-album': '猫',
  'dog-album': '犬',
  bell: '钟',
  ruin: '拆',
  bench: '凳',
  garage: '车',
  hub: '站',
  park: '湖',
  map14: '途',
  bond8: '识',
  reunion: '逢',
  sanctuary: '院',
  shiba: '柴',
  snowball: '雪',
  voice: '唤',
  'six-paths': '六',
  all24: '全',
  book100: '百',
  escape: '脱',
  elder180: '寿',
  'age-6': '半',
  'age-12': '岁',
  'age-18': '熟',
  'age-24': '立',
  'age-36': '沧',
  'age-60': '须',
  elder: '年',
  name: '名',
  ear: '语',
  signpost: '熟',
  shelter: '窝',
  door: '门',
  candle: '终',
  echo: '印',
  spring: '春',
  snow: '雪',
  shield: '盾',
  names: '名',
  beard: '须',
  footprint: '行',
  lantern: '客',
  calendar: '载',
  compass: '迹',
  bowl: '碗',
  ribbon: '缘',
  endings: '途',
  paws: '伴',
  book: '志',
};

function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('zh-CN');
}

function glyphLabel(entry: CodexEntryDefinition): string {
  return GLYPH_SEAL[entry.glyph] ?? '志';
}

function percentText(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function statusTextOf(unlocked: boolean, state?: CodexEntryState): string {
  if (!unlocked) return '未解锁';
  return state && state.count > 0 ? `已历 ${state.count} 次` : '已解锁';
}

function resolveTerritoryForEntry(entry: CodexEntryDefinition) {
  if (entry.id.startsWith('territory:')) {
    return {
      territory: TERRITORY_MAP[entry.refId as TerritoryId],
      isPerk: false,
    };
  }
  if (entry.id.startsWith('perk:')) {
    const tid = PERK_HOME_TERRITORY[entry.refId as TerritoryPerkId];
    return {
      territory: tid ? TERRITORY_MAP[tid] : undefined,
      isPerk: true,
    };
  }
  return { territory: undefined, isPerk: false };
}

/* ================================================================== */
/* 阻尼惯性横向展架容器（支持鼠标悬停滚轮直推、鼠标按住横拖、翻页键）     */
/* ================================================================== */

interface HorizontalShelfProps {
  volume: string;
  title: string;
  note: string;
  unlockedCount: number;
  totalCount: number;
  staggerIndex: number;
  twoRow?: boolean;
  onExpand: () => void;
  onDragGuardRef: { current: boolean };
  children: ReactNode;
}

function HorizontalShelf({
  volume,
  title,
  note,
  unlockedCount,
  totalCount,
  staggerIndex,
  twoRow = false,
  onExpand,
  onDragGuardRef,
  children,
}: HorizontalShelfProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const targetScrollRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const dragStateRef = useRef<{ active: boolean; startX: number; startScroll: number }>({
    active: false,
    startX: 0,
    startScroll: 0,
  });

  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);
  const [scrollRatio, setScrollRatio] = useState(0);

  const syncMetrics = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanLeft(el.scrollLeft > 3);
    setCanRight(el.scrollLeft < maxScroll - 3);
    setScrollRatio(maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollLeft / maxScroll)) : 1);
  }, []);

  const startSmoothGlide = useCallback(() => {
    if (rafRef.current) return;
    const step = () => {
      const el = trackRef.current;
      const target = targetScrollRef.current;
      if (!el || target === null) {
        rafRef.current = 0;
        return;
      }
      const diff = target - el.scrollLeft;
      if (Math.abs(diff) < 0.8) {
        el.scrollLeft = target;
        targetScrollRef.current = null;
        rafRef.current = 0;
        syncMetrics();
        return;
      }
      el.scrollLeft += diff * 0.24;
      syncMetrics();
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, [syncMetrics]);

  useEffect(() => {
    syncMetrics();
    const el = trackRef.current;
    if (!el) return;

    const onWheel = (event: WheelEvent) => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 2) return;
      // 若本身已是触控板横向滚动则交由原生处理
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const delta = event.deltaY;
      if (delta === 0) return;

      const currentBase = targetScrollRef.current ?? el.scrollLeft;
      const atLeftEdge = currentBase <= 1 && delta < 0;
      const atRightEdge = currentBase >= maxScroll - 1 && delta > 0;
      // 抵达边缘时放行纵向滚动，绝不锁死页面
      if (atLeftEdge || atRightEdge) return;

      event.preventDefault();
      const reduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const nextTarget = Math.max(0, Math.min(maxScroll, currentBase + delta * 1.2));
      if (reduced) {
        el.scrollLeft = nextTarget;
        syncMetrics();
      } else {
        targetScrollRef.current = nextTarget;
        startSmoothGlide();
      }
    };

    el.addEventListener('scroll', syncMetrics, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', syncMetrics);
    return () => {
      el.removeEventListener('scroll', syncMetrics);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', syncMetrics);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [startSmoothGlide, syncMetrics]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const step = Math.max(240, Math.round(el.clientWidth * 0.76)) * direction;
    const base = targetScrollRef.current ?? el.scrollLeft;
    const next = Math.max(0, Math.min(maxScroll, base + step));
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      el.scrollLeft = next;
      syncMetrics();
    } else {
      targetScrollRef.current = next;
      startSmoothGlide();
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;
    targetScrollRef.current = null;
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      startScroll: el.scrollLeft,
    };
    onDragGuardRef.current = false;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = trackRef.current;
    if (!drag.active || !el) return;
    const dx = event.clientX - drag.startX;
    if (Math.abs(dx) > 6) {
      onDragGuardRef.current = true;
      el.scrollLeft = drag.startScroll - dx;
      syncMetrics();
    }
  };

  const endPointerDrag = () => {
    dragStateRef.current.active = false;
    window.setTimeout(() => {
      onDragGuardRef.current = false;
    }, 40);
  };

  const ratioPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  return (
    <section
      style={{ animationDelay: `${staggerIndex * 65}ms` }}
      className="shelf-enter border-t border-line pt-4"
    >
      {/* 卷头栏：卷名 + 收集进度 + 左右翻页与展开本卷 */}
      <div className="flex flex-wrap items-end justify-between gap-2 pb-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-[11px] tracking-[0.14em] text-amber">{volume}</span>
            <h2 className="font-serif text-base font-normal text-fg sm:text-lg">{title}</h2>
            <span className="tabular-nums font-mono text-xs text-gold">
              {unlockedCount}/{totalCount}
            </span>
            <span className="hidden font-mono text-[11px] text-foot sm:inline">· {ratioPct}%</span>
          </div>
          <p className="mt-0.5 text-[11px] text-foot">{note}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-label={`${title}向左翻页`}
            disabled={!canLeft}
            onClick={() => scrollByStep(-1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-line bg-card/70 font-mono text-sm text-muted transition-colors hover:border-line-strong hover:text-fg disabled:opacity-30"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label={`${title}向右翻页`}
            disabled={!canRight}
            onClick={() => scrollByStep(1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-line bg-card/70 font-mono text-sm text-muted transition-colors hover:border-line-strong hover:text-fg disabled:opacity-30"
          >
            ›
          </button>
          <button
            type="button"
            onClick={onExpand}
            className="inline-flex h-8 items-center rounded-[4px] border border-line bg-card/55 px-2.5 font-mono text-[11px] text-muted transition-colors hover:border-amber/60 hover:text-fg"
          >
            展开本卷
          </button>
        </div>
      </div>

      {/* 横向卷轴舞台 + 左右边缘渐隐光影 */}
      <div className="relative">
        {canLeft && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-ink via-ink/75 to-transparent"
          />
        )}
        {canRight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-ink via-ink/75 to-transparent"
          />
        )}

        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointerDrag}
          onPointerLeave={endPointerDrag}
          className={cn(
            'no-scrollbar overflow-x-auto pb-2 pt-0.5 select-none',
            twoRow
              ? 'grid grid-flow-col grid-rows-2 auto-cols-[216px] gap-2.5 sm:auto-cols-[236px]'
              : 'flex flex-nowrap items-stretch gap-2.5',
          )}
        >
          {children}
        </div>

        {/* 极细横向游标刻度线 */}
        {(canLeft || canRight) && (
          <div aria-hidden="true" className="mt-1 h-[2px] w-full overflow-hidden rounded-full bg-well/80">
            <div
              className="h-full bg-amber/55 transition-[width] duration-150"
              style={{ width: `${Math.max(14, Math.round(scrollRatio * 100))}%` }}
            />
          </div>
        )}
      </div>
    </section>
  );
}

/* ================================================================== */
/* 五卷差异化卡片形态渲染                                               */
/* ================================================================== */

interface CodexCardProps {
  entry: CodexEntryDefinition;
  state?: CodexEntryState;
  shelfMode: boolean;
  onSelect: (entry: CodexEntryDefinition, el: HTMLElement) => void;
}

function CodexEntryCard({ entry, state, shelfMode, onSelect }: CodexCardProps) {
  const unlocked = Boolean(state?.unlocked);
  const statusText = statusTextOf(unlocked, state);

  /* 1. 品种卷：竖版像素生物标本签（shelfMode 下立式陈列，展开单卷下宽裕图文签） */
  if (entry.category === 'breed') {
    const breed = BREED_MAP[entry.refId];
    return (
      <button
        type="button"
        onClick={(e) => onSelect(entry, e.currentTarget)}
        className={cn(
          'group flex flex-col justify-between rounded-md border p-3 text-left transition-[background-color,border-color,transform] duration-150 active:translate-y-px',
          shelfMode ? 'w-[156px] shrink-0 sm:w-[168px]' : 'w-full',
          unlocked
            ? 'border-gold/50 bg-gold/[0.05] hover:border-gold/85 hover:bg-gold/[0.09]'
            : 'border-line bg-card/60 hover:border-line-strong hover:bg-well/55',
        )}
      >
        <div>
          <div className="flex items-center justify-between gap-1.5">
            <span className="font-mono text-[10px] text-foot">
              {breed?.species === 'dog' ? '犬科标本' : '猫科标本'}
            </span>
            <Chip tone={unlocked ? 'gold' : 'muted'} className="px-1.5 py-0 text-[10px]">
              {statusText}
            </Chip>
          </div>

          <div
            className={cn(
              'mx-auto my-2.5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-[4px] border bg-ink/75 transition-transform duration-200 group-hover:scale-[1.04]',
              unlocked ? 'border-gold/55' : 'border-line opacity-65 grayscale',
            )}
          >
            {breed && <PetCanvas breed={breed} width={56} scale={3} animated={unlocked} />}
          </div>

          <p className={cn('line-clamp-1 font-serif text-sm', unlocked ? 'text-fg' : 'text-muted')}>
            {entry.title}
          </p>
          <p className="mt-0.5 truncate font-mono text-[10px] text-foot">{entry.subtitle}</p>
        </div>

        <p className="mt-2 line-clamp-2 border-t border-line/70 pt-1.5 text-[11px] leading-4 text-muted">
          {unlocked ? entry.description : entry.unlockHint}
        </p>
      </button>
    );
  }

  /* 2. 领地卷：带微缩像素街景画框的横版明信片 */
  if (entry.category === 'territory') {
    const { territory, isPerk } = resolveTerritoryForEntry(entry);
    return (
      <button
        type="button"
        onClick={(e) => onSelect(entry, e.currentTarget)}
        className={cn(
          'group flex flex-col justify-between overflow-hidden rounded-md border text-left transition-[background-color,border-color,transform] duration-150 active:translate-y-px',
          shelfMode ? 'w-[228px] shrink-0 sm:w-[244px]' : 'w-full',
          unlocked
            ? 'border-gold/50 bg-gold/[0.05] hover:border-gold/85 hover:bg-gold/[0.09]'
            : 'border-line bg-card/60 hover:border-line-strong hover:bg-well/55',
        )}
      >
        {territory && (
          <div className="relative w-full overflow-hidden border-b border-line bg-ink">
            <div className={cn('transition-transform duration-300 group-hover:scale-[1.03]', !unlocked && 'opacity-55 grayscale')}>
              <SceneCanvas
                urban={territory.urbanTiers[0] ?? 'suburban-old'}
                territory={territory.id}
                month={isPerk ? 5 : 10}
                climateZone="cold-temperate"
                timeOfDay={isPerk ? 'day' : 'night'}
                shelterLevel={isPerk ? 2 : 1}
                seed={101}
                animated={false}
              />
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-ink/80 to-transparent px-2.5 py-1.5">
              <span className="rounded-[3px] border border-line-strong/70 bg-ink/80 px-1.5 py-0.5 font-mono text-[10px] text-muted">
                {isPerk ? '熟人饭点' : '微领地'}
              </span>
              <Chip tone={unlocked ? 'gold' : 'muted'} className="bg-ink/85 px-1.5 py-0 text-[10px]">
                {statusText}
              </Chip>
            </div>
          </div>
        )}

        <div className="flex flex-1 flex-col justify-between p-3">
          <div>
            <p className={cn('line-clamp-1 font-serif text-sm', unlocked ? 'text-fg' : 'text-muted')}>
              {entry.title}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-foot">{entry.subtitle}</p>
          </div>
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-muted">
            {unlocked ? entry.description : entry.unlockHint}
          </p>
        </div>
      </button>
    );
  }

  /* 3. 终局轨迹卷：35mm 暗房胶片齿孔卡 */
  if (entry.category === 'ending') {
    return (
      <button
        type="button"
        onClick={(e) => onSelect(entry, e.currentTarget)}
        className={cn(
          'group flex flex-col justify-between overflow-hidden rounded-md border text-left transition-[background-color,border-color,transform] duration-150 active:translate-y-px',
          shelfMode ? 'w-[216px] shrink-0 sm:w-[230px]' : 'w-full',
          unlocked
            ? 'border-gold/50 bg-gold/[0.05] hover:border-gold/85 hover:bg-gold/[0.09]'
            : 'border-line bg-card/60 hover:border-line-strong hover:bg-well/55',
        )}
      >
        {/* 胶片上齿孔饰边 */}
        <div
          aria-hidden="true"
          className="flex items-center justify-between border-b border-line/80 bg-ink/70 px-2.5 py-1"
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <span key={idx} className="h-1 w-2 rounded-[1px] bg-line-strong/65" />
          ))}
        </div>

        <div className="flex-1 p-3">
          <div className="flex items-start justify-between gap-2">
            <span
              aria-hidden="true"
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border font-serif text-sm',
                unlocked
                  ? 'border-gold/65 bg-gold/[0.12] text-gold'
                  : 'border-line-strong bg-ink/45 text-foot',
              )}
            >
              {glyphLabel(entry)}
            </span>
            <Chip tone={unlocked ? 'gold' : 'muted'} className="shrink-0">
              {statusText}
            </Chip>
          </div>
          <p className={cn('mt-2.5 line-clamp-1 font-serif text-sm', unlocked ? 'text-fg' : 'text-muted')}>
            {entry.title}
          </p>
          <p className="mt-0.5 truncate font-mono text-[10px] text-foot">{entry.subtitle}</p>
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-muted">
            {unlocked ? entry.description : entry.unlockHint}
          </p>
        </div>

        {/* 胶片下齿孔饰边 */}
        <div
          aria-hidden="true"
          className="flex items-center justify-between border-t border-line/80 bg-ink/70 px-2.5 py-1"
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <span key={idx} className="h-1 w-2 rounded-[1px] bg-line-strong/65" />
          ))}
        </div>
      </button>
    );
  }

  /* 4. 生命里程碑卷：左侧书脊线纪实书签卡 */
  if (entry.category === 'milestone') {
    return (
      <button
        type="button"
        onClick={(e) => onSelect(entry, e.currentTarget)}
        className={cn(
          'group flex flex-col justify-between rounded-md border border-l-2 p-3 text-left transition-[background-color,border-color,transform] duration-150 active:translate-y-px',
          shelfMode ? 'w-[196px] shrink-0 sm:w-[210px]' : 'w-full',
          unlocked
            ? 'border-gold/45 border-l-gold bg-gold/[0.05] hover:border-gold/80 hover:bg-gold/[0.09]'
            : 'border-line border-l-line-strong bg-card/55 hover:border-line-strong hover:bg-well/50',
        )}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-wider text-foot">
              刻度 · {glyphLabel(entry)}
            </span>
            <Chip tone={unlocked ? 'gold' : 'muted'} className="px-1.5 py-0 text-[10px]">
              {statusText}
            </Chip>
          </div>
          <p className={cn('mt-2 line-clamp-1 font-serif text-sm', unlocked ? 'text-fg' : 'text-muted')}>
            {entry.title}
          </p>
          <p className="mt-0.5 truncate font-mono text-[10px] text-foot">{entry.subtitle}</p>
        </div>
        <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-muted">
          {unlocked ? entry.description : entry.unlockHint}
        </p>
      </button>
    );
  }

  /* 5. 成就徽章卷：篆刻双线方印章卡（在展架模式下自动排成 2×24 双排横向印章带） */
  return (
    <button
      type="button"
      onClick={(e) => onSelect(entry, e.currentTarget)}
      className={cn(
        'group flex min-h-[82px] w-full items-start gap-2.5 rounded-md border px-3 py-2.5 text-left transition-[background-color,border-color,transform] duration-150 active:translate-y-px',
        unlocked
          ? 'border-gold/50 bg-gold/[0.06] hover:border-gold/85 hover:bg-gold/[0.1]'
          : 'border-line bg-card/55 hover:border-line-strong hover:bg-well/50',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border-2 font-serif text-sm',
          unlocked
            ? 'border-amber/75 bg-amber/[0.12] text-gold'
            : 'border-line-strong bg-ink/45 text-foot',
        )}
      >
        {glyphLabel(entry)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-1.5">
          <p className={cn('line-clamp-1 font-serif text-xs sm:text-sm', unlocked ? 'text-fg' : 'text-muted')}>
            {entry.title}
          </p>
          <Chip tone={unlocked ? 'gold' : 'muted'} className="shrink-0 px-1.5 py-0 text-[10px]">
            {statusText}
          </Chip>
        </div>
        <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted">
          {unlocked ? entry.description : entry.unlockHint}
        </p>
      </div>
    </button>
  );
}

/* ================================================================== */
/* 博物志主视图                                                         */
/* ================================================================== */

export function CodexView({
  codex,
  achievements,
  archives,
  echoes,
  initialCategory = 'all',
  onBack,
}: CodexViewProps) {
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedEntry, setSelectedEntry] = useState<CodexEntryDefinition | null>(null);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const dragGuardRef = useRef<boolean>(false);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const summary = useMemo(() => computeCodexProgress(codex), [codex]);
  const career = useMemo(() => computeCareerStats(archives, echoes), [archives, echoes]);

  const unlockedAchievementsCount = useMemo(
    () => ACHIEVEMENTS.filter((item) => achievements[item.id]?.unlocked).length,
    [achievements],
  );

  /** 已点亮优先排序器：保持已解锁内部与未解锁内部各自的原始 sortOrder */
  const sortUnlockedFirst = useCallback(
    (items: CodexEntryDefinition[]) => {
      return [...items].sort((a, b) => {
        const ua = codex[a.id]?.unlocked ? 1 : 0;
        const ub = codex[b.id]?.unlocked ? 1 : 0;
        if (ua !== ub) return ub - ua;
        return a.sortOrder - b.sortOrder;
      });
    },
    [codex],
  );

  const matchesStatus = useCallback(
    (entry: CodexEntryDefinition) => {
      const unlocked = Boolean(codex[entry.id]?.unlocked);
      if (statusFilter === 'unlocked' && !unlocked) return false;
      if (statusFilter === 'locked' && unlocked) return false;
      return true;
    },
    [codex, statusFilter],
  );

  const filteredEntries = useMemo(() => {
    const base = CODEX_ENTRIES.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      return matchesStatus(entry);
    });
    return sortUnlockedFirst(base);
  }, [category, matchesStatus, sortUnlockedFirst]);

  const shelfGroups = useMemo(() => {
    return SHELF_META.map((shelf) => {
      const allInCat = CODEX_ENTRIES.filter((e) => e.category === shelf.id);
      const visible = sortUnlockedFirst(allInCat.filter(matchesStatus));
      return {
        ...shelf,
        entries: visible,
        unlockedCount: summary.byCategory[shelf.id].unlocked,
        totalCount: summary.byCategory[shelf.id].total,
      };
    }).filter((group) => group.entries.length > 0);
  }, [matchesStatus, sortUnlockedFirst, summary.byCategory]);

  const openDetail = (entry: CodexEntryDefinition, triggerEl?: HTMLElement | null) => {
    if (dragGuardRef.current) return;
    lastFocusRef.current =
      triggerEl ?? (typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null);
    setSelectedEntry(entry);
  };

  const closeDetail = () => {
    setSelectedEntry(null);
    if (typeof window !== 'undefined') {
      const target = lastFocusRef.current;
      window.requestAnimationFrame(() => {
        target?.focus();
      });
    }
  };

  useEffect(() => {
    if (!selectedEntry) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDetail();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEntry]);

  const trapModalTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !modalRef.current) return;
    const nodes = modalRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])',
    );
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const selectedState: CodexEntryState | undefined = selectedEntry ? codex[selectedEntry.id] : undefined;
  const selectedUnlocked = Boolean(selectedState?.unlocked);
  const selectedBreed =
    selectedEntry?.category === 'breed' ? BREED_MAP[selectedEntry.refId] : undefined;
  const { territory: selectedTerritory, isPerk: selectedIsPerk } = selectedEntry
    ? resolveTerritoryForEntry(selectedEntry)
    : { territory: undefined, isPerk: false };
  const selectedAchievement =
    selectedEntry?.category === 'badge' ? ACHIEVEMENT_MAP[selectedEntry.refId] : undefined;

  return (
    <div className="atmosphere-night mx-auto min-h-[100dvh] w-full max-w-5xl px-4 pb-16 pt-4 sm:px-7">
      <header className="flex items-center justify-between border-b border-line pb-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center text-xs text-muted transition-colors hover:text-fg"
        >
          ← 返回
        </button>
        <SectionLabel>博物志 · 图鉴与成就</SectionLabel>
        <span className="tabular-nums font-mono text-xs text-gold">
          {summary.unlocked}/{summary.total}
        </span>
      </header>

      {/* 紧凑化标题与生涯总收集仪表盘 */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-normal text-fg sm:text-3xl">人间博物志</h1>
          <p className="mt-1 text-xs leading-5 text-muted">
            每一副身躯、每一处落脚的街角、每一种活法与归途，都在此留下一行铅字记录。
          </p>
        </div>
        <span className="font-mono text-[11px] text-foot">
          悬停轨道可滚轮横推 · 已点亮自动置前
        </span>
      </div>

      <Panel className="mt-3.5 p-3.5 sm:p-4">
        <div className="flex items-baseline justify-between gap-2">
          <SectionLabel>总收集进度</SectionLabel>
          <span className="tabular-nums font-mono text-xs text-gold">
            {summary.unlocked}/{summary.total} · {summary.percent}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="图鉴总收集进度"
          aria-valuemin={0}
          aria-valuemax={summary.total}
          aria-valuenow={summary.unlocked}
          className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-well"
        >
          <div
            className="h-full bg-gold transition-[width] duration-300"
            style={{ width: `${summary.percent}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-4">
          <div>
            <p className="font-mono text-[11px] text-foot">完整生命</p>
            <p className="tabular-nums mt-0.5 font-serif text-base text-fg sm:text-lg">
              {career.totalLives} 段
            </p>
            <p className="tabular-nums text-[11px] text-foot">
              猫 {career.catLives} · 犬 {career.dogLives}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] text-foot">累计岁月</p>
            <p className="tabular-nums mt-0.5 font-serif text-base text-fg sm:text-lg">
              {career.totalMonthsLived} 月
            </p>
            <p className="tabular-nums text-[11px] text-foot">最长 {career.longestMonths} 月</p>
          </div>
          <div>
            <p className="font-mono text-[11px] text-foot">图鉴收集</p>
            <p className="tabular-nums mt-0.5 font-serif text-base text-amber sm:text-lg">
              {summary.unlocked}/{summary.total}
            </p>
            <p className="tabular-nums text-[11px] text-foot">完成 {summary.percent}%</p>
          </div>
          <div>
            <p className="font-mono text-[11px] text-foot">成就解锁</p>
            <p className="tabular-nums mt-0.5 font-serif text-base text-gold sm:text-lg">
              {unlockedAchievementsCount}/{ACHIEVEMENTS.length}
            </p>
            <p className="tabular-nums text-[11px] text-foot">
              曾获 {career.uniqueNamesCount} 个名字
            </p>
          </div>
        </div>
      </Panel>

      {/* 分卷导航与解锁状态筛选栏 */}
      <div className="mt-4 flex flex-col gap-2.5 border-b border-line pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="图鉴品类筛选"
          className="thin-scroll -mx-1 flex flex-nowrap gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:gap-1 sm:overflow-visible sm:px-0 sm:pb-0"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            const unlocked =
              tab.id === 'all' ? summary.unlocked : summary.byCategory[tab.id].unlocked;
            const total = tab.id === 'all' ? summary.total : summary.byCategory[tab.id].total;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={cn(
                  'inline-flex min-h-[38px] shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border px-2.5 text-xs transition-colors',
                  active
                    ? 'border-amber/80 bg-amber/[0.1] text-fg'
                    : 'border-line bg-card/60 text-muted hover:border-line-strong hover:text-fg',
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'tabular-nums font-mono text-[11px]',
                    active ? 'text-amber' : 'text-foot',
                  )}
                >
                  ({unlocked}/{total})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="解锁状态筛选">
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'unlocked', label: '已解锁' },
                { id: 'locked', label: '未解锁' },
              ] as { id: StatusFilter; label: string }[]
            ).map((item) => {
              const pressed = statusFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => setStatusFilter(item.id)}
                  className={cn(
                    'min-h-[36px] rounded-[4px] border px-2.5 text-xs transition-colors',
                    pressed
                      ? 'border-gold/70 bg-gold/[0.1] text-gold'
                      : 'border-line text-foot hover:border-line-strong hover:text-fg',
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <span className="tabular-nums font-mono text-[11px] text-foot">
            共 {filteredEntries.length} 项
          </span>
        </div>
      </div>

      {/* 主体：默认「五卷横向展架长廊」，或单卷展开网格 */}
      {filteredEntries.length === 0 ? (
        <div role="status" className="mt-5 border-y border-line py-10 text-center">
          <p className="font-serif text-base text-muted">当前筛选下还没有符合条件的条目。</p>
          <p className="mt-1.5 text-xs text-foot">换一个状态筛选或开启新的一生，就能慢慢点亮它们。</p>
        </div>
      ) : category === 'all' ? (
        <div className="mt-2 space-y-5">
          {shelfGroups.map((group, idx) => (
            <HorizontalShelf
              key={group.id}
              volume={group.volume}
              title={group.title}
              note={group.note}
              unlockedCount={group.unlockedCount}
              totalCount={group.totalCount}
              staggerIndex={idx}
              twoRow={group.twoRow}
              onExpand={() => setCategory(group.id)}
              onDragGuardRef={dragGuardRef}
            >
              {group.entries.map((entry) => (
                <CodexEntryCard
                  key={entry.id}
                  entry={entry}
                  state={codex[entry.id]}
                  shelfMode
                  onSelect={(item, el) => openDetail(item, el)}
                />
              ))}
            </HorizontalShelf>
          ))}
        </div>
      ) : (
        <div className="mt-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-serif text-sm text-muted">
              正在展开阅览 · <span className="text-fg">{CATEGORY_NAME[category]}</span>
            </p>
            <button
              type="button"
              onClick={() => setCategory('all')}
              className="min-h-[34px] rounded-[4px] border border-line px-2.5 font-mono text-[11px] text-amber transition-colors hover:border-amber/60"
            >
              ← 返回五卷展架
            </button>
          </div>
          <div
            className={cn(
              'grid gap-2.5',
              category === 'breed'
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                : 'sm:grid-cols-2 lg:grid-cols-3',
            )}
          >
            {filteredEntries.map((entry) => (
              <CodexEntryCard
                key={entry.id}
                entry={entry}
                state={codex[entry.id]}
                shelfMode={false}
                onSelect={(item, el) => openDetail(item, el)}
              />
            ))}
          </div>
        </div>
      )}

      {/* 底部返回 */}
      <div className="mt-7">
        <Button block variant="ghost" onClick={onBack}>
          返回
        </Button>
      </div>

      {/* 条目详情弹窗 */}
      {selectedEntry && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink/85 px-3 pb-4 backdrop-blur-sm sm:items-center sm:px-5 sm:pb-0"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDetail();
          }}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="codex-detail-title"
            onKeyDown={trapModalTab}
            className="sheet-rise thin-scroll max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-lg border border-line-strong border-t-2 border-t-amber bg-card p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Chip tone="muted">{CATEGORY_NAME[selectedEntry.category]}</Chip>
                <Chip tone={RARITY_META[selectedEntry.rarity].tone}>
                  {RARITY_META[selectedEntry.rarity].label}
                </Chip>
                <Chip tone={selectedUnlocked ? 'gold' : 'muted'}>
                  {selectedUnlocked ? '已解锁' : '未解锁'}
                </Chip>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDetail}
                aria-label="关闭详情"
                className="inline-flex min-h-[40px] min-w-[44px] items-center justify-center rounded-[4px] border border-line px-2.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-fg"
              >
                关闭
              </button>
            </div>

            <div className="mt-4">
              <h2 id="codex-detail-title" className="font-serif text-2xl font-normal text-fg">
                {selectedEntry.title}
              </h2>
              <p className="mt-1 font-mono text-[11px] text-foot">{selectedEntry.subtitle}</p>
            </div>

            {/* 视觉预览区 */}
            {selectedBreed && (
              <div className="mt-4 flex items-center gap-4 rounded-md border border-line bg-ink/50 p-3.5">
                <div
                  className={cn(
                    'shrink-0 rounded-[4px] border border-line bg-card p-1.5',
                    !selectedUnlocked && 'opacity-65 grayscale',
                  )}
                >
                  <PetCanvas
                    breed={selectedBreed}
                    width={84}
                    scale={6}
                    animated={selectedUnlocked}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5 text-xs">
                  <p className="text-fg">
                    天赋 · <span className="text-amber">{selectedBreed.passiveTrait.name}</span>
                  </p>
                  <p className="leading-5 text-muted">{selectedBreed.passiveTrait.description}</p>
                  <p className="tabular-nums font-mono text-[11px] text-foot">
                    耐寒 {percentText(selectedBreed.baseStats.coldResist)} · 耐热{' '}
                    {percentText(selectedBreed.baseStats.heatResist)} · 抗病{' '}
                    {percentText(selectedBreed.baseStats.diseaseResist)} · 寿限约{' '}
                    {ageLabel(selectedBreed.maxNaturalAgeMonths)}
                  </p>
                </div>
              </div>
            )}

            {selectedTerritory && (
              <div className="mt-4 overflow-hidden rounded-md border border-line bg-ink/50">
                <div className={cn(!selectedUnlocked && 'opacity-65 grayscale')}>
                  <SceneCanvas
                    urban={selectedTerritory.urbanTiers[0] ?? 'suburban-old'}
                    territory={selectedTerritory.id}
                    month={selectedIsPerk ? 5 : 10}
                    climateZone="cold-temperate"
                    timeOfDay={selectedIsPerk ? 'day' : 'night'}
                    shelterLevel={selectedIsPerk ? 2 : 1}
                    seed={101}
                    animated={selectedUnlocked}
                  />
                </div>
                {!selectedIsPerk && (
                  <div className="space-y-1.5 border-t border-line px-3.5 py-3 text-xs">
                    <p className="text-muted">
                      常见城乡：
                      {selectedTerritory.urbanTiers.map((t) => URBAN_MAP[t]?.name ?? t).join('、')}
                    </p>
                    <p className="tabular-nums font-mono text-[11px] text-foot">
                      食源 ×{selectedTerritory.foodMultiplier} · 庇护{' '}
                      {selectedTerritory.shelterMod >= 0
                        ? `+${selectedTerritory.shelterMod}`
                        : selectedTerritory.shelterMod}{' '}
                      · 警戒 ×{selectedTerritory.enforcementMultiplier} · 收养偏置{' '}
                      {selectedTerritory.adoptionBias >= 0
                        ? `+${percentText(selectedTerritory.adoptionBias)}`
                        : percentText(selectedTerritory.adoptionBias)}
                    </p>
                    <p className="text-[11px] text-foot">
                      相邻街区：
                      {selectedTerritory.neighbors
                        .map((nid) => TERRITORY_MAP[nid]?.name ?? nid)
                        .join('、')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {!selectedBreed && !selectedTerritory && (
              <div className="mt-4 flex items-center gap-3.5 rounded-md border border-line bg-ink/45 p-3.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border font-serif text-lg',
                    selectedUnlocked
                      ? 'border-gold/70 bg-gold/[0.12] text-gold'
                      : 'border-line-strong text-foot',
                  )}
                >
                  {glyphLabel(selectedEntry)}
                </span>
                <div className="min-w-0 text-xs">
                  {selectedAchievement && (
                    <p className="font-mono text-[11px] text-amber">
                      {selectedAchievement.group === 'witness'
                        ? '命运见证录 · 经典徽章'
                        : '生涯与足迹 · 长期成就'}
                    </p>
                  )}
                  <p className="mt-0.5 leading-5 text-muted">
                    {selectedUnlocked
                      ? '这一行记录已被你的亲历点亮。'
                      : '尚未点亮。完成下方条件后，条目会自动记入博物志。'}
                  </p>
                </div>
              </div>
            )}

            {/* 正文与解锁条件 */}
            <div className="mt-4 space-y-3 border-t border-line pt-4">
              {selectedUnlocked ? (
                <div>
                  <SectionLabel>记录正文</SectionLabel>
                  <p className="mt-1.5 text-sm leading-7 text-fg">{selectedEntry.description}</p>
                </div>
              ) : (
                <div>
                  <SectionLabel>点亮线索</SectionLabel>
                  <p className="mt-1.5 text-sm leading-7 text-muted">{selectedEntry.unlockHint}</p>
                </div>
              )}

              {selectedUnlocked && selectedEntry.unlockHint && (
                <div>
                  <SectionLabel>达成条件回顾</SectionLabel>
                  <p className="mt-1 text-xs leading-6 text-muted">{selectedEntry.unlockHint}</p>
                </div>
              )}

              {selectedEntry.footnote && (
                <div className="border-l-2 border-amber/60 bg-well/45 px-3.5 py-2.5">
                  <p className="text-xs leading-6 text-muted">{selectedEntry.footnote}</p>
                </div>
              )}
            </div>

            {/* 个人历史计数 */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-line pt-3.5 sm:grid-cols-3">
              <div>
                <p className="font-mono text-[11px] text-foot">点亮日期</p>
                <p className="tabular-nums mt-0.5 font-mono text-xs text-fg">
                  {selectedUnlocked ? formatDate(selectedState?.unlockedAt) ?? '已点亮' : '—'}
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] text-foot">累计经历</p>
                <p className="tabular-nums mt-0.5 font-mono text-xs text-fg">
                  {selectedState && selectedState.count > 0
                    ? `${selectedState.count} 次`
                    : selectedUnlocked
                      ? '已记入'
                      : '0 次'}
                </p>
              </div>
              {typeof selectedState?.bestMonths === 'number' && selectedState.bestMonths > 0 && (
                <div>
                  <p className="font-mono text-[11px] text-foot">最长存活</p>
                  <p className="tabular-nums mt-0.5 font-mono text-xs text-gold">
                    {selectedState.bestMonths} 个月
                  </p>
                </div>
              )}
              {typeof selectedState?.maxFamiliarity === 'number' &&
                selectedState.maxFamiliarity > 0 && (
                  <div>
                    <p className="font-mono text-[11px] text-foot">最高熟悉度</p>
                    <p className="tabular-nums mt-0.5 font-mono text-xs text-amber">
                      {Math.round(selectedState.maxFamiliarity)}
                    </p>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
