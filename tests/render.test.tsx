import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import type { AchievementMap, CodexProgressMap, GameState, LifeArchive } from '../src/types';
import { createBirthState } from '../src/engine/birth';
import { offerAdoption } from '../src/engine/adoption';
import { killState } from '../src/engine/state';
import { finalizeLife } from '../src/engine/finalize';
import { mulberry32 } from '../src/engine/rng';
import { ALL_EVENTS } from '../src/data/events';
import { AdoptionTheater } from '../src/components/AdoptionTheater';
import { ArchiveView } from '../src/components/ArchiveView';
import { BirthCard } from '../src/components/BirthCard';
import { ChallengeRoom } from '../src/components/ChallengeRoom';
import { CodexView } from '../src/components/CodexView';
import { CustomSetup } from '../src/components/CustomSetup';
import { IndoorView } from '../src/components/IndoorView';
import { Landing } from '../src/components/Landing';
import { OpeningIntro } from '../src/components/OpeningIntro';
import { Slideshow } from '../src/components/Slideshow';
import { StrayView } from '../src/components/StrayView';
import { pickIntroConfig } from '../src/renderer/intro';

const noop = () => undefined;

function strayState(): GameState {
  const base = createBirthState(2026);
  return {
    ...base,
    phase: 'stray',
    ageMonths: 14,
    stats: { hunger: 62, health: 74, energy: 51, trust: 58, mood: 63, enforcementHeat: 12 },
    names: [],
  };
}

function indoorState(chapter: number): GameState {
  const base = strayState();
  return {
    ...base,
    phase: 'indoor',
    lifeRole: 'indoor',
    truename: '汤圆',
    indoor: { chapter, homeBond: 62, trueName: '汤圆', log: [], lastChoice: null, reAbandonRisk: 0 },
    flags: { ...base.flags, adoptedOnce: true, languageLocked: true },
  };
}

function adoptionState(): GameState {
  for (let seed = 0; seed < 80; seed += 1) {
    const offered = offerAdoption(strayState(), mulberry32(seed + 3));
    if (offered.phase === 'adoption') return offered;
  }
  return strayState();
}

describe('SSR 渲染烟测（保证各阶段界面不崩）', () => {
  it('落地页', () => {
    const html = renderToString(
      <Landing
        muted={false}
        onToggleAudio={noop}
        onFate={noop}
        onCustom={noop}
        onArchive={noop}
        onChallenges={noop}
        archiveCount={3}
        unlockedChallenges={5}
        saveInfo={{ city: '北京城区', ageLabel: '2 岁 3 个月' }}
        onResume={noop}
      />,
    );
    expect(html).toContain('人间曾叫我');
    expect(html).toContain('宿命降生');
  });

  it('自由设定与出生卡', () => {
    const setup = renderToString(<CustomSetup onBack={noop} onStart={noop} />);
    expect(setup).toContain('自由设定');
    const birth = renderToString(<BirthCard state={createBirthState(11)} onBegin={noop} />);
    expect(birth).toContain('开始这一生');
  });

  it('流浪主界面（含预警与 6 个行动）', () => {
    const html = renderToString(
      <StrayView
        state={strayState()}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    );
    expect(html).toContain('白天做什么');
    // V2.2 动态语境按钮：白天巡逻格在所有领地统一为「探路迁移」（领地无关，seed 稳定）
    expect(html).toContain('探路迁移');
  });

  it('V2.3 出生卡：同窝特征 + 性格初印象（SSR 可见的同窝 UI 入口）', () => {
    const birth = renderToString(<BirthCard state={createBirthState(11)} onBegin={noop} />);
    expect(birth).toContain('命运未揭晓');
    expect(birth).toContain('胆大抢食');
  });

  it('V2.3 结伴印记：结伴态在生态印记条显示「同窝作伴」', () => {
    const base = strayState();
    const sib = base.litter[0];
    const state: GameState = {
      ...base,
      litter: base.litter.map((s) => (s.id === sib.id ? { ...s, relation: 'companion' } : s)),
      companionSiblingId: sib.id,
      companionMonthsLeft: 4,
    };
    const html = renderToString(
      <StrayView
        state={state}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    );
    expect(html).toContain('同窝作伴');
  });

  it('V2.3 终局档案：改命同窝显示「命运曾因你改写」金色高亮', () => {
    const base = strayState();
    const litter = base.litter.map((s, i) =>
      i === 0
        ? {
            ...s,
            alteredByPlayer: true,
            alteredNote: '寒夜分食，拉它熬过了那个冬天',
            fateType: 'stray' as const,
            relation: 'altered' as const,
          }
        : s,
    );
    const dead = killState({ ...base, litter }, '测试收尾', false);
    const result = finalizeLife(dead, {}, 0, 0);
    const archive = renderToString(
      <ArchiveView
        archives={[result.archive]}
        archive={result.archive}
        challenges={{}}
        onOpenArchive={noop}
        onBack={noop}
        onNewLife={noop}
        onChallenges={noop}
      />,
    );
    expect(archive).toContain('命运曾因你改写');
    expect(archive).toContain('寒夜分食，拉它熬过了那个冬天');
  });

  it('航空箱剧场（第 1 步与定名仪式）', () => {
    const state = adoptionState();
    if (state.adoption) {
      const html = renderToString(
        <AdoptionTheater state={state} muted onToggleAudio={noop} onStep={noop} onName={noop} />,
      );
      expect(html).toContain('伸出的掌心');
      const naming = renderToString(
        <AdoptionTheater
          state={{ ...state, adoption: { ...state.adoption, step: 4 } }}
          muted
          onToggleAudio={noop}
          onStep={noop}
          onName={noop}
        />,
      );
      expect(naming).toContain('定名仪式');
    }
  });

  it('家养章节与最后一天', () => {
    const chapterHtml = renderToString(
      <IndoorView
        state={indoorState(2)}
        muted={false}
        onToggleAudio={noop}
        onChapterChoice={noop}
        onFinalItem={noop}
        onPet={noop}
      />,
    );
    expect(chapterHtml).toContain('四季安稳');

    const finalState: GameState = { ...indoorState(5), phase: 'final-day', finalDayChosen: [] };
    const finalHtml = renderToString(
      <IndoorView
        state={finalState}
        muted={false}
        onToggleAudio={noop}
        onChapterChoice={noop}
        onFinalItem={noop}
        onPet={noop}
      />,
    );
    expect(finalHtml).toContain('最后一天');
    expect(finalHtml).toContain('阳台');
  });

  it('走马灯与生命档案（含同窝对照与海报位）', () => {
    const dead = killState(indoorState(5), '在有人轻声叫它名字的屋子里，安静地睡着了', false);
    const slideshow = renderToString(<Slideshow state={dead} onFinish={noop} />);
    expect(slideshow).toContain('像素回顾走马灯');
    expect(slideshow).toContain('下一幕');

    const result = finalizeLife(dead, {}, 0, 0);
    const archive = renderToString(
      <ArchiveView
        archives={[result.archive]}
        archive={result.archive}
        challenges={{}}
        onOpenArchive={noop}
        onBack={noop}
        onNewLife={noop}
        onChallenges={noop}
      />,
    );
    expect(archive).toContain('名字账本');
    expect(archive).toContain('同窝 4 只');

    const list = renderToString(
      <ArchiveView
        archives={[result.archive]}
        archive={null}
        challenges={{}}
        onOpenArchive={noop}
        onBack={noop}
        onNewLife={noop}
        onChallenges={noop}
      />,
    );
    expect(list).toContain('历史生命档案');
  });

  it('命运见证录', () => {
    const html = renderToString(<ChallengeRoom challenges={{}} onBack={noop} />);
    expect(html).toContain('命运见证录');
    expect(html).toContain('活过第一个春节');
  });

  it('事件弹窗具备对话框语义，结算与二次弃养状态可渲染', () => {
    const base = strayState();
    const event = ALL_EVENTS.find((item) => item.category === 'generic');
    expect(event).toBeDefined();

    const eventHtml = renderToString(
      <StrayView
        state={{ ...base, phase: 'event', pendingEventId: event?.id ?? null }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    );
    expect(eventHtml).toContain('role="dialog"');
    expect(eventHtml).toContain('aria-modal="true"');
    expect(eventHtml).toContain(event?.title ?? '');

    const outcomeHtml = renderToString(
      <StrayView
        state={{
          ...base,
          lastOutcome: { text: '它把最后一点力气用来蹭了蹭你的手。', footnote: '测试注脚', effects: ['健康 -3'] },
        }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    );
    expect(outcomeHtml).toContain('事件结算');
    expect(outcomeHtml).toContain('健康 -3');

    const reAbandoned = renderToString(
      <StrayView
        state={{
          ...base,
          truename: '汤圆',
          flags: { ...base.flags, hasFadedCollar: true, reAbandoned: true, languageLocked: true },
        }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    );
    expect(reAbandoned).toContain('褪色旧项圈');
  });

  it('V2.1 地点持续状态胶囊（生效中 / 寒暑假断档）与网红印记可正确渲染', () => {
    const base = strayState();
    const campusTerm = renderToString(
      <StrayView
        state={{
          ...base,
          territory: 'campus',
          month: 5,
          territoryPerks: { campus: ['campus-feeding'], 'riverbank-bridge': ['river-angler-bond'] },
          flags: { ...base.flags, internetFamous: true },
        }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    );
    const campusTermPlain = campusTerm.replace(/<!-- -->/g, '');
    // 首屏用紧凑标签，全称保留在 title 提示中
    expect(campusTermPlain).toContain('高校投喂 · 生效中');
    expect(campusTermPlain).toContain('title="高校定点投喂');
    expect(campusTermPlain).toContain('小有名气');
    // 河边持续状态在高校领地处于挂起态，不应渲染
    expect(campusTermPlain).not.toContain('钓鱼佬熟人饭点');

    const campusVacation = renderToString(
      <StrayView
        state={{
          ...base,
          territory: 'campus',
          month: 7,
          territoryPerks: { campus: ['campus-feeding'] },
        }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    );
    const vacationPlain = campusVacation.replace(/<!-- -->/g, '');
    expect(vacationPlain).toContain('高校投喂 · 断档');
    expect(vacationPlain).toContain('寒暑假断档');
  });

  it('下月风向默认折叠为单行摘要，细读由玩家主动展开', () => {
    const base = strayState();
    const warned = renderToString(
      <StrayView
        state={{ ...base, provinceCode: 'HLJ', city: '哈尔滨', month: 11, timeOfDay: 'day' }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    ).replace(/<!-- -->/g, '');
    expect(warned).toContain('下月风向');
    expect(warned).toContain('细看');
    expect(warned).toContain('aria-expanded="false"');
    // 折叠态不展开强度与写实注脚，首屏留给 6 格行动
    expect(warned).not.toContain('强度');

    const calm = renderToString(
      <StrayView
        state={{ ...base, provinceCode: 'GD', city: '广州', month: 5, timeOfDay: 'day' }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    ).replace(/<!-- -->/g, '');
    expect(calm).toContain('风向平稳');
    expect(calm).not.toContain('细看');
  });

  it('暗夜街灯铅字志：中文眉题、无英文脚手架标签、刻度尺进度语义与首页折叠存档', () => {
    const landing = renderToString(
      <Landing
        muted={false}
        onToggleAudio={noop}
        onFate={noop}
        onCustom={noop}
        onArchive={noop}
        onChallenges={noop}
        archiveCount={0}
        unlockedChallenges={0}
      />,
    );
    expect(landing).toContain('流浪手记 · 本土纪实');
    expect(landing).toContain('存档迁移');
    expect(landing).not.toContain('CHINA STRAY LIFE SIM');

    const base = strayState();
    const stray = renderToString(
      <StrayView
        state={{ ...base, phase: 'event', pendingEventId: ALL_EVENTS[0]?.id ?? null }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    );
    expect(stray).toContain('role="progressbar"');
    expect(stray).toContain('境遇 · ');
    expect(stray).not.toContain('事件 · ');

    const microHtml = renderToString(
      <StrayView
        state={{
          ...base,
          territory: 'campus',
          timeOfDay: 'night',
          dayActionNote: '穿卫衣的同学正蹲在花坛边往猫碗里倒新粮。',
          dayActionEffects: ['饱腹 +3', '亲人度 +2'],
          pendingMicroEventId: 'me-campus-cat-refill',
        }}
        muted={false}
        onToggleAudio={noop}
        onAction={noop}
        onMigrate={noop}
        onMicroChoice={noop}
        onEventChoice={noop}
        onDismiss={noop}
        onPet={noop}
      />,
    ).replace(/<!-- -->/g, '');
    expect(microHtml).toContain('正在补粮的学生');
    expect(microHtml).toContain('过去蹭他裤脚');
    expect(microHtml).toContain('就地躺下露肚皮');
    expect(microHtml).toContain('饱腹 +3 · 亲人度 +2');
    expect(microHtml).toContain('pointer-events-none opacity-35');
  });
});

describe('V3 图鉴、成就与双入口 SSR 渲染', () => {
  it('首页双入口：零档案时仍可直达「图鉴与成就」并保留原有主行动与底栏', () => {
    const html = renderToString(
      <Landing
        muted={false}
        onToggleAudio={noop}
        onFate={noop}
        onCustom={noop}
        onArchive={noop}
        onChallenges={noop}
        onCodex={noop}
        archiveCount={0}
        unlockedChallenges={2}
        codexSummary={{ unlocked: 12, total: 72 }}
        achievementSummary={{ unlocked: 5, total: 24 }}
      />,
    ).replace(/<!-- -->/g, '');

    expect(html).toContain('图鉴与成就');
    expect(html).toContain('图鉴 12/72 · 成就 5/24');
    expect(html).toContain('宿命降生');
    expect(html).toContain('自由设定');
    expect(html).toContain('历史生命档案');
    expect(html).toContain('存档迁移');
    // 封面已收拢重复的「命运见证录」入口，统一归入博物志
    expect(html).not.toContain('命运见证录');

    const withReplay = renderToString(
      <Landing
        muted={false}
        onToggleAudio={noop}
        onFate={noop}
        onCustom={noop}
        onArchive={noop}
        onCodex={noop}
        onReplayIntro={noop}
        parallaxTheme="rural-dogs"
        archiveCount={1}
        unlockedChallenges={2}
      />,
    ).replace(/<!-- -->/g, '');
    expect(withReplay).toContain('重播片头');
    expect(withReplay).toContain('切换景致');
    expect(withReplay).toContain('乡道视差 · 日落晚霞');
    expect(withReplay).toContain('移动光标或轻拨滚轮感受景深');
  });

  it('OpeningIntro：墙根纸箱 / 乡道黄昏双版本原创片头、切换按钮与历史真名彩蛋 SSR 渲染', () => {
    const dogIntro = renderToString(
      <OpeningIntro config={pickIntroConfig([], 0.2)} onFinish={noop} onSwitchVariant={noop} />,
    ).replace(/<!-- -->/g, '');
    expect(dogIntro).toContain('序幕 · 乡道黄昏');
    expect(dogIntro).toContain('切换另一幕');
    expect(dogIntro).toContain('跳过片头');

    const deadCat = killState({ ...indoorState(5), truename: '豆包' }, '善终', false);
    const catArchive = finalizeLife(deadCat, {}, 0, 0).archive;
    const catIntro = renderToString(
      <OpeningIntro config={pickIntroConfig([catArchive], 0.8)} onFinish={noop} />,
    ).replace(/<!-- -->/g, '');
    expect(catIntro).toContain('序幕 · 墙根纸箱');
    expect(catIntro).toContain('记忆余温 · 曾有人这样唤过「豆包」');
  });

  it('CodexView：五卷横向展架、已点亮置前排序与单卷展开', () => {
    const codex: CodexProgressMap = {
      'breed:cat-ragdoll': { unlocked: true, unlockedAt: '2026-06-02T00:00:00.000Z', count: 1 },
      'badge:elder-180': { unlocked: true, unlockedAt: '2026-06-02T00:00:00.000Z', count: 1 },
    };
    const html = renderToString(
      <CodexView codex={codex} achievements={{}} archives={[]} onBack={noop} />,
    ).replace(/<!-- -->/g, '');

    for (const shelfTitle of ['卷一', '卷二', '卷三', '卷四', '卷五', '展开本卷']) {
      expect(html).toContain(shelfTitle);
    }
    // 原本排在后面的「弃养布偶猫」点亮后自动排在未解锁「中华田园猫 · 狸花」之前
    expect(html.indexOf('弃养布偶猫')).toBeGreaterThan(-1);
    expect(html.indexOf('弃养布偶猫')).toBeLessThan(html.indexOf('中华田园猫 · 狸花'));
  });

  it('CodexView：进度刻度、四格生涯总览、6 品类页签、状态筛选与中文锁定/解锁标签', () => {
    const codex: CodexProgressMap = {
      'breed:cat-lihua': { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 2 },
      'territory:campus': { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z', count: 0 },
    };
    const achievements: AchievementMap = {
      'first-life': { unlocked: true, unlockedAt: '2026-06-01T00:00:00.000Z' },
    };

    const html = renderToString(
      <CodexView codex={codex} achievements={achievements} archives={[]} onBack={noop} />,
    ).replace(/<!-- -->/g, '');

    expect(html).toContain('博物志 · 图鉴与成就');
    expect(html).toContain('人间博物志');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="2"');
    expect(html).toContain('aria-valuemax="140"');
    expect(html).toContain('完整生命');
    expect(html).toContain('累计岁月');
    expect(html).toContain('图鉴收集');
    expect(html).toContain('成就解锁');

    expect(html).toContain('role="tablist"');
    expect(html).toContain('overflow-x-auto');
    for (const tabLabel of ['全部', '品种', '领地', '结局轨迹', '里程碑', '成就徽章']) {
      expect(html).toContain(tabLabel);
    }
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('已解锁');
    expect(html).toContain('未解锁');
    expect(html).toContain('已历 2 次');
    expect(html).toContain('以「中华田园猫 · 橘猫」的身份降生街头并开启这段人生。');

    const territoryOnly = renderToString(
      <CodexView
        codex={codex}
        achievements={achievements}
        archives={[]}
        initialCategory="territory"
        onBack={noop}
      />,
    ).replace(/<!-- -->/g, '');
    expect(territoryOnly).toContain('共 28 项');
    expect(territoryOnly).toContain('老小区墙根');
    expect(territoryOnly).not.toContain('中华田园猫 · 狸花');

    const badgeOnly = renderToString(
      <CodexView
        codex={codex}
        achievements={achievements}
        archives={[]}
        initialCategory="badge"
        onBack={noop}
      />,
    ).replace(/<!-- -->/g, '');
    expect(badgeOnly).toContain('共 48 项');
    expect(badgeOnly).toContain('人间走一遭');
  });

  it('ArchiveView：本局新解锁/新达成对照、旧版档案温和回退文案与档案列表总览入口', () => {
    const dead = killState(strayState(), '街头风雪', true);
    const result = finalizeLife(dead, {}, 0, 0);
    const singleArchive: LifeArchive = {
      ...result.archive,
      newCodexIds: ['breed:cat-lihua', 'ending:stray-accident'],
      newAchievementIds: ['first-life'],
    };

    const singleHtml = renderToString(
      <ArchiveView
        archives={[singleArchive]}
        archive={singleArchive}
        challenges={{}}
        codex={result.codex}
        achievements={result.achievements}
        onOpenArchive={noop}
        onBack={noop}
        onNewLife={noop}
        onChallenges={noop}
        onOpenCodex={noop}
      />,
    ).replace(/<!-- -->/g, '');

    expect(singleHtml).toContain('本局收获与生涯对照');
    expect(singleHtml).toContain('本局新解锁');
    expect(singleHtml).toContain('本局新达成');
    expect(singleHtml).toContain('人间走一遭');
    expect(singleHtml).toContain('打开图鉴与成就总览');

    const emptyDeltaArchive: LifeArchive = {
      ...result.archive,
      newCodexIds: [],
      newAchievementIds: [],
    };
    const emptyDeltaHtml = renderToString(
      <ArchiveView
        archives={[emptyDeltaArchive]}
        archive={emptyDeltaArchive}
        challenges={{}}
        codex={result.codex}
        achievements={result.achievements}
        onOpenArchive={noop}
        onBack={noop}
        onNewLife={noop}
        onChallenges={noop}
      />,
    ).replace(/<!-- -->/g, '');
    expect(emptyDeltaHtml).toContain('本局未解锁新的图鉴条目');
    expect(emptyDeltaHtml).toContain('本局未达成新的成就');

    const legacyArchive: LifeArchive = {
      ...result.archive,
      newCodexIds: undefined,
      newAchievementIds: undefined,
    };
    const legacyHtml = renderToString(
      <ArchiveView
        archives={[legacyArchive]}
        archive={legacyArchive}
        challenges={{}}
        onOpenArchive={noop}
        onBack={noop}
        onNewLife={noop}
        onChallenges={noop}
      />,
    ).replace(/<!-- -->/g, '');
    expect(legacyHtml).toContain('旧版档案未记录单局新解锁明细，相关进度已同步至全局图鉴');

    const listHtml = renderToString(
      <ArchiveView
        archives={[singleArchive]}
        archive={null}
        challenges={{}}
        codex={result.codex}
        achievements={result.achievements}
        onOpenArchive={noop}
        onBack={noop}
        onNewLife={noop}
        onChallenges={noop}
        onOpenCodex={noop}
      />,
    ).replace(/<!-- -->/g, '');
    expect(listHtml).toContain('图鉴与成就总览');
  });

  it('ChallengeRoom：传入 onOpenCodex 时显示前往总览入口，不传时保持原样', () => {
    const plain = renderToString(<ChallengeRoom challenges={{}} onBack={noop} />).replace(/<!-- -->/g, '');
    expect(plain).not.toContain('前往图鉴与 48 项成就总览');

    const withEntry = renderToString(
      <ChallengeRoom challenges={{}} onBack={noop} onOpenCodex={noop} />,
    ).replace(/<!-- -->/g, '');
    expect(withEntry).toContain('前往图鉴与 48 项成就总览');
  });
});
