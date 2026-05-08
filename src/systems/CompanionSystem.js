import EventBus from '../managers/EventBus.js';

// 동료 자동 DPS + 바드 멘탈 회복
export default class CompanionSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('companions');
    this.timers = []; // 동료별 attack timer
    this._buffMul = 1;
    this._buffMs = 0;

    this._offs = [];
    this._offs.push(EventBus.on('companion:hire', (p) => this.hire(p?.id), this));
    this._offs.push(EventBus.on('companion:level', (p) => this.levelUp(p?.id), this));
    this._offs.push(EventBus.on('skill:battleCry', (p) => this.applyBuff(p?.mul ?? 3, p?.ms ?? 6000), this));

    this._buildTimers();
    this._bardTimer = scene.time.addEvent({
      delay: 10000,
      loop: true,
      callback: () => this._bardTick()
    });

    this._buffTickTimer = scene.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        if (this._buffMs > 0) {
          this._buffMs -= 100;
          if (this._buffMs <= 0) this._buffMul = 1;
        }
      }
    });
  }

  _buildTimers() {
    this.timers.forEach((t) => t.remove());
    this.timers = [];
    const hired = this.ctx.save.companions.hired;
    for (const id of hired) {
      const def = this.def[id];
      if (!def || def.role !== 'dps' && def.role !== 'tank' && def.role !== 'heal') continue;
      const lv = this.ctx.save.companions.levels[id] || 1;
      const dps = def.baseDPS * Math.pow(def.perLevelMul || 1.1, lv - 1);
      const interval = def.atkMs || 1200;
      const dmgPerTick = dps * (interval / 1000);
      const t = this.scene.time.addEvent({
        delay: interval,
        loop: true,
        callback: () => this._tick(id, dmgPerTick)
      });
      this.timers.push(t);
    }
  }

  _tick(id, dmg) {
    const buffed = dmg * this._buffMul;
    EventBus.emit('companion:dps', { id, dmg: Math.max(1, Math.round(buffed)) });
  }

  _bardTick() {
    const lv = this.ctx.save.companions.levels.bard || 0;
    if (lv <= 0) return;
    const def = this.def.bard;
    const amount = (def.mentalRegenPer10s || 2) + (lv - 1) * (def.perLevelMentalAdd || 0.4);
    EventBus.emit('mental:bardTick', { amount });
  }

  hireCost(id) {
    const def = this.def[id];
    return def ? def.hireCost : Infinity;
  }

  levelCost(id) {
    const def = this.def[id];
    if (!def) return Infinity;
    const lv = this.ctx.save.companions.levels[id] || 1;
    return Math.round(def.hireCost * Math.pow(def.levelCostMul || 1.2, lv));
  }

  hire(id) {
    const def = this.def[id];
    if (!def) return false;
    if (this.ctx.save.companions.hired.includes(id)) return false;
    if (this.ctx.save.wallet.gold < def.hireCost) return false;
    this.ctx.save.wallet.gold -= def.hireCost;
    this.ctx.save.companions.hired.push(id);
    this.ctx.save.companions.levels[id] = 1;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: -def.hireCost });
    EventBus.emit('companion:hired', { id });
    this._buildTimers();
    return true;
  }

  levelUp(id) {
    const def = this.def[id];
    if (!def) return false;
    if (!this.ctx.save.companions.hired.includes(id)) return false;
    const cost = this.levelCost(id);
    if (this.ctx.save.wallet.gold < cost) return false;
    this.ctx.save.wallet.gold -= cost;
    this.ctx.save.companions.levels[id] = (this.ctx.save.companions.levels[id] || 1) + 1;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: -cost });
    EventBus.emit('companion:leveled', { id, level: this.ctx.save.companions.levels[id] });
    this._buildTimers();
    return true;
  }

  applyBuff(mul, ms) {
    this._buffMul = mul;
    this._buffMs = ms;
  }

  totalDPS() {
    let total = 0;
    for (const id of this.ctx.save.companions.hired) {
      const def = this.def[id];
      if (!def || (def.role !== 'dps' && def.role !== 'tank' && def.role !== 'heal')) continue;
      const lv = this.ctx.save.companions.levels[id] || 1;
      const dps = def.baseDPS * Math.pow(def.perLevelMul || 1.1, lv - 1);
      total += dps;
    }
    return total * this._buffMul;
  }

  destroy() {
    this.timers.forEach((t) => t.remove());
    this.timers = [];
    if (this._bardTimer) this._bardTimer.remove();
    if (this._buffTickTimer) this._buffTickTimer.remove();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
