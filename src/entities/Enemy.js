import { POS } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

export default class Enemy extends Phaser.GameObjects.Container {
  constructor(scene, def, hpMul = 1, atkMul = 1, rewardMul = 1) {
    super(scene, POS.ENEMY_X + 200, POS.ENEMY_Y);
    scene.add.existing(this);
    this.def = def;
    this.maxHP = Math.max(1, Math.round(def.hp * hpMul));
    this.hp = this.maxHP;
    this.atk = Math.max(1, Math.round(def.atk * atkMul));
    this.expGain = Math.max(1, Math.round(def.exp * rewardMul));
    this.goldGain = Math.max(1, Math.round(def.gold * rewardMul));
    this.alive = true;
    this.tier = def.tier || 'weak';

    const size = def.size || 40;
    const map = scene.cache.json.get('enemy-sprite-map') || {};
    const m = map[def.id];
    this.usingSheet = !!(m && scene.textures.exists(m.sheet));

    if (this.usingSheet) {
      const base = m.slot * 3;
      const displayW = Math.min(95, Math.max(50, size * 1.3));
      const scale = displayW / 128;
      // 그림자 ellipse
      this.shadow = scene.add.ellipse(0, displayW * 0.55, displayW * 0.7, displayW * 0.16, 0x000000, 0.35).setDepth(-1);
      this.add(this.shadow);
      this.sprite = scene.add.sprite(0, 0, m.sheet, base).setOrigin(0.5, 0.5).setScale(scale);
      this.sprite.setFlipX(true);
      this.add(this.sprite);
      this.playAnim('idle');
    } else {
      this.body = scene.add.rectangle(0, 0, size, size, parseInt(def.color, 16))
        .setStrokeStyle(2, 0x000000);
      this.eyeL = scene.add.circle(-size * 0.2, -size * 0.1, 2, 0xffffff);
      this.eyeR = scene.add.circle(size * 0.2, -size * 0.1, 2, 0xffffff);
      this.add([this.body, this.eyeL, this.eyeR]);
    }

    this.label = scene.add.text(0, -size * 0.8 - 10, def.name, {
      fontFamily: 'sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5);
    this.add(this.label);

    this.setSize(size, size);
    this.setDepth(10);

    this.hpBg = scene.add.rectangle(0, size * 0.7 + 10, size + 8, 5, 0x442222);
    this.hpFill = scene.add.rectangle(0, size * 0.7 + 10, size + 8, 5, 0xe74c3c);
    this.add(this.hpBg);
    this.add(this.hpFill);

    // 등장 — 우측에서 바운스 슬라이드 인 + 작은 dust
    this.alpha = 0;
    scene.tweens.add({
      targets: this,
      x: POS.ENEMY_X,
      alpha: 1,
      duration: 320,
      ease: 'Back.easeOut'
    });

    this._idleTween = scene.tweens.add({
      targets: this,
      y: POS.ENEMY_Y - 3,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this._attackTimer = scene.time.addEvent({
      delay: def.attackMs || 1500,
      loop: true,
      callback: () => this.attack()
    });
  }

  playAnim(kind) {
    if (!this.usingSheet || !this.sprite) return;
    const animKey = `enemy_${this.def.id}_${kind}`;
    if (!this.scene.anims.exists(animKey)) return;
    this.sprite.anims.play(animKey, true);
  }

  attack() {
    if (!this.alive) return;
    if (this.usingSheet) {
      this.playAnim('attack');
      this.sprite.once('animationcomplete', () => {
        if (this.alive) this.playAnim('idle');
      });
    }
    this.scene.tweens.add({
      targets: this,
      x: this.x - 18,
      duration: 120,
      yoyo: true,
      ease: 'Cubic.easeOut'
    });
    EventBus.emit('enemy:attack', {
      atk: this.atk,
      mentalDmg: this.def.mentalDmgOnHit || 2,
      tier: this.tier
    });
  }

  takeHit(dmg, isCrit) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - dmg);
    const ratio = this.hp / this.maxHP;
    this.hpFill.scaleX = ratio;

    if (this.usingSheet) {
      // 흰 플래시 + 살짝 크게 → 원래 크기 (펀치 임팩트)
      this.scene.tweens.add({
        targets: this.sprite, alpha: { from: 0.4, to: 1 }, duration: 100, ease: 'Cubic.easeOut'
      });
      const baseScale = this.sprite.scale;
      this.scene.tweens.add({
        targets: this.sprite, scale: { from: baseScale * 1.12, to: baseScale }, duration: 120, ease: 'Back.easeOut'
      });
    } else if (this.body) {
      this.body.setFillStyle(0xffffff);
      this.scene.time.delayedCall(70, () => {
        if (this.body && this.body.scene) this.body.setFillStyle(parseInt(this.def.color, 16));
      });
    }

    this.scene.tweens.add({
      targets: this,
      x: this.x + (isCrit ? 8 : 4),
      duration: 80,
      yoyo: true
    });

    EventBus.emit('enemy:hit', {
      enemy: this,
      dmg,
      isCrit,
      remainHp: this.hp,
      maxHp: this.maxHP
    });

    if (this.hp <= 0) this.kill();
  }

  kill() {
    if (!this.alive) return;
    this.alive = false;
    if (this._attackTimer) this._attackTimer.remove();
    if (this._idleTween) this._idleTween.stop();

    if (this.usingSheet) this.playAnim('death');

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      y: this.y + 12,
      angle: 30,
      duration: 280,
      onComplete: () => {
        EventBus.emit('enemy:killed', {
          id: this.def.id,
          tier: this.tier,
          exp: this.expGain,
          gold: this.goldGain,
          chapter: this.def.chapter
        });
        this.destroy();
      }
    });
  }

  destroy(fromScene) {
    if (this._attackTimer) { this._attackTimer.remove(); this._attackTimer = null; }
    if (this._idleTween) { this._idleTween.stop(); this._idleTween = null; }
    super.destroy(fromScene);
  }
}
