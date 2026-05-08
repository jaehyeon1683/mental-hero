import { POS } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

export default class Boss extends Phaser.GameObjects.Container {
  constructor(scene, def, hpMul = 1, atkMul = 1, rewardMul = 1) {
    super(scene, POS.ENEMY_X + 240, POS.ENEMY_Y - 20);
    scene.add.existing(this);
    this.def = def;
    this.maxHP = Math.max(1, Math.round(def.hp * hpMul));
    this.hp = this.maxHP;
    this.atk = Math.max(1, Math.round(def.atk * atkMul));
    this.expGain = Math.max(1, Math.round(def.exp * rewardMul));
    this.goldGain = Math.max(1, Math.round(def.gold * rewardMul));
    this.alive = true;
    this.tier = 'boss';

    const size = def.size || 96;
    const spriteKey = `boss_${def.id}`;
    this.spriteKey = spriteKey;
    this.usingSheet = scene.textures.exists(spriteKey);

    if (this.usingSheet) {
      const displayW = Math.min(180, Math.max(130, size * 1.0));
      const scale = displayW / 384;
      // 그림자 (보스는 더 큼)
      this.shadow = scene.add.ellipse(0, displayW * 0.6, displayW * 0.85, displayW * 0.18, 0x000000, 0.45).setDepth(-1);
      this.add(this.shadow);
      this.sprite = scene.add.sprite(0, 0, spriteKey, 1).setOrigin(0.5, 0.5).setScale(scale);
      this.sprite.setFlipX(true);
      this.add(this.sprite);
      this.playAnim('intro');
      // intro 끝나면 idle (단, attack 타이머와 충돌 안 하도록 가드)
      this.sprite.once('animationcomplete', () => {
        if (this.alive && this.sprite && !this.sprite.anims.isPlaying) {
          this.playAnim('idle');
        } else if (this.alive) {
          this.playAnim('idle');
        }
      });
    } else {
      this.body = scene.add.rectangle(0, 0, size, size, parseInt(def.color, 16))
        .setStrokeStyle(3, 0x000000);
      this.eyeL = scene.add.circle(-size * 0.2, -size * 0.15, 5, 0xff2b2b);
      this.eyeR = scene.add.circle(size * 0.2, -size * 0.15, 5, 0xff2b2b);
      this.add([this.body, this.eyeL, this.eyeR]);
    }

    this.label = scene.add.text(0, -size * 0.9 - 14, def.name, {
      fontFamily: 'sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ff5252'
    }).setOrigin(0.5);
    this.add(this.label);

    this.setSize(size, size);
    this.setDepth(10);

    // 등장 — 어둡게 줌인 + shake + flash 후 재정렬
    this.alpha = 0;
    this.setScale(1.3);
    scene.cameras.main.shake(220, 0.008);
    scene.cameras.main.flash(380, 100, 30, 50); // 어두운 빨강 flash
    scene.tweens.add({
      targets: this,
      x: POS.ENEMY_X + 10,
      alpha: 1,
      scale: 1.0,
      duration: 700,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        scene.cameras.main.shake(180, 0.005);
      }
    });

    this._idleTween = scene.tweens.add({
      targets: this,
      y: POS.ENEMY_Y - 24,
      duration: 900,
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
    const animKey = `${this.spriteKey}_${kind}`;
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
      x: this.x - 24,
      duration: 140,
      yoyo: true,
      ease: 'Cubic.easeOut'
    });
    this.scene.cameras.main.shake(120, 0.004);
    EventBus.emit('enemy:attack', {
      atk: this.atk,
      mentalDmg: this.def.mentalDmgOnHit || 8,
      tier: 'boss'
    });
  }

  takeHit(dmg, isCrit) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - dmg);

    // hit flash — sprite는 alpha flash, fallback은 색 변경
    if (this.usingSheet) {
      this.scene.tweens.add({
        targets: this.sprite, alpha: { from: 0.4, to: 1 }, duration: 100, ease: 'Cubic.easeOut'
      });
      const baseScale = this.sprite.scale;
      this.scene.tweens.add({
        targets: this.sprite, scale: { from: baseScale * 1.08, to: baseScale }, duration: 140, ease: 'Back.easeOut'
      });
    } else if (this.body) {
      this.body.setFillStyle(0xffffff);
      this.scene.time.delayedCall(70, () => {
        if (this.body && this.body.scene) this.body.setFillStyle(parseInt(this.def.color, 16));
      });
    }

    this.scene.tweens.add({
      targets: this,
      x: this.x + (isCrit ? 10 : 5),
      duration: 80,
      yoyo: true
    });
    EventBus.emit('boss:hit', {
      boss: this,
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
    this.scene.cameras.main.flash(300, 255, 255, 255);
    this.scene.cameras.main.shake(400, 0.012);

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scale: 1.4,
      angle: 20,
      duration: 600,
      onComplete: () => {
        EventBus.emit('boss:killed', {
          id: this.def.id,
          chapter: this.def.chapter,
          exp: this.expGain,
          gold: this.goldGain,
          deathLine: this.def.deathLine
        });
        this.destroy();
      }
    });
  }

  destroy(fromScene) {
    if (this._attackTimer) this._attackTimer.remove();
    if (this._idleTween) this._idleTween.stop();
    super.destroy(fromScene);
  }
}
