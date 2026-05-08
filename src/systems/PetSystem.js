import EventBus from '../managers/EventBus.js';

// 펫 시스템 — 활성 펫 1마리, 수동적 효과
// 해금 조건 체크 + 효과 통합
export default class PetSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('pets')?.list || [];
    if (!ctx.save.pets) ctx.save.pets = { unlocked: ['cat_kuro'], equipped: 'cat_kuro' };

    this._offs = [];
    // 환생/보스 처치는 즉시 (확실한 트리거)
    this._offs.push(EventBus.on('rebirth:done', () => this._checkUnlocks(), this));
    this._offs.push(EventBus.on('boss:killed', () => this._checkUnlocks(), this));
    // encourage/stage는 빈번 — 5초 throttle
    this._lastCheck = 0;
    const throttle = (fn) => {
      const now = scene.time.now;
      if (now - this._lastCheck < 5000) return;
      this._lastCheck = now;
      fn();
    };
    this._offs.push(EventBus.on('encourage:done', () => throttle(() => this._checkUnlocks()), this));
    this._offs.push(EventBus.on('stage:next', () => throttle(() => this._checkUnlocks()), this));
    this._offs.push(EventBus.on('pet:equip', (p) => this.equip(p?.id), this));

    // 즉시 1회 (저장된 stats로 해금 체크)
    this._checkUnlocks();
    EventBus.emit('pet:state', { equipped: this._activeDef(), unlocked: ctx.save.pets.unlocked });
  }

  _activeDef() {
    const id = this.ctx.save.pets.equipped;
    return this.def.find((p) => p.id === id) || null;
  }

  // 해금 조건 체크
  _checkUnlocks() {
    const stats = this.ctx.save.stats || {};
    const checks = {
      'dog_shiro': () => (this.ctx.save.rebirthCount || 0) >= 1,
      'rabbit': () => (stats.totalBossKills || 0) >= 10,
      'butterfly': () => (stats.encourageCount || 0) >= 100,
      'fox': () => (stats.deepestStage || 1) >= 60,
      'owl': () => (this.ctx.save.rebirthCount || 0) >= 3,
      'hamster': () => (stats.encourageCount || 0) >= 200,
      'phoenix': () => (stats.deepestStage || 1) >= 200,
      'dragon_pet': () => (this.ctx.save.rebirthCount || 0) >= 10 && (stats.totalBossKills || 0) >= 50,
      'turtle': () => (stats.totalBossKills || 0) >= 25,
      'bee': () => (stats.deepestStage || 1) >= 120,
      'wolf': () => (this.ctx.save.rebirthCount || 0) >= 5,
      'panda': () => (stats.deepestStage || 1) >= 80,
      'raccoon': () => (stats.totalBossKills || 0) >= 30,
      'monkey': () => (stats.deepestStage || 1) >= 50,
      'frog': () => (stats.encourageCount || 0) >= 50,
      'eagle': () => (stats.deepestStage || 1) >= 90,
      'lion': () => (this.ctx.save.rebirthCount || 0) >= 4,
      'koala': () => (stats.encourageCount || 0) >= 150,
      'sloth': () => (stats.deepestStage || 1) >= 110,
      'octopus': () => (stats.totalBossKills || 0) >= 40,
      'whale': () => (stats.deepestStage || 1) >= 160,
      'deer': () => (this.ctx.save.rebirthCount || 0) >= 2,
      'hedgehog': () => (stats.deepestStage || 1) >= 40,
      'unicorn': () => (this.ctx.save.rebirthCount || 0) >= 8 && (stats.totalBossKills || 0) >= 60,
      'firefly': () => (stats.deepestStage || 1) >= 35,
      'dolphin': () => (stats.deepestStage || 1) >= 100,
      'tiger': () => (this.ctx.save.rebirthCount || 0) >= 6,
      'elephant': () => (stats.totalBossKills || 0) >= 35,
      'lobster': () => (stats.deepestStage || 1) >= 130,
      'parrot': () => (stats.deepestStage || 1) >= 60,
      'seahorse': () => (stats.encourageCount || 0) >= 100,
      'ice_wolf': () => (stats.deepestStage || 1) >= 140,
      'golden_fish': () => (this.ctx.save.rebirthCount || 0) >= 7,
      'badger': () => (stats.deepestStage || 1) >= 75,
      'shark': () => (stats.totalBossKills || 0) >= 45,
      'snail': () => (stats.encourageCount || 0) >= 250,
      'bird': () => (stats.deepestStage || 1) >= 30,
      'kitsune': () => (this.ctx.save.rebirthCount || 0) >= 12 && (stats.deepestStage || 1) >= 200,
      'raven': () => (stats.totalBossKills || 0) >= 22,
      'swan': () => (stats.encourageCount || 0) >= 80,
      'panda_red': () => (stats.deepestStage || 1) >= 95,
      'raptor': () => (stats.totalBossKills || 0) >= 40,
      'yeti': () => (stats.deepestStage || 1) >= 180,
      'salamander': () => (this.ctx.save.rebirthCount || 0) >= 9,
      'moonrabbit': () => (stats.deepestStage || 1) >= 220,
      'phoenix_chick': () => (this.ctx.save.rebirthCount || 0) >= 11,
      'kraken': () => (stats.totalBossKills || 0) >= 70,
      'sphinx': () => (this.ctx.save.rebirthCount || 0) >= 15,
      'celestial_cat': () => (this.ctx.save.rebirthCount || 0) >= 20 && (stats.deepestStage || 1) >= 1000,
      'polarbear': () => (stats.totalBossKills || 0) >= 90,
      'pegasus': () => (this.ctx.save.rebirthCount || 0) >= 16,
      'behemoth': () => (stats.deepestStage || 1) >= 350,
      'leviathan': () => (this.ctx.save.rebirthCount || 0) >= 17,
      'chimera': () => (stats.totalBossKills || 0) >= 130,
      'sky_serpent': () => (stats.deepestStage || 1) >= 400,
      'deep_squid': () => (stats.deepestStage || 1) >= 500,
      'moth_king': () => (stats.encourageCount || 0) >= 500,
      'world_tree': () => (this.ctx.save.rebirthCount || 0) >= 25 && (stats.deepestStage || 1) >= 1500,
      'godbeast': () => (this.ctx.save.rebirthCount || 0) >= 30 && (stats.deepestStage || 1) >= 2000,
      'pixie': () => (stats.deepestStage || 1) >= 65,
      'cerberus': () => (stats.totalBossKills || 0) >= 60,
      'harpy': () => (stats.deepestStage || 1) >= 250,
      'merfolk': () => (this.ctx.save.rebirthCount || 0) >= 13,
      'manticore': () => (stats.deepestStage || 1) >= 600,
      'basilisk': () => (stats.totalBossKills || 0) >= 110,
      'wyvern': () => (this.ctx.save.rebirthCount || 0) >= 19,
      'djinn': () => (stats.deepestStage || 1) >= 700,
      'valkyrie_pet': () => (stats.totalBossKills || 0) >= 160,
      'lich_pet': () => (this.ctx.save.rebirthCount || 0) >= 24,
      'godhound': () => (this.ctx.save.rebirthCount || 0) >= 27,
      'wyrm': () => (stats.deepestStage || 1) >= 1200,
      'starborn': () => (this.ctx.save.rebirthCount || 0) >= 35 && (stats.deepestStage || 1) >= 3000,
      'voidkin': () => (this.ctx.save.rebirthCount || 0) >= 40 && (stats.deepestStage || 1) >= 4000
    };
    let changed = false;
    for (const [id, fn] of Object.entries(checks)) {
      if (this.ctx.save.pets.unlocked.includes(id)) continue;
      if (fn()) {
        this.ctx.save.pets.unlocked.push(id);
        const def = this.def.find((p) => p.id === id);
        EventBus.emit('pet:unlocked', { def });
        changed = true;
      }
    }
    if (changed) EventBus.emit('pet:state', { equipped: this._activeDef(), unlocked: this.ctx.save.pets.unlocked });
  }

  equip(id) {
    if (!id) return false;
    if (!this.ctx.save.pets.unlocked.includes(id)) return false;
    this.ctx.save.pets.equipped = id;
    EventBus.emit('pet:state', { equipped: this._activeDef(), unlocked: this.ctx.save.pets.unlocked });
    return true;
  }

  // 외부 효과 게터들
  effect(key) {
    const def = this._activeDef();
    if (!def || !def.effect) return 0;
    return def.effect[key] || 0;
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
