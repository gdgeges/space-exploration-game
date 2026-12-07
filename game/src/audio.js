// Lantern Reach - synthesized sound.
// Small WebAudio voices: a drive hum, scan pings, a discovery chime and
// the dock clunk. Nothing is loaded; every sound is built from
// oscillators, and the whole rig stays silent until a player gesture
// opens the context (and forever in shots and the selftest).

export class Sound {
  constructor(enabled) {
    this.enabled = enabled;
    this.ctx = null;
    this.master = null;
    this.humOsc = null;
    this.humGain = null;
  }

  unlock() {
    if (!this.enabled || this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  setHum(on, throttle) {
    if (!this.ctx) return;
    if (on && !this.humOsc) {
      this.humOsc = this.ctx.createOscillator();
      this.humGain = this.ctx.createGain();
      this.humOsc.type = 'sawtooth';
      this.humOsc.frequency.value = 52;
      this.humGain.gain.value = 0.0;
      this.humOsc.connect(this.humGain);
      this.humGain.connect(this.master);
      this.humOsc.start();
    }
    if (this.humGain) {
      const target = on ? 0.05 + throttle * 0.05 : 0.0;
      this.humGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      if (this.humOsc) this.humOsc.frequency.setTargetAtTime(52 + throttle * 26, this.ctx.currentTime, 0.1);
    }
    if (!on && this.humOsc) {
      const osc = this.humOsc;
      window.setTimeout(() => {
        try { osc.stop(); } catch { /* already stopped */ }
      }, 220);
      this.humOsc = null;
      this.humGain = null;
    }
  }

  ping() {
    this.tone(1180, 0.14, 'sine', 0.20, 1560);
  }

  discovery() {
    this.tone(660, 0.16, 'triangle', 0.22);
    window.setTimeout(() => this.tone(880, 0.2, 'triangle', 0.22), 90);
    window.setTimeout(() => this.tone(1320, 0.34, 'triangle', 0.2), 190);
  }

  clunk() {
    this.tone(140, 0.18, 'square', 0.16, 70);
    window.setTimeout(() => this.tone(196, 0.12, 'sine', 0.14), 60);
  }

  alarm() {
    this.tone(392, 0.22, 'square', 0.12, 330);
  }

  coin() {
    this.tone(990, 0.09, 'square', 0.10);
    window.setTimeout(() => this.tone(1480, 0.16, 'square', 0.10), 70);
  }
}
