import EventBus from '../managers/EventBus.js';

// 영웅 코스튬 — 5종 외형 + 작은 stat 보너스. 해금 조건 자동 체크.
export default class CostumeSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('costumes')?.list || [];
    if (!ctx.save.costumes) ctx.save.costumes = { unlocked: ['default'], equipped: 'default' };

    this._offs = [];
    this._offs.push(EventBus.on('rebirth:done', () => this._checkUnlocks(), this));
    this._offs.push(EventBus.on('boss:killed', () => this._checkUnlocks(), this));
    this._offs.push(EventBus.on('stage:next', () => this._checkUnlocks(), this));
    this._offs.push(EventBus.on('costume:equip', (p) => this.equip(p?.id), this));

    this._checkUnlocks();
    EventBus.emit('costume:state', { equipped: this._activeDef(), unlocked: ctx.save.costumes.unlocked });
  }

  _activeDef() {
    return this.def.find((c) => c.id === this.ctx.save.costumes.equipped) || this.def[0];
  }

  _checkUnlocks() {
    const stats = this.ctx.save.stats || {};
    const checks = {
      'noble': () => (this.ctx.save.rebirthCount || 0) >= 1,
      'knight': () => (stats.totalBossKills || 0) >= 20,
      'mage': () => (stats.deepestStage || 1) >= 100,
      'hero_legend': () => (this.ctx.save.rebirthCount || 0) >= 5,
      'shadow': () => (stats.deepestStage || 1) >= 150,
      'eternal_robe': () => (this.ctx.save.rebirthCount || 0) >= 10,
      'crystal_armor': () => (this.ctx.save.rebirthCount || 0) >= 7,
      'void_cloak': () => (stats.deepestStage || 1) >= 300,
      'pirate': () => (stats.totalBossKills || 0) >= 8,
      'ninja_garb': () => (stats.deepestStage || 1) >= 70,
      'samurai': () => (stats.deepestStage || 1) >= 120,
      'royal': () => (this.ctx.save.rebirthCount || 0) >= 3,
      'beach': () => (stats.deepestStage || 1) >= 25,
      'witch': () => (stats.totalBossKills || 0) >= 15,
      'vampire': () => (stats.deepestStage || 1) >= 175,
      'robot': () => (this.ctx.save.rebirthCount || 0) >= 6,
      'demon_garb': () => (stats.totalBossKills || 0) >= 50,
      'angel': () => (stats.encourageCount || 0) >= 200,
      'chef': () => (stats.deepestStage || 1) >= 50,
      'scholar': () => (this.ctx.save.rebirthCount || 0) >= 2,
      'spy': () => (stats.deepestStage || 1) >= 60,
      'magician': () => (stats.totalBossKills || 0) >= 12,
      'cowboy': () => (stats.deepestStage || 1) >= 90,
      'cyber': () => (this.ctx.save.rebirthCount || 0) >= 8,
      'priest': () => (stats.encourageCount || 0) >= 300,
      'blacksmith': () => (stats.deepestStage || 1) >= 110,
      'astronaut': () => (stats.deepestStage || 1) >= 250,
      'inquisitor': () => (stats.totalBossKills || 0) >= 35,
      'king': () => (this.ctx.save.rebirthCount || 0) >= 12,
      'explorer': () => (stats.deepestStage || 1) >= 200,
      'kitsune_robe': () => (this.ctx.save.rebirthCount || 0) >= 15,
      'knight_holy': () => (stats.totalBossKills || 0) >= 80,
      'void_lord': () => (this.ctx.save.rebirthCount || 0) >= 18,
      'phoenix_robe': () => (stats.deepestStage || 1) >= 280,
      'starlit_robe': () => (this.ctx.save.rebirthCount || 0) >= 14,
      'celestial': () => (this.ctx.save.rebirthCount || 0) >= 22,
      'berserk': () => (stats.totalBossKills || 0) >= 100,
      'sage': () => (this.ctx.save.rebirthCount || 0) >= 25,
      'demon_slayer': () => (stats.totalBossKills || 0) >= 150,
      'absolute': () => (this.ctx.save.rebirthCount || 0) >= 28,
      'trickster': () => (stats.deepestStage || 1) >= 300,
      'warlord': () => (stats.totalBossKills || 0) >= 200,
      'godslayer': () => (this.ctx.save.rebirthCount || 0) >= 35,
      'ascended': () => (this.ctx.save.rebirthCount || 0) >= 40,
      'primordial': () => (this.ctx.save.rebirthCount || 0) >= 50,
      'creator_robe': () => (stats.deepestStage || 1) >= 5000,
      'frost_lord': () => (stats.deepestStage || 1) >= 800,
      'flame_lord': () => (stats.totalBossKills || 0) >= 250,
      'void_knight': () => (stats.deepestStage || 1) >= 1500,
      'phoenix_lord': () => (this.ctx.save.rebirthCount || 0) >= 45
    };
    let changed = false;
    for (const [id, fn] of Object.entries(checks)) {
      if (this.ctx.save.costumes.unlocked.includes(id)) continue;
      if (fn()) {
        this.ctx.save.costumes.unlocked.push(id);
        const def = this.def.find((c) => c.id === id);
        EventBus.emit('costume:unlocked', { def });
        changed = true;
      }
    }
    if (changed) EventBus.emit('costume:state', { equipped: this._activeDef(), unlocked: this.ctx.save.costumes.unlocked });
  }

  equip(id) {
    if (!id || !this.ctx.save.costumes.unlocked.includes(id)) return false;
    this.ctx.save.costumes.equipped = id;
    EventBus.emit('costume:state', { equipped: this._activeDef(), unlocked: this.ctx.save.costumes.unlocked });
    return true;
  }

  effect(key) {
    const d = this._activeDef();
    return d?.effect?.[key] || 0;
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
