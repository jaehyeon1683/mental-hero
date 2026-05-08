import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

// 화면 하단 스킬 버튼 4개
const ICON_BY_ID = {
  power_slash: '⚔',
  all_strike: '⚡',
  self_hypnosis: '🧘',
  battle_cry: '🔊'
};

const NAME_BY_ID = {
  power_slash: '슬래시',
  all_strike: '전체',
  self_hypnosis: '자기최면',
  battle_cry: '총공격'
};

export default class SkillButtons {
  constructor(scene, skillSystem, ctx) {
    this.scene = scene;
    this.skill = skillSystem;
    this.ctx = ctx;
    this.def = scene.cache.json.get('skills').active;
    this.buttons = [];
    this._tickTimer = null;
    this.build();
    this._tickTimer = scene.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => this.redrawCooldowns()
    });
  }

  build() {
    const ids = ['power_slash', 'all_strike', 'self_hypnosis', 'battle_cry'];
    const totalW = SCREEN.WIDTH;
    const slot = totalW / 4;
    const y = SCREEN.HEIGHT - 50;
    ids.forEach((id, i) => {
      const x = slot * i + slot / 2;
      const def = this.def[id];
      const chapter = this.ctx.save.stage.chapter || 1;
      const unlocked = chapter >= (def.unlockChapter || 1);
      const bg = this.scene.add.circle(x, y, 26, unlocked ? 0x3a2e55 : 0x1a1428)
        .setStrokeStyle(2, unlocked ? 0x9c87c4 : 0x322244)
        .setDepth(35)
        .setInteractive({ useHandCursor: true });

      const icon = this.scene.add.text(x, y - 4, ICON_BY_ID[id] || '?', {
        fontFamily: 'sans-serif', fontSize: '20px', color: '#ffffff'
      }).setOrigin(0.5).setDepth(36);
      const label = this.scene.add.text(x, y + 18, NAME_BY_ID[id] || id, {
        fontFamily: 'sans-serif', fontSize: '9px', color: unlocked ? '#dcd0ee' : '#666677'
      }).setOrigin(0.5).setDepth(36);
      const cd = this.scene.add.graphics().setDepth(37);

      bg.on('pointerdown', () => {
        if (!unlocked) return;
        const ok = this.skill.cast(id);
        if (ok) {
          this.scene.tweens.add({
            targets: [bg, icon],
            scale: { from: 1.2, to: 1 },
            duration: 200
          });
          // 외곽 글로우 — 일시적인 밝은 stroke 색
          const origStroke = bg.strokeColor;
          bg.setStrokeStyle(3, 0xfff89c);
          this.scene.time.delayedCall(220, () => {
            // 씬 전환/destroy 사이 호출 가드
            if (bg && bg.scene && typeof bg.setStrokeStyle === 'function') {
              bg.setStrokeStyle(2, origStroke || 0x9c87c4);
            }
          });
        }
      });

      this.buttons.push({ id, bg, icon, label, cd, unlocked });
    });
  }

  redrawCooldowns() {
    for (const b of this.buttons) {
      b.cd.clear();
      if (!b.unlocked) continue;
      const remain = this.skill.remainingMs(b.id);
      const def = this.def[b.id];
      if (remain <= 0) {
        b.bg.fillColor = 0x3a2e55;
        b.icon.setAlpha(1);
        continue;
      }
      const ratio = remain / def.cooldownMs;
      b.bg.fillColor = 0x1f1932;
      b.icon.setAlpha(0.5);
      b.cd.fillStyle(0x000000, 0.6);
      b.cd.beginPath();
      b.cd.moveTo(b.bg.x, b.bg.y);
      b.cd.arc(b.bg.x, b.bg.y, 26, -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * ratio, false);
      b.cd.closePath();
      b.cd.fillPath();
    }
  }

  destroy() {
    if (this._tickTimer) this._tickTimer.remove();
    for (const b of this.buttons) {
      b.bg.destroy(); b.icon.destroy(); b.label.destroy(); b.cd.destroy();
    }
    this.buttons = [];
  }
}
