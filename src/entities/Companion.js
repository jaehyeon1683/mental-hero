// 동료 표시용 가벼운 컨테이너 (BattleScene 좌측 하단에 줄세우기)
export default class Companion extends Phaser.GameObjects.Container {
  constructor(scene, x, y, def, level = 1) {
    super(scene, x, y);
    scene.add.existing(this);
    this.def = def;
    this.level = level;

    const size = 26;
    const spriteKey = `companion_${def.id}`;
    this.spriteKey = spriteKey;
    this.usingSheet = scene.textures.exists(spriteKey);

    if (this.usingSheet) {
      const scale = (size + 18) / 128;
      this.sprite = scene.add.sprite(0, 0, spriteKey, 0).setOrigin(0.5, 0.5).setScale(scale);
      this.add(this.sprite);
      this.playAnim('idle');
    } else {
      this.body = scene.add.rectangle(0, 0, size, size, parseInt(def.color, 16))
        .setStrokeStyle(1, 0x000000);
      this.add(this.body);
    }

    this.label = scene.add.text(0, size / 2 + 1, `${def.name} ${level}`, {
      fontFamily: 'sans-serif',
      fontSize: '9px',
      color: '#cccccc'
    }).setOrigin(0.5, 0);
    this.add(this.label);

    const dps = (def.baseDPS || 0) * Math.pow(def.perLevelMul || 1.1, level - 1);
    this.dpsLabel = scene.add.text(0, size / 2 + 11, dps >= 1 ? `${dps.toFixed(0)}/s` : `${dps.toFixed(1)}/s`, {
      fontFamily: 'sans-serif',
      fontSize: '8px',
      color: '#a3e3a3'
    }).setOrigin(0.5, 0);
    this.add(this.dpsLabel);

    const idleTarget = this.usingSheet ? this.sprite : this.body;
    this._idleTween = scene.tweens.add({
      targets: idleTarget,
      y: -2,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  playAnim(kind) {
    if (!this.usingSheet || !this.sprite) return;
    const animKey = `${this.spriteKey}_${kind}`;
    if (!this.scene.anims.exists(animKey)) return;
    this.sprite.anims.play(animKey, true);
  }

  setLevel(level) {
    this.level = level;
    this.label.setText(`${this.def.name} ${level}`);
    if (this.dpsLabel) {
      const dps = (this.def.baseDPS || 0) * Math.pow(this.def.perLevelMul || 1.1, level - 1);
      this.dpsLabel.setText(dps >= 1 ? `${dps.toFixed(0)}/s` : `${dps.toFixed(1)}/s`);
    }
  }

  pulse() {
    const target = this.usingSheet ? this.sprite : this.body;
    if (!target) return;
    if (this.usingSheet) {
      this.playAnim('attack');
      this.sprite.once('animationcomplete', () => this.playAnim('idle'));
    }
    this.scene.tweens.add({
      targets: target,
      scale: { from: target.scale || 1, to: (target.scale || 1) * 1.18 },
      duration: 100,
      yoyo: true
    });
  }

  destroy(fromScene) {
    if (this._idleTween) this._idleTween.stop();
    super.destroy(fromScene);
  }
}
