import { POS } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import { pickRandom } from '../utils/format-helpers.js';

// 용사 옆 격려(♥) 버튼 — 쿨다운 부채꼴
export default class EncourageButton {
  constructor(scene, mentalSystem) {
    this.scene = scene;
    this.mental = mentalSystem;
    this.dialogues = scene.cache.json.get('dialogues');

    const x = POS.HERO_X - 60;
    const y = POS.HERO_Y - 60;

    this.bg = scene.add.circle(x, y, 24, 0xff6b8a)
      .setStrokeStyle(2, 0xaa3a4f)
      .setDepth(35)
      .setInteractive({ useHandCursor: true });

    this.icon = scene.add.text(x, y, '♥', {
      fontFamily: 'sans-serif',
      fontSize: '20px',
      color: '#ffffff'
    }).setOrigin(0.5).setDepth(36);

    this.cooldownArc = scene.add.graphics().setDepth(37);

    this.bg.on('pointerdown', () => this.onTap());
    this._tickTimer = scene.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => this.redraw()
    });
  }

  onTap() {
    if (this.mental.encourageRemainingMs() > 0) {
      // 흔들기로 비활성 표시
      this.scene.tweens.add({
        targets: [this.bg, this.icon],
        x: { from: this.bg.x - 3, to: this.bg.x + 3 },
        duration: 60,
        yoyo: true,
        repeat: 2,
        onComplete: () => { this.bg.x = this.bg.x; }
      });
      return;
    }
    EventBus.emit('encourage:tap', {});
    // 격려 대사 emit
    EventBus.emit('dialogue:line', {
      text: pickRandom(this.dialogues.encourage),
      mood: 'awake',
      durationMs: 1500
    });
    this.scene.tweens.add({
      targets: [this.bg, this.icon],
      scale: { from: 1.3, to: 1 },
      duration: 200
    });
  }

  redraw() {
    const remain = this.mental.encourageRemainingMs();
    const total = this.mental.cfg.encourageCooldownMs;
    this.cooldownArc.clear();
    if (remain <= 0) {
      this.bg.fillColor = 0xff6b8a;
      this.icon.setAlpha(1);
      // ready 전환 시 한 번만 펄스 (이전 프레임 cooldown 중이었다면)
      if (this._wasCooldown) {
        this._wasCooldown = false;
        this.scene.tweens.add({
          targets: [this.bg, this.icon],
          scale: { from: 1, to: 1.18 },
          yoyo: true,
          duration: 180,
          ease: 'Cubic.easeOut'
        });
      }
      return;
    }
    this._wasCooldown = true;
    const ratio = remain / total;
    this.bg.fillColor = 0x66505a;
    this.icon.setAlpha(0.5);
    this.cooldownArc.fillStyle(0x000000, 0.55);
    this.cooldownArc.beginPath();
    this.cooldownArc.moveTo(this.bg.x, this.bg.y);
    this.cooldownArc.arc(this.bg.x, this.bg.y, 24, -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * ratio, false);
    this.cooldownArc.closePath();
    this.cooldownArc.fillPath();
  }

  destroy() {
    if (this._tickTimer) this._tickTimer.remove();
    this.bg.destroy();
    this.icon.destroy();
    this.cooldownArc.destroy();
  }
}
