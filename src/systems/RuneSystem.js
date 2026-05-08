import EventBus from '../managers/EventBus.js';

// 룬 시스템 — 보스 처치 시 N% 확률로 1개 드롭. 보유한 모든 룬의 효과 합산.
// 환생 보존. 도감 'runes' 카테고리.
export default class RuneSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    const data = scene.cache.json.get('runes') || {};
    this.cfg = data.config || { dropChancePerBoss: 0.10, dropChancePerEnemy: 0.001 };
    this.list = data.list || [];
    this._byId = {};
    for (const r of this.list) if (r?.id) this._byId[r.id] = r;

    if (!ctx.save.runes) ctx.save.runes = { owned: [] };
    if (!Array.isArray(ctx.save.runes.owned)) ctx.save.runes.owned = [];

    this._offs = [];
    // 보스 처치 — 일정 확률 드롭
    this._offs.push(EventBus.on('boss:killed', () => this._tryDrop(this.cfg.dropChancePerBoss || 0.10), this));
    // 일반 적 — 매우 낮은 확률
    this._offs.push(EventBus.on('enemy:killed', (p) => {
      if (!p?.id) return;
      // 보스도 enemy:killed 재발행되므로, tier 'elite' + boss 처치 분기는 boss:killed에서만 처리
      // 일반 적: tier !== 'elite' 또는 매우 낮은 확률
      this._tryDrop(this.cfg.dropChancePerEnemy || 0.001);
    }, this));
  }

  byId(id) { return this._byId[id] || null; }
  owns(id) { return this.ctx.save.runes?.owned?.includes(id); }

  _tryDrop(chance) {
    if (!Number.isFinite(chance) || chance <= 0) return;
    if (Math.random() >= chance) return;
    // 미보유 룬 중에서 랜덤 1개
    const owned = new Set(this.ctx.save.runes.owned);
    const candidates = this.list.filter((r) => r?.id && !owned.has(r.id));
    if (!candidates.length) return;
    // 등급 가중치 (common 50% / rare 30% / epic 15% / legendary 5%)
    const weights = { common: 50, rare: 30, epic: 15, legendary: 5 };
    let total = 0;
    for (const r of candidates) total += weights[r.rarity] || 1;
    let pick = Math.random() * total;
    let chosen = candidates[0];
    for (const r of candidates) {
      pick -= weights[r.rarity] || 1;
      if (pick < 0) { chosen = r; break; }
    }
    this.ctx.save.runes.owned.push(chosen.id);
    EventBus.emit('rune:obtained', { id: chosen.id, def: chosen });
  }

  // 보유 룬의 effect[key] 합
  totalEffect(key) {
    if (!Array.isArray(this.ctx.save.runes?.owned)) return 0;
    let sum = 0;
    for (const id of this.ctx.save.runes.owned) {
      const def = this._byId[id];
      const v = def?.effect?.[key];
      if (Number.isFinite(v)) sum += v;
    }
    return sum;
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
