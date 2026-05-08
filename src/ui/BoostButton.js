import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

// 부스트 진입 버튼 (AutoUpgradeToggle 왼쪽). 3 상태: 대기 / 활성 / 쿨다운
const X = SCREEN.WIDTH - 70;
const Y = 158;
const R = 18;

export default class BoostButton {
  constructor(scene, ctx, boostSystem) {
    this.scene = scene;
    this.ctx = ctx;
    this.boost = boostSystem;

    this.bg = scene.add.circle(X, Y, R, 0xff8c42)
      .setStrokeStyle(2, 0xc56828)
      .setDepth(35)
      .setInteractive({ useHandCursor: true });

    this.icon = scene.add.text(X, Y, '⚡', {
      fontFamily: 'sans-serif', fontSize: '17px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(36);

    this.label = scene.add.text(X, Y + 22, 'BOOST', {
      fontFamily: 'sans-serif', fontSize: '9px', color: '#ffd76b'
    }).setOrigin(0.5).setDepth(36);

    this.cdArc = scene.add.graphics().setDepth(37);

    // 활성 중 상단 가로 띠
    this.activeBar = scene.add.rectangle(SCREEN.WIDTH / 2, 156, SCREEN.WIDTH - 200, 18, 0xff8c42, 0)
      .setStrokeStyle(1, 0xffd76b, 0)
      .setDepth(34);
    this.activeText = scene.add.text(SCREEN.WIDTH / 2, 156, '', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(35).setAlpha(0);

    this.bg.on('pointerdown', () => this.onTap());

    this._tickTimer = scene.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => this.redraw()
    });
  }

  onTap() {
    if (this.boost.isActive()) {
      // 진동 피드백 — 이미 활성이라 무시
      this.scene.tweens.add({
        targets: [this.bg, this.icon],
        x: { from: X - 2, to: X + 2 }, duration: 60, yoyo: true, repeat: 2,
        onComplete: () => { this.bg.x = X; this.icon.x = X; }
      });
      return;
    }
    if (!this.boost.cooldownReady()) {
      this.scene.tweens.add({
        targets: [this.bg, this.icon],
        x: { from: X - 2, to: X + 2 }, duration: 60, yoyo: true, repeat: 2,
        onComplete: () => { this.bg.x = X; this.icon.x = X; }
      });
      EventBus.emit('dialogue:line', {
        text: `부스트 쿨다운 중...\n${Math.ceil(this.boost.cooldownRemainingMs() / 1000)}초 남음`,
        mood: 'normal', durationMs: 1200
      });
      return;
    }
    this.boost.activate();
    this.scene.tweens.add({
      targets: [this.bg, this.icon],
      scale: { from: 1.3, to: 1 },
      duration: 220
    });
  }

  redraw() {
    // 씬 종료 직후 timer 1회 더 도착할 가능성 가드
    if (!this.bg || !this.bg.scene || !this.cdArc || !this.cdArc.scene) return;
    this.cdArc.clear();
    if (this.boost.isActive()) {
      // 활성 상태
      this.bg.fillColor = 0xff5252;
      this.bg.setStrokeStyle(2, 0xffd76b);
      this.icon.setAlpha(1);
      const remain = Math.max(0, this.boost.activeUntil - this.scene.time.now);
      this.label.setText(`${Math.ceil(remain / 1000)}s`);
      this.label.setColor('#ffeb3b');

      // 상단 띠 표시
      this.activeBar.fillAlpha = 0.55;
      this.activeBar.strokeAlpha = 0.9;
      this.activeText.setAlpha(1);
      this.activeText.setText(`⚡ 부스트 활성: ${Math.ceil(remain / 1000)}s 남음`);
    } else if (!this.boost.cooldownReady()) {
      // 쿨다운
      this.bg.fillColor = 0x66505a;
      this.bg.setStrokeStyle(2, 0x9c8a8a);
      this.icon.setAlpha(0.5);
      const remainMs = this.boost.cooldownRemainingMs();
      this.label.setText(`${Math.ceil(remainMs / 1000)}s`);
      this.label.setColor('#888888');

      // 쿨다운 부채꼴
      const ratio = remainMs / (3.5 * 60 * 1000);
      this.cdArc.fillStyle(0x000000, 0.55);
      this.cdArc.beginPath();
      this.cdArc.moveTo(X, Y);
      this.cdArc.arc(X, Y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio, false);
      this.cdArc.closePath();
      this.cdArc.fillPath();

      // 상단 띠 숨김
      this.activeBar.fillAlpha = 0;
      this.activeBar.strokeAlpha = 0;
      this.activeText.setAlpha(0);
    } else {
      // 대기
      this.bg.fillColor = 0xff8c42;
      this.bg.setStrokeStyle(2, 0xc56828);
      this.icon.setAlpha(1);
      this.label.setText('BOOST');
      this.label.setColor('#ffd76b');
      this.activeBar.fillAlpha = 0;
      this.activeBar.strokeAlpha = 0;
      this.activeText.setAlpha(0);
    }
  }

  destroy() {
    if (this._tickTimer) this._tickTimer.remove();
    [this.bg, this.icon, this.label, this.cdArc, this.activeBar, this.activeText].forEach((o) => o && o.destroy());
  }
}
