// Subtle Web Audio synthesizer — strictly muted by default until the user enables it.
class SpaceAudio {
  constructor() {
    this.muted = true;
    this.ctx = null;
    this.master = null;
    this.engineGain = null;
    this.engineOsc = null;
    this.noiseGain = null;
    this.ready = false;
  }

  _init() {
    if (this.ready) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);

    // Subtle low engine hum
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 54;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    const engGain = ctx.createGain();
    engGain.gain.value = 0.0;
    osc.connect(lp).connect(engGain).connect(master);
    osc.start();

    // Soft filtered thruster hiss
    const bufLen = ctx.sampleRate * 1.5;
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 320;
    bp.Q.value = 0.8;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.0;
    noise.connect(bp).connect(nGain).connect(master);
    noise.start();

    this.ctx = ctx;
    this.master = master;
    this.engineOsc = osc;
    this.engineGain = engGain;
    this.noiseGain = nGain;
    this.ready = true;
    return true;
  }

  toggleMute() {
    if (this.muted) {
      if (!this._init()) return true;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.muted = false;
      this.master.gain.setTargetAtTime(0.28, this.ctx.currentTime, 0.08);
      this.playChime(523.25, 0.09, 0.14);
    } else {
      this.muted = true;
      if (this.ready) {
        this.master.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.06);
      }
    }
    return this.muted;
  }

  updateEngine(thrustLevel) {
    if (!this.ready || this.muted) return;
    const now = this.ctx.currentTime;
    const level = Math.max(0, Math.min(1.6, thrustLevel));
    const targetHum = level < 0.04 ? 0 : Math.min(0.22, level * 0.13);
    const targetHiss = level < 0.04 ? 0 : Math.min(0.16, level * 0.10);
    this.engineGain.gain.setTargetAtTime(targetHum, now, 0.09);
    this.noiseGain.gain.setTargetAtTime(targetHiss, now, 0.09);
    this.engineOsc.frequency.setTargetAtTime(48 + level * 26, now, 0.12);
  }

  playChime(freq = 587.33, dur = 0.14, gainPeak = 0.16) {
    if (this.muted || !this.ready) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playOrbitLock() {
    this.playChime(440, 0.12, 0.14);
    setTimeout(() => this.playChime(659.25, 0.2, 0.14), 85);
  }
}

export const spaceAudio = new SpaceAudio();
