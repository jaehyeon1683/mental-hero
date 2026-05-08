import EventBus from '../managers/EventBus.js';

// 용기의 탑 — 영웅의 DPS로 자동 시뮬
// 결과 = 5분 안에 도달한 층. 도달층 비례 결정+골드 보상.
export default class TowerSystem {
  constructor(scene, ctx, deps) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('tower');
    this.growth = deps?.growth;
    this.companion = deps?.companion;
    if (!ctx.save.tower) ctx.save.tower = { lastFreeAt: 0, extraToday: 0, extraDate: '', bestLayer: 0, totalRuns: 0 };
  }

  todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  canRunFree() {
    const last = this.ctx.save.tower.lastFreeAt || 0;
    const now = Date.now();
    if (now - last < 0) return true;
    return now - last >= this.def.config.freeIntervalMs;
  }

  freeRemainingMs() {
    const last = this.ctx.save.tower.lastFreeAt || 0;
    const now = Date.now();
    if (now - last < 0) return 0;
    return Math.max(0, this.def.config.freeIntervalMs - (now - last));
  }

  _ensureExtraToday() {
    const today = this.todayStr();
    if (this.ctx.save.tower.extraDate !== today) {
      this.ctx.save.tower.extraDate = today;
      this.ctx.save.tower.extraToday = 0;
    }
  }

  canRunExtra() {
    this._ensureExtraToday();
    return (this.ctx.save.tower.extraToday || 0) < (this.def.config.extraPerDay || 2);
  }

  extraLeft() {
    this._ensureExtraToday();
    return Math.max(0, (this.def.config.extraPerDay || 2) - (this.ctx.save.tower.extraToday || 0));
  }

  // 영웅 + 동료 추정 DPS (NaN/0 가드)
  estimateDps() {
    const safe = (n, d = 0) => Number.isFinite(n) ? n : d;
    const tapBase = safe(this.growth ? this.growth.getTapBaseDmg() : 1, 1);
    const ctx = this.ctx;
    const equipAtk = safe(ctx.getEquipAtkBonus ? ctx.getEquipAtkBonus() : 0);
    const rebirthMul = safe(ctx.getRebirthAtkMul ? ctx.getRebirthAtkMul() : 1, 1);
    const tapDmg = tapBase * (1 + equipAtk) * rebirthMul;
    const tapsPerSec = this.def.config.autoTapsPerSec || 4;
    const heroPerSec = tapDmg * tapsPerSec;
    const compPerSec = safe(this.companion ? this.companion.totalDPS() : 0);
    return Math.max(1, heroPerSec + compPerSec);
  }

  // 시뮬레이션 — 5분 안에 도달 가능한 층
  simulate() {
    const cfg = this.def.config;
    const dps = Math.max(1, this.estimateDps());
    let timeLeft = cfg.totalSec;
    let layer = 0;
    let layerHp = cfg.baseHp;
    while (timeLeft > 0) {
      const kt = layerHp / dps;
      if (kt > timeLeft) break;
      timeLeft -= kt;
      layer++;
      layerHp = cfg.baseHp * Math.pow(cfg.hpMul, layer);
      if (layer > 999) break; // 안전장치
    }
    return { layer, dps, timeUsed: cfg.totalSec - timeLeft };
  }

  runFree() {
    if (!this.canRunFree()) return null;
    this.ctx.save.tower.lastFreeAt = Date.now();
    return this._run('free');
  }

  runExtra() {
    if (!this.canRunExtra()) return null;
    const cost = this.def.config.extraEntryCost || 5;
    if ((this.ctx.save.wallet.crystals || 0) < cost) return null;
    this.ctx.save.wallet.crystals -= cost;
    EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: -cost });
    this._ensureExtraToday();
    this.ctx.save.tower.extraToday = (this.ctx.save.tower.extraToday || 0) + 1;
    return this._run('extra');
  }

  _run(source) {
    const sim = this.simulate();
    const cfg = this.def.config;
    const layer = sim.layer;
    const baseCrystals = Math.floor(layer * cfg.rewardCrystalPerLayer);
    const bonusEvery5 = Math.floor(layer / 5) * (cfg.rewardCrystalBonusEvery5 || 0);
    const crystals = baseCrystals + bonusEvery5;
    const gold = layer * cfg.rewardGoldPerLayer * (this.ctx.save.stage.current || 1);

    this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + gold;
    this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + crystals;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: gold });
    EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: crystals });

    this.ctx.save.tower.totalRuns = (this.ctx.save.tower.totalRuns || 0) + 1;
    if (layer > (this.ctx.save.tower.bestLayer || 0)) {
      this.ctx.save.tower.bestLayer = layer;
    }

    const result = { source, layer, crystals, gold, dps: sim.dps, timeUsed: sim.timeUsed };
    EventBus.emit('tower:result', result);
    return result;
  }
}
