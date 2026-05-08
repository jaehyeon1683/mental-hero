import EventBus from '../managers/EventBus.js';

// 신물(아티팩트) 시스템 — 결정으로 영구 구매. 보유 시 효과 자동 적용. 환생해도 영구 보존.
export default class ArtifactSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.list = scene.cache.json.get('artifacts')?.list || [];
    if (!ctx.save.artifacts) ctx.save.artifacts = { owned: [] };
    if (!Array.isArray(ctx.save.artifacts.owned)) ctx.save.artifacts.owned = [];

    this._byId = {};
    for (const a of this.list) if (a?.id) this._byId[a.id] = a;
  }

  byId(id) { return this._byId[id] || null; }
  owns(id) { return this.ctx.save.artifacts?.owned?.includes(id); }

  // 결정으로 구매. 성공 시 true.
  buy(id) {
    const def = this._byId[id];
    if (!def) return false;
    if (this.owns(id)) return false;
    const cost = def.cost || 0;
    if ((this.ctx.save.wallet?.crystals || 0) < cost) return false;
    this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) - cost;
    this.ctx.save.artifacts.owned.push(id);
    EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: -cost });
    EventBus.emit('artifact:buy', { id, def });
    return true;
  }

  // 보유한 모든 신물의 effect[key] 합
  totalEffect(key) {
    if (!Array.isArray(this.ctx.save.artifacts?.owned)) return 0;
    let sum = 0;
    for (const id of this.ctx.save.artifacts.owned) {
      const def = this._byId[id];
      const v = def?.effect?.[key];
      if (Number.isFinite(v)) sum += v;
    }
    return sum;
  }

  destroy() {}
}
