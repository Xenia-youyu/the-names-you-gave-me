import { useEffect, useMemo, useState } from 'react';
import type { AchievementMap, ChallengeMap, CodexCategory, CodexProgressMap, LifeArchive } from '../types';
import { ACHIEVEMENT_MAP, ACHIEVEMENTS } from '../data/achievements';
import { getBreed } from '../data/breeds';
import { CODEX_ENTRY_MAP } from '../data/codex';
import { ENDING_LABELS, TEXTURE_MAP } from '../data/meta';
import { URBAN_MAP } from '../data/regions';
import { CHALLENGES } from '../data/challenges';
import { TEMPERAMENT_META } from '../data/siblings';
import { displayNameOf } from '../sensory/codec';
import { ageLabel, computeCareerStats, computeCodexProgress } from '../engine';
import { defaultLook } from '../renderer/look';
import { downloadPoster, POSTER_TEMPLATES, renderPoster, type PosterKind, type PosterRatio } from '../renderer/poster';
import { LifeGrid, LifeGridLegend } from './LifeGrid';
import { PetCanvas } from './PetCanvas';
import { Button, Chip, Panel, SectionLabel, cn } from './ui';

interface ArchiveViewProps {
  archives: LifeArchive[];
  archive: LifeArchive | null;
  challenges: ChallengeMap;
  codex?: CodexProgressMap;
  achievements?: AchievementMap;
  onOpenArchive: (archive: LifeArchive) => void;
  onBack: () => void;
  onNewLife: () => void;
  onChallenges: () => void;
  onOpenCodex?: (category?: CodexCategory) => void;
}

const FATE_LABEL = {
  indoor: '进入家庭',
  stray: '留在街头',
  lost: '不知去向',
  dead: '没有活下来',
} as const;

function PosterStudio({ archive }: { archive: LifeArchive }) {
  const [kind, setKind] = useState<PosterKind>('archive');
  const [ratio, setRatio] = useState<PosterRatio>('4:5');
  const [src, setSrc] = useState('');

  useEffect(() => {
    const canvas = renderPoster(kind, ratio, archive);
    setSrc(canvas.toDataURL('image/png'));
  }, [kind, ratio, archive]);

  return (
    <Panel>
      <div className="flex items-center justify-between gap-2">
        <SectionLabel>分享海报 · 离线生成</SectionLabel>
        <div className="flex gap-1.5" role="group" aria-label="选择海报比例">
          {(['4:5', '9:16'] as PosterRatio[]).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={ratio === item}
              onClick={() => setRatio(item)}
              className={cn(
                'min-h-[32px] rounded-[4px] border px-2.5 font-mono text-[11px] transition-colors',
                ratio === item
                  ? 'border-amber/70 bg-amber/[0.1] text-amber'
                  : 'border-line text-foot hover:border-line-strong hover:text-fg',
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {POSTER_TEMPLATES.map((template) => {
          const active = kind === template.id;
          return (
            <button
              key={template.id}
              type="button"
              aria-pressed={active}
              onClick={() => setKind(template.id)}
              className={cn(
                'min-h-[42px] rounded-md border px-3 py-2 text-left text-xs transition-colors',
                active
                  ? 'border-amber/70 bg-amber/[0.08] text-fg'
                  : 'border-line bg-ink/40 text-muted hover:border-line-strong hover:text-fg',
              )}
            >
              {template.name}
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-xs leading-5 text-foot">
        {POSTER_TEMPLATES.find((template) => template.id === kind)?.description}
      </p>

      <div className="mt-3 overflow-hidden rounded-md border border-line bg-ink">
        {src && <img src={src} alt="生命档案海报预览" className="block h-auto w-full" />}
      </div>

      <Button block className="mt-3.5" onClick={() => downloadPoster(kind, ratio, archive)}>
        下载 {ratio} 海报图
      </Button>
    </Panel>
  );
}

export function ArchiveView({
  archives,
  archive,
  challenges,
  codex,
  achievements,
  onOpenArchive,
  onBack,
  onNewLife,
  onChallenges,
  onOpenCodex,
}: ArchiveViewProps) {
  const unlocked = useMemo(() => CHALLENGES.filter((item) => challenges[item.id]?.unlocked), [challenges]);
  const codexSummary = useMemo(() => computeCodexProgress(codex ?? {}), [codex]);
  const career = useMemo(() => computeCareerStats(archives), [archives]);
  const totalAchievementsUnlocked = useMemo(
    () =>
      ACHIEVEMENTS.filter(
        (item) => achievements?.[item.id]?.unlocked || challenges[item.id]?.unlocked,
      ).length,
    [achievements, challenges],
  );

  if (!archive) {
    return (
      <div className="atmosphere-night mx-auto min-h-[100dvh] w-full max-w-2xl px-5 pb-20 pt-5 sm:px-7">
        <header className="flex items-center justify-between border-b border-line pb-3.5">
          <button type="button" onClick={onBack} className="min-h-[36px] text-xs text-muted hover:text-fg">
            ← 返回封面
          </button>
          <SectionLabel>生平卷宗</SectionLabel>
          <span className="tabular-nums font-mono text-[11px] text-foot">{archives.length} 段</span>
        </header>

        <h1 className="mt-6 font-serif text-2xl font-normal text-fg sm:text-3xl">历史生命档案</h1>
        <p className="mt-2 text-xs leading-6 text-muted">每一段生命都被保存在本地浏览器里，换设备不会自动同步。</p>

        <div className="mt-5">
          {archives.length === 0 ? (
            <div role="status" className="border-y border-line py-10 text-center">
              <p className="font-serif text-base text-muted">还没有任何档案。</p>
              <p className="mt-1.5 text-xs text-foot">让一只动物先走完它的一生，这里就会留下它的名字与网格。</p>
            </div>
          ) : (
            <div className="divide-y divide-line border-y border-line">
              {archives.map((item) => {
                const breed = getBreed(item.breedId);
                const ending = ENDING_LABELS[item.endingType];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenArchive(item)}
                    className="flex min-h-[68px] w-full items-center gap-3.5 px-2 py-3 text-left transition-colors hover:bg-well/70"
                  >
                    <div className="shrink-0 rounded-[4px] border border-line bg-card p-1">
                      <PetCanvas breed={breed} width={44} scale={6} look={defaultLook(item.endingType)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate font-serif text-base text-fg">
                          {displayNameOf({ names: item.names, truename: item.trueName }, item.breedName)}
                        </span>
                        <span className="tabular-nums shrink-0 font-mono text-xs text-foot">
                          {item.survivedMonths} 个月
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {item.provinceName} · {item.city} · {ending?.name ?? item.endingType}
                      </p>
                    </div>
                    <span className="text-foot" aria-hidden="true">→</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {onOpenCodex && (
          <div className="mt-6 rounded-md border border-line bg-card/60 px-3.5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionLabel>生涯与图鉴概览</SectionLabel>
              <span className="tabular-nums font-mono text-[11px] text-gold">
                图鉴 {codexSummary.unlocked}/{codexSummary.total} · 成就 {totalAchievementsUnlocked}/
                {ACHIEVEMENTS.length}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="font-mono text-[11px] text-foot">完整生命</p>
                <p className="tabular-nums mt-0.5 font-serif text-sm text-fg">{career.totalLives} 段</p>
              </div>
              <div>
                <p className="font-mono text-[11px] text-foot">累计岁月</p>
                <p className="tabular-nums mt-0.5 font-serif text-sm text-fg">
                  {career.totalMonthsLived} 月
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] text-foot">最长寿命</p>
                <p className="tabular-nums mt-0.5 font-serif text-sm text-amber">
                  {career.longestMonths} 月
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2.5">
          {onOpenCodex && (
            <Button
              variant="ghost"
              className="w-full border-amber/50 text-fg hover:border-amber sm:w-auto sm:flex-1"
              onClick={() => onOpenCodex()}
            >
              图鉴与成就总览 →
            </Button>
          )}
          <Button variant="ghost" className="min-w-[140px] flex-1" onClick={onChallenges}>
            命运见证录 {unlocked.length}/12
          </Button>
          <Button className="min-w-[120px] flex-1" onClick={onNewLife}>
            再次降生
          </Button>
        </div>
      </div>
    );
  }

  const breed = getBreed(archive.breedId);
  const ending = ENDING_LABELS[archive.endingType];
  const texture = TEXTURE_MAP[archive.texture];
  const urban = URBAN_MAP[archive.urban];
  const name = displayNameOf({ names: archive.names, truename: archive.trueName }, archive.breedName);

  const isLegacyArchive =
    archive.newCodexIds === undefined || archive.newAchievementIds === undefined;
  const newCodexEntries = (archive.newCodexIds ?? [])
    .map((id) => CODEX_ENTRY_MAP[id])
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const newAchievementDefs = (archive.newAchievementIds ?? [])
    .map((id) => ACHIEVEMENT_MAP[id])
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
  const totalLivesDisplay = Math.max(career.totalLives, 1);
  const longestMonthsDisplay = Math.max(career.longestMonths, archive.survivedMonths);

  return (
    <div className="atmosphere-night mx-auto min-h-[100dvh] w-full max-w-2xl px-5 pb-24 pt-5 sm:px-7">
      <header className="flex items-center justify-between border-b border-line pb-3.5">
        <button type="button" onClick={onBack} className="min-h-[36px] text-xs text-muted hover:text-fg">
          ← 首页
        </button>
        <SectionLabel>生命档案</SectionLabel>
        <button type="button" onClick={onNewLife} className="min-h-[36px] text-xs text-amber hover:text-gold">
          再次降生
        </button>
      </header>

      <section className="fade-up mt-5 border-b border-line pb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="tabular-nums font-mono text-[11px] text-foot">卷号 {archive.id.slice(-6).toUpperCase()}</p>
            <h1 className="mt-1 font-serif text-3xl font-normal text-fg">{name}</h1>
            <p className="mt-1.5 text-xs text-muted">
              {breed.name} · {archive.provinceName} · {archive.city} · {urban.name}
            </p>
          </div>
          <div className="shrink-0 rounded-md border border-line bg-card p-1.5">
            <PetCanvas breed={breed} width={80} scale={8} look={defaultLook(archive.endingType)} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-line py-4">
          <div>
            <p className="font-mono text-[11px] text-foot">存活</p>
            <p className="tabular-nums mt-1 font-serif text-lg text-fg">{archive.survivedMonths} 月</p>
            <p className="text-[11px] text-foot">约 {ageLabel(archive.survivedMonths)}</p>
          </div>
          <div>
            <p className="font-mono text-[11px] text-foot">野外均寿</p>
            <p className="tabular-nums mt-1 font-serif text-lg text-muted">{archive.avgWildLifeMonths} 月</p>
            <p className="text-[11px] text-foot">对照参考</p>
          </div>
          <div>
            <p className="font-mono text-[11px] text-foot">结局</p>
            <p className="mt-1 font-serif text-lg text-amber">{ending?.name ?? archive.endingType}</p>
            <p className="tabular-nums text-[11px] text-foot">{archive.diedAt}</p>
          </div>
        </div>

        <p className="mt-4 text-xs leading-6 text-muted">{archive.cause}</p>
        <blockquote className="mt-2.5 border-l-2 border-gold pl-3.5 font-serif text-base leading-7 text-gold">
          {archive.epitaph}
        </blockquote>

        <div className="mt-4 flex items-center gap-3">
          <span
            className="h-7 w-7 shrink-0 rounded-[4px] border border-line-strong"
            style={{ backgroundColor: archive.hex }}
            aria-hidden="true"
          />
          <div>
            <p className="text-xs text-fg">
              {texture?.name ?? '未命名'} · <span className="font-mono text-foot">{archive.hex.toUpperCase()}</span>
            </p>
            <p className="text-[11px] text-foot">{texture?.description}</p>
          </div>
        </div>
      </section>

      <section className="mt-5 grid gap-5 border-b border-line pb-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionLabel>生命网格 · {archive.months.length} 个月</SectionLabel>
            <LifeGridLegend />
          </div>
          <LifeGrid className="mt-3" months={archive.months} cell={10} />
        </div>

        <div className="border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <SectionLabel>名字账本 · {archive.names.length} 次呼唤</SectionLabel>
          <div className="mt-3 space-y-2.5">
            {archive.names.length === 0 && <p className="text-xs text-muted">没有一个名字被留下。</p>}
            {archive.names.map((entry) => (
              <div key={entry.id} className="flex items-baseline justify-between gap-2">
                <span className={cn('font-serif text-sm', entry.isTrueName ? 'text-gold' : 'text-fg')}>
                  「{entry.name}」
                </span>
                <span className="tabular-nums text-right font-mono text-[11px] leading-4 text-foot">
                  {entry.giver}
                  <br />
                  {entry.city} · {entry.ageMonths} 月龄
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-5 border-b border-line pb-6">
        <SectionLabel>同窝 4 只 · 终局对照</SectionLabel>
        <div className="mt-3 divide-y divide-line border-y border-line">
          <div className="bg-gold/[0.06] px-3 py-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gold">你</span>
              <span className="tabular-nums font-mono text-[11px] text-foot">{archive.survivedMonths} 个月</span>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted">
              {archive.city} · {ending?.name}。{archive.epitaph}
            </p>
          </div>
          {archive.siblings.map((sib) => (
            <div
              key={sib.id}
              className={cn(sib.alteredByPlayer && 'border-l-2 border-gold bg-gold/[0.05] px-3')}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-fg">
                  {sib.mark}
                  <span className="ml-2 font-mono text-[11px] text-foot">
                    {TEMPERAMENT_META[sib.temperament]?.label}
                  </span>
                </span>
                <span className="tabular-nums font-mono text-[11px] text-foot">
                  {FATE_LABEL[sib.fateType]} · {sib.survivedMonths} 个月
                </span>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted">{sib.fate}</p>
              {sib.alteredByPlayer && (
                <p className="mt-1.5 text-xs leading-5 text-gold">
                  命运曾因你改写{sib.alteredNote ? ` · ${sib.alteredNote}` : ''}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <PosterStudio archive={archive} />
      </section>

      <section className="mt-5 border-t border-line pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionLabel>本局收获与生涯对照</SectionLabel>
          <span className="tabular-nums font-mono text-[11px] text-foot">
            全局图鉴 {codexSummary.unlocked}/{codexSummary.total} · 成就 {totalAchievementsUnlocked}/
            {ACHIEVEMENTS.length}
          </span>
        </div>

        {isLegacyArchive ? (
          <p className="mt-3 rounded-md border border-line bg-card/55 px-3.5 py-2.5 text-xs leading-6 text-muted">
            旧版档案未记录单局新解锁明细，相关进度已同步至全局图鉴
          </p>
        ) : (
          <div className="mt-3 space-y-4">
            <div>
              <p className="font-mono text-[11px] text-foot">本局新解锁图鉴</p>
              {newCodexEntries.length === 0 ? (
                <p className="mt-1.5 text-xs text-muted">本局未解锁新的图鉴条目</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {newCodexEntries.map((entry) =>
                    onOpenCodex ? (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => onOpenCodex(entry.category)}
                        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-[4px] border border-gold/55 bg-gold/[0.1] px-2.5 py-1 text-xs text-gold transition-colors hover:border-gold hover:bg-gold/[0.16]"
                      >
                        <span>{entry.title}</span>
                        <span className="font-mono text-[10px] text-amber">本局新解锁</span>
                      </button>
                    ) : (
                      <Chip key={entry.id} tone="gold">
                        {entry.title} · 本局新解锁
                      </Chip>
                    ),
                  )}
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-mono text-[11px] text-foot">本局新达成成就</p>
                <span className="tabular-nums font-mono text-[11px] text-muted">
                  全局成就 {totalAchievementsUnlocked}/{ACHIEVEMENTS.length} · 命运见证 {unlocked.length}/12
                </span>
              </div>
              {newAchievementDefs.length === 0 ? (
                <p className="mt-1.5 text-xs text-muted">本局未达成新的成就</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {newAchievementDefs.map((ach) =>
                    onOpenCodex ? (
                      <button
                        key={ach.id}
                        type="button"
                        onClick={() => onOpenCodex('badge')}
                        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-[4px] border border-gold/60 bg-gold/[0.12] px-2.5 py-1 text-xs text-gold transition-colors hover:border-gold"
                      >
                        <span>{ach.name}</span>
                        <span className="font-mono text-[10px] text-amber">本局新达成</span>
                      </button>
                    ) : (
                      <Chip key={ach.id} tone="gold">
                        {ach.name} · 本局新达成
                      </Chip>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 rounded-md border border-line bg-card/60 p-3.5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="font-mono text-[11px] text-foot">本局 / 野外均寿</p>
              <p className="tabular-nums mt-0.5 font-serif text-sm text-fg">
                {archive.survivedMonths} / {archive.avgWildLifeMonths} 月
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] text-foot">生涯最长</p>
              <p className="tabular-nums mt-0.5 font-serif text-sm text-gold">
                {longestMonthsDisplay} 月
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] text-foot">完整生命段数</p>
              <p className="tabular-nums mt-0.5 font-serif text-sm text-fg">
                {totalLivesDisplay} 段
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] text-foot">全图鉴进度</p>
              <p className="tabular-nums mt-0.5 font-serif text-sm text-amber">
                {codexSummary.unlocked}/{codexSummary.total}
              </p>
            </div>
          </div>
          {onOpenCodex && (
            <Button
              block
              variant="ghost"
              className="mt-3.5 text-xs"
              onClick={() => onOpenCodex()}
            >
              打开图鉴与成就总览 →
            </Button>
          )}
        </div>
      </section>

      <section className="mt-5 border-t border-line pt-5">
        <div className="flex items-center justify-between">
          <SectionLabel>命运见证录 · {unlocked.length}/12</SectionLabel>
          <button type="button" onClick={onChallenges} className="min-h-[36px] text-xs text-amber hover:text-gold">
            全部徽章 →
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {unlocked.length === 0 && <p className="text-xs text-muted">这一局还没有点亮徽章。</p>}
          {unlocked.map((item) => (
            <Chip key={item.id} tone="gold">
              {item.name}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-5 border-t border-line pt-5">
        <SectionLabel>留给你的一点现实</SectionLabel>
        <div className="mt-2.5 space-y-2 border-l-2 border-line-strong pl-3.5 text-xs leading-6 text-muted">
          <p>领养代替购买：一只被领养，收容所里就空出一个位置。</p>
          <p>TNR 剪耳不是伤害，是让一条街的猫口不再翻倍。</p>
          <p>冬天上车前敲一敲引擎盖，暖过的发动机舱里可能睡着谁。</p>
        </div>
      </section>

      <div className="mt-7 flex gap-2.5">
        <Button variant="ghost" className="flex-1" onClick={onBack}>
          返回首页
        </Button>
        <Button className="flex-1" onClick={onNewLife}>
          再次降生
        </Button>
      </div>
    </div>
  );
}
