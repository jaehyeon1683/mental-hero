// WebAudio 절차적 사운드 (placeholder). 에셋 교체 전까지 buzz/blip 톤 생성.
class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (e) {
      console.error('[AudioManager] ctx fail', e);
    }
  }

  // 모바일은 첫 user gesture 전에는 AudioContext가 'suspended' 상태.
  // 첫 호출 시 resume을 시도해서 무음 문제 회피.
  _resumeIfNeeded() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      try { this.ctx.resume(); } catch (e) { /* 무시 */ }
    }
  }

  beep(freq = 440, duration = 0.08, type = 'square', volume = 0.04) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    this._resumeIfNeeded();
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }

  tap()       { this.beep(660, 0.04, 'square', 0.03); }
  hit()       { this.beep(220, 0.06, 'sawtooth', 0.05); }
  crit()      { this.beep(880, 0.10, 'square', 0.06); }
  kill()      { this.beep(520, 0.10, 'triangle', 0.04); this.beep(720, 0.08, 'triangle', 0.04); }
  encourage() { this.beep(990, 0.12, 'sine', 0.05); this.beep(1320, 0.10, 'sine', 0.04); }
  flee()      { this.beep(180, 0.30, 'sawtooth', 0.06); }
  bossIntro() { this.beep(140, 0.20, 'sawtooth', 0.07); this.beep(110, 0.30, 'sawtooth', 0.07); }
  levelUp()   { this.beep(660, 0.08, 'square', 0.04); this.beep(880, 0.08, 'square', 0.04); this.beep(1180, 0.14, 'square', 0.05); }
  bossDown()  { this.beep(440, 0.10, 'square', 0.05); this.beep(660, 0.10, 'square', 0.05); this.beep(880, 0.20, 'square', 0.06); }

  setMuted(b) { this.muted = !!b; }
}

export default new AudioManager();
