import EventBus from '../managers/EventBus.js';

// 무기/패시브/플레이어 레벨 통합 성장
export default class GrowthSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.weaponsDef = scene.cache.json.get('weapons');
    this.upgradesDef = scene.cache.json.get('upgrades');
    this.skillsDef = scene.cache.json.get('skills');

    const s = ctx.save;
    this.heroLevel = s.hero.level || 1;
    this.heroExp = s.hero.exp || 0;

    this._offs = [];
    this._offs.push(EventBus.on('enemy:killed', (p) => this.onKill(p), this));
    this._offs.push(EventBus.on('boss:killed', (p) => this.onKill(p), this));
  }

  onKill(p) {
    const exp = p.exp || 0;
    const goldBonus = this.ctx.getGoldBonus?.() ?? 0;
    const expBonus = this.ctx.getExpBonus?.() ?? 0;
    const boostMul = this.ctx.getBoostMul?.() ?? 1;
    const goldGain = Math.round((p.gold || 0) * (1 + goldBonus) * boostMul);
    const expGain = Math.round(exp * (1 + expBonus) * boostMul);
    this.ctx.save.wallet.gold += goldGain;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: goldGain });

    this.heroExp += expGain;
    let leveled = 0;
    while (this.heroExp >= this.expToNext()) {
      this.heroExp -= this.expToNext();
      this.heroLevel++;
      leveled++;
    }
    this.ctx.save.hero.level = this.heroLevel;
    this.ctx.save.hero.exp = this.heroExp;
    EventBus.emit('exp:change', { cur: this.heroExp, max: this.expToNext(), level: this.heroLevel });
    if (leveled > 0) EventBus.emit('level:up', { level: this.heroLevel, gained: leveled });
  }

  expToNext() {
    return Math.round(10 * Math.pow(1.18, this.heroLevel - 1));
  }

  // ---- 무기 ----
  getEquippedWeaponDef() {
    const id = this.ctx.save.weapons.equipped || 'wood_sword';
    return this.weaponsDef[id];
  }

  getWeaponLevel(id) {
    return this.ctx.save.weapons.levels?.[id] || 1;
  }

  getTapBaseDmg() {
    const def = this.getEquippedWeaponDef();
    const lv = this.getWeaponLevel(def.id);
    const base = def.baseDmg * Math.pow(def.perLevelMul, lv - 1);
    // 플레이어 레벨에 따른 배율
    const lvMul = 1 + (this.heroLevel - 1) * 0.04;
    // 탭 강화 업그레이드
    const tapUp = (this.ctx.save.upgrades.tap_dmg || 0);
    const tapUpMul = 1 + tapUp * (this.upgradesDef.tap_dmg.perLevel || 0.05);
    return Math.max(1, Math.round(base * lvMul * tapUpMul));
  }

  weaponUpgradeCost(id) {
    const def = this.weaponsDef[id];
    if (!def) return Infinity;
    const lv = this.getWeaponLevel(id);
    if (lv >= def.maxLevel) return Infinity;
    return Math.round(def.upgradeCostBase * Math.pow(def.upgradeCostMul, lv - 1));
  }

  upgradeWeapon(id) {
    const def = this.weaponsDef[id];
    if (!def) return false;
    const lv = this.getWeaponLevel(id);
    if (lv >= def.maxLevel) return false;
    const cost = this.weaponUpgradeCost(id);
    if (this.ctx.save.wallet.gold < cost) return false;
    this.ctx.save.wallet.gold -= cost;
    this.ctx.save.weapons.levels[id] = lv + 1;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: -cost });
    EventBus.emit('weapon:upgrade', { id, level: lv + 1 });
    return true;
  }

  buyWeapon(id) {
    const def = this.weaponsDef[id];
    if (!def) return false;
    if (this.ctx.save.weapons.owned.includes(id)) return false;
    if (this.ctx.save.wallet.gold < def.buyCost) return false;
    this.ctx.save.wallet.gold -= def.buyCost;
    this.ctx.save.weapons.owned.push(id);
    this.ctx.save.weapons.levels[id] = 1;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: -def.buyCost });
    EventBus.emit('weapon:buy', { id });
    return true;
  }

  equipWeapon(id) {
    if (!this.ctx.save.weapons.owned.includes(id)) return false;
    this.ctx.save.weapons.equipped = id;
    EventBus.emit('weapon:equip', { id });
    return true;
  }

  // ---- 업그레이드 ----
  upgradeCost(key) {
    const def = this.upgradesDef[key];
    if (!def) return Infinity;
    const lv = this.ctx.save.upgrades[key] || 0;
    if (lv >= def.maxLevel) return Infinity;
    return Math.round(def.baseCost * Math.pow(def.costMul, lv));
  }

  buyUpgrade(key) {
    const def = this.upgradesDef[key];
    if (!def) return false;
    const lv = this.ctx.save.upgrades[key] || 0;
    if (lv >= def.maxLevel) return false;
    const cost = this.upgradeCost(key);
    if (this.ctx.save.wallet.gold < cost) return false;
    this.ctx.save.wallet.gold -= cost;
    this.ctx.save.upgrades[key] = lv + 1;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: -cost });
    EventBus.emit('upgrade:buy', { key, level: lv + 1 });
    return true;
  }

  // ---- 패시브 스킬 ----
  passiveLevel(id) {
    return this.ctx.save.passives[id] || 0;
  }

  buyPassive(id) {
    const def = this.skillsDef.passive[id];
    if (!def) return false;
    if (this.passiveLevel(id) > 0) return false;
    if (this.ctx.save.wallet.gold < def.cost) return false;
    this.ctx.save.wallet.gold -= def.cost;
    this.ctx.save.passives[id] = 1;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: -def.cost });
    EventBus.emit('passive:buy', { id });
    return true;
  }

  // ---- 누적 효과 게터 ----
  getMentalMaxAdd() {
    let add = 0;
    if (this.passiveLevel('iron_heart') > 0) add += this.skillsDef.passive.iron_heart.value;
    if (this.passiveLevel('veteran_mind') > 0) add += this.skillsDef.passive.veteran_mind.value;
    add += (this.ctx.save.upgrades.mental_max || 0) * (this.upgradesDef.mental_max.perLevel || 1);
    return add;
  }

  getMentalDmgReduce() {
    if (this.passiveLevel('dull_sense') > 0) return this.skillsDef.passive.dull_sense.value;
    return 0;
  }

  getMentalRegenPerSec() {
    let r = 0;
    if (this.passiveLevel('self_assure') > 0) r += this.skillsDef.passive.self_assure.value;
    r += (this.ctx.save.upgrades.mental_regen || 0) * (this.upgradesDef.mental_regen.perLevel || 0.1);
    return r;
  }

  getBossMentalBonusMul() {
    if (this.passiveLevel('victory_memory') > 0) return this.skillsDef.passive.victory_memory.value;
    return 1;
  }

  getCritRate() {
    let c = 0.05;
    c += (this.ctx.save.upgrades.crit_rate || 0) * (this.upgradesDef.crit_rate.perLevel || 0.005);
    if (this.passiveLevel('battle_intuition') > 0) c += this.skillsDef.passive.battle_intuition.value;
    return Math.min(0.8, c);
  }

  getCritMul() { return 2.0; }

  getGoldBonus() {
    let g = 0;
    g += (this.ctx.save.upgrades.gold_bonus || 0) * (this.upgradesDef.gold_bonus.perLevel || 0.03);
    if (this.passiveLevel('gold_finger') > 0) g += this.skillsDef.passive.gold_finger.value;
    return g;
  }

  getExpBonus() {
    if (this.passiveLevel('experience_eye') > 0) return this.skillsDef.passive.experience_eye.value;
    return 0;
  }

  getAtkBonusFromPassive() {
    if (this.passiveLevel('iron_focus') > 0) return this.skillsDef.passive.iron_focus.value;
    return 0;
  }

  getHpMaxAdd() {
    let h = (this.ctx.save.upgrades.hp_max || 0) * (this.upgradesDef.hp_max.perLevel || 10);
    if (this.passiveLevel('second_wind') > 0) h += this.skillsDef.passive.second_wind.value;
    return h;
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
