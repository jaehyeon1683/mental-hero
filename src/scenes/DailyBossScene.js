import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';

export default class DailyBossScene extends Phaser.Scene {
  constructor() {
    super('DailyBossScene');
  }

  init(data) {
    this.ctx = data?.ctx;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.boss = this.scene.get('BattleScene').dailyBoss;
    if (!this.boss) { this.scene.stop(); return; }

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x2a0e0e, 0.96)
      .setStrokeStyle(2, 0xff5252).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.78, duration: 240 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 280 });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '🐉 오늘의 보스', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ff5252', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    const def = this.boss.todayBossDef();
    if (!def) {
      this.add.text(SCREEN.WIDTH / 2, 200, '오늘의 보스 데이터 없음', {
        fontFamily: 'sans-serif', fontSize: '14px', color: '#dcd0ee'
      }).setOrigin(0.5).setDepth(52);
      return;
    }

    // 보스 시각화
    const bossSize = 120;
    const bossColor = parseInt(def.color, 16);
    this.bossBox = this.add.rectangle(SCREEN.WIDTH / 2, 240, bossSize, bossSize, bossColor)
      .setStrokeStyle(3, 0xff5252).setDepth(52);
    this.tweens.add({
      targets: this.bossBox,
      y: 230, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });
    this.add.text(SCREEN.WIDTH / 2, 320, def.name, {
      fontFamily: 'sans-serif', fontSize: '18px', color: '#ff5252', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(53);

    // 정보
    const cfg = this.boss.def.config;
    const totalHp = (def.hp || 1000) * (cfg.hpMul || 30);
    this.add.text(SCREEN.WIDTH / 2, 350, `HP ${BigNumber.format(totalHp)}  /  ${cfg.totalSec}초 안에 도전`, {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#dcd0ee'
    }).setOrigin(0.5).setDepth(53);

    // 통계
    const dbState = this.ctx.save.dailyBoss || {};
    const bestPct = ((dbState.bestDmgPct || 0) * 100).toFixed(1);
    this.add.text(SCREEN.WIDTH / 2, 380, `최고 데미지% ${bestPct}%  /  통산 처치 ${dbState.totalKills || 0}회`, {
      fontFamily: 'sans-serif', fontSize: '10px', color: '#b0a8c0'
    }).setOrigin(0.5).setDepth(53);

    // 결과 영역
    this.resultText = this.add.text(SCREEN.WIDTH / 2, 460, '', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#ffd76b', align: 'center'
    }).setOrigin(0.5).setDepth(53);

    // 도전 버튼
    this.btnBg = this.add.rectangle(SCREEN.WIDTH / 2, 560, 240, 60,
      this.boss.canChallenge() ? 0xc73e1d : 0x3a3046)
      .setStrokeStyle(2, this.boss.canChallenge() ? 0xff5252 : 0x666666).setDepth(53);
    this.btnText = this.add.text(SCREEN.WIDTH / 2, 560,
      this.boss.canChallenge() ? '🐉 도전 (1회/일)' : '오늘 이미 도전함', {
      fontFamily: 'sans-serif', fontSize: '15px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(54);

    if (this.boss.canChallenge()) {
      this.btnBg.setInteractive({ useHandCursor: true });
      this.btnBg.on('pointerdown', () => this._challenge());
    }

    this.events.once('shutdown', () => {});
  }

  _challenge() {
    const r = this.boss.challenge();
    if (!r) return;
    this.btnBg.fillColor = 0x3a3046;
    this.btnBg.setStrokeStyle(2, 0x666666);
    this.btnBg.disableInteractive();
    this.btnText.setText('도전 완료');

    // 결과 표시
    const pct = (r.dmgPct * 100).toFixed(1);
    let txt = '';
    if (r.killed) {
      txt = `🎉 처치 성공!\n+${r.crystals}💎 / +${BigNumber.format(r.gold)} 골드`;
      this.cameras.main.flash(300, 255, 200, 100);
    } else {
      txt = `데미지 ${pct}%\n+${r.crystals}💎 / +${BigNumber.format(r.gold)} 골드`;
    }
    this.resultText.setText(txt);

    // 보스 흔들기
    this.tweens.add({
      targets: this.bossBox,
      angle: { from: -10, to: 10 },
      duration: 80, yoyo: true, repeat: 6,
      onComplete: () => {
        this.bossBox.angle = 0;
        if (r.killed) {
          this.tweens.add({
            targets: this.bossBox, alpha: 0.3, scale: 1.2, duration: 400
          });
        }
      }
    });
  }
}
