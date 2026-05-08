import EventBus from '../managers/EventBus.js';
import heroes from '../../data/heroes.json';
import enemies from '../../data/enemies.json';
import bosses from '../../data/bosses.json';
import companions from '../../data/companions.json';
import weapons from '../../data/weapons.json';
import equipment from '../../data/equipment.json';
import skills from '../../data/skills.json';
import stages from '../../data/stages.json';
import mentalConfig from '../../data/mental-config.json';
import dialogues from '../../data/dialogues.json';
import upgrades from '../../data/upgrades.json';
import rebirth from '../../data/rebirth.json';
import story from '../../data/story.json';
import missions from '../../data/missions.json';
import achievements from '../../data/achievements.json';
import gacha from '../../data/gacha.json';
import pets from '../../data/pets.json';
import dailyRewards from '../../data/daily-rewards.json';
import shop from '../../data/shop.json';
import tower from '../../data/tower.json';
import dailyBoss from '../../data/daily-boss.json';
import costumes from '../../data/costumes.json';
import weaponCatalog from '../../data/weapon-catalog.json';
import artifacts from '../../data/artifacts.json';
import equipmentSets from '../../data/equipment-sets.json';
import titles from '../../data/titles.json';
import runes from '../../data/runes.json';
import dungeons from '../../data/dungeons.json';
import seasons from '../../data/seasons.json';
import enemySpriteMap from '../../data/enemy-sprite-map.json';
import weaponIconMap from '../../data/weapon-icon-map.json';
import artifactIconMap from '../../data/artifact-icon-map.json';
import runeIconMap from '../../data/rune-icon-map.json';
import equipmentIconMap from '../../data/equipment-icon-map.json';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    this.load.on('loaderror', (file) => {
      console.warn('[BootScene] asset load failed:', file.key, file.src);
    });

    // 영웅 9종 — 4×3 grid, cell 128×128, total 512×384
    [
      'rookie', 'knight', 'berserker', 'scholar', 'monk',
      'ninja', 'valkyrie', 'void_lord', 'true_hero'
    ].forEach((id) => {
      this.load.spritesheet(`hero_${id}`, `assets/hero/hero_${id}.png`, {
        frameWidth: 128, frameHeight: 128
      });
    });

    // 보스 Ch1~10 — 원본 직사각 cell 비율 보존 (cell 384×512, total 1536×512)
    [
      'forest_lord', 'goblin_chief', 'lich', 'ifrit', 'demon_king',
      'necromancer', 'time_tyrant', 'true_demon_king', 'dimension_warden', 'forgotten_lord'
    ].forEach((id) => {
      this.load.spritesheet(`boss_${id}`, `assets/bosses/boss_${id}.png`, {
        frameWidth: 384, frameHeight: 512
      });
    });
    // 보스 Ch11~20 — 정사각 cell (384×384, total 1536×384)
    [
      'star_eater', 'cosmic_creator', 'eden_warden', 'deity_killer', 'time_devourer',
      'the_one', 'multiverse_king', 'the_author', 'absolute_truth', 'the_source'
    ].forEach((id) => {
      this.load.spritesheet(`boss_${id}`, `assets/bosses/boss_${id}.png`, {
        frameWidth: 384, frameHeight: 384
      });
    });

    // 적 챕터 시트 15장 — 6×3 grid, 직사각 cell 128×170 (원본 비율 보존), total 768×512
    [
      'enemy_ch01_forest', 'enemy_ch02_cave', 'enemy_ch03_graveyard', 'enemy_ch04_volcano', 'enemy_ch05_demoncastle',
      'enemy_ch06_soulplain', 'enemy_ch07_timerift', 'enemy_ch08_voidend', 'enemy_ch09_dimensionrift', 'enemy_ch10_library',
      'enemy_ch11_startomb', 'enemy_ch12_universeend', 'enemy_ch13_garden', 'enemy_ch14_fallengods', 'enemy_ch17_multiverse'
    ].forEach((sheet) => {
      this.load.spritesheet(sheet, `assets/enemies/${sheet}.png`, {
        frameWidth: 128, frameHeight: 170
      });
    });

    // 무기 시트 4 + 방패 1 (각 5×2 cell, weapon_shields는 3×2)
    ['weapon_sheet_a', 'weapon_sheet_b', 'weapon_sheet_c', 'weapon_sheet_d'].forEach((id) => {
      this.load.spritesheet(id, `assets/icons/${id}.png`, { frameWidth: 96, frameHeight: 96 });
    });
    this.load.spritesheet('weapon_shields', 'assets/icons/weapon_shields.png', { frameWidth: 128, frameHeight: 128 });

    // 신물 시트 5장 (5×2 cell)
    ['artifact_sheet_a','artifact_sheet_b','artifact_sheet_c','artifact_sheet_d','artifact_sheet_e'].forEach((id) => {
      this.load.spritesheet(id, `assets/icons/${id}.png`, { frameWidth: 96, frameHeight: 96 });
    });

    // 룬 시트 6장 (5×2 cell)
    ['rune_sheet_a','rune_sheet_b','rune_sheet_c','rune_sheet_d','rune_sheet_e','rune_sheet_f'].forEach((id) => {
      this.load.spritesheet(id, `assets/icons/${id}.png`, { frameWidth: 96, frameHeight: 96 });
    });

    // 갑옷(장비) 시트 12장 (5×2 cell)
    ['armor_sheet_a','armor_sheet_b','armor_sheet_c','armor_sheet_d','armor_sheet_e','armor_sheet_f',
     'armor_sheet_g','armor_sheet_h','armor_sheet_i','armor_sheet_j','armor_sheet_k','armor_sheet_l'].forEach((id) => {
      this.load.spritesheet(id, `assets/icons/${id}.png`, { frameWidth: 96, frameHeight: 96 });
    });

    // FX 시트 3장 (각 6×3 cell 96×96)
    ['fx_sparkle_levelup_gacha', 'fx_dust_rune_magic', 'fx_boss_chapter_boost'].forEach((id) => {
      this.load.spritesheet(id, `assets/effects/${id}.png`, { frameWidth: 96, frameHeight: 96 });
    });

    // 배경 20챕터 — 500×500 단일 image (BG_RECT 390×500에 맞춰 표시)
    for (let i = 1; i <= 20; i++) {
      const id = String(i).padStart(2, '0');
      this.load.image(`bg_chapter_${id}`, `assets/backgrounds/bg_chapter_${id}.png`);
    }

    // 펫 73종 — 단일 64×64 image (합본 시트에서 셀별 크롭됨)
    [
      'cat_kuro','dog_shiro','rabbit','butterfly','fox','owl','hamster','frog','bee','firefly',
      'monkey','deer','hedgehog','raccoon','turtle','wolf','badger','bird','raven','parrot',
      'eagle','lion','tiger','elephant','koala','sloth','panda','panda_red','raptor',
      'octopus','whale','dolphin','lobster','seahorse','shark','golden_fish','swan','snail',
      'ice_wolf','kitsune','yeti','salamander','moonrabbit','phoenix_chick','kraken','sphinx','celestial_cat',
      'phoenix','dragon_pet','unicorn','pegasus','cerberus','chimera','sky_serpent','wyvern','djinn',
      'behemoth','leviathan','basilisk','deep_squid','moth_king','world_tree','godbeast','merfolk','manticore',
      'pixie','harpy','valkyrie_pet','lich_pet','godhound','wyrm','starborn','voidkin'
    ].forEach((id) => {
      this.load.image(`pet_${id}`, `assets/pets/pet_${id}.png`);
    });

    // 동료 36종 — 2×1 grid (idle/attack), cell 128×128, total 256×128
    [
      'warrior','archer','mage','ninja','paladin','knight','earth_warrior','healer','bard','monk',
      'fire_witch','ice_archer','lightning_mage','berserker','samurai_npc','dragon_knight','void_caster','valkyrie','alchemist','ranger',
      'star_knight','void_walker_npc','garden_keeper_npc','shaman','dancer','wind_dancer','time_mage','chrono_sage','story_weaver',
      'celestial_blade','beast_master','necromancer','deity_blade','truth_blade','source_emissary','guardian'
    ].forEach((id) => {
      this.load.spritesheet(`companion_${id}`, `assets/companions/companion_${id}.png`, {
        frameWidth: 128, frameHeight: 128
      });
    });

    // 데이터 캐시 등록
    this.cache.json.add('heroes', heroes);
    this.cache.json.add('enemies', enemies);
    this.cache.json.add('bosses', bosses);
    this.cache.json.add('companions', companions);
    this.cache.json.add('weapons', weapons);
    this.cache.json.add('equipment', equipment);
    this.cache.json.add('skills', skills);
    this.cache.json.add('stages', stages);
    this.cache.json.add('mental-config', mentalConfig);
    this.cache.json.add('dialogues', dialogues);
    this.cache.json.add('upgrades', upgrades);
    this.cache.json.add('rebirth', rebirth);
    this.cache.json.add('story', story);
    this.cache.json.add('missions', missions);
    this.cache.json.add('achievements', achievements);
    this.cache.json.add('gacha', gacha);
    this.cache.json.add('pets', pets);
    this.cache.json.add('daily-rewards', dailyRewards);
    this.cache.json.add('shop', shop);
    this.cache.json.add('tower', tower);
    this.cache.json.add('daily-boss', dailyBoss);
    this.cache.json.add('costumes', costumes);
    this.cache.json.add('weapon-catalog', weaponCatalog);
    this.cache.json.add('artifacts', artifacts);
    this.cache.json.add('equipment-sets', equipmentSets);
    this.cache.json.add('titles', titles);
    this.cache.json.add('runes', runes);
    this.cache.json.add('dungeons', dungeons);
    this.cache.json.add('seasons', seasons);
    this.cache.json.add('enemy-sprite-map', enemySpriteMap);
    this.cache.json.add('weapon-icon-map', weaponIconMap);
    this.cache.json.add('artifact-icon-map', artifactIconMap);
    this.cache.json.add('rune-icon-map', runeIconMap);
    this.cache.json.add('equipment-icon-map', equipmentIconMap);
  }

  create() {
    EventBus.init(this);
    this.createPlaceholderTextures();
    this.createHeroAnimations();
    this.createBossAnimations();
    this.createEnemyAnimations();
    this.createCompanionAnimations();
    this.createFxAnimations();
    this.scene.start('TitleScene');
  }

  // FX 시트 anim
  // fx_sparkle_levelup_gacha: row0 = sparkle burst (6f), row1 = levelup beam (6f), row2 = gacha box (6f)
  // fx_dust_rune_magic: row0 = dust kill (6f), row1 = magic circle (6f), row2 = rune drop (6f)
  // fx_boss_chapter_boost: row0 = boss banner (6f), row1 = chapter banner (6f), row2 = boost band (6f)
  createFxAnimations() {
    const def = [
      { sheet: 'fx_sparkle_levelup_gacha', anims: [
        { name: 'sparkle_burst', frames: [0,1,2,3,4,5], fr: 18, repeat: 0 },
        { name: 'levelup_beam',  frames: [6,7,8,9,10,11], fr: 16, repeat: 0 },
        { name: 'gacha_box',     frames: [12,13,14,15,16,17], fr: 12, repeat: 0 }
      ]},
      { sheet: 'fx_dust_rune_magic', anims: [
        { name: 'dust_kill',    frames: [0,1,2,3,4,5], fr: 16, repeat: 0 },
        { name: 'magic_circle', frames: [6,7,8,9,10,11], fr: 14, repeat: 0 },
        { name: 'rune_drop',    frames: [12,13,14,15,16,17], fr: 14, repeat: 0 }
      ]},
      { sheet: 'fx_boss_chapter_boost', anims: [
        { name: 'boss_banner',    frames: [0,1,2,3,4,5], fr: 14, repeat: 0 },
        { name: 'chapter_banner', frames: [6,7,8,9,10,11], fr: 14, repeat: 0 },
        { name: 'boost_band',     frames: [12,13,14,15,16,17], fr: 14, repeat: 0 }
      ]}
    ];
    def.forEach((d) => {
      if (!this.textures.exists(d.sheet)) return;
      d.anims.forEach((a) => {
        const animKey = `fx_${a.name}`;
        if (this.anims.exists(animKey)) return;
        this.anims.create({
          key: animKey,
          frames: this.anims.generateFrameNumbers(d.sheet, { frames: a.frames }),
          frameRate: a.fr,
          repeat: a.repeat
        });
      });
    });
  }

  // 동료 36종 — 2 frames (idle/attack)
  createCompanionAnimations() {
    const ids = [
      'warrior','archer','mage','ninja','paladin','knight','earth_warrior','healer','bard','monk',
      'fire_witch','ice_archer','lightning_mage','berserker','samurai_npc','dragon_knight','void_caster','valkyrie','alchemist','ranger',
      'star_knight','void_walker_npc','garden_keeper_npc','shaman','dancer','wind_dancer','time_mage','chrono_sage','story_weaver',
      'celestial_blade','beast_master','necromancer','deity_blade','truth_blade','source_emissary','guardian'
    ];
    ids.forEach((id) => {
      const key = `companion_${id}`;
      if (!this.textures.exists(key)) return;
      const anims = [
        { name: 'idle',   frames: [0],    fr: 1, repeat: -1 },
        { name: 'attack', frames: [1, 0], fr: 6, repeat: 0 }
      ];
      anims.forEach((a) => {
        const animKey = `${key}_${a.name}`;
        if (this.anims.exists(animKey)) return;
        this.anims.create({
          key: animKey,
          frames: this.anims.generateFrameNumbers(key, { frames: a.frames }),
          frameRate: a.fr,
          repeat: a.repeat
        });
      });
    });
  }

  // 적 시트별 매핑 — slot(0~5)을 baseFrame으로 변환, idle/attack/death 3종 anim
  createEnemyAnimations() {
    const map = this.cache.json.get('enemy-sprite-map');
    if (!map) return;
    Object.entries(map).forEach(([id, m]) => {
      if (id.startsWith('_')) return;
      if (!this.textures.exists(m.sheet)) return;
      const base = m.slot * 3;
      const anims = [
        { name: 'idle',   frames: [base],     fr: 1, repeat: -1 },
        { name: 'attack', frames: [base+1, base, base+1], fr: 8, repeat: 0 },
        { name: 'death',  frames: [base+2],   fr: 1, repeat: 0 }
      ];
      anims.forEach((a) => {
        const animKey = `enemy_${id}_${a.name}`;
        if (this.anims.exists(animKey)) return;
        this.anims.create({
          key: animKey,
          frames: this.anims.generateFrameNumbers(m.sheet, { frames: a.frames }),
          frameRate: a.fr,
          repeat: a.repeat
        });
      });
    });
  }

  // 보스 20종 공용 애니메이션
  // 시트 레이아웃 (4×1 = 4 frames):
  //   0: intro / 1: idle / 2: attack / 3: death
  createBossAnimations() {
    const ids = [
      'forest_lord', 'goblin_chief', 'lich', 'ifrit', 'demon_king',
      'necromancer', 'time_tyrant', 'true_demon_king', 'dimension_warden', 'forgotten_lord',
      'star_eater', 'cosmic_creator', 'eden_warden', 'deity_killer', 'time_devourer',
      'the_one', 'multiverse_king', 'the_author', 'absolute_truth', 'the_source'
    ];
    ids.forEach((id) => {
      const key = `boss_${id}`;
      if (!this.textures.exists(key)) return;
      const anims = [
        { name: 'intro',  frames: [0, 1],    fr: 4, repeat: 0 },
        { name: 'idle',   frames: [1, 0, 1], fr: 2, repeat: -1 },
        { name: 'attack', frames: [1, 2, 1], fr: 8, repeat: 0 },
        { name: 'death',  frames: [3],       fr: 1, repeat: 0 }
      ];
      anims.forEach((a) => {
        const animKey = `${key}_${a.name}`;
        if (this.anims.exists(animKey)) return;
        this.anims.create({
          key: animKey,
          frames: this.anims.generateFrameNumbers(key, { frames: a.frames }),
          frameRate: a.fr,
          repeat: a.repeat
        });
      });
    });
  }

  // 영웅 9종 공용 애니메이션
  // 시트 레이아웃 (4×3 = 12 frames):
  //   Row 1 (0-3): idle — awake / normal / tense / (alt)
  //   Row 2 (4-7): 위험 — danger / fear / flee / (alt)
  //   Row 3 (8-11): 액션 — attack_1 / attack_2 / hit / levelup
  createHeroAnimations() {
    const ids = ['rookie','knight','berserker','scholar','monk','ninja','valkyrie','void_lord','true_hero'];
    ids.forEach((id) => {
      const key = `hero_${id}`;
      if (!this.textures.exists(key)) return;
      const anims = [
        { name: 'idle',    frames: [0, 1],       fr: 1.5, repeat: -1 }, // 호흡 (1초마다 토글)
        { name: 'fear',    frames: [4, 5, 6, 5], fr: 6, repeat: -1 },
        { name: 'attack',  frames: [8, 9],       fr: 16, repeat: 0 },
        { name: 'hit',     frames: [10],         fr: 1, repeat: 0 },
        { name: 'levelup', frames: [11],         fr: 1, repeat: 0 }
      ];
      anims.forEach((a) => {
        const animKey = `${key}_${a.name}`;
        if (this.anims.exists(animKey)) return;
        this.anims.create({
          key: animKey,
          frames: this.anims.generateFrameNumbers(key, { frames: a.frames }),
          frameRate: a.fr,
          repeat: a.repeat
        });
      });
    });
  }

  // 에셋 교체 전까지 사용할 단색 사각형 텍스처
  createPlaceholderTextures() {
    const make = (key, color, w = 16, h = 16) => {
      if (this.textures.exists(key)) return;
      const g = this.add.graphics({ x: 0, y: 0 });
      g.fillStyle(color, 1);
      g.fillRect(0, 0, w, h);
      g.generateTexture(key, w, h);
      g.destroy();
    };

    make('px_white', 0xffffff, 1, 1);
    make('px_black', 0x000000, 1, 1);
    make('hero_rookie', 0xf2c2a8, 64, 64);
    make('boss_generic', 0x8b2500, 96, 96);

    // 적 텍스처는 enemies.json color로 동적 생성
    const enemiesCache = this.cache.json.get('enemies');
    Object.values(enemiesCache).forEach((e) => {
      const color = parseInt(e.color, 16);
      const size = e.size || 40;
      make(`enemy_${e.id}`, color, size, size);
    });

    // 보스 텍스처
    const bossesCache = this.cache.json.get('bosses');
    Object.values(bossesCache).forEach((b) => {
      const color = parseInt(b.color, 16);
      const size = b.size || 96;
      make(`boss_${b.id}`, color, size, size);
    });
  }
}
