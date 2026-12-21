import type { GameState } from '../types';
import { getBreed } from '../data/breeds';
import { getProvince } from '../data/regions';
import { getIndoorChapter, getIndoorScene, TOTAL_INDOOR_SCENES } from '../data/indoor';
import { FINAL_DAY_ITEMS } from '../data/adoption';
import { getSensoryLevel } from '../sensory/codec';
import { lookFromFlags } from '../renderer/pixel';
import { AudioToggle } from './AudioToggle';
import { DecodedText, Footnote } from './DecodedText';
import { SceneCanvas } from './SceneCanvas';
import { Button, Chip, SectionLabel, cn } from './ui';

interface IndoorViewProps {
  state: GameState;
  muted: boolean;
  onToggleAudio: () => void;
  onChapterChoice: (choiceId: string) => void;
  onFinalItem: (itemId: string) => void;
  onPet: () => void;
}

const CHOICE_KEYS = ['A', 'B', 'C'];

export function IndoorView({ state, muted, onToggleAudio, onChapterChoice, onFinalItem, onPet }: IndoorViewProps) {
  const breed = getBreed(state.breedId);
  const province = getProvince(state.provinceCode);
  const indoor = state.indoor;
  const level = getSensoryLevel(state);
  const look = lookFromFlags(state.flags);
  const isFinalDay = state.phase === 'final-day';

  if (!indoor && !isFinalDay) return null;

  const chapter = indoor?.chapter ?? 5;
  const chapterDef = chapter >= 1 && chapter <= 5 ? getIndoorChapter(chapter) : null;
  const sceneCount = chapterDef?.scenes.length ?? 0;
  const sceneIndex = sceneCount > 0 ? Math.max(0, Math.min(indoor?.sceneIndex ?? 0, sceneCount - 1)) : 0;
  const sceneDef = !isFinalDay && chapter >= 1 && chapter <= 4 ? getIndoorScene(chapter, sceneIndex) : null;
  const bond = indoor?.homeBond ?? 0;
  const completedScenes = isFinalDay ? TOTAL_INDOOR_SCENES : Math.max(0, (chapter - 1) * 3 + sceneIndex);

  return (
    <div className="atmosphere-indoor mx-auto min-h-[100dvh] w-full max-w-2xl px-4 pb-20 pt-4 sm:px-6">
      <header className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="font-serif text-xl font-normal text-gold">
              {state.truename ? `「${state.truename}」` : '家养'}
            </h1>
            <Chip tone="gold">感官 Lv.{level}</Chip>
          </div>
          <p className="tabular-nums mt-1 font-mono text-[11px] text-foot">
            {province.shortName} · {state.city} · 家养第 {Math.min(chapter, 5)} 章
            {chapterDef ? ` · ${chapterDef.title}` : ''}
            {!isFinalDay && sceneCount > 0 ? `（${sceneIndex + 1}/${sceneCount} 幕）` : ''}
          </p>
        </div>
        <AudioToggle muted={muted} onToggle={onToggleAudio} />
      </header>

      <section className="mt-4 overflow-hidden rounded-lg border border-gold/25 bg-card">
        <SceneCanvas
          urban={state.urban}
          month={state.month}
          climateZone={province.climateZone}
          indoor
          indoorChapter={chapter}
          seed={state.seed + chapter * 13 + sceneIndex * 7}
          breed={breed}
          look={{ ...look, newCollar: true }}
          onClick={onPet}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3.5 py-2.5">
          <div className="min-w-[160px] flex-1">
            <div className="mb-1 flex items-baseline justify-between">
              <span className="text-xs text-muted">家庭羁绊</span>
              <span className="tabular-nums font-mono text-xs text-gold">{Math.round(bond)}</span>
            </div>
            <div
              role="progressbar"
              aria-label="家庭羁绊"
              aria-valuenow={Math.round(bond)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-[4px] overflow-hidden rounded-[2px] bg-well"
            >
              <div
                className="h-full rounded-[2px] bg-gold transition-[width] duration-500"
                style={{ width: `${Math.min(100, Math.max(2, bond))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="tabular-nums font-mono text-[11px] text-foot">
              {isFinalDay ? '终章告别' : `${completedScenes + 1} / ${TOTAL_INDOOR_SCENES} 幕`}
            </span>
            <div className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: TOTAL_INDOOR_SCENES }).map((_, idx) => (
                <span
                  key={`indoor-dot-${idx}`}
                  className={cn(
                    'h-1.5 rounded-full transition-all',
                    idx < completedScenes
                      ? 'w-2 bg-gold/85'
                      : idx === completedScenes && !isFinalDay
                        ? 'w-3.5 bg-amber'
                        : 'w-1.5 bg-line-strong',
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {indoor?.lastOutcome && (
        <section
          key={`${indoor.log.length}-${indoor.lastOutcome.title}`}
          className="fade-up mt-4 border-l-2 border-gold bg-gold/[0.05] px-4 py-3"
        >
          <div className="flex items-center justify-between gap-2">
            <SectionLabel>上一幕回响 · {indoor.lastOutcome.title}</SectionLabel>
            <span
              className={cn(
                'tabular-nums font-mono text-[11px]',
                indoor.lastOutcome.bondDelta >= 0 ? 'text-gold' : 'text-amber',
              )}
            >
              羁绊 {indoor.lastOutcome.bondDelta >= 0 ? `+${indoor.lastOutcome.bondDelta}` : indoor.lastOutcome.bondDelta}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-6 text-fg/90">{indoor.lastOutcome.text}</p>
        </section>
      )}

      {isFinalDay ? (
        <main className="fade-up mt-6 border-t border-line pt-5">
          <div className="flex items-baseline justify-between gap-2">
            <SectionLabel>最后一天 · 体力只够做 2 件小事</SectionLabel>
            <span className="tabular-nums font-mono text-xs text-gold">已选 {state.finalDayChosen.length} / 2</span>
          </div>
          <h2 className="mt-2.5 font-serif text-2xl font-normal text-fg">屋子里很安静</h2>
          <p className="mt-3 text-[15px] leading-[1.85] text-fg/90">
            你比平时更早醒来。阳光落到地板上，慢慢挪向沙发角。身体很轻，也很累。
          </p>

          <div className="mt-5 space-y-2.5">
            {FINAL_DAY_ITEMS.map((item) => {
              const picked = state.finalDayChosen.includes(item.id);
              const blocked = !picked && state.finalDayChosen.length >= 2;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={picked || blocked}
                  onClick={() => onFinalItem(item.id)}
                  className={cn(
                    'min-h-[56px] w-full rounded-md border px-4 py-3 text-left transition-colors',
                    picked
                      ? 'border-gold/70 bg-gold/[0.1]'
                      : blocked
                        ? 'cursor-not-allowed border-line/50 opacity-40'
                        : 'border-line-strong/80 bg-card/70 hover:border-gold/60 hover:bg-well active:translate-y-px',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('text-sm', picked ? 'text-gold' : 'text-fg')}>{item.label}</span>
                    {picked && <span className="font-mono text-[11px] text-gold">已做</span>}
                  </div>
                  <span className="mt-1 block text-xs leading-5 text-muted">{item.description}</span>
                </button>
              );
            })}
          </div>
        </main>
      ) : (
        chapterDef &&
        sceneDef && (
          <main key={sceneDef.id} className="fade-up mt-6 border-t border-line pt-5">
            <SectionLabel>
              第 {chapterDef.chapter} 章 · {chapterDef.title} · {sceneDef.subtitle}
            </SectionLabel>
            <h2 className="mt-2.5 font-serif text-2xl font-normal text-fg">{sceneDef.title}</h2>
            <DecodedText className="mt-3.5" text={sceneDef.body} level={level} />
            <Footnote text={sceneDef.footnote} />

            <div className="mt-5 space-y-2.5">
              {sceneDef.choices.map((choice, idx) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onChapterChoice(choice.id)}
                  className="flex min-h-[56px] w-full items-start gap-3 rounded-md border border-line-strong/80 bg-card/70 px-3.5 py-3 text-left transition-[background-color,border-color,transform] duration-150 hover:border-gold/70 hover:bg-well active:translate-y-px"
                >
                  <span className="mt-0.5 shrink-0 font-mono text-[11px] text-gold">
                    {CHOICE_KEYS[idx] ?? idx + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-fg">{choice.label}</span>
                    <span className="mt-1 block text-xs leading-5 text-muted">{choice.detail}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3.5 font-mono text-[11px] leading-5 text-foot">
              本幕会推进 {sceneDef.timespan[0]}–{sceneDef.timespan[1]} 个月，生命网格会自动填上暖金方格。
            </p>
          </main>
        )
      )}

      {indoor && indoor.log.length > 0 && (
        <section className="mt-6 border-t border-line pt-4">
          <SectionLabel>屋檐下的记录 · {indoor.log.length} 幕</SectionLabel>
          <div className="mt-2.5 space-y-2">
            {indoor.log
              .slice(-6)
              .reverse()
              .map((record, index) => (
                <p key={`${record.chapter}-${record.scene ?? index}-${record.title}`} className="text-xs leading-6 text-muted">
                  <span className="tabular-nums mr-2 font-mono text-[11px] text-foot">
                    第 {record.chapter} 章{record.scene ? `·${record.scene}` : ''}
                  </span>
                  {record.text}
                </p>
              ))}
          </div>
        </section>
      )}

      <div className="mt-6 flex justify-center">
        <Button variant="quiet" className="text-xs" onClick={onPet}>
          轻轻点一下它
        </Button>
      </div>
    </div>
  );
}
