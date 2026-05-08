import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import BigNumber from '../managers/BigNumber.js';
import { formatTime } from '../utils/format-helpers.js';

const GRADE_LABEL = {
  common: '일반',
  rare: '희귀',
  epic: '영웅',
  legendary: '전설',
  mythic: '신화'
};
const GRADE_COLOR = {
  common: 0x8c9bab,
  rare: 0x4fc3f7,
  epic: 0xb085f5,
  legendary: 0xffd76b,
  mythic: 0xff5252
};
const GRADE_TEXT_COLOR = {
  common: '#a3e3a3',
  rare: '#4fc3f7',
  epic: '#cda4ff',
  legendary: '#ffd76b',
  mythic: '#ff5252'
};

export default class GachaScene extends Phaser.Scene {
  constructor() {
    super('GachaScene');
  }

  init(data) {
    this.ctx = data?.ctx;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    this.gacha = this.scene.get('BattleScene').gacha;
    if (!this.gacha) { this.scene.stop(); return; }

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x1a0f2a, 0.96)
      .setStrokeStyle(2, 0xb085f5).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.78, duration: 240 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 280, ease: 'Cubic.easeOut' });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '🎁 운명의 상자', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffd76b', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    // 확률 안내
    const rates = this.scene.get('BattleScene').cache.json.get('gacha').rates;
    let rateText = '확률: ';
    rateText += `일반 ${(rates.common * 100).toFixed(0)}%  `;
    rateText += `희귀 ${(rates.rare * 100).toFixed(0)}%  `;
    rateText += `영웅 ${(rates.epic * 100).toFixed(0)}%  `;
    rateText += `전설 ${(rates.legendary * 100).toFixed(0)}%  `;
    rateText += `신화 ${(rates.mythic * 100).toFixed(0)}%`;
    this.add.text(SCREEN.WIDTH / 2, 110, rateText, {
      fontFamily: 'sans-serif', fontSize: '10px', color: '#b0a8c0'
    }).setOrigin(0.5).setDepth(52);

    // 상자 placeholder (탭하면 열림)
    this.box = this.add.rectangle(SCREEN.WIDTH / 2, 250, 130, 130, 0xb085f5, 0.95)
      .setStrokeStyle(3, 0xffd76b).setDepth(52);
    this.boxText = this.add.text(SCREEN.WIDTH / 2, 250, '🎁', {
      fontFamily: 'sans-serif', fontSize: '64px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53);
    this.tweens.add({
      targets: this.box,
      y: 240,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // 결과 표시 영역
    this.resultBg = this.add.rectangle(SCREEN.WIDTH / 2, 400, SCREEN.WIDTH - 60, 140, 0x281a3f, 0.85)
      .setStrokeStyle(1, 0x6c5b87).setDepth(52).setAlpha(0);
    this.resultGrade = this.add.text(SCREEN.WIDTH / 2, 360, '', {
      fontFamily: 'sans-serif', fontSize: '20px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(53);
    this.resultDetail = this.add.text(SCREEN.WIDTH / 2, 400, '', {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#dcd0ee', align: 'center'
    }).setOrigin(0.5).setDepth(53);

    // 버튼 영역
    this.freeBtn = this._makeButton(SCREEN.WIDTH / 2, 555, 230, 56, '무료 가챠', () => this._tryFree());
    this.adBtn = this._makeButton(SCREEN.WIDTH / 2, 625, 230, 56, '광고 시청', () => this._tryAd());

    // 카운트 표시
    this.freeCount = this.add.text(SCREEN.WIDTH / 2, 530, '', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#a3e3a3'
    }).setOrigin(0.5).setDepth(53);
    this.adCount = this.add.text(SCREEN.WIDTH / 2, 600, '', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#ffd76b'
    }).setOrigin(0.5).setDepth(53);

    this._refreshCounters();
    this._refreshTimer = this.time.addEvent({
      delay: 1000, loop: true,
      callback: () => this._refreshCounters()
    });

    this.events.once('shutdown', () => this._teardown());
    this.events.once('destroy', () => this._teardown());
  }

  _makeButton(x, y, w, h, label, onTap) {
    const bg = this.add.rectangle(x, y, w, h, 0x4d3a6a)
      .setStrokeStyle(2, 0x9c87c4).setDepth(53)
      .setInteractive({ useHandCursor: true });
    const t = this.add.text(x, y, label, {
      fontFamily: 'sans-serif', fontSize: '15px', color: '#ffffff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(54);
    bg.on('pointerdown', () => {
      this.tweens.add({ targets: [bg, t], scale: { from: 0.94, to: 1 }, duration: 100 });
      onTap();
    });
    return { bg, text: t };
  }

  _refreshCounters() {
    if (!this.freeBtn || !this.freeBtn.bg.scene) return;
    if (this.gacha.canRollFree()) {
      this.freeCount.setText('무료 1회 사용 가능');
      this.freeBtn.bg.fillColor = 0x2d8c3a;
      this.freeBtn.bg.setStrokeStyle(2, 0x6fcf6f);
      this.freeBtn.text.setText('🎁 무료 가챠');
    } else {
      const remain = this.gacha.freeRemainingMs();
      this.freeCount.setText(`다음 무료까지 ${formatTime(Math.ceil(remain / 1000))}`);
      this.freeBtn.bg.fillColor = 0x3a3046;
      this.freeBtn.bg.setStrokeStyle(2, 0x666666);
      this.freeBtn.text.setText('대기 중...');
    }

    const left = this.gacha.adRollsLeft();
    if (left > 0 && this.gacha.canRollAd()) {
      this.adCount.setText(`광고 ${left}회 남음`);
      this.adBtn.bg.fillColor = 0xb38a00;
      this.adBtn.bg.setStrokeStyle(2, 0xffd76b);
      this.adBtn.text.setText('📺 광고 시청 (1회 추가)');
    } else if (left > 0) {
      const remain = this.gacha.adRemainingMs();
      this.adCount.setText(`광고 쿨다운 ${formatTime(Math.ceil(remain / 1000))}  (남음 ${left}회)`);
      this.adBtn.bg.fillColor = 0x3a3046;
      this.adBtn.bg.setStrokeStyle(2, 0x666666);
      this.adBtn.text.setText('대기 중...');
    } else {
      this.adCount.setText('오늘 광고 모두 사용');
      this.adBtn.bg.fillColor = 0x3a3046;
      this.adBtn.bg.setStrokeStyle(2, 0x666666);
      this.adBtn.text.setText('내일 다시');
    }
  }

  _tryFree() {
    const result = this.gacha.rollFree();
    if (!result) return;
    this._showResult(result);
  }

  _tryAd() {
    const result = this.gacha.rollAd();
    if (!result) return;
    this._showResult(result);
  }

  _showResult(result) {
    const grade = result.grade;
    const reward = result.reward;
    const color = GRADE_COLOR[grade] || 0xb085f5;
    const textColor = GRADE_TEXT_COLOR[grade] || '#ffffff';

    // 상자 흔들기
    this.tweens.add({
      targets: this.box,
      angle: { from: -8, to: 8 },
      duration: 80,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        this.box.angle = 0;
        // 색 바뀜
        this.box.fillColor = color;
        this.cameras.main.flash(180, 255, 255, 100);
      }
    });

    // 결과 영역 표시
    this.resultBg.setAlpha(0);
    this.resultBg.setStrokeStyle(2, color);
    this.tweens.add({
      targets: this.resultBg,
      alpha: 0.9,
      duration: 400,
      delay: 600
    });

    let detail = '';
    if (reward.type === 'gold') detail = `+${BigNumber.format(reward.amount || 0)} 골드`;
    else if (reward.type === 'crystals') detail = `+${reward.amount} 결정💎`;
    else if (reward.type === 'equipment' && reward.itemName) detail = `${reward.itemName} 획득!`;
    else if (reward.type === 'equipment' && reward.duplicateGold) detail = `중복 → +${BigNumber.format(reward.duplicateGold)} 골드`;
    else if (reward.type === 'package') detail = `+${BigNumber.format(reward.gold || 0)} 골드\n+${reward.crystals} 결정💎`;
    else detail = '...';

    this.resultGrade.setText(`${reward.label || GRADE_LABEL[grade] || grade}`);
    this.resultGrade.setColor(textColor);
    this.resultDetail.setText(detail);
    this.resultDetail.setColor(textColor);

    this.resultGrade.setAlpha(0);
    this.resultDetail.setAlpha(0);
    this.tweens.add({
      targets: [this.resultGrade, this.resultDetail],
      alpha: 1,
      duration: 400,
      delay: 700
    });

    this._refreshCounters();
  }

  _teardown() {
    if (this._refreshTimer) this._refreshTimer.remove();
  }
}
