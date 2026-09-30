// CORE/EXPANSION: WebAudio synth SFX and a fixed (non-random) chiptune music loop.
type Wave = OscillatorType;

export class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxGain!: GainNode;
  musicGain!: GainNode;
  sfxVol = 0.6;
  musicVol = 0.35;
  private musicTimer = 0;
  private nextNoteTime = 0;
  private step = 0;
  private noiseBuf: AudioBuffer | null = null;
  superMode = false;

  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.master);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol;
      this.musicGain.connect(this.master);
      const len = this.ctx.sampleRate * 1;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      let s = 12345;
      for (let i = 0; i < len; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s / 0x7fffffff) * 2 - 1; }
      this.nextNoteTime = this.ctx.currentTime + 0.1;
    } catch { this.ctx = null; }
  }

  setVolumes(sfx: number, music: number) {
    this.sfxVol = sfx; this.musicVol = music;
    if (this.ctx) { this.sfxGain.gain.value = sfx; this.musicGain.gain.value = music; }
  }

  private tone(freq: number, dur: number, type: Wave = "square", vol = 0.2, slideTo?: number, delay = 0, dest?: AudioNode) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest ?? this.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }
  private noise(dur: number, vol = 0.2, freq = 1200, delay = 0) {
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(100, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxGain);
    s.start(t); s.stop(t + dur + 0.05);
  }

  private ringAlt = false;
  play(name: string) {
    if (!this.ctx) return;
    switch (name) {
      case "ring": {
        this.ringAlt = !this.ringAlt;
        const b = this.ringAlt ? 1 : 1.06;
        this.tone(1318 * b, 0.08, "square", 0.08);
        this.tone(1976 * b, 0.25, "square", 0.07, undefined, 0.06);
        break;
      }
      case "jump": this.tone(260, 0.18, "square", 0.12, 820); break;
      case "djump": this.tone(420, 0.14, "square", 0.1, 1100); break;
      case "spring": this.tone(180, 0.35, "triangle", 0.25, 1400); this.tone(360, 0.3, "square", 0.05, 2000); break;
      case "boost": this.noise(0.5, 0.35, 3000); this.tone(90, 0.4, "sawtooth", 0.15, 300); break;
      case "homing": this.tone(900, 0.12, "sawtooth", 0.1, 300); break;
      case "hit": this.noise(0.35, 0.4, 2400); this.tone(200, 0.25, "square", 0.12, 60); break;
      case "hurt": this.tone(600, 0.5, "sawtooth", 0.15, 120); this.noise(0.3, 0.2, 1500); break;
      case "dash": this.tone(300, 0.25, "square", 0.1, 1500); break;
      case "dashring": this.tone(500, 0.3, "triangle", 0.2, 1800); this.tone(750, 0.3, "triangle", 0.1, 2400, 0.05); break;
      case "bumper": this.tone(700, 0.15, "square", 0.15, 1000); this.tone(1400, 0.1, "square", 0.08, undefined, 0.05); break;
      case "checkpoint": this.tone(880, 0.2, "triangle", 0.2); this.tone(1320, 0.4, "triangle", 0.2, undefined, 0.15); break;
      case "spin": this.tone(200, 0.2, "sawtooth", 0.08, 900); break;
      case "release": this.noise(0.4, 0.3, 4000); this.tone(150, 0.4, "square", 0.12, 900); break;
      case "stomp": this.tone(400, 0.2, "square", 0.12, 80); break;
      case "land": this.noise(0.25, 0.4, 600); this.tone(120, 0.3, "sine", 0.3, 40); break;
      case "monitor": this.noise(0.2, 0.3, 3000); this.tone(1000, 0.3, "square", 0.08, 1500, 0.05); break;
      case "trick": this.tone(700, 0.12, "triangle", 0.15, 1400); break;
      case "cyloop": [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.25, "triangle", 0.15, undefined, i * 0.05)); break;
      case "emerald": [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.4, "triangle", 0.18, undefined, i * 0.1)); break;
      case "redring": [880, 1108, 1318, 1760].forEach((f, i) => this.tone(f, 0.3, "square", 0.08, undefined, i * 0.07)); break;
      case "chao": [660, 880, 990].forEach((f, i) => this.tone(f, 0.2, "sine", 0.25, undefined, i * 0.09)); break;
      case "gate": this.tone(1200, 0.15, "square", 0.08); this.tone(1600, 0.2, "square", 0.08, undefined, 0.07); break;
      case "success": [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.35, "square", 0.1, undefined, i * 0.08)); break;
      case "fail": [400, 350, 300, 200].forEach((f, i) => this.tone(f, 0.3, "square", 0.1, undefined, i * 0.12)); break;
      case "talk": this.tone(500 + (this.step % 4) * 60, 0.05, "square", 0.05); break;
      case "splash": this.noise(0.4, 0.25, 1800); break;
      case "shield": this.tone(300, 0.4, "sine", 0.2, 900); break;
      case "super": [262, 330, 392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, "sawtooth", 0.08, undefined, i * 0.06)); break;
      case "balloon": this.noise(0.1, 0.4, 5000); this.tone(900, 0.1, "square", 0.08, 1800); break;
      case "boss": this.tone(80, 0.8, "sawtooth", 0.3, 40); this.noise(0.8, 0.3, 800); break;
      case "tower": [392, 523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, "triangle", 0.15, undefined, i * 0.12)); break;
      case "select": this.tone(880, 0.06, "square", 0.08); break;
      case "grind": this.noise(0.09, 0.05, 6000); break;
      case "tap": this.tone(180, 0.04, "sine", 0.12); break;
    }
  }

  // Fixed composition (C major, upbeat, 150bpm). Never random.
  private lead = [72, 0, 76, 79, 81, 0, 79, 76, 77, 0, 74, 0, 72, 74, 76, 0,
    72, 0, 76, 79, 84, 0, 83, 81, 79, 0, 77, 76, 74, 0, 0, 0,
    69, 0, 72, 76, 77, 0, 76, 72, 74, 0, 71, 0, 67, 69, 71, 0,
    72, 74, 76, 77, 79, 0, 81, 83, 84, 0, 79, 0, 84, 0, 0, 0];
  private bass = [48, 48, 55, 48, 45, 45, 52, 45, 41, 41, 48, 41, 43, 43, 50, 43];
  private mtof(m: number) { return 440 * Math.pow(2, (m - 69) / 12); }

  updateMusic() {
    if (!this.ctx || this.musicVol <= 0.001) return;
    const spb = 60 / (this.superMode ? 172 : 150) / 2;
    while (this.nextNoteTime < this.ctx.currentTime + 0.15) {
      const t = this.nextNoteTime - this.ctx.currentTime;
      const s = this.step;
      const l = this.lead[s % this.lead.length];
      if (l) this.tone(this.mtof(l + (this.superMode ? 12 : 0)), spb * 1.6, "square", 0.05, undefined, Math.max(0, t), this.musicGain);
      if (s % 2 === 0) {
        const b = this.bass[(s >> 2) % this.bass.length];
        this.tone(this.mtof(b - 12), spb * 1.8, "triangle", 0.16, undefined, Math.max(0, t), this.musicGain);
      }
      if (s % 4 === 2) this.hat(Math.max(0, t));
      if (s % 8 === 0) this.kick(Math.max(0, t));
      this.nextNoteTime += spb;
      this.step++;
    }
    this.musicTimer++;
  }
  private hat(delay: number) {
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7000;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(this.musicGain); s.start(t); s.stop(t + 0.06);
  }
  private kick(delay: number) {
    this.tone(150, 0.15, "sine", 0.35, 40, delay, this.musicGain);
  }
}

export const audio = new Audio();
