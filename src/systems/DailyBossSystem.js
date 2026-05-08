import EventBus from '../managers/EventBus.js';

// 일일 보스 — 매일 자정 새 보스 (챕터 보스 강화 로테이션). 일일 1회.
export default class DailyBossSystem {
  constructor(scene, ctx, deps) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('daily-boss');
    this.bossesDef = scene.cache.json.get('bosses');
    this.growth = deps?.growth;
    this.companion = deps?.companion;
    this.tower = deps?.tower;
    if (!ctx.save.dailyBoss) ctx.save.dailyBoss = { date: '', challenged: false, bestDmgPct: 0, totalKills: 0 };
    this._ensureToday();
  }

  todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  // YYYY-MM-DD → 일수 (간단 시드)
  _dayNumber() {
    const d = new Date();
    const epoch = new Date(2024, 0, 1);
    return Math.floor((d - epoch) / (24 * 3600 * 1000));
  }

  _ensureToday() {
    const today = this.todayStr();
    if (this.ctx.save.dailyBoss.date !== today) {
      this.ctx.save.dailyBoss.date = today;
      this.ctx.save.dailyBoss.challenged = false;
    }
  }

  todayBossDef() {
    const rot = this.def.rotation || [];
    if (!rot.length) return null;
    const idx = this._dayNumber() % rot.length;
    const id = rot[idx];
    return this.bossesDef[id];
  }

  canChallenge() {
    this._ensureToday();
    return !this.ctx.save.dailyBoss.challenged;
  }

  challenge() {
    this._ensureToday();
    if (!this.canChallenge()) return null;
    const boss = this.todayBossDef();
    if (!boss) return null;

    const cfg = this.def.config;
    const totalHp = Math.max(1, (boss.hp || 1000) * (cfg.hpMul || 30));
    let dps = this.tower ? this.tower.estimateDps() : 100;
    if (!Number.isFinite(dps) || dps <= 0) dps = 100;
    const dealtDmg = dps * (cfg.totalSec || 300);
    const dmgPct = Math.min(1, dealtDmg / totalHp);
    const killed = dmgPct >= 1;

    this.ctx.save.dailyBoss.challenged = true;
    if (dmgPct > (this.ctx.save.dailyBoss.bestDmgPct || 0)) {
      this.ctx.save.dailyBoss.bestDmgPct = dmgPct;
    }
    if (killed) {
      this.ctx.save.dailyBoss.totalKills = (this.ctx.save.dailyBoss.totalKills || 0) + 1;
    }

    // 보상: 데미지% × 풀보상 또는 처치 시 큰 보상
    const stage = this.ctx.save.stage.current || 1;
    const crystals = killed
      ? Math.floor(cfg.rewardCrystalsPerKill || 8)
      : Math.floor((cfg.rewardCrystalsBase || 5) * dmgPct);
    const gold = killed
      ? Math.floor((cfg.rewardGoldPerKill || 30000) * stage / 50 + cfg.rewardGoldBase)
      : Math.floor((cfg.rewardGoldBase || 5000) * dmgPct);

    if (gold > 0) {
      this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + gold;
      EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: gold });
    }
    if (crystals > 0) {
      this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + crystals;
      EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: crystals });
    }

    const result = {
      boss,
      totalHp,
      dealtDmg: Math.min(totalHp, dealtDmg),
      dmgPct,
      killed,
      crystals, gold, dps
    };
    EventBus.emit('dailyBoss:result', result);
    return result;
  }
}
