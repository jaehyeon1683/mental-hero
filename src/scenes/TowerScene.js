import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';
import { formatTime } from '../utils/format-helpers.js';

export default class TowerScene extends Phaser.Scene {
  constructor() {
    super('TowerScene');
  }

  init(data) {
    this.ctx = data?.ctx;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.tower = this.scene.get('BattleScene').tower;
    if (!this.tower) { this.scene.stop(); return; }

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x14182a, 0.96)
      .setStrokeStyle(2, 0x6cabe0).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.78, duration: 240 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 280 });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '🗼 용기의 탑', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#6cabe0', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.add.text(SCREEN.WIDTH / 2, 110, '5분 동안 얼마나 올라갈 수 있을까?', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#b0a8c0'
    }).setOrigin(0.5).setDepth(52);

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    // 오늘의 보스 진입 버튼 (좌측 상단)
    this.bossBtn = this.add.rectangle(60, 80, 100, 28, 0x5a1a1a)
      .setStrokeStyle(1, 0xff5252).setDepth(53)
      .setInteractive({ useHandCursor: true });
    this.bossBtnText = this.add.text(60, 80, '🐉 오늘의 보스', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#ff8c8c'
    }).setOrigin(0.5).setDepth(54);
    this.bossBtn.on('pointerdown', () => {
      this.scene.launch('DailyBossScene', { ctx: this.ctx });
    });

    // 통계
    const t = this.ctx.save.tower;
    this.add.text(SCREEN.WIDTH / 2, 140, `최고 기록: ${t.bestLayer || 0}층  /  도전 ${t.totalRuns || 0}회`, {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#dcd0ee'
    }).setOrigin(0.5).setDepth(52);

    // 예상 DPS
    const sim = this.tower.simulate();
    this.add.text(SCREEN.WIDTH / 2, 170, `예상 DPS ${BigNumber.format(Math.round(sim.dps))}  →  예상 도달 ${sim.layer}층`, {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#a3e3a3'
    }).setOrigin(0.5).setDepth(52);

    // 탑 ASCII 표시
    this.tower3D = this.add.rectangle(SCREEN.WIDTH / 2, 320, 80, 220, 0x2c2238)
      .setStrokeStyle(2, 0x6cabe0).setDepth(52);
    this.towerTop = this.add.text(SCREEN.WIDTH / 2, 220, '🗼', {
      fontFamily: 'sans-serif', fontSize: '40px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53);
    this.layerLabel = this.add.text(SCREEN.WIDTH / 2, 320, '?', {
      fontFamily: 'sans-serif', fontSize: '32px', color: '#ffd76b', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(53);

    // 결과 영역
    this.resultText = this.add.text(SCREEN.WIDTH / 2, 460, '', {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#dcd0ee', align: 'center'
    }).setOrigin(0.5).setDepth(52);

    // 버튼
    this.freeBtn = this._mkBtn(SCREEN.WIDTH / 2, 555, 230, 56, '', () => this._tryFree());
    this.extraBtn = this._mkBtn(SCREEN.WIDTH / 2, 625, 230, 56, '', () => this._tryExtra());

    this._refresh();
    this._refreshTimer = this.time.addEvent({
      delay: 1000, loop: true, callback: () => this._refresh()
    });

    this.events.once('shutdown', () => this._teardown());
  }

  _mkBtn(x, y, w, h, label, onTap) {
    const bg = this.add.rectangle(x, y, w, h, 0x4d3a6a)
      .setStrokeStyle(2, 0x9c87c4).setDepth(53)
      .setInteractive({ useHandCursor: true });
    const t = this.add.text(x, y, label, {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(54);
    bg.on('pointerdown', () => {
      this.tweens.add({ targets: [bg, t], scale: { from: 0.94, to: 1 }, duration: 100 });
      onTap();
    });
    return { bg, text: t };
  }

  _refresh() {
    if (!this.freeBtn || !this.freeBtn.bg.scene) return;
    if (this.tower.canRunFree()) {
      this.freeBtn.bg.fillColor = 0x2d8c3a;
      this.freeBtn.bg.setStrokeStyle(2, 0x6fcf6f);
      this.freeBtn.text.setText('🗼 무료 도전 (1회)');
    } else {
      const remain = this.tower.freeRemainingMs();
      this.freeBtn.bg.fillColor = 0x3a3046;
      this.freeBtn.bg.setStrokeStyle(2, 0x666666);
      this.freeBtn.text.setText(`다음 무료까지 ${formatTime(Math.ceil(remain / 1000))}`);
    }

    const left = this.tower.extraLeft();
    const cost = this.tower.def.config.extraEntryCost || 5;
    const cry = this.ctx.save.wallet.crystals || 0;
    if (left > 0 && cry >= cost) {
      this.extraBtn.bg.fillColor = 0xb38a00;
      this.extraBtn.bg.setStrokeStyle(2, 0xffd76b);
      this.extraBtn.text.setText(`💎${cost} 추가 도전 (${left}회 남음)`);
    } else if (left > 0) {
      this.extraBtn.bg.fillColor = 0x3a3046;
      this.extraBtn.bg.setStrokeStyle(2, 0x666666);
      this.extraBtn.text.setText(`결정 부족 (필요 ${cost})`);
    } else {
      this.extraBtn.bg.fillColor = 0x3a3046;
      this.extraBtn.bg.setStrokeStyle(2, 0x666666);
      this.extraBtn.text.setText('내일 다시');
    }
  }

  _tryFree() {
    const r = this.tower.runFree();
    if (!r) return;
    this._showRun(r);
  }

  _tryExtra() {
    const r = this.tower.runExtra();
    if (!r) return;
    this._showRun(r);
  }

  // 진행 애니메이션 후 결과
  _showRun(result) {
    const target = result.layer;
    let cur = 0;
    this.layerLabel.setText('0');
    this.resultText.setText('도전 중...');

    // tower3D 위로 부유
    this.tweens.add({
      targets: this.towerTop,
      y: this.towerTop.y - 6,
      duration: 240,
      yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const stepMs = Math.max(20, Math.min(80, Math.floor(2400 / Math.max(1, target))));
    this._runTick = this.time.addEvent({
      delay: stepMs, repeat: target - 1,
      callback: () => {
        if (!this.layerLabel || !this.layerLabel.scene) return;
        cur++;
        this.layerLabel.setText(`${cur}층`);
        this.tweens.add({
          targets: this.layerLabel,
          scale: { from: 1.2, to: 1 },
          duration: stepMs / 2
        });
      },
      callbackScope: this
    });

    this._runDone = this.time.delayedCall(stepMs * target + 400, () => {
      if (!this.resultText || !this.resultText.scene) return;
      const parts = [`도달 ${target}층`];
      if (result.crystals) parts.push(`+${result.crystals}💎`);
      if (result.gold) parts.push(`+${BigNumber.format(result.gold)} G`);
      this.resultText.setText(parts.join('   '));
      if (this.cameras && this.cameras.main) {
        this.cameras.main.flash(180, 100, 200, 255);
      }
      this._refresh();
    });
  }

  _teardown() {
    if (this._refreshTimer) this._refreshTimer.remove();
    if (this._runTick) this._runTick.remove();
    if (this._runDone) this._runDone.remove();
  }
}
