# 멘탈용사 키우기 — 프로젝트 컨텍스트

## 프로젝트 개요
앱인토스(토스) WebView 기반 클리커/방치형 RPG.
Phaser.js 3.80+ / Vite 5.x / ES Modules / 모바일 세로(390×844).
도트 픽셀아트, 카이로소프트 감성. 한 줄 컨셉:
> "자신감 제로인 겁쟁이 용사를 탭으로 다독이며 마왕까지 키우는 클리커 RPG"

## 핵심 차별점 — "멘탈 게이지"
HP는 물리적 체력, 멘탈은 심리적 의지.
- HP 0 → 기절 (일시 정지, 회복)
- 멘탈 0 → 도망! (스테이지 강제 후퇴)
- 두 게이지 동시 관리 = 코어 전략

## 핵심 원칙 (반드시 준수)
1. **데이터 드리븐**: 게임 수치(무기/적/스테이지/멘탈/대사)는 `data/*.json`에서만. 코드 매직넘버 금지.
2. **모듈 독립성**: `systems/` 끼리 직접 import 금지. 통신은 `EventBus`로만.
3. **상태 머신 엄수**: 씬 전환은 아래 전이도 따름. 각 씬 `shutdown()`에서 리스너/타이머 정리 필수.
4. **모바일 퍼스트**: 터치 전용, pointer1만 사용, 60fps 목표.
5. **수치 변경 단위**: 한 번에 데이터 ±20% 이내. 큰 폭 조정 금지.

## 상태 전이도
```
BootScene → TitleScene → BattleScene
                            ↕ (오버레이)
                       VillageScene / CompanionScene / RebirthScene
                            ↓
                        BossScene (10마다)
                            ↓
                        ResultScene → BattleScene (다음 스테이지)
```

## 아키텍처 맵
```
src/
├── main.js                 # Phaser.Game, 씬 등록
├── config/
│   ├── game-config.js      # Phaser config
│   └── constants.js        # SCREEN, COLORS, POS 등
├── scenes/
│   ├── BootScene.js        # 데이터 로드 + placeholder 텍스처
│   ├── TitleScene.js       # 시작 화면
│   ├── BattleScene.js      # ⭐ 메인 클리커 전투
│   ├── BossScene.js        # 보스전 연출
│   ├── VillageScene.js     # 마을 (강화/장비/스킬 패시브)
│   ├── CompanionScene.js   # 동료 영입/레벨업
│   ├── RebirthScene.js     # 환생
│   └── ResultScene.js      # 챕터 클리어/도망 결과
├── entities/
│   ├── Hero.js             # 용사 (표정 5단계)
│   ├── Enemy.js            # 일반 적
│   ├── Boss.js             # 보스
│   └── Companion.js        # 동료
├── systems/
│   ├── ClickSystem.js      # 탭 → 데미지 계산
│   ├── MentalSystem.js     # ⭐ 멘탈 게이지
│   ├── StageSystem.js      # 스테이지/챕터 진행
│   ├── CompanionSystem.js  # 동료 자동 DPS
│   ├── GrowthSystem.js     # 무기/패시브
│   ├── EquipmentSystem.js  # 장비 드롭/장착
│   ├── SkillSystem.js      # 액티브 4종
│   ├── RebirthSystem.js    # 프레스티지
│   ├── OfflineSystem.js    # 오프라인 보상
│   └── DialogueSystem.js   # 감정별 대사
├── ui/
│   ├── HUD.js              # HP/멘탈/골드/스테이지
│   ├── DamagePopup.js
│   ├── SpeechBubble.js
│   ├── EncourageButton.js
│   ├── SkillButtons.js
│   ├── CompanionSlots.js
│   └── StageInfo.js
├── managers/
│   ├── EventBus.js
│   ├── SaveManager.js
│   ├── AudioManager.js
│   └── BigNumber.js        # 1.5K, 2.3M 포맷
└── utils/
    ├── math-helpers.js
    └── format-helpers.js
```

## 이벤트 버스 규약
| 이벤트 | 페이로드 | 발행자 | 구독자 |
|--------|----------|--------|--------|
| `tap` | `{x,y}` | BattleScene | ClickSystem |
| `hero:tapDamage` | `{dmg, crit}` | ClickSystem | Enemy/Boss |
| `enemy:hit` | `{dmg, crit, remainHp}` | Enemy | HUD, DamagePopup |
| `enemy:killed` | `{type, tier, exp, gold}` | Enemy | StageSystem, MentalSystem |
| `hero:hit` | `{dmg, mentalDmg, source}` | Enemy | Hero, MentalSystem |
| `hero:hpChange` | `{cur, max}` | Hero | HUD |
| `mental:change` | `{cur, max, tier}` | MentalSystem | HUD, Hero |
| `mental:tierChange` | `{from, to}` | MentalSystem | DialogueSystem, Hero |
| `mental:flee` | `{stageBack}` | MentalSystem | StageSystem, GameScene |
| `mental:awake` | `{}` | MentalSystem | Hero, HUD |
| `encourage:tap` | `{}` | EncourageButton | MentalSystem |
| `stage:enemySpawn` | `{def}` | StageSystem | BattleScene |
| `stage:bossReady` | `{def}` | StageSystem | BattleScene→BossScene |
| `stage:next` | `{stage, chapter}` | StageSystem | HUD, BattleScene |
| `gold:change` | `{cur, delta}` | StageSystem | HUD |
| `level:up` | `{level}` | StageSystem | MentalSystem, HUD |
| `companion:hire` | `{id}` | CompanionScene | CompanionSystem |
| `companion:dps` | `{dps}` | CompanionSystem | Enemy |
| `skill:cast` | `{id}` | SkillButtons | SkillSystem |
| `rebirth:done` | `{crystals}` | RebirthSystem | TitleScene→BattleScene |

## 코딩 컨벤션
- ES Module (`import`/`export`)
- 클래스 기반 (Phaser.Scene/GameObjects 상속)
- camelCase: 변수/함수, PascalCase: 클래스, UPPER_SNAKE: 상수
- 파일당 하나의 export default 클래스
- 주석은 한국어로 (꼭 필요한 경우만)
- 비동기: async/await 선호

## 빌드/실행
```bash
cd mental-hero
npm install
npm run dev      # http://localhost:5173
npm run build
npm run preview
```

## 강화 루프 컨텍스트 (05_INFINITE_ENHANCE_LOOP)
- Phase 0~5 빌드 완료 후 **무한 강화 루프** 진입.
- 카테고리 순환: **밸런싱 → 콘텐츠 → 폴리시 → 안정성**.
- 매 라운드 시작 시 `ROUND_LOG.md`를 읽고 이전 변경 파악.
- 한 라운드에 3~5개 개선만. 과하게 바꾸지 말 것.
- 기존 작동 기능을 깨뜨리지 말 것. 새 기능보다 기존 개선 우선.
- 모든 수치 변경은 `data/*.json`에서만.
- 중단: 프로젝트 루트에 `STOP` 파일 생성.

## 현재 진행 상태
> **강화 루프 Round 1~72 (18 사이클) 완료** (2026-05-06)
> 사이클 14: 영웅 코스튬 5종 + CostumeSystem
> 사이클 15: 펫 5→10, 미션 15→20
> 사이클 16: 도전과제 24→36, 동료 6→8 (ninja/paladin)
> 사이클 17: 환생 퍼크 6→10 + 영구 효과 통합
> 사이클 18: 장비 17→19, 종합 균형
> **모듈 79, gzip 387.86KB, 시스템 22종**
> 다음: 사이클 19~ 또는 종료
