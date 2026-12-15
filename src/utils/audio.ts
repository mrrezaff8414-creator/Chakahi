/**
 * Web Audio API synthesizer for rich sound effects & upbeat groovy background music.
 * Zero external audio file dependencies.
 */

// Frequencies in Hz
const NOTE: Record<string, number> = {
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// 64-step (4 bars of 16th notes) upbeat tropical/groovy marimba-pop melody
const MELODY_PATTERN: (keyof typeof NOTE | null)[] = [
  // Bar 1 (Am)
  'E5', null, 'G5', null, 'A5', null, 'G5', 'E5',
  null, 'C5', 'D5', null, 'E5', null, 'D5', 'C5',
  // Bar 2 (F)
  'A4', null, 'C5', null, 'D5', null, 'E5', null,
  'F5', null, 'E5', 'D5', 'C5', null, 'A4', null,
  // Bar 3 (G)
  'G5', null, 'E5', null, 'D5', null, 'B4', 'D5',
  null, 'E5', 'G5', null, 'A5', null, 'G5', 'E5',
  // Bar 4 (Em -> Am turnaround)
  'E5', null, 'D5', 'C5', 'D5', null, 'E5', null,
  'C5', null, 'A4', null, 'E5', null, 'G5', null,
];

// Syncopated groovy bassline (64 steps)
const BASS_PATTERN: (keyof typeof NOTE | null)[] = [
  // Bar 1 (Am)
  'A2', null, null, 'A2', null, null, 'E3', null,
  'A2', null, null, 'G2', null, 'A2', null, 'E2',
  // Bar 2 (F)
  'F2', null, null, 'F2', null, null, 'C3', null,
  'F2', null, null, 'E2', null, 'F2', null, 'G2',
  // Bar 3 (G)
  'G2', null, null, 'G2', null, null, 'D3', null,
  'G2', null, null, 'D3', null, 'G2', null, 'B2',
  // Bar 4 (Em -> Am)
  'E2', null, null, 'E2', null, null, 'B2', null,
  'E2', null, 'G2', null, 'A2', null, 'E2', null,
];

// Chord stabs per 16 steps (on upbeat & syncopation)
const BAR_CHORDS: (keyof typeof NOTE)[][] = [
  ['A3', 'C4', 'E4'],
  ['F3', 'A3', 'C4'],
  ['G3', 'B4', 'D4'],
  ['E3', 'G3', 'B4'],
];

class SoundManager {
  private ctx: AudioContext | null = null;
  private soundEnabled: boolean = true;
  private musicEnabled: boolean = true;

  // Music engine state
  private musicMasterGain: GainNode | null = null;
  private musicDelayNode: DelayNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime: number = 0;
  private currentStep: number = 0;
  private isMusicRunning: boolean = false;
  private visibilityBound: boolean = false;

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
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
    if (!this.visibilityBound && typeof document !== 'undefined') {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopSchedulerOnly();
        } else if (this.musicEnabled) {
          this.startMusic();
        }
      });
    }
    return this.ctx;
  }

  private ensureMusicBus(ctx: AudioContext) {
    if (!this.musicMasterGain) {
      this.musicMasterGain = ctx.createGain();
      this.musicMasterGain.gain.value = 0.16;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 3;

      this.musicMasterGain.connect(compressor);
      compressor.connect(ctx.destination);

      // Warm rhythmic echo send
      this.musicDelayNode = ctx.createDelay(0.5);
      this.musicDelayNode.delayTime.value = 0.258; // ~dotted 8th at 116 BPM
      const feedback = ctx.createGain();
      feedback.gain.value = 0.24;
      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 1900;
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.28;

      this.musicDelayNode.connect(wetFilter);
      wetFilter.connect(feedback);
      feedback.connect(this.musicDelayNode);
      wetFilter.connect(wetGain);
      wetGain.connect(this.musicMasterGain);
    }

    if (!this.noiseBuffer) {
      const sampleRate = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, sampleRate * 0.1, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
  }

  public setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  public isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public unlockAndSyncMusic() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.musicEnabled && !this.isMusicRunning) {
      this.startMusic();
    }
  }

  public startMusic() {
    if (!this.musicEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    this.ensureMusicBus(ctx);
    if (this.musicMasterGain) {
      this.musicMasterGain.gain.setTargetAtTime(0.16, ctx.currentTime, 0.08);
    }

    if (this.isMusicRunning) return;
    this.isMusicRunning = true;
    this.nextNoteTime = ctx.currentTime + 0.06;

    // Lookahead scheduler every 40ms for rock-solid timing
    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.musicEnabled || this.ctx.state !== 'running') return;
      const scheduleAhead = 0.16;
      const stepDuration = 60 / 116 / 4; // 116 BPM 16th-note (~129ms)

      while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
        this.scheduleMusicStep(this.currentStep, this.nextNoteTime);
        this.nextNoteTime += stepDuration;
        this.currentStep = (this.currentStep + 1) % 64;
      }
    }, 40);
  }

  private stopSchedulerOnly() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isMusicRunning = false;
  }

  public stopMusic() {
    this.stopSchedulerOnly();
    if (this.ctx && this.musicMasterGain) {
      this.musicMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
    }
  }

  private scheduleMusicStep(step: number, time: number) {
    const ctx = this.ctx;
    const bus = this.musicMasterGain;
    if (!ctx || !bus) return;

    const barIdx = Math.floor(step / 16);
    const stepInBar = step % 16;

    // 1. Marimba / Kalimba Pluck Melody
    const melNote = MELODY_PATTERN[step];
    if (melNote) {
      const freq = NOTE[melNote];
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, time);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, time);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.24, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(bus);
      if (this.musicDelayNode) gain.connect(this.musicDelayNode);

      osc.start(time);
      overtone.start(time);
      osc.stop(time + 0.26);
      overtone.stop(time + 0.12);
    }

    // 2. Warm Groovy Bassline
    const bassNote = BASS_PATTERN[step];
    if (bassNote) {
      const freq = NOTE[bassNote];
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, time);
      filter.frequency.exponentialRampToValueAtTime(160, time + 0.22);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.28, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);

      osc.start(time);
      osc.stop(time + 0.27);
    }

    // 3. Upbeat Off-beat Chord Plucks (steps 2, 6, 10, 14)
    if (stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
      const chord = BAR_CHORDS[barIdx];
      chord.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(NOTE[n], time);

        gain.gain.setValueAtTime(0.001, time);
        gain.gain.linearRampToValueAtTime(0.055, time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

        osc.connect(gain);
        gain.connect(bus);
        osc.start(time);
        osc.stop(time + 0.16);
      });
    }

    // 4. Punchy Soft Kick (steps 0, 4, 8, 12 + syncopated 10)
    if (stepInBar % 4 === 0 || stepInBar === 10) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

      const level = stepInBar === 10 ? 0.26 : 0.38;
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(time);
      osc.stop(time + 0.15);
    }

    // 5. Crisp Wooden Rimshot / Clave Backbeat (steps 4, 12 + syncopated 7)
    if (stepInBar === 4 || stepInBar === 12 || stepInBar === 7) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(stepInBar === 7 ? 1150 : 920, time);
      osc.frequency.exponentialRampToValueAtTime(420, time + 0.045);

      gain.gain.setValueAtTime(stepInBar === 7 ? 0.07 : 0.14, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(time);
      osc.stop(time + 0.06);
    }

    // 6. Airy 16th-note Shaker Hi-Hat
    if (this.noiseBuffer && (step % 2 === 0 || stepInBar === 15)) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const gain = ctx.createGain();
      const accent = step % 4 === 2 ? 0.055 : 0.025;
      gain.gain.setValueAtTime(accent, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(bus);
      src.start(time);
      src.stop(time + 0.05);
    }
  }

  /**
   * Sound of dice rattling and tumbling
   */
  public playDiceRoll() {
    this.unlockAndSyncMusic();
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 7; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(160 + Math.random() * 220, now + i * 0.06);

      gain.gain.setValueAtTime(0, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.12, now + i * 0.06 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.05);
    }
  }

  /**
   * Sound of a piece taking a step on the board (wooden tok)
   */
  public playPieceStep() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.07);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * Striking / capturing an opponent's piece! (punchy hit)
   */
  public playCapture() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(260, now);
    osc1.frequency.exponentialRampToValueAtTime(45, now + 0.28);

    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.32);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(800, now + 0.05);
    osc2.frequency.exponentialRampToValueAtTime(400, now + 0.35);

    gain2.gain.setValueAtTime(0, now);
    gain2.gain.setValueAtTime(0.2, now + 0.05);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    osc2.start(now + 0.05);
    osc2.stop(now + 0.36);
  }

  /**
   * Rolling a 6 (celebration ding)
   */
  public playSix() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.26);
    });
  }

  /**
   * 3rd consecutive 6 cancelled / turn forfeited
   */
  public playTripleSixForfeit() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    [330, 220].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0, now + idx * 0.14);
      gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.14 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.2);
    });
  }

  /**
   * Reaching a safe spot, ladder climb, or unlocking piece
   */
  public playSafe() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880.0, now + 0.1);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.42);
  }

  /**
   * Piece entering the Goal!
   */
  public playGoal() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);

      gain.gain.setValueAtTime(0, now + idx * 0.07);
      gain.gain.linearRampToValueAtTime(0.22, now + idx * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.32);
    });
  }

  /**
   * Victory Fanfare
   */
  public playWinFanfare() {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const arpeggio = [
      { f: 523.25, t: 0.0, d: 0.15 },
      { f: 659.25, t: 0.15, d: 0.15 },
      { f: 783.99, t: 0.3, d: 0.15 },
      { f: 1046.5, t: 0.45, d: 0.5 },
      { f: 880.0, t: 0.75, d: 0.15 },
      { f: 1046.5, t: 0.95, d: 0.7 },
    ];

    arpeggio.forEach((note) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, now + note.t);

      gain.gain.setValueAtTime(0, now + note.t);
      gain.gain.linearRampToValueAtTime(0.25, now + note.t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.d);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.t);
      osc.stop(now + note.t + note.d + 0.05);
    });
  }

  /**
   * UI Click
   */
  public playClick() {
    this.unlockAndSyncMusic();
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.04);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const soundManager = new SoundManager();
