import { useState } from 'react';
import type { OriginBackground, Species, UrbanTier } from '../types';
import {
  initialWildAdaptability,
  primaryOriginForBreed,
  type BirthOptions,
} from '../engine';
import { BREEDS, getBreed } from '../data/breeds';
import { PROVINCES, URBAN_TIERS } from '../data/regions';
import { ORIGINS } from '../data/meta';
import { PetCanvas } from './PetCanvas';
import { Button, Chip, SectionLabel, cn } from './ui';

interface CustomSetupProps {
  onBack: () => void;
  onStart: (options: BirthOptions) => void;
}

const ORIGIN_IDS: OriginBackground[] = ['born-outdoors', 'abandoned', 'lost', 'breeder-reject'];

export function CustomSetup({ onBack, onStart }: CustomSetupProps) {
  const [species, setSpecies] = useState<Species>('cat');
  const [breedId, setBreedId] = useState<string>('cat-lihua');
  const [provinceCode, setProvinceCode] = useState<string>('BJ');
  const [urban, setUrban] = useState<UrbanTier>('metro-core');
  const [origin, setOrigin] = useState<OriginBackground>('born-outdoors');

  const province = PROVINCES.find((p) => p.code === provinceCode) ?? PROVINCES[0];
  const [city, setCity] = useState<string>(province.cities[0].name);
  const breed = getBreed(breedId);
  const breeds = BREEDS.filter((b) => b.species === species);
  const urbanMeta = URBAN_TIERS.find((u) => u.id === urban) ?? URBAN_TIERS[0];
  const originMeta = ORIGINS.find((o) => o.id === origin) ?? ORIGINS[0];

  const selectBreed = (nextBreedId: string) => {
    setBreedId(nextBreedId);
    const nextBreed = getBreed(nextBreedId);
    setOrigin(primaryOriginForBreed(nextBreed));
  };

  const switchSpecies = (next: Species) => {
    setSpecies(next);
    const first = BREEDS.find((b) => b.species === next);
    if (first) selectBreed(first.id);
  };

  const switchProvince = (code: string) => {
    setProvinceCode(code);
    const next = PROVINCES.find((p) => p.code === code) ?? PROVINCES[0];
    setCity(next.cities[0].name);
  };

  const difficulty = '★'.repeat(breed.difficultyTier) + '☆'.repeat(5 - breed.difficultyTier);
  const initAdapt = initialWildAdaptability(breed, origin);
  const adaptChip =
    initAdapt < 0.56
      ? { label: '初离温室 · 野外脆弱', tone: 'amber' as const }
      : initAdapt < 0.78
        ? { label: '渐识街巷 · 适应偏弱', tone: 'muted' as const }
        : { label: '适应街头 · 皮实耐造', tone: 'muted' as const };

  return (
    <div className="atmosphere-night mx-auto min-h-[100dvh] w-full max-w-3xl px-5 pb-20 pt-5 sm:px-7">
      <header className="flex items-center justify-between border-b border-line pb-3.5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[36px] text-xs text-muted transition-colors hover:text-fg"
        >
          ← 返回封面
        </button>
        <SectionLabel>自由设定 · 自定风雪</SectionLabel>
        <span className="w-14" aria-hidden="true" />
      </header>

      <div className="mt-6">
        <h1 className="font-serif text-2xl font-normal tracking-wide text-fg sm:text-3xl">
          把它落在你选定的风雪里
        </h1>
        <p className="mt-2 text-xs leading-6 text-muted">
          锁定物种、品种、省市、城乡梯度与出身背景；生存规则与概率仍由同一套引擎演算。
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <SectionLabel>物种与品种</SectionLabel>
            <div className="inline-flex rounded-md border border-line bg-card p-0.5" role="group" aria-label="选择物种">
              {(['cat', 'dog'] as Species[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={species === item}
                  onClick={() => switchSpecies(item)}
                  className={cn(
                    'min-h-[34px] rounded-[4px] px-4 text-xs transition-colors',
                    species === item ? 'bg-amber text-[#18110C] font-medium' : 'text-muted hover:text-fg',
                  )}
                >
                  {item === 'cat' ? '猫' : '狗'}
                </button>
              ))}
            </div>
          </div>

          <div className="thin-scroll max-h-[350px] space-y-2 overflow-y-auto pr-1">
            {breeds.map((item) => {
              const selected = item.id === breedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectBreed(item.id)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-md border px-3 py-2.5 text-left transition-colors',
                    selected
                      ? 'border-amber/70 bg-amber/[0.08]'
                      : 'border-line bg-card/60 hover:border-line-strong hover:bg-card',
                  )}
                >
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-line bg-ink/55">
                    <PetCanvas breed={item} width={36} scale={3} animated={selected} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-sm text-fg">{item.name}</span>
                      <span className="shrink-0 font-mono text-[11px] text-gold" aria-label={`难度 ${item.difficultyTier} 星`}>
                        {'★'.repeat(item.difficultyTier)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">{item.passiveTrait.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-5">
          <div>
            <SectionLabel className="mb-2.5">省市落点</SectionLabel>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="custom-province" className="mb-1 block text-[11px] text-foot">
                  省份
                </label>
                <select
                  id="custom-province"
                  value={provinceCode}
                  onChange={(event) => switchProvince(event.target.value)}
                  className="min-h-[44px] w-full rounded-md border border-line-strong bg-card px-3 text-sm text-fg outline-none transition-colors focus:border-amber"
                >
                  {PROVINCES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="custom-city" className="mb-1 block text-[11px] text-foot">
                  代表城市
                </label>
                <select
                  id="custom-city"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="min-h-[44px] w-full rounded-md border border-line-strong bg-card px-3 text-sm text-fg outline-none transition-colors focus:border-amber"
                >
                  {province.cities.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="mt-2 border-l-2 border-line pl-3 text-xs leading-5 text-foot">{province.regulationNote}</p>
          </div>

          <div>
            <SectionLabel className="mb-2.5">城乡梯度</SectionLabel>
            <div className="grid grid-cols-2 gap-2">
              {URBAN_TIERS.map((item) => {
                const selected = urban === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setUrban(item.id)}
                    className={cn(
                      'min-h-[54px] rounded-md border px-3 py-2 text-left transition-colors',
                      selected
                        ? 'border-amber/70 bg-amber/[0.08] text-fg'
                        : 'border-line bg-card/50 text-muted hover:border-line-strong hover:text-fg',
                    )}
                  >
                    <span className="block text-xs">{item.name}</span>
                    <span className="tabular-nums mt-0.5 block font-mono text-[11px] text-foot">
                      执法 ×{item.enforcementMultiplier}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <SectionLabel className="mb-2.5">出身背景</SectionLabel>
            <div className="grid grid-cols-2 gap-2">
              {ORIGIN_IDS.map((id) => {
                const item = ORIGINS.find((o) => o.id === id);
                if (!item) return null;
                const selected = origin === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setOrigin(id)}
                    className={cn(
                      'min-h-[44px] rounded-md border px-3 py-2 text-left text-xs transition-colors',
                      selected
                        ? 'border-amber/70 bg-amber/[0.08] text-fg'
                        : 'border-line bg-card/50 text-muted hover:border-line-strong hover:text-fg',
                    )}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 border-l-2 border-line pl-3 text-xs leading-5 text-foot">{originMeta.attributeHint}</p>
          </div>
        </section>
      </div>

      <div className="mt-7 flex items-center gap-4 border-y border-line py-4">
        <div className="shrink-0 rounded-md border border-line bg-card p-1.5">
          <PetCanvas breed={breed} width={68} scale={8} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif text-lg text-fg">{breed.name}</span>
            <Chip tone="gold">{difficulty}</Chip>
            <Chip tone={adaptChip.tone}>{adaptChip.label}</Chip>
            {breed.shoulderHeightCm > 0 && <Chip>肩高 {breed.shoulderHeightCm}cm</Chip>}
            {breed.isRestrictedBreed && <Chip tone="danger">常列禁养名录</Chip>}
          </div>
          <p className="mt-1.5 text-xs leading-6 text-muted">
            <span className="text-amber">{breed.passiveTrait.name}</span> · {breed.passiveTrait.description}
          </p>
          <p className="mt-1 font-mono text-[11px] text-foot">
            {province.shortName} · {city} · {urbanMeta.short} · 参考限高 {province.heightLimitCm}cm
          </p>
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <Button variant="ghost" onClick={onBack} className="flex-1">
          返回
        </Button>
        <Button className="flex-[2]" onClick={() => onStart({ species, breedId, provinceCode, city, urban, origin })}>
          在这一格降生
        </Button>
      </div>
    </div>
  );
}
