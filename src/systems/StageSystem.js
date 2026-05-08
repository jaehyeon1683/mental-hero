import EventBus from '../managers/EventBus.js';
import { pickRandom } from '../utils/format-helpers.js';

// 스테이지/챕터 진행 + 적 큐 관리
export default class StageSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.cfg = scene.cache.json.get('stages').config;
    this.chapters = scene.cache.json.get('stages').chapters;
    this.enemiesDef = scene.cache.json.get('enemies');
    this.bossesDef = scene.cache.json.get('bosses');

    const s = ctx.save.stage;
    this.stage = s.current || 1;
    this.chapter = s.chapter || 1;
    this.killCount = s.enemiesKilledOnStage || 0;
    this.bestStage = s.bestStage || 1;
    this.fleeing = false;

    this._offs = [];
    this._offs.push(EventBus.on('enemy:killed', (p) => this.onEnemyKilled(p), this));
    this._offs.push(EventBus.on('boss:killed', (p) => this.onBossKilled(p), this));
    this._offs.push(EventBus.on('mental:flee', (p) => this.onFlee(p), this));
  }

  getCurrentChapter() {
    let chapter = this.chapters[0];
    for (const c of this.chapters) {
      if (this.stage >= c.minStage && this.stage <= c.maxStage) {
        chapter = c;
        break;
      }
      if (this.stage > c.maxStage) chapter = c; // 마지막 챕터 이후
    }
    this.chapter = chapter.id;
    return chapter;
  }

  getEnemyMuls() {
    // 스테이지가 깊어질수록 HP/공격력/보상 증가
    const s = Math.max(0, this.stage - 1);
    const hpMul = Math.pow(this.cfg.hpScaling, s);
    const atkMul = Math.pow(this.cfg.atkScaling, s);
    const rewardMul = Math.pow(this.cfg.rewardScaling, s);
    return { hpMul, atkMul, rewardMul };
  }

  spawnNext() {
    if (this.fleeing) return null;
    const ch = this.getCurrentChapter();
    const enemiesPer = this.cfg.enemiesPerStage;
    const isBossStage = this.stage % this.cfg.bossEveryStage === 0;

    if (isBossStage && this.killCount >= enemiesPer) {
      // 보스 스폰 신호
      const def = this.bossesDef[ch.boss];
      const muls = this.getEnemyMuls();
      EventBus.emit('stage:bossReady', { def, ...muls, chapter: ch });
      return { boss: true, def };
    }

    if (this.killCount >= enemiesPer) {
      // 일반 스테이지 클리어 → 다음 스테이지
      this.advanceStage();
    }

    const id = pickRandom(ch.enemies);
    const def = this.enemiesDef[id];
    const muls = this.getEnemyMuls();
    EventBus.emit('stage:enemySpawn', { def, ...muls, chapter: ch });
    return { boss: false, def };
  }

  advanceStage() {
    this.stage += 1;
    this.killCount = 0;
    if (this.stage > this.bestStage) this.bestStage = this.stage;
    this.ctx.save.stage.current = this.stage;
    this.ctx.save.stage.enemiesKilledOnStage = 0;
    this.ctx.save.stage.bestStage = this.bestStage;
    const ch = this.getCurrentChapter();
    this.ctx.save.stage.chapter = ch.id;
    EventBus.emit('stage:next', { stage: this.stage, chapter: ch });
  }

  onEnemyKilled(p) {
    this.killCount += 1;
    this.ctx.save.stage.enemiesKilledOnStage = this.killCount;
    EventBus.emit('stage:progress', {
      killed: this.killCount,
      total: this.cfg.enemiesPerStage,
      stage: this.stage,
      chapter: this.chapter
    });
  }

  onBossKilled(p) {
    // 보스 처치 = 스테이지 강제 진행
    this.killCount = this.cfg.enemiesPerStage; // 모두 채움
    this.advanceStage();
  }

  onFlee(p) {
    this.fleeing = true;
    const back = p?.stageBack ?? 2;
    this.stage = Math.max(1, this.stage - back);
    this.killCount = 0;
    this.ctx.save.stage.current = this.stage;
    this.ctx.save.stage.enemiesKilledOnStage = 0;
    const ch = this.getCurrentChapter();
    this.ctx.save.stage.chapter = ch.id;
    EventBus.emit('stage:next', { stage: this.stage, chapter: ch, fled: true });
    // 도망 연출 끝나면 외부에서 이 플래그 풀어줘야 함
    this.scene.time.delayedCall(2000, () => { this.fleeing = false; });
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
