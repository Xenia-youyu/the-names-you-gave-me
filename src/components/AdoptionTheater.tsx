import { useEffect, useState } from 'react';
import type { GameState } from '../types';
import { ADOPTION_STEPS } from '../data/adoption';
import { getBreed } from '../data/breeds';
import { getProvince } from '../data/regions';
import { getSensoryLevel } from '../sensory/codec';
import { AudioToggle } from './AudioToggle';
import { DecodedText, Footnote } from './DecodedText';
import { PetCanvas } from './PetCanvas';
import { lookFromFlags } from '../renderer/pixel';
import { Button, Chip, SectionLabel, cn } from './ui';

interface AdoptionTheaterProps {
  state: GameState;
  muted: boolean;
  onToggleAudio: () => void;
  onStep: (choiceId: string) => void;
  onName: (name: string) => void;
}

const CHOICE_KEYS = ['A', 'B', 'C'];

export function AdoptionTheater({ state, muted, onToggleAudio, onStep, onName }: AdoptionTheaterProps) {
  const breed = getBreed(state.breedId);
  const province = getProvince(state.provinceCode);
  const adoption = state.adoption;
  const step = adoption?.step ?? 1;
  const stepDef = ADOPTION_STEPS[step - 1];
  const level = getSensoryLevel(state);
  const [customName, setCustomName] = useState('');
  const [chosenName, setChosenName] = useState<string | null>(null);

  useEffect(() => {
    setChosenName(null);
    setCustomName('');
  }, [step]);

  const hearts = adoption?.hearts ?? 0;

  return (
    <div className="atmosphere-night relative mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col px-5 pb-12 pt-5 sm:px-6">
      <header className="flex items-center justify-between border-b border-line pb-3.5">
        <SectionLabel>航空箱 · 心跳试探</SectionLabel>
        <AudioToggle muted={muted} onToggle={onToggleAudio} />
      </header>

      <div className="mt-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((index) => (
              <span
                key={index}
                className={cn(
                  'h-2 w-2 rounded-full transition-colors',
                  index < Math.max(0, hearts) ? 'bg-amber' : 'bg-line-strong',
                )}
              />
            ))}
          </div>
          <span className="tabular-nums font-mono text-xs text-foot">信任 {hearts} / 4</span>
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          当前信任点数 {hearts} / 4
        </span>
        <Chip tone={step <= 3 ? 'amber' : 'gold'}>{step <= 3 ? `第 ${step} / 3 步` : '定名仪式'}</Chip>
      </div>

      <div className="mt-4 flex items-center gap-4 border-y border-line py-4">
        <div className="shrink-0 rounded-md border border-line bg-card p-2">
          <PetCanvas breed={breed} width={72} scale={8} look={lookFromFlags(state.flags)} />
        </div>
        <div className="min-w-0">
          <p className="font-serif text-lg text-fg">{breed.name}</p>
          <p className="mt-1 font-mono text-[11px] text-foot">
            {province.shortName} · {state.city} · {step <= 3 ? stepDef?.sensoryHint : '心跳：72 bpm'}
          </p>
          <p className="mt-1.5 text-xs leading-5 text-muted">
            {step <= 3 ? '箱壁很近，外面的街在后退。' : '有人把手放在箱门上，等你回应。'}
          </p>
        </div>
      </div>

      {step <= 3 && stepDef ? (
        <main key={step} className="fade-up mt-6 flex-1">
          <h1 className="font-serif text-2xl font-normal text-fg">{stepDef.title}</h1>
          <DecodedText className="mt-3.5" text={stepDef.body} level={level} />
          <Footnote text={stepDef.footnote} />

          <div className="mt-6 space-y-2.5">
            {stepDef.choices.map((choice, idx) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => onStep(choice.id)}
                className="flex min-h-[56px] w-full items-start gap-3 rounded-md border border-line-strong/80 bg-card/70 px-3.5 py-3 text-left transition-[background-color,border-color,transform] duration-150 hover:border-amber hover:bg-well active:translate-y-px"
              >
                <span className="mt-0.5 shrink-0 font-mono text-[11px] text-amber">
                  {CHOICE_KEYS[idx] ?? idx + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-fg">{choice.label}</span>
                    {choice.ending === 'flee' && (
                      <Chip tone={choice.id === 'stay-street' ? 'muted' : 'danger'}>
                        {choice.id === 'stay-street' ? '留在街上' : '可能离开'}
                      </Chip>
                    )}
                    {choice.ending === 'commit' && <Chip tone="gold">交付信任</Chip>}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted">{choice.detail}</span>
                </span>
              </button>
            ))}
          </div>

          {adoption && adoption.steps.length > 0 && (
            <div className="mt-6 border-t border-line pt-3.5">
              {adoption.steps.slice(-1).map((record) => (
                <p key={`${record.step}-${record.chose}`} className="text-xs leading-6 text-muted">
                  <span className="mr-2 font-mono text-[11px] text-foot">第 {record.step} 步</span>
                  {record.text}
                </p>
              ))}
            </div>
          )}
        </main>
      ) : (
        <main className="fade-up mt-6 flex-1">
          <h1 className="font-serif text-2xl font-normal text-fg">定名仪式</h1>
          <p className="mt-3 text-[15px] leading-[1.85] text-fg/90">
            他蹲下来，把几个名字一个一个念给你听。你听懂了——从这一刻起，人类语言在你耳中不再是噪音。
          </p>

          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="候选名字">
            {(adoption?.candidateNames ?? []).map((name) => {
              const selected = chosenName === name && customName.trim().length === 0;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setChosenName(name);
                    setCustomName('');
                  }}
                  className={cn(
                    'min-h-[44px] rounded-md border px-4 py-2 font-serif text-base transition-colors',
                    selected
                      ? 'border-gold bg-gold/[0.12] text-gold'
                      : 'border-line-strong bg-card text-fg hover:border-gold/60',
                  )}
                >
                  {name}
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <label htmlFor="true-name-input" className="block font-mono text-[11px] tracking-[0.16em] text-foot">
              或者，写下一个你愿意回应的名字
            </label>
            <input
              id="true-name-input"
              value={customName}
              onChange={(event) => setCustomName(event.target.value.slice(0, 12))}
              placeholder="最多 12 个字"
              aria-label="为它定下真名"
              className="mt-2 min-h-[44px] w-full rounded-md border border-line-strong bg-card px-3.5 py-2 text-sm text-fg outline-none placeholder:text-foot focus:border-gold"
            />
          </div>

          <Button
            block
            className="mt-6 py-3.5 text-[15px]"
            disabled={!chosenName && customName.trim().length === 0}
            onClick={() => onName(customName.trim() || chosenName || '')}
          >
            蹭过去，回应这个名字
          </Button>
          <p className="mt-3 text-center font-mono text-[11px] leading-5 text-foot">
            定名后，感官解码升至 Lv.3，进入 5 大章（12 幕 + 最后一天）家养岁月。
          </p>
        </main>
      )}
    </div>
  );
}
