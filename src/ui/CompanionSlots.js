import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import Companion from '../entities/Companion.js';

// 좌측 하단에 동료 펼쳐서 표시
export default class CompanionSlots {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('companions');
    this.companions = [];
    this._offs = [];
    this.build();
    this._offs.push(EventBus.on('companion:hired', () => this.rebuild(), this));
    this._offs.push(EventBus.on('companion:leveled', (p) => this.onLevel(p), this));
    this._offs.push(EventBus.on('companion:dps', (p) => this.onDps(p), this));
  }

  build() {
    this.clear();
    const hired = this.ctx.save.companions.hired || [];
    // sprite 적용 시 동료 display 약 44px → 50px 간격으로 늘려 겹침 방지
    // 화면 wide 390 / 50px = 7~8마리 한 줄, 그 이상은 줄바꿈
    const startX = 36;
    const slotW = 50;
    const y = SCREEN.HEIGHT - 120;
    const perRow = 7;
    hired.forEach((id, i) => {
      const def = this.def[id];
      if (!def) return;
      const lv = this.ctx.save.companions.levels[id] || 1;
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const c = new Companion(this.scene, startX + col * slotW, y - row * 56, def, lv);
      c.setDepth(35);
      this.companions.push(c);
    });
  }

  rebuild() { this.build(); }

  onLevel(p) {
    const c = this.companions.find((x) => x.def.id === p.id);
    if (c) c.setLevel(p.level);
  }

  onDps(p) {
    const c = this.companions.find((x) => x.def.id === p.id);
    if (c) c.pulse();
  }

  clear() {
    this.companions.forEach((c) => c.destroy());
    this.companions = [];
  }

  destroy() {
    this.clear();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
