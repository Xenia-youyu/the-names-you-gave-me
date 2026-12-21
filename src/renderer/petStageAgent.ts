import type { Species } from '../types';
import type { PetBubble, PetLook, PetPose } from './pixel';

export type StagePropKind = 'fish' | 'yarn' | 'bone' | 'ball';

export interface StageProp {
  kind: StagePropKind;
  x: number;
  y: number;
  createdAt: number;
}

interface StageParticle {
  kind: 'dust' | 'sparkle' | 'heart';
  x: number;
  y: number;
  vx: number;
  vy: number;
  bornAt: number;
  lifeMs: number;
  color: string;
}

export type AgentMode = 'idle' | 'walk' | 'sleep' | 'happy' | 'alert' | 'chase';

export interface StageStepContext {
  timeMs: number;
  species: Species;
  indoor: boolean;
  night: boolean;
  look?: PetLook;
}

export interface PetStageRenderState {
  /** 宠物 128×128 框的左上角 X（物理像素） */
  leftX: number;
  /** 宠物 128×128 框的左上角 Y（物理像素） */
  topY: number;
  pose: PetPose;
  facing: 'right' | 'left';
  hopPx: number;
  bubble?: PetBubble;
  bubbleProgress: number;
}

const STAGE_W = 640;
const MIN_X = 96;
const MAX_X = STAGE_W - 96;
const PET_BOX = 128;

/**
 * 局内舞台宠物自主生活与互动状态机（纯观赏/互动层，不影响任何游戏数值）：
 * - 自主漫步、张望、蜷缩打盹（Zzz）、偶尔开心蹦跳；
 * - 悬停鼠标时待机宠物会好奇转向；
 * - 点击宠物：抚摸触发开心跃起 + 爱心/音符，连点有欢快连击；
 * - 点击空地：抛下小鱼干/毛线球（猫）或小骨头/弹球（狗），宠物警觉「!」后小跑追逐并欢快扑接。
 */
export class PetStageAgent {
  private x = STAGE_W / 2;
  private targetX = STAGE_W / 2;
  private facing: 'right' | 'left' = 'right';
  private mode: AgentMode = 'idle';
  private modeStartedAt = 0;
  private modeUntil = 3200;
  private lastTimeMs = 0;
  private lastDustAt = 0;
  private hoverX: number | null = null;
  private prop: StageProp | null = null;
  private propToggle = 0;
  private particles: StageParticle[] = [];
  private rngState = 1337;
  private happyCombo = 0;
  private lastPetAt = -9999;

  constructor(seed = 1337) {
    this.rngState = (seed ^ 0x5f3759df) >>> 0 || 1337;
  }

  private rand(): number {
    let x = this.rngState;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x >>> 0;
    return (this.rngState % 10000) / 10000;
  }

  /** 切换场景或品种时柔和复位 */
  reset(seed: number): void {
    this.rngState = (seed ^ 0x9e3779b9) >>> 0 || 42;
    this.x = STAGE_W / 2;
    this.targetX = STAGE_W / 2;
    this.facing = this.rand() > 0.4 ? 'right' : 'left';
    this.mode = 'idle';
    this.modeStartedAt = 0;
    this.modeUntil = 2400 + this.rand() * 2000;
    this.lastTimeMs = 0;
    this.prop = null;
    this.particles = [];
    this.happyCombo = 0;
  }

  /** 鼠标移动时的好奇视线跟随 */
  setHoverX(stageX: number | null): void {
    this.hoverX = stageX;
  }

  /** 判断点击坐标是否落在宠物身体热区内 */
  isHitPet(stageX: number, stageY: number, indoor: boolean): boolean {
    const topY = indoor ? 142 : 134;
    const dx = Math.abs(stageX - this.x);
    const dy = stageY - (topY + 68);
    return dx <= 54 && dy >= -56 && dy <= 58;
  }

  /** 外部「轻触」按钮或直接点击宠物身体：进入开心抚摸反应 */
  triggerPet(timeMs: number): void {
    const now = timeMs > 0 ? timeMs : this.lastTimeMs;
    if (this.lastTimeMs === 0 && now > 0) {
      this.lastTimeMs = now;
    }
    if (now - this.lastPetAt < 1800) {
      this.happyCombo = Math.min(3, this.happyCombo + 1);
    } else {
      this.happyCombo = 1;
    }
    this.lastPetAt = now;
    this.mode = 'happy';
    this.modeStartedAt = now;
    this.modeUntil = now + 1150 + this.happyCombo * 160;
    this.spawnCelebrateParticles(this.x, 196, now, this.happyCombo >= 2 ? 6 : 3);
  }

  /** 点击舞台空白地面：投下小鱼干/毛线球（猫）或小骨头/弹球（狗）并召唤宠物追逐 */
  dropTreatOrToy(stageX: number, indoor: boolean, species: Species, timeMs: number): void {
    const now = timeMs > 0 ? timeMs : this.lastTimeMs;
    if (this.lastTimeMs === 0 && now > 0) {
      this.lastTimeMs = now;
    }
    const clampedX = Math.max(MIN_X - 8, Math.min(MAX_X + 8, stageX));
    const groundY = indoor ? 256 : 248;
    const kind: StagePropKind =
      species === 'cat'
        ? this.propToggle % 2 === 0
          ? 'fish'
          : 'yarn'
        : this.propToggle % 2 === 0
          ? 'bone'
          : 'ball';
    this.propToggle += 1;

    this.prop = {
      kind,
      x: clampedX,
      y: groundY,
      createdAt: now,
    };
    this.targetX = Math.max(MIN_X, Math.min(MAX_X, clampedX));
    if (Math.abs(this.targetX - this.x) > 8) {
      this.facing = this.targetX >= this.x ? 'right' : 'left';
    }
    this.mode = 'alert';
    this.modeStartedAt = now;
    this.modeUntil = now + 260;
  }

  private spawnDust(x: number, y: number, now: number): void {
    this.particles.push({
      kind: 'dust',
      x: x + (this.facing === 'right' ? -18 : 18),
      y,
      vx: this.facing === 'right' ? -14 : 14,
      vy: -10 - this.rand() * 10,
      bornAt: now,
      lifeMs: 420,
      color: '#D8CBB8',
    });
  }

  private spawnCelebrateParticles(x: number, y: number, now: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * (0.2 + (i / Math.max(1, count - 1)) * 0.6);
      const speed = 28 + this.rand() * 26;
      this.particles.push({
        kind: i % 2 === 0 ? 'sparkle' : 'heart',
        x: x + (this.rand() - 0.5) * 28,
        y: y + (this.rand() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 12,
        bornAt: now,
        lifeMs: 760 + this.rand() * 260,
        color: i % 2 === 0 ? '#FFE79A' : '#E58A52',
      });
    }
  }

  private pickNextAutonomousState(ctx: StageStepContext): void {
    const { timeMs, indoor, night, look } = ctx;
    const roll = this.rand();
    const sleepBias = (indoor ? 0.14 : 0) + (night ? 0.14 : 0) + (look?.sick ? 0.18 : 0);

    if (this.mode === 'sleep') {
      // 睡醒后伸懒腰/发呆一会儿
      this.mode = 'idle';
      this.modeStartedAt = timeMs;
      this.modeUntil = timeMs + 2400 + this.rand() * 2200;
      return;
    }

    if (this.mode === 'walk') {
      if (roll < 0.32 + sleepBias) {
        this.mode = 'sleep';
        this.modeStartedAt = timeMs;
        this.modeUntil = timeMs + 4800 + this.rand() * 3400;
      } else if (roll > 0.86 && !look?.sick && !look?.injured) {
        this.mode = 'happy';
        this.modeStartedAt = timeMs;
        this.modeUntil = timeMs + 1050;
      } else {
        this.mode = 'idle';
        this.modeStartedAt = timeMs;
        this.modeUntil = timeMs + 2600 + this.rand() * 2600;
      }
      return;
    }

    // 从 idle / happy 切换
    if (roll < 0.24 + sleepBias) {
      this.mode = 'sleep';
      this.modeStartedAt = timeMs;
      this.modeUntil = timeMs + 5000 + this.rand() * 3500;
    } else if (roll < 0.88) {
      // 选一个新的领地散步目标点（至少距离当前位置 70px）
      let nextX = MIN_X + this.rand() * (MAX_X - MIN_X);
      if (Math.abs(nextX - this.x) < 70) {
        nextX = this.x > STAGE_W / 2 ? MIN_X + 24 + this.rand() * 140 : MAX_X - 24 - this.rand() * 140;
      }
      this.targetX = Math.max(MIN_X, Math.min(MAX_X, nextX));
      this.facing = this.targetX >= this.x ? 'right' : 'left';
      this.mode = 'walk';
      this.modeStartedAt = timeMs;
      this.modeUntil = timeMs + 5500;
    } else {
      this.mode = 'happy';
      this.modeStartedAt = timeMs;
      this.modeUntil = timeMs + 1000;
    }
  }

  /** 推进一帧自主状态机，返回当前宠物的渲染参数 */
  step(ctx: StageStepContext): PetStageRenderState {
    const topY = ctx.indoor ? 142 : 134;
    const now = ctx.timeMs;

    // 静态第 0 帧（reduced-motion 或 SSR / 初始帧）输出确定性居中共识状态
    if (now <= 0) {
      return {
        leftX: Math.round(this.x - PET_BOX / 2),
        topY,
        pose: 'idle',
        facing: this.facing,
        hopPx: 0,
        bubbleProgress: 0,
      };
    }

    if (this.lastTimeMs === 0) {
      this.lastTimeMs = now;
      if (this.mode === 'idle' && this.modeStartedAt === 0) {
        this.modeStartedAt = now;
        this.modeUntil = now + 2600;
      }
    }
    const dt = Math.min(0.18, Math.max(0, (now - this.lastTimeMs) / 1000));
    this.lastTimeMs = now;

    // 更新粒子
    if (this.particles.length > 0) {
      this.particles = this.particles.filter((p) => now - p.bornAt < p.lifeMs);
      for (const p of this.particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'dust') {
          p.vy += 12 * dt;
        }
      }
    }

    // 状态推进
    if (this.mode === 'alert' && now >= this.modeUntil) {
      this.mode = 'chase';
      this.modeStartedAt = now;
      this.modeUntil = now + 6000;
    } else if (this.mode === 'walk' || this.mode === 'chase') {
      const speed = this.mode === 'chase' ? 128 : ctx.look?.sick ? 44 : 68;
      const dx = this.targetX - this.x;
      if (Math.abs(dx) <= 6) {
        this.x = this.targetX;
        if (this.mode === 'chase' && this.prop) {
          const px = this.prop.x;
          const py = this.prop.y - 26;
          this.prop = null;
          this.mode = 'happy';
          this.modeStartedAt = now;
          this.modeUntil = now + 1250;
          this.spawnCelebrateParticles(px, py, now, 6);
        } else {
          this.pickNextAutonomousState(ctx);
        }
      } else {
        const dir = dx > 0 ? 1 : -1;
        this.facing = dir > 0 ? 'right' : 'left';
        this.x += dir * Math.min(Math.abs(dx), speed * dt);
        if (now - this.lastDustAt > (this.mode === 'chase' ? 200 : 340)) {
          this.lastDustAt = now;
          this.spawnDust(this.x, topY + 116, now);
        }
      }
    } else if (now >= this.modeUntil) {
      this.pickNextAutonomousState(ctx);
    }

    // 待机态轻柔好奇转向鼠标
    if (this.mode === 'idle' && this.hoverX !== null) {
      const diff = this.hoverX - this.x;
      if (Math.abs(diff) > 38) {
        this.facing = diff > 0 ? 'right' : 'left';
      }
    }

    // 计算最终姿态、跳跃弧线与头顶情绪气泡
    let pose: PetPose = 'idle';
    let hopPx = 0;
    let bubble: PetBubble | undefined;
    let bubbleProgress = 0;

    if (this.mode === 'walk' || this.mode === 'chase') {
      const strideMs = this.mode === 'chase' ? 165 : 240;
      pose = Math.floor(now / strideMs) % 2 === 0 ? 'walkA' : 'walkB';
      hopPx = pose === 'walkA' ? -0.5 : 0;
    } else if (this.mode === 'sleep') {
      pose = 'sleep';
      bubble = 'zzz';
      bubbleProgress = ((now - this.modeStartedAt) % 2600) / 2600;
    } else if (this.mode === 'alert') {
      pose = 'idle';
      hopPx = -1.5;
      bubble = 'alert';
      bubbleProgress = Math.min(1, (now - this.modeStartedAt) / 260);
    } else if (this.mode === 'happy') {
      pose = 'happy';
      const elapsed = now - this.modeStartedAt;
      const dur = Math.max(400, this.modeUntil - this.modeStartedAt);
      const frac = Math.min(1, elapsed / dur);
      const hops = this.happyCombo >= 2 ? 2 : 1;
      hopPx = -Math.sin((frac * hops % 1) * Math.PI) * 3.5;
      bubble = this.happyCombo >= 2 && frac > 0.45 ? 'note' : 'heart';
      bubbleProgress = 1 - frac;
    }

    return {
      leftX: Math.round(this.x - PET_BOX / 2),
      topY,
      pose,
      facing: this.facing,
      hopPx,
      bubble,
      bubbleProgress,
    };
  }

  /** 在画布上绘制掉落的小鱼干/毛线球/小骨头/弹球与轻盈像素粒子 */
  drawPropsAndParticles(ctx: CanvasRenderingContext2D, timeMs: number): void {
    const px = 2; // 严格匹配 320×144 场景 2× 物理像素颗粒

    // 1. 绘制地面互动道具（带柔和抛物弹跳与影子）
    if (this.prop) {
      const age = Math.max(0, timeMs - this.prop.createdAt);
      const dropFrac = Math.min(1, age / 260);
      const dropLift = dropFrac < 1 ? Math.sin((1 - dropFrac) * Math.PI * 0.5) * 28 : Math.abs(Math.sin(age / 260)) * (this.prop.kind === 'ball' || this.prop.kind === 'yarn' ? 5 : 1.5);
      const ix = Math.round(this.prop.x / px) * px;
      const groundY = Math.round(this.prop.y / px) * px;
      const iy = Math.round((this.prop.y - dropLift) / px) * px;

      // 投影
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.fillRect(ix - 5 * px, groundY + 1 * px, 10 * px, 2 * px);

      if (this.prop.kind === 'fish') {
        // 小鱼干（10×5 像素）
        ctx.fillStyle = '#241E1C';
        ctx.fillRect(ix - 5 * px, iy - 2 * px, 10 * px, 4 * px);
        ctx.fillStyle = '#D9B982';
        ctx.fillRect(ix - 3 * px, iy - 2 * px, 6 * px, 3 * px);
        ctx.fillStyle = '#F2DCB0';
        ctx.fillRect(ix - 2 * px, iy - 2 * px, 4 * px, 1 * px);
        // 鱼尾
        ctx.fillStyle = '#B88D56';
        ctx.fillRect(ix - 5 * px, iy - 3 * px, 2 * px, 2 * px);
        ctx.fillRect(ix - 5 * px, iy, 2 * px, 2 * px);
        // 鱼眼
        ctx.fillStyle = '#241E1C';
        ctx.fillRect(ix + 2 * px, iy - 1 * px, px, px);
      } else if (this.prop.kind === 'yarn') {
        // 红毛线球 / 逗猫球（7×7 像素）
        ctx.fillStyle = '#2A1818';
        ctx.fillRect(ix - 3 * px, iy - 5 * px, 6 * px, 6 * px);
        ctx.fillStyle = '#D94B43';
        ctx.fillRect(ix - 2 * px, iy - 5 * px, 4 * px, 6 * px);
        ctx.fillRect(ix - 3 * px, iy - 4 * px, 6 * px, 4 * px);
        ctx.fillStyle = '#F58A76';
        ctx.fillRect(ix - 2 * px, iy - 4 * px, 2 * px, 2 * px);
        // 翘起的小线头
        ctx.fillStyle = '#D94B43';
        ctx.fillRect(ix + 3 * px, iy - 1 * px, 3 * px, px);
      } else if (this.prop.kind === 'bone') {
        // 小骨头（10×4 像素）
        ctx.fillStyle = '#29221D';
        ctx.fillRect(ix - 5 * px, iy - 3 * px, 10 * px, 4 * px);
        ctx.fillStyle = '#F5ECDC';
        ctx.fillRect(ix - 4 * px, iy - 2 * px, 8 * px, 2 * px);
        ctx.fillRect(ix - 5 * px, iy - 3 * px, 2 * px, 4 * px);
        ctx.fillRect(ix + 3 * px, iy - 3 * px, 2 * px, 4 * px);
        ctx.fillStyle = '#D6C6AE';
        ctx.fillRect(ix - 4 * px, iy - 1 * px, 8 * px, px);
      } else {
        // 弹力小黄球（7×7 像素）
        ctx.fillStyle = '#242018';
        ctx.fillRect(ix - 3 * px, iy - 5 * px, 6 * px, 6 * px);
        ctx.fillStyle = '#EAB949';
        ctx.fillRect(ix - 2 * px, iy - 5 * px, 4 * px, 6 * px);
        ctx.fillRect(ix - 3 * px, iy - 4 * px, 6 * px, 4 * px);
        ctx.fillStyle = '#FFF0B0';
        ctx.fillRect(ix - 2 * px, iy - 4 * px, 2 * px, 2 * px);
        ctx.fillStyle = '#F5F0E4';
        ctx.fillRect(ix, iy - 4 * px, px, 4 * px);
      }
    }

    // 2. 绘制脚步扬尘与欢庆星芒/小爱心粒子
    for (const p of this.particles) {
      const frac = Math.min(1, Math.max(0, (timeMs - p.bornAt) / p.lifeMs));
      const alpha = (1 - frac) * 0.9;
      if (alpha <= 0.05) continue;
      const rx = Math.round(p.x / px) * px;
      const ry = Math.round(p.y / px) * px;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'dust') {
        ctx.fillRect(rx, ry, px * 2, px);
      } else if (p.kind === 'sparkle') {
        ctx.fillRect(rx, ry - px, px, px * 3);
        ctx.fillRect(rx - px, ry, px * 3, px);
      } else {
        // 迷你 3×3 像素爱心
        ctx.fillRect(rx - px, ry - px, px, px);
        ctx.fillRect(rx + px, ry - px, px, px);
        ctx.fillRect(rx - px, ry, px * 3, px);
        ctx.fillRect(rx, ry + px, px, px);
      }
      ctx.restore();
    }
  }
}
