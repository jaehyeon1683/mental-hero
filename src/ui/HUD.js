import { SCREEN, COLORS } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';

// 상단 HUD: 스테이지/챕터, HP, 멘탈, EXP, 골드, 적 HP
export default class HUD {
  constructor(scene) {
    this.scene = scene;
    this._offs = [];
    this.build();

    this._offs.push(EventBus.on('hero:hpChange', (p) => this.setHP(p.cur, p.max), this));
    this._offs.push(EventBus.on('mental:change', (p) => this.setMental(p.cur, p.max, p.tier), this));
    this._offs.push(EventBus.on('exp:change', (p) => this.setExp(p.cur, p.max, p.level), this));
    this._offs.push(EventBus.on('gold:change', (p) => this.setGold(p.cur, p.delta), this));
    this._offs.push(EventBus.on('stage:next', (p) => this.setStage(p.stage, p.chapter), this));
    this._offs.push(EventBus.on('stage:progress', (p) => this.setProgress(p.killed, p.total, p.stage, p.chapter), this));
    this._offs.push(EventBus.on('enemy:hit', (p) => this.setEnemyHP(p.remainHp, p.maxHp, p.enemy?.def?.name), this));
    this._offs.push(EventBus.on('boss:hit', (p) => this.setBossHP(p.remainHp, p.maxHp, p.boss?.def?.name), this));
    this._offs.push(EventBus.on('stage:bossReady', (p) => this.setBossLabel(p?.def?.name), this));
    this._offs.push(EventBus.on('boss:killed', () => this.hideBossHP(), this));
    this._offs.push(EventBus.on('mental:flee', () => this.flashFlee(), this));
    this._offs.push(EventBus.on('stats:tick', (p) => this.setStatsTick(p), this));
    this._offs.push(EventBus.on('crystals:change', (p) => this.setCrystals(p.cur, p.delta), this));
    // 초기 결정 표시
    if (this.scene.save?.wallet) {
      this.setCrystals(this.scene.save.wallet.crystals || 0, 0);
    }
  }

  build() {
    const W = SCREEN.WIDTH;

    // 상단 패널
    this.panel = this.scene.add.rectangle(0, 0, W, 110, 0x140a20, 0.92).setOrigin(0).setDepth(30);

    // 스테이지/챕터
    this.stageText = this.scene.add.text(10, 8, '스테이지 1', {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#ffffff', fontStyle: 'bold'
    }).setDepth(31);
    this.chapterText = this.scene.add.text(10, 26, '마을 근처 숲', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#b0a8c0'
    }).setDepth(31);

    // 진행도 (0/10)
    this.progressText = this.scene.add.text(W - 10, 8, '0 / 10', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#ffd76b'
    }).setOrigin(1, 0).setDepth(31);

    // 골드
    this.goldText = this.scene.add.text(W - 10, 26, 'G 0', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#f1c40f'
    }).setOrigin(1, 0).setDepth(31);

    // 결정 (골드 좌측)
    this.crystalText = this.scene.add.text(W - 80, 26, '💎0', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#cda4ff'
    }).setOrigin(1, 0).setDepth(31);

    // HP 바
    this.hpBg = this.scene.add.rectangle(10, 50, W - 20, 12, COLORS.hpBarBg).setOrigin(0).setDepth(31);
    this.hpFill = this.scene.add.rectangle(10, 50, W - 20, 12, COLORS.hpBar).setOrigin(0).setDepth(32);
    this.hpText = this.scene.add.text(W / 2, 50 + 6, 'HP 100/100', {
      fontFamily: 'sans-serif', fontSize: '10px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(33);

    // 멘탈 바
    this.mentalBg = this.scene.add.rectangle(10, 68, W - 20, 12, COLORS.mentalBarBg).setOrigin(0).setDepth(31);
    this.mentalFill = this.scene.add.rectangle(10, 68, W - 20, 12, COLORS.mentalBar).setOrigin(0).setDepth(32);
    this.mentalText = this.scene.add.text(W / 2, 68 + 6, '멘탈 80/100 (정상)', {
      fontFamily: 'sans-serif', fontSize: '10px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(33);

    // EXP
    this.expBg = this.scene.add.rectangle(10, 86, W - 20, 8, 0x222233).setOrigin(0).setDepth(31);
    this.expFill = this.scene.add.rectangle(10, 86, 0, 8, COLORS.expBar).setOrigin(0).setDepth(32);
    this.expText = this.scene.add.text(W / 2, 96, 'Lv 1  EXP 0/10', {
      fontFamily: 'sans-serif', fontSize: '10px', color: '#dcd0ee'
    }).setOrigin(0.5, 0).setDepth(33);

    // 보스 HP (기본 숨김)
    this.bossLabel = this.scene.add.text(W / 2, 122, '', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#ff5252', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(33);
    this.bossBg = this.scene.add.rectangle(20, 138, W - 40, 8, 0x331111).setOrigin(0).setDepth(33).setVisible(false);
    this.bossFill = this.scene.add.rectangle(20, 138, W - 40, 8, 0xff2b2b).setOrigin(0).setDepth(34).setVisible(false);

    // 방치 가시성 — DPS/GPM (HUD 패널 안 우측 끝, EXP 텍스트와 가로 위치 분리)
    this.statsBg = this.scene.add.rectangle(W - 8, 96, 100, 14, 0x12091e, 0.7)
      .setStrokeStyle(1, 0x4d3a6a)
      .setOrigin(1, 0)
      .setDepth(33);
    this.dpsText = this.scene.add.text(W - 60, 96, 'DPS 0', {
      fontFamily: 'sans-serif', fontSize: '9px', color: '#a3e3a3'
    }).setOrigin(0.5, 0).setDepth(34);
    this.gpmText = this.scene.add.text(W - 14, 96, 'GPM 0', {
      fontFamily: 'sans-serif', fontSize: '9px', color: '#ffd76b'
    }).setOrigin(1, 0).setDepth(34);
    // EXP 텍스트가 W/2 가운데 정렬이라 우측과 안 겹침
  }

  setStage(stage, chapter) {
    this.stageText.setText(`스테이지 ${stage}`);
    if (chapter && chapter.name) this.chapterText.setText(chapter.name);
  }

  setProgress(killed, total, stage, chapter) {
    this.progressText.setText(`${killed} / ${total}`);
    if (stage) this.stageText.setText(`스테이지 ${stage}`);
    if (chapter && chapter.name) this.chapterText.setText(chapter.name);
  }

  setHP(cur, max) {
    const ratio = max > 0 ? cur / max : 0;
    const target = Math.max(0, Math.min(1, ratio));
    this.scene.tweens.killTweensOf(this.hpFill);
    this.scene.tweens.add({
      targets: this.hpFill,
      scaleX: target,
      duration: 220,
      ease: 'Cubic.easeOut'
    });
    this.hpText.setText(`HP ${Math.ceil(cur)}/${Math.ceil(max)}`);
  }

  setMental(cur, max, tier) {
    const ratio = max > 0 ? cur / max : 0;
    const target = Math.max(0, Math.min(1, ratio));
    this.scene.tweens.killTweensOf(this.mentalFill);
    this.scene.tweens.add({
      targets: this.mentalFill,
      scaleX: target,
      duration: 220,
      ease: 'Cubic.easeOut'
    });
    if (tier && tier.color) {
      this.mentalFill.fillColor = parseInt(tier.color, 16);
    }
    this.mentalText.setText(`멘탈 ${Math.ceil(cur)}/${Math.ceil(max)} (${tier?.name || '정상'})`);
  }

  setExp(cur, max, level) {
    const ratio = max > 0 ? cur / max : 0;
    this.expFill.width = (SCREEN.WIDTH - 20) * Math.max(0, Math.min(1, ratio));
    this.expText.setText(`Lv ${level}  EXP ${Math.floor(cur)}/${max}`);
  }

  setGold(cur, delta) {
    this.goldText.setText(`G ${BigNumber.format(cur)}`);
    if (delta > 0) {
      this.scene.tweens.add({
        targets: this.goldText,
        scale: { from: 1.15, to: 1 },
        duration: 200
      });
      // 큰 골드 획득 시 +N 플로팅 (1k 이상)
      if (delta >= 1000 && this.goldText && this.goldText.scene) {
        const float = this.scene.add.text(this.goldText.x, this.goldText.y + 14,
          `+${BigNumber.format(delta)}`, {
            fontFamily: 'sans-serif', fontSize: '11px',
            color: '#ffd76b', stroke: '#000000', strokeThickness: 2
          }).setOrigin(1, 0).setDepth(34);
        this.scene.tweens.add({
          targets: float, alpha: 0, y: float.y + 18,
          duration: 700, ease: 'Cubic.easeOut',
          onComplete: () => { if (float && float.scene) float.destroy(); }
        });
      }
    }
  }

  setCrystals(cur, delta) {
    if (!this.crystalText || !this.crystalText.scene) return;
    this.crystalText.setText(`💎${BigNumber.format(cur)}`);
    if (delta && delta > 0) {
      this.scene.tweens.add({
        targets: this.crystalText,
        scale: { from: 1.25, to: 1 },
        duration: 240,
        ease: 'Back.easeOut'
      });
    }
  }

  setEnemyHP() { /* 일반 적은 자체 HP바 사용 */ }

  setBossHP(cur, max, name) {
    this.bossBg.setVisible(true);
    this.bossFill.setVisible(true);
    if (name) this.bossLabel.setText(name);
    const ratio = max > 0 ? cur / max : 0;
    this.bossFill.scaleX = Math.max(0, Math.min(1, ratio));
  }

  setBossLabel(name) {
    if (name) this.bossLabel.setText(`☠ ${name}`);
    this.bossBg.setVisible(true);
    this.bossFill.setVisible(true);
    this.bossFill.scaleX = 1;
  }

  hideBossHP() {
    this.bossBg.setVisible(false);
    this.bossFill.setVisible(false);
    this.bossLabel.setText('');
  }

  setStatsTick(p) {
    if (!p) return;
    // 씬 종료 후 stats:tick 1회 더 도착할 가능성 가드
    if (this.dpsText && this.dpsText.scene) {
      this.dpsText.setText(`DPS ${BigNumber.format(Math.round(p.dps || 0))}`);
    }
    if (this.gpmText && this.gpmText.scene) {
      this.gpmText.setText(`GPM ${BigNumber.format(Math.round(p.gpm || 0))}`);
    }
  }

  flashFlee() {
    const t = this.scene.add.text(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 - 40, '도망쳤다...', {
      fontFamily: 'sans-serif', fontSize: '28px', color: '#ff7777', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(50);
    this.scene.tweens.add({
      targets: t,
      alpha: 0,
      y: t.y - 30,
      duration: 1400,
      onComplete: () => t.destroy()
    });
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
