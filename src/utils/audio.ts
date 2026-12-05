// Web Audio API Synthesized Acoustic Chanson, Room Ambience & Tactile Katran Sound Engine

export type BossTraitType =
  | 'nervous'
  | 'talkative'
  | 'wall_builder'
  | 'loaded_dice'
  | 'academic'
  | 'corrupt_warden'
  | 'grandmaster';

interface ChansonNote {
  note: number;
  delay: number;
  duration: number;
  type: 'bass' | 'pluck' | 'lead' | 'pad';
}

interface ChansonTrack {
  id: string;
  title: string;
  loopDurationMs: number;
  sequence: ChansonNote[];
}

class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbInput: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public enabled: boolean = true;
  public hapticsEnabled: boolean = true;
  public ambientEnabled: boolean = true;
  public volume: number = 0.8; // 0..1

  // Ambient loop nodes
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientDripTimer: number | null = null;

  // Chanson loop state
  private chansonInterval: number | null = null;
  private chansonTimeoutIds: number[] = [];
  public isChansonPlaying: boolean = false;
  public currentTrackIndex: number = 0;

  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.masterGain) {
      this.setupMasterBus(this.ctx);
    }
  }

  private setupMasterBus(ctx: AudioContext) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(3.5, ctx.currentTime);
    compressor.attack.setValueAtTime(0.004, ctx.currentTime);
    compressor.release.setValueAtTime(0.18, ctx.currentTime);

    const master = ctx.createGain();
    master.gain.setValueAtTime(1.0, ctx.currentTime);

    master.connect(compressor);
    compressor.connect(ctx.destination);

    // Warm barrack room delay/reverb network
    const reverbIn = ctx.createGain();
    reverbIn.gain.setValueAtTime(0.24, ctx.currentTime);

    const delayL = ctx.createDelay(0.5);
    delayL.delayTime.setValueAtTime(0.085, ctx.currentTime);

    const delayR = ctx.createDelay(0.5);
    delayR.delayTime.setValueAtTime(0.132, ctx.currentTime);

    const lpL = ctx.createBiquadFilter();
    lpL.type = 'lowpass';
    lpL.frequency.setValueAtTime(1550, ctx.currentTime);

    const lpR = ctx.createBiquadFilter();
    lpR.type = 'lowpass';
    lpR.frequency.setValueAtTime(1250, ctx.currentTime);

    const fbL = ctx.createGain();
    fbL.gain.setValueAtTime(0.28, ctx.currentTime);
    const fbR = ctx.createGain();
    fbR.gain.setValueAtTime(0.25, ctx.currentTime);

    reverbIn.connect(delayL);
    reverbIn.connect(delayR);

    delayL.connect(lpL);
    lpL.connect(fbL);
    fbL.connect(delayR);
    lpL.connect(master);

    delayR.connect(lpR);
    lpR.connect(fbR);
    fbR.connect(delayL);
    lpR.connect(master);

    this.compressor = compressor;
    this.masterGain = master;
    this.reverbInput = reverbIn;
    this.noiseBuffer = this.createNoiseBuffer(ctx);
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Slightly warm pink-ish texture
      data[i] = (lastOut + 0.08 * white) / 1.08;
      lastOut = data[i];
    }
    return buffer;
  }

  private getOutputNode(): AudioNode | null {
    if (!this.ctx) return null;
    return this.masterGain || this.ctx.destination;
  }

  private scaledVol(base: number): number {
    return Math.max(0.0001, base * Math.max(0, Math.min(1, this.volume)));
  }

  public syncAudioSettings() {
    if (this.ctx && this.ambientGain) {
      const target =
        this.enabled && this.ambientEnabled && this.volume > 0.01
          ? this.scaledVol(0.032)
          : 0.0001;
      this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
    }
    if (!this.enabled || this.volume <= 0.01) {
      this.stopAmbientLayer();
    }
  }

  // --- SUBTLE KATRAN BARRACK ROOM AMBIENCE (Lamp hum + night silence warmth) ---
  public ensureAmbientStarted() {
    if (!this.enabled || !this.ambientEnabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx || !this.noiseBuffer || this.ambientSource) return;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(260, this.ctx.currentTime);
      bp.Q.setValueAtTime(0.65, this.ctx.currentTime);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(this.scaledVol(0.028), this.ctx.currentTime + 1.5);

      src.connect(bp);
      bp.connect(lp);
      lp.connect(gain);
      const out = this.getOutputNode();
      if (out) gain.connect(out);

      src.start();
      this.ambientSource = src;
      this.ambientGain = gain;

      // Occasional distant radiator / barrack pipe subtle creak (rare, gentle)
      if (!this.ambientDripTimer) {
        this.ambientDripTimer = window.setInterval(() => {
          if (!this.enabled || !this.ambientEnabled || !this.ctx || this.ctx.state !== 'running') return;
          if (Math.random() > 0.55) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          const f = 180 + Math.random() * 140;
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + 0.09);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(this.scaledVol(0.012), now + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
          osc.connect(g);
          if (this.reverbInput) g.connect(this.reverbInput);
          osc.start(now);
          osc.stop(now + 0.14);
        }, 7500);
      }
    } catch {
      // Ignored
    }
  }

  public stopAmbientLayer() {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {}
      this.ambientSource = null;
    }
    this.ambientGain = null;
    if (this.ambientDripTimer) {
      clearInterval(this.ambientDripTimer);
      this.ambientDripTimer = null;
    }
  }

  // --- HELPER: Filtered Noise Burst for Tactile Wood / Bone Transients ---
  private playNoiseBurst(
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    peakGain: number,
    sendToReverb = true
  ) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.setValueAtTime(0.85 + Math.random() * 0.3, startTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);

    const out = this.getOutputNode();
    if (out) gain.connect(out);
    if (sendToReverb && this.reverbInput) gain.connect(this.reverbInput);

    src.start(startTime, Math.random() * 0.8, duration + 0.02);
    src.stop(startTime + duration + 0.02);
  }

  // --- TACTILE UI & GAMEPLAY SOUNDS ---
  public playButtonClick() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      this.ensureAmbientStarted();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      // Subtle bakelite/wood bead click
      this.playNoiseBurst(now, 0.016, 'bandpass', 1650, 2.5, this.scaledVol(0.09), false);

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(185, now + 0.024);
      gain.gain.setValueAtTime(this.scaledVol(0.08), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.03);
    } catch {}
  }

  public playError() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      // Double muted low wooden thud (authentic, non-buzzing)
      [0, 0.095].forEach((offset, i) => {
        const t = now + offset;
        this.playNoiseBurst(t, 0.03, 'lowpass', 420, 1.0, this.scaledVol(0.12), false);
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(i === 0 ? 155 : 122, t);
        osc.frequency.exponentialRampToValueAtTime(68, t + 0.075);
        gain.gain.setValueAtTime(this.scaledVol(0.22), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.09);
      });
    } catch {}
  }

  public playCheckerPickUp() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      this.ensureAmbientStarted();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      // Soft wooden lift friction + gentle click
      this.playNoiseBurst(now, 0.022, 'bandpass', 1200 + Math.random() * 250, 1.8, this.scaledVol(0.09), false);
    } catch {}
  }

  public playCheckerClack() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      this.ensureAmbientStarted();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      const pitchRand = 0.93 + Math.random() * 0.14;

      // 1. Sharp lacquered-wood contact transient
      this.playNoiseBurst(now, 0.018, 'bandpass', 1950 * pitchRand, 2.2, this.scaledVol(0.26), true);

      // 2. Hollow wooden box thump
      const bodyOsc = this.ctx.createOscillator();
      const bodyGain = this.ctx.createGain();
      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(215 * pitchRand, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(84 * pitchRand, now + 0.058);
      bodyGain.gain.setValueAtTime(this.scaledVol(0.36), now);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(out);
      if (this.reverbInput) bodyGain.connect(this.reverbInput);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.07);

      // 3. Ebonite/hardwood snap overtone
      const snapOsc = this.ctx.createOscillator();
      const snapGain = this.ctx.createGain();
      snapOsc.type = 'triangle';
      snapOsc.frequency.setValueAtTime(640 * pitchRand, now);
      snapOsc.frequency.exponentialRampToValueAtTime(240 * pitchRand, now + 0.025);
      snapGain.gain.setValueAtTime(this.scaledVol(0.18), now);
      snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      snapOsc.connect(snapGain);
      snapGain.connect(out);
      snapOsc.start(now);
      snapOsc.stop(now + 0.032);
    } catch {}
  }

  public playBearingOff() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      this.ensureAmbientStarted();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      // Double wooden tray slot drop (authentic wooden clack + deeper tray settle)
      [0, 0.065].forEach((offset, idx) => {
        const t = now + offset;
        this.playNoiseBurst(t, 0.024, 'bandpass', idx === 0 ? 1400 : 980, 1.9, this.scaledVol(0.2), true);

        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(idx === 0 ? 290 : 210, t);
        osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 115 : 88, t + 0.075);
        gain.gain.setValueAtTime(this.scaledVol(idx === 0 ? 0.3 : 0.24), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
        osc.connect(gain);
        gain.connect(out);
        if (this.reverbInput) gain.connect(this.reverbInput);
        osc.start(t);
        osc.stop(t + 0.09);
      });
    } catch {}
  }

  public playDiceShake() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      // Cupped palm bone-dice rattle (2 rapid crisp micro-clicks)
      [0, 0.038].forEach(offset => {
        const t = now + offset;
        this.playNoiseBurst(t, 0.015, 'bandpass', 2200 + Math.random() * 600, 3.2, this.scaledVol(0.14), true);
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(780 + Math.random() * 260, t);
        osc.frequency.exponentialRampToValueAtTime(280, t + 0.022);
        gain.gain.setValueAtTime(this.scaledVol(0.12), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.028);
      });
    } catch {}
  }

  public playDiceBounce(velocity: number = 1) {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      const v = Math.min(Math.max(velocity, 0.18), 1.4);
      const rand = 0.9 + Math.random() * 0.22;

      // Crisp bone-on-varnished-wood tap
      this.playNoiseBurst(now, 0.014, 'bandpass', 1700 * rand, 2.8, this.scaledVol(0.16 * v), true);

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(235 * rand, now);
      osc.frequency.exponentialRampToValueAtTime(78 * rand, now + 0.042);
      gain.gain.setValueAtTime(this.scaledVol(0.22 * v), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);
      osc.connect(gain);
      gain.connect(out);
      if (this.reverbInput) gain.connect(this.reverbInput);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {}
  }

  public playDiceCollision() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      // Sharp ivory/bone-on-bone clink
      const rand = 0.92 + Math.random() * 0.16;
      this.playNoiseBurst(now, 0.012, 'bandpass', 3100 * rand, 4.0, this.scaledVol(0.22), true);

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180 * rand, now);
      osc.frequency.exponentialRampToValueAtTime(420 * rand, now + 0.025);
      gain.gain.setValueAtTime(this.scaledVol(0.24), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.connect(gain);
      gain.connect(out);
      if (this.reverbInput) gain.connect(this.reverbInput);
      osc.start(now);
      osc.stop(now + 0.032);
    } catch {}
  }

  public playDiceRoll() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      this.ensureAmbientStarted();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      // Realistic cascading bone tumble onto hardwood (5 decaying hits)
      const hits = [0.0, 0.065, 0.145, 0.245, 0.36];
      hits.forEach((offset, idx) => {
        const t = now + offset + Math.random() * 0.018;
        const amp = Math.pow(0.72, idx);
        const pitch = 0.92 + Math.random() * 0.18;

        this.playNoiseBurst(t, 0.016, 'bandpass', 1850 * pitch, 2.6, this.scaledVol(0.18 * amp), true);

        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime((240 + Math.random() * 75) * pitch, t);
        osc.frequency.exponentialRampToValueAtTime(75, t + 0.045);
        gain.gain.setValueAtTime(this.scaledVol(0.24 * amp), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        osc.connect(gain);
        gain.connect(out);
        if (this.reverbInput) gain.connect(this.reverbInput);
        osc.start(t);
        osc.stop(t + 0.055);
      });
    } catch {}
  }

  public playVictory() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      // Soulful celebratory acoustic guitar Am -> C/G -> Am9 upward arpeggio strum
      const chord = [110.0, 164.81, 220.0, 261.63, 329.63, 440.0, 523.25];
      chord.forEach((freq, idx) => {
        this.playGuitarNote(freq, now + idx * 0.065, 1.45, idx < 2 ? 'bass' : 'lead', 0.17);
      });
    } catch {}
  }

  public playDefeat() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      // Heavy melancholic descending prison-ballad chord (Dm -> A7 -> Dm low)
      const notes = [329.63, 293.66, 261.63, 220.0, 146.83, 110.0];
      notes.forEach((freq, idx) => {
        this.playGuitarNote(freq, now + idx * 0.14, 1.35, idx >= 4 ? 'bass' : 'pluck', 0.16);
      });
    } catch {}
  }

  public playTableKnock() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      this.ensureAmbientStarted();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      [0, 0.14].forEach((offset, idx) => {
        const t = now + offset;
        const vol = idx === 0 ? 0.65 : 0.5;

        this.playNoiseBurst(t, 0.032, 'lowpass', 650, 1.2, this.scaledVol(vol * 0.45), true);

        const lowOsc = this.ctx!.createOscillator();
        const lowGain = this.ctx!.createGain();
        lowOsc.type = 'sine';
        lowOsc.frequency.setValueAtTime(125, t);
        lowOsc.frequency.exponentialRampToValueAtTime(36, t + 0.13);
        lowGain.gain.setValueAtTime(this.scaledVol(vol), t);
        lowGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        lowOsc.connect(lowGain);
        lowGain.connect(out);
        if (this.reverbInput) lowGain.connect(this.reverbInput);
        lowOsc.start(t);
        lowOsc.stop(t + 0.145);

        const midOsc = this.ctx!.createOscillator();
        const midGain = this.ctx!.createGain();
        midOsc.type = 'triangle';
        midOsc.frequency.setValueAtTime(340, t);
        midOsc.frequency.exponentialRampToValueAtTime(92, t + 0.045);
        midGain.gain.setValueAtTime(this.scaledVol(vol * 0.42), t);
        midGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        midOsc.connect(midGain);
        midGain.connect(out);
        midOsc.start(t);
        midOsc.stop(t + 0.055);
      });
    } catch {}
  }

  public playCough() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      // Realistic smoky throat-clear using formant-filtered breath noise + low glottal chest pulse
      [0, 0.16].forEach((offset, idx) => {
        const t = now + offset;
        const amp = idx === 0 ? 0.34 : 0.26;
        this.playNoiseBurst(t, 0.085, 'bandpass', idx === 0 ? 720 : 620, 2.2, this.scaledVol(amp), true);
        this.playNoiseBurst(t, 0.065, 'bandpass', 1450, 2.8, this.scaledVol(amp * 0.4), true);

        const osc = this.ctx!.createOscillator();
        const lp = this.ctx!.createBiquadFilter();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(idx === 0 ? 118 : 104, t);
        osc.frequency.exponentialRampToValueAtTime(76, t + 0.08);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(480, t);
        gain.gain.setValueAtTime(this.scaledVol(amp * 0.38), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(out);
        if (this.reverbInput) gain.connect(this.reverbInput);
        osc.start(t);
        osc.stop(t + 0.095);
      });
    } catch {}
  }

  public playMetalCellDoor() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      // 1. Iron bolt slide
      this.playNoiseBurst(now, 0.09, 'bandpass', 2400, 5.5, this.scaledVol(0.22), true);

      // 2. Heavy iron cell slam + metallic resonance
      const slamT = now + 0.07;
      this.playNoiseBurst(slamT, 0.14, 'lowpass', 950, 1.0, this.scaledVol(0.38), true);

      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(92, slamT);
      subOsc.frequency.exponentialRampToValueAtTime(28, slamT + 0.32);
      subGain.gain.setValueAtTime(this.scaledVol(0.45), slamT);
      subGain.gain.exponentialRampToValueAtTime(0.0001, slamT + 0.36);
      subOsc.connect(subGain);
      subGain.connect(out);
      if (this.reverbInput) subGain.connect(this.reverbInput);
      subOsc.start(slamT);
      subOsc.stop(slamT + 0.38);

      const clangOsc = this.ctx.createOscillator();
      const clangGain = this.ctx.createGain();
      clangOsc.type = 'triangle';
      clangOsc.frequency.setValueAtTime(315, slamT);
      clangOsc.frequency.exponentialRampToValueAtTime(148, slamT + 0.28);
      clangGain.gain.setValueAtTime(this.scaledVol(0.22), slamT);
      clangGain.gain.exponentialRampToValueAtTime(0.0001, slamT + 0.3);
      clangOsc.connect(clangGain);
      clangGain.connect(out);
      if (this.reverbInput) clangGain.connect(this.reverbInput);
      clangOsc.start(slamT);
      clangOsc.stop(slamT + 0.32);
    } catch {}
  }

  public playGuitarChords() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      this.ensureAmbientStarted();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const frequencies = [110, 164.81, 220, 261.63, 329.63];
      frequencies.forEach((freq, idx) => {
        this.playGuitarNote(freq, now + idx * 0.048, 1.35, idx === 0 ? 'bass' : 'pluck', 0.14);
      });
    } catch {}
  }

  public playAccusation() {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      // Dramatic low palm slap + dissonant tension string hit
      this.playTableKnock();
      this.playGuitarNote(164.81, now + 0.04, 0.9, 'lead', 0.18);
      this.playGuitarNote(233.08, now + 0.06, 0.9, 'lead', 0.15); // tritone katran tension
    } catch {}
  }

  public playBossSignatureSound(trait: BossTraitType) {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const out = this.getOutputNode();
      if (!out) return;

      if (trait === 'nervous') {
        // Quick nervous dice-fumble clack
        this.playNoiseBurst(now, 0.025, 'bandpass', 1800, 3.0, this.scaledVol(0.14), true);
        this.playNoiseBurst(now + 0.07, 0.02, 'bandpass', 2100, 3.0, this.scaledVol(0.11), true);
      } else if (trait === 'talkative') {
        // Short playful whistle chirp
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1150, now);
        osc.frequency.linearRampToValueAtTime(1480, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(this.scaledVol(0.12), now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.connect(g);
        g.connect(out);
        if (this.reverbInput) g.connect(this.reverbInput);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (trait === 'wall_builder') {
        // Heavy timber/sawmill block slam
        this.playTableKnock();
      } else if (trait === 'loaded_dice') {
        // Subtle metallic magnet click + smooth slide
        this.playNoiseBurst(now, 0.015, 'bandpass', 3600, 5.5, this.scaledVol(0.18), true);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1520, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.045);
        g.gain.setValueAtTime(this.scaledVol(0.12), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.055);
      } else if (trait === 'academic') {
        // Calm wooden bead click + low thoughtful hum
        this.playButtonClick();
        this.playGuitarNote(146.83, now + 0.04, 0.85, 'bass', 0.11);
      } else if (trait === 'corrupt_warden') {
        // Heavy brass/iron stamp + cell key jangle
        this.playMetalCellDoor();
      } else if (trait === 'grandmaster') {
        // Resonant ebonite beads double-clack + deep Am chord
        this.playDiceCollision();
        this.playGuitarNote(110.0, now + 0.05, 1.4, 'bass', 0.15);
        this.playGuitarNote(329.63, now + 0.09, 1.4, 'lead', 0.12);
      }
    } catch {}
  }

  // --- WARM ACOUSTIC GUITAR & BAYAN SYNTHESIS ---
  private playGuitarNote(
    freq: number,
    startTime: number,
    duration: number,
    voice: ChansonNote['type'],
    volOverride?: number
  ) {
    if (!this.ctx) return;
    const out = this.getOutputNode();
    if (!out) return;

    if (voice === 'pad') {
      // Soft smoky barrack bayan/accordion sustained chord tone
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 1.003, startTime); // subtle chorusing reed warmth

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(720, startTime);
      filter.Q.setValueAtTime(0.8, startTime);

      const peak = this.scaledVol(volOverride ?? 0.032);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.25);
      gain.gain.setValueAtTime(peak * 0.85, startTime + Math.max(0.28, duration - 0.35));
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      if (this.reverbInput) gain.connect(this.reverbInput);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.04);
      osc2.stop(startTime + duration + 0.04);
      return;
    }

    // Plucked Nylon / Steel Acoustic Guitar (harmonic blend + dynamic pluck filter sweep)
    const oscFund = this.ctx.createOscillator();
    const oscHarm = this.ctx.createOscillator();
    const pluckFilter = this.ctx.createBiquadFilter();
    const bodyFilter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscFund.type = voice === 'bass' ? 'triangle' : 'sawtooth';
    oscHarm.type = 'sine';
    oscFund.frequency.setValueAtTime(freq, startTime);
    oscHarm.frequency.setValueAtTime(freq * 2, startTime);

    // Expressive slight finger vibrato on long lead notes
    if (voice === 'lead' && duration >= 0.7) {
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(4.8, startTime);
      lfoGain.gain.setValueAtTime(freq * 0.006, startTime);
      lfo.connect(lfoGain);
      lfoGain.connect(oscFund.frequency);
      lfo.start(startTime + 0.18);
      lfo.stop(startTime + duration);
    }

    // Pluck brightness decays rapidly like a real acoustic guitar string
    pluckFilter.type = 'lowpass';
    const brightStart = voice === 'bass' ? 950 : voice === 'lead' ? 2550 : 1850;
    const warmEnd = voice === 'bass' ? 240 : 480;
    pluckFilter.frequency.setValueAtTime(brightStart, startTime);
    pluckFilter.frequency.exponentialRampToValueAtTime(warmEnd, startTime + Math.min(0.42, duration * 0.7));
    pluckFilter.Q.setValueAtTime(1.1, startTime);

    // Acoustic guitar hollow wooden body resonance (~150Hz warmth)
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.setValueAtTime(150, startTime);
    bodyFilter.gain.setValueAtTime(3.2, startTime);

    const defaultBase = voice === 'bass' ? 0.115 : voice === 'lead' ? 0.082 : 0.062;
    const peak = this.scaledVol(volOverride ?? defaultBase);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(peak * 0.35, startTime + Math.min(0.28, duration * 0.45));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(voice === 'bass' ? 0.45 : 0.25, startTime);

    oscFund.connect(pluckFilter);
    oscHarm.connect(harmGain);
    harmGain.connect(pluckFilter);
    pluckFilter.connect(bodyFilter);
    bodyFilter.connect(gain);

    gain.connect(out);
    if (this.reverbInput) gain.connect(this.reverbInput);

    // Tiny subtle finger-string pluck noise transient
    if (voice !== 'bass') {
      this.playNoiseBurst(startTime, 0.01, 'bandpass', Math.min(3200, freq * 3.5), 2.5, peak * 0.22, false);
    }

    oscFund.start(startTime);
    oscHarm.start(startTime);
    oscFund.stop(startTime + duration + 0.04);
    oscHarm.stop(startTime + duration + 0.04);
  }

  // --- AUTHENTIC PRISON-ZONE ACOUSTIC CHANSON ARRANGEMENTS ---
  public static readonly CHANSON_TRACKS: ChansonTrack[] = [
    {
      id: 'central',
      title: '«Вечірній етап» (Блатний перебір Am)',
      loopDurationMs: 12800,
      sequence: [
        // Bar 1: Am (Bass A2 -> E3-A3-C4-E4-C4 + lead melody)
        { note: 110.0, delay: 0.0, duration: 1.5, type: 'bass' },
        { note: 110.0, delay: 0.0, duration: 3.1, type: 'pad' },
        { note: 164.81, delay: 0.35, duration: 0.8, type: 'pluck' },
        { note: 220.0, delay: 0.70, duration: 0.8, type: 'pluck' },
        { note: 329.63, delay: 1.05, duration: 0.9, type: 'lead' },
        { note: 261.63, delay: 1.40, duration: 0.7, type: 'pluck' },
        { note: 220.0, delay: 1.75, duration: 0.7, type: 'pluck' },
        { note: 164.81, delay: 2.10, duration: 0.8, type: 'bass' },
        { note: 329.63, delay: 2.45, duration: 0.65, type: 'lead' },
        { note: 349.23, delay: 2.80, duration: 0.6, type: 'lead' },
        // Bar 2: Dm
        { note: 146.83, delay: 3.20, duration: 1.5, type: 'bass' },
        { note: 146.83, delay: 3.20, duration: 3.1, type: 'pad' },
        { note: 220.0, delay: 3.55, duration: 0.8, type: 'pluck' },
        { note: 293.66, delay: 3.90, duration: 0.8, type: 'pluck' },
        { note: 440.0, delay: 4.25, duration: 1.0, type: 'lead' },
        { note: 349.23, delay: 4.65, duration: 0.75, type: 'lead' },
        { note: 293.66, delay: 5.05, duration: 0.7, type: 'pluck' },
        { note: 174.61, delay: 5.45, duration: 0.8, type: 'bass' },
        { note: 329.63, delay: 5.85, duration: 0.7, type: 'lead' },
        // Bar 3: E7 (Classic Russian/Ukrainian chanson dominant turnaround)
        { note: 82.41, delay: 6.40, duration: 1.6, type: 'bass' },
        { note: 164.81, delay: 6.40, duration: 3.1, type: 'pad' },
        { note: 207.65, delay: 6.75, duration: 0.8, type: 'pluck' },
        { note: 246.94, delay: 7.10, duration: 0.8, type: 'pluck' },
        { note: 293.66, delay: 7.45, duration: 0.9, type: 'lead' },
        { note: 329.63, delay: 7.85, duration: 0.9, type: 'lead' },
        { note: 246.94, delay: 8.25, duration: 0.7, type: 'pluck' },
        { note: 123.47, delay: 8.65, duration: 0.8, type: 'bass' },
        { note: 207.65, delay: 9.05, duration: 0.8, type: 'lead' },
        // Bar 4: Am resolution + bass walk G -> F -> E
        { note: 110.0, delay: 9.60, duration: 1.8, type: 'bass' },
        { note: 164.81, delay: 9.95, duration: 0.9, type: 'pluck' },
        { note: 220.0, delay: 10.30, duration: 0.9, type: 'pluck' },
        { note: 261.63, delay: 10.65, duration: 1.0, type: 'lead' },
        { note: 246.94, delay: 11.15, duration: 0.65, type: 'lead' },
        { note: 220.0, delay: 11.60, duration: 1.1, type: 'lead' },
        { note: 98.0, delay: 12.15, duration: 0.6, type: 'bass' },
      ],
    },
    {
      id: 'fraer',
      title: '«Що ти, фраєр, здав назад»',
      loopDurationMs: 11200,
      sequence: [
        // Am bouncy cabaret-chanson bass-chord groove
        { note: 110.0, delay: 0.0, duration: 0.85, type: 'bass' },
        { note: 220.0, delay: 0.30, duration: 0.45, type: 'pluck' },
        { note: 261.63, delay: 0.32, duration: 0.45, type: 'pluck' },
        { note: 329.63, delay: 0.34, duration: 0.55, type: 'lead' },
        { note: 164.81, delay: 0.70, duration: 0.7, type: 'bass' },
        { note: 329.63, delay: 1.05, duration: 0.5, type: 'lead' },
        { note: 293.66, delay: 1.38, duration: 0.5, type: 'lead' },
        // Dm
        { note: 146.83, delay: 1.80, duration: 0.9, type: 'bass' },
        { note: 146.83, delay: 1.80, duration: 2.2, type: 'pad' },
        { note: 293.66, delay: 2.15, duration: 0.5, type: 'pluck' },
        { note: 349.23, delay: 2.48, duration: 0.6, type: 'lead' },
        { note: 440.0, delay: 2.82, duration: 0.8, type: 'lead' },
        { note: 349.23, delay: 3.30, duration: 0.55, type: 'pluck' },
        // G7 -> C
        { note: 98.0, delay: 3.80, duration: 0.9, type: 'bass' },
        { note: 246.94, delay: 4.15, duration: 0.5, type: 'pluck' },
        { note: 293.66, delay: 4.50, duration: 0.55, type: 'lead' },
        { note: 392.0, delay: 4.85, duration: 0.75, type: 'lead' },
        { note: 130.81, delay: 5.50, duration: 1.0, type: 'bass' },
        { note: 261.63, delay: 5.85, duration: 0.55, type: 'pluck' },
        { note: 329.63, delay: 6.20, duration: 0.7, type: 'lead' },
        // E7 -> Am chromatic descending turnaround
        { note: 82.41, delay: 6.90, duration: 1.2, type: 'bass' },
        { note: 207.65, delay: 6.90, duration: 2.2, type: 'pad' },
        { note: 207.65, delay: 7.25, duration: 0.55, type: 'pluck' },
        { note: 246.94, delay: 7.60, duration: 0.55, type: 'pluck' },
        { note: 329.63, delay: 7.95, duration: 0.7, type: 'lead' },
        { note: 110.0, delay: 8.65, duration: 1.6, type: 'bass' },
        { note: 329.63, delay: 9.00, duration: 0.5, type: 'lead' },
        { note: 293.66, delay: 9.40, duration: 0.5, type: 'lead' },
        { note: 261.63, delay: 9.80, duration: 0.5, type: 'lead' },
        { note: 246.94, delay: 10.20, duration: 0.5, type: 'lead' },
        { note: 220.0, delay: 10.60, duration: 0.85, type: 'lead' },
      ],
    },
    {
      id: 'portnoy',
      title: '«Єврейський кравець» (Двір у Dm)',
      loopDurationMs: 12000,
      sequence: [
        // Dm
        { note: 146.83, delay: 0.0, duration: 1.4, type: 'bass' },
        { note: 146.83, delay: 0.0, duration: 2.8, type: 'pad' },
        { note: 220.0, delay: 0.40, duration: 0.7, type: 'pluck' },
        { note: 293.66, delay: 0.80, duration: 0.7, type: 'pluck' },
        { note: 349.23, delay: 1.20, duration: 0.85, type: 'lead' },
        { note: 440.0, delay: 1.65, duration: 1.0, type: 'lead' },
        { note: 349.23, delay: 2.20, duration: 0.65, type: 'pluck' },
        // Gm
        { note: 98.0, delay: 2.85, duration: 1.5, type: 'bass' },
        { note: 196.0, delay: 2.85, duration: 2.8, type: 'pad' },
        { note: 233.08, delay: 3.25, duration: 0.75, type: 'pluck' },
        { note: 293.66, delay: 3.65, duration: 0.75, type: 'pluck' },
        { note: 392.0, delay: 4.05, duration: 0.9, type: 'lead' },
        { note: 349.23, delay: 4.60, duration: 0.8, type: 'lead' },
        { note: 293.66, delay: 5.10, duration: 0.7, type: 'pluck' },
        // A7
        { note: 110.0, delay: 5.75, duration: 1.5, type: 'bass' },
        { note: 220.0, delay: 6.15, duration: 0.7, type: 'pluck' },
        { note: 277.18, delay: 6.55, duration: 0.75, type: 'pluck' },
        { note: 329.63, delay: 6.95, duration: 0.85, type: 'lead' },
        { note: 415.30, delay: 7.40, duration: 0.8, type: 'lead' },
        { note: 349.23, delay: 7.95, duration: 0.7, type: 'lead' },
        // Dm final cadence
        { note: 146.83, delay: 8.65, duration: 2.2, type: 'bass' },
        { note: 220.0, delay: 9.05, duration: 0.9, type: 'pluck' },
        { note: 293.66, delay: 9.45, duration: 0.9, type: 'pluck' },
        { note: 349.23, delay: 9.85, duration: 1.0, type: 'lead' },
        { note: 440.0, delay: 10.35, duration: 1.4, type: 'lead' },
      ],
    },
    {
      id: 'september3',
      title: '«3 Вересня» (Баракний романс Em)',
      loopDurationMs: 11600,
      sequence: [
        // Em
        { note: 82.41, delay: 0.0, duration: 1.5, type: 'bass' },
        { note: 164.81, delay: 0.0, duration: 2.8, type: 'pad' },
        { note: 164.81, delay: 0.35, duration: 0.75, type: 'pluck' },
        { note: 196.0, delay: 0.70, duration: 0.75, type: 'pluck' },
        { note: 246.94, delay: 1.05, duration: 0.85, type: 'lead' },
        { note: 329.63, delay: 1.45, duration: 1.1, type: 'lead' },
        { note: 246.94, delay: 2.15, duration: 0.7, type: 'pluck' },
        // Am
        { note: 110.0, delay: 2.80, duration: 1.5, type: 'bass' },
        { note: 220.0, delay: 2.80, duration: 2.8, type: 'pad' },
        { note: 220.0, delay: 3.15, duration: 0.75, type: 'pluck' },
        { note: 261.63, delay: 3.50, duration: 0.75, type: 'pluck' },
        { note: 329.63, delay: 3.85, duration: 0.9, type: 'lead' },
        { note: 440.0, delay: 4.35, duration: 1.0, type: 'lead' },
        // B7
        { note: 123.47, delay: 5.55, duration: 1.6, type: 'bass' },
        { note: 246.94, delay: 5.95, duration: 0.75, type: 'pluck' },
        { note: 311.13, delay: 6.35, duration: 0.8, type: 'pluck' },
        { note: 369.99, delay: 6.75, duration: 0.9, type: 'lead' },
        { note: 440.0, delay: 7.20, duration: 0.85, type: 'lead' },
        { note: 392.0, delay: 7.75, duration: 0.7, type: 'lead' },
        // Em
        { note: 82.41, delay: 8.40, duration: 2.2, type: 'bass' },
        { note: 164.81, delay: 8.80, duration: 0.9, type: 'pluck' },
        { note: 246.94, delay: 9.20, duration: 0.9, type: 'pluck' },
        { note: 329.63, delay: 9.60, duration: 1.4, type: 'lead' },
      ],
    },
    {
      id: 'taxi',
      title: '«Зеленооке таксі» (Гітара біля печі)',
      loopDurationMs: 11000,
      sequence: [
        { note: 110.0, delay: 0.0, duration: 1.3, type: 'bass' },
        { note: 220.0, delay: 0.35, duration: 0.65, type: 'pluck' },
        { note: 261.63, delay: 0.70, duration: 0.65, type: 'pluck' },
        { note: 329.63, delay: 1.05, duration: 0.9, type: 'lead' },
        { note: 87.31, delay: 2.00, duration: 1.3, type: 'bass' },
        { note: 174.61, delay: 2.00, duration: 2.4, type: 'pad' },
        { note: 174.61, delay: 2.35, duration: 0.65, type: 'pluck' },
        { note: 220.0, delay: 2.70, duration: 0.65, type: 'pluck' },
        { note: 261.63, delay: 3.05, duration: 0.85, type: 'lead' },
        { note: 146.83, delay: 4.00, duration: 1.3, type: 'bass' },
        { note: 293.66, delay: 4.35, duration: 0.65, type: 'pluck' },
        { note: 349.23, delay: 4.70, duration: 0.65, type: 'pluck' },
        { note: 440.0, delay: 5.05, duration: 0.95, type: 'lead' },
        { note: 82.41, delay: 6.00, duration: 1.6, type: 'bass' },
        { note: 207.65, delay: 6.35, duration: 0.7, type: 'pluck' },
        { note: 246.94, delay: 6.70, duration: 0.7, type: 'pluck' },
        { note: 329.63, delay: 7.05, duration: 0.9, type: 'lead' },
        { note: 110.0, delay: 8.10, duration: 2.0, type: 'bass' },
        { note: 261.63, delay: 8.50, duration: 0.8, type: 'pluck' },
        { note: 220.0, delay: 9.00, duration: 1.4, type: 'lead' },
      ],
    },
  ];

  public getCurrentTrackTitle(): string {
    return SoundManager.CHANSON_TRACKS[this.currentTrackIndex]?.title || 'Зонський шансон';
  }

  public nextChansonTrack(): string {
    this.currentTrackIndex = (this.currentTrackIndex + 1) % SoundManager.CHANSON_TRACKS.length;
    if (this.isChansonPlaying) {
      this.stopChansonMusic();
      this.startChansonMusic();
    }
    return this.getCurrentTrackTitle();
  }

  public startChansonMusic(trackIndex?: number) {
    if (typeof trackIndex === 'number') {
      this.currentTrackIndex = trackIndex % SoundManager.CHANSON_TRACKS.length;
    }
    if (this.chansonInterval) {
      clearInterval(this.chansonInterval);
      this.chansonInterval = null;
    }
    this.chansonTimeoutIds.forEach(id => clearTimeout(id));
    this.chansonTimeoutIds = [];

    this.isChansonPlaying = true;
    this.initCtx();
    this.ensureAmbientStarted();

    const track = SoundManager.CHANSON_TRACKS[this.currentTrackIndex] || SoundManager.CHANSON_TRACKS[0];

    const playChansonCycle = () => {
      if (!this.isChansonPlaying || !this.enabled || this.volume <= 0.01) return;
      try {
        this.initCtx();
        if (!this.ctx) return;
        const baseTime = this.ctx.currentTime + 0.06;

        track.sequence.forEach(item => {
          this.playGuitarNote(item.note, baseTime + item.delay, item.duration, item.type);
        });
      } catch {}
    };

    playChansonCycle();
    this.chansonInterval = window.setInterval(playChansonCycle, track.loopDurationMs);
  }

  public stopChansonMusic() {
    this.isChansonPlaying = false;
    if (this.chansonInterval) {
      clearInterval(this.chansonInterval);
      this.chansonInterval = null;
    }
    this.chansonTimeoutIds.forEach(id => clearTimeout(id));
    this.chansonTimeoutIds = [];
  }

  public toggleChansonMusic(): boolean {
    if (this.isChansonPlaying) {
      this.stopChansonMusic();
      return false;
    } else {
      this.startChansonMusic();
      return true;
    }
  }

  public triggerHaptic(type: 'light' | 'medium' | 'success' | 'warning' = 'light') {
    if (!this.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        if (type === 'light') navigator.vibrate(12);
        else if (type === 'medium') navigator.vibrate(25);
        else if (type === 'success') navigator.vibrate([15, 40, 30]);
        else if (type === 'warning') navigator.vibrate([30, 50, 30]);
      } catch {}
    }
  }
}

export const soundManager = new SoundManager();
export const toggleChansonMusic = () => soundManager.toggleChansonMusic();
export const startChansonMusic = (trackIndex?: number) => soundManager.startChansonMusic(trackIndex);
export const stopChansonMusic = () => soundManager.stopChansonMusic();
export const nextChansonTrack = () => soundManager.nextChansonTrack();
export const getCurrentTrackTitle = () => soundManager.getCurrentTrackTitle();
