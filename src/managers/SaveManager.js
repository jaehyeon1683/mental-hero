const KEY = 'mental-hero/save/v1';

const DEFAULT_STATE = {
  ver: 1,
  lastPlay: 0,
  hero: {
    level: 1,
    exp: 0,
    hp: 100,
    hpMaxBonus: 0
  },
  wallet: {
    gold: 0,
    crystals: 0
  },
  stage: {
    current: 1,
    chapter: 1,
    enemiesKilledOnStage: 0,
    bestStage: 1
  },
  weapons: {
    owned: ['wood_sword'],
    equipped: 'wood_sword',
    levels: { wood_sword: 1 }
  },
  upgrades: {},
  equipment: {
    owned: [],
    equipped: { armor: null, accessory: null, amulet: null }
  },
  companions: {
    hired: [],
    levels: {}
  },
  passives: {},
  rebirthPerks: {},
  rebirthCount: 0,
  achievements: {},
  autoUpgrade: {
    enabled: false,
    intervalMs: 1600,
    target: 'cheapest'
  },
  stats: {
    totalKills: 0,
    totalBossKills: 0,
    totalGold: 0,
    totalDamage: 0,
    playtimeSec: 0,
    deepestStage: 1,
    fleeCount: 0,
    encourageCount: 0
  },
  dailyMissions: {
    date: '',
    list: []
  },
  gacha: {
    lastFreeAt: 0,
    adRollsToday: 0,
    adRollsDate: '',
    lastAdAt: 0,
    rollHistory: []
  },
  pets: {
    unlocked: ['cat_kuro'],
    equipped: 'cat_kuro'
  },
  attendance: {
    lastDate: '',
    streak: 0,
    totalDays: 0
  },
  shopDailyUsed: {
    date: ''
  },
  tower: {
    lastFreeAt: 0,
    extraToday: 0,
    extraDate: '',
    bestLayer: 0,
    totalRuns: 0
  },
  dailyBoss: {
    date: '',
    challenged: false,
    bestDmgPct: 0,
    totalKills: 0
  },
  costumes: {
    unlocked: ['default'],
    equipped: 'default'
  },
  artifacts: {
    owned: []
  },
  titles: {
    unlocked: [],
    equipped: null
  },
  runes: {
    owned: []
  },
  heroes: {
    unlocked: ['rookie'],
    selected: 'rookie'
  },
  dungeons: {
    mine: { lastCollect: 0, totalCollects: 0 },
    abyss: { lastChallenge: 0, bestLayer: 0, totalRuns: 0 },
    raid: { lastChallenge: 0, bestDmgPct: 0, totalRuns: 0 }
  },
  season: {
    id: null,
    missionProgress: {},
    missionClaimed: {}
  },
  codex: {
    discovered: {
      enemies: [],
      bosses: [],
      companions: [],
      weapons: [],
      equipment: [],
      pets: [],
      costumes: [],
      skills: [],
      artifacts: [],
      titles: [],
      runes: [],
      heroes: ['rookie']
    },
    milestoneClaimed: {
      enemies: false,
      bosses: false,
      companions: false,
      weapons: false,
      equipment: false,
      pets: false,
      costumes: false,
      skills: false,
      artifacts: false,
      titles: false,
      runes: false,
      heroes: false
    }
  },
  flags: {
    seenIntro: false
  }
};

export default class SaveManager {
  static load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return SaveManager._clone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return SaveManager._merge(SaveManager._clone(DEFAULT_STATE), parsed);
    } catch (e) {
      console.error('[SaveManager] load failed', e);
      return SaveManager._clone(DEFAULT_STATE);
    }
  }

  static save(state) {
    try {
      state.lastPlay = Date.now();
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.error('[SaveManager] save failed', e);
      return false;
    }
  }

  static reset() {
    try {
      localStorage.removeItem(KEY);
    } catch (e) {
      console.error('[SaveManager] reset failed', e);
    }
  }

  static defaults() {
    return SaveManager._clone(DEFAULT_STATE);
  }

  static _clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  static _merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    for (const k in src) {
      if (src[k] !== null && typeof src[k] === 'object' && !Array.isArray(src[k])) {
        base[k] = SaveManager._merge(base[k] || {}, src[k]);
      } else {
        base[k] = src[k];
      }
    }
    return base;
  }
}
