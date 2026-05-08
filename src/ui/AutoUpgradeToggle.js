import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

// 자동 강화 토글 버튼 (우측 상단). 누르면 on/off
export default class AutoUpgradeToggle {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.enabled = !!ctx.save.autoUpgrade?.enabled;

    const x = SCREEN.WIDTH - 30;
    const y = 158;

    this.bg = scene.add.circle(x, y, 18, this.enabled ? 0x4caf50 : 0x4d3a6a)
      .setStrokeStyle(2, this.enabled ? 0x6fcf6f : 0x9c87c4)
      .setDepth(35)
      .setInteractive({ useHandCursor: true });

    this.icon = scene.add.text(x, y, '⚙', {
      fontFamily: 'sans-serif', fontSize: '17px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(36);

    this.label = scene.add.text(x, y + 22, this.enabled ? 'AUTO ON' : 'AUTO OFF', {
      fontFamily: 'sans-serif', fontSize: '9px',
      color: this.enabled ? '#a3e3a3' : '#888899'
    }).setOrigin(0.5).setDepth(36);

    this.bg.on('pointerdown', () => this.toggle());

    this._offs = [];
    this._offs.push(EventBus.on('autoUpgrade:state', (p) => this._sync(p.enabled), this));
    this._offs.push(EventBus.on('autoUpgrade:applied', (p) => this._pulse(p), this));
  }

  toggle() {
    const next = !this.enabled;
    EventBus.emit('autoUpgrade:toggle', { enabled: next });
  }

  _sync(enabled) {
    this.enabled = !!enabled;
    this.bg.fillColor = this.enabled ? 0x4caf50 : 0x4d3a6a;
    this.bg.setStrokeStyle(2, this.enabled ? 0x6fcf6f : 0x9c87c4);
    this.label.setText(this.enabled ? 'AUTO ON' : 'AUTO OFF');
    this.label.setColor(this.enabled ? '#a3e3a3' : '#888899');
    this.scene.tweens.add({
      targets: [this.bg, this.icon],
      scale: { from: 1.25, to: 1 },
      duration: 200
    });
  }

  _pulse(p) {
    // 자동 강화 발생 시 짧은 +/플래시
    if (!this.bg || !this.bg.scene) return;
    this.scene.tweens.add({
      targets: this.bg,
      strokeAlpha: { from: 1, to: 0.3 },
      duration: 180,
      yoyo: true
    });
    // 화면 우측 위 작은 플로팅 텍스트 — 어떤 항목 강화됐는지
    const plus = this.scene.add.text(this.bg.x - 30, this.bg.y, this._labelOf(p), {
      fontFamily: 'sans-serif', fontSize: '10px', color: '#a3e3a3',
      stroke: '#000000', strokeThickness: 2
    }).setOrigin(1, 0.5).setDepth(38);
    this.scene.tweens.add({
      targets: plus,
      x: plus.x - 14,
      alpha: 0,
      duration: 700,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (plus && plus.scene) plus.destroy();
      }
    });
  }

  _labelOf(p) {
    if (p.kind === 'weapon') return '+ 무기';
    if (p.kind === 'weapon-buy') return '+ 새 무기!';
    if (p.kind === 'upgrade') return '+ 훈련';
    if (p.kind === 'companion') return '+ 동료';
    return '+ 강화';
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
    this.bg.destroy(); this.icon.destroy(); this.label.destroy();
  }
}
