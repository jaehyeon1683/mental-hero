import BigNumber from '../managers/BigNumber.js';

// 데미지 숫자 풀링 + 화면 위로 떠오름
export default class DamagePopup {
  constructor(scene) {
    this.scene = scene;
    this.pool = [];
    this.maxPool = 24;
  }

  show(x, y, dmg, opt = {}) {
    const isCrit = !!opt.crit;
    const isMiss = !!opt.miss;
    const text = isMiss ? 'MISS' : BigNumber.format(dmg);
    const color = isMiss ? '#7a8a9a' : (isCrit ? '#ffd76b' : '#ffeb3b');
    const size = isCrit ? '28px' : '17px';

    let t = this.pool.find((p) => !p.active);
    if (!t) {
      if (this.pool.length < this.maxPool) {
        // 신규 생성
        t = this.scene.add.text(x, y, text, {
          fontFamily: 'sans-serif',
          fontSize: size,
          color,
          fontStyle: isCrit ? 'bold' : 'normal',
          stroke: '#000000',
          strokeThickness: 3
        }).setOrigin(0.5).setDepth(40);
        this.pool.push(t);
      } else {
        // 풀 가득 — 가장 오래된 활성 객체 강제 재활용 (무한 증가 방지)
        t = this.pool[0];
        this.scene.tweens.killTweensOf(t);
      }
    }
    // 재활용/강제 재활용 모두 setText 흐름으로 통일
    t.setText(text).setColor(color).setStyle({
      fontSize: size,
      fontStyle: isCrit ? 'bold' : 'normal'
    });
    t.setPosition(x, y);
    t.setAlpha(1);
    t.setScale(1);
    t.setAngle(0);
    t.active = true;

    // 가벼운 좌우 진동 + 위로 이동 + 페이드
    const offsetX = (Math.random() - 0.5) * 28;
    if (isCrit) {
      // 크리티컬: 살짝 회전 + 0.6 → 1.1 펀치 후 정상 크기로
      t.setScale(0.6).setAngle(-8);
      this.scene.tweens.add({
        targets: t,
        scale: 1.1,
        angle: 6,
        duration: 110,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: t,
            scale: 1.0,
            angle: 0,
            duration: 80
          });
        }
      });
    }
    this.scene.tweens.add({
      targets: t,
      y: y - 50,
      x: x + offsetX,
      alpha: 0,
      duration: isCrit ? 700 : 500,
      ease: 'Cubic.easeOut',
      onComplete: () => { t.active = false; }
    });
  }

  destroy() {
    this.pool.forEach((p) => p.destroy());
    this.pool = [];
  }
}
