import EventBus from '../managers/EventBus.js';

// 칭호 시스템 — 자동 부여 (트리거 충족 시). 1개만 장착, 그 효과만 ctx에 반영.
// 보유는 영구 (환생 보존). 도감 'titles' 카테고리.
export default class TitleSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.list = scene.cache.json.get('titles')?.list || [];
    this._byId = {};
    for (const t of this.list) if (t?.id) this._byId[t.id] = t;

    if (!ctx.save.titles) ctx.save.titles = { unlocked: [], equipped: null };
    if (!Array.isArray(ctx.save.titles.unlocked)) ctx.save.titles.unlocked = [];

    this._offs = [];
    this._tickCounter = 0;
    // stats:tick 매초 → 5초마다 체크 (CPU 절약)
    this._offs.push(EventBus.on('stats:tick', () => {
      this._tickCounter = (this._tickCounter + 1) % 5;
      if (this._tickCounter === 0) this._checkAll();
    }, this));
    this._offs.push(EventBus.on('rebirth:done', () => this._checkAll(), this));
    this._offs.push(EventBus.on('codex:discover', () => this._checkAll(), this));
    this._offs.push(EventBus.on('title:equip', (p) => this.equip(p?.id), this));

    // 부팅 시 1회 체크
    this._checkAll();
  }

  byId(id) { return this._byId[id] || null; }

  has(id) { return this.ctx.save.titles?.unlocked?.includes(id); }

  equipped() {
    const id = this.ctx.save.titles?.equipped;
    return id ? this._byId[id] : null;
  }

  equip(id) {
    if (!id) {
      this.ctx.save.titles.equipped = null;
      EventBus.emit('title:state', { equipped: null, unlocked: this.ctx.save.titles.unlocked });
      return true;
    }
    if (!this.has(id)) return false;
    this.ctx.save.titles.equipped = id;
    EventBus.emit('title:state', { equipped: this._byId[id], unlocked: this.ctx.save.titles.unlocked });
    return true;
  }

  effect(key) {
    const t = this.equipped();
    return t?.effect?.[key] || 0;
  }

  _statValue(key) {
    if (key === 'rebirthCount') return this.ctx.save.rebirthCount || 0;
    return this.ctx.save.stats?.[key] || 0;
  }

  _codexCount(category) {
    const codex = this.ctx.save.codex?.discovered || {};
    if (category === '_total') {
      let sum = 0;
      for (const k in codex) if (Array.isArray(codex[k])) sum += codex[k].length;
      return sum;
    }
    return Array.isArray(codex[category]) ? codex[category].length : 0;
  }

  _triggerPasses(t) {
    const tr = t?.trigger;
    if (!tr) return false;
    if (tr.type === 'stat') {
      return this._statValue(tr.key) >= (tr.target || 0);
    }
    if (tr.type === 'codex') {
      return this._codexCount(tr.category) >= (tr.target || 0);
    }
    if (tr.type === 'compound') {
      // fleeMax / bossMin
      const flees = this._statValue('fleeCount');
      const bosses = this._statValue('totalBossKills');
      if (Number.isFinite(tr.fleeMax) && flees > tr.fleeMax) return false;
      if (Number.isFinite(tr.bossMin) && bosses < tr.bossMin) return false;
      return true;
    }
    return false;
  }

  _checkAll() {
    let changed = false;
    for (const t of this.list) {
      if (this.has(t.id)) continue;
      if (this._triggerPasses(t)) {
        this.ctx.save.titles.unlocked.push(t.id);
        EventBus.emit('title:unlocked', { def: t });
        changed = true;
      }
    }
    if (changed) {
      EventBus.emit('title:state', { equipped: this.equipped(), unlocked: this.ctx.save.titles.unlocked });
    }
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
