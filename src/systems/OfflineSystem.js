import EventBus from '../managers/EventBus.js';

// 오프라인 보상 — 동료 DPS 기반으로 가상 처치 + 골드/EXP + 멘탈 회복
// stagesCfg 인자로 hpScaling/rewardScaling 동기화 (데이터 변경 시 자동 따라감)
export default class OfflineSystem {
  static computeReward(save, companionSystem, mentalCfg, offlineMul = 1, stagesCfg = null) {
    const safe = (n, def = 0) => (Number.isFinite(n) ? n : def);
    const last = safe(save?.lastPlay, Date.now());
    const now = Date.now();
    const sec = Math.max(0, Math.floor((now - last) / 1000));
    if (!Number.isFinite(sec) || sec < 60) {
      return { sec: 0, gold: 0, mental: 0, kills: 0 };
    }
    const capHours = Number.isFinite(mentalCfg?.offlineCapHours) ? mentalCfg.offlineCapHours : 8;
    const cappedSec = Math.min(sec, 60 * 60 * capHours);
    const dps = safe(companionSystem ? companionSystem.totalDPS() : 0);
    const stage = Math.max(1, safe(save?.stage?.current, 1));
    const hpScaling = safe(stagesCfg?.hpScaling, 1.12);
    const rewardScaling = safe(stagesCfg?.rewardScaling, 1.13);
    const avgHp = Math.max(20, 60 * Math.pow(hpScaling, stage - 1));
    const kills = dps > 0 && Number.isFinite(avgHp) ? Math.floor((dps * cappedSec) / avgHp) : 0;
    const goldPerKill = 5 * Math.pow(rewardScaling, stage - 1);
    const offMul = Number.isFinite(offlineMul) && offlineMul > 0 ? offlineMul : 1;
    const gold = Math.max(0, Math.floor(safe(kills) * safe(goldPerKill) * offMul));
    const hours = cappedSec / 3600;
    const recoveryPerHour = safe(mentalCfg?.recovery?.offlineRestPerHour, 30);
    const mental = Math.max(0, Math.floor(hours * recoveryPerHour));

    return {
      sec: safe(cappedSec),
      gold: safe(gold),
      mental: safe(mental),
      kills: safe(kills)
    };
  }

  static apply(scene, save, reward) {
    if (!reward) return;
    if (reward.gold > 0) {
      save.wallet.gold += reward.gold;
      EventBus.emit('gold:change', { cur: save.wallet.gold, delta: reward.gold });
    }
    if (reward.mental > 0) {
      EventBus.emit('mental:bardTick', { amount: reward.mental });
    }
    EventBus.emit('offline:reward', reward);
  }
}
