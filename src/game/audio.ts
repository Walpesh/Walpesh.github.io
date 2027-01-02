type Tone = {
  freq: number;
  dur: number;
  type: OscillatorType;
  gain: number;
  slide?: number;
};

const MELODY = [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33];

export class AudioBus {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfx: GainNode | null = null;
  muted = false;
  private unlocked = false;
  private note = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private musicOn = false;

  unlock(): void {
    try {
      const AC =
        typeof window !== "undefined"
          ? window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
          : undefined;
      if (!AC) return;
      if (!this.ctx) {
        const ctx = new AC();
        const master = ctx.createGain();
        const music = ctx.createGain();
        const sfx = ctx.createGain();
        music.gain.value = 0.9;
        sfx.gain.value = 1;
        master.gain.value = this.muted ? 0 : 1;
        music.connect(master);
        sfx.connect(master);
        master.connect(ctx.destination);
        this.ctx = ctx;
        this.master = master;
        this.music = music;
        this.sfx = sfx;
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
      this.unlocked = true;
    } catch {
      this.unlocked = false;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.master || !this.ctx) return;
    this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.02);
    if (muted) this.stopMusic();
    else if (this.unlocked) this.startMusic();
  }

  suspend(): void {
    this.stopMusic();
    if (this.ctx && this.ctx.state === "running") void this.ctx.suspend();
  }

  resume(): void {
    if (!this.ctx || !this.unlocked) return;
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (!this.muted) this.startMusic();
  }

  startMusic(): void {
    if (!this.unlocked || this.muted || this.musicOn) return;
    this.musicOn = true;
    this.loop();
  }

  stopMusic(): void {
    this.musicOn = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private loop(): void {
    if (!this.musicOn || this.muted) return;
    const freq = MELODY[this.note % MELODY.length] ?? 523;
    this.note += 1;
    this.tone({ freq, dur: 0.28, type: "triangle", gain: 0.035 }, true);
    this.timer = setTimeout(() => this.loop(), 420);
  }

  tap(): void {
    this.tone({ freq: 740, dur: 0.05, type: "square", gain: 0.04 });
  }

  flap(): void {
    this.tone({ freq: 620, dur: 0.09, type: "square", gain: 0.045, slide: 880 });
  }

  star(): void {
    this.tone({ freq: 880, dur: 0.08, type: "triangle", gain: 0.05 });
    this.tone({ freq: 1320, dur: 0.12, type: "triangle", gain: 0.04 });
  }

  candy(): void {
    this.tone({ freq: 520, dur: 0.07, type: "triangle", gain: 0.05 });
    this.tone({ freq: 780, dur: 0.1, type: "triangle", gain: 0.04 });
  }

  coffee(): void {
    this.tone({ freq: 392, dur: 0.12, type: "triangle", gain: 0.05 });
    this.tone({ freq: 523, dur: 0.16, type: "triangle", gain: 0.045 });
  }

  shieldBreak(): void {
    this.tone({ freq: 300, dur: 0.16, type: "sawtooth", gain: 0.04, slide: 140 });
  }

  hit(): void {
    this.tone({ freq: 180, dur: 0.2, type: "triangle", gain: 0.06, slide: 70 });
  }

  boss(): void {
    this.tone({ freq: 196, dur: 0.28, type: "triangle", gain: 0.05, slide: 140 });
    this.tone({ freq: 392, dur: 0.22, type: "square", gain: 0.03 });
  }

  win(): void {
    [523, 659, 784, 1046].forEach((freq, i) => {
      window.setTimeout(() => {
        this.tone({ freq, dur: 0.16, type: "triangle", gain: 0.05 });
      }, i * 120);
    });
  }

  lose(): void {
    this.tone({ freq: 392, dur: 0.16, type: "triangle", gain: 0.05, slide: 240 });
    this.tone({ freq: 220, dur: 0.28, type: "triangle", gain: 0.04 });
  }

  private tone(tone: Tone, music = false): void {
    try {
      if (!this.ctx || !this.unlocked || this.muted) return;
      const bus = music ? this.music : this.sfx;
      if (!bus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.freq, this.ctx.currentTime);
      if (tone.slide) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, tone.slide),
          this.ctx.currentTime + tone.dur,
        );
      }
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, tone.gain), this.ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + Math.max(0.03, tone.dur));
      osc.connect(gain);
      gain.connect(bus);
      osc.start();
      osc.stop(this.ctx.currentTime + tone.dur + 0.02);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    } catch {
      /* битый аудиоконтекст не останавливает игру */
    }
  }
}
