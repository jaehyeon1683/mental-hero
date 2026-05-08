import { SCREEN, COLORS } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';

// 마을(상점/강화) — BattleScene 위에 모달로 띄움
export default class VillageScene extends Phaser.Scene {
  constructor() {
    super('VillageScene');
  }

  init(data) {
    this.ctx = data?.ctx;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.weaponsDef = this.cache.json.get('weapons');
    this.upgradesDef = this.cache.json.get('upgrades');
    this.skillsDef = this.cache.json.get('skills');

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x1f1530, 0.96).setStrokeStyle(2, 0x6c5b87).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.7, duration: 220 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 260, ease: 'Cubic.easeOut' });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '🏘 마을', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffd76b', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.goldText = this.add.text(SCREEN.WIDTH / 2, 110, `보유 골드 ${BigNumber.format(this.ctx.save.wallet.gold)}`, {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#f1c40f'
    }).setOrigin(0.5).setDepth(52);

    this.tabs = ['무기', '훈련', '패시브', '코스튬'];
    this.tabIdx = 0;
    this.tabTexts = [];
    this.tabs.forEach((name, i) => {
      const x = 50 + i * 100;
      const t = this.add.text(x, 140, name, {
        fontFamily: 'sans-serif', fontSize: '13px', color: '#dcd0ee'
      }).setDepth(52).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { this.tabIdx = i; this.refresh(); });
      this.tabTexts.push(t);
    });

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
    this.tabTexts.forEach((t, i) => t.setColor(i === this.tabIdx ? '#ffd76b' : '#dcd0ee'));
    if (this.tabIdx === 0) this._renderWeapons();
    else if (this.tabIdx === 1) this._renderUpgrades();
    else if (this.tabIdx === 2) this._renderPassives();
    else this._renderCostumes();
  }

  _renderCostumes() {
    const battle = this.scene.get('BattleScene');
    const sys = battle?.costumes;
    if (!sys) return;
    const def = this.cache.json.get('costumes')?.list || [];
    const unlocked = this.ctx.save.costumes?.unlocked || [];
    const equipped = this.ctx.save.costumes?.equipped;
    let y = 180;
    for (const c of def) {
      const isUnlocked = unlocked.includes(c.id);
      const isActive = equipped === c.id;
      const card = this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 70,
        isActive ? 0x3a2e55 : (isUnlocked ? 0x281a3f : 0x18112a), 0.92)
        .setStrokeStyle(2, isActive ? 0xffd76b : (isUnlocked ? 0x4d3a6a : 0x2c2238));
      this.list.add(card);
      // 미니 영웅 미리보기
      const mini = this.add.rectangle(50, y, 24, 32,
        isUnlocked ? parseInt(c.color, 16) : 0x444444).setStrokeStyle(1, 0x000000);
      this.list.add(mini);
      this.list.add(this.add.text(85, y - 22, `${c.name}${isActive ? ' [활성]' : ''}`, {
        fontFamily: 'sans-serif', fontSize: '13px',
        color: isUnlocked ? (isActive ? '#ffd76b' : '#ffffff') : '#777777', fontStyle: 'bold'
      }));
      this.list.add(this.add.text(85, y - 4, c.description, {
        fontFamily: 'sans-serif', fontSize: '10px',
        color: isUnlocked ? '#dcd0ee' : '#666666'
      }));
      if (isUnlocked && !isActive) {
        this._addBtn(SCREEN.WIDTH - 60, y, '선택', true, () => sys.equip(c.id));
      }
      y += 78;
    }
  }

  _renderWeapons() {
    const owned = this.ctx.save.weapons.owned;
    const equipped = this.ctx.save.weapons.equipped;
    const sys = this.scene.get('BattleScene').growth;
    let y = 180;
    Object.values(this.weaponsDef).forEach((def) => {
      const isOwned = owned.includes(def.id);
      const isEq = equipped === def.id;
      const lv = sys.getWeaponLevel(def.id);

      const row = this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 56, 0x281a3f, 0.9).setStrokeStyle(1, 0x4d3a6a);
      this.list.add(row);

      this.list.add(this.add.text(35, y - 18, `${def.name}${isOwned ? ` Lv.${lv}` : ''}${isEq ? ' [장착]' : ''}`, {
        fontFamily: 'sans-serif', fontSize: '13px',
        color: isOwned ? (isEq ? '#ffd76b' : '#ffffff') : '#888888'
      }));

      this.list.add(this.add.text(35, y - 2, `티어 ${def.tier}  데미지 ${def.baseDmg}`, {
        fontFamily: 'sans-serif', fontSize: '10px', color: '#b0a8c0'
      }));

      if (!isOwned) {
        this._addBtn(SCREEN.WIDTH - 80, y, `구매\n${BigNumber.format(def.buyCost)}G`, this.ctx.save.wallet.gold >= def.buyCost, () => {
          if (sys.buyWeapon(def.id)) sys.equipWeapon(def.id);
        });
      } else {
        const cost = sys.weaponUpgradeCost(def.id);
        this._addBtn(SCREEN.WIDTH - 130, y, `+1\n${cost === Infinity ? 'MAX' : BigNumber.format(cost) + 'G'}`,
          cost !== Infinity && this.ctx.save.wallet.gold >= cost, () => sys.upgradeWeapon(def.id));
        if (!isEq) {
          this._addBtn(SCREEN.WIDTH - 60, y, `장착`, true, () => { sys.equipWeapon(def.id); this.refresh(); });
        }
      }
      y += 64;
    });
  }

  _renderUpgrades() {
    const sys = this.scene.get('BattleScene').growth;
    let y = 180;
    Object.values(this.upgradesDef).forEach((def) => {
      const lv = this.ctx.save.upgrades[def.id] || 0;
      const cost = sys.upgradeCost(def.id);

      this.list.add(this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 56, 0x281a3f, 0.9).setStrokeStyle(1, 0x4d3a6a));
      this.list.add(this.add.text(35, y - 18, `${def.name}  Lv.${lv}/${def.maxLevel}`, {
        fontFamily: 'sans-serif', fontSize: '13px', color: '#ffffff'
      }));
      this.list.add(this.add.text(35, y - 2, def.description, {
        fontFamily: 'sans-serif', fontSize: '10px', color: '#b0a8c0'
      }));
      this._addBtn(SCREEN.WIDTH - 70, y, `+1\n${cost === Infinity ? 'MAX' : BigNumber.format(cost) + 'G'}`,
        cost !== Infinity && this.ctx.save.wallet.gold >= cost, () => sys.buyUpgrade(def.id));
      y += 64;
    });
  }

  _renderPassives() {
    const sys = this.scene.get('BattleScene').growth;
    let y = 180;
    Object.values(this.skillsDef.passive).forEach((def) => {
      const lv = sys.passiveLevel(def.id);
      this.list.add(this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 56, 0x281a3f, 0.9).setStrokeStyle(1, 0x4d3a6a));
      this.list.add(this.add.text(35, y - 18, `${def.name}${lv > 0 ? ' (보유)' : ''}`, {
        fontFamily: 'sans-serif', fontSize: '13px', color: lv > 0 ? '#ffd76b' : '#ffffff'
      }));
      this.list.add(this.add.text(35, y - 2, this._passiveDesc(def), {
        fontFamily: 'sans-serif', fontSize: '10px', color: '#b0a8c0'
      }));
      if (lv === 0) {
        this._addBtn(SCREEN.WIDTH - 70, y, `구매\n${BigNumber.format(def.cost)}G`, this.ctx.save.wallet.gold >= def.cost, () => sys.buyPassive(def.id));
      }
      y += 64;
    });
  }

  _passiveDesc(def) {
    if (def.effect === 'mental_max_add') return `최대 멘탈 +${def.value}`;
    if (def.effect === 'mental_dmg_reduce') return `멘탈 감소량 -${Math.round(def.value * 100)}%`;
    if (def.effect === 'mental_regen') return `멘탈 자동 회복 +${def.value}/초`;
    if (def.effect === 'boss_mental_bonus') return `보스 처치 멘탈 회복 ×${def.value}`;
    return '';
  }

  _addBtn(x, y, label, enabled, onTap) {
    const bg = this.add.rectangle(x, y, 60, 44, enabled ? 0x4d3a6a : 0x2c2238)
      .setStrokeStyle(1, enabled ? 0x9c87c4 : 0x4a3d5e)
      .setDepth(54);
    if (enabled) bg.setInteractive({ useHandCursor: true });
    const t = this.add.text(x, y, label, {
      fontFamily: 'sans-serif', fontSize: '10px',
      color: enabled ? '#ffffff' : '#777777',
      align: 'center'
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
