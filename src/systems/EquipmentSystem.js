import EventBus from '../managers/EventBus.js';
import { chance } from '../utils/math-helpers.js';

// 장비 시스템 — 보스 처치 시 챕터별 드롭 + 장착
export default class EquipmentSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('equipment');
    this.sets = scene.cache.json.get('equipment-sets')?.list || [];

    this._offs = [];
    this._offs.push(EventBus.on('boss:killed', (p) => this.rollDrop(p), this));
  }

  // 보유한 장비 기준으로 활성화된 세트 보너스 합산
  // (장착이 아닌 보유 기준 — 컬렉션 인센티브)
  setBonusTotal(key) {
    const owned = new Set(this.ctx.save.equipment?.owned || []);
    let sum = 0;
    for (const set of this.sets) {
      if (!set?.items?.length) continue;
      let count = 0;
      for (const itemId of set.items) if (owned.has(itemId)) count++;
      if (count >= 3 && set.bonus3?.[key]) sum += set.bonus3[key];
      else if (count >= 2 && set.bonus2?.[key]) sum += set.bonus2[key];
    }
    return sum;
  }

  // 활성 세트 목록 (UI용)
  activeSets() {
    const owned = new Set(this.ctx.save.equipment?.owned || []);
    const result = [];
    for (const set of this.sets) {
      if (!set?.items?.length) continue;
      let count = 0;
      for (const itemId of set.items) if (owned.has(itemId)) count++;
      const tier = count >= 3 ? 3 : count >= 2 ? 2 : 0;
      if (tier > 0) result.push({ set, tier, count });
    }
    return result;
  }

  rollDrop(p) {
    const chap = p?.chapter || 1;
    // 챕터별 드롭 풀
    const pool = Object.values(this.def).filter((e) => e.dropChapter === chap);
    if (!pool.length) return;
    const item = pool[Math.floor(Math.random() * pool.length)];
    if (this.ctx.save.equipment.owned.includes(item.id)) {
      // 중복 방어 — 골드 보너스 정도만
      const bonus = 100 * chap;
      this.ctx.save.wallet.gold += bonus;
      EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: bonus });
      return;
    }
    this.ctx.save.equipment.owned.push(item.id);
    EventBus.emit('equipment:obtained', { item });
    // 슬롯이 비어있으면 자동 장착
    if (!this.ctx.save.equipment.equipped[item.slot]) {
      this.equip(item.id);
    }
  }

  equip(id) {
    const item = this.def[id];
    if (!item) return false;
    if (!this.ctx.save.equipment.owned.includes(id)) return false;
    this.ctx.save.equipment.equipped[item.slot] = id;
    EventBus.emit('equipment:equip', { id, slot: item.slot });
    return true;
  }

  getEquippedItems() {
    const eq = this.ctx.save.equipment.equipped;
    const items = [];
    for (const slot of Object.keys(eq)) {
      const id = eq[slot];
      if (id && this.def[id]) items.push(this.def[id]);
    }
    return items;
  }

  // 누적 효과 게터들
  totalStat(key) {
    let v = 0;
    for (const it of this.getEquippedItems()) {
      const sv = it.stats?.[key];
      if (Number.isFinite(sv)) v += sv;
    }
    return v;
  }

  getHpAdd()         { return this.totalStat('hp'); }
  getDmgReduce()     { return Math.min(0.7, this.totalStat('dmgReduce') + this.setBonusTotal('dmgReduce')); }
  getMentalDmgReduce() { return Math.min(0.85, this.totalStat('mentalDmgReduce') + this.setBonusTotal('mentalDmgReduce')); }
  getMentalRegenPerSec() { return this.totalStat('mentalRegenPerSec') + this.setBonusTotal('mentalRegenPerSec'); }
  getMinMental()     { return this.totalStat('minMental') + this.setBonusTotal('minMental'); }
  getCritAdd()       { return this.totalStat('crit') + this.setBonusTotal('crit'); }
  getCritMulAdd()    { return this.totalStat('critMul') + this.setBonusTotal('critMul'); }
  getGoldBonus()     { return this.totalStat('goldBonus') + this.setBonusTotal('goldBonus'); }
  getExpBonus()      { return this.totalStat('expBonus') + this.setBonusTotal('expBonus'); }
  getAtkBonus()      { return this.totalStat('atkBonus') + this.setBonusTotal('atkBonus'); }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
