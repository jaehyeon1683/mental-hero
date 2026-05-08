import EventBus from '../managers/EventBus.js';

// 자동 강화 — 골드가 충분하면 가장 효율 좋은 강화를 자동 시도
// 방치 RPG의 핵심 시스템: 사용자가 마을 안 가도 캐릭터가 자라남
//
// 우선순위 (효율순):
//   1. 보유 무기 중 강화 가능 + 가장 싼 거
//   2. upgrades.json 항목 중 가장 싼 거
//   3. 영입된 동료 중 가장 싼 레벨업
//   4. 새 무기 구매 (티어 진화 후 진입)
export default class AutoUpgradeSystem {
  constructor(scene, ctx, growth, companion) {
    this.scene = scene;
    this.ctx = ctx;
    this.growth = growth;
    this.companion = companion;
    if (!ctx.save.autoUpgrade) ctx.save.autoUpgrade = { enabled: false, intervalMs: 4000, target: 'cheapest' };
    this.cfg = ctx.save.autoUpgrade;
    this._timer = null;
    this._offs = [];
    this._offs.push(EventBus.on('autoUpgrade:toggle', (p) => this.setEnabled(!!p.enabled), this));
    if (this.cfg.enabled) this._start();
  }

  setEnabled(enabled) {
    this.cfg.enabled = enabled;
    if (enabled) this._start();
    else this._stop();
    EventBus.emit('autoUpgrade:state', { enabled });
  }

  _start() {
    if (this._timer) return;
    const baseInterval = this.cfg.intervalMs || 4000;
    // 환생 퍼크로 인터벌 단축
    const battleScene = this.scene;
    const reduce = battleScene?.rebirth?.getAutoUpgradeReduce?.() || 0;
    const interval = Math.max(500, baseInterval - reduce);
    this._timer = this.scene.time.addEvent({
      delay: interval,
      loop: true,
      callback: () => this._tryUpgrade()
    });
  }

  _stop() {
    if (this._timer) { this._timer.remove(); this._timer = null; }
  }

  _tryUpgrade() {
    try {
      const gold = this.ctx.save.wallet?.gold || 0;
      if (gold <= 0) return;

      const candidates = this._collectCandidates();
      if (!candidates.length) return;

      // 가장 싼 후보부터 시도. cost가 Infinity/NaN인 후보는 사전 필터링.
      const valid = candidates.filter((c) => Number.isFinite(c.cost) && c.cost > 0);
      valid.sort((a, b) => a.cost - b.cost);
      for (const c of valid) {
        if (gold < c.cost) continue;
        const ok = c.run();
        if (ok) {
          EventBus.emit('autoUpgrade:applied', { kind: c.kind, id: c.id, cost: c.cost });
          return;
        }
      }
    } catch (e) {
      // 단일 tick 실패가 timer를 죽이면 자동 강화 영구 정지 → catch로 격리
      console.error('[AutoUpgrade] tick error', e);
    }
  }

  _collectCandidates() {
    const list = [];
    const sa = this.ctx.save;

    // 1. 보유 무기 강화
    for (const id of (sa.weapons.owned || [])) {
      const cost = this.growth.weaponUpgradeCost(id);
      if (Number.isFinite(cost)) {
        list.push({ kind: 'weapon', id, cost, run: () => this.growth.upgradeWeapon(id) });
      }
    }

    // 2. 업그레이드
    const upgradesDef = this.scene.cache.json.get('upgrades');
    for (const id of Object.keys(upgradesDef)) {
      const cost = this.growth.upgradeCost(id);
      if (Number.isFinite(cost)) {
        list.push({ kind: 'upgrade', id, cost, run: () => this.growth.buyUpgrade(id) });
      }
    }

    // 3. 영입된 동료 레벨업
    if (this.companion) {
      for (const id of (sa.companions.hired || [])) {
        const cost = this.companion.levelCost(id);
        if (Number.isFinite(cost)) {
          list.push({ kind: 'companion', id, cost, run: () => this.companion.levelUp(id) });
        }
      }
    }

    // 4. 새 무기 구매 (현재 무기보다 한 티어 위)
    const weaponsDef = this.scene.cache.json.get('weapons');
    const eq = sa.weapons.equipped;
    const next = weaponsDef[eq]?.next;
    if (next && weaponsDef[next] && !sa.weapons.owned.includes(next)) {
      const cost = weaponsDef[next].buyCost;
      list.push({
        kind: 'weapon-buy', id: next, cost,
        run: () => this.growth.buyWeapon(next) && this.growth.equipWeapon(next)
      });
    }

    return list;
  }

  destroy() {
    this._stop();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
