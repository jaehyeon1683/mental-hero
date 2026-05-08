import EventBus from '../managers/EventBus.js';

// 도감 시스템 — 적/보스/장비/펫/코스튬 첫 발견 자동 추적 + 보상.
// 카테고리별 100% 완료 시 마일스톤 보상.
// 데이터 출처는 기존 data/*.json (별도 codex.json 없음).

const CATEGORIES = ['enemies', 'bosses', 'companions', 'weapons', 'equipment', 'pets', 'costumes', 'skills', 'artifacts', 'titles', 'runes', 'heroes'];

// 첫 발견 보상 (카테고리별)
const DISCOVER_REWARD = {
  enemies:    { gold: 50,  crystals: 0 },  // gold = base * stage
  bosses:     { gold: 0,   crystals: 2 },
  companions: { gold: 0,   crystals: 2 },
  weapons:    { gold: 0,   crystals: 1 },
  equipment:  { gold: 100, crystals: 0 },
  pets:       { gold: 0,   crystals: 2 },
  costumes:   { gold: 0,   crystals: 1 },
  skills:     { gold: 0,   crystals: 2 },
  artifacts:  { gold: 0,   crystals: 0 },
  titles:     { gold: 0,   crystals: 3 },
  runes:      { gold: 0,   crystals: 1 },
  heroes:     { gold: 0,   crystals: 5 }
};

// 100% 완료 시 마일스톤 보상
const MILESTONE_REWARD = {
  enemies:    { crystals: 18 },
  bosses:     { crystals: 25 },
  companions: { crystals: 15 },
  weapons:    { crystals: 14 },
  equipment:  { crystals: 20 },
  pets:       { crystals: 18 },
  costumes:   { crystals: 12 },
  skills:     { crystals: 14 },
  artifacts:  { crystals: 30 },
  titles:     { crystals: 25 },
  runes:      { crystals: 35 },
  heroes:     { crystals: 50 }
};

export default class CodexSystem {
  constructor(scene, ctx) {
    this.scene = scene;
    this.ctx = ctx;

    // 데이터 캐시 — 카테고리별 전체 id 목록
    const skillsRaw = scene.cache.json.get('skills') || {};
    const skillsFlat = {};
    for (const id in (skillsRaw.active || {})) skillsFlat[id] = { ...skillsRaw.active[id], skillType: 'active' };
    for (const id in (skillsRaw.passive || {})) skillsFlat[id] = { ...skillsRaw.passive[id], skillType: 'passive' };

    this.data = {
      enemies:    scene.cache.json.get('enemies') || {},
      bosses:     scene.cache.json.get('bosses') || {},
      companions: scene.cache.json.get('companions') || {},
      weapons:    this._asObject(scene.cache.json.get('weapon-catalog')?.list || []),
      equipment:  scene.cache.json.get('equipment') || {},
      pets:       this._asObject(scene.cache.json.get('pets')?.list || []),
      costumes:   this._asObject(scene.cache.json.get('costumes')?.list || []),
      skills:     skillsFlat,
      artifacts:  this._asObject(scene.cache.json.get('artifacts')?.list || []),
      titles:     this._asObject(scene.cache.json.get('titles')?.list || []),
      runes:      this._asObject(scene.cache.json.get('runes')?.list || []),
      heroes:     scene.cache.json.get('heroes') || {}
    };

    // save.codex 초기화 (없으면)
    if (!ctx.save.codex) {
      ctx.save.codex = {
        discovered: { enemies: [], bosses: [], companions: [], weapons: [], equipment: [], pets: [], costumes: [], skills: [], artifacts: [], titles: [], runes: [], heroes: ['rookie'] },
        milestoneClaimed: { enemies: false, bosses: false, companions: false, weapons: false, equipment: false, pets: false, costumes: false, skills: false, artifacts: false, titles: false, runes: false, heroes: false }
      };
    }
    // 누락된 카테고리 보강 (구버전 세이브 마이그레이션)
    if (!ctx.save.codex.discovered || typeof ctx.save.codex.discovered !== 'object') ctx.save.codex.discovered = {};
    if (!ctx.save.codex.milestoneClaimed || typeof ctx.save.codex.milestoneClaimed !== 'object') ctx.save.codex.milestoneClaimed = {};
    for (const c of CATEGORIES) {
      if (!Array.isArray(ctx.save.codex.discovered[c])) ctx.save.codex.discovered[c] = [];
      if (typeof ctx.save.codex.milestoneClaimed[c] !== 'boolean') ctx.save.codex.milestoneClaimed[c] = false;
    }

    this._offs = [];

    // 적 처치 → 적 도감 (단, bosses에 속한 id면 무시 — 보스는 boss:killed로만)
    this._offs.push(EventBus.on('enemy:killed', (p) => {
      if (!p?.id) return;
      if (this.data.bosses[p.id]) return; // 보스 재발행 무시
      if (this.data.enemies[p.id]) this._discover('enemies', p.id);
    }, this));

    // 동료 영입 → 동료 도감
    this._offs.push(EventBus.on('companion:hire', (p) => {
      const id = p?.id;
      if (!id || !this.data.companions[id]) return;
      this._discover('companions', id);
    }, this));

    // 무기 구매/획득 → 무기 도감
    this._offs.push(EventBus.on('weapon:buy', (p) => {
      const id = p?.id;
      if (!id || !this.data.weapons[id]) return;
      this._discover('weapons', id);
    }, this));
    this._offs.push(EventBus.on('weapon:obtained', (p) => {
      const id = p?.id;
      if (!id || !this.data.weapons[id]) return;
      this._discover('weapons', id);
    }, this));

    // 패시브 구매 → 스킬 도감
    this._offs.push(EventBus.on('passive:buy', (p) => {
      const id = p?.id;
      if (!id || !this.data.skills[id]) return;
      this._discover('skills', id);
    }, this));
    // 액티브 사용 (skill:cast 이벤트 또는 skill:powerSlash 등)
    this._offs.push(EventBus.on('skill:cast', (p) => {
      const id = p?.id;
      if (!id || !this.data.skills[id]) return;
      this._discover('skills', id);
    }, this));

    // 신물 구매 → 신물 도감
    this._offs.push(EventBus.on('artifact:buy', (p) => {
      const id = p?.id;
      if (!id || !this.data.artifacts[id]) return;
      this._discover('artifacts', id);
    }, this));

    // 칭호 해금 → 칭호 도감
    this._offs.push(EventBus.on('title:unlocked', (p) => {
      const id = p?.def?.id;
      if (!id || !this.data.titles[id]) return;
      this._discover('titles', id);
    }, this));

    // 룬 획득 → 룬 도감
    this._offs.push(EventBus.on('rune:obtained', (p) => {
      const id = p?.id;
      if (!id || !this.data.runes[id]) return;
      this._discover('runes', id);
    }, this));

    // 영웅 해금 → 영웅 도감
    this._offs.push(EventBus.on('hero:unlocked', (p) => {
      const id = p?.def?.id;
      if (!id || !this.data.heroes[id]) return;
      this._discover('heroes', id);
    }, this));

    // 보스 처치
    this._offs.push(EventBus.on('boss:killed', (p) => {
      if (!p?.id) return;
      if (!this.data.bosses[p.id]) return;
      this._discover('bosses', p.id);
    }, this));

    // 장비 획득
    this._offs.push(EventBus.on('equipment:obtained', (p) => {
      const id = p?.item?.id;
      if (!id || !this.data.equipment[id]) return;
      this._discover('equipment', id);
    }, this));

    // 펫 해금
    this._offs.push(EventBus.on('pet:unlocked', (p) => {
      const id = p?.def?.id;
      if (!id || !this.data.pets[id]) return;
      this._discover('pets', id);
    }, this));

    // 코스튬 해금
    this._offs.push(EventBus.on('costume:unlocked', (p) => {
      const id = p?.def?.id;
      if (!id || !this.data.costumes[id]) return;
      this._discover('costumes', id);
    }, this));

    // 부팅 시 이미 보유한 펫/코스튬/장비 동기화 (보상은 X — sync only)
    this._syncOwned();
  }

  _asObject(list) {
    const o = {};
    for (const it of list) if (it?.id) o[it.id] = it;
    return o;
  }

  _syncOwned() {
    const codex = this.ctx.save.codex;
    // 펫
    const petsOwned = this.ctx.save.pets?.unlocked || [];
    for (const id of petsOwned) {
      if (this.data.pets[id] && !codex.discovered.pets.includes(id)) {
        codex.discovered.pets.push(id);
      }
    }
    // 코스튬
    const costumesOwned = this.ctx.save.costumes?.unlocked || [];
    for (const id of costumesOwned) {
      if (this.data.costumes[id] && !codex.discovered.costumes.includes(id)) {
        codex.discovered.costumes.push(id);
      }
    }
    // 장비
    const equipOwned = this.ctx.save.equipment?.owned || [];
    for (const id of equipOwned) {
      if (this.data.equipment[id] && !codex.discovered.equipment.includes(id)) {
        codex.discovered.equipment.push(id);
      }
    }
    // 동료
    const compOwned = this.ctx.save.companions?.hired || [];
    for (const id of compOwned) {
      if (this.data.companions[id] && !codex.discovered.companions.includes(id)) {
        codex.discovered.companions.push(id);
      }
    }
    // 무기 (보유한 무기는 자동 발견. wood_sword는 시작부터 보유)
    const weaponsOwned = this.ctx.save.weapons?.owned || [];
    for (const id of weaponsOwned) {
      if (this.data.weapons[id] && !codex.discovered.weapons.includes(id)) {
        codex.discovered.weapons.push(id);
      }
    }
    // 스킬 — 보유 패시브 + 모든 액티브는 자동 발견 (사용 가능)
    const passivesOwned = Object.keys(this.ctx.save.passives || {}).filter((id) => (this.ctx.save.passives[id] || 0) > 0);
    for (const id of passivesOwned) {
      if (this.data.skills[id] && !codex.discovered.skills.includes(id)) {
        codex.discovered.skills.push(id);
      }
    }
    // 액티브는 게임 내 항상 보이므로 자동 발견
    for (const id in this.data.skills) {
      if (this.data.skills[id].skillType === 'active' && !codex.discovered.skills.includes(id)) {
        codex.discovered.skills.push(id);
      }
    }
    // 보유 신물 자동 발견
    const artifactsOwned = this.ctx.save.artifacts?.owned || [];
    for (const id of artifactsOwned) {
      if (this.data.artifacts[id] && !codex.discovered.artifacts.includes(id)) {
        codex.discovered.artifacts.push(id);
      }
    }
    // 보유 칭호 자동 발견
    const titlesOwned = this.ctx.save.titles?.unlocked || [];
    for (const id of titlesOwned) {
      if (this.data.titles[id] && !codex.discovered.titles.includes(id)) {
        codex.discovered.titles.push(id);
      }
    }
    // 보유 룬 자동 발견
    const runesOwned = this.ctx.save.runes?.owned || [];
    for (const id of runesOwned) {
      if (this.data.runes[id] && !codex.discovered.runes.includes(id)) {
        codex.discovered.runes.push(id);
      }
    }
    // 보유 영웅 자동 발견
    const heroesOwned = this.ctx.save.heroes?.unlocked || ['rookie'];
    for (const id of heroesOwned) {
      if (this.data.heroes[id] && !codex.discovered.heroes.includes(id)) {
        codex.discovered.heroes.push(id);
      }
    }
  }

  _discover(category, id) {
    if (this._destroyed) return false;
    const codex = this.ctx.save?.codex;
    if (!codex || !Array.isArray(codex.discovered?.[category])) return false;
    if (codex.discovered[category].includes(id)) return false;
    codex.discovered[category].push(id);

    // 보상 지급 (NaN/Infinity 가드)
    const r = DISCOVER_REWARD[category] || {};
    const rawStage = this.ctx.save.stage?.current;
    const stage = Number.isFinite(rawStage) ? Math.max(1, rawStage) : 1;
    let goldReward = (r.gold || 0) * (category === 'enemies' || category === 'equipment' ? stage : 1);
    let crystalReward = r.crystals || 0;
    if (!Number.isFinite(goldReward) || goldReward < 0) goldReward = 0;
    if (!Number.isFinite(crystalReward) || crystalReward < 0) crystalReward = 0;

    if (!this.ctx.save.wallet) this.ctx.save.wallet = { gold: 0, crystals: 0 };
    if (goldReward > 0) this.ctx.save.wallet.gold = Math.max(0, (this.ctx.save.wallet.gold || 0) + goldReward);
    if (crystalReward > 0) this.ctx.save.wallet.crystals = Math.max(0, (this.ctx.save.wallet.crystals || 0) + crystalReward);

    EventBus.emit('codex:discover', {
      category,
      id,
      def: this.data[category][id],
      reward: { gold: goldReward, crystals: crystalReward }
    });
    if (goldReward > 0) EventBus.emit('gold:change', { cur: this.ctx.save.wallet.gold, delta: goldReward });
    if (crystalReward > 0) EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: crystalReward });

    // 마일스톤 체크 (100% 완료)
    this._checkMilestone(category);
    return true;
  }

  _checkMilestone(category) {
    const codex = this.ctx.save.codex;
    if (codex.milestoneClaimed[category]) return;
    const total = Object.keys(this.data[category]).length;
    const found = codex.discovered[category].length;
    if (total === 0 || found < total) return;
    codex.milestoneClaimed[category] = true;
    const r = MILESTONE_REWARD[category] || {};
    if (r.crystals) {
      this.ctx.save.wallet.crystals = (this.ctx.save.wallet.crystals || 0) + r.crystals;
      EventBus.emit('crystals:change', { cur: this.ctx.save.wallet.crystals, delta: r.crystals });
    }
    EventBus.emit('codex:milestone', { category, reward: r, total });
  }

  // UI에서 사용
  list(category) {
    const all = this.data[category] || {};
    const found = new Set(this.ctx.save.codex?.discovered?.[category] || []);
    return Object.values(all).map((d) => ({
      id: d.id,
      name: d.name,
      def: d,
      discovered: found.has(d.id)
    }));
  }

  progress(category) {
    const total = Object.keys(this.data[category] || {}).length;
    const found = (this.ctx.save.codex?.discovered?.[category] || []).length;
    return { found, total, ratio: total > 0 ? found / total : 0 };
  }

  categories() {
    return CATEGORIES.slice();
  }

  destroy() {
    this._destroyed = true;
    this._offs.forEach((f) => f && f());
    this._offs = [];
  }
}
