import { SCREEN } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';

const TABS = [
  { key: 'enemies',    label: '적',     icon: '👹', color: '#a3e3a3' },
  { key: 'bosses',     label: '보스',   icon: '👑', color: '#ffd76b' },
  { key: 'companions', label: '동료',   icon: '🤝', color: '#ffb6e6' },
  { key: 'weapons',    label: '무기',   icon: '🗡️', color: '#e0d4a4' },
  { key: 'equipment',  label: '장비',   icon: '⚔️', color: '#6cabe0' },
  { key: 'pets',       label: '펫',     icon: '🐾', color: '#ff9ec7' },
  { key: 'costumes',   label: '코스튬', icon: '👕', color: '#cda4ff' },
  { key: 'skills',     label: '스킬',   icon: '✨', color: '#ffe066' },
  { key: 'artifacts',  label: '신물',   icon: '🔮', color: '#a4e0ff' },
  { key: 'titles',     label: '칭호',   icon: '📜', color: '#ffd76b' },
  { key: 'runes',      label: '룬',     icon: '🪨', color: '#a4e0a4' },
  { key: 'heroes',     label: '영웅',   icon: '🎭', color: '#ffd76b' }
];

const PAGE_SIZE = 6;

// 도감 — 5탭 (적/보스/장비/펫/코스튬). 발견된 항목만 정상 표시, 미발견은 실루엣.
export default class CodexScene extends Phaser.Scene {
  constructor() {
    super('CodexScene');
  }

  init(data) {
    this.ctx = data?.ctx;
    this.tab = 'enemies';
    this.page = 0;
  }

  create() {
    if (!this.ctx) { this.scene.stop(); return; }
    const battle = this.scene.get('BattleScene');
    this.codex = battle?.codex;
    if (!this.codex) { this.scene.stop(); return; }

    this.bg = this.add.rectangle(0, 0, SCREEN.WIDTH, SCREEN.HEIGHT, 0x000000, 0).setOrigin(0).setDepth(50);
    this.panel = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2 + 20, SCREEN.WIDTH - 30, SCREEN.HEIGHT - 100, 0x1a0f2a, 0.96)
      .setStrokeStyle(2, 0x6c5b87).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: this.bg, fillAlpha: 0.78, duration: 240 });
    this.tweens.add({ targets: this.panel, alpha: 1, y: SCREEN.HEIGHT / 2, duration: 280, ease: 'Cubic.easeOut' });

    this.title = this.add.text(SCREEN.WIDTH / 2, 80, '📖 모험 도감', {
      fontFamily: 'sans-serif', fontSize: '20px', color: '#ffd76b', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(52);

    this.closeBtn = this.add.text(SCREEN.WIDTH - 30, 80, '✕', {
      fontFamily: 'sans-serif', fontSize: '22px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.closeBtn.on('pointerdown', () => this.scene.stop());

    // 탭 버튼들
    this.tabBtns = [];
    const tabY = 112;
    const tabW = (SCREEN.WIDTH - 40) / TABS.length;
    TABS.forEach((t, i) => {
      const x = 20 + tabW * (i + 0.5);
      const bg = this.add.rectangle(x, tabY, tabW - 4, 28, 0x2a1d40, 0.95)
        .setStrokeStyle(1, 0x6c5b87).setDepth(52)
        .setInteractive({ useHandCursor: true });
      const txt = this.add.text(x, tabY, `${t.icon}${t.label}`, {
        fontFamily: 'sans-serif', fontSize: '8px', color: t.color, fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(53);
      bg.on('pointerdown', () => this._setTab(t.key));
      this.tabBtns.push({ key: t.key, bg, txt });
    });

    // 진행률 텍스트
    this.progressText = this.add.text(SCREEN.WIDTH / 2, 142, '', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#dcd0ee'
    }).setOrigin(0.5).setDepth(52);

    this.list = this.add.container(0, 0).setDepth(52);

    // 페이지네이션
    this.prevBtn = this.add.text(40, SCREEN.HEIGHT - 60, '◀', {
      fontFamily: 'sans-serif', fontSize: '24px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.nextBtn = this.add.text(SCREEN.WIDTH - 40, SCREEN.HEIGHT - 60, '▶', {
      fontFamily: 'sans-serif', fontSize: '24px', color: '#ffffff'
    }).setOrigin(0.5).setDepth(53).setInteractive({ useHandCursor: true });
    this.pageText = this.add.text(SCREEN.WIDTH / 2, SCREEN.HEIGHT - 60, '', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#dcd0ee'
    }).setOrigin(0.5).setDepth(53);
    this.prevBtn.on('pointerdown', () => this._move(-1));
    this.nextBtn.on('pointerdown', () => this._move(1));

    this._offs = [];
    this._offs.push(EventBus.on('codex:discover', () => this._render(), this));
    this._offs.push(EventBus.on('codex:milestone', () => this._render(), this));

    this._setTab('enemies');

    this.events.once('shutdown', () => this._teardown());
    this.events.once('destroy', () => this._teardown());
  }

  _setTab(key) {
    this.tab = key;
    this.page = 0;
    // 탭 하이라이트
    if (Array.isArray(this.tabBtns)) {
      this.tabBtns.forEach((b) => {
        if (!b || !b.bg || !b.bg.scene) return;
        const active = b.key === key;
        b.bg.setStrokeStyle(active ? 2 : 1, active ? 0xffd76b : 0x6c5b87);
        b.bg.setFillStyle(active ? 0x4a3a6a : 0x2a1d40, 0.95);
      });
    }
    this._render();
  }

  _render() {
    if (!this.list || !this.list.scene) return;
    if (!this.codex || this.codex._destroyed) return;
    this.list.removeAll(true);

    let items = [];
    let prog = { found: 0, total: 0, ratio: 0 };
    try {
      items = this.codex.list(this.tab) || [];
      prog = this.codex.progress(this.tab) || prog;
    } catch (e) {
      console.error('[CodexScene] render failed', e);
      return;
    }
    const milestoneClaimed = !!(this.ctx.save?.codex?.milestoneClaimed?.[this.tab]);
    if (this.progressText && this.progressText.scene) {
      const pct = Math.round((prog.ratio || 0) * 100);
      const star = milestoneClaimed ? ' ⭐' : '';
      this.progressText.setText(`발견 ${prog.found} / ${prog.total}  (${pct}%)${star}`);
    }

    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    if (this.page >= totalPages) this.page = totalPages - 1;
    if (this.page < 0) this.page = 0;
    const start = this.page * PAGE_SIZE;
    const end = Math.min(items.length, start + PAGE_SIZE);

    let y = 200;
    for (let i = start; i < end; i++) {
      this._drawCard(items[i], y);
      y += 70;
    }
    this._updatePageText(totalPages);
  }

  _drawCard(item, y) {
    const found = item.discovered;
    const def = item.def || {};
    const cardX = SCREEN.WIDTH / 2;

    this.list.add(this.add.rectangle(cardX, y, SCREEN.WIDTH - 50, 64,
      found ? 0x1f3a2f : 0x261a3a, 0.92)
      .setStrokeStyle(1, found ? 0x6fcf6f : 0x4d3a6a));

    // 아이콘 (color square)
    const colorHex = def.color ? parseInt(String(def.color).replace('0x', ''), 16) : 0x6c5b87;
    const iconColor = found ? colorHex : 0x222233;
    this.list.add(this.add.rectangle(45, y, 28, 28, iconColor)
      .setStrokeStyle(1, found ? 0xffffff : 0x555566));

    // 이름
    this.list.add(this.add.text(70, y - 18, found ? def.name : '???', {
      fontFamily: 'sans-serif', fontSize: '13px',
      color: found ? '#ffffff' : '#666688', fontStyle: 'bold'
    }));

    // 부가정보 (탭별 다른 표시)
    let detail = '';
    if (found) {
      switch (this.tab) {
        case 'enemies':
          detail = `챕터 ${def.chapter || '?'}  /  HP ${def.hp || '?'}  /  ATK ${def.atk || '?'}`;
          break;
        case 'bosses':
          detail = `챕터 ${def.chapter || '?'}  /  HP ${def.hp || '?'}`;
          break;
        case 'companions':
          detail = `${this._roleLabel(def.role)}  /  Ch.${def.unlockChapter || '?'}  /  영입 ${def.hireCost || '?'}G`;
          break;
        case 'weapons':
          detail = `${this._weaponCatLabel(def.category)}  /  Tier ${def.tier || '?'}  /  ${def.description || ''}`;
          break;
        case 'skills': {
          const t = def.skillType === 'active' ? '액티브' : '패시브';
          detail = `${t}  /  ${def.description || def.name || ''}`;
          break;
        }
        case 'artifacts':
          detail = `${this._rarityLabel(def.rarity)}  /  ${def.description || ''}`;
          break;
        case 'titles':
          detail = `${this._rarityLabel(def.rarity)}  /  ${def.description || ''}`;
          break;
        case 'runes':
          detail = `${this._rarityLabel(def.rarity)}  /  ${def.description || ''}`;
          break;
        case 'heroes':
          detail = `${this._rarityLabel(def.rarity)}  /  HP ${def.baseHP || '?'} / ATK ${def.baseAtk || '?'}  /  ${def.description || ''}`;
          break;
        case 'equipment':
          detail = `${this._rarityLabel(def.rarity)}  /  ${this._slotLabel(def.slot)}  /  Ch.${def.dropChapter || '?'}`;
          break;
        case 'pets':
        case 'costumes':
          detail = def.description || '';
          break;
      }
    } else {
      detail = '아직 발견하지 못했다.';
    }
    this.list.add(this.add.text(70, y - 2, detail, {
      fontFamily: 'sans-serif', fontSize: '10px',
      color: found ? '#b0e8c0' : '#666688',
      wordWrap: { width: SCREEN.WIDTH - 130 }
    }));

    // 우측 - 영웅 탭: 선택 버튼 (보유 시만, 변경 시 재시작 필요)
    if (this.tab === 'heroes') {
      const battle = this.scene.get('BattleScene');
      const heroSys = battle?.hero;
      const owned = heroSys ? heroSys.has(item.id) : false;
      const selected = this.ctx.save?.heroes?.selected === item.id;

      if (!owned) {
        this.list.add(this.add.text(SCREEN.WIDTH - 35, y, '?', {
          fontFamily: 'sans-serif', fontSize: '16px',
          color: '#666688', fontStyle: 'bold'
        }).setOrigin(1, 0.5));
      } else if (selected) {
        this.list.add(this.add.text(SCREEN.WIDTH - 35, y, '✓ 선택중', {
          fontFamily: 'sans-serif', fontSize: '11px',
          color: '#ffd76b', fontStyle: 'bold'
        }).setOrigin(1, 0.5));
      } else {
        const eqBg = this.add.rectangle(SCREEN.WIDTH - 50, y, 60, 28, 0x4a3a6a, 0.95)
          .setStrokeStyle(1, 0xffd76b)
          .setInteractive({ useHandCursor: true });
        const eqTxt = this.add.text(SCREEN.WIDTH - 50, y, '선택', {
          fontFamily: 'sans-serif', fontSize: '11px',
          color: '#ffd76b', fontStyle: 'bold'
        }).setOrigin(0.5);
        eqBg.on('pointerdown', () => {
          if (heroSys && heroSys.select(item.id)) {
            // 영웅 변경 — 다음 환생/재시작에서 적용. 또는 즉시 BattleScene restart
            this._render();
            EventBus.emit('dialogue:line', {
              text: `🎭 영웅 변경: ${def.name}\n다음 환생 시 적용됩니다.`,
              mood: 'awake', durationMs: 2200
            });
          }
        });
        this.list.add(eqBg);
        this.list.add(eqTxt);
      }
      return;
    }

    // 우측 - 칭호 탭: 장착 버튼 (보유 시만)
    if (this.tab === 'titles') {
      const battle = this.scene.get('BattleScene');
      const titleSys = battle?.title;
      const owned = titleSys ? titleSys.has(item.id) : false;
      const equipped = titleSys && titleSys.equipped()?.id === item.id;

      if (!owned) {
        this.list.add(this.add.text(SCREEN.WIDTH - 35, y, '?', {
          fontFamily: 'sans-serif', fontSize: '16px',
          color: '#666688', fontStyle: 'bold'
        }).setOrigin(1, 0.5));
      } else if (equipped) {
        this.list.add(this.add.text(SCREEN.WIDTH - 35, y, '✓ 장착중', {
          fontFamily: 'sans-serif', fontSize: '11px',
          color: '#ffd76b', fontStyle: 'bold'
        }).setOrigin(1, 0.5));
      } else {
        const eqBg = this.add.rectangle(SCREEN.WIDTH - 50, y, 60, 28, 0x4a3a6a, 0.95)
          .setStrokeStyle(1, 0xffd76b)
          .setInteractive({ useHandCursor: true });
        const eqTxt = this.add.text(SCREEN.WIDTH - 50, y, '장착', {
          fontFamily: 'sans-serif', fontSize: '11px',
          color: '#ffd76b', fontStyle: 'bold'
        }).setOrigin(0.5);
        eqBg.on('pointerdown', () => {
          if (titleSys && titleSys.equip(item.id)) this._render();
        });
        this.list.add(eqBg);
        this.list.add(eqTxt);
      }
      return;
    }

    // 우측 - 발견 표식 (신물 탭은 구매 버튼)
    if (this.tab === 'artifacts') {
      const battle = this.scene.get('BattleScene');
      const artifact = battle?.artifact;
      const owned = artifact ? artifact.owns(item.id) : false;
      const cost = def.cost || 0;
      const canAfford = (this.ctx?.save?.wallet?.crystals || 0) >= cost;

      if (owned) {
        this.list.add(this.add.text(SCREEN.WIDTH - 35, y, '✓ 보유', {
          fontFamily: 'sans-serif', fontSize: '12px',
          color: '#6fcf6f', fontStyle: 'bold'
        }).setOrigin(1, 0.5));
      } else {
        const buyBg = this.add.rectangle(SCREEN.WIDTH - 50, y, 60, 28,
          canAfford ? 0x4a3a6a : 0x2a1a3a, 0.95)
          .setStrokeStyle(1, canAfford ? 0xa4e0ff : 0x4d3a6a)
          .setInteractive({ useHandCursor: true });
        const buyTxt = this.add.text(SCREEN.WIDTH - 50, y, `${cost}💎`, {
          fontFamily: 'sans-serif', fontSize: '11px',
          color: canAfford ? '#a4e0ff' : '#666688', fontStyle: 'bold'
        }).setOrigin(0.5);
        if (canAfford) {
          buyBg.on('pointerdown', () => {
            if (artifact && artifact.buy(item.id)) {
              this._render();
            }
          });
        }
        this.list.add(buyBg);
        this.list.add(buyTxt);
      }
      return;
    }

    this.list.add(this.add.text(SCREEN.WIDTH - 35, y, found ? '✓' : '?', {
      fontFamily: 'sans-serif', fontSize: '16px',
      color: found ? '#6fcf6f' : '#666688', fontStyle: 'bold'
    }).setOrigin(1, 0.5));
  }

  _rarityLabel(r) {
    return ({ common: '일반', rare: '희귀', epic: '영웅', legendary: '전설', mythic: '신화' }[r] || r || '');
  }

  _slotLabel(s) {
    return ({ armor: '갑옷', accessory: '장신구', amulet: '부적' }[s] || s || '');
  }

  _roleLabel(r) {
    return ({ dps: '딜러', tank: '탱커', heal: '힐러', mental: '멘탈' }[r] || r || '');
  }

  _weaponCatLabel(c) {
    return ({ sword: '검', axe: '도끼', spear: '창', staff: '지팡이', bow: '활', dagger: '단검', hammer: '망치', wand: '완드', shield: '방패' }[c] || c || '');
  }

  _move(dir) {
    const items = this.codex.list(this.tab);
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    this.page = Math.max(0, Math.min(totalPages - 1, this.page + dir));
    this._render();
  }

  _updatePageText(totalPages) {
    if (this.pageText && this.pageText.scene) this.pageText.setText(`${this.page + 1} / ${totalPages}`);
  }

  _teardown() {
    this._offs?.forEach((f) => f && f());
    this._offs = [];
    if (this.list) this.list.destroy();
  }
}
