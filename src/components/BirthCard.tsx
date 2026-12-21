import type { ClimateZone, GameState } from '../types';
import { getBreed } from '../data/breeds';
import { ORIGIN_MAP } from '../data/meta';
import { getProvince, URBAN_MAP } from '../data/regions';
import { TEMPERAMENT_META } from '../data/siblings';
import { adaptabilityStageOf, ageLabel, cityTierOf } from '../engine';
import { lookFromFlags } from '../renderer/pixel';
import { FlapBoard } from './FlapBoard';
import { PetCanvas } from './PetCanvas';
import { SceneCanvas } from './SceneCanvas';
import { Button, Chip, SectionLabel } from './ui';

const CLIMATE_LABEL: Record<ClimateZone, string> = {
  'severe-cold': '严寒',
  'cold-temperate': '寒冷温带',
  'hot-summer-cold-winter': '夏热冬冷',
  'humid-subtropical': '湿热华南',
  'mild-plateau': '温和高原',
  arid: '干旱大温差',
};

export function BirthCard({ state, onBegin }: { state: GameState; onBegin: () => void }) {
  const breed = getBreed(state.breedId);
  const province = getProvince(state.provinceCode);
  const urban = URBAN_MAP[state.urban];
  const tier = cityTierOf(state);
  const difficulty = '★'.repeat(breed.difficultyTier) + '☆'.repeat(5 - breed.difficultyTier);
  const originName = ORIGIN_MAP[state.origin]?.name ?? '街头出生';
  const adaptStage = adaptabilityStageOf(state);

  return (
    <div className="atmosphere-night mx-auto min-h-[100dvh] w-full max-w-2xl px-5 pb-20 pt-5 sm:px-7">
      <header className="flex items-center justify-between border-b border-line pb-3.5">
        <SectionLabel>降生签 · 抽签落点</SectionLabel>
        <span className="tabular-nums font-mono text-[11px] text-foot">
          签号 {state.seed.toString(16).toUpperCase().slice(0, 8)}
        </span>
      </header>

      <section className="fade-up mt-5 overflow-hidden rounded-lg border border-line bg-card">
        <SceneCanvas
          urban={state.urban}
          territory={state.territory}
          month={state.month}
          climateZone={province.climateZone}
          timeOfDay="day"
          seed={state.seed}
          breed={breed}
          look={lookFromFlags(state.flags)}
        />
        <div className="border-t border-line px-4 py-4 sm:px-5">
          <div className="flex items-center justify-between">
            <SectionLabel>目的地站台翻牌</SectionLabel>
            <span className="font-mono text-[11px] text-foot">{state.year} 年 {state.month} 月</span>
          </div>
          <FlapBoard className="mt-3" text={`${province.shortName} ${state.city}`} />
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            <Chip tone="amber">{urban.name}</Chip>
            <Chip>{CLIMATE_LABEL[province.climateZone]}</Chip>
            <Chip>条例参考 {tier} 级</Chip>
            <Chip>限高 {province.heightLimitCm}cm</Chip>
          </div>
        </div>
      </section>

      <section className="mt-6 border-t border-line pt-5">
        <div className="flex items-start gap-4">
          <div className="shrink-0 rounded-md border border-line bg-card p-1.5">
            <PetCanvas breed={breed} width={84} scale={9} />
          </div>
          <div className="min-w-0">
            <h1 className="font-serif text-2xl font-normal text-fg">{breed.name}</h1>
            <p className="mt-1 font-mono text-xs text-foot">
              <span className="text-gold">{difficulty}</span> · {ageLabel(state.ageMonths)} · {state.sex === 'male' ? '公' : '母'} · {originName}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Chip tone={adaptStage.tone}>{adaptStage.label}</Chip>
            </div>
            <p className="mt-2 text-xs leading-6 text-muted">
              <span className="text-amber">{breed.passiveTrait.name}</span> · {breed.passiveTrait.description}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
          <div>
            <SectionLabel>当地条例 · 写实注脚</SectionLabel>
            <p className="mt-1.5 text-xs leading-6 text-muted">{province.regulationNote}</p>
          </div>
          <div>
            <SectionLabel>当地气候 · 写实注脚</SectionLabel>
            <p className="mt-1.5 text-xs leading-6 text-muted">{province.climateNote}</p>
          </div>
        </div>
      </section>

      {state.legacyEcho && (
        <section className="mt-5 border-l-2 border-gold bg-gold/[0.05] px-4 py-3.5">
          <p className="font-mono text-[11px] tracking-[0.16em] text-gold">前世爪印</p>
          <p className="mt-1.5 text-xs leading-6 text-fg/90">
            这条街上还留着一点旧气味——曾经有一只叫「{state.legacyEcho.name}」的同类也在这里找过饭。这一次，它留下了一次庇护。
          </p>
        </section>
      )}

      <section className="mt-6 border-t border-line pt-5">
        <div className="flex items-center justify-between">
          <SectionLabel>同窝 4 只 · 命运未揭晓</SectionLabel>
          <span className="font-mono text-[11px] text-foot">随月龄逐步暗记</span>
        </div>
        <div className="mt-3 divide-y divide-line border-y border-line">
          <div className="flex items-center justify-between bg-well/40 px-3 py-2.5">
            <span className="text-xs font-medium text-gold">你</span>
            <span className="font-mono text-[11px] text-foot">正在这条街上</span>
          </div>
          {state.litter.map((sib) => (
            <div key={sib.id} className="flex items-center justify-between px-3 py-2.5">
              <span className="text-xs text-muted">
                {sib.mark}
                <span className="ml-2 font-mono text-[11px] text-foot">
                  {TEMPERAMENT_META[sib.temperament].label}
                </span>
              </span>
              <span className="font-mono text-[11px] text-foot">命运未揭晓</span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-7">
        <Button block className="py-3.5 text-[15px]" onClick={onBegin}>
          开始这一生
        </Button>
        <p className="mt-3 text-center font-mono text-[11px] leading-5 text-foot">
          昼夜两步为一月。看懂下个月的风向，比运气更重要。
        </p>
      </div>
    </div>
  );
}
