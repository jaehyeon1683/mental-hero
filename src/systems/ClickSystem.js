import EventBus from '../managers/EventBus.js';
import { chance } from '../utils/math-helpers.js';

// 탭 입력을 데미지로 변환. GrowthSystem/MentalSystem에서 modifier를 합산받음.
export default class ClickSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this._offs = [];
    this._buffs = []; // { mul, ms } 형태
    this._buffTimer = scene.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => this._tickBuffs(100)
    });
  }

  // 외부 일시 버프 (스킬/부스트 등)
  addBuff(mul, ms) {
    if (!Number.isFinite(mul) || mul <= 0) return;
    if (!Number.isFinite(ms) || ms <= 0) return;
    this._buffs.push({ mul, ms });
  }

  _tickBuffs(dt) {
    for (const b of this._buffs) b.ms -= dt;
    this._buffs = this._buffs.filter((b) => b.ms > 0);
  }

  _bufMul() {
    let m = 1;
    for (const b of this._buffs) m *= b.mul;
    return m;
  }

  computeTapDmg() {
    const c = this.ctx;
    const base = c.getTapBaseDmg();
    const mentalAtkMul = c.getMentalAtkMul();
    const mentalCritMul = c.getMentalCritMul();
    const equipAtk = c.getEquipAtkBonus();
    const rebirthAtk = c.getRebirthAtkMul();
    const missAdd = c.getMentalMissAdd();
    const critRate = c.getCritRate();
    const critMul = c.getCritMul() * mentalCritMul;
    const buffMul = this._bufMul();

    // 미스 체크
    if (chance(missAdd)) {
      return { dmg: 0, miss: true, crit: false };
    }

    // 데미지 계산
    let dmg = base * mentalAtkMul * (1 + equipAtk) * rebirthAtk * buffMul;
    const isCrit = chance(critRate);
    if (isCrit) dmg *= critMul;

    return { dmg: Math.max(1, Math.round(dmg)), miss: false, crit: isCrit };
  }

  handleTap(x, y) {
    const r = this.computeTapDmg();
    EventBus.emit('hero:tapDamage', { ...r, x, y });
    return r;
  }

  destroy() {
    if (this._buffTimer) this._buffTimer.remove();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
