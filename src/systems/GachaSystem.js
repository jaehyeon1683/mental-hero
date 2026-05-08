import EventBus from '../managers/EventBus.js';

// 운명의 상자 — 5등급 확률 기반 가챠
// 보상: 골드 / 결정 / 장비 / 패키지
// 일일 무료 1회 + 광고 2회 (광고 30분 쿨다운)
export default class GachaSystem {
  constructor(scene, ctx, equipmentSystem) {
    this.scene = scene;
    this.ctx = ctx;
    this.equipment = equipmentSystem;
    this.def = scene.cache.json.get('gacha');
    this.equipDef = scene.cache.json.get('equipment');
    if (!ctx.save.gacha) ctx.save.gacha = { lastFreeAt: 0, adRollsToday: 0, adRollsDate: '', lastAdAt: 0, rollHistory: [] };
  }

  todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  // 무료 가챠 가능 여부
  canRollFree() {
    const last = this.ctx.save.gacha.lastFreeAt || 0;
    const now = Date.now();
    if (now - last < 0) return true; // 시계 역행 가드
    return now - last >= this.def.freeIntervalMs;
  }

  freeRemainingMs() {
    const last = this.ctx.save.gacha.lastFreeAt || 0;
    const now = Date.now();
    if (now - last < 0) return 0;
    return Math.max(0, this.def.freeIntervalMs - (now - last));
  }

  // 광고 가챠 가능 여부
  canRollAd() {
    this._ensureAdToday();
    const used = this.ctx.save.gacha.adRollsToday || 0;
    if (used >= (this.def.adRollsPerDay || 2)) return false;
    const last = this.ctx.save.gacha.lastAdAt || 0;
    const now = Date.now();
    if (now - last < 0) return true;
    return now - last >= this.def.adCooldownMs;
  }

  adRemainingMs() {
    const last = this.ctx.save.gacha.lastAdAt || 0;
    const now = Date.now();
    if (now - last < 0) return 0;
    return Math.max(0, this.def.adCooldownMs - (now - last));
  }

  adRollsLeft() {
    this._ensureAdToday();
    const used = this.ctx.save.gacha.adRollsToday || 0;
    return Math.max(0, (this.def.adRollsPerDay || 2) - used);
  }

  _ensureAdToday() {
    const today = this.todayStr();
    if (this.ctx.save.gacha.adRollsDate !== today) {
      this.ctx.save.gacha.adRollsDate = today;
      this.ctx.save.gacha.adRollsToday = 0;
    }
  }

  rollFree() {
    if (!this.canRollFree()) return null;
    this.ctx.save.gacha.lastFreeAt = Date.now();
    return this._roll('free');
  }

  rollAd() {
    if (!this.canRollAd()) return null;
    this._ensureAdToday();
    this.ctx.save.gacha.adRollsToday = (this.ctx.save.gacha.adRollsToday || 0) + 1;
    this.ctx.save.gacha.lastAdAt = Date.now();
    return this._roll('ad');
  }

  // 외부 시스템(상점 등)에서 비용 차감 후 직접 1회 롤. 일일 제한 무관.
  rollExternal(source = 'shop') {
    return this._roll(source);
  }

  // 등급 추첨 → 보상 산출 → 지급
  _roll(source) {
    const grade = this._pickGrade();
    const reward = this._rollReward(grade);
    this._grant(reward);

    // 히스토리 (최근 20개)
    const hist = this.ctx.save.gacha.rollHistory || [];
    hist.unshift({ at: Date.now(), source, grade, reward });
    while (hist.length > 20) hist.pop();
    this.ctx.save.gacha.rollHistory = hist;

    EventBus.emit('gacha:result', { source, grade, reward });
    return { grade, reward };
  }

  _pickGrade() {
    const rates = this.def.rates;
    const r = Math.random();
    let acc = 0;
    for (const [grade, p] of Object.entries(rates)) {
      acc += p;
      if (r < acc) return grade;
    }
    return 'common';
  }

  _rollReward(grade) {
    const def = this.def.rewards[grade];
    if (!def) return { type: 'gold', amount: 100, grade, label: grade };
    const stage = this.ctx.save.stage.current || 1;
    const result = { type: def.type, grade, label: def.label, color: def.color };

    if (def.type === 'gold') {
      result.amount = Math.round((def.baseGold || 0) + (def.stageMul || 0) * stage);
    } else if (def.type === 'crystals') {
      const min = def.minCrystals || 1, max = def.maxCrystals || 1;
      result.amount = Math.floor(min + Math.random() * (max - min + 1));
    } else if (def.type === 'equipment') {
      // 현재 챕터 기준 epic/legendary 풀에서 추첨
      const chapter = this.ctx.save.stage.chapter || 1;
      const targetChapter = Math.min(5, Math.max(2, chapter));
      const pool = Object.values(this.equipDef).filter(
        (e) => e.dropChapter === targetChapter && (e.rarity === 'epic' || e.rarity === 'legendary' || e.rarity === 'rare')
      );
      if (pool.length) {
        const item = pool[Math.floor(Math.random() * pool.length)];
        result.itemId = item.id;
        result.itemName = item.name;
      } else {
        // 빈 풀 fallback: 골드 보상으로 변경 (라벨도 동기화)
        result.type = 'gold';
        result.amount = Math.max(1, 5000 * stage);
        result.label = '🟡 전설의 골드 (장비 풀 없음)';
      }
    } else if (def.type === 'package') {
      const min = def.minCrystals || 1, max = def.maxCrystals || 5;
      result.crystals = Math.floor(min + Math.random() * (max - min + 1));
      result.gold = Math.round((def.baseGold || 0) + (def.stageMul || 0) * stage);
    }
    return result;
  }

  _grant(reward) {
    const safe = (n) => Number.isFinite(n) && n > 0 ? n : 0;
    if (reward.type === 'gold') {
      const amt = safe(reward.amount);
      reward.amount = amt;
      this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + amt;
      EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: amt });
    } else if (reward.type === 'crystals') {
      const amt = safe(reward.amount);
      reward.amount = amt;
      this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + amt;
      EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: amt });
    } else if (reward.type === 'equipment' && reward.itemId) {
      if (this.equipment) {
        if (!this.ctx.save.equipment.owned.includes(reward.itemId)) {
          this.ctx.save.equipment.owned.push(reward.itemId);
          EventBus.emit('equipment:obtained', { item: this.equipDef[reward.itemId] });
          // 슬롯 비어있으면 자동 장착
          const slot = this.equipDef[reward.itemId].slot;
          if (!this.ctx.save.equipment.equipped[slot]) {
            this.equipment.equip(reward.itemId);
          }
        } else {
          // 중복 — 골드로 환산
          const fallback = 2000 * (this.ctx.save.stage.current || 1);
          this.ctx.save.wallet.gold += fallback;
          reward.duplicateGold = fallback;
          EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: fallback });
        }
      }
    } else if (reward.type === 'package') {
      const g = safe(reward.gold);
      const c = safe(reward.crystals);
      reward.gold = g; reward.crystals = c;
      this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + g;
      this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + c;
      EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: g });
      EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: c });
    }
  }
}
