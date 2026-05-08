import EventBus from '../managers/EventBus.js';

// 던전 시스템 — 광산(passive) + 어비스(자동 시뮬) + 레이드(주 1회).
// 백그라운드 자동 — 입장 시점 검사, 가능하면 즉시 보상.
export default class DungeonSystem {
  constructor(scene, ctx, deps = {}) {
    this.scene = scene;
    this.ctx = ctx;
    this.growth = deps.growth;
    this.companion = deps.companion;
    this.cfg = scene.cache.json.get('dungeons') || {};

    if (!ctx.save.dungeons) ctx.save.dungeons = {};
    if (!ctx.save.dungeons.mine) ctx.save.dungeons.mine = { lastCollect: 0, totalCollects: 0 };
    if (!ctx.save.dungeons.abyss) ctx.save.dungeons.abyss = { lastChallenge: 0, bestLayer: 0, totalRuns: 0 };
    if (!ctx.save.dungeons.raid) ctx.save.dungeons.raid = { lastChallenge: 0, bestDmgPct: 0, totalRuns: 0 };

    // 부팅 시 1회 자동 정산 (24시간 지났으면 자동 보상)
    scene.time.delayedCall(2000, () => {
      this._tryAutoCollect('mine');
      this._tryAutoChallenge('abyss');
      this._tryAutoChallenge('raid');
    });
  }

  // 광산 — 24시간 지났으면 자동 채굴
  _tryAutoCollect(type) {
    if (type !== 'mine') return;
    const cfg = this.cfg.mine; if (!cfg) return;
    const state = this.ctx.save.dungeons.mine;
    const now = Date.now();
    if (now - (state.lastCollect || 0) < (cfg.intervalMs || 86400000)) return;
    const stage = Math.max(1, this.ctx.save.stage?.current || 1);
    const rebirth = this.ctx.save.rebirthCount || 0;
    const gold = (cfg.rewardGoldBase || 0) + (cfg.rewardGoldPerStage || 0) * stage;
    const crystals = (cfg.rewardCrystalsBase || 0) + (cfg.rewardCrystalsPerRebirth || 0) * rebirth;
    if (!this.ctx.save.wallet) this.ctx.save.wallet = { gold: 0, crystals: 0 };
    this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + gold;
    this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + crystals;
    state.lastCollect = now;
    state.totalCollects = (state.totalCollects || 0) + 1;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: gold });
    EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: crystals });
    EventBus.emit('dungeon:reward', {
      type: 'mine',
      name: cfg.name,
      icon: cfg.icon,
      gold, crystals
    });
  }

  // 어비스 / 레이드 — 24시간 또는 7일 지났으면 자동 도전
  _tryAutoChallenge(type) {
    const cfg = this.cfg[type]; if (!cfg) return;
    const state = this.ctx.save.dungeons[type];
    const now = Date.now();
    if (now - (state.lastChallenge || 0) < (cfg.intervalMs || 86400000)) return;

    if (type === 'abyss') this._runAbyss(cfg, state);
    else if (type === 'raid') this._runRaid(cfg, state);

    state.lastChallenge = now;
  }

  _estDps() {
    let dps = 0;
    // 동료 누적 DPS
    const compDef = this.scene.cache.json.get('companions') || {};
    const hired = this.ctx.save.companions?.hired || [];
    for (const id of hired) {
      const def = compDef[id]; if (!def) continue;
      const lv = this.ctx.save.companions?.levels?.[id] || 1;
      const base = (def.baseDPS || 0) * Math.pow(def.perLevelMul || 1.1, lv - 1);
      const ms = def.atkMs || 1000;
      dps += base * (1000 / ms);
    }
    // 영웅 탭 추정 (5탭/초 가정)
    if (this.growth) {
      const tap = this.growth.getTapBaseDmg ? this.growth.getTapBaseDmg() : 1;
      dps += tap * 5;
    }
    return Math.max(1, dps);
  }

  _runAbyss(cfg, state) {
    const dps = this._estDps();
    const totalDps = dps * (cfg.totalSec || 600);
    let layer = 0;
    let layerHp = cfg.baseHp || 1000000;
    let cumHp = 0;
    while (cumHp + layerHp <= totalDps && layer < 200) {
      cumHp += layerHp;
      layer++;
      layerHp *= (cfg.hpMul || 1.5);
    }
    if (layer > (state.bestLayer || 0)) state.bestLayer = layer;
    state.totalRuns = (state.totalRuns || 0) + 1;

    // 보상 — 도달층 + 마일스톤
    let crystals = (cfg.rewardCrystalsPerLayer || 1) * layer;
    let gold = (cfg.rewardGoldPerLayer || 100000) * layer;
    if (Array.isArray(cfg.milestones)) {
      for (const m of cfg.milestones) {
        if (layer >= m.layer) {
          crystals += m.crystals || 0;
          gold += m.gold || 0;
        }
      }
    }

    if (!this.ctx.save.wallet) this.ctx.save.wallet = { gold: 0, crystals: 0 };
    this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + gold;
    this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + crystals;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: gold });
    EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: crystals });
    EventBus.emit('dungeon:reward', {
      type: 'abyss',
      name: cfg.name,
      icon: cfg.icon,
      layer, gold, crystals
    });
  }

  _runRaid(cfg, state) {
    const dps = this._estDps();
    const totalDmg = dps * 300; // 5분 시뮬
    const bossHp = cfg.bossHp || 1000000000;
    const dmgPct = Math.min(100, Math.round((totalDmg / bossHp) * 100));
    if (dmgPct > (state.bestDmgPct || 0)) state.bestDmgPct = dmgPct;
    state.totalRuns = (state.totalRuns || 0) + 1;

    const crystals = (cfg.rewardCrystalsBase || 50) + Math.floor(dmgPct / 10) * (cfg.rewardCrystalsPer10Pct || 10);
    const gold = (cfg.rewardGoldBase || 5000000) * Math.max(1, Math.floor(dmgPct / 10));
    if (!this.ctx.save.wallet) this.ctx.save.wallet = { gold: 0, crystals: 0 };
    this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + gold;
    this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + crystals;
    EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: gold });
    EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: crystals });
    EventBus.emit('dungeon:reward', {
      type: 'raid',
      name: cfg.name,
      icon: cfg.icon,
      dmgPct, gold, crystals
    });
  }

  destroy() {}
}
