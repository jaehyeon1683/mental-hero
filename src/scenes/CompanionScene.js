import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';

export default class CompanionScene extends Phaser.Scene {
  constructor() {
    super('CompanionScene');
  }

  init(data) {
    this.ctx = data?.ctx;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.def = this.cache.json.get('companions');

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x1f1530, 0.96).setStrokeStyle(2, 0x6c5b87).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.7, duration: 220 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 260, ease: 'Cubic.easeOut' });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '🧑‍🤝‍🧑 동료', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#a3e3a3', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.goldText = this.add.text(SCREEN.WIDTH / 2, 110, `보유 골드 ${BigNumber.format(this.ctx.save.wallet.gold)}`, {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#f1c40f'
    }).setOrigin(0.5).setDepth(52);

    this.list = this.add.container(0, 0).setDepth(52);

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    this._offs = [];
    this._offs.push(EventBus.on('gold:change', (p) => {
      this.goldText.setText(`보유 골드 ${BigNumber.format(p.cur)}`);
      this.refresh();
    }, this));

    this.refresh();
    this.events.once('shutdown', () => this._teardown());
    this.events.once('destroy', () => this._teardown());
  }

  refresh() {
    this.list.removeAll(true);
    const sys = this.scene.get('BattleScene').companion;
    const chapter = this.ctx.save.stage.chapter || 1;
    let y = 160;
    Object.values(this.def).forEach((def) => {
      const unlocked = chapter >= (def.unlockChapter || 1);
      const hired = this.ctx.save.companions.hired.includes(def.id);
      const lv = this.ctx.save.companions.levels[def.id] || 0;
      const dps = hired ? (def.baseDPS * Math.pow(def.perLevelMul || 1.1, lv - 1)) : def.baseDPS;

      this.list.add(this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 60, 0x281a3f, 0.9).setStrokeStyle(1, 0x4d3a6a));

      const titleColor = !unlocked ? '#666666' : (hired ? '#a3e3a3' : '#ffffff');
      this.list.add(this.add.text(35, y - 22, `${def.name}${hired ? ` Lv.${lv}` : ''}${!unlocked ? ` (챕터 ${def.unlockChapter} 해금)` : ''}`, {
        fontFamily: 'sans-serif', fontSize: '13px', color: titleColor
      }));

      const role = def.role === 'mental' ? '멘탈' : def.role === 'tank' ? '탱커' : def.role === 'heal' ? '힐' : '딜러';
      this.list.add(this.add.text(35, y - 4, `${role}  DPS ${dps.toFixed(1)}${def.mentalRegenPer10s ? `  멘탈+${def.mentalRegenPer10s}/10s` : ''}`, {
        fontFamily: 'sans-serif', fontSize: '10px', color: '#b0a8c0'
      }));

      if (!unlocked) { y += 68; return; }
      if (!hired) {
        this._addBtn(SCREEN.WIDTH - 70, y, `영입\n${BigNumber.format(def.hireCost)}G`,
          this.ctx.save.wallet.gold >= def.hireCost,
          () => sys.hire(def.id));
      } else {
        const cost = sys.levelCost(def.id);
        this._addBtn(SCREEN.WIDTH - 70, y, `+1\n${BigNumber.format(cost)}G`,
          this.ctx.save.wallet.gold >= cost,
          () => sys.levelUp(def.id));
      }
      y += 68;
    });
  }

  _addBtn(x, y, label, enabled, onTap) {
    const bg = this.add.rectangle(x, y, 60, 48, enabled ? 0x4d3a6a : 0x2c2238)
      .setStrokeStyle(1, enabled ? 0x9c87c4 : 0x4a3d5e)
      .setDepth(54);
    if (enabled) bg.setInteractive({ useHandCursor: true });
    const t = this.add.text(x, y, label, {
      fontFamily: 'sans-serif', fontSize: '10px',
      color: enabled ? '#ffffff' : '#777777', align: 'center'
    }).setOrigin(0.5).setDepth(55);
    if (enabled) {
      bg.on('pointerdown', () => {
        this.tweens.add({ targets: [bg, t], scale: { from: 0.92, to: 1 }, duration: 80 });
        onTap();
      });
    }
    this.list.add(bg);
    this.list.add(t);
  }

  _teardown() {
    this._offs?.forEach((f) => f && f());
    this._offs = [];
    if (this.list) this.list.destroy();
  }
}
