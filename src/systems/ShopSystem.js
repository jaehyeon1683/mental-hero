import EventBus from '../managers/EventBus.js';

// 결정 상점 — 결정(crystals) 사용해서 즉시 보상/효과 구매
export default class ShopSystem {
  constructor(scene, ctx, deps) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('shop')?.items || [];
    // 다른 시스템 의존성
    this.gacha = deps?.gacha;
    this.boost = deps?.boost;
    this.pets = deps?.pets;
    this.equipment = deps?.equipment;
    this.mental = deps?.mental;
    this.equipDef = scene.cache.json.get('equipment') || {};
    this.petDef = scene.cache.json.get('pets')?.list || [];
  }

  buy(itemId) {
    const item = this.def.find((i) => i.id === itemId);
    if (!item) return { ok: false, reason: 'not_found' };
    const have = this.ctx.save.wallet.crystals || 0;
    if (have < item.cost) return { ok: false, reason: 'not_enough_crystals' };

    // 일일 한도 체크
    if (item.limitPerDay) {
      const used = this._dailyUsed(item.id);
      if (used >= item.limitPerDay) return { ok: false, reason: 'daily_limit' };
    }

    const result = this._apply(item);
    if (!result.ok) return result;

    this.ctx.save.wallet.crystals = have - item.cost;
    EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: -item.cost });

    if (item.limitPerDay) this._incDailyUsed(item.id);

    EventBus.emit('shop:bought', { item, result });
    return result;
  }

  _apply(item) {
    const stage = this.ctx.save.stage.current || 1;
    if (item.type === 'gold_convert') {
      const gold = (item.stageGold || 0) * stage;
      this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + gold;
      EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: gold });
      return { ok: true, gold };
    }
    if (item.type === 'free_gacha') {
      if (!this.gacha) return { ok: false, reason: 'no_gacha' };
      // rollExternal: lastFreeAt/adRollsToday 건드리지 않고 순수 1회 롤
      const result = this.gacha.rollExternal('shop');
      return { ok: true, gachaResult: result };
    }
    if (item.type === 'boost_reset') {
      if (!this.boost) return { ok: false, reason: 'no_boost' };
      this.ctx.save.boost.lastUsed = 0;
      EventBus.emit('boost:cdReset', {});
      return { ok: true };
    }
    if (item.type === 'pet_unlock') {
      const unlocked = this.ctx.save.pets?.unlocked || [];
      const locked = this.petDef.filter((p) => !unlocked.includes(p.id));
      if (!locked.length) {
        // 모든 펫 보유 → 결정 환불 X, 골드 환산
        const fallback = 50000 * (this.ctx.save.stage.current || 1);
        this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + fallback;
        EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: fallback });
        return { ok: true, fallbackGold: fallback };
      }
      const pick = locked[Math.floor(Math.random() * locked.length)];
      this.ctx.save.pets.unlocked.push(pick.id);
      EventBus.emit('pet:unlocked', { def: pick });
      EventBus.emit('pet:state', { equipped: this.petDef.find((p) => p.id === this.ctx.save.pets.equipped), unlocked: this.ctx.save.pets.unlocked });
      return { ok: true, pet: pick };
    }
    if (item.type === 'equipment_box') {
      const chapter = this.ctx.save.stage.chapter || 1;
      const owned = this.ctx.save.equipment?.owned || [];
      const pool = Object.values(this.equipDef).filter(
        (e) => e.dropChapter === chapter && (e.rarity === 'epic' || e.rarity === 'legendary' || e.rarity === 'rare')
      );
      const fresh = pool.filter((e) => !owned.includes(e.id));
      const usePool = fresh.length ? fresh : pool;
      if (!usePool.length) {
        const fallback = 5000 * (this.ctx.save.stage.current || 1);
        this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + fallback;
        EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: fallback });
        return { ok: true, fallbackGold: fallback };
      }
      const pick = usePool[Math.floor(Math.random() * usePool.length)];
      if (owned.includes(pick.id)) {
        const fallback = 3000 * (this.ctx.save.stage.current || 1);
        this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + fallback;
        EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: fallback });
        return { ok: true, fallbackGold: fallback, item: pick };
      }
      this.ctx.save.equipment.owned.push(pick.id);
      if (!this.ctx.save.equipment.equipped[pick.slot] && this.equipment) {
        this.equipment.equip(pick.id);
      }
      EventBus.emit('equipment:obtained', { item: pick });
      return { ok: true, item: pick };
    }
    if (item.type === 'mental_full') {
      if (!this.mental) return { ok: false, reason: 'no_mental' };
      this.mental.recover(this.mental.max);
      return { ok: true };
    }
    return { ok: false, reason: 'unknown_type' };
  }

  _todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  _dailyUsed(id) {
    const sa = this.ctx.save.shopDailyUsed || {};
    const today = this._todayStr();
    if (sa.date !== today) return 0;
    return sa[id] || 0;
  }

  _incDailyUsed(id) {
    if (!this.ctx.save.shopDailyUsed) this.ctx.save.shopDailyUsed = { date: '' };
    const today = this._todayStr();
    if (this.ctx.save.shopDailyUsed.date !== today) {
      this.ctx.save.shopDailyUsed = { date: today };
    }
    this.ctx.save.shopDailyUsed[id] = (this.ctx.save.shopDailyUsed[id] || 0) + 1;
  }

  remainingDaily(id) {
    const item = this.def.find((i) => i.id === id);
    if (!item || !item.limitPerDay) return Infinity;
    return Math.max(0, item.limitPerDay - this._dailyUsed(id));
  }
}
