import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';

export default class RebirthScene extends Phaser.Scene {
  constructor() {
    super('RebirthScene');
  }

  init(data) {
    this.ctx = data?.ctx;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.dialogues = this.cache.json.get('dialogues');

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x1a0f2a, 0.96).setStrokeStyle(2, 0xb085f5).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.78, duration: 240 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 280, ease: 'Cubic.easeOut' });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '✨ 환생', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#e0a3ff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    const sys = this.scene.get('BattleScene').rebirth;
    const exp = sys.expectedCrystals();

    this.crystalsText = this.add.text(SCREEN.WIDTH / 2, 110, `보유 결정 ${this.ctx.save.wallet.crystals || 0}  /  환생 시 +${exp}`, {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#cda4ff'
    }).setOrigin(0.5).setDepth(52);

    this.countText = this.add.text(SCREEN.WIDTH / 2, 130, `환생 ${this.ctx.save.rebirthCount || 0}회`, {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#b0a8c0'
    }).setOrigin(0.5).setDepth(52);

    this.list = this.add.container(0, 0).setDepth(52);

    // 환생 버튼
    this.rebirthBtnBg = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT - 100, 220, 50, sys.canRebirth() ? 0x6a3d9c : 0x342044)
      .setStrokeStyle(2, 0xb085f5).setDepth(53);
    this.rebirthBtn = this.add.text(SCREEN.WIDTH / 2, SCREEN.HEIGHT - 100, sys.canRebirth() ? '환생하기' : '챕터 30 이상 필요', {
      fontFamily: 'sans-serif', fontSize: '15px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(54);

    if (sys.canRebirth()) {
      this.rebirthBtnBg.setInteractive({ useHandCursor: true });
      this.rebirthBtnBg.on('pointerdown', () => {
        sys.doRebirth();
        const count = this.ctx.save.rebirthCount;
        const lineKey = String(count >= 10 ? 10 : count >= 5 ? 5 : count >= 3 ? 3 : count >= 1 ? 1 : 0);
        const line = this.dialogues.rebirth[lineKey];
        if (line) {
          EventBus.emit('dialogue:line', { text: line, mood: 'awake', durationMs: 2200 });
        }
        this.scene.stop();
      });
    }

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    this._offs = [];
    this._offs.push(EventBus.on('rebirth:perkBuy', () => this.refresh(), this));

    this.refresh();
    this.events.once('shutdown', () => this._teardown());
    this.events.once('destroy', () => this._teardown());
  }

  refresh() {
    this.list.removeAll(true);
    const sys = this.scene.get('BattleScene').rebirth;
    const perks = sys.perks();
    const cry = this.ctx.save.wallet.crystals || 0;
    let y = 170;
    Object.values(perks).forEach((p) => {
      const lv = sys.perkLevel(p.id);
      const cost = sys.perkCost(p.id);

      this.list.add(this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 56, 0x2a1a44, 0.9).setStrokeStyle(1, 0x6c5b87));
      this.list.add(this.add.text(35, y - 18, `${p.name}  Lv.${lv}/${p.maxLevel}`, {
        fontFamily: 'sans-serif', fontSize: '13px', color: '#ffffff'
      }));
      this.list.add(this.add.text(35, y - 2, p.description, {
        fontFamily: 'sans-serif', fontSize: '10px', color: '#cda4ff'
      }));

      const enabled = cost !== Infinity && cry >= cost;
      const bg = this.add.rectangle(SCREEN.WIDTH - 70, y, 60, 44, enabled ? 0x4d3a6a : 0x2c2238)
        .setStrokeStyle(1, enabled ? 0x9c87c4 : 0x4a3d5e).setDepth(54);
      if (enabled) bg.setInteractive({ useHandCursor: true });
      const t = this.add.text(SCREEN.WIDTH - 70, y, `+1\n${cost === Infinity ? 'MAX' : cost + '결정'}`, {
        fontFamily: 'sans-serif', fontSize: '10px',
        color: enabled ? '#ffffff' : '#777777', align: 'center'
      }).setOrigin(0.5).setDepth(55);
      if (enabled) {
        bg.on('pointerdown', () => sys.buyPerk(p.id));
      }
      this.list.add(bg);
      this.list.add(t);
      y += 64;
    });
    this.crystalsText.setText(`보유 결정 ${cry}  /  환생 시 +${sys.expectedCrystals()}`);
  }

  _teardown() {
    this._offs?.forEach((f) => f && f());
    this._offs = [];
    if (this.list) this.list.destroy();
  }
}
