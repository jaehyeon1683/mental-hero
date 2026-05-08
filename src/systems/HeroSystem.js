import EventBus from '../managers/EventBus.js';

// 영웅 시스템 — 다중 영웅 보유/선택. 영웅별 baseHP/Atk + bonus 효과.
// 자동 해금 체크 (stat 기반). 환생 보존.
export default class HeroSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('heroes') || {};

    if (!ctx.save.heroes) ctx.save.heroes = { unlocked: ['rookie'], selected: 'rookie' };
    if (!Array.isArray(ctx.save.heroes.unlocked)) ctx.save.heroes.unlocked = ['rookie'];
    if (!ctx.save.heroes.unlocked.includes('rookie')) ctx.save.heroes.unlocked.push('rookie');
    if (!ctx.save.heroes.selected) ctx.save.heroes.selected = 'rookie';

    this._offs = [];
    this._tickCounter = 0;
    this._offs.push(EventBus.on('stats:tick', () => {
      this._tickCounter = (this._tickCounter + 1) % 5;
      if (this._tickCounter === 0) this._checkUnlocks();
    }, this));
    this._offs.push(EventBus.on('rebirth:done', () => this._checkUnlocks(), this));
    this._offs.push(EventBus.on('hero:select', (p) => this.select(p?.id), this));

    this._checkUnlocks();
  }

  _checkUnlocks() {
    const stats = this.ctx.save.stats || {};
    const rebirth = this.ctx.save.rebirthCount || 0;
    const checks = {
      'knight': () => (stats.totalBossKills || 0) >= 10,
      'berserker': () => rebirth >= 3,
      'scholar': () => (stats.deepestStage || 1) >= 200,
      'monk': () => (stats.encourageCount || 0) >= 200,
      'ninja': () => (stats.deepestStage || 1) >= 300,
      'valkyrie': () => rebirth >= 10,
      'void_lord': () => rebirth >= 25,
      'true_hero': () => rebirth >= 50
    };
    let changed = false;
    for (const [id, fn] of Object.entries(checks)) {
      if (this.ctx.save.heroes.unlocked.includes(id)) continue;
      if (fn()) {
        this.ctx.save.heroes.unlocked.push(id);
        EventBus.emit('hero:unlocked', { def: this.def[id] });
        changed = true;
      }
    }
    if (changed) EventBus.emit('hero:state', { selected: this.def[this.ctx.save.heroes.selected], unlocked: this.ctx.save.heroes.unlocked });
  }

  selectedDef() {
    const id = this.ctx.save.heroes?.selected || 'rookie';
    return this.def[id] || this.def.rookie;
  }

  has(id) { return this.ctx.save.heroes?.unlocked?.includes(id); }

  select(id) {
    if (!id || !this.has(id)) return false;
    this.ctx.save.heroes.selected = id;
    EventBus.emit('hero:state', { selected: this.def[id], unlocked: this.ctx.save.heroes.unlocked });
    return true;
  }

  bonus(key) {
    const def = this.selectedDef();
    return def?.bonus?.[key] || 0;
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
