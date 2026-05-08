import { POS, COLORS } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import { clamp } from '../utils/math-helpers.js';

const FACE_BY_TIER = {
  awake:  { eye: 0x4caf50, mouth: 'V',  cheek: 0xff7777 },
  normal: { eye: 0x222222, mouth: ':)', cheek: 0xffaaaa },
  tense:  { eye: 0x222222, mouth: ':|', cheek: 0xffcccc },
  danger: { eye: 0x222222, mouth: ':(', cheek: 0xff9999 },
  fear:   { eye: 0x222222, mouth: 'TT', cheek: 0xddaaaa },
  flee:   { eye: 0x222222, mouth: 'O',  cheek: 0xddaaaa }
};

export default class Hero extends Phaser.GameObjects.Container {
  constructor(scene, x = POS.HERO_X, y = POS.HERO_Y, def, save) {
    super(scene, x, y);
    scene.add.existing(this);

    this.def = def;
    this.maxHP = def.baseHP + (save?.hero?.hpMaxBonus || 0);
    this.hp = save?.hero?.hp ?? this.maxHP;
    this.alive = true;
    this.tier = 'normal';

    const spriteKey = def?.spriteKey || 'hero_rookie';
    this.spriteKey = spriteKey;
    this.usingSheet = scene.textures.exists(spriteKey);

    if (this.usingSheet) {
      const targetH = 80;
      const scale = targetH / 128;
      // 그림자 ellipse (발 밑) — 입체감
      this.shadow = scene.add.ellipse(0, targetH / 2 - 4, targetH * 0.7, targetH * 0.18, 0x000000, 0.35).setDepth(-1);
      this.add(this.shadow);
      this.sprite = scene.add.sprite(0, 0, spriteKey, 1).setOrigin(0.5, 0.5).setScale(scale);
      this.add(this.sprite);
      this.playAnim('idle');
    } else {
      const costumes = scene.cache.json.get('costumes')?.list || [];
      const eqId = save?.costumes?.equipped || 'default';
      const costume = costumes.find((c) => c.id === eqId) || costumes[0];
      const bodyColor = costume ? parseInt(costume.color, 16) : COLORS.heroBody;
      const hairColor = costume ? parseInt(costume.hairColor, 16) : COLORS.heroHair;

      this.body = scene.add.rectangle(0, 0, 56, 64, Number.isFinite(bodyColor) ? bodyColor : COLORS.heroBody)
        .setStrokeStyle(2, 0x000000);
      this.hair = scene.add.rectangle(0, -22, 50, 18, Number.isFinite(hairColor) ? hairColor : COLORS.heroHair);
      this.eyeL = scene.add.circle(-10, -8, 3, 0x222222);
      this.eyeR = scene.add.circle(10, -8, 3, 0x222222);
      this.mouth = scene.add.text(0, 8, ':)', { fontFamily: 'sans-serif', fontSize: '14px', color: '#222222' }).setOrigin(0.5);
      this.cheekL = scene.add.circle(-15, 5, 4, 0xff9999, 0.7);
      this.cheekR = scene.add.circle(15, 5, 4, 0xff9999, 0.7);
      this.add([this.body, this.hair, this.eyeL, this.eyeR, this.mouth, this.cheekL, this.cheekR]);
    }

    this.aura = scene.add.circle(0, 0, 50, 0xfff89c, 0.0);
    this.addAt(this.aura, 0);

    this.setSize(56, 64);
    this.setDepth(10);

    this._idleTween = scene.tweens.add({
      targets: this,
      y: y - 3,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  playAnim(kind) {
    if (!this.usingSheet || !this.sprite) return;
    const animKey = `${this.spriteKey}_${kind}`;
    if (!this.scene.anims.exists(animKey)) return;
    const isOneShot = (kind === 'attack' || kind === 'hit' || kind === 'levelup');
    if (!isOneShot && this.lastAnim === animKey) return;
    this.lastAnim = animKey;
    this.sprite.anims.play(animKey, true);
    if (isOneShot) {
      this.sprite.once('animationcomplete', () => {
        this.lastAnim = null;
        const fearTier = (this.tier === 'fear' || this.tier === 'danger' || this.tier === 'flee');
        this.playAnim(fearTier ? 'fear' : 'idle');
      });
    }
  }

  playAttack() { this.playAnim('attack'); }
  playLevelup() { this.playAnim('levelup'); }

  applyTier(tier) {
    if (this.tier === tier) return;
    this.tier = tier;

    if (this.usingSheet) {
      const fearTier = (tier === 'danger' || tier === 'fear' || tier === 'flee');
      this.playAnim(fearTier ? 'fear' : 'idle');
    } else {
      const f = FACE_BY_TIER[tier] || FACE_BY_TIER.normal;
      if (this.eyeL) this.eyeL.fillColor = f.eye;
      if (this.eyeR) this.eyeR.fillColor = f.eye;
      if (this.mouth) this.mouth.setText(f.mouth);
      if (this.cheekL) this.cheekL.fillColor = f.cheek;
      if (this.cheekR) this.cheekR.fillColor = f.cheek;
    }

    if (this.shakeTween) this.shakeTween.stop();
    const shakeTarget = this.usingSheet ? this.sprite : this.body;
    if ((tier === 'fear' || tier === 'danger') && shakeTarget) {
      this.shakeTween = this.scene.tweens.add({
        targets: shakeTarget,
        x: { from: -2, to: 2 },
        duration: tier === 'fear' ? 60 : 100,
        yoyo: true,
        repeat: -1
      });
    } else {
      if (shakeTarget) shakeTarget.x = 0;
    }

    if (tier === 'awake' && this.aura) {
      this.aura.setAlpha(0.6);
      this.scene.tweens.add({
        targets: this.aura,
        alpha: 0.2,
        duration: 400,
        yoyo: true,
        repeat: 8,
        onComplete: () => this.aura.setAlpha(0)
      });
    }
  }

  takeHit(dmg, mentalDmg, source = 'normal') {
    if (!this.alive) return;
    this.hp = clamp(this.hp - dmg, 0, this.maxHP);
    EventBus.emit('hero:hpChange', { cur: this.hp, max: this.maxHP });
    EventBus.emit('hero:hit', { dmg, mentalDmg, source });

    if (this.usingSheet) this.playAnim('hit');
    const flashTarget = this.usingSheet ? this.sprite : this.body;
    if (flashTarget) {
      this.scene.tweens.add({ targets: flashTarget, alpha: { from: 0.3, to: 1 }, duration: 120, ease: 'Cubic.easeOut' });
    }
    this.scene.cameras.main.shake(80, 0.003);

    if (this.hp <= 0) this.faint();
  }

  heal(amt) {
    this.hp = clamp(this.hp + amt, 0, this.maxHP);
    EventBus.emit('hero:hpChange', { cur: this.hp, max: this.maxHP });
  }

  setMaxHp(max, fillRatio = false) {
    const ratio = this.hp / Math.max(1, this.maxHP);
    this.maxHP = Math.max(1, Math.round(max));
    this.hp = fillRatio ? Math.round(this.maxHP * ratio) : this.maxHP;
    EventBus.emit('hero:hpChange', { cur: this.hp, max: this.maxHP });
  }

  faint() {
    this.alive = false;
    this.scene.tweens.add({
      targets: this,
      angle: -90,
      alpha: 0.6,
      duration: 600
    });
    EventBus.emit('hero:faint', {});
    this.scene.time.delayedCall(1500, () => this.revive());
  }

  revive() {
    this.alive = true;
    this.hp = Math.round(this.maxHP * 0.6);
    this.angle = 0;
    this.alpha = 1;
    EventBus.emit('hero:hpChange', { cur: this.hp, max: this.maxHP });
    EventBus.emit('hero:revive', {});
  }

  applyCostume(def) {
    if (!def) return;
    if (this.usingSheet) return; // 작품 색상 보존
    if (!this.body || !this.body.scene || !this.hair || !this.hair.scene) return;
    const bodyColor = parseInt(def.color, 16);
    const hairColor = parseInt(def.hairColor, 16);
    if (Number.isFinite(bodyColor)) this.body.fillColor = bodyColor;
    if (Number.isFinite(hairColor)) this.hair.fillColor = hairColor;
  }

  destroy(fromScene) {
    if (this._idleTween) this._idleTween.stop();
    if (this.shakeTween) this.shakeTween.stop();
    super.destroy(fromScene);
  }
}
