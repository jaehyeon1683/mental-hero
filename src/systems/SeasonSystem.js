import EventBus from '../managers/EventBus.js';

// 시즌 시스템 — 4 시즌 자동 로테이션 (실제 월 기반).
// 시즌별 globalBonus + 시즌 미션 (일일 미션과 별도, 시즌 동안 진행).
export default class SeasonSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    const data = scene.cache.json.get('seasons') || {};
    this.list = data.list || [];
    this._byId = {};
    for (const s of this.list) if (s?.id) this._byId[s.id] = s;

    if (!ctx.save.season) ctx.save.season = { id: null, missionProgress: {}, missionClaimed: {} };

    this._offs = [];
    // 부팅 시 현재 시즌 결정 + 1초 throttle 진행 추적
    this._updateSeason();
    this._offs.push(EventBus.on('stats:tick', () => this._tick(), this));
    // 일일 미션 시스템과 동일한 트리거 이벤트 구독 (kill_count/boss_kill/stage_progress/damage_total/encourage/gold_earn)
    this._offs.push(EventBus.on('enemy:killed', (p) => this._progress('kill_count', 1, p), this));
    this._offs.push(EventBus.on('boss:killed', () => this._progress('boss_kill', 1), this));
    this._offs.push(EventBus.on('stage:next', () => this._progress('stage_progress', 1), this));
    this._offs.push(EventBus.on('enemy:hit', (p) => this._progress('damage_total', p?.dmg || 0), this));
    this._offs.push(EventBus.on('encourage:done', () => this._progress('encourage', 1), this));
    this._offs.push(EventBus.on('gold:change', (p) => { if ((p?.delta || 0) > 0) this._progress('gold_earn', p.delta); }, this));
  }

  _seasonByMonth() {
    if (!this.list.length) return null;
    const m = new Date().getMonth(); // 0~11
    if (m >= 2 && m <= 4) return this._byId.season_spring || this.list[0];
    if (m >= 5 && m <= 7) return this._byId.season_summer || this.list[1];
    if (m >= 8 && m <= 10) return this._byId.season_autumn || this.list[2];
    return this._byId.season_winter || this.list[3];
  }

  _updateSeason() {
    const s = this._seasonByMonth();
    if (!s) return;
    if (this.ctx.save.season.id !== s.id) {
      this.ctx.save.season.id = s.id;
      this.ctx.save.season.missionProgress = {};
      this.ctx.save.season.missionClaimed = {};
      EventBus.emit('season:changed', { def: s });
    }
  }

  current() {
    return this._byId[this.ctx.save.season?.id] || this._seasonByMonth();
  }

  // 글로벌 보너스 (현재 시즌)
  globalBonus(key) {
    const s = this.current();
    return s?.globalBonus?.[key] || 0;
  }

  _tick() {
    // 매 60초마다 시즌 갱신 체크 (월 변경 감지)
    this._secCounter = (this._secCounter || 0) + 1;
    if (this._secCounter >= 60) {
      this._secCounter = 0;
      this._updateSeason();
    }
  }

  _progress(type, amount, p) {
    const s = this.current();
    if (!s?.missions) return;
    const prog = this.ctx.save.season.missionProgress;
    const claimed = this.ctx.save.season.missionClaimed;
    let any = false;
    for (const m of s.missions) {
      if (m.type !== type) continue;
      if (claimed[m.id]) continue;
      prog[m.id] = (prog[m.id] || 0) + amount;
      if (prog[m.id] >= (m.target || Infinity)) {
        claimed[m.id] = true;
        // 보상 지급
        const r = m.reward || {};
        if (r.gold) {
          this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + r.gold;
          EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: r.gold });
        }
        if (r.crystals) {
          this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + r.crystals;
          EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: r.crystals });
        }
        EventBus.emit('season:missionDone', { mission: m, reward: r, season: s });
      }
      any = true;
    }
    if (any) EventBus.emit('season:progress', { progress: prog, season: s });
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
