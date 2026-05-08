import EventBus from '../managers/EventBus.js';
import SaveManager from '../managers/SaveManager.js';

// 환생/프레스티지
export default class RebirthSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.cfg = scene.cache.json.get('rebirth');
  }

  canRebirth() {
    return (this.ctx.save.stage.bestStage || 1) >= this.cfg.config.minStageToRebirth;
  }

  expectedCrystals() {
    const stage = this.ctx.save.stage.bestStage || 1;
    const chapter = this.ctx.save.stage.chapter || 1;
    return Math.max(0, Math.floor(stage * 0.4 + chapter * 5));
  }

  perks() {
    return this.cfg.perks;
  }

  perkLevel(id) {
    return this.ctx.save.rebirthPerks[id] || 0;
  }

  perkCost(id) {
    const def = this.cfg.perks[id];
    if (!def) return Infinity;
    const lv = this.perkLevel(id);
    if (lv >= def.maxLevel) return Infinity;
    return Math.round(def.baseCost * Math.pow(def.costMul, lv));
  }

  buyPerk(id) {
    const def = this.cfg.perks[id];
    if (!def) return false;
    const lv = this.perkLevel(id);
    if (lv >= def.maxLevel) return false;
    const cost = this.perkCost(id);
    if ((this.ctx.save.wallet.crystals || 0) < cost) return false;
    this.ctx.save.wallet.crystals -= cost;
    this.ctx.save.rebirthPerks[id] = lv + 1;
    EventBus.emit('rebirth:perkBuy', { id, level: lv + 1 });
    return true;
  }

  doRebirth() {
    if (!this.canRebirth()) return false;
    const earned = this.expectedCrystals();
    const newCount = (this.ctx.save.rebirthCount || 0) + 1;

    // 보존: rebirthPerks, rebirthCount, achievements, wallet.crystals(획득분 합산), bestStage,
    //       autoUpgrade 설정 (사용자 토글 유지), stats 누적 카운터 (영구 통계는 환생 무관)
    const keepPerks = this.ctx.save.rebirthPerks || {};
    const keepCrystals = (this.ctx.save.wallet.crystals || 0) + earned;
    const keepAch = this.ctx.save.achievements || {};
    const keepBest = this.ctx.save.stage.bestStage || 1;
    const keepAuto = this.ctx.save.autoUpgrade || null;
    const keepStats = this.ctx.save.stats || null;
    const keepMissions = this.ctx.save.dailyMissions || null;
    const keepGacha = this.ctx.save.gacha || null;
    const keepBoost = this.ctx.save.boost || null;
    const keepPets = this.ctx.save.pets || null;
    const keepAtt = this.ctx.save.attendance || null;
    const keepShop = this.ctx.save.shopDailyUsed || null;
    const keepTower = this.ctx.save.tower || null;
    const keepDailyBoss = this.ctx.save.dailyBoss || null;
    const keepCostumes = this.ctx.save.costumes || null;
    const keepCodex = this.ctx.save.codex || null;
    const keepArtifacts = this.ctx.save.artifacts || null;
    const keepTitles = this.ctx.save.titles || null;
    const keepRunes = this.ctx.save.runes || null;
    const keepHeroes = this.ctx.save.heroes || null;
    const keepDungeons = this.ctx.save.dungeons || null;
    const keepSeason = this.ctx.save.season || null;

    const fresh = SaveManager.defaults();
    fresh.rebirthPerks = keepPerks;
    fresh.rebirthCount = newCount;
    fresh.wallet.crystals = keepCrystals;
    fresh.achievements = keepAch;
    fresh.stage.bestStage = keepBest;
    if (keepAuto) fresh.autoUpgrade = keepAuto;
    if (keepStats) fresh.stats = keepStats;
    if (keepMissions) {
      fresh.dailyMissions = keepMissions;
      // stage_progress 미션은 환생 시 새로 시작 — stage 1로 돌아갔으므로
      fresh.dailyMissions.stageStartToday = 1;
    }
    if (keepGacha) fresh.gacha = keepGacha;
    if (keepBoost) fresh.boost = keepBoost;
    if (keepPets) fresh.pets = keepPets;
    if (keepAtt) fresh.attendance = keepAtt;
    if (keepShop) fresh.shopDailyUsed = keepShop;
    if (keepTower) fresh.tower = keepTower;
    if (keepDailyBoss) fresh.dailyBoss = keepDailyBoss;
    if (keepCostumes) fresh.costumes = keepCostumes;
    if (keepCodex) fresh.codex = keepCodex;
    if (keepArtifacts) fresh.artifacts = keepArtifacts;
    if (keepTitles) fresh.titles = keepTitles;
    if (keepRunes) fresh.runes = keepRunes;
    if (keepHeroes) fresh.heroes = keepHeroes;
    if (keepDungeons) fresh.dungeons = keepDungeons;
    if (keepSeason) fresh.season = keepSeason;
    // deepestStage는 누적이라 그대로 유지 (이미 keepStats에 포함)

    // 시작 골드 보너스
    fresh.wallet.gold = (this.perkLevel('starting_gold') || 0) * (this.cfg.perks.starting_gold.perLevel || 50);

    // ctx.save 통째로 교체
    Object.keys(this.ctx.save).forEach((k) => delete this.ctx.save[k]);
    Object.assign(this.ctx.save, fresh);
    EventBus.emit('rebirth:done', { crystals: earned, total: keepCrystals, count: newCount });
    return true;
  }

  // 영구 효과
  getAtkMul() {
    const lv = this.perkLevel('courage_mul');
    return 1 + lv * (this.cfg.perks.courage_mul.perLevel || 0.10);
  }
  getStartMentalAdd() {
    return (this.perkLevel('starting_mental') || 0) * (this.cfg.perks.starting_mental.perLevel || 5);
  }
  getMentalDmgReduce() {
    return (this.perkLevel('mental_dmg_reduce') || 0) * (this.cfg.perks.mental_dmg_reduce.perLevel || 0.05);
  }
  getOfflineMul() {
    return 1 + (this.perkLevel('offline_bonus') || 0) * (this.cfg.perks.offline_bonus.perLevel || 0.20);
  }
  getCritAdd() {
    return (this.perkLevel('crit_perm') || 0) * (this.cfg.perks.crit_perm.perLevel || 0.01);
  }
  getTapBonusAdd() {
    return (this.perkLevel('tap_perm') || 0) * (this.cfg.perks.tap_perm?.perLevel || 0.05);
  }
  getCompanionDpsAdd() {
    return (this.perkLevel('companion_perm') || 0) * (this.cfg.perks.companion_perm?.perLevel || 0.10);
  }
  getAutoUpgradeReduce() {
    return (this.perkLevel('auto_speed') || 0) * (this.cfg.perks.auto_speed?.perLevel || 100);
  }
}
