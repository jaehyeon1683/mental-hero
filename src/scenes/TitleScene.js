import { SCREEN, COLORS } from '../config/constants.js';
import SaveManager from '../managers/SaveManager.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    const cx = SCREEN.WIDTH / 2;
    const cy = SCREEN.HEIGHT / 2;

    this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, COLORS.bg).setOrigin(0);

    // 제목
    this.add.text(cx, cy - 220, '멘탈용사 키우기', {
      fontFamily: 'sans-serif',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#ffffff',
      align: 'center'
    }).setOrigin(0.5);

    this.add.text(cx, cy - 175, '겁쟁이 용사를 마왕까지', {
      fontFamily: 'sans-serif',
      fontSize: '14px',
      color: '#b0a8c0'
    }).setOrigin(0.5);

    // 용사 (placeholder)
    const heroBox = this.add.rectangle(cx, cy - 60, 64, 64, COLORS.heroBody);
    heroBox.setStrokeStyle(2, 0x000000);

    // 떨림 애니메이션 (불안한 표정 연출)
    this.tweens.add({
      targets: heroBox,
      x: { from: cx - 2, to: cx + 2 },
      duration: 120,
      yoyo: true,
      repeat: -1
    });

    this.add.text(cx, cy + 5, '"저... 저요? 용사가요?"', {
      fontFamily: 'sans-serif',
      fontSize: '14px',
      color: '#dcd0ee'
    }).setOrigin(0.5);

    // START 버튼
    const btn = this.add.rectangle(cx, cy + 140, 220, 60, COLORS.panel)
      .setStrokeStyle(2, COLORS.panelLine)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add.text(cx, cy + 140, '시작', {
      fontFamily: 'sans-serif',
      fontSize: '22px',
      color: '#ffffff'
    }).setOrigin(0.5);

    btn.on('pointerdown', () => {
      btn.setFillStyle(0x4d3a6a);
      this.time.delayedCall(80, () => {
        const save = SaveManager.load();
        this.scene.start('BattleScene', { save });
      });
    });

    // 저장 초기화
    const reset = this.add.text(cx, cy + 220, '데이터 초기화', {
      fontFamily: 'sans-serif',
      fontSize: '12px',
      color: '#7a6e94'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    reset.on('pointerdown', () => {
      SaveManager.reset();
      reset.setText('초기화 완료. 다시 시작 누르세요.');
    });
  }
}
