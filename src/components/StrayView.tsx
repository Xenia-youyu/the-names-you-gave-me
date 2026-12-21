import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { ActionId, EventCategory, EventChoice, GameState, TerritoryId } from '../types';
import { getBreed } from '../data/breeds';
import { EVENT_MAP } from '../data/events';
import { URBAN_MAP, getProvince } from '../data/regions';
import { ACTIONS } from '../data/meta';
import { TERRITORY_MAP, familiarityStage } from '../data/territories';
import { TERRITORY_PERKS, isPerkActive, ownedPerksOf } from '../data/perks';
import { SOCIAL_HABIT_META, socialHabitOf } from '../data/social';
import { RELATION_LABEL, TEMPERAMENT_META } from '../data/siblings';
import { resolveActionCopy } from '../data/actionContext';
import { ACTION_MICRO_EVENT_MAP } from '../data/actionMicroEvents';
import {
  adaptabilityStageOf,
  ageLabel,
  previewWarnings,
  seasonLabel,
  seasonOf,
  strayActOf,
} from '../engine';
import { getSensoryLevel, resolveEchoText } from '../sensory/codec';
import { lookFromFlags } from '../renderer/pixel';
import { AudioToggle } from './AudioToggle';
import { DecodedText, Footnote } from './DecodedText';
import { SceneCanvas } from './SceneCanvas';
import { StatBars } from './StatBars';
import { Button, Chip, Panel, SectionLabel, cn } from './ui';

const ROLE_LABEL: Record<string, string> = {
  stray: '流浪者',
  'campus-cat': '高校编制猫',
  'factory-dog': '厂区看门狗',
  'street-boss': '片区老大',
  'temple-resident': '古寺长住客',
  indoor: '家养',
};

const CATEGORY_LABEL: Record<EventCategory, string> = {
  infant: '幼年',
  season: '四季',
  breed: '品种',
  regulation: '条例',
  branch: '命途',
  adoption: '机缘',
  indoor: '屋檐',
  legacy: '前世爪印',
  territory: '领地',
  social: '群落',
  generic: '街巷',
};

const SHELTER_LABEL = ['露宿', '简易窝', '稳窝'];
const CHOICE_KEYS = ['A', 'B', 'C', 'D'];

function canChoose(choice: EventChoice, state: GameState): boolean {
  const req = choice.requires;
  if (!req) return true;
  if (req.trust !== undefined && state.stats.trust < req.trust) return false;
  if (req.role && state.lifeRole !== req.role) return false;
  if (req.species && state.species !== req.species) return false;
  if (req.minShelterLevel !== undefined && state.shelterLevel < req.minShelterLevel) return false;
  if (req.healthy !== undefined && req.healthy !== state.stats.health >= 50) return false;
  return true;
}

interface StrayViewProps {
  state: GameState;
  muted: boolean;
  onToggleAudio: () => void;
  onAction: (id: ActionId) => void;
  onMigrate: (target: TerritoryId | 'stay') => void;
  onEventChoice: (choiceId: string) => void;
  onDismiss: () => void;
  onPet: () => void;
  /** V2.2：白天行动后挂起的 2 选 1 内嵌微抉择 */
  onMicroChoice: (choiceId: string) => void;
}

export function StrayView({
  state,
  muted,
  onToggleAudio,
  onAction,
  onMigrate,
  onEventChoice,
  onDismiss,
  onPet,
  onMicroChoice,
}: StrayViewProps) {
  const [drawer, setDrawer] = useState<'none' | 'litter' | 'names'>('none');
  const [warningsOpen, setWarningsOpen] = useState(false);
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railScrollable, setRailScrollable] = useState(false);
  const [railAtEnd, setRailAtEnd] = useState(false);
  const [petFeedback, setPetFeedback] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const settlementRef = useRef<HTMLDivElement | null>(null);
  const firstChoiceRef = useRef<HTMLButtonElement | null>(null);
  const petTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const breed = getBreed(state.breedId);
  const province = getProvince(state.provinceCode);
  const urban = URBAN_MAP[state.urban];
  const warnings = useMemo(() => previewWarnings(state), [state]);
  const season = seasonOf(state.month);
  const act = strayActOf(state.ageMonths);
  const level = getSensoryLevel(state);
  const look = lookFromFlags(state.flags);
  const territory = TERRITORY_MAP[state.territory];
  const stage = familiarityStage(state.territoryFamiliarity);
  const adaptStage = adaptabilityStageOf(state);
  const showAdaptMark = adaptStage.tone === 'amber' || Boolean(state.flags.wildHardened);
  const habit = SOCIAL_HABIT_META[socialHabitOf(state.socialScore)];
  const ownedPerks = ownedPerksOf(state);
  const night = state.timeOfDay === 'night';
  const migrating = state.migrationOptions !== null;
  const event = state.pendingEventId ? EVENT_MAP[state.pendingEventId] : undefined;
  const anyAvailable = event ? event.choices.some((choice) => canChoose(choice, state)) : false;
  const focusChoiceId = event
    ? anyAvailable
      ? event.choices.find((choice) => canChoose(choice, state))?.id
      : event.choices[0]?.id
    : undefined;
  const recentLogs = state.log.slice(-5).reverse();

  const hasEcologicalMarks =
    ownedPerks.length > 0 ||
    state.flags.internetFamous ||
    state.flags.neutered ||
    state.flags.hasFadedCollar ||
    state.flags.injured ||
    state.flags.sick ||
    Boolean(state.legacyEcho && state.legacyBoonsLeft > 0) ||
    Boolean(state.companionSiblingId) ||
    showAdaptMark;

  /** 当前结伴同窝（用于印记条与事件正文占位符） */
  const companion = state.companionSiblingId
    ? state.litter.find((s) => s.id === state.companionSiblingId)
    : undefined;
  const focusSiblingMark = state.activeSiblingId
    ? state.litter.find((s) => s.id === state.activeSiblingId)?.mark
    : undefined;

  useEffect(() => {
    if (event) firstChoiceRef.current?.focus();
  }, [event]);

  // 生态印记行溢出检测：仅在真的超出时给出「›」横滑入口，避免胶囊被硬裁切
  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const sync = () => {
      setRailScrollable(el.scrollWidth > el.clientWidth + 2);
      setRailAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
    };
    sync();
    el.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      el.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [hasEcologicalMarks, ownedPerks.length]);

  const scrollRail = () => {
    railRef.current?.scrollBy({ left: 160, behavior: 'smooth' });
  };

  useEffect(
    () => () => {
      if (petTimerRef.current) clearTimeout(petTimerRef.current);
    },
    [],
  );

  const handlePetClick = () => {
    onPet();
    setPetFeedback(true);
    if (petTimerRef.current) clearTimeout(petTimerRef.current);
    petTimerRef.current = setTimeout(() => setPetFeedback(false), 1100);
  };

  /** 弹窗内 Tab 循环，避免焦点跑到底层页面 */
  const makeTrapFocus =
    (containerRef: { current: HTMLDivElement | null }) =>
    (keyEvent: ReactKeyboardEvent<HTMLDivElement>) => {
      if (keyEvent.key !== 'Tab' || !containerRef.current) return;
      const nodes = containerRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (keyEvent.shiftKey && document.activeElement === first) {
        keyEvent.preventDefault();
        last.focus();
      } else if (!keyEvent.shiftKey && document.activeElement === last) {
        keyEvent.preventDefault();
        first.focus();
      }
    };

  return (
    <div
      className={cn(
        'relative mx-auto min-h-[100dvh] w-full max-w-2xl px-4 pb-20 pt-4 transition-colors duration-500 sm:px-6',
        night ? 'atmosphere-night' : 'atmosphere-day',
      )}
    >
      {/* 电影场记顶栏 */}
      <header className="flex items-start justify-between gap-3 border-b border-line pb-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h1 className="font-serif text-lg font-normal tracking-wide text-fg">
              {province.shortName} · {state.city}
            </h1>
            <span className="font-mono text-[11px] text-amber">
              {ROLE_LABEL[state.lifeRole] ?? state.lifeRole}
            </span>
          </div>
          <p className="tabular-nums mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[11px] text-foot">
            <span>
              {state.year}.{state.month} · {seasonLabel(season)} · {ageLabel(state.ageMonths)}
            </span>
            <span className="whitespace-nowrap text-muted">{act.name}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={cn(
              'inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 text-xs',
              night
                ? 'border-amber/35 bg-amber/[0.07] text-amber'
                : 'border-line-strong bg-card text-fg',
            )}
          >
            <i
              aria-hidden="true"
              className={cn('h-1.5 w-1.5 rounded-full', night ? 'bg-amber' : 'bg-gold')}
            />
            {night ? '夜晚' : '白天'}
          </span>
          <AudioToggle muted={muted} onToggle={onToggleAudio} />
        </div>
      </header>

      {/* 像素画幅舞台 + 紧致田野状态条 */}
      <section className="mt-3 overflow-hidden rounded-lg border border-line bg-card">
        <SceneCanvas
          urban={state.urban}
          month={state.month}
          climateZone={province.climateZone}
          shelterLevel={state.shelterLevel}
          seed={state.seed + state.ageMonths * 31}
          breed={breed}
          look={look}
          territory={state.territory}
          timeOfDay={state.timeOfDay}
          excited={petFeedback}
          onClick={handlePetClick}
        />
        <div className="flex items-start justify-between gap-2.5 border-t border-line px-3.5 py-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
              <span className="font-serif text-fg">{territory.name}</span>
              <span className="tabular-nums font-mono text-[11px] text-foot">
                {stage.label} {Math.round(state.territoryFamiliarity)}
              </span>
              <span className="font-mono text-[11px] text-muted">{habit.name}</span>
              <span className="font-mono text-[11px] text-foot">
                {SHELTER_LABEL[state.shelterLevel]} · {urban.short} · Lv.{level}
              </span>
            </div>
            {!hasEcologicalMarks && (
              <p className="mt-0.5 text-[11px] leading-4 text-foot">{stage.hint}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handlePetClick}
            className="min-h-[32px] shrink-0 rounded-[4px] border border-line px-2.5 py-1 font-mono text-[11px] text-foot transition-colors hover:border-line-strong hover:text-fg"
          >
            {petFeedback ? (state.species === 'cat' ? '呼噜…' : '轻喘…') : '轻触'}
          </button>
        </div>

        {/* 生态印记行：单行横向滑动，首屏优先留给 6 格行动 */}
        {hasEcologicalMarks && (
          <div className="relative border-t border-line/80 bg-ink/35">
            <div
              ref={railRef}
              className="flex flex-nowrap items-center gap-1.5 overflow-x-auto px-3.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {ownedPerks.map((perk) => {
                const active = isPerkActive(perk, state);
                const meta = TERRITORY_PERKS[perk];
                return (
                  <Chip
                    key={perk}
                    tone={active ? 'gold' : 'muted'}
                    className="shrink-0"
                    title={`${meta.label}：${active ? meta.benefit : meta.pauseLabel ?? '暂时不可用'}`}
                  >
                    {meta.shortLabel} · {active ? '生效中' : '断档'}
                  </Chip>
                );
              })}
              {state.flags.internetFamous && (
                <Chip tone="amber" className="shrink-0" title="照片曾被传到互联网上，短暂被很多人记住过">
                  小有名气
                </Chip>
              )}
              {state.flags.neutered && (
                <Chip tone="gold" className="shrink-0" title="已绝育 / 剪耳">
                  已绝育
                </Chip>
              )}
              {state.flags.hasFadedCollar && (
                <Chip tone="danger" className="shrink-0" title="褪色旧项圈">
                  旧项圈
                </Chip>
              )}
              {state.flags.injured && (
                <Chip tone="danger" className="shrink-0">
                  外伤
                </Chip>
              )}
              {state.flags.sick && (
                <Chip tone="danger" className="shrink-0">
                  生病
                </Chip>
              )}
              {state.legacyEcho && state.legacyBoonsLeft > 0 && (
                <Chip tone="gold" className="shrink-0" title="前世爪印">
                  爪印 ×{state.legacyBoonsLeft}
                </Chip>
              )}
              {showAdaptMark && (
                <Chip
                  tone={adaptStage.tone}
                  className="shrink-0"
                  title={
                    state.flags.wildHardened
                      ? '曾是初离温室的娇弱出身，已在风雪里完成脱娇野化'
                      : '初期野外适应性偏低，街头负面损耗更重；随月龄与熟悉度增长会逐步野化'
                  }
                >
                  {adaptStage.shortLabel}
                </Chip>
              )}
              {companion && (
                <Chip
                  tone="gold"
                  className="shrink-0"
                  title={`正与「${companion.mark}」短暂结伴，寒夜里多一分暖意`}
                >
                  同窝作伴
                </Chip>
              )}
            </div>
            {railScrollable && !railAtEnd && (
              <button
                type="button"
                aria-label="查看更多生态印记"
                onClick={scrollRail}
                className="absolute inset-y-0 right-0 flex w-9 items-center justify-center bg-ink/95 font-mono text-sm text-amber transition-colors hover:text-fg"
              >
                ›
              </button>
            )}
          </div>
        )}
      </section>

      {/* 白天轻结算回响与微数值变动 */}
      {night && state.dayActionNote && (
        <div className="fade-up mt-2.5 border-l-2 border-amber/60 pl-3">
          <p className="text-xs leading-6 text-muted">
            <span className="mr-1.5 font-mono text-[11px] text-foot">白天回响</span>
            {state.dayActionNote}
          </p>
          {state.dayActionEffects.length > 0 && (
            <p className="tabular-nums mt-0.5 font-mono text-[11px] text-foot">
              {state.dayActionEffects.join(' · ')}
            </p>
          )}
        </div>
      )}

      {/* 下月风向预告：平月压为单行，有大考自然展开 */}
      <section className="mt-2.5 border-t border-line pt-2.5">
        {warnings.length === 0 ? (
          <div className="flex items-baseline justify-between gap-2">
            <SectionLabel>下月风向</SectionLabel>
            <p className="text-xs text-foot">风向平稳，暂无明显大考。</p>
          </div>
        ) : (
          <div>
            {/* 折叠摘要：首屏优先留给 6 格行动，细读由玩家主动展开 */}
            <div className="flex items-baseline justify-between gap-2">
              <p className="min-w-0 truncate text-xs">
                <span className="mr-2 font-mono text-[11px] tracking-[0.16em] text-foot">下月风向</span>
                <span className="tabular-nums text-amber">{warnings[0].month} 月</span>
                <span className="mx-1 text-foot">·</span>
                <span className="text-fg">{warnings[0].title}</span>
                {warnings.length > 1 && (
                  <span className="ml-1 text-foot">等 {warnings.length} 项</span>
                )}
              </p>
              <button
                type="button"
                aria-expanded={warningsOpen}
                onClick={() => setWarningsOpen((value) => !value)}
                className="shrink-0 py-0.5 font-mono text-[11px] text-foot underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg"
              >
                {warningsOpen ? '收起' : '细看'}
              </button>
            </div>
            {warningsOpen && (
              <div className="fade-up mt-2 space-y-2.5">
                {warnings.map((warning) => (
                  <div
                    key={`${warning.type}-${warning.month}`}
                    className="border-l-2 border-amber bg-amber/[0.04] py-1.5 pl-3 pr-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-fg">{warning.title}</span>
                      <span className="tabular-nums font-mono text-[11px] text-amber">
                        {warning.month} 月 · 强度 {Math.round(warning.severity * 100)}
                      </span>
                    </div>
                    <p className="mt-1 font-serif text-xs italic leading-5 text-muted">
                      {warning.sensory}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-foot">{warning.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 六项核心刻度 */}
      <section className="mt-3 border-t border-line pt-3">
        <StatBars stats={state.stats} showHeat={state.lifeRole !== 'indoor'} />
      </section>

      {/* 行动与同城迁移 */}
      <section className="mt-3 border-t border-line pt-3">
        <div className="flex items-baseline justify-between">
          <SectionLabel>{night ? '夜色里做什么' : '白天做什么'}</SectionLabel>
          <span className="font-mono text-[11px] text-foot">{night ? '夜间 6 选 1' : '白天 6 选 1'}</span>
        </div>

        {migrating && (
          <Panel className="fade-up mt-3 border-amber/40">
            <SectionLabel>探路 · 同城相邻领地</SectionLabel>
            <p className="mt-1.5 text-xs leading-5 text-muted">
              搬去新领地后，熟悉度会落回初来乍到、庇护窝需重搭；原领地熟人关系会为你暂存。
            </p>
            <div className="mt-3 space-y-2">
              {(state.migrationOptions ?? []).map((id) => {
                const def = TERRITORY_MAP[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onMigrate(id)}
                    className="w-full rounded-md border border-line-strong bg-ink/50 px-3.5 py-3 text-left transition-colors hover:border-amber/70 hover:bg-well active:translate-y-px"
                  >
                    <span className="block font-serif text-sm text-fg">{def.name}</span>
                    <span className="mt-1 block text-xs leading-5 text-muted">{def.sensory}</span>
                    <span className="tabular-nums mt-1.5 block font-mono text-[11px] text-foot">
                      食源 ×{def.foodMultiplier} · 警戒 ×{def.enforcementMultiplier} · 领养曝光{' '}
                      {def.adoptionBias > 0 ? '+' : ''}
                      {def.adoptionBias}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onMigrate('stay')}
                className="w-full rounded-md border border-amber/50 bg-amber/[0.07] px-3.5 py-3 text-left transition-colors hover:border-amber active:translate-y-px"
              >
                <span className="block text-sm text-fg">留在原地，再把这条街走一遍</span>
                <span className="mt-1 block text-xs leading-5 text-muted">不搬家，把熟悉的路线记得更牢。</span>
              </button>
            </div>
          </Panel>
        )}

        {/* V2.2：白天行动后挂起的内嵌微抉择卡片 */}
        {state.pendingMicroEventId && (() => {
          const micro = ACTION_MICRO_EVENT_MAP[state.pendingMicroEventId];
          if (!micro) return null;
          return (
            <Panel className="fade-up mt-2.5 border-amber/45 bg-amber/[0.04]">
              <div className="mb-2">
                <SectionLabel>{micro.eyebrow}</SectionLabel>
                <h3 className="mt-1 font-serif text-base leading-snug text-fg">{micro.title}</h3>
              </div>
              <p className="text-xs leading-6 text-muted">{micro.body}</p>
              <div className="mt-3 grid grid-cols-1 gap-2">
                {micro.choices.map((choice, idx) => {
                  const soft = choice.requires;
                  const trustOk = !soft?.minTrust || state.stats.trust >= soft.minTrust;
                  const healthOk = !soft?.minHealth || state.stats.health >= soft.minHealth;
                  const moodOk = !soft?.minMood || state.stats.mood >= soft.minMood;
                  const hungerOk = !soft?.maxHunger || state.stats.hunger <= soft.maxHunger;
                  const speciesOk = !soft?.species || state.species === soft.species;
                  const allOk = trustOk && healthOk && moodOk && hungerOk && speciesOk;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => onMicroChoice(choice.id)}
                      className={cn(
                        'flex min-h-[48px] items-start gap-3 rounded-md border px-3.5 py-2.5 text-left transition-[background-color,border-color,transform] duration-150 active:translate-y-px active:scale-[0.985]',
                        allOk
                          ? 'border-amber/60 bg-ink/40 hover:border-amber hover:bg-well'
                          : 'border-line/70 bg-card/50 hover:border-amber/40',
                      )}
                    >
                      <span className="mt-0.5 shrink-0 font-mono text-[11px] text-amber">
                        {CHOICE_KEYS[idx] ?? idx + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-medium text-fg">{choice.label}</span>
                        <span className="mt-0.5 block text-[11px] leading-[1.5] text-muted">{choice.detail}</span>
                        {!allOk && (
                          <span className="mt-0.5 block font-mono text-[10px] text-foot">条件不足，但仍可尝试</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Panel>
          );
        })()}

        <div
          className={cn(
            'mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3',
            (migrating || Boolean(state.pendingMicroEventId && ACTION_MICRO_EVENT_MAP[state.pendingMicroEventId])) &&
              'pointer-events-none opacity-35',
          )}
        >
          {ACTIONS.map((action, index) => {
            const locked = action.requiresTrust !== undefined && state.stats.trust < action.requiresTrust;
            const microBlocking = Boolean(
              state.pendingMicroEventId && ACTION_MICRO_EVENT_MAP[state.pendingMicroEventId],
            );
            // V2.2：优先用动态语境文案
            const copy = resolveActionCopy(action.id, state);
            const label = copy.label;
            const description = copy.description;
            return (
              <button
                key={action.id}
                type="button"
                disabled={locked || migrating || microBlocking}
                onClick={() => onAction(action.id)}
                className={cn(
                  'group flex min-h-[82px] flex-col justify-between rounded-md border px-3 py-2.5 text-left transition-[background-color,border-color,transform] duration-150',
                  locked
                    ? 'cursor-not-allowed border-line/60 bg-card/30 opacity-45'
                    : 'border-line bg-card/80 hover:border-amber/65 hover:bg-well active:translate-y-px active:scale-[0.985]',
                )}
              >
                <div className="flex w-full items-baseline justify-between gap-2">
                  <span className="text-[13px] font-medium text-fg transition-colors group-hover:text-gold">
                    {label}
                  </span>
                  <span className="tabular-nums font-mono text-[10px] text-foot">0{index + 1}</span>
                </div>
                <span className="mt-1.5 block text-[11px] leading-[1.45] text-muted">
                  {locked ? `需要亲人度 ${action.requiresTrust}` : description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 同窝暗记 & 名字账本 */}
      <section className="mt-4 flex gap-2 border-t border-line pt-4">
        <Button
          variant="ghost"
          aria-expanded={drawer === 'litter'}
          className={cn('flex-1 text-xs', drawer === 'litter' && 'border-amber/60 bg-well text-fg')}
          onClick={() => setDrawer(drawer === 'litter' ? 'none' : 'litter')}
        >
          同窝暗记
        </Button>
        <Button
          variant="ghost"
          aria-expanded={drawer === 'names'}
          className={cn('flex-1 text-xs', drawer === 'names' && 'border-amber/60 bg-well text-fg')}
          onClick={() => setDrawer(drawer === 'names' ? 'none' : 'names')}
        >
          名字账本 · {state.names.length}
        </Button>
      </section>

      {drawer === 'litter' && (
        <Panel className="fade-up mt-2.5">
          <SectionLabel>同窝 4 只 · 只记下已揭晓的部分</SectionLabel>
          <div className="mt-3 divide-y divide-line border-y border-line">
            {state.litter.map((sib) => {
              const revealed = sib.milestones.filter((m) => m.revealed);
              return (
                <div key={sib.id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                      <span className="text-xs text-fg">{sib.mark}</span>
                      <span
                        className="font-mono text-[11px] text-muted"
                        title={TEMPERAMENT_META[sib.temperament].hint}
                      >
                        {TEMPERAMENT_META[sib.temperament].label}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-foot">
                      {RELATION_LABEL[sib.relation] ?? '未再见'}
                    </span>
                  </div>
                  {revealed.length > 0 && (
                    <p className="tabular-nums mt-0.5 font-mono text-[10px] text-foot">
                      已走过 {revealed[revealed.length - 1].ageMonths} 月龄
                    </p>
                  )}
                  {revealed.map((m) => (
                    <p key={`${m.ageMonths}-${m.text}`} className="mt-1 text-xs leading-5 text-muted">
                      <span className="tabular-nums mr-1.5 font-mono text-[11px] text-foot">
                        {m.ageMonths} 月龄
                      </span>
                      {m.text}
                      {(m.kind === 'encounter' || m.kind === 'altered') && (
                        <span className="ml-1.5 text-gold">· 亲历</span>
                      )}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
          <p className="mt-3 font-mono text-[11px] text-foot">终局会揭晓它们各自的结局。</p>
        </Panel>
      )}

      {drawer === 'names' && (
        <Panel className="fade-up mt-2.5">
          <SectionLabel>名字账本</SectionLabel>
          {state.names.length === 0 ? (
            <p className="mt-2.5 text-xs leading-6 text-muted">
              还没有人给你留下名字。你只是一只「咪咪」或者「喂」。
            </p>
          ) : (
            <div className="mt-3 divide-y divide-line border-y border-line">
              {state.names.map((entry) => (
                <div key={entry.id} className="flex items-baseline justify-between gap-3 py-2.5">
                  <span className={cn('font-serif text-sm', entry.isTrueName ? 'text-gold' : 'text-fg')}>
                    「{entry.name}」
                  </span>
                  <span className="tabular-nums text-right font-mono text-[11px] text-foot">
                    {entry.giver} · {entry.ageMonths} 月龄
                    {entry.isTrueName && <span className="ml-1.5 text-gold">真名</span>}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}

      {/* 最近经历流水 */}
      <section className="mt-5 border-t border-line pt-4">
        <SectionLabel>最近记录</SectionLabel>
        <div className="mt-2.5 space-y-2">
          {recentLogs.map((entry, idx) => (
            <p
              key={entry.id}
              className={cn('text-xs leading-6', idx === 0 ? 'text-fg/90' : 'text-muted')}
            >
              <span className="tabular-nums mr-2.5 font-mono text-[11px] text-foot">{entry.ageMonths}月</span>
              {entry.text}
            </p>
          ))}
        </div>
      </section>

      {/* 事件遭遇书页弹窗 */}
      {event && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/85 px-3 pb-4 backdrop-blur-sm sm:items-center sm:px-5 sm:pb-0">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="stray-event-title"
            onKeyDown={makeTrapFocus(dialogRef)}
            className="sheet-rise thin-scroll max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-lg border border-line-strong border-t-2 border-t-amber bg-card p-5 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <SectionLabel>境遇 · {CATEGORY_LABEL[event.category] ?? '街巷'}</SectionLabel>
              <span className="font-mono text-[11px] text-foot">感官 Lv.{level}</span>
            </div>

            <h2 id="stray-event-title" className="mt-4 font-serif text-xl font-normal leading-snug text-fg sm:text-2xl">
              {event.title}
            </h2>

            <DecodedText
              className="mt-3.5"
              text={resolveEchoText(event.body, state.legacyEcho?.name, focusSiblingMark)}
              level={level}
            />

            <div className="mt-5 space-y-2 border-t border-line pt-4">
              {event.choices.map((choice, idx) => {
                const available = anyAvailable ? canChoose(choice, state) : true;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    ref={choice.id === focusChoiceId ? firstChoiceRef : undefined}
                    disabled={!available}
                    onClick={() => onEventChoice(choice.id)}
                    className={cn(
                      'flex min-h-[48px] w-full items-start gap-3 rounded-md border px-3.5 py-3 text-left transition-[background-color,border-color,transform] duration-150',
                      available
                        ? 'border-line-strong/80 bg-ink/40 hover:border-amber hover:bg-well active:translate-y-px'
                        : 'cursor-not-allowed border-line/50 opacity-40',
                    )}
                  >
                    <span className="mt-0.5 shrink-0 font-mono text-[11px] text-amber">
                      {CHOICE_KEYS[idx] ?? idx + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-snug text-fg">{choice.label}</span>
                      {choice.detail && (
                        <span className="mt-1 block text-xs leading-5 text-muted">{choice.detail}</span>
                      )}
                      {!available && (
                        <span className="mt-1 block font-mono text-[11px] text-foot">当前状态下做不到</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 事件结算书页弹窗 */}
      {!event && state.lastOutcome && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/85 px-3 pb-4 backdrop-blur-sm sm:items-center sm:px-5 sm:pb-0">
          <div
            ref={settlementRef}
            role="dialog"
            aria-modal="true"
            aria-label="事件结算"
            onKeyDown={makeTrapFocus(settlementRef)}
            className="sheet-rise thin-scroll max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-lg border border-line-strong border-t-2 border-t-gold/80 bg-card p-5 sm:p-6"
          >
            <SectionLabel className="border-b border-line pb-2.5">事件结算</SectionLabel>
            <DecodedText className="mt-4" text={state.lastOutcome.text} level={level} />
            {state.lastOutcome.effects.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {state.lastOutcome.effects.map((effect, index) => (
                  <Chip key={`${effect}-${index}`}>{effect}</Chip>
                ))}
              </div>
            )}
            <Footnote text={state.lastOutcome.footnote} />
            <Button block className="mt-5" autoFocus onClick={onDismiss}>
              继续
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
