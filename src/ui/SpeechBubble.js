import EventBus from '../managers/EventBus.js';

// 용사 머리 위 말풍선
export default class SpeechBubble {
  constructor(scene, anchor) {
    this.scene = scene;
    this.anchor = anchor; // {x, y}
    this.bg = null;
    this.text = null;
    this._timer = null;
    this._offs = [];
    this._offs.push(EventBus.on('dialogue:line', (p) => this.show(p.text, p.mood, p.durationMs), this));
  }

  show(text, mood = 'normal', duration = 2400) {
    if (!text) return;
    this._clear();

    const x = this.anchor.x;
    const y = this.anchor.y - 80;
    const palette = {
      awake: { fill: 0xfff4a3, stroke: 0xb39f4a, color: '#5a4205' },
      normal: { fill: 0xffffff, stroke: 0x9aa0b0, color: '#221a30' },
      tense: { fill: 0xeae0ff, stroke: 0x8c7fb5, color: '#332455' },
      danger: { fill: 0xffe0c2, stroke: 0xc09058, color: '#5a2c10' },
      fear: { fill: 0xffd7d7, stroke: 0xb05a5a, color: '#5a1010' },
      flee: { fill: 0xff9999, stroke: 0x880000, color: '#3a0000' },
      reply: { fill: 0xc5e1ff, stroke: 0x6885aa, color: '#0d2540' }
    };
    const p = palette[mood] || palette.normal;

    this.text = this.scene.add.text(x, y, text, {
      fontFamily: 'sans-serif',
      fontSize: '12px',
      color: p.color,
      align: 'center',
      wordWrap: { width: 220 }
    }).setOrigin(0.5).setDepth(38);

    const w = Math.min(260, this.text.width + 16);
    const h = this.text.height + 10;
    this.bg = this.scene.add.rectangle(x, y, w, h, p.fill, 0.95)
      .setStrokeStyle(1, p.stroke)
      .setOrigin(0.5)
      .setDepth(37);

    this.text.setPosition(x, y);
    this.bg.setPosition(x, y);

    this.scene.tweens.add({
      targets: [this.bg, this.text],
      alpha: { from: 0, to: 1 },
      y: { from: y + 10, to: y },
      duration: 180
    });

    this._timer = this.scene.time.delayedCall(duration, () => {
      this.scene.tweens.add({
        targets: [this.bg, this.text],
        alpha: 0,
        duration: 220,
        onComplete: () => this._clear()
      });
    });
  }

  _clear() {
    if (this._timer) { this._timer.remove(); this._timer = null; }
    if (this.bg) { this.bg.destroy(); this.bg = null; }
    if (this.text) { this.text.destroy(); this.text = null; }
  }

  setAnchor(a) { this.anchor = a; }

  destroy() {
    this._clear();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
