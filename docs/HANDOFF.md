# 멘탈용사 — 개발자 인수 문서 (HANDOFF)

> 이 문서를 읽으면 본 프로젝트를 GitHub에서 받아 곧바로 기능 추가 / 버그 수정 / 앱인토스 적용 작업에 들어갈 수 있다.

## 1. 프로젝트 구조

```
mental-hero/
├── src/
│   ├── main.js                # Phaser.Game 진입점
│   ├── config/
│   │   ├── game-config.js     # Phaser config
│   │   └── constants.js       # SCREEN(390×844), POS, COLORS
│   ├── scenes/
│   │   ├── BootScene.js       # 데이터+스프라이트 로드, anims 정의
│   │   ├── TitleScene.js      # 시작 화면
│   │   ├── BattleScene.js     # ⭐ 메인 클리커 전투
│   │   ├── BossScene.js       # 보스 연출 (현재 미사용 — BattleScene 통합)
│   │   ├── VillageScene.js    # 마을 (강화/장비/스킬)
│   │   ├── CompanionScene.js  # 동료 영입/레벨업
│   │   ├── PetScene.js        # 펫 컬렉션
│   │   ├── GachaScene.js      # 가챠
│   │   ├── ShopScene.js       # 상점
│   │   ├── TowerScene.js      # 타워 도전
│   │   ├── DailyBossScene.js  # 일일 보스
│   │   ├── AchievementsScene.js # 업적
│   │   ├── CodexScene.js      # 도감
│   │   ├── RebirthScene.js    # 환생
│   │   └── ResultScene.js     # 결과
│   ├── entities/              # Hero, Enemy, Boss, Companion (Container)
│   ├── systems/               # 22종 시스템 (모두 EventBus로만 통신)
│   ├── ui/                    # HUD, DamagePopup, SpeechBubble, ...
│   └── managers/              # EventBus, SaveManager, AudioManager, BigNumber
├── data/                      # 게임 수치 JSON (모든 밸런스 데이터)
├── public/assets/             # 게임 빌드용 PNG (다운스케일됨)
│   ├── hero/, bosses/, enemies/, companions/, pets/
│   ├── backgrounds/           # 챕터 1~20 PNG
│   ├── icons/                 # 무기/장비/룬/신물 시트
│   └── effects/               # FX 시트 3종
├── raw_assets/                # 원본 PNG 152장 (재가공 용도, 빌드 미포함)
├── docs/                      # HANDOFF, PLAYTEST
└── vite.config.js, package.json
```

## 2. 핵심 게임 루프

```
BootScene (데이터/PNG 로드 + anim 정의)
    ↓
TitleScene (시작 버튼)
    ↓
BattleScene (메인 클리커 전투, 영웅+적+보스+동료+펫+HUD)
    ↕ (오버레이 — 일시정지)
   VillageScene / CompanionScene / PetScene / ShopScene
   GachaScene / TowerScene / DailyBossScene
   AchievementsScene / CodexScene / RebirthScene
    ↓
ResultScene (챕터 클리어 / 도망 결과)
    ↓ → BattleScene (다음 스테이지)
```

전투 흐름:
1. 적 spawn → 영웅 자동 idle anim
2. 사용자 탭 → ClickSystem 데미지 계산 → 적 takeHit
3. 동료 자동 DPS (CompanionSystem 1초마다 emit)
4. 적 처치 → fx_dust_kill + 다음 적 spawn
5. 매 10스테이지마다 보스 등장 (intro 어두운 flash + zoom)
6. 보스 처치 → 챕터 진행 → ResultScene + 새 챕터 배경

## 3. 주요 파일 설명

| 파일 | 책임 |
|---|---|
| `BattleScene.js` | 모든 시스템 인스턴스화 + 이벤트 wiring + 적/보스 spawn |
| `BootScene.js` | 30+ JSON 데이터 import, 영웅/보스/적/동료/펫/배경/FX/아이콘 spritesheet 로드 + anim 정의 |
| `Hero.js` | 영웅 entity. sprite 모드 + placeholder fallback. tier별 idle/fear anim 전환 |
| `Boss.js` | 보스 entity. intro→idle→attack→death 4프레임. cell 직사각/정사각 분기 |
| `Enemy.js` | 적 entity. enemy-sprite-map.json으로 ID→sheet+slot 매핑 |
| `Companion.js` | 동료 entity. 2프레임 idle/attack |
| `EventBus.js` | 전역 EventEmitter. 시스템간 통신 단일 채널 |
| `SaveManager.js` | localStorage 직렬화 + try-catch 가드 + 마이그레이션 merge |
| `MentalSystem.js` | 멘탈 게이지 핵심 — tier 변화 발행, fear/danger/awake 효과 |

## 4. 저장 데이터 구조

키: `mental-hero:save:v1` (localStorage)

```js
{
  hero: { hp, hpMaxBonus, ... },
  heroes: { unlocked: ['rookie', 'knight'], selected: 'rookie' },
  stage: { current, chapter, deepest },
  wallet: { gold, crystals },
  growth: { heroLevel, heroExp, weaponLevels, passives },
  equipment: { owned, equipped },
  companions: { hired, levels },
  pets: { unlocked, equipped },
  rebirthCount, rebirthCrystals, perks,
  flags: { seenIntro, ... },
  costumes: { unlocked, equipped },
  artifact: { owned },
  rune: { owned, equipped },
  title: { ... }, season: { ... }, dungeon: { ... },
  gacha: { lastFreeAt, adRollsToday, ... },
  shop: { ... }, tower: { ... }, dailyBoss: { ... },
  attendance: { lastDate, streak },
  missions: { state }, achievements: { unlocked },
  stats: { totalBossKills, encourageCount, deepestStage }
}
```

자동 저장 5초 간격. 모든 시스템이 ctx.save를 직접 mutate.

## 5. 알려진 문제

### 자산 매핑 정합성
- `data/enemy-sprite-map.json` — 챕터별 적 ID와 시트 cell 시각이 일부 불일치 (ch02 worm/shadow_bat, ch03 rat/mummy 등). 시트 재생성 또는 ID 변경으로 해결 가능.
- `data/weapon-icon-map.json`, `artifact-icon-map.json`, `rune-icon-map.json`, `equipment-icon-map.json` — 데이터 ID 순서대로 자동 frame 할당. 시각 정확성 검증 필요.
- 영웅 1장 (`raw_assets/`에서 1448×1086이 아닌 1536×1024) — Photoroom 재처리 권장.

### UI / UX
- 챕터별 적 6종 외에 `enemies.json`에 추가 정의된 적은 placeholder 색상으로만 표시.
- 무기/장비/룬/신물 아이콘이 Codex/Equipment UI에서 아직 spritesheet frame으로 렌더링되지 않음 (헬퍼 함수 추가 필요).

### 미구현
- 앱인토스 SDK 미통합 (`getUserKeyForGame`, `grantPromotionRewardForGame`, 광고 SDK).
- Safe Area (노치/홈바) 미적용.
- 가챠 확률표 UI 비공개 — 출시 전 법적 의무.
- BGM 미통합 (현재 WebAudio 절차적 SE만).

## 6. 개발자가 다음에 해야 할 일 (우선순위)

### 🔴 P0 (출시 전 필수)
1. **앱인토스 SDK 통합** — `src/managers/`에 `AppInTossSDK.js` 추가, `getUserKeyForGame` 폴백 처리
2. **광고 SDK** — rewarded(가챠/부스트), interstitial(보스 클리어), banner(타이틀)
3. **Safe Area 처리** — `env(safe-area-inset-*)` CSS + 게임 좌표 보정
4. **자산 라이선스 정리** — 임시 에셋(ChatGPT 생성) 정식 라이선스로 교체 또는 사용 권한 확보
5. **가챠 확률표 UI** — `data/gacha.json` rates 표시 (법적 의무)

### 🟡 P1 (게임성 향상)
6. **자산 매핑 정합성** — enemy-sprite-map / weapon-icon-map 시각 검증 + 재매핑
7. **챕터별 적 시트 추가 생성** — Ch15/16/18/19/20 미수급
8. **펫 1종(`polarbear`) 미수급** — 추가 생성
9. **무기/장비/룬/신물 아이콘 UI 적용** — Codex/Equipment에서 spritesheet frame 사용

### 🟢 P2 (폴리시)
10. **시간대 라이팅 오버레이** — 챕터별 색온도 변화
11. **BGM 통합** — chapter별 차별화
12. **카이로소프트풍 디테일** — 발자국, 풀잎 흔들림, 배경 입자

## 7. 이벤트 버스 규약 (주요)

| 이벤트 | 페이로드 | 발행자 → 구독자 |
|---|---|---|
| `tap` | `{x,y}` | BattleScene → ClickSystem |
| `hero:tapDamage` | `{dmg, crit}` | ClickSystem → Enemy/Boss |
| `enemy:hit` | `{dmg, crit, remainHp}` | Enemy → HUD, DamagePopup |
| `enemy:killed` | `{type, tier, exp, gold}` | Enemy → StageSystem, MentalSystem |
| `boss:appear` / `boss:killed` | `{def}` / `{id, exp, gold}` | Boss → BattleScene |
| `mental:change` / `mental:tierChange` | `{cur, max, tier}` | MentalSystem → HUD, Hero |
| `mental:flee` | `{stageBack}` | MentalSystem → StageSystem |
| `stage:enemySpawn` / `stage:bossReady` / `stage:next` | `{def}` / `{def}` / `{stage, chapter}` | StageSystem → BattleScene |
| `level:up` | `{level}` | StageSystem → MentalSystem, Hero |
| `companion:dps` / `companion:hire` / `companion:leveled` | `{dps}` / `{id}` / `{id, level}` | CompanionSystem ↔ |
| `skill:cast` | `{id}` | SkillButtons → SkillSystem |
| `rebirth:done` | `{crystals}` | RebirthSystem → TitleScene |

## 8. 환경 / 빌드

- **Node**: 18+ 권장
- **빌드 출력**: `dist/` (gzip ~430KB)
- **모바일 WebView 가드**: `try-catch` (`SaveManager.load`/save), `AudioContext` resume, `console.warn` loaderror

`vite.config.js`:
```js
export default defineConfig({
  base: './',          // 상대 경로 (앱인토스 WebView 호환)
  server: { host: true, port: 5173 },
  build: { target: 'es2020', sourcemap: false }
});
```
