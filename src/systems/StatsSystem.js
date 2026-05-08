import EventBus from '../managers/EventBus.js';

// 누적 통계 + 슬라이딩 윈도우 기반 실시간 DPS/GPM
// 방치 RPG의 가시성 시스템 (HUD가 표시할 데이터를 산출)
const WINDOW_MS = 10000; // 10초 슬라이딩 윈도우

export default class StatsSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    if (!ctx.save.stats) ctx.save.stats = { totalKills: 0, totalBossKills: 0, totalGold: 0, totalDamage: 0, playtimeSec: 0, deepestStage: 1, fleeCount: 0, encourageCount: 0 };
    this.s = ctx.save.stats;
    this.s.deepestStage = Math.max(this.s.deepestStage || 1, ctx.save.stage.bestStage || 1);

    // 슬라이딩 윈도우 — { ms, dmg } / { ms, gold }
    this.dmgEvents = [];
    this.goldEvents = [];

    this._offs = [];
    this._offs.push(EventBus.on('enemy:hit', (p) => this._addDamage(p.dmg), this));
    this._offs.push(EventBus.on('boss:hit', (p) => this._addDamage(p.dmg), this));
    this._offs.push(EventBus.on('companion:dps', (p) => this._addDamage(p.dmg), this));
    this._offs.push(EventBus.on('enemy:killed', (p) => this._onKill(p), this));
    this._offs.push(EventBus.on('boss:killed', (p) => this._onBossKill(p), this));
    this._offs.push(EventBus.on('gold:change', (p) => this._onGold(p), this));
    this._offs.push(EventBus.on('mental:flee', () => { this.s.fleeCount = (this.s.fleeCount || 0) + 1; }, this));
    this._offs.push(EventBus.on('encourage:done', () => { this.s.encourageCount = (this.s.encourageCount || 0) + 1; }, this));
    this._offs.push(EventBus.on('stage:next', (p) => {
      if ((p?.stage || 1) > (this.s.deepestStage || 1)) this.s.deepestStage = p.stage;
    }, this));

    // 1초마다 playtime 누적 + 윈도우 정리 + 통계 emit
    this._secTimer = scene.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => this._tick()
    });
  }

  _addDamage(dmg) {
    if (!Number.isFinite(dmg) || dmg <= 0) return;
    this.s.totalDamage = (this.s.totalDamage || 0) + dmg;
    this.dmgEvents.push({ ms: this.scene.time.now, dmg });
  }

  _onKill(p) {
    this.s.totalKills = (this.s.totalKills || 0) + 1;
  }

  _onBossKill(p) {
    this.s.totalBossKills = (this.s.totalBossKills || 0) + 1;
  }

  _onGold(p) {
    if (Number.isFinite(p?.delta) && p.delta > 0) {
      this.s.totalGold = (this.s.totalGold || 0) + p.delta;
      this.goldEvents.push({ ms: this.scene.time.now, gold: p.delta });
    }
  }

  _tick() {
    this.s.playtimeSec = (this.s.playtimeSec || 0) + 1;
    const cutoff = this.scene.time.now - WINDOW_MS;
    this.dmgEvents = this.dmgEvents.filter((e) => e.ms >= cutoff);
    this.goldEvents = this.goldEvents.filter((e) => e.ms >= cutoff);
    EventBus.emit('stats:tick', {
      dps: this.getDPS(),
      gpm: this.getGPM(),
      totalKills: this.s.totalKills,
      totalGold: this.s.totalGold,
      playtimeSec: this.s.playtimeSec,
      deepestStage: this.s.deepestStage
    });
  }

  // 최근 10초 데미지 합 / 10초 = 초당 평균
  getDPS() {
    const sum = this.dmgEvents.reduce((a, e) => a + e.dmg, 0);
    return sum / (WINDOW_MS / 1000);
  }

  // 최근 10초 골드 합 × 6 = 분당 골드
  getGPM() {
    const sum = this.goldEvents.reduce((a, e) => a + e.gold, 0);
    return sum * (60000 / WINDOW_MS);
  }

  destroy() {
    if (this._secTimer) this._secTimer.remove();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
