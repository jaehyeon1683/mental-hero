import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';

export default class ShopScene extends Phaser.Scene {
  constructor() {
    super('ShopScene');
  }

  init(data) {
    this.ctx = data?.ctx;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.shop = this.scene.get('BattleScene').shop;
    if (!this.shop) { this.scene.stop(); return; }

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x1f1530, 0.96)
      .setStrokeStyle(2, 0xb085f5).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.7, duration: 220 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 260 });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '💎 결정 상점', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#cda4ff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.crystalText = this.add.text(SCREEN.WIDTH / 2, 110, '', {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#cda4ff'
    }).setOrigin(0.5).setDepth(52);

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    this.list = this.add.container(0, 0).setDepth(52);

    this._offs = [];
    this._offs.push(EventBus.on('crystals:change', () => this._render(), this));
    this._offs.push(EventBus.on('shop:bought', (p) => this._showResult(p), this));

    this._render();
    this.events.once('shutdown', () => this._teardown());
  }

  _render() {
    if (!this.list || !this.list.scene) return;
    this.list.removeAll(true);
    const cry = this.ctx.save.wallet.crystals || 0;
    this.crystalText.setText(`보유 결정 ${cry}💎`);

    let y = 150;
    for (const item of this.shop.def) {
      const can = cry >= item.cost;
      const rem = this.shop.remainingDaily(item.id);
      const disabled = !can || rem === 0;

      this.list.add(this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 64,
        disabled ? 0x18112a : 0x281a3f, 0.92)
        .setStrokeStyle(1, disabled ? 0x3a2e55 : 0x6c5b87));

      this.list.add(this.add.text(40, y - 22, `${item.icon || ''} ${item.name}`, {
        fontFamily: 'sans-serif', fontSize: '13px',
        color: disabled ? '#888888' : '#ffffff', fontStyle: 'bold'
      }));

      this.list.add(this.add.text(40, y - 6, item.description, {
        fontFamily: 'sans-serif', fontSize: '10px', color: disabled ? '#666666' : '#dcd0ee'
      }));

      if (item.limitPerDay) {
        this.list.add(this.add.text(40, y + 12, `오늘 ${item.limitPerDay - rem}/${item.limitPerDay}`, {
          fontFamily: 'sans-serif', fontSize: '9px', color: rem === 0 ? '#ff8080' : '#ffd76b'
        }));
      }

      // 구매 버튼
      const btnBg = this.add.rectangle(SCREEN.WIDTH - 60, y, 70, 44, disabled ? 0x2c2238 : 0x4d3a6a)
        .setStrokeStyle(1, disabled ? 0x4a3d5e : 0x9c87c4).setDepth(54);
      const btnT = this.add.text(SCREEN.WIDTH - 60, y, `${item.cost}💎`, {
        fontFamily: 'sans-serif', fontSize: '12px',
        color: disabled ? '#777777' : '#ffffff', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(55);
      if (!disabled) {
        btnBg.setInteractive({ useHandCursor: true });
        btnBg.on('pointerdown', () => {
          this.tweens.add({ targets: [btnBg, btnT], scale: { from: 0.92, to: 1 }, duration: 100 });
          this.shop.buy(item.id);
        });
      }
      this.list.add(btnBg); this.list.add(btnT);

      y += 70;
    }
  }

  _showResult(p) {
    const item = p?.item;
    if (!item) return;
    const result = p?.result || {};
    let detail = '';
    if (result.gold) detail = `+${BigNumber.format(result.gold)} 골드`;
    else if (result.fallbackGold) detail = `(중복) +${BigNumber.format(result.fallbackGold)} 골드`;
    else if (result.pet) detail = `🐾 ${result.pet.name} 해금!`;
    else if (result.item) detail = `${result.item.name} 획득!`;
    else if (result.gachaResult?.reward) {
      const lbl = result.gachaResult.reward.label || '...';
      const amt = result.gachaResult.reward.amount;
      detail = `가챠: ${lbl}${amt ? ` +${BigNumber.format(amt)}` : ''}`;
    }
    else if (result.ok) detail = '효과 적용됨!';

    EventBus.emit('dialogue:line', {
      text: `🛒 ${item.name}\n${detail}`,
      mood: 'awake',
      durationMs: 2000
    });
  }

  _teardown() {
    this._offs?.forEach((f) => f && f());
    this._offs = [];
    if (this.list) this.list.destroy();
  }
}
