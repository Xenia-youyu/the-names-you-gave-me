/**
 * 纯代码 Web Audio 合成引擎：风 / 雨 / 雪底噪、遇险与航空箱心跳、
 * 抚摸呼噜与喘息、离世渐静。零外部音频资源。
 */

export type AmbientKind = 'wind' | 'rain' | 'snow' | 'indoor' | 'none';

type AudioCtxCtor = typeof AudioContext;

function getAudioContextCtor(): AudioCtxCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: AudioCtxCtor;
    webkitAudioContext?: AudioCtxCtor;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private muted = false;
  private currentAmbient: AmbientKind = 'none';

  get ready(): boolean {
    return this.ctx !== null;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  get ambient(): AmbientKind {
    return this.currentAmbient;
  }

  /** 首次用户交互后调用 */
  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = getAudioContextCtor();
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.6;
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      this.noiseBuffer = this.buildNoise(ctx);
    } catch {
      this.ctx = null;
    }
  }

  private buildNoise(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.6, this.ctx.currentTime, 0.08);
    }
  }

  private ensure(): AudioContext | null {
    if (!this.ctx) this.init();
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /* ---------------------------- 底噪 ---------------------------- */

  startAmbient(kind: AmbientKind): void {
    if (kind === 'none') {
      this.stopAmbient();
      return;
    }
    const ctx = this.ensure();
    if (!ctx || !this.master || !this.noiseBuffer) return;
    if (this.currentAmbient === kind && this.ambientSource) return;
    this.stopAmbient(0.2);

    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (kind === 'wind') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.8;
      gain.gain.value = 0.1;
    } else if (kind === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1600;
      filter.Q.value = 0.4;
      gain.gain.value = 0.09;
    } else if (kind === 'snow') {
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      filter.Q.value = 1.2;
      gain.gain.value = 0.045;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      gain.gain.value = 0.05;
    }

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();

    this.ambientSource = source;
    this.ambientGain = gain;
    this.currentAmbient = kind;

    // 缓慢的气流起伏
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = kind === 'indoor' ? 0.08 : 0.18;
    lfoGain.gain.value = kind === 'wind' ? 0.03 : 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
    source.onended = () => {
      try {
        lfo.stop();
      } catch {
        /* noop */
      }
    };
  }

  stopAmbient(fade = 0.4): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambientSource || !this.ambientGain) {
      this.currentAmbient = 'none';
      return;
    }
    const source = this.ambientSource;
    const gain = this.ambientGain;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, Math.max(fade / 3, 0.03));
      setTimeout(() => {
        try {
          source.stop();
        } catch {
          /* noop */
        }
      }, fade * 1000 + 60);
    } catch {
      /* noop */
    }
    this.ambientSource = null;
    this.ambientGain = null;
    this.currentAmbient = 'none';
  }

  /* ---------------------------- 心跳 ---------------------------- */

  heartbeat(active: boolean, bpm = 96): void {
    if (!active) {
      if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
      return;
    }
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    const interval = Math.max(320, Math.round(60000 / Math.max(40, bpm)));
    const pulse = () => {
      this.thump();
      setTimeout(() => this.thump(0.6), 150);
    };
    pulse();
    this.heartbeatTimer = setInterval(pulse, interval);
  }

  private thump(scale = 1): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(72, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.28 * scale, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /* ---------------------------- 抚摸 / 喘息 ---------------------------- */

  purr(duration = 1.8): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const tremolo = ctx.createOscillator();
    const tremoloGain = ctx.createGain();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.value = 26;
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    tremolo.type = 'sine';
    tremolo.frequency.value = 22;
    tremoloGain.gain.value = 0.06;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.25);
    gain.gain.setValueAtTime(0.1, now + duration - 0.4);
    gain.gain.linearRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    tremolo.connect(tremoloGain);
    tremoloGain.connect(gain.gain);
    gain.connect(this.master);

    osc.start(now);
    tremolo.start(now);
    osc.stop(now + duration + 0.05);
    tremolo.stop(now + duration + 0.05);
  }

  breathing(): void {
    const ctx = this.ensure();
    if (!ctx || !this.master || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 1.6;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.35);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.95);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + 1.05);
  }

  /* ---------------------------- 离世渐静 ---------------------------- */

  fadeToSilence(seconds = 4): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.heartbeat(false);
    try {
      this.master.gain.cancelScheduledValues(ctx.currentTime);
      this.master.gain.setValueAtTime(this.master.gain.value, ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    } catch {
      /* noop */
    }
    setTimeout(() => this.stopAmbient(0.2), seconds * 1000);
  }

  /** 恢复默认音量（离世仪式后重开） */
  resetVolume(): void {
    if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setValueAtTime(this.muted ? 0 : 0.6, this.ctx.currentTime);
    }
  }
}

export const audio = new AudioEngine();
