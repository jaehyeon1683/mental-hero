import EventBus from '../managers/EventBus.js';
import { clamp } from '../utils/math-helpers.js';

// 멘탈 시스템 — 게임의 코어 차별점
export default class MentalSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.cfg = scene.cache.json.get('mental-config');

    const upgr = ctx.upgrades || {};
    const upMaxLv = upgr.mental_max || 0;
    const passiveMaxAdd = ctx.getPassiveMentalMaxAdd ? ctx.getPassiveMentalMaxAdd() : 0;
    this.max = this.cfg.max + upMaxLv * 1 + passiveMaxAdd;

    const startBonus = (ctx.save.rebirthCount || 0) * (ctx.getRebirthStartMentalAdd?.() ?? 0);
    this.value = clamp(this.cfg.start + startBonus, 0, this.max);

    this.tier = this._tierOf(this.value);
    this._lastTierKey = this.tier.key;

    this.encourageReadyAt = 0;
    this.awakeUntil = 0;
    this._missChainCount = 0;

    this._offs = [];
    this._offs.push(EventBus.on('hero:hit', (p) => this.onHit(p), this));
    this._offs.push(EventBus.on('enemy:killed', (p) => this.onKill(p), this));
    this._offs.push(EventBus.on('boss:killed', (p) => this.onBossKill(p), this));
    this._offs.push(EventBus.on('boss:appear', () => this.onBossAppear(), this));
    this._offs.push(EventBus.on('encourage:tap', () => this.onEncourage(), this));
    this._offs.push(EventBus.on('hero:tapDamage', (p) => this.onTap(p), this));
    this._offs.push(EventBus.on('level:up', () => this.onLevelUp(), this));
    this._offs.push(EventBus.on('skill:selfHypnosis', () => this.recover(this.cfg.recovery.selfHypnosis), this));
    this._offs.push(EventBus.on('equipment:obtained', () => this.recover(this.cfg.recovery.equip), this));
    this._offs.push(EventBus.on('mental:bardTick', (p) => this.recover(p?.amount ?? this.cfg.recovery.bardTickPer10s), this));

    // 1초마다 fatigue + 패시브 회복 + 멘탈변화 emit
    this._secTimer = scene.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => this._secondTick()
    });

    // 첫 emit
    this._broadcast(0);
  }

  _tierOf(v) {
    const tiers = this.cfg.tiers;
    for (const t of tiers) {
      if (v >= t.min && v <= t.max) return t;
    }
    return tiers[tiers.length - 1];
  }

  _broadcast(delta) {
    EventBus.emit('mental:change', {
      cur: this.value,
      max: this.max,
      delta,
      tier: this.tier
    });
    if (this.tier.key !== this._lastTierKey) {
      const from = this._lastTierKey;
      this._lastTierKey = this.tier.key;
      EventBus.emit('mental:tierChange', { from, to: this.tier.key });
      if (this.tier.key === 'awake') {
        this.awakeUntil = this.scene.time.now + (this.cfg.awakeBonusMs || 5000);
        EventBus.emit('mental:awake', {});
      }
      if (this.tier.key === 'flee') this._triggerFlee();
    }
  }

  _setValue(v) {
    if (!Number.isFinite(v)) return;
    const next = clamp(v, 0, this.max);
    if (next === this.value) return;
    const delta = next - this.value;
    this.value = next;
    this.tier = this._tierOf(this.value);
    this._broadcast(delta);
  }

  recover(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this._setValue(this.value + amount);
  }

  drain(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const reduce = (this.ctx.getMentalDmgReduce?.() ?? 0);
    const minMental = (this.ctx.getMinMental?.() ?? 0);
    let v = this.value - amount * (1 - reduce);
    if (v < minMental) v = Math.min(this.value, minMental); // 최소 멘탈 보장
    this._setValue(v);
  }

  onHit(p) {
    let amt = this.cfg.decay.normalHit;
    if (p.source === 'weak') amt = this.cfg.decay.weakHit;
    else if (p.source === 'strong') amt = this.cfg.decay.strongHit;
    else if (p.source === 'elite') amt = this.cfg.decay.eliteHit;
    else if (p.source === 'boss') amt = this.cfg.decay.bossHit;
    if (Number.isFinite(p.mentalDmg) && p.mentalDmg > 0) amt = p.mentalDmg;
    this.drain(amt);
  }

  onKill(p) {
    let amt = this.cfg.recovery.weakKill;
    if (p.tier === 'normal') amt = this.cfg.recovery.normalKill;
    else if (p.tier === 'strong') amt = this.cfg.recovery.strongKill;
    else if (p.tier === 'elite') amt = this.cfg.recovery.eliteKill;
    this.recover(amt);
    this._missChainCount = 0;
  }

  onBossKill(p) {
    const mul = this.ctx.getBossMentalBonusMul?.() ?? 1;
    this.recover(this.cfg.recovery.bossKill * mul);
  }

  onBossAppear() {
    this.drain(this.cfg.decay.bossPresence);
  }

  onLevelUp() {
    this.recover(this.cfg.recovery.levelUp);
  }

  onTap(p) {
    if (p && p.miss) {
      this._missChainCount++;
      if (this._missChainCount >= 3) {
        this.drain(this.cfg.decay.missChain3);
        this._missChainCount = 0;
      }
    } else {
      this._missChainCount = 0;
    }
  }

  onEncourage() {
    const now = this.scene.time.now;
    if (now < this.encourageReadyAt) return false;
    this.encourageReadyAt = now + this.cfg.encourageCooldownMs;
    this.recover(this.cfg.recovery.encourage);
    EventBus.emit('encourage:done', { nextReadyAt: this.encourageReadyAt });
    return true;
  }

  encourageRemainingMs() {
    return Math.max(0, this.encourageReadyAt - this.scene.time.now);
  }

  isAwake() {
    return this.scene.time.now < this.awakeUntil;
  }

  getAtkMul() {
    if (this.isAwake()) return this.cfg.tiers[0].atkMul; // awake 보너스
    return this.tier.atkMul;
  }

  getCritMul() {
    if (this.isAwake()) return this.cfg.tiers[0].critMul;
    return this.tier.critMul;
  }

  getMissAdd() {
    return this.tier.missAdd;
  }

  _secondTick() {
    // 피로감
    if (this.value > 0) this.drain(this.cfg.decay.fatiguePerSec);
    // 패시브/장비 자동 회복
    const passiveRegen = this.ctx.getMentalRegenPerSec?.() ?? 0;
    if (passiveRegen > 0) this.recover(passiveRegen);
  }

  _triggerFlee() {
    // 잠시 후 도망 발생
    this.scene.cameras.main.flash(220, 200, 0, 0);
    this.scene.cameras.main.shake(400, 0.012);
    EventBus.emit('mental:flee', { stageBack: this.cfg.fleeStageBack });
    // 멘탈 회복하고 재시작
    this.scene.time.delayedCall(1500, () => {
      this._setValue(this.cfg.fleeMentalRecover);
    });
  }

  destroy() {
    if (this._secTimer) this._secTimer.remove();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
