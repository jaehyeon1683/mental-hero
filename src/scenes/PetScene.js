import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

export default class PetScene extends Phaser.Scene {
  constructor() {
    super('PetScene');
  }

  init(data) {
    this.ctx = data?.ctx;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.def = this.cache.json.get('pets')?.list || [];

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x1f1530, 0.96)
      .setStrokeStyle(2, 0x6c5b87).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.7, duration: 220 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 260, ease: 'Cubic.easeOut' });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '🐾 펫 친구', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffd76b', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.subtitle = this.add.text(SCREEN.WIDTH / 2, 110, '활성 펫 1마리 선택. 효과 영구 적용', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#b0a8c0'
    }).setOrigin(0.5).setDepth(52);

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    this.list = this.add.container(0, 0).setDepth(52);
    this._render();

    this._offs = [];
    this._offs.push(EventBus.on('pet:state', () => this._render(), this));

    this.events.once('shutdown', () => this._teardown());
    this.events.once('destroy', () => this._teardown());
  }

  _render() {
    if (!this.list || !this.list.scene) return;
    this.list.removeAll(true);
    const unlocked = this.ctx.save.pets?.unlocked || [];
    const equipped = this.ctx.save.pets?.equipped;
    let y = 160;
    this.def.forEach((def) => {
      const isUnlocked = unlocked.includes(def.id);
      const isActive = equipped === def.id;

      const card = this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 88,
        isActive ? 0x3a2e55 : (isUnlocked ? 0x281a3f : 0x18112a), 0.92)
        .setStrokeStyle(2, isActive ? 0xffd76b : (isUnlocked ? 0x4d3a6a : 0x2c2238));
      this.list.add(card);

      const petKey = `pet_${def.id}`;
      let icon;
      if (this.textures.exists(petKey)) {
        icon = this.add.image(50, y - 20, petKey).setOrigin(0.5).setDepth(53).setDisplaySize(48, 48);
        if (!isUnlocked) icon.setAlpha(0.25);
      } else {
        icon = this.add.text(50, y - 20, def.icon || '🐾', {
          fontFamily: 'sans-serif', fontSize: '32px',
          color: isUnlocked ? '#ffffff' : '#666666'
        }).setOrigin(0.5).setDepth(53);
      }
      this.list.add(icon);

      const name = this.add.text(85, y - 28, `${def.name}${isActive ? ' [활성]' : ''}`, {
        fontFamily: 'sans-serif', fontSize: '13px',
        color: isUnlocked ? (isActive ? '#ffd76b' : '#ffffff') : '#666666',
        fontStyle: 'bold'
      });
      this.list.add(name);

      const desc = this.add.text(85, y - 10, def.description, {
        fontFamily: 'sans-serif', fontSize: '10px',
        color: isUnlocked ? '#dcd0ee' : '#666666'
      });
      this.list.add(desc);

      if (!isUnlocked) {
        const hint = this.add.text(85, y + 12, `🔒 ${def.unlockHint}`, {
          fontFamily: 'sans-serif', fontSize: '9px', color: '#ff8080'
        });
        this.list.add(hint);
      } else if (!isActive) {
        const btnBg = this.add.rectangle(SCREEN.WIDTH - 50, y, 60, 30, 0x4d3a6a)
          .setStrokeStyle(1, 0x9c87c4).setDepth(54)
          .setInteractive({ useHandCursor: true });
        const btnT = this.add.text(SCREEN.WIDTH - 50, y, '선택', {
          fontFamily: 'sans-serif', fontSize: '11px', color: '#ffffff'
        }).setOrigin(0.5).setDepth(55);
        btnBg.on('pointerdown', () => {
          EventBus.emit('pet:equip', { id: def.id });
        });
        this.list.add(btnBg);
        this.list.add(btnT);
      } else {
        const t = this.add.text(SCREEN.WIDTH - 50, y, '활성', {
          fontFamily: 'sans-serif', fontSize: '11px', color: '#ffd76b'
        }).setOrigin(0.5).setDepth(55);
        this.list.add(t);
      }

      y += 96;
    });
  }

  _teardown() {
    this._offs?.forEach((f) => f && f());
    this._offs = [];
    if (this.list) this.list.destroy();
  }
}
