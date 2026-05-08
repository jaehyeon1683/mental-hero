import EventBus from '../managers/EventBus.js';

// 일일 출석 — 7일 사이클. 매일 처음 BattleScene 진입 시 자동 체크.
// 연속 끊기면 streak=1로 리셋. 7일 채우면 다시 1일부터.
export default class AttendanceSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('daily-rewards')?.cycle || [];
    if (!ctx.save.attendance) ctx.save.attendance = { lastDate: '', streak: 0, totalDays: 0 };
  }

  todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  // BattleScene create 직후 호출
  checkIn() {
    const att = this.ctx.save.attendance;
    if (!att) return null;
    const today = this.todayStr();
    if (att.lastDate === today) return null; // 오늘 이미 체크인 (멱등 보장)
    const yest = this.yesterdayStr();

    if (att.lastDate === yest) {
      // 연속 — 7일 채우면 다음날 1로 리셋
      const cur = att.streak || 0;
      att.streak = cur >= 7 ? 1 : cur + 1;
    } else {
      // 끊김 또는 처음
      att.streak = 1;
    }
    att.lastDate = today;
    att.totalDays = (att.totalDays || 0) + 1;

    const rewardDef = this.def[att.streak - 1] || this.def[0];
    if (rewardDef && rewardDef.reward) this._grant(rewardDef.reward);

    EventBus.emit('attendance:checkIn', { day: att.streak, totalDays: att.totalDays, def: rewardDef });
    return rewardDef;
  }

  _grant(r) {
    if (!r) return;
    if (Number.isFinite(r.gold) && r.gold > 0) {
      this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + r.gold;
      EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: r.gold });
    }
    if (Number.isFinite(r.crystals) && r.crystals > 0) {
      this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + r.crystals;
      EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: r.crystals });
    }
  }
}
