import EventBus from '../managers/EventBus.js';

// 누적 도전과제 — StatsSystem 데이터 + 환생 횟수 기반 자동 진행/달성
// 보상: 결정(crystals) + 골드. 영구. 한 번 달성 후 사라지지 않음.
export default class AchievementSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('achievements')?.list || [];
    if (!ctx.save.achievements) ctx.save.achievements = {};

    // 모든 도전과제 항목 보장 (마이그레이션)
    for (const a of this.def) {
      if (!ctx.save.achievements[a.id]) {
        ctx.save.achievements[a.id] = { progress: 0, claimed: false };
      }
    }

    this._offs = [];
    // stats:tick은 매초 emit이지만 도전과제는 24개 순회 — 5초마다만 체크 (CPU 절약)
    this._tickCounter = 0;
    this._offs.push(EventBus.on('stats:tick', () => {
      this._tickCounter = (this._tickCounter + 1) % 5;
      if (this._tickCounter === 0) this._checkAll();
    }, this));
    // 환생 시는 즉시 체크 (rebirthCount 변경 즉각 반영)
    this._offs.push(EventBus.on('rebirth:done', () => this._checkAll(), this));

    // 즉시 1회 — 데이터 누락 시 빈 배열로 종료 (안전)
    if (this.def.length > 0) this._checkAll();
  }

  _statValue(statKey) {
    let v;
    if (statKey === 'rebirthCount') v = this.ctx.save.rebirthCount;
    else if (statKey && statKey.startsWith('codex')) {
      const codex = this.ctx.save.codex?.discovered || {};
      if (statKey === 'codexTotalCount') {
        v = Object.values(codex).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0);
      } else {
        // codexPetsCount → pets, codexBossesCount → bosses 등
        const m = /^codex([A-Z][a-z]+)Count$/.exec(statKey);
        if (m) {
          const cat = m[1].toLowerCase(); // 'Pets' → 'pets'
          v = Array.isArray(codex[cat]) ? codex[cat].length : 0;
        } else {
          v = 0;
        }
      }
    }
    else v = this.ctx.save.stats?.[statKey];
    return Number.isFinite(v) ? v : 0;
  }

  _conditionPasses(cond) {
    if (!cond) return true;
    // 단순 형태만 지원: "fleeCount==0"
    const m = /^(\w+)==(\d+)$/.exec(cond);
    if (m) {
      const v = this._statValue(m[1]);
      return v === Number(m[2]);
    }
    return true;
  }

  _checkAll() {
    let changed = false;
    for (const a of this.def) {
      const state = this.ctx.save.achievements[a.id];
      if (!state || state.claimed) continue;
      const v = this._statValue(a.stat);
      state.progress = Math.min(a.target, v);
      if (state.progress >= a.target && this._conditionPasses(a.condition)) {
        state.claimed = true;
        this._reward(a);
        changed = true;
      }
    }
    if (changed) EventBus.emit('achievement:changed', { list: this._snapshot() });
  }

  _reward(a) {
    const r = a.reward || {};
    if (r.gold) {
      this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + r.gold;
      EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: r.gold });
    }
    if (r.crystals) {
      this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + r.crystals;
      EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: r.crystals });
    }
    EventBus.emit('achievement:done', { def: a, reward: r });
  }

  _snapshot() {
    return this.def.map((a) => ({
      def: a,
      state: this.ctx.save.achievements[a.id] || { progress: 0, claimed: false }
    }));
  }

  list() { return this._snapshot(); }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
