import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

// 화면 우측 작은 미션 카드 3개 — 항상 표시
const PANEL_X = SCREEN.WIDTH - 105;
const PANEL_Y = 200;
const CARD_W = 100;
const CARD_H = 38;
const GAP = 6;

export default class MissionPanel {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.cards = [];
    this._offs = [];

    // 헤더
    this.header = scene.add.text(PANEL_X, PANEL_Y - 14, '📋 일일 미션', {
      fontFamily: 'sans-serif', fontSize: '10px', color: '#ffd76b', fontStyle: 'bold'
    }).setDepth(33);

    this._build();

    this._offs.push(EventBus.on('mission:list', (p) => this._build(p?.list), this));
    this._offs.push(EventBus.on('mission:reset', (p) => this._build(p?.list), this));
    this._offs.push(EventBus.on('mission:progress', (p) => this._refresh(p?.list), this));
    this._offs.push(EventBus.on('mission:done', (p) => this._pulseDone(p?.mission?.id), this));
  }

  _build(list) {
    this._clearCards();
    const missions = list || this.ctx.save.dailyMissions?.list || [];
    missions.forEach((m, i) => {
      const y = PANEL_Y + i * (CARD_H + GAP);
      const card = this._makeCard(m, PANEL_X, y);
      this.cards.push(card);
    });
  }

  _makeCard(m, x, y) {
    const completed = !!m.completed;
    const ratio = Math.min(1, (m.progress || 0) / Math.max(1, m.target));

    const bg = this.scene.add.rectangle(x, y, CARD_W, CARD_H, completed ? 0x1f3a1f : 0x18112a, 0.92)
      .setOrigin(0)
      .setStrokeStyle(1, completed ? 0x6fcf6f : 0x4d3a6a)
      .setDepth(33);

    const name = this.scene.add.text(x + 4, y + 3, m.name || '', {
      fontFamily: 'sans-serif', fontSize: '9px',
      color: completed ? '#a3e3a3' : '#dcd0ee', fontStyle: 'bold'
    }).setDepth(34);

    const progressText = this.scene.add.text(x + 4, y + 14, `${Math.floor(m.progress || 0)}/${m.target}`, {
      fontFamily: 'sans-serif', fontSize: '8px', color: '#b0a8c0'
    }).setDepth(34);

    const barBg = this.scene.add.rectangle(x + 4, y + 26, CARD_W - 8, 6, 0x331a44).setOrigin(0).setDepth(34);
    const barFill = this.scene.add.rectangle(x + 4, y + 26, (CARD_W - 8) * ratio, 6, completed ? 0x6fcf6f : 0xf1c40f).setOrigin(0).setDepth(35);

    let check = null;
    if (completed) {
      check = this.scene.add.text(x + CARD_W - 4, y + 3, '✓', {
        fontFamily: 'sans-serif', fontSize: '12px', color: '#6fcf6f', fontStyle: 'bold'
      }).setOrigin(1, 0).setDepth(35);
    }

    return { id: m.id, m, bg, name, progressText, barBg, barFill, check, x, y };
  }

  _refresh(list) {
    const ml = list || this.ctx.save.dailyMissions?.list || [];
    for (const m of ml) {
      const c = this.cards.find((c) => c.id === m.id);
      if (!c) {
        // id 매핑이 없는 경우 (자정 갱신 직후 등) — 다시 빌드 후 종료
        this._build(ml);
        return;
      }
      // 카드 객체가 destroy 됐을 가능성 가드 (씬 전환 race)
      if (!c.bg || !c.bg.scene) {
        this._build(ml);
        return;
      }
      const ratio = Math.min(1, (m.progress || 0) / Math.max(1, m.target));
      c.barFill.width = (CARD_W - 8) * ratio;
      c.progressText.setText(`${Math.floor(m.progress || 0)}/${m.target}`);
      if (m.completed && !c.check) {
        c.bg.fillColor = 0x1f3a1f;
        c.bg.setStrokeStyle(1, 0x6fcf6f);
        c.name.setColor('#a3e3a3');
        c.barFill.fillColor = 0x6fcf6f;
        c.check = this.scene.add.text(c.x + CARD_W - 4, c.y + 3, '✓', {
          fontFamily: 'sans-serif', fontSize: '12px', color: '#6fcf6f', fontStyle: 'bold'
        }).setOrigin(1, 0).setDepth(35);
      }
    }
  }

  _pulseDone(id) {
    const c = this.cards.find((c) => c.id === id);
    if (!c) return;
    this.scene.tweens.add({
      targets: c.bg,
      scale: { from: 1.1, to: 1 },
      duration: 220,
      ease: 'Back.easeOut'
    });
  }

  _clearCards() {
    for (const c of this.cards) {
      [c.bg, c.name, c.progressText, c.barBg, c.barFill, c.check].forEach((o) => o && o.destroy());
    }
    this.cards = [];
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
    this._clearCards();
    if (this.header) this.header.destroy();
  }
}
