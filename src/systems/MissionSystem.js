import EventBus from '../managers/EventBus.js';

// 일일 미션 — 매일 자정(로컬) 3개 새로 선정. 진행 자동 추적, 완료 시 보상.
export default class MissionSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;
    this.def = scene.cache.json.get('missions');
    if (!ctx.save.dailyMissions) ctx.save.dailyMissions = { date: '', list: [] };
    const dm = ctx.save.dailyMissions;

    this.ensureToday();

    // 시간 누적값을 save 안에 보존 (앱 재시작 시 복원)
    dm.mentalHighSec = dm.mentalHighSec || 0;
    dm.noFleeSec = dm.noFleeSec || 0;
    if (typeof dm.stageStartToday !== 'number') dm.stageStartToday = ctx.save.stage.current || 1;
    this._stageStartToday = dm.stageStartToday;
    this._mentalHighSec = dm.mentalHighSec;
    this._noFleeSec = dm.noFleeSec;

    // _tick 자정 체크 비용 절약: 60초 간격
    this._secCounter = 0;

    this._offs = [];
    this._offs.push(EventBus.on('enemy:killed', () => this._inc('kill_count', 1), this));
    this._offs.push(EventBus.on('boss:killed', () => this._inc('boss_kill', 1), this));
    this._offs.push(EventBus.on('stage:next', (p) => this._onStage(p), this));
    this._offs.push(EventBus.on('enemy:hit', (p) => this._inc('damage_total', p?.dmg || 0), this));
    this._offs.push(EventBus.on('boss:hit', (p) => this._inc('damage_total', p?.dmg || 0), this));
    this._offs.push(EventBus.on('encourage:done', () => this._inc('encourage', 1), this));
    this._offs.push(EventBus.on('gold:change', (p) => {
      if (Number.isFinite(p?.delta) && p.delta > 0) this._inc('gold_earn', p.delta);
    }, this));
    this._offs.push(EventBus.on('mental:flee', () => {
      this._noFleeSec = 0;
      this.ctx.save.dailyMissions.noFleeSec = 0;
      this._setProgress('no_flee_time', 0);
    }, this));

    // 1초 tick — 시간 기반 미션 (no_flee_time, mental_high_time)
    this._tickTimer = scene.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => this._tick()
    });

    // 멘탈 변화 구독 — 80 이상이면 카운트
    this._mentalCur = 0;
    this._mentalMax = 100;
    this._offs.push(EventBus.on('mental:change', (p) => {
      this._mentalCur = p.cur;
      this._mentalMax = p.max;
    }, this));

    EventBus.emit('mission:list', { list: ctx.save.dailyMissions.list });
  }

  todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  ensureToday() {
    const today = this.todayStr();
    const dm = this.ctx.save.dailyMissions;
    if (dm.date === today && dm.list.length > 0) return;
    // 새 날 — 새 3개 선정
    const pool = this.def.pool || [];
    const perDay = this.def.perDay || 3;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const picked = shuffled.slice(0, perDay).map((m) => ({
      id: m.id, name: m.name, description: m.description,
      type: m.type, target: m.target, reward: m.reward,
      progress: 0, claimed: false, completed: false
    }));
    dm.date = today;
    dm.list = picked;
    dm.stageStartToday = this.ctx.save.stage.current || 1;
    dm.mentalHighSec = 0;
    dm.noFleeSec = 0;
    this._stageStartToday = dm.stageStartToday;
    this._mentalHighSec = 0;
    this._noFleeSec = 0;
    EventBus.emit('mission:reset', { list: picked });
  }

  // 같은 type의 미션 진행 +amount
  _inc(type, amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const list = this.ctx.save.dailyMissions.list || [];
    let changed = false;
    for (const m of list) {
      if (m.type !== type || m.completed) continue;
      m.progress = Math.min(m.target, (m.progress || 0) + amount);
      if (m.progress >= m.target) {
        m.completed = true;
        this._claim(m);
      }
      changed = true;
    }
    if (changed) EventBus.emit('mission:progress', { list });
  }

  _setProgress(type, value) {
    const list = this.ctx.save.dailyMissions.list || [];
    let changed = false;
    for (const m of list) {
      if (m.type !== type || m.completed) continue;
      const next = Math.min(m.target, value);
      if (next !== m.progress) {
        m.progress = next;
        changed = true;
        if (m.progress >= m.target) {
          m.completed = true;
          this._claim(m);
        }
      }
    }
    if (changed) EventBus.emit('mission:progress', { list });
  }

  _onStage(p) {
    const cur = p?.stage || 1;
    const delta = Math.max(0, cur - this._stageStartToday);
    this._setProgress('stage_progress', delta);
  }

  _tick() {
    // 자정 갱신 체크는 60초에 1회만 (Date 객체 생성 비용 절약)
    this._secCounter = (this._secCounter + 1) % 60;
    if (this._secCounter === 0) {
      const today = this.todayStr();
      if (this.ctx.save.dailyMissions.date !== today) {
        this.ensureToday();
      }
    }

    const dm = this.ctx.save.dailyMissions;

    // no_flee_time — 매초 +1
    this._noFleeSec += 1;
    dm.noFleeSec = this._noFleeSec;
    this._setProgress('no_flee_time', this._noFleeSec);

    // mental_high_time — 멘탈 80% 이상이면 +1, 아니면 그대로
    if (this._mentalMax > 0 && (this._mentalCur / this._mentalMax) >= 0.8) {
      this._mentalHighSec += 1;
      dm.mentalHighSec = this._mentalHighSec;
      this._setProgress('mental_high_time', this._mentalHighSec);
    }
  }

  _claim(m) {
    if (m.claimed) return;
    m.claimed = true;
    const gold = m.reward?.gold || 0;
    if (gold > 0) {
      this.ctx.save.wallet.gold = (this.ctx.save.wallet.gold || 0) + gold;
      EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: gold });
    }
    EventBus.emit('mission:done', { mission: m, reward: m.reward });
  }

  destroy() {
    if (this._tickTimer) this._tickTimer.remove();
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
