// 챕터 클리어/도망 결과 모달 — 현재는 BattleScene 내 토스트로 처리하므로 placeholder
export default class ResultScene extends Phaser.Scene {
  constructor() {
    super('ResultScene');
  }

  create() {
    this.scene.stop();
  }
}
