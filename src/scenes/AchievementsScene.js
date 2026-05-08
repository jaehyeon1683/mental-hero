import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';
import { formatTime } from '../utils/format-helpers.js';

const PAGE_SIZE = 6;

export default class AchievementsScene extends Phaser.Scene {
  constructor() {
    super('AchievementsScene');
  }

  init(data) {
    this.ctx = data?.ctx;
    this.page = 0;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.def = this.cache.json.get('achievements')?.list || [];

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x1a0f2a, 0.96)
      .setStrokeStyle(2, 0x6c5b87).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.78, duration: 240 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 280, ease: 'Cubic.easeOut' });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '🏆 통계 & 도전과제', {
      fontFamily: 'sans-serif', fontSize: '20px', color: '#ffd76b', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    this._renderStats();
    this.list = this.add.container(0, 0).setDepth(52);
    this._renderPage();

    // 페이지네이션
    this.prevBtn = this.add.text(40, SCREEN.HEIGHT - 60, '◀', {
      fontFamily: 'sans-serif', fontSize: '24px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.nextBtn = this.add.text(SCREEN.WIDTH - 40, SCREEN.HEIGHT - 60, '▶', {
      fontFamily: 'sans-serif', fontSize: '24px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.pageText = this.add.text(SCREEN.WIDTH / 2, SCREEN.HEIGHT - 60, '', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#dcd0ee'
    }).setOrigin(0.5).setDepth(53);

    this.prevBtn.on('pointerdown', () => this._move(-1));
    this.nextBtn.on('pointerdown', () => this._move(1));
    this._updatePageText();

    this._offs = [];
    this._offs.push(EventBus.on('achievement:changed', () => {
      this._renderPage();
      this._renderStats();
    }, this));
    this._offs.push(EventBus.on('stats:tick', () => this._renderStats(), this));

    this.events.once('shutdown', () => this._teardown());
    this.events.once('destroy', () => this._teardown());
  }

  _renderStats() {
    const s = this.ctx.save.stats || {};
    const x = SCREEN.WIDTH / 2;
    const y0 = 110;
    const lines = [
      `통산 처치 ${BigNumber.format(s.totalKills || 0)}  /  보스 ${BigNumber.format(s.totalBossKills || 0)}`,
      `통산 골드 ${BigNumber.format(s.totalGold || 0)}  /  데미지 ${BigNumber.format(s.totalDamage || 0)}`,
      `최고 스테이지 ${s.deepestStage || 1}  /  환생 ${this.ctx.save.rebirthCount || 0}회`,
      `격려 ${s.encourageCount || 0}회  /  도망 ${s.fleeCount || 0}회`,
      `플레이 시간 ${formatTime(s.playtimeSec || 0)}`
    ];
    // 처음만 텍스트 객체 생성, 이후엔 setText로 갱신 (매초 GC 회피)
    if (!this.statsBox || this.statsBox.length !== lines.length) {
      this._destroyStatsBox();
      this.statsBox = lines.map((line, i) => this.add.text(x, y0 + i * 16, line, {
        fontFamily: 'sans-serif', fontSize: '12px', color: '#dcd0ee'
      }).setOrigin(0.5).setDepth(52));
    } else {
      lines.forEach((line, i) => {
        if (this.statsBox[i] && this.statsBox[i].scene) this.statsBox[i].setText(line);
      });
    }
  }

  _destroyStatsBox() {
    if (!this.statsBox) return;
    this.statsBox.forEach((o) => o && o.destroy && o.destroy());
    this.statsBox = null;
  }

  _renderPage() {
    if (!this.list || !this.list.scene) return;
    this.list.removeAll(true);
    const totalPages = Math.ceil(this.def.length / PAGE_SIZE);
    if (this.page >= totalPages) this.page = totalPages - 1;
    if (this.page < 0) this.page = 0;
    const start = this.page * PAGE_SIZE;
    const end = Math.min(this.def.length, start + PAGE_SIZE);
    let y = 210;
    for (let i = start; i < end; i++) {
      const a = this.def[i];
      const state = this.ctx.save.achievements[a.id] || { progress: 0, claimed: false };
      const completed = !!state.claimed;
      const ratio = Math.min(1, state.progress / a.target);

      this.list.add(this.add.rectangle(SCREEN.WIDTH / 2, y, SCREEN.WIDTH - 50, 64,
        completed ? 0x1f3a1f : 0x281a3f, 0.92).setStrokeStyle(1, completed ? 0x6fcf6f : 0x4d3a6a));

      this.list.add(this.add.text(35, y - 22, `${completed ? '✓ ' : ''}${a.name}`, {
        fontFamily: 'sans-serif', fontSize: '13px',
        color: completed ? '#a3e3a3' : '#ffffff', fontStyle: 'bold'
      }));

      this.list.add(this.add.text(35, y - 6, a.description, {
        fontFamily: 'sans-serif', fontSize: '10px', color: '#b0a8c0'
      }));

      // 진행률 바
      this.list.add(this.add.rectangle(35, y + 12, SCREEN.WIDTH - 80, 5, 0x331a44).setOrigin(0));
      this.list.add(this.add.rectangle(35, y + 12, (SCREEN.WIDTH - 80) * ratio, 5,
        completed ? 0x6fcf6f : 0xf1c40f).setOrigin(0));

      this.list.add(this.add.text(SCREEN.WIDTH - 50, y + 12, `${BigNumber.format(state.progress || 0)}/${BigNumber.format(a.target)}`, {
        fontFamily: 'sans-serif', fontSize: '8px', color: '#dcd0ee'
      }).setOrigin(1, 0));

      // 보상 표시
      const r = a.reward || {};
      const parts = [];
      if (r.crystals) parts.push(`💎${r.crystals}`);
      if (r.gold) parts.push(`G${BigNumber.format(r.gold)}`);
      this.list.add(this.add.text(SCREEN.WIDTH - 35, y - 22, parts.join(' / '), {
        fontFamily: 'sans-serif', fontSize: '10px', color: completed ? '#888888' : '#cda4ff'
      }).setOrigin(1, 0));

      y += 70;
    }
    this._updatePageText();
  }

  _move(dir) {
    const totalPages = Math.ceil(this.def.length / PAGE_SIZE);
    this.page = Math.max(0, Math.min(totalPages - 1, this.page + dir));
    this._renderPage();
  }

  _updatePageText() {
    const totalPages = Math.ceil(this.def.length / PAGE_SIZE);
    if (this.pageText) this.pageText.setText(`${this.page + 1} / ${totalPages}`);
  }

  _teardown() {
    this._offs?.forEach((f) => f && f());
    this._offs = [];
    this._destroyStatsBox();
    if (this.list) this.list.destroy();
  }
}
