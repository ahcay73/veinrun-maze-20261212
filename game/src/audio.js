// 24 synthesized sound cues, no audio files: every cue is a small
// WebAudio recipe (waveform, pitch slide, length) in the table below.

export const CUES = [
  { id: 'step', wave: 'sine', from: 220, to: 180, seconds: 0.05, gain: 0.05 },
  { id: 'bump', wave: 'square', from: 90, to: 60, seconds: 0.08, gain: 0.08 },
  { id: 'dna', wave: 'sine', from: 880, to: 1320, seconds: 0.12, gain: 0.12 },
  { id: 'dna-big', wave: 'sine', from: 660, to: 1560, seconds: 0.2, gain: 0.14 },
  { id: 'heal', wave: 'triangle', from: 520, to: 780, seconds: 0.25, gain: 0.12 },
  { id: 'speed', wave: 'sawtooth', from: 400, to: 1100, seconds: 0.18, gain: 0.07 },
  { id: 'shield', wave: 'triangle', from: 340, to: 510, seconds: 0.22, gain: 0.12 },
  { id: 'pulse', wave: 'sawtooth', from: 900, to: 240, seconds: 0.16, gain: 0.11 },
  { id: 'hit-enemy', wave: 'square', from: 300, to: 120, seconds: 0.1, gain: 0.12 },
  { id: 'kill-enemy', wave: 'square', from: 520, to: 80, seconds: 0.28, gain: 0.14 },
  { id: 'hurt', wave: 'sawtooth', from: 200, to: 90, seconds: 0.2, gain: 0.16 },
  { id: 'trap', wave: 'square', from: 140, to: 70, seconds: 0.15, gain: 0.12 },
  { id: 'zap', wave: 'sawtooth', from: 1500, to: 300, seconds: 0.12, gain: 0.09 },
  { id: 'spit', wave: 'sine', from: 700, to: 350, seconds: 0.1, gain: 0.08 },
  { id: 'exit-open', wave: 'triangle', from: 440, to: 880, seconds: 0.4, gain: 0.14 },
  { id: 'floor-clear', wave: 'triangle', from: 523, to: 1046, seconds: 0.45, gain: 0.15 },
  { id: 'mutation', wave: 'sine', from: 392, to: 1175, seconds: 0.5, gain: 0.14 },
  { id: 'quest', wave: 'triangle', from: 587, to: 880, seconds: 0.35, gain: 0.13 },
  { id: 'achievement', wave: 'sine', from: 784, to: 1568, seconds: 0.5, gain: 0.14 },
  { id: 'guardian-roar', wave: 'sawtooth', from: 110, to: 55, seconds: 0.7, gain: 0.2 },
  { id: 'guardian-phase', wave: 'sawtooth', from: 160, to: 320, seconds: 0.5, gain: 0.16 },
  { id: 'guardian-down', wave: 'triangle', from: 880, to: 110, seconds: 0.9, gain: 0.18 },
  { id: 'heartbeat', wave: 'sine', from: 65, to: 50, seconds: 0.18, gain: 0.22 },
  { id: 'game-over', wave: 'triangle', from: 330, to: 82, seconds: 1.1, gain: 0.16 },
];

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastPlay = new Map();
  }

  ensure() {
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      this.ctx = new AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  play(id) {
    if (this.muted) return;
    const cue = CUES.find((c) => c.id === id);
    if (!cue) return;
    const now = performance.now();
    if (now - (this.lastPlay.get(id) || 0) < 60) return;
    this.lastPlay.set(id, now);
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = cue.wave;
    osc.frequency.setValueAtTime(cue.from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, cue.to), t + cue.seconds);
    gain.gain.setValueAtTime(cue.gain, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + cue.seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + cue.seconds + 0.02);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
