import EventBus from '../managers/EventBus.js';
import { pickRandom } from '../utils/format-helpers.js';

// 감정/이벤트 → 대사 라우팅
export default class DialogueSystem {
  constructor(scene) {
    this.scene = scene;
    this.dialogues = scene.cache.json.get('dialogues');
    this._lastTierEmit = 0;
    this._lastKillEmit = 0;
    this._offs = [];
    this._offs.push(EventBus.on('mental:tierChange', (p) => this.onTier(p), this));
    this._offs.push(EventBus.on('encourage:done', () => this.emitLine(pickRandom(this.dialogues.encourageReply), 'reply'), this));
    this._offs.push(EventBus.on('enemy:killed', (p) => this.onKill(p), this));
    this._offs.push(EventBus.on('boss:appear', () => this.emitLine(pickRandom(this.dialogues.bossIntro), 'fear'), this));
    this._offs.push(EventBus.on('boss:killed', (p) => this.onBossKill(p), this));
    this._offs.push(EventBus.on('mental:flee', () => this.emitLine(pickRandom(this.dialogues.byTier.flee), 'flee'), this));
    this._offs.push(EventBus.on('level:up', () => this.emitLine(pickRandom(this.dialogues.levelUp), 'awake'), this));
  }

  onTier(p) {
    const lines = this.dialogues.byTier[p.to];
    if (!lines || !lines.length) return;
    // 너무 자주 못 나오게 600ms 디바운스
    const now = this.scene.time.now;
    if (now - this._lastTierEmit < 600) return;
    this._lastTierEmit = now;
    this.emitLine(pickRandom(lines), p.to);
  }

  onKill(p) {
    const tierKey = p.tier === 'weak' ? 'weak' : (p.tier === 'normal' || p.tier === 'strong' || p.tier === 'elite') ? (p.tier === 'normal' ? 'normal' : 'strong') : 'normal';
    const lines = this.dialogues.killByTier[tierKey] || this.dialogues.killByTier.weak;
    const now = this.scene.time.now;
    // 처치 대사는 모든 적마다 나오면 시끄러움 → 5초 쿨다운
    if (now - this._lastKillEmit < 5000) return;
    this._lastKillEmit = now;
    this.emitLine(pickRandom(lines), 'normal');
  }

  onBossKill(p) {
    const line = p?.deathLine || pickRandom(this.dialogues.bossKill);
    this.emitLine(line, 'awake');
  }

  emitLine(text, mood = 'normal', durationMs = 2400) {
    if (!text) return;
    EventBus.emit('dialogue:line', { text, mood, durationMs });
  }

  destroy() {
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
