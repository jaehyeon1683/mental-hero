import { SCREEN, COLORS, POS, BG_RECT } from '../config/constants.js';
import EventBus from '../managers/EventBus.js';
import SaveManager from '../managers/SaveManager.js';
import AudioManager from '../managers/AudioManager.js';

import Hero from '../entities/Hero.js';
import Enemy from '../entities/Enemy.js';
import Boss from '../entities/Boss.js';

import ClickSystem from '../systems/ClickSystem.js';
import StageSystem from '../systems/StageSystem.js';
import MentalSystem from '../systems/MentalSystem.js';
import DialogueSystem from '../systems/DialogueSystem.js';
import GrowthSystem from '../systems/GrowthSystem.js';
import EquipmentSystem from '../systems/EquipmentSystem.js';
import CompanionSystem from '../systems/CompanionSystem.js';
import SkillSystem from '../systems/SkillSystem.js';
import RebirthSystem from '../systems/RebirthSystem.js';
import OfflineSystem from '../systems/OfflineSystem.js';
import StatsSystem from '../systems/StatsSystem.js';
import AutoUpgradeSystem from '../systems/AutoUpgradeSystem.js';
import MissionSystem from '../systems/MissionSystem.js';
import AchievementSystem from '../systems/AchievementSystem.js';
import BoostSystem from '../systems/BoostSystem.js';
import GachaSystem from '../systems/GachaSystem.js';
import PetSystem from '../systems/PetSystem.js';
import AttendanceSystem from '../systems/AttendanceSystem.js';
import ShopSystem from '../systems/ShopSystem.js';
import TowerSystem from '../systems/TowerSystem.js';
import DailyBossSystem from '../systems/DailyBossSystem.js';
import CostumeSystem from '../systems/CostumeSystem.js';
import CodexSystem from '../systems/CodexSystem.js';
import ArtifactSystem from '../systems/ArtifactSystem.js';
import TitleSystem from '../systems/TitleSystem.js';
import RuneSystem from '../systems/RuneSystem.js';
import HeroSystem from '../systems/HeroSystem.js';
import DungeonSystem from '../systems/DungeonSystem.js';
import SeasonSystem from '../systems/SeasonSystem.js';

import HUD from '../ui/HUD.js';
import DamagePopup from '../ui/DamagePopup.js';
import SpeechBubble from '../ui/SpeechBubble.js';
import EncourageButton from '../ui/EncourageButton.js';
import SkillButtons from '../ui/SkillButtons.js';
import CompanionSlots from '../ui/CompanionSlots.js';
import StageInfo from '../ui/StageInfo.js';
import AutoUpgradeToggle from '../ui/AutoUpgradeToggle.js';
import MissionPanel from '../ui/MissionPanel.js';
import BoostButton from '../ui/BoostButton.js';
import PetDisplay from '../ui/PetDisplay.js';

export default class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  init(data) {
    this.save = data?.save || SaveManager.load();
  }

  create() {
    EventBus.init(this);
    this._offs = [];

    // 영웅 시스템 — 선택된 영웅 def 사용
    const heroesData = this.cache.json.get('heroes') || {};
    const selectedId = this.save.heroes?.selected || 'rookie';
    this.heroDef = heroesData[selectedId] || heroesData.rookie;
    this.story = this.cache.json.get('story');

    // 컨텍스트 — 시스템 간 효과 합산용 어댑터
    this.ctx = this._buildContext();

    // 배경
    this._buildBackground();

    // 영웅 (entity — HeroSystem과 변수 충돌 방지 위해 heroEntity로 분리)
    this.heroEntity = new Hero(this, POS.HERO_X, POS.HERO_Y, this.heroDef, this.save);

    // 시스템 인스턴스 생성 (순서: Rebirth → Equipment → Growth → Companion → Skill → Mental → Dialogue → Click → Stage)
    this.rebirth = new RebirthSystem(this, this.ctx);
    this.equipment = new EquipmentSystem(this, this.ctx);
    this.growth = new GrowthSystem(this, this.ctx);
    this.companion = new CompanionSystem(this, this.ctx);
    this.skillSys = new SkillSystem(this, this.ctx);
    this.mental = new MentalSystem(this, this.ctx);
    this.dialogue = new DialogueSystem(this);
    this.clickSys = new ClickSystem(this, this.ctx);
    this.stageSys = new StageSystem(this, this.ctx);
    this.stats = new StatsSystem(this, this.ctx);
    this.autoUpgrade = new AutoUpgradeSystem(this, this.ctx, this.growth, this.companion);
    this.missions = new MissionSystem(this, this.ctx);
    this.achievements = new AchievementSystem(this, this.ctx);
    this.boost = new BoostSystem(this, this.ctx, this.clickSys, this.autoUpgrade);
    this.gacha = new GachaSystem(this, this.ctx, this.equipment);
    this.pets = new PetSystem(this, this.ctx);
    this.attendance = new AttendanceSystem(this, this.ctx);
    this.shop = new ShopSystem(this, this.ctx, {
      gacha: this.gacha, boost: this.boost, pets: this.pets,
      equipment: this.equipment, mental: this.mental
    });
    this.tower = new TowerSystem(this, this.ctx, {
      growth: this.growth, companion: this.companion
    });
    this.dailyBoss = new DailyBossSystem(this, this.ctx, {
      growth: this.growth, companion: this.companion, tower: this.tower
    });
    this.costumes = new CostumeSystem(this, this.ctx);
    this.artifact = new ArtifactSystem(this, this.ctx);
    this.title = new TitleSystem(this, this.ctx);
    this.rune = new RuneSystem(this, this.ctx);
    this.hero = new HeroSystem(this, this.ctx);
    this.season = new SeasonSystem(this, this.ctx);
    this.dungeon = new DungeonSystem(this, this.ctx, { growth: this.growth, companion: this.companion });
    this.codex = new CodexSystem(this, this.ctx);

    // 코스튬 변경 시 영웅 업데이트
    this._offs.push(EventBus.on('costume:state', (p) => {
      if (this.heroEntity && this.heroEntity.applyCostume) this.heroEntity.applyCostume(p?.equipped);
    }));

    // 영웅 HP 최대치 갱신 (장비/패시브 반영)
    this.heroEntity.setMaxHp(this.heroDef.baseHP + this.growth.getHpMaxAdd() + this.equipment.getHpAdd(), false);

    // UI
    this.hud = new HUD(this);
    this.dmgPopup = new DamagePopup(this);
    this.bubble = new SpeechBubble(this, { x: POS.HERO_X, y: POS.HERO_Y });
    this.encourageBtn = new EncourageButton(this, this.mental);
    this.skillBtns = new SkillButtons(this, this.skillSys, this.ctx);
    this.companionSlots = new CompanionSlots(this, this.ctx);
    this.stageInfo = new StageInfo(this, this.ctx);
    this.autoToggle = new AutoUpgradeToggle(this, this.ctx);
    this.missionPanel = new MissionPanel(this, this.ctx);
    this.boostBtn = new BoostButton(this, this.ctx, this.boost);
    this.petDisplay = new PetDisplay(this, this.ctx);

    // 초기 HUD 갱신
    EventBus.emit('hero:hpChange', { cur: this.heroEntity.hp, max: this.heroEntity.maxHP });
    EventBus.emit('mental:change', {
      cur: this.mental.value, max: this.mental.max,
      tier: this.mental.tier, delta: 0
    });
    EventBus.emit('exp:change', { cur: this.growth.heroExp, max: this.growth.expToNext(), level: this.growth.heroLevel });
    EventBus.emit('gold:change', { cur: this.save.wallet.gold, delta: 0 });
    const ch = this.stageSys.getCurrentChapter();
    EventBus.emit('stage:next', { stage: this.stageSys.stage, chapter: ch });
    EventBus.emit('stage:progress', {
      killed: this.stageSys.killCount,
      total: this.stageSys.cfg.enemiesPerStage,
      stage: this.stageSys.stage,
      chapter: ch.id
    });

    // 적 컨테이너
    this.currentEnemy = null;
    this.currentBoss = null;
    this._lastChapterId = ch.id; // 첫 입장 시 동일 챕터로 초기화 — 인트로 안 뜨게

    // 첫 적 스폰
    this._scheduleNextSpawn(400);

    // 입력 처리: 배경/영웅 영역 탭
    this._setupInput();

    // 멘탈/도망 이벤트 처리
    this._wireSystemEvents();

    // 오프라인 보상 (1회)
    this._applyOfflineRewardOnce();

    // 일일 출석 (오늘 첫 입장이면 보상)
    const todayReward = this.attendance.checkIn();
    if (todayReward) {
      this.time.delayedCall(800, () => {
        const r = todayReward.reward || {};
        const parts = [];
        if (r.gold) parts.push(`+${r.gold} G`);
        if (r.crystals) parts.push(`+${r.crystals}💎`);
        EventBus.emit('dialogue:line', {
          text: `📅 ${todayReward.name}\n${parts.join(' / ')}`,
          mood: 'awake', durationMs: 2400
        });
        AudioManager.levelUp();
      });
    }

    // 자동 저장 5초마다
    this._saveTimer = this.time.addEvent({
      delay: 5000,
      loop: true,
      callback: () => SaveManager.save(this.save)
    });

    // 인트로 한 번만
    if (!this.save.flags.seenIntro) {
      EventBus.emit('dialogue:line', {
        text: this.story.opening[0],
        mood: 'fear',
        durationMs: 2400
      });
      this.save.flags.seenIntro = true;
    }

    this.events.once('shutdown', () => this._teardown());
    this.events.once('destroy', () => this._teardown());
  }

  _buildBackground() {
    const ch = this._currentChapterDef();
    const bgColor = parseInt(ch.bgColor, 16);
    const groundColor = parseInt(ch.groundColor, 16);
    if (this.bgFill) this.bgFill.destroy();
    if (this.groundFill) this.groundFill.destroy();
    if (this.bgImage) this.bgImage.destroy();

    // 챕터 배경 PNG 우선, 없으면 단색 fallback
    const chId = String(ch.id || 1).padStart(2, '0');
    const bgKey = `bg_chapter_${chId}`;
    if (this.textures.exists(bgKey)) {
      this.bgImage = this.add.image(BG_RECT.w / 2, BG_RECT.h / 2, bgKey)
        .setDisplaySize(BG_RECT.w, BG_RECT.h)
        .setDepth(0);
    } else {
      this.bgFill = this.add.rectangle(0, 0, BG_RECT.w, BG_RECT.h, bgColor).setOrigin(0).setDepth(0);
      this.groundFill = this.add.rectangle(0, 380, BG_RECT.w, 200, groundColor).setOrigin(0).setDepth(1);
    }
  }

  _currentChapterDef() {
    const stages = this.cache.json.get('stages');
    let chapter = stages.chapters[0];
    for (const c of stages.chapters) {
      if (this.save.stage.current >= c.minStage && this.save.stage.current <= c.maxStage) {
        chapter = c;
        break;
      }
      if (this.save.stage.current > c.maxStage) chapter = c;
    }
    return chapter;
  }

  _setupInput() {
    // 전체 화면 탭 (HUD/버튼 위가 아닌 곳)
    this.input.on('pointerdown', (pointer) => {
      // 상단 HUD/하단 스킬 버튼 영역 제외
      if (pointer.y < 110 || pointer.y > SCREEN.HEIGHT - 80) return;
      // 격려 버튼 등 인터랙티브 객체 위는 Phaser가 자동으로 가리지 않으므로,
      // pointerdown는 항상 발생 — 단순 처리: 격려 버튼/스킬 버튼은 자체 onTap에서 처리되고
      // 이 핸들러는 적이 살아있을 때만 데미지 적용
      this._tap(pointer.x, pointer.y);
    });
  }

  _tap(x, y) {
    AudioManager.tap();
    // 탭 위치 ripple 피드백 (소형, 200ms)
    const ripple = this.add.circle(x, y, 6, 0xffffff, 0.55).setDepth(45);
    this.tweens.add({
      targets: ripple,
      radius: 28,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onComplete: () => ripple.destroy()
    });

    const r = this.clickSys.handleTap(x, y);
    // 시각 피드백
    if (r.miss) {
      this.dmgPopup.show(POS.ENEMY_X, POS.ENEMY_Y - 30, 0, { miss: true });
      return;
    }

    // 파워 슬래시 등 액티브가 적용되면 다음 탭에 보너스
    let dmg = r.dmg;
    if (this._powerSlashMul) {
      dmg *= this._powerSlashMul;
      this._powerSlashMul = 0;
    }
    dmg = Math.max(1, Math.round(dmg));

    // 영웅 검 휘두르기 anim + 짧은 forward dash
    if (this.heroEntity && this.heroEntity.playAttack) this.heroEntity.playAttack();
    if (this.heroEntity && this.heroEntity.scene) {
      const baseX = POS.HERO_X;
      this.tweens.killTweensOf(this.heroEntity);
      this.tweens.add({
        targets: this.heroEntity,
        x: baseX + 16,
        duration: 60,
        yoyo: true,
        ease: 'Cubic.easeOut'
      });
    }

    // 카메라 살짝 흔들기 — crit이면 강하게
    this.cameras.main.shake(r.crit ? 90 : 40, r.crit ? 0.005 : 0.0025);
    if (r.crit) this.cameras.main.flash(80, 255, 235, 100);

    if (this.currentBoss && this.currentBoss.alive) {
      this.currentBoss.takeHit(dmg, r.crit);
      this.dmgPopup.show(this.currentBoss.x, this.currentBoss.y - 40, dmg, { crit: r.crit });
      AudioManager.hit();
      if (r.crit) AudioManager.crit();
    } else if (this.currentEnemy && this.currentEnemy.alive) {
      this.currentEnemy.takeHit(dmg, r.crit);
      this.dmgPopup.show(this.currentEnemy.x, this.currentEnemy.y - 30, dmg, { crit: r.crit });
      AudioManager.hit();
      if (r.crit) AudioManager.crit();
    }
  }

  _wireSystemEvents() {
    // 적 자동 공격 → 영웅 피격
    this._offs.push(EventBus.on('enemy:attack', (p) => {
      if (!this.heroEntity?.alive) return;
      const reduce = this.equipment.getDmgReduce();
      const dmg = Math.max(1, Math.round(p.atk * (1 - reduce)));
      let source = 'normal';
      if (p.tier === 'weak') source = 'weak';
      else if (p.tier === 'strong') source = 'strong';
      else if (p.tier === 'elite') source = 'elite';
      else if (p.tier === 'boss') source = 'boss';
      this.heroEntity.takeHit(dmg, p.mentalDmg, source);
      this.dmgPopup.show(POS.HERO_X, POS.HERO_Y - 50, dmg, { crit: false });
    }));

    // 적 처치
    this._offs.push(EventBus.on('enemy:killed', () => {
      AudioManager.kill();
      this._spawnFx('fx_dust_kill', POS.ENEMY_X, POS.ENEMY_Y);
      this.currentEnemy = null;
      this._scheduleNextSpawn(450);
    }));

    // 보스 처치
    this._offs.push(EventBus.on('boss:killed', (p) => {
      AudioManager.bossDown();
      this._spawnFx('fx_sparkle_burst', POS.ENEMY_X, POS.ENEMY_Y - 30);
      this.currentBoss = null;
      // 보스 처치 보상도 enemy:killed처럼 흘러감 — 이미 Boss.kill에서 boss:killed emit. 골드/exp는 GrowthSystem에서 처리
      EventBus.emit('enemy:killed', { id: p.id, tier: 'elite', exp: p.exp, gold: p.gold });
      this._scheduleNextSpawn(900);
    }));

    // 보스 등장 신호
    this._offs.push(EventBus.on('stage:bossReady', (p) => {
      this._spawnBoss(p);
    }));

    // 일반 적 스폰 신호
    this._offs.push(EventBus.on('stage:enemySpawn', (p) => {
      this._spawnEnemy(p);
    }));

    // 도망 발생
    this._offs.push(EventBus.on('mental:flee', () => {
      AudioManager.flee();
      // 영웅을 화면 왼쪽으로 슬라이드 — "도망친다" 연출
      if (this.heroEntity && this.heroEntity.scene) {
        this.tweens.killTweensOf(this.heroEntity);
        this.tweens.add({
          targets: this.heroEntity,
          x: -80,
          alpha: 0.4,
          duration: 800,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            // 씬 종료/Hero destroy 후 호출될 가능성 가드
            if (this.heroEntity && this.heroEntity.scene && this.heroEntity.alive !== false) {
              this.heroEntity.x = POS.HERO_X;
              this.heroEntity.alpha = 1;
            }
          }
        });
      }
      // 적 즉시 제거
      if (this.currentEnemy) { this.currentEnemy.destroy(); this.currentEnemy = null; }
      if (this.currentBoss) { this.currentBoss.destroy(); this.currentBoss = null; }
      // 멘탈 회복 후 다시 스폰
      this.time.delayedCall(2000, () => {
        this._buildBackground();
        this._scheduleNextSpawn(400);
      });
    }));

    // 스테이지 진행 / 챕터 전환 시 배경 갱신 + 챕터 변경 감지
    this._offs.push(EventBus.on('stage:next', (p) => {
      const prevChapter = this._lastChapterId;
      const ch = p?.chapter;
      this._buildBackground();
      if (ch && ch.id !== prevChapter && prevChapter !== undefined) {
        this._showChapterIntro(ch);
      }
      if (ch) this._lastChapterId = ch.id;
    }));

    // 멘탈 티어 변화 → 영웅 sprite 표정 + 화면 가장자리 vignette
    this._offs.push(EventBus.on('mental:tierChange', (p) => {
      if (this.heroEntity && this.heroEntity.applyTier) this.heroEntity.applyTier(p.to);
      this._ensureMentalVignette();
      const targetAlpha = p.to === 'fear' ? 0.85 : p.to === 'danger' ? 0.45 : p.to === 'awake' ? 0 : 0;
      const color = p.to === 'awake' ? 0xfff89c : 0xff3344;
      this.mentalVignette.setStrokeStyle(16, color, this.mentalVignette.strokeAlpha || 0);
      this.tweens.add({
        targets: this.mentalVignette,
        strokeAlpha: targetAlpha,
        duration: 350,
        ease: 'Cubic.easeOut'
      });
    }));

    // 동료 DPS → 적/보스에 데미지 적용 (펫 + 환생 퍼크 보너스)
    this._offs.push(EventBus.on('companion:dps', (p) => {
      const petMul = 1 + (this.pets ? this.pets.effect('companionDpsMul') : 0);
      const rebMul = 1 + (this.rebirth ? (this.rebirth.getCompanionDpsAdd?.() || 0) : 0);
      const dmg = Math.max(1, Math.round(p.dmg * petMul * rebMul));
      if (this.currentBoss && this.currentBoss.alive) {
        this.currentBoss.takeHit(dmg, false);
        this.dmgPopup.show(this.currentBoss.x + (Math.random() - 0.5) * 24, this.currentBoss.y - 20, dmg);
      } else if (this.currentEnemy && this.currentEnemy.alive) {
        this.currentEnemy.takeHit(dmg, false);
        this.dmgPopup.show(this.currentEnemy.x + (Math.random() - 0.5) * 18, this.currentEnemy.y - 10, dmg);
      }
    }));

    // 액티브 스킬
    this._offs.push(EventBus.on('skill:powerSlash', (p) => {
      this._powerSlashMul = p.mul;
      EventBus.emit('dialogue:line', { text: '슬래시!', mood: 'awake', durationMs: 800 });
    }));
    this._offs.push(EventBus.on('skill:allStrike', (p) => {
      const target = this.currentBoss || this.currentEnemy;
      if (target && target.alive) {
        const dmg = Math.round(this.clickSys.computeTapDmg().dmg * p.mul);
        target.takeHit(dmg, true);
        this.dmgPopup.show(target.x, target.y - 30, dmg, { crit: true });
      }
      AudioManager.crit();
    }));
    this._offs.push(EventBus.on('skill:battleCry', () => {
      EventBus.emit('dialogue:line', { text: '동료들, 가자!', mood: 'awake', durationMs: 1200 });
    }));
    this._offs.push(EventBus.on('skill:selfHypnosis', () => {
      EventBus.emit('dialogue:line', { text: '괜찮아... 괜찮아...', mood: 'awake', durationMs: 1400 });
    }));

    // 레벨업 효과
    this._offs.push(EventBus.on('level:up', (p) => {
      AudioManager.levelUp();
      this.cameras.main.flash(180, 255, 235, 100);
      // 영웅 HP 갱신
      this.heroEntity.setMaxHp(this.heroDef.baseHP + this.growth.getHpMaxAdd() + this.equipment.getHpAdd(), true);
      if (this.heroEntity.playLevelup) this.heroEntity.playLevelup();
      this._spawnFx('fx_levelup_beam', POS.HERO_X, POS.HERO_Y - 30);
      EventBus.emit('exp:change', { cur: this.growth.heroExp, max: this.growth.expToNext(), level: this.growth.heroLevel });
      // 레벨업 팝업 텍스트
      this._showLevelUpBanner(p?.level || this.growth.heroLevel);
    }));

    // 장비 획득 토스트
    this._offs.push(EventBus.on('equipment:obtained', (p) => {
      EventBus.emit('dialogue:line', {
        text: `${p.item.name} 획득!`,
        mood: 'awake',
        durationMs: 1800
      });
    }));

    // 환생 후
    this._offs.push(EventBus.on('rebirth:done', () => {
      this.scene.restart({ save: this.save });
    }));

    // 미션 완료 토스트
    this._offs.push(EventBus.on('mission:done', (p) => {
      const reward = p?.reward?.gold || 0;
      EventBus.emit('dialogue:line', {
        text: `[미션 완료] ${p.mission?.name}\n+${reward} G`,
        mood: 'awake',
        durationMs: 2000
      });
      AudioManager.levelUp();
    }));

    // 부스트 활성/종료
    this._offs.push(EventBus.on('boost:activated', (p) => {
      EventBus.emit('dialogue:line', {
        text: `⚡ 부스트 시작!\n${Math.round((p?.durationMs || 30000) / 1000)}초 ×2 진행`,
        mood: 'awake',
        durationMs: 1800
      });
      AudioManager.levelUp();
      this.cameras.main.flash(160, 255, 235, 100);
    }));
    this._offs.push(EventBus.on('boost:ended', () => {
      EventBus.emit('dialogue:line', {
        text: '부스트 종료.',
        mood: 'normal',
        durationMs: 1200
      });
    }));

    // 도감 발견 토스트
    this._offs.push(EventBus.on('codex:discover', (p) => {
      const r = p?.reward || {};
      const parts = [];
      if (r.gold) parts.push(`+${r.gold} G`);
      if (r.crystals) parts.push(`+${r.crystals}💎`);
      const catLabel = { enemies: '적', bosses: '보스', companions: '동료', weapons: '무기', equipment: '장비', pets: '펫', costumes: '코스튬', skills: '스킬', artifacts: '신물', titles: '칭호', runes: '룬', heroes: '영웅' }[p.category] || '';
      EventBus.emit('dialogue:line', {
        text: `📖 [신규 발견] ${catLabel}: ${p.def?.name || p.id}\n${parts.join(' / ')}`,
        mood: 'awake',
        durationMs: 1800
      });
      AudioManager.levelUp();
    }));

    // 신물 구매 토스트
    this._offs.push(EventBus.on('artifact:buy', (p) => {
      EventBus.emit('dialogue:line', {
        text: `🔮 신물 획득!\n${p.def?.name || p.id}`,
        mood: 'awake',
        durationMs: 1800
      });
      AudioManager.levelUp();
      this.cameras.main.flash(140, 200, 200, 255);
    }));

    // 던전 보상 토스트
    this._offs.push(EventBus.on('dungeon:reward', (p) => {
      if (!p) return;
      const parts = [];
      if (p.layer) parts.push(`도달 ${p.layer}층`);
      if (p.dmgPct !== undefined) parts.push(`보스 ${p.dmgPct}% 피해`);
      if (p.gold) parts.push(`+${p.gold} G`);
      if (p.crystals) parts.push(`+${p.crystals}💎`);
      EventBus.emit('dialogue:line', {
        text: `${p.icon || '🎁'} ${p.name}\n${parts.join(' / ')}`,
        mood: 'awake',
        durationMs: 2400
      });
      AudioManager.levelUp();
    }));

    // 영웅 해금 토스트
    this._offs.push(EventBus.on('hero:unlocked', (p) => {
      const def = p?.def;
      if (!def) return;
      EventBus.emit('dialogue:line', {
        text: `🎭 새 영웅 해금!\n[${def.name}]`,
        mood: 'awake',
        durationMs: 2400
      });
      AudioManager.levelUp();
      this.cameras.main.flash(200, 255, 235, 100);
    }));

    // 시즌 변경 / 시즌 미션 완료
    this._offs.push(EventBus.on('season:changed', (p) => {
      const def = p?.def;
      if (!def) return;
      EventBus.emit('dialogue:line', {
        text: `${def.icon || '🌈'} ${def.name} 시즌 시작!\n${def.description || ''}`,
        mood: 'awake',
        durationMs: 2800
      });
    }));
    this._offs.push(EventBus.on('season:missionDone', (p) => {
      const m = p?.mission;
      if (!m) return;
      const r = p.reward || {};
      const parts = [];
      if (r.gold) parts.push(`+${r.gold} G`);
      if (r.crystals) parts.push(`+${r.crystals}💎`);
      EventBus.emit('dialogue:line', {
        text: `🎯 시즌 미션 완료!\n${m.name}  ${parts.join(' / ')}`,
        mood: 'awake',
        durationMs: 2200
      });
      AudioManager.levelUp();
    }));

    // 룬 획득 토스트
    this._offs.push(EventBus.on('rune:obtained', (p) => {
      const def = p?.def;
      if (!def) return;
      EventBus.emit('dialogue:line', {
        text: `🪨 룬 획득!\n${def.name}\n(${def.description})`,
        mood: 'awake',
        durationMs: 1800
      });
      AudioManager.levelUp();
    }));

    // 칭호 해금 토스트
    this._offs.push(EventBus.on('title:unlocked', (p) => {
      const def = p?.def;
      if (!def) return;
      EventBus.emit('dialogue:line', {
        text: `📜 칭호 획득!\n[${def.name}]`,
        mood: 'awake',
        durationMs: 2200
      });
      AudioManager.levelUp();
      this.cameras.main.flash(180, 255, 235, 100);
    }));

    // 도감 카테고리 100% 완료 토스트
    this._offs.push(EventBus.on('codex:milestone', (p) => {
      const catLabel = { enemies: '적', bosses: '보스', equipment: '장비', pets: '펫', costumes: '코스튬' }[p.category] || '';
      const rew = p?.reward?.crystals ? `+${p.reward.crystals}💎` : '';
      EventBus.emit('dialogue:line', {
        text: `📚 ${catLabel} 도감 완성!\n${rew}`,
        mood: 'awake',
        durationMs: 2400
      });
      AudioManager.levelUp();
      this.cameras.main.flash(180, 255, 235, 100);
    }));

    // 도전과제 달성 토스트
    this._offs.push(EventBus.on('achievement:done', (p) => {
      const r = p?.reward || {};
      const parts = [];
      if (r.crystals) parts.push(`+${r.crystals} 결정`);
      if (r.gold) parts.push(`+${r.gold} G`);
      EventBus.emit('dialogue:line', {
        text: `🏆 [도전과제] ${p.def?.name}\n${parts.join(' / ')}`,
        mood: 'awake',
        durationMs: 2400
      });
      AudioManager.levelUp();
    }));
  }

  _spawnEnemy(p) {
    if (this.currentEnemy) { this.currentEnemy.destroy(); }
    if (this.currentBoss) return;
    this.currentEnemy = new Enemy(this, p.def, p.hpMul, p.atkMul, p.rewardMul);
  }

  _spawnBoss(p) {
    if (this.currentBoss) return;
    if (this.currentEnemy) { this.currentEnemy.destroy(); this.currentEnemy = null; }
    EventBus.emit('boss:appear', { def: p.def });
    if (p.def.introLine) {
      EventBus.emit('dialogue:line', { text: p.def.introLine, mood: 'fear', durationMs: 2200 });
    }
    AudioManager.bossIntro();
    this._showBossBanner(p.def.name);
    this.currentBoss = new Boss(this, p.def, p.hpMul * 8, p.atkMul, p.rewardMul);
  }

  _showBossBanner(name) {
    const cx = SCREEN.WIDTH / 2;
    const cy = SCREEN.HEIGHT / 2 - 120;
    // FX boss_banner sprite (배경)
    this._spawnFx('fx_boss_banner', cx, cy, { depth: 47, scale: 2.0 });
    this.cameras.main.flash(280, 255, 80, 80);
    this.cameras.main.shake(220, 0.006);
    const t = this.add.text(cx, cy, `⚠ BOSS\n${name}`, {
      fontFamily: 'sans-serif', fontSize: '26px', fontStyle: 'bold',
      color: '#ff5252', align: 'center',
      stroke: '#000000', strokeThickness: 5
    }).setOrigin(0.5).setDepth(48).setAlpha(0).setScale(0.5);
    this.tweens.add({
      targets: t,
      alpha: 1,
      scale: 1.0,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: t,
          alpha: 0,
          y: cy - 24,
          duration: 600,
          delay: 700,
          onComplete: () => t.destroy()
        });
      }
    });
  }

  _scheduleNextSpawn(delay) {
    this.time.delayedCall(delay, () => {
      if (this.stageSys.fleeing) return;
      this.stageSys.spawnNext();
    });
  }

  _showLevelUpBanner(level) {
    const cx = SCREEN.WIDTH / 2;
    const cy = SCREEN.HEIGHT / 2 - 40;
    const t = this.add.text(cx, cy, `LEVEL UP\nLv.${level}`, {
      fontFamily: 'sans-serif', fontSize: '28px', fontStyle: 'bold',
      color: '#ffeb3b', align: 'center',
      stroke: '#000000', strokeThickness: 4
    }).setOrigin(0.5).setDepth(48).setAlpha(0).setScale(0.6);
    this.tweens.add({
      targets: t,
      alpha: { from: 0, to: 1 },
      scale: { from: 0.6, to: 1.0 },
      duration: 220,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: t,
          alpha: 0,
          y: cy - 30,
          duration: 480,
          delay: 480,
          onComplete: () => t.destroy()
        });
      }
    });
  }

  _showChapterIntro(chapter) {
    if (!chapter) return;
    const cx = SCREEN.WIDTH / 2;
    const cy = SCREEN.HEIGHT / 2 - 60;
    // FX chapter_banner sprite (황금 fade)
    this._spawnFx('fx_chapter_banner', cx, cy, { depth: 47, scale: 2.4 });
    const story = this.story || {};
    const intro = story.chapterIntro || {};
    const lines = (intro[String(chapter.id)] || []).slice(0, 2);
    const text = `🌅 챕터 ${chapter.id}\n${chapter.name || ''}` + (lines[1] ? `\n\n${lines[1]}` : '');
    const t = this.add.text(cx, cy, text, {
      fontFamily: 'sans-serif', fontSize: '20px', fontStyle: 'bold',
      color: '#ffd76b', align: 'center',
      stroke: '#000000', strokeThickness: 4
    }).setOrigin(0.5).setDepth(48).setAlpha(0).setScale(0.7);
    this.tweens.add({
      targets: t,
      alpha: 1, scale: 1,
      duration: 320,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: t,
          alpha: 0,
          y: cy - 30,
          duration: 800,
          delay: 1800,
          onComplete: () => t.destroy()
        });
      }
    });
    this.cameras.main.flash(220, 255, 200, 100);
  }

  _ensureMentalVignette() {
    if (this.mentalVignette) return;
    // 화면 가장자리 빨간 vignette (placeholder: stroke가 두꺼운 사각 frame)
    this.mentalVignette = this.add.rectangle(SCREEN.WIDTH / 2, SCREEN.HEIGHT / 2, SCREEN.WIDTH - 4, SCREEN.HEIGHT - 4, 0x000000, 0)
      .setStrokeStyle(16, 0xff3344, 0)
      .setDepth(46);
  }

  _applyOfflineRewardOnce() {
    if (this._offlineApplied) return;
    this._offlineApplied = true;
    const cfg = this.cache.json.get('mental-config');
    const stagesCfg = this.cache.json.get('stages')?.config;
    const reward = OfflineSystem.computeReward(this.save, this.companion, cfg, this.rebirth.getOfflineMul(), stagesCfg);
    if (reward.sec >= 60) {
      OfflineSystem.apply(this, this.save, reward);
      EventBus.emit('dialogue:line', {
        text: `자리 비운 사이 ${Math.floor(reward.sec / 60)}분, 골드 ${reward.gold} 획득.`,
        mood: 'normal',
        durationMs: 2200
      });
    }
  }

  _buildContext() {
    const self = this;
    return {
      save: this.save,
      // 탭 데미지 베이스
      getTapBaseDmg() { return self.growth ? self.growth.getTapBaseDmg() : 1; },
      // 멘탈
      getMentalAtkMul() { return self.mental ? self.mental.getAtkMul() : 1; },
      getMentalCritMul() { return self.mental ? self.mental.getCritMul() : 1; },
      getMentalMissAdd() { return self.mental ? self.mental.getMissAdd() : 0; },
      // 패시브 / 업그레이드
      getPassiveMentalMaxAdd() {
        const g = self.growth ? self.growth.getMentalMaxAdd() : 0;
        const ar = self.artifact ? self.artifact.totalEffect('mentalMaxAdd') : 0;
        const ru = self.rune ? self.rune.totalEffect('mentalMaxAdd') : 0;
        return g + ar + ru;
      },
      getMentalDmgReduce() {
        const a = self.growth ? self.growth.getMentalDmgReduce() : 0;
        const b = self.equipment ? self.equipment.getMentalDmgReduce() : 0;
        const c = self.rebirth ? self.rebirth.getMentalDmgReduce() : 0;
        return Math.min(0.85, a + b + c);
      },
      getMentalRegenPerSec() {
        const a = self.growth ? self.growth.getMentalRegenPerSec() : 0;
        const b = self.equipment ? self.equipment.getMentalRegenPerSec() : 0;
        const p = self.pets ? self.pets.effect('mentalRegenPerSec') : 0;
        const ar = self.artifact ? self.artifact.totalEffect('mentalRegenPerSec') : 0;
        const t = self.title ? self.title.effect('mentalRegenPerSec') : 0;
        const ru = self.rune ? self.rune.totalEffect('mentalRegenPerSec') : 0;
        return a + b + p + ar + t + ru;
      },
      getBossMentalBonusMul() { return self.growth ? self.growth.getBossMentalBonusMul() : 1; },
      getMinMental() { return self.equipment ? self.equipment.getMinMental() : 0; },
      // 골드/EXP 보너스
      getGoldBonus() {
        const g = self.growth ? self.growth.getGoldBonus() : 0;
        const e = self.equipment ? self.equipment.getGoldBonus() : 0;
        const p = self.pets ? self.pets.effect('goldBonus') : 0;
        const c = self.costumes ? self.costumes.effect('goldBonus') : 0;
        const ar = self.artifact ? self.artifact.totalEffect('goldBonus') : 0;
        const t = self.title ? self.title.effect('goldBonus') : 0;
        const ru = self.rune ? self.rune.totalEffect('goldBonus') : 0;
        const h = self.hero ? self.hero.bonus('goldBonus') : 0;
        const sn = self.season ? self.season.globalBonus('goldBonus') : 0;
        return g + e + p + c + ar + t + ru + h + sn;
      },
      getExpBonus() {
        const g = self.growth ? (self.growth.getExpBonus?.() || 0) : 0;
        const e = self.equipment ? self.equipment.getExpBonus() : 0;
        const p = self.pets ? self.pets.effect('expBonus') : 0;
        const ar = self.artifact ? self.artifact.totalEffect('expBonus') : 0;
        const t = self.title ? self.title.effect('expBonus') : 0;
        const ru = self.rune ? self.rune.totalEffect('expBonus') : 0;
        const h = self.hero ? self.hero.bonus('expBonus') : 0;
        const sn = self.season ? self.season.globalBonus('expBonus') : 0;
        return g + e + p + ar + t + ru + h + sn;
      },
      // 크리티컬
      getCritRate() {
        const g = self.growth ? self.growth.getCritRate() : 0.05;
        const e = self.equipment ? self.equipment.getCritAdd() : 0;
        const r = self.rebirth ? self.rebirth.getCritAdd() : 0;
        const p = self.pets ? self.pets.effect('crit') : 0;
        const c = self.costumes ? self.costumes.effect('crit') : 0;
        const ar = self.artifact ? self.artifact.totalEffect('crit') : 0;
        const t = self.title ? self.title.effect('crit') : 0;
        const ru = self.rune ? self.rune.totalEffect('crit') : 0;
        const h = self.hero ? self.hero.bonus('crit') : 0;
        const sn = self.season ? self.season.globalBonus('crit') : 0;
        return Math.min(0.95, g + e + r + p + c + ar + t + ru + h + sn);
      },
      getCritMul() {
        const g = self.growth ? self.growth.getCritMul() : 2.0;
        const e = self.equipment ? self.equipment.getCritMulAdd() : 0;
        const ar = self.artifact ? self.artifact.totalEffect('critMulAdd') : 0;
        const ru = self.rune ? self.rune.totalEffect('critMulAdd') : 0;
        return g + e + ar + ru;
      },
      // 장비 + 펫 + 코스튬 + 환생 퍼크 + 신물 + 칭호 + 룬 + 영웅보너스 + 시즌 atk 보너스
      getEquipAtkBonus() {
        const e = self.equipment ? self.equipment.getAtkBonus() : 0;
        const p = self.pets ? self.pets.effect('atkBonus') : 0;
        const c = self.costumes ? self.costumes.effect('atkBonus') : 0;
        const r = self.rebirth ? (self.rebirth.getTapBonusAdd?.() || 0) : 0;
        const g = self.growth ? (self.growth.getAtkBonusFromPassive?.() || 0) : 0;
        const ar = self.artifact ? self.artifact.totalEffect('atkBonus') : 0;
        const t = self.title ? self.title.effect('atkBonus') : 0;
        const ru = self.rune ? self.rune.totalEffect('atkBonus') : 0;
        const h = self.hero ? self.hero.bonus('atkBonus') : 0;
        const sn = self.season ? self.season.globalBonus('atkBonus') : 0;
        return e + p + c + r + g + ar + t + ru + h + sn;
      },
      // 신물 + 룬 보스 데미지 보너스
      getBossDmgMul() {
        const ar = self.artifact ? self.artifact.totalEffect('bossDmgMul') : 0;
        const ru = self.rune ? self.rune.totalEffect('bossDmgMul') : 0;
        return 1 + ar + ru;
      },
      // 환생 atk
      getRebirthAtkMul() { return self.rebirth ? self.rebirth.getAtkMul() : 1; },
      getRebirthStartMentalAdd() { return self.rebirth ? self.rebirth.getStartMentalAdd() : 0; },
      // 부스트 멀티플라이어 (BoostSystem이 활성화 시 ×2)
      getBoostMul() { return self.boost ? self.boost.bonusMul() : 1; },
      // 업그레이드 노출
      upgrades: this.save.upgrades
    };
  }

  _teardown() {
    SaveManager.save(this.save);
    if (this._saveTimer) this._saveTimer.remove();
    this._offs?.forEach((f) => f && f());
    this._offs = [];
    [this.clickSys, this.stageSys, this.mental, this.dialogue, this.growth, this.equipment, this.companion, this.skillSys, this.stats, this.autoUpgrade, this.missions, this.achievements, this.boost, this.pets, this.costumes, this.codex, this.artifact, this.title, this.rune, this.hero, this.season, this.dungeon].forEach((s) => s?.destroy?.());
    [this.hud, this.dmgPopup, this.bubble, this.encourageBtn, this.skillBtns, this.companionSlots, this.stageInfo, this.autoToggle, this.missionPanel, this.boostBtn, this.petDisplay].forEach((u) => u?.destroy?.());
    if (this.currentEnemy) { this.currentEnemy.destroy(); this.currentEnemy = null; }
    if (this.currentBoss) { this.currentBoss.destroy(); this.currentBoss = null; }
    if (this.mentalVignette) { this.mentalVignette.destroy(); this.mentalVignette = null; }
    if (this.heroEntity) { this.heroEntity.destroy(); this.heroEntity = null; }
    if (this.hero) { this.hero.destroy(); this.hero = null; }
  }

  // FX 스프라이트 한 번 재생 후 자동 제거
  _spawnFx(animKey, x, y, options = {}) {
    if (!this.anims.exists(animKey)) return null;
    const anim = this.anims.get(animKey);
    if (!anim || !anim.frames?.length) return null;
    const sheetKey = anim.frames[0].textureKey;
    if (!this.textures.exists(sheetKey)) return null;
    const fx = this.add.sprite(x, y, sheetKey, anim.frames[0].textureFrame)
      .setDepth(options.depth || 22)
      .setScale(options.scale || 1);
    fx.play(animKey);
    fx.once('animationcomplete', () => fx.destroy());
    return fx;
  }
}
