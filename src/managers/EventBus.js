// 전역 이벤트 버스 (모든 시스템 간 통신 단일 채널)
class EventBus {
  constructor() {
    this.emitter = null;
  }

  init(scene) {
    if (!this.emitter) {
      this.emitter = new Phaser.Events.EventEmitter();
    }
  }

  on(event, fn, ctx) {
    this._ensure();
    this.emitter.on(event, fn, ctx);
    return () => this.emitter.off(event, fn, ctx);
  }

  once(event, fn, ctx) {
    this._ensure();
    this.emitter.once(event, fn, ctx);
  }

  off(event, fn, ctx) {
    if (!this.emitter) return;
    this.emitter.off(event, fn, ctx);
  }

  emit(event, payload) {
    this._ensure();
    this.emitter.emit(event, payload);
  }

  _ensure() {
    if (!this.emitter) {
      this.emitter = new Phaser.Events.EventEmitter();
    }
  }
}

export default new EventBus();
