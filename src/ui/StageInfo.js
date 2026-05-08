import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

// 우측 하단 진입 패널 — 마을/동료/통계/가챠/환생 + 각각 알림 점

// 우측 하단의 마을/동료/환생 진입 미니 패널
export default class StageInfo {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.buttons = [];
    this._offs = [];
    this.build();
    this._offs.push(EventBus.on('stage:next', () => this.refresh(), this));
    this._offs.push(EventBus.on('rebirth:done', () => this.refresh(), this));
  }

  build() {
    this.clear();
    const x = SCREEN.WIDTH - 70;
    let y = SCREEN.HEIGHT - 280;

    this._village = this._addButton('마을', x, y, '#ffd76b', () => this.scene.scene.launch('VillageScene', { ctx: this.ctx }));
    y += 32;
    this._companion = this._addButton('동료', x, y, '#a3e3a3', () => this.scene.scene.launch('CompanionScene', { ctx: this.ctx }));
    y += 32;
    this._achievements = this._addButton('통계', x, y, '#ffd76b', () => this.scene.scene.launch('AchievementsScene', { ctx: this.ctx }));
    y += 32;
    this._gacha = this._addButton('가챠', x, y, '#cda4ff', () => this.scene.scene.launch('GachaScene', { ctx: this.ctx }));
    y += 32;
    this._shop = this._addButton('상점', x, y, '#cda4ff', () => this.scene.scene.launch('ShopScene', { ctx: this.ctx }));
    y += 32;
    this._tower = this._addButton('탑', x, y, '#6cabe0', () => this.scene.scene.launch('TowerScene', { ctx: this.ctx }));
    y += 32;
    this._codex = this._addButton('도감', x, y, '#a8e0ff', () => this.scene.scene.launch('CodexScene', { ctx: this.ctx }));

    const best = this.ctx.save.stage.bestStage || 1;
    if (best >= 30) {
      y += 32;
      this._rebirth = this._addButton('환생', x, y, '#e0a3ff', () => this.scene.scene.launch('RebirthScene', { ctx: this.ctx }));
    }

    // 알림 점 1초마다 갱신
    this._notifyTimer = this.scene.time.addEvent({
      delay: 1000, loop: true,
      callback: () => this._refreshDots()
    });
    this._refreshDots();
  }

  _refreshDots() {
    if (!this.scene || !this.scene.scene) return;
    const battle = this.scene.scene.get('BattleScene');
    if (!battle) return;
    // 가챠 무료
    const gacha = battle.gacha;
    if (gacha && this._gacha && this._gacha.bg && this._gacha.bg.scene) {
      this._setDot(this._gacha, gacha.canRollFree());
    }
    // 환생 가능
    const rebirth = battle.rebirth;
    if (rebirth && this._rebirth && this._rebirth.bg && this._rebirth.bg.scene) {
      this._setDot(this._rebirth, rebirth.canRebirth());
    }
    // 상점 — 가장 싼 아이템 살 수 있을 때 (3💎 mental_potion 기준)
    if (this._shop && this._shop.bg && this._shop.bg.scene) {
      const cry = this.ctx.save.wallet.crystals || 0;
      this._setDot(this._shop, cry >= 3);
    }
    // 탑 — 무료 가능 또는 일일 보스 도전 가능
    if (this._tower && this._tower.bg && this._tower.bg.scene) {
      const towerCan = battle.tower?.canRunFree() || battle.dailyBoss?.canChallenge();
      this._setDot(this._tower, !!towerCan);
    }
  }

  _setDot(btn, on) {
    if (!btn) return;
    if (on && !btn.dot) {
      btn.dot = this.scene.add.circle(btn.bg.x + 26, btn.bg.y - 9, 4, 0xff5252)
        .setStrokeStyle(1, 0xffffff).setDepth(36);
    } else if (!on && btn.dot) {
      btn.dot.destroy();
      btn.dot = null;
    }
  }

  _addButton(label, x, y, color, onTap) {
    const bg = this.scene.add.rectangle(x, y, 60, 26, 0x2a1d40)
      .setStrokeStyle(1, 0x6c5b87)
      .setDepth(35)
      .setInteractive({ useHandCursor: true });
    const t = this.scene.add.text(x, y, label, {
      fontFamily: 'sans-serif', fontSize: '12px', color
    }).setOrigin(0.5).setDepth(36);
    bg.on('pointerdown', () => {
      this.scene.tweens.add({
        targets: [bg, t],
        scale: { from: 0.92, to: 1 },
        duration: 100
      });
      onTap && onTap();
    });
    this.buttons.push(bg, t);
    return { bg, text: t, dot: null };
  }

  refresh() { this.build(); }

  clear() {
    this.buttons.forEach((b) => b && b.destroy && b.destroy());
    this.buttons = [];
    [this._village, this._companion, this._achievements, this._gacha, this._shop, this._tower, this._codex, this._rebirth].forEach((b) => {
      if (b && b.dot) b.dot.destroy();
    });
    this._village = this._companion = this._achievements = this._gacha = this._shop = this._tower = this._codex = this._rebirth = null;
    if (this._notifyTimer) { this._notifyTimer.remove(); this._notifyTimer = null; }
  }

  destroy() {
    this.clear();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
