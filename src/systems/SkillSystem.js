import EventBus from '../managers/EventBus.js';

// 액티브 스킬 4종 — 쿨다운 관리
export default class SkillSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('skills').active;
    this.cooldownReadyAt = {}; // {id: timestamp}
    this._offs = [];
    this._offs.push(EventBus.on('skill:cast', (p) => this.cast(p?.id), this));
  }

  isReady(id) {
    return this.scene.time.now >= (this.cooldownReadyAt[id] || 0);
  }

  remainingMs(id) {
    return Math.max(0, (this.cooldownReadyAt[id] || 0) - this.scene.time.now);
  }

  cast(id) {
    const def = this.def[id];
    if (!def) return false;
    if (!this.isReady(id)) return false;
    this.cooldownReadyAt[id] = this.scene.time.now + def.cooldownMs;

    if (id === 'power_slash') {
      EventBus.emit('skill:powerSlash', { mul: def.tapDmgMul });
    } else if (id === 'all_strike') {
      EventBus.emit('skill:allStrike', { mul: def.tapDmgMul });
    } else if (id === 'self_hypnosis') {
      EventBus.emit('skill:selfHypnosis', { recover: def.mentalRecover });
    } else if (id === 'battle_cry') {
      EventBus.emit('skill:battleCry', { mul: def.companionDpsMul, ms: def.buffMs });
    }
    EventBus.emit('skill:cast:done', { id, readyAt: this.cooldownReadyAt[id] });
    return true;
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
