// BossScene은 BattleScene 내부에서 보스 처리하므로,
// 본 씬은 향후 별도 보스 연출/모달이 필요할 때를 위한 placeholder.
export default class BossScene extends Phaser.Scene {
  constructor() {
    super('BossScene');
  }

  create() {
    this.scene.stop();
  }
}
