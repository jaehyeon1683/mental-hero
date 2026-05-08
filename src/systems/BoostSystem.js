import EventBus from '../managers/EventBus.js';

// 빨리감기/광고 부스트 — 30초 동안 골드+데미지×2, 자동강화×2 속도
// 토스 광고 SDK 통합 전 placeholder. 광고 시청 1회 사용 가정.
const DURATION_MS = 50000;
const COOLDOWN_MS = 3.5 * 60 * 1000; // 3.5분 쿨다운

export default class BoostSystem {
  constructor(scene, ctx, clickSys, autoUpgrade) {
    this.scene = scene;
    this.ctx = ctx;
    this.clickSys = clickSys;
    this.autoUpgrade = autoUpgrade;
    if (!ctx.save.boost) ctx.save.boost = { lastUsed: 0 };
    this.activeUntil = 0;
    this._origAutoInterval = null;
  }

  isActive() {
    return this.scene.time.now < this.activeUntil;
  }

  cooldownReady() {
    const last = this.ctx.save.boost.lastUsed || 0;
    const now = Date.now();
    // 사용자 시계 변경(과거로) 시 음수 elapsed → 즉시 ready 처리 (cooldown 비정상 잠김 방지)
    const elapsed = now - last;
    if (elapsed < 0) return true;
    return elapsed >= COOLDOWN_MS;
  }

  cooldownRemainingMs() {
    const last = this.ctx.save.boost.lastUsed || 0;
    const elapsed = Date.now() - last;
    if (elapsed < 0) return 0; // 시계 역행 가드
    return Math.max(0, COOLDOWN_MS - elapsed);
  }

  activate() {
    if (this.isActive()) return false;
    if (!this.cooldownReady()) return false;

    this.activeUntil = this.scene.time.now + DURATION_MS;
    this.ctx.save.boost.lastUsed = Date.now();

    // ClickSystem 버프 (탭 데미지 ×2)
    if (this.clickSys?.addBuff) this.clickSys.addBuff(2, DURATION_MS);

    // AutoUpgrade 속도 2배 (interval 절반)
    if (this.autoUpgrade?.cfg) {
      this._origAutoInterval = this.autoUpgrade.cfg.intervalMs;
      this.autoUpgrade.cfg.intervalMs = Math.max(500, Math.floor(this._origAutoInterval / 2));
      // 재시작으로 새 interval 적용
      if (this.autoUpgrade.cfg.enabled) {
        this.autoUpgrade._stop();
        this.autoUpgrade._start();
      }
    }

    EventBus.emit('boost:activated', { durationMs: DURATION_MS });

    // 종료 타이머
    this.scene.time.delayedCall(DURATION_MS, () => this._end());
    return true;
  }

  _end() {
    this.activeUntil = 0;
    if (this.autoUpgrade?.cfg && this._origAutoInterval !== null) {
      this.autoUpgrade.cfg.intervalMs = this._origAutoInterval;
      if (this.autoUpgrade.cfg.enabled) {
        this.autoUpgrade._stop();
        this.autoUpgrade._start();
      }
      this._origAutoInterval = null;
    }
    EventBus.emit('boost:ended', {});
  }

  // 부스트 중 골드/EXP 보너스 (GrowthSystem이 호출)
  bonusMul() {
    return this.isActive() ? 2 : 1;
  }

  destroy() {
    // 부스트 종료 delayedCall이 fire되기 전 씬이 종료될 수 있음 → autoUpgrade.cfg.intervalMs가
    // 절반 상태로 남으면 다음 BattleScene이 비정상으로 빠른 인터벌로 시작.
    // 강제 복원 보장.
    if (this._origAutoInterval !== null && this.autoUpgrade?.cfg) {
      this.autoUpgrade.cfg.intervalMs = this._origAutoInterval;
      this._origAutoInterval = null;
    }
    this.activeUntil = 0;
  }
}
