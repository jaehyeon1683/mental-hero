import { POS } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

// 영웅 옆에 활성 펫 작은 스프라이트 표시
export default class PetDisplay {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('pets')?.list || [];

    // 영웅(130, 360)에서 충분히 떨어뜨려 탭 의도 분리
    // 영웅 좌측 위쪽 — 영웅/적 탭과 데드존 충돌 X
    const x = POS.HERO_X - 60;
    const y = POS.HERO_Y - 30;

    this.x = x; this.y = y;
    this.body = scene.add.circle(x, y, 18, 0x000000, 0)
      .setStrokeStyle(1, 0x6c5b87, 0).setDepth(11);
    // 이모지 fallback (sprite가 없을 때만 사용)
    this.icon = scene.add.text(x, y, '', {
      fontFamily: 'sans-serif', fontSize: '20px'
    }).setOrigin(0.5).setDepth(12);
    // sprite (PNG 펫이 있으면 사용)
    this.spriteIcon = null;

    // 펫 클릭 = PetScene 진입. Apple HIG / Material 모바일 접근성 최소 44×44.
    this.hit = scene.add.rectangle(x, y, 48, 48, 0xffffff, 0)
      .setDepth(13).setInteractive({ useHandCursor: true });
    this.hit.on('pointerdown', () => {
      scene.tweens.add({ targets: this.icon, scale: { from: 1.3, to: 1 }, duration: 200 });
      scene.scene.launch('PetScene', { ctx });
    });

    // idle 부유 (sprite 또는 이모지 둘 중 활성된 걸 부유)
    this._refreshIdleTarget();

    this._offs = [];
    this._offs.push(EventBus.on('pet:state', (p) => this._render(p?.equipped), this));
    this._offs.push(EventBus.on('pet:unlocked', (p) => {
      EventBus.emit('dialogue:line', {
        text: `🎉 새 친구!\n${p.def?.icon} ${p.def?.name}`,
        mood: 'awake', durationMs: 2400
      });
    }, this));

    this._render(this._activeDef());
  }

  _activeDef() {
    const id = this.ctx.save.pets?.equipped;
    return this.def.find((p) => p.id === id) || null;
  }

  _render(def) {
    if (!this.icon || !this.icon.scene || !this.body || !this.body.scene) return;
    // 기존 sprite 제거
    if (this.spriteIcon) { this.spriteIcon.destroy(); this.spriteIcon = null; }
    if (!def) {
      this.icon.setText('');
      this.body.setStrokeStyle(1, 0x6c5b87, 0);
      this._refreshIdleTarget();
      return;
    }
    const petKey = `pet_${def.id}`;
    if (this.scene.textures.exists(petKey)) {
      // PNG sprite 표시 (이모지 숨김)
      this.icon.setText('');
      this.spriteIcon = this.scene.add.image(this.x, this.y, petKey).setDepth(12).setDisplaySize(40, 40);
    } else {
      this.icon.setText(def.icon || '🐾');
    }
    const color = parseInt(def.color, 16);
    this.body.setStrokeStyle(2, Number.isFinite(color) ? color : 0x6c5b87, 0.8);
    this._refreshIdleTarget();
  }

  _refreshIdleTarget() {
    if (this._idleTween) { this._idleTween.stop(); this._idleTween = null; }
    const target = this.spriteIcon || this.icon;
    if (!target || !target.scene) return;
    this._idleTween = this.scene.tweens.add({
      targets: target,
      y: this.y - 4,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  destroy() {
    if (this._idleTween) this._idleTween.stop();
    this._offs.forEach((f) => f && f());
    this._offs = [];
    this.body.destroy(); this.icon.destroy();
    if (this.spriteIcon) this.spriteIcon.destroy();
    if (this.hit) this.hit.destroy();
  }
}
