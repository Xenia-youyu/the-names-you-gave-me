import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ACHIEVEMENTS } from '../data/achievements';
import { CODEX_ENTRIES } from '../data/codex';
import type { ParallaxTheme } from '../renderer/parallax';
import { AudioToggle } from './AudioToggle';
import { ParallaxBackdrop } from './ParallaxBackdrop';
import { SaveTransfer } from './SaveTransfer';
import { Button, SectionLabel } from './ui';

interface LandingProps {
  muted: boolean;
  onToggleAudio: () => void;
  onFate: () => void;
  onCustom: () => void;
  onArchive: () => void;
  /** 保留可选签名以兼容既有调用，入口已收拢归入「图鉴与成就」 */
  onChallenges?: () => void;
  onCodex?: () => void;
  onReplayIntro?: () => void;
  /** 与开场动画一脉相承的视差舞台景致 */
  parallaxTheme?: ParallaxTheme;
  onToggleParallaxTheme?: () => void;
  /** 片头结束时递增，驱动封面视差舞台柔和横移入场 */
  arrivalPulse?: number;
  /** 开场动画遮罩展示期间暂停封面鼠标/滚轮景深监听 */
  introActive?: boolean;
  archiveCount: number;
  unlockedChallenges: number;
  codexSummary?: { unlocked: number; total: number };
  achievementSummary?: { unlocked: number; total: number };
  saveInfo?: { city: string; ageLabel: string } | null;
  onResume?: () => void;
  onImported?: () => void;
}

export function Landing({
  muted,
  onToggleAudio,
  onFate,
  onCustom,
  onArchive,
  onCodex,
  onReplayIntro,
  parallaxTheme = 'cat-box',
  onToggleParallaxTheme,
  arrivalPulse = 0,
  introActive = false,
  archiveCount,
  unlockedChallenges,
  codexSummary,
  achievementSummary,
  saveInfo,
  onResume,
  onImported,
}: LandingProps) {
  const [born, setBorn] = useState(0);
  const [transferOpen, setTransferOpen] = useState(false);
  const [localTheme, setLocalTheme] = useState<ParallaxTheme>(parallaxTheme);
  const [localPulse, setLocalPulse] = useState(arrivalPulse);
  const transferCloseRef = useRef<HTMLButtonElement | null>(null);
  const transferTriggerRef = useRef<HTMLButtonElement | null>(null);
  const transferModalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLocalTheme(parallaxTheme);
  }, [parallaxTheme]);

  useEffect(() => {
    setLocalPulse(arrivalPulse);
  }, [arrivalPulse]);

  const codexCount = codexSummary ?? { unlocked: 0, total: CODEX_ENTRIES.length };
  const achievementCount = achievementSummary ?? {
    unlocked: unlockedChallenges,
    total: ACHIEVEMENTS.length,
  };

  useEffect(() => {
    const timer = setInterval(() => setBorn((value) => value + 1), 7000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!transferOpen) return;
    transferCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setTransferOpen(false);
        transferTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [transferOpen]);

  const trapModalTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !transferModalRef.current) return;
    const nodes = transferModalRef.current.querySelectorAll<HTMLElement>(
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

  const handleToggleTheme = () => {
    if (onToggleParallaxTheme) {
      onToggleParallaxTheme();
    } else {
      setLocalTheme((prev) => (prev === 'cat-box' ? 'rural-dogs' : 'cat-box'));
    }
    setLocalPulse((v) => v + 1);
  };

  const sceneLabel = localTheme === 'cat-box' ? '夜巷视差 · 老小区秋夜' : '乡道视差 · 日落晚霞';

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden lg:h-[100dvh] lg:overflow-hidden">
      {/* 全屏五层像素视差舞台（无缝承接片头世界，响应自动缓行 + 光标景深 + 滚轮横移） */}
      <ParallaxBackdrop
        theme={localTheme}
        arrivalPulse={localPulse}
        interactive={!introActive && !transferOpen}
      />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col justify-between px-4 pb-5 pt-4 sm:px-7 lg:h-[100dvh] lg:py-6">
        {/* 顶部薄场记栏 */}
        <header className="flex items-center justify-between gap-2 border-b border-line/80 pb-3">
          <SectionLabel>流浪手记 · 本土纪实</SectionLabel>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              className="inline-flex min-h-[36px] items-center rounded-md border border-line-strong/70 bg-ink/60 px-2.5 font-mono text-[11px] text-muted backdrop-blur-sm transition-colors hover:border-amber/60 hover:text-fg"
            >
              切换景致
            </button>
            {onReplayIntro && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onReplayIntro();
                }}
                className="inline-flex min-h-[36px] items-center rounded-md border border-line-strong/70 bg-ink/60 px-2.5 font-mono text-[11px] text-muted backdrop-blur-sm transition-colors hover:border-line-strong hover:text-fg"
              >
                重播片头
              </button>
            )}
            <AudioToggle muted={muted} onToggle={onToggleAudio} />
          </div>
        </header>

        {/* 独立游戏主菜单双栏舞台：左侧通透展露五层视差像素世界，右侧悬浮书刊题名与主菜单 */}
        <main className="my-auto grid flex-1 items-end gap-4 py-3 lg:grid-cols-12 lg:items-stretch lg:gap-8 lg:py-4">
          {/* 左栏：上方完全通透展露猫狗与街巷景深，左下角仅停靠轻薄一行纪实刻度条 */}
          <section className="fade-up flex flex-col justify-end pt-28 sm:pt-36 lg:col-span-7 lg:pt-0">
            <div className="max-w-md rounded-lg border border-line-strong/60 bg-ink/68 shadow-lg backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-3 py-1.5 font-mono text-[10px] text-foot">
                <span className="text-fg/90">{sceneLabel}</span>
                <span>移动光标或轻拨滚轮感受景深</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <i className="soft-pulse absolute inline-flex h-2 w-2 rounded-full bg-amber" />
                </span>
                <p className="min-w-0 text-[11px] leading-4 text-muted">
                  打开页面以来，这片土地上大约又多出了
                  <span className="tabular-nums mx-1 font-mono text-xs text-gold">{born}</span>
                  只无主幼崽。
                </p>
              </div>
            </div>
          </section>

          {/* 右栏：悬浮书刊题名、题记与紧凑游戏主菜单 */}
          <section className="fade-up flex flex-col justify-center lg:col-span-5">
            <div className="rounded-xl border border-line-strong/80 bg-ink/82 p-5 shadow-2xl backdrop-blur-md sm:p-6">
              <div>
                <h1 className="font-serif text-3xl font-normal leading-tight tracking-[0.06em] text-fg sm:text-4xl lg:text-[40px]">
                  人间曾叫我
                </h1>
                <p className="mt-1.5 font-serif text-xs italic tracking-wider text-foot sm:text-sm">
                  The Names You Gave Me
                </p>
              </div>

              <blockquote className="mt-4 border-l-2 border-amber/75 pl-3.5 font-serif text-[13px] leading-6 text-fg/90 sm:mt-5 sm:text-sm sm:leading-7">
                生来没有名字，也无法选择落在哪一场风雪里。
                <br />
                你或许只会被随口唤作一声「咪咪」或「大黄」，但这一生依然值得被记住。
              </blockquote>

              {/* 核心游戏菜单 */}
              <div className="mt-5 space-y-2.5 sm:mt-6">
                {saveInfo && onResume && (
                  <button
                    type="button"
                    onClick={onResume}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-md border border-gold/45 bg-gold/[0.09] px-3.5 py-2 text-left text-xs text-fg transition-colors hover:border-gold/80 hover:bg-gold/[0.15]"
                  >
                    <span className="font-serif text-sm text-gold">继续上一段生命</span>
                    <span className="tabular-nums font-mono text-[11px] text-muted">
                      {saveInfo.city} · {saveInfo.ageLabel} →
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-3 gap-2.5">
                  <Button onClick={onFate} className="col-span-2 py-2.5 text-[15px]">
                    宿命降生
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={onCustom}
                    className="col-span-1 py-2.5 text-xs sm:text-sm"
                  >
                    自由设定
                  </Button>
                </div>

                <div className="space-y-2 border-t border-line pt-2.5">
                  <button
                    type="button"
                    onClick={onCodex}
                    disabled={!onCodex}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md border border-line-strong/80 bg-card/75 px-3.5 py-2 text-left text-xs text-fg transition-[background-color,border-color,transform] duration-150 hover:border-amber/70 hover:bg-well active:translate-y-px disabled:cursor-default disabled:opacity-80"
                  >
                    <span className="shrink-0 whitespace-nowrap font-serif text-sm text-fg">
                      图鉴与成就
                    </span>
                    <span className="tabular-nums shrink-0 whitespace-nowrap font-mono text-[11px] text-muted">
                      图鉴 {codexCount.unlocked}/{codexCount.total} · 成就{' '}
                      {achievementCount.unlocked}/{achievementCount.total}{' '}
                      <span className="text-amber" aria-hidden="true">
                        →
                      </span>
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onArchive}
                      className="flex min-h-[40px] items-center justify-between rounded-md border border-line bg-card/55 px-3 py-1.5 text-left text-xs text-muted transition-colors hover:border-line-strong hover:text-fg"
                    >
                      <span>历史生命档案</span>
                      <span className="tabular-nums font-mono text-[11px] text-foot">
                        {archiveCount} 段
                      </span>
                    </button>
                    <button
                      ref={transferTriggerRef}
                      type="button"
                      onClick={() => setTransferOpen(true)}
                      className="flex min-h-[40px] items-center justify-between rounded-md border border-line bg-card/55 px-3 py-1.5 text-left text-xs text-muted transition-colors hover:border-line-strong hover:text-fg"
                    >
                      <span>存档迁移</span>
                      <span className="font-mono text-[11px] text-foot">导入 / 导出</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* 底部极简纪实页脚线 */}
        <footer className="hidden items-center justify-between border-t border-line/80 pt-2.5 font-mono text-[11px] text-foot sm:flex">
          <span>昼夜两步为一月 · 纯本地浏览器存档</span>
          <span>人间博物志 · 二十四品种 · 十四街巷</span>
        </footer>
      </div>

      {/* 轻量存档迁移抽屉弹窗 */}
      {transferOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink/85 px-3 pb-4 backdrop-blur-sm sm:items-center sm:px-5 sm:pb-0"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setTransferOpen(false);
              transferTriggerRef.current?.focus();
            }
          }}
        >
          <div
            ref={transferModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-transfer-title"
            onKeyDown={trapModalTab}
            className="sheet-rise w-full max-w-md rounded-lg border border-line-strong border-t-2 border-t-amber bg-card p-5"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 id="save-transfer-title" className="font-serif text-lg font-normal text-fg">
                便携存档迁移
              </h2>
              <button
                ref={transferCloseRef}
                type="button"
                onClick={() => {
                  setTransferOpen(false);
                  transferTriggerRef.current?.focus();
                }}
                className="inline-flex min-h-[38px] items-center rounded-[4px] border border-line px-2.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-fg"
              >
                关闭
              </button>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted">
              导出本地生命档案、前世爪印、图鉴与成就进度为离线备份文件，或合并导入其他设备上的记录。
            </p>
            <div className="mt-4">
              <SaveTransfer onImported={() => onImported?.()} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
