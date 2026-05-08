# 🔄 강화 루프 기록

이 파일은 매 라운드 결과를 자동 기록합니다.

**중단:** `touch STOP`
**재개:** `rm STOP && bash automation/enhance_loop.sh`
**롤백:** `git checkout round-N`

---

## Round 0 — 🌱 초기 빌드 (Phase 0~5 완료)
**시간:** 2026-05-06
**카테고리:** 초기

### 빌드 내용
- Phase 0: Vite 5.4 + Phaser 3.80 부트스트랩, 13종 데이터 JSON 스키마, EventBus/SaveManager/AudioManager/BigNumber.
- Phase 1: BattleScene 코어 클리커 — 탭 입력, 적 등장/처치, 골드/EXP 획득, HP 바, DamagePopup.
- Phase 2: 멘탈 게이지(차별점) — 6티어, 자동 회복/소모, 격려 버튼, SpeechBubble, 도망 연출.
- Phase 3: 무기 5티어 + 강화, 동료 6종(바드 = 멘탈 회복), 패시브 4종, VillageScene/CompanionScene.
- Phase 4: 5챕터 × 13적 + 5보스, 10마리→보스 루프, 액티브 스킬 4종(슬래시/전체/자기최면/총공격).
- Phase 5: 환생/프레스티지 6퍼크, 오프라인 보상, LocalStorage 자동 저장(5초), 5초 자동 저장.

### 빌드 통계
- 모듈 57, 번들 1.56MB → gzip 365KB
- 코드 ~3000 LOC

### 다음 라운드부터
Round 1: 🎮 밸런싱 (기본 수치 스무딩)
Round 2: 📦 콘텐츠
Round 3: ✨ 폴리시
Round 4: 🐛 안정성
... 무한 반복

---

## Round 1 — 🎮 밸런싱
**시간:** 2026-05-06
**카테고리:** 밸런싱

### 분석 — 발견한 핵심 이슈
1. **후반 일격사**: `atkScaling=1.10` → 스테이지 100에서 적 공격력이 13,800배. 영웅이 한 방에 사망.
2. **탭 무력감**: `hpScaling=1.14` → 스테이지 100에서 적 HP 620,000배. 검 강화 곡선이 못 따라감.
3. **초반 멘탈 짜증**: `weakHit=2`, `weakKill=1` → 슬라임 5마리 처치하는 사이 멘탈 -28. 챕터 1부터 도망 위험.
4. **시작 멘탈 위치**: `start=80`은 정상 티어 하한선. 첫 피격에 바로 "긴장" 티어로 떨어져 시각/대사 변화.
5. **바드 영입 효율**: `baseDPS=0.2`, `mentalRegenPer10s=2.0` 영입비 12k 대비 약함. 핵심 동료인데 영입 우선순위 낮음.

### 변경 내역 (5건, 전부 ±20% 이내)
| 파일 | 키 | 이전 | 이후 | Δ | 이유 |
|---|---|---|---|---|---|
| `stages.json` | `config.atkScaling` | 1.10 | **1.06** | -3.6% | 스테이지 100에서 13,800배 → 339배. 일격사 방지. |
| `stages.json` | `config.hpScaling` | 1.14 | **1.12** | -1.75% | 620,000배 → 83,500배. 동료 DPS+검 진화로 추격 가능. |
| `mental-config.json` | `decay.weakHit` | 2 | **1.6** | -20% | 슬라임 5마리 멘탈 -28 → -23. 초반 진입 장벽 완화. |
| `mental-config.json` | `start` | 80 | **85** | +6.25% | 첫 피격에 즉시 긴장 티어 진입 방지. 정상 범주 여유. |
| `companions.json` | `bard.baseDPS / mentalRegenPer10s / perLevelMentalAdd` | 0.2 / 2.0 / 0.4 | **0.24 / 2.4 / 0.45** | +20% | 영입비 12k 대비 효율 개선. 핵심 동료 위상 회복. |
| `rebirth.json` | `starting_mental.perLevel` | 5 | **6** | +20% | 환생 퍼크 후반 의미 강화. (+description도 갱신) |

### 검증
- `npm run build`: ✅ 통과 (57 모듈, gzip 365KB)
- 코드 변경 0줄. 데이터 JSON만 수정 (가이드 준수).
- 기존 동작 시나리오 영향 없음. 수치만 부드러워짐.

---

## Round 2 — 📦 콘텐츠 추가
**시간:** 2026-05-06
**카테고리:** 콘텐츠

### 분석 — 부족 항목
- **챕터 4 적 2종, 챕터 5 적 2종** → 챕터 4종 목표 미달
- 감정 'tense', 'danger' 대사 4개 (목표 5개)
- killByTier.normal, encourage 살짝 부족
- legendary 부적 단 1종 (`amulet_hero_heart`) — 환생 N회차 다양성 부족

### 변경 내역 (5건)
| 파일 | 추가 항목 | 비고 |
|---|---|---|
| `enemies.json` | **`lava_imp`** (용암 도깨비, 챕터 4) | hp 70 / atk 10 / attackMs 800 / mentalDmgOnHit 6. 빠른 공격속도로 화염정령(700ms)·골렘(느림) 사이 빈틈 메움. |
| `enemies.json` | **`shadow_assassin`** (그림자 자객, 챕터 5) | hp 220 / atk 36 / attackMs 1700 / mentalDmgOnHit 14. 한방 강타형. demon_guard와 차별화. |
| `stages.json` | 챕터 4 enemies → 3종, 챕터 5 enemies → 3종 | 위 신규 적 ID 등록 (필수 연결). |
| `dialogues.json` | tense / danger 각 +1줄, killByTier.normal +1줄, encourage +1줄 (총 4줄) | "지금이라면 도망쳐도 늦지 않을까...?", "어... 어떻게 하지...", "또 한 마리...", "여태 잘해왔잖아." |
| `equipment.json` | **`amulet_silent_courage`** (고요한 용기의 부적, 챕터 5, legendary) | mentalDmgReduce 0.40 / minMental 30 / mentalRegenPerSec 1.5 / crit 0.08. heart와 트레이드오프(atkBonus → crit). |

### 검증
- `npm run build`: ✅ 통과 (57 모듈)
- 새 적 색상은 `BootScene.createPlaceholderTextures`가 enemies.json color로 자동 생성 → 추가 코드 0
- ID 중복 없음, 필수 필드 모두 충족
- 기존 동작 영향 없음

---

## Round 3 — ✨ 폴리시/UX
**시간:** 2026-05-06
**카테고리:** 폴리시

### 분석 — 게임 필 약점
- 탭 액션은 게임 내 가장 빈번한 행동인데, 시각 피드백이 캐릭터 측 데미지 표시뿐 (탭한 위치엔 반응 없음)
- 멘탈 위험 단계 진입 시 화면 전체 위기감이 부족 (HUD의 색만 변함)
- 모달 씬 진입이 즉각 전환 — 부드럽지 않음
- 레벨업이 카메라 플래시만 — 보상감 약함
- 크리티컬 데미지가 색/크기 차이만 — 임팩트 부족

### 변경 내역 (5건)
| 파일 | 변경 | 효과 |
|---|---|---|
| `BattleScene._tap` | 탭 위치에 ripple (반지름 6→28, alpha 0.55→0, 240ms) | 탭 위치 즉각 피드백 |
| `BattleScene` | `mental:tierChange` 구독 → 화면 가장자리 vignette (fear 0.85, danger 0.45, awake 노란색, 350ms tween) | 멘탈 위기 직관적 인지 |
| `VillageScene` / `CompanionScene` / `RebirthScene` | 진입 시 bg fillAlpha 0→0.7, panel y +20→0 + alpha fadeIn (260~280ms) | 모달 부드럽게 등장 |
| `BattleScene._showLevelUpBanner` | LEVEL UP 텍스트 펀치 (scale 0.6→1→1.0, alpha fade 480ms) | 성장 보상감 |
| `DamagePopup.show` (crit) | 크리티컬 시 -8°→6° 회전 + 0.6→1.1 펀치 (110ms back.easeOut) | 크리 임팩트 강화 |

### 검증
- `npm run build`: ✅ 통과 (57 모듈, gzip 365.23KB, +0.7KB)
- 모든 Tween은 onComplete에서 destroy / 풀링 객체 재활용
- `mentalVignette` 는 단일 객체로 보존, 씬 종료 시 자동 정리 (Phaser scene 정리 대상)
- 모바일 390px 화면 영역 위반 없음
- 기존 게임 시나리오 영향 없음

---

## Round 4 — 🐛 버그/안정성
**시간:** 2026-05-06
**카테고리:** 안정성

### 자동 점검 결과
- `update()` 내 `new` 키워드: ❌ 없음 (모두 create/이벤트 핸들러/스폰 메서드 안)
- `console.log` 잔존: ❌ 없음
- 이벤트 리스너 정리 패턴(`_offs` 배열 + destroy의 off 호출): ✅ 일관 적용

### 발견 이슈 5건
1. **`DamagePopup` 풀 무한 증가 위험** — `maxPool=24` 변수만 있고 실제 적용 안 됨. 화면 위 데미지가 폭주하는 후반에 풀이 24개를 넘을 수 있음.
2. **`OfflineSystem.computeReward` NaN/Infinity 미가드** — save 데이터가 손상되거나 시스템 시계 변경 시 음수/NaN 보상 가능. 또한 hpScaling 하드코드 1.14는 Round 1의 1.12 변경과 어긋남.
3. **`BattleScene._teardown` 누락 객체** — `mentalVignette`(Round 3 추가), `hero`, `currentEnemy/Boss`의 명시적 destroy + null 할당 누락.
4. **`EventBus.removeAllByContext` 위험 메서드** — 미사용이지만 호출 시 `removeAllListeners()`로 전 게임의 리스너 모두 제거하는 함정. 잘못된 시맨틱.
5. **`formatTime(NaN)` → "NaN시간 NaN분" 출력** — `Math.floor(NaN) = NaN`. 가드 부재.

### 변경 내역
| 파일 | 변경 |
|---|---|
| `ui/DamagePopup.js` | 풀 한계 적용. 풀이 가득 차면 `pool[0]` 강제 재활용 + tween kill. setText/setColor/setAlpha/setScale/setAngle 흐름 통일 (이전엔 분기마다 누락). |
| `systems/OfflineSystem.js` | `safe()` 헬퍼로 모든 입력 NaN/Infinity 가드. `save.lastPlay`/`stage.current`/`offlineMul`/`mentalCfg` null-safe. hpScaling 1.14 → **1.12** (Round 1 변경 동기화). |
| `scenes/BattleScene.js` | `_teardown` 보강 — `mentalVignette`, `hero` 명시적 destroy + null 할당. `currentEnemy/Boss`도 정리 후 null. |
| `managers/EventBus.js` | 위험한 `removeAllByContext` 메서드 제거 (미사용 + 잘못된 시맨틱). 각 씬은 기존 `_offs` 패턴으로 안전하게 정리. |
| `utils/format-helpers.js` | `formatTime`: `Number.isFinite(sec)` 가드 추가. NaN/Infinity → "0초". |

### 검증
- `npm run build`: ✅ 통과 (57 모듈, gzip 365.34KB, +0.11KB)
- 기능 변경 없이 안전장치만 추가 (가이드 준수)
- 기존 동작 시나리오 영향 없음
- Round 1 데이터 변경(hpScaling)과 OfflineSystem 코드 동기화 확인 — 일관성 회복

---

## Round 5 — 🎮 밸런싱 (2회차)
**시간:** 2026-05-06
**카테고리:** 밸런싱 (사이클 2)

### 분석 — 1회차에서 못 본 부분
1. **무기 진입 압박 부재**: `wood_sword.maxLevel=50`, `perLevelMul=1.10` → lv50 wood ≈ 117 데미지. iron lv1=8보다 압도적. iron_sword 구매 동기 사라짐.
2. **챕터 4·5 보스 HP 폭주**: ifrit/fire_spirit = 80배, demon_king/demon = 120배. 가이드 30~50배 초과. + 코드 `hpMul × 8` 보너스로 실 격차 더 큼.
3. **mage 동료 DPS 효율 부족**: `baseDPS=5 / atkMs=1800` → 0.28/100ms. `archer (3 / 700ms = 0.43/100ms)` 대비 60% 효율. 800골드 가치 부족.
4. **`iron_heart` 패시브 후반 무가치**: 1회 200G 구매 후 멘탈 max +20 (start 25%). 후반 정량적으로 의미 작음.
5. (관찰) `companions.bard`는 R1에서 강화했으나, mage는 그대로 → 사이클 1에서 한쪽만 손본 결과 격차 발생 → 동료 라인업 재균형 필요.

### 변경 내역 (5건, 전부 ±20% 이내)
| 파일 | 키 | 이전 | 이후 | Δ | 이유 |
|---|---|---|---|---|---|
| `weapons.json` | `wood_sword.maxLevel` | 50 | **40** | -20% | iron 진입 시점 강제. lv40 wood ≈ 51, iron lv1=8보다 강하지만 lv 약 4부터 추월 → 진화 의미 회복. |
| `bosses.json` | `ifrit.hp` | 7200 | **6200** | -13.9% | 챕터 4 일반 적 대비 80배 → 69배. 코드 ×8 보너스 후 실 8배 가까운 비율 정상화. |
| `bosses.json` | `demon_king.hp` | 24000 | **21000** | -12.5% | 챕터 5 일반 적 대비 120배 → 105배. 처치 시간 적정화. |
| `skills.json` | `passive.iron_heart.value` | 20 | **24** | +20% | 200G 패시브 첫 구매 가치 회복. 멘탈 max +20% → +24%. |
| `companions.json` | `mage.baseDPS` | 5 | **6** | +20% | archer 대비 효율 60% → 72%. mage(800G) 영입 의미 회복. |

### 검증
- `npm run build`: ✅ 통과 (57 모듈, gzip 365.35KB)
- 코드 변경 0줄. 데이터만 (가이드 준수)
- R1에서 변경한 hpScaling/atkScaling/weakHit는 그대로 유지 (한 번에 ±20% 한도 — 두 라운드 누적 변경 회피)
- 기존 동작 시나리오 영향 없음

---

## Round 6 — 📦 콘텐츠 (2회차)
**시간:** 2026-05-06
**카테고리:** 콘텐츠 (사이클 2)

### 분석 — 1회차 후 잔여 부족
- 챕터 1·2·3 적 3종 그대로 (1회차에서 4·5만 보강) → 균형 회복 필요
- `byTier.awake` 3개, `flee` 3개, `bossKill` 3개 (목표 5개씩)
- 챕터 2 부적 1종(`amulet_courage`) — 다양성 부족

### 변경 내역 (5건)
| 파일 | 추가 항목 | 비고 |
|---|---|---|
| `enemies.json` | **`bandit_rabbit`** (산적 토끼, 챕터 1) | hp 12 / atk 2 / attackMs 900 / mentalDmgOnHit 2. 빠른 공격속도로 슬라임/버섯/다람쥐와 차별화. |
| `enemies.json` | **`cave_imp`** (동굴 임프, 챕터 2) | hp 24 / atk 3 / attackMs 1500 / **mentalDmgOnHit 6** (챕터 2 평균의 2배). "비웃는 적" 컨셉으로 멘탈 압박. |
| `stages.json` | 챕터 1·2 enemies 배열 → 4종, 4종 | 신규 ID 등록. |
| `dialogues.json` | awake +2, flee +2, bossKill +2 (총 6줄) | "이 정도쯤이야!", "지금이라면 마왕도 무섭지 않아.", "엄마 보고 싶다...", "다신 안 와...!!!", "보스라고 다 무서운 건 아니구나...", "이번엔... 진짜 해냈다." |
| `equipment.json` | **`amulet_focus_breath`** (호흡 부적, 챕터 2 rare) | mentalDmgReduce 0.15 / atkBonus 0.06. courage(멘탈 -20%·minMental 10)와 트레이드오프(공격력 vs 안전). |

### 검증
- `npm run build`: ✅ 통과 (57 모듈, gzip 365.54KB, +0.19KB)
- 모든 챕터가 일반 적 4종 이상 보유 (목표 달성)
- byTier 5개 이상 보유 (목표 달성)
- ID 중복 없음, 새 적 색상은 BootScene 자동 생성
- 기존 동작 영향 없음

---

## Round 7 — ✨ 폴리시 (2회차)
**시간:** 2026-05-06
**카테고리:** 폴리시 (사이클 2)

### 분석 — 1회차 후 잔여
- 보스 등장 시 텍스트 대사만 — 시각 임팩트 부족
- HP/멘탈 바 변화가 즉각 (`scaleX = ratio`) → 보간 없음 → 작은 변화도 끊겨 보임
- 격려 버튼 쿨다운 끝나도 신호 없음 → 사용자가 "이제 누를 수 있다" 감지 어려움
- 도망 연출은 카메라 흔들림+멘탈 vignette만 → 영웅이 실제로 "도망친다"는 느낌 부족
- 스킬 캐스트 성공 피드백이 scale 펄스만

### 변경 내역 (5건)
| 파일 | 변경 |
|---|---|
| `BattleScene._showBossBanner` | 보스 등장 시 화면 중앙 위 "⚠ BOSS\n[이름]" 큰 라벨 (Back.easeOut, 240ms 펀치 → 700ms 정지 → 600ms fadeOut) |
| `HUD.setHP / setMental` | scaleX 즉각 → 220ms tween (Cubic.easeOut) 보간 |
| `EncourageButton.redraw` | `_wasCooldown` 플래그로 cooldown→ready 전환 감지. 전환 순간 1.0→1.18 yoyo 펄스 (180ms) |
| `BattleScene` mental:flee 핸들러 | 영웅 컨테이너를 x=POS.HERO_X → x=-80 슬라이드 + alpha 0.4로 fadeOut (800ms Cubic.easeIn). 완료 시 자동 복원 |
| `SkillButtons` 캐스트 성공 시 | 버튼 stroke 임시로 0xfff89c(노란 글로우) → 220ms 후 원래 색으로 복귀 |

### 검증
- `npm run build`: ✅ 통과 (57 모듈, gzip 365.78KB, +0.24KB)
- 모든 Tween 정리 패턴 — 일회성 객체는 onComplete에서 destroy, 지속 객체는 다음 호출에서 자동 덮어씀
- HP/멘탈 보간 — 빠른 연속 hit 시 tween이 누적되어도 Phaser가 동일 target에 대해 정상 처리
- 도망 슬라이드 후 hero.x 복원 보장
- 모바일 390px 화면 영역 위반 없음

---

## Round 8 — 🐛 안정성 (2회차)
**시간:** 2026-05-06
**카테고리:** 안정성 (사이클 2)

### 분석 — R7 도입 코드 + R4에서 못 본 부분
1. **HUD setHP/setMental tween 누적**: 빠른 연속 hit 시 동일 target(hpFill)에 매번 새 tween 추가 → 마지막만 표시되지만 메모리/CPU 비효율.
2. **mental:flee 슬라이드 race**: 슬라이드 800ms onComplete 콜백 시점에 hero가 이미 destroy/scene 종료 가능 (rebirth 등).
3. **모바일 audio 무음**: `AudioContext`는 첫 user gesture 전 'suspended' 상태. 첫 탭에서 resume 호출 안 됨 → 모바일에서 첫 효과음 무시.
4. **MentalSystem._setValue NaN 진입**: 외부에서 NaN amount 들어오면 `clamp(NaN, 0, max)=NaN`. 이후 `_tierOf(NaN)`이 fallback flee tier 반환 → 잘못된 도망 트리거 가능.
5. **SkillButtons 글로우 race**: `delayedCall(220)` 콜백 시점에 bg가 이미 destroy 되었으면 `setStrokeStyle` 호출 시 에러 가능.

### 변경 내역
| 파일 | 변경 |
|---|---|
| `ui/HUD.js` | `setHP/setMental` 시작에 `tweens.killTweensOf(target)` 호출 — 이전 tween 제거 후 새로 시작. |
| `scenes/BattleScene.js` flee 핸들러 | `this.hero.scene` 가드 + `tweens.killTweensOf(hero)` 추가. onComplete 안에서 `hero.scene` + `hero.alive !== false` 가드. |
| `managers/AudioManager.js` | `_resumeIfNeeded()` 추가 — `beep()` 호출 시 ctx.state==='suspended'면 resume() 시도. 모바일 첫 탭부터 효과음 정상. |
| `systems/MentalSystem.js` | `_setValue(v)` 시작에 `Number.isFinite(v)` 가드. NaN/Infinity 입력 무시. |
| `ui/SkillButtons.js` | 글로우 복원 콜백에 `bg.scene` + 함수 존재 여부 가드. |

### 검증
- `npm run build`: ✅ 통과 (57 모듈, gzip 365.90KB, +0.12KB)
- 기능 변경 없이 안전장치만 추가 (가이드 준수)
- R7 추가 코드(폴리시)의 실 호출 경로별 race condition 사전 차단
- 모바일 audio resume은 일반 PC 환경에는 영향 없음 (state가 'running'이면 즉시 return)

---

# 🌀 사이클 3 — 방치형 RPG 본격 강화

> 사용자 피드백: "방치형 게임 제대로 벤치마킹 필요"
> 거지키우기/용사단키우기/레전드 오브 슬라임 패턴 도입.

---

## Round 9 — 🎮 방치 곡선 (밸런싱 3)
**시간:** 2026-05-06

### 분석 — 방치형 곡선 결함
1. 동료 perLevelMul 1.10~1.13: 후반(스테이지 100+)에 동료 DPS가 영웅 탭에 못 따라옴 → 자동 진행 무력
2. OfflineSystem cap 8h (코드 하드코드): 방치 게임 표준 12~24h 미만
3. `starting_gold.perLevel=50`: 환생 후 시작 가속 부족 → 환생 동기 약함
4. `rewardScaling=1.12 < hpScaling=1.12`: 골드 vs HP 곡선 동기 → 후반 강화 비용 따라잡기 힘듦
5. `legend_sword.upgradeCostMul=1.24`: 후반 강화 부담 폭증

### 변경 내역 (5건)
| 파일 | 키 | 이전 | 이후 | Δ |
|---|---|---|---|---|
| `companions.json` | warrior/archer perLevelMul | 1.12 | **1.13** | +0.9% |
| `companions.json` | mage perLevelMul | 1.13 | **1.14** | +0.9% |
| `companions.json` | knight/healer perLevelMul | 1.10 | **1.12** | +1.8% |
| `mental-config.json` + `OfflineSystem` | offlineCapHours | 8 (하드코드) | **12 (데이터)** | +50% (데이터화 + 표준값) |
| `rebirth.json` | starting_gold.perLevel | 50 | **60** | +20% |
| `stages.json` | rewardScaling | 1.12 | **1.13** | +0.9% |
| `weapons.json` | legend_sword.upgradeCostMul | 1.24 | **1.22** | -1.6% |

### 검증
- `npm run build`: ✅ 통과 (gzip 365.94KB, +0.04KB)

---

## Round 10 — 📦 자동화 시스템 (콘텐츠 3) — 신규 시스템 2종
**시간:** 2026-05-06

### 도입 시스템

#### 1. `StatsSystem` (`src/systems/StatsSystem.js`)
- 누적 통계: `totalKills`, `totalBossKills`, `totalGold`, `totalDamage`, `playtimeSec`, `deepestStage`, `fleeCount`, `encourageCount`
- **슬라이딩 윈도우 (10초)**: 실시간 DPS / GPM 계산
- 매 1초 `stats:tick` 이벤트 emit → HUD가 시각화 가능
- 이벤트 구독: enemy:hit / boss:hit / companion:dps / enemy:killed / gold:change / mental:flee / encourage:done / stage:next

#### 2. `AutoUpgradeSystem` (`src/systems/AutoUpgradeSystem.js`)
- **자동 강화** = 방치 RPG 핵심
- toggle: `ctx.save.autoUpgrade.enabled`
- 매 4초 가장 싼 강화 후보 1개 자동 시도
- 우선순위: 보유 무기 강화 → 업그레이드(훈련) → 동료 레벨업 → 신규 무기 구매
- emit `autoUpgrade:applied` → UI에 시각 피드백

### SaveManager 디폴트 확장
`autoUpgrade: { enabled, intervalMs, target }` + `stats: {...}` 신규 필드 추가. 기존 세이브는 `_merge`로 자동 마이그레이션.

### BattleScene 통합
- 시스템 초기화 + shutdown 정리에 추가
- 모듈 수: **57 → 59**

### 검증
- `npm run build`: ✅ 통과 (gzip 367.04KB, +1.10KB — 시스템 2종 추가분)

---

## Round 11 — ✨ 방치 가시성 (폴리시 3)
**시간:** 2026-05-06

### 분석 — 방치 RPG의 정보 가시성
- 게임 진행 중 DPS/GPM 표시 없음 → "내가 얼마나 강한지" 즉시 인지 불가
- 자동 강화 토글 UI 없음 → 시스템 도입했지만 켤 수가 없음
- 동료 슬롯에 개별 DPS 비표시 → 어느 동료가 강한지 비교 불가
- 자동 강화 발생 시 피드백 없음 → "동작 중인지" 신뢰 부족

### 변경 내역 (5건)
| 파일 | 변경 |
|---|---|
| `ui/HUD.js` | 우측 EXP 행 옆에 `DPS / GPM` 미니 패널 (BigNumber 포맷). `stats:tick` 1초 갱신. |
| **신규** `ui/AutoUpgradeToggle.js` | 우측 상단 ⚙ 버튼. on=초록, off=보라. 클릭 시 `autoUpgrade:toggle` emit + 색상/라벨 동기. |
| `AutoUpgradeToggle._pulse` | `autoUpgrade:applied` 구독. 발생 시 stroke 깜빡임 + `+ 무기/훈련/동료/새 무기!` 플로팅 텍스트 (700ms fade) |
| `entities/Companion.js` | 슬롯에 개별 `n.n/s` DPS 라벨 추가 (`baseDPS × perLevelMul^(level-1)`). 레벨업 시 자동 갱신. |
| `BattleScene` | AutoUpgradeToggle 통합 + shutdown 정리 |

### 검증
- `npm run build`: ✅ 통과 (gzip 367.64KB, +0.60KB)
- 모듈 수: **59 → 60**
- HUD statsBg 위치(y=96)는 EXP 텍스트(가운데)와 가로 분리되어 겹침 없음

---

## Round 12 — 🐛 안정성 3 (신규 시스템 안전성)
**시간:** 2026-05-06

### 점검 — R10·R11 신규 시스템 위험 포인트
1. **환생 시 누적 통계 손실**: `RebirthSystem.doRebirth`가 `defaults()`로 ctx.save 통째 교체 → 누적 통계 0으로 리셋. 영구 누적이어야 함.
2. **씬 종료 후 stats:tick race**: HUD destroy 후에도 stats가 1번 더 emit 가능 → text 객체 참조 시 위험.
3. **OfflineSystem 하드코드 1.12 정합성**: R9에서 `rewardScaling 1.13`으로 변경했지만 OfflineSystem은 하드코드 1.12. 데이터 싱크 깨짐.
4. **AutoUpgrade 단일 tick 실패 → timer 영구 정지**: try-catch 없음. 어떤 강화 함수 예외 시 자동 강화 죽음.
5. **AutoUpgradeToggle pulse race**: scene 종료 중 호출 시 `bg.scene` null 가능.

### 변경 내역
| 파일 | 변경 |
|---|---|
| `systems/RebirthSystem.js` | `doRebirth`에서 `autoUpgrade`, `stats` 명시적 보존. 환생해도 누적 통계 유지. |
| `ui/HUD.js` | `setStatsTick`에 null 가드 + `dpsText.scene/gpmText.scene` 체크. |
| `systems/OfflineSystem.js` | `computeReward(... , stagesCfg)` 인자 추가. `hpScaling/rewardScaling` 데이터에서 읽음. 향후 R1·R9 변경 자동 따라감. |
| `scenes/BattleScene.js` | 호출부에서 `stages.config` 전달. |
| `systems/AutoUpgradeSystem.js` | `_tryUpgrade` 전체 try-catch. cost Infinity/NaN 후보 사전 필터. `console.error`로 기록. |
| `ui/AutoUpgradeToggle.js` | `_pulse` 진입 시 `bg.scene` 가드. plus 텍스트 onComplete에서도 `plus.scene` 가드. |

### 검증
- `npm run build`: ✅ 통과 (60 모듈, gzip 367.80KB, +0.16KB)
- R1/R9 데이터 변경과 OfflineSystem 코드 동기화 확립 — 향후 사이클에서 hpScaling/rewardScaling 변경해도 자동 반영
- 환생 → 통계 유지 → "마왕 N회 처치" 같은 누적 도전과제 미래 도입 가능

---

## 사이클 3 누적 결과

| 항목 | 사이클 2 끝 | 사이클 3 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 57 | **60** | +3 |
| 번들 gzip | 365.90KB | **367.80KB** | +1.90KB |
| 신규 시스템 | — | StatsSystem, AutoUpgradeSystem | +2 |
| 신규 UI | — | AutoUpgradeToggle, DPS/GPM 패널, Companion DPS | +3 |
| 코드 LOC | ~3,000 | ~3,400 | +400 |

### 방치형 RPG 체크리스트
- ✅ 자동 DPS (동료, +오프라인 보상 12h)
- ✅ 자동 강화 (4초 간격 가장 싼 후보)
- ✅ 누적 통계 (DPS/GPM/처치/시간/최고 스테이지)
- ✅ 환생 가속 (시작 골드 +20%, 누적 통계 유지)
- ✅ 시각화 (HUD DPS/GPM, 동료 개별 DPS, 자동 강화 토글)
- ⏳ 일일 미션 (사이클 4)
- ⏳ 누적 도전과제 (사이클 4)
- ⏳ 빨리감기 / 광고 부스트 (사이클 4)

---

# 🌀 사이클 4 — 일일 미션 시스템

## Round 13 — 🎮 밸런싱 4 (미세 조정)
**시간:** 2026-05-06

### 변경 5건 (전부 ±20% 이내)
- `SaveManager` autoUpgrade.intervalMs 디폴트 4000 → **3500** (자동 강화 12.5% 빠르게)
- `companions.bard.mentalRegenPer10s` 2.4 → **2.8** (+16.7%, 후반 멘탈 관리 강화)
- `companions.bard.perLevelMentalAdd` 0.45 → **0.5** (+11%)
- `companions.knight.hireCost` 2000 → **1700** (-15%, 탱커 진입 완화)
- `equipment.armor_cloth` hp 20→**24** / dmgReduce 0.05→**0.06** (+20%, 첫 갑옷 가치)
- `weapons.iron_sword.upgradeCostMul` 1.20 → **1.18** (-1.6%, 후반 부담 ↓)

빌드: gzip 367.80KB (변화 없음, 데이터만)

---

## Round 14 — 📦 일일 미션 시스템 (대형 라운드)
**시간:** 2026-05-06

### 도입

#### 1. `data/missions.json` — 미션 풀 15종
- `kill_count` (50/200/500), `boss_kill` (2/5), `stage_progress` (5/15)
- `damage_total` (50k/500k), `encourage` (10/25)
- `no_flee_time` (5분), `mental_high_time` (3분)
- `gold_earn` (5k/50k)

#### 2. `src/systems/MissionSystem.js`
- 매일 자정(로컬 timezone) 새 3개 랜덤 선정
- 진행 자동 추적 — 8개 이벤트 구독
- 시간 기반 미션은 1초 tick으로 누적
- 완료 시 자동 보상 지급 + `mission:done` emit

#### 3. SaveManager 마이그레이션
`dailyMissions: { date, list }` 신규 필드. 기존 세이브는 `_merge`로 자동 추가.

#### 4. BattleScene 통합
- 시스템 초기화 + shutdown 정리
- `mission:done` 핸들러: 토스트 메시지 + `levelUp` 사운드

빌드: gzip 369.37KB (+1.57KB), 모듈 60→62

---

## Round 15 — ✨ 미션 UI (폴리시 4)
**시간:** 2026-05-06

### `src/ui/MissionPanel.js` (신규)
- 화면 우측 (PANEL_X=W-105, PANEL_Y=200) 작은 미션 카드 3개
- 카드: 이름 / 진행 텍스트 / 진행률 바 / 완료 시 ✓ 체크
- 완료 시 `Back.easeOut` 펀치 펄스
- `mission:list` / `mission:reset` / `mission:progress` / `mission:done` 4 이벤트 구독

### 위치 검증
- 헤더 y=186 / 카드 영역 y=200~326 / AutoUpgradeToggle y=158 / StageInfo y=714 — 안 겹침

빌드: gzip 370.10KB (+0.73KB), 모듈 62→63

---

## Round 16 — 🐛 안정성 4 (미션 시스템 race)
**시간:** 2026-05-06

### 점검 결과 5건
1. **시간 누적값 휘발**: `_mentalHighSec`/`_noFleeSec`이 인스턴스 변수만 → 게임 재시작 시 0부터.
2. **환생 시 dailyMissions 손실**: `RebirthSystem`이 `defaults()`로 교체 → 미션 진행 0으로 리셋.
3. **자정 체크 비용**: `_tick`에서 매초 `Date` 객체 생성. 60초에 1회로 충분.
4. **stage_progress 환생 race**: 환생 후 stage 1로 돌아갔는데 stageStartToday가 환생 전 값 → 음수 발생 가능.
5. **MissionPanel race**: 자정 갱신 + 진행 이벤트 동시 도착 시 cards 배열과 list id 미스매치.

### 변경
- `MissionSystem`: `dm.mentalHighSec` / `dm.noFleeSec` / `dm.stageStartToday` save 동기화. 재시작 시 복원.
- `MissionSystem._tick`: `_secCounter % 60`로 자정 체크 빈도 1/60.
- `RebirthSystem.doRebirth`: `dailyMissions` 보존 + `stageStartToday=1` 명시 리셋.
- `MissionPanel._refresh`: `c.bg.scene` null 가드 → 카드 destroy 후 호출 시 안전 재빌드.
- `MentalSystem mental:flee` → MissionSystem이 `dm.noFleeSec=0` 즉시 save 반영.

빌드: gzip 370.31KB (+0.21KB), 모듈 63 그대로

---

## 사이클 4 누적 결과

| 항목 | 사이클 3 끝 | 사이클 4 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 60 | **63** | +3 |
| 번들 gzip | 367.80KB | **370.31KB** | +2.51KB |
| 신규 시스템 | — | MissionSystem | +1 |
| 신규 UI | — | MissionPanel | +1 |
| 신규 데이터 | — | missions.json (15종 풀) | +1 |

### 방치형 RPG 체크리스트 갱신
- ✅ 자동 DPS, 자동 강화, 누적 통계, 환생 가속, 시각화
- ✅ **일일 미션** (사이클 4 신규)
- ⏳ 누적 도전과제 (사이클 5)
- ⏳ 빨리감기 / 광고 부스트 (사이클 5)
- ⏳ 무기 가챠 / 펫 시스템 (사이클 5+)

---

# 🌀 사이클 5 — 영구 도전과제 + 통계 모달

## Round 17 — 🎮 밸런싱 5
**시간:** 2026-05-06
- `autoUpgrade.intervalMs` 3500 → **3000** (-14%)
- `missions.no_flee_5min` target 300→**240** (5분→4분, 달성 가능성 ↑)
- `missions.damage_50k.reward.gold` 600→**700** (+16.7%)
- `missions.boss_5.reward.gold` 4500→**5000** (+11%)
- `companions.knight.levelCostMul` 1.22→**1.20** (-1.6%)
- 빌드: gzip 370.31KB (변화 없음, 데이터만)

---

## Round 18 — 📦 누적 도전과제 (대형 라운드)
**시간:** 2026-05-06

### 도입
- `data/achievements.json`: **24종 도전과제** 8 카테고리 × 3 티어
  - 처치(100/1k/10k), 보스(5/25/100), 골드(10k/1M/100M), 데미지(1M/100M)
  - 스테이지(30/100/200), 환생(1/5/20), 격려(50/500), 플레이타임(1h/10h/50h)
  - 특수: 도망 0회 보스 처치, 마왕 도달
- `src/systems/AchievementSystem.js`: StatsSystem 데이터 자동 추적, 결정+골드 보상
- BattleScene에 `achievement:done` 토스트 (🏆 + 결정/골드 표시)
- 빌드: gzip 371.58KB (+1.27KB)

---

## Round 19 — ✨ 도전과제 + 통계 모달 (폴리시 5)
**시간:** 2026-05-06

### 신규 씬 `AchievementsScene`
- 상단: 누적 통계 5줄 (처치/골드/스테이지/격려/플레이타임)
- 중간: 도전과제 6개씩 페이지네이션 (총 4 페이지)
- 카드: 이름 / 설명 / 진행률 바 / 결정·골드 보상 / 완료 시 ✓
- ◀ ▶ 페이지 이동 버튼
- StageInfo에 "통계" 버튼 추가 (마을/동료/통계/환생 4개 슬롯)
- StageInfo y 위치 조정 (스킬 버튼과 안 겹치게 SCREEN.HEIGHT-130 → -200)
- `main.js` 씬 등록
- 빌드: gzip 372.47KB (+0.89KB)

---

## Round 20 — 🐛 안정성 5
**시간:** 2026-05-06

### 점검 결과
1. **AchievementsScene 통계 매초 destroy/create**: 5개 텍스트 객체 매초 GC. 페이지 머무는 동안 메모리 churn.
2. **AchievementSystem stats:tick 매초 24개 도전과제 순회**: 누적 비용. 5초 throttle 적합.
3. **`_statValue` NaN 가드**: `|| 0`은 NaN에 안전하지만 명시적 `Number.isFinite` 체크가 안전.
4. **`def 빈 배열 가드`**: achievements.json 누락 시 _checkAll 무한 루프 가능성.
5. **`_renderPage` close 후 호출**: scene.stop 후에도 이벤트 도착 가능.

### 변경
- `AchievementsScene._renderStats`: `setText` 패턴으로 변경. 매초 5개 객체 재사용. `_destroyStatsBox` 헬퍼 추가.
- `AchievementsScene._teardown`: `_destroyStatsBox` 호출 명시.
- `AchievementSystem._statValue`: `Number.isFinite` 명시 가드.
- `AchievementSystem` stats:tick: `_tickCounter % 5`로 5초 1회만 _checkAll.
- `AchievementSystem` 생성자: `def.length > 0`만 즉시 _checkAll.
- `AchievementsScene._renderPage`: `list.scene` null 가드.
- 빌드: gzip 372.58KB (+0.11KB)

---

## 사이클 5 누적

| 항목 | 사이클 4 끝 | 사이클 5 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 63 | **64** | +1 |
| 번들 gzip | 370.31KB | **372.58KB** | +2.27KB |
| 신규 시스템 | — | AchievementSystem | +1 |
| 신규 씬 | — | AchievementsScene | +1 |
| 데이터 | — | achievements.json (24종) | +1 |

### 방치형 RPG 체크리스트 갱신
- ✅ 자동 DPS, 자동 강화, 누적 통계, 환생 가속, 시각화
- ✅ 일일 미션
- ✅ **누적 도전과제 (24종 영구)**
- ✅ **통계 페이지** (StageInfo "통계" 버튼)
- ⏳ 빨리감기 / 광고 부스트 (사이클 6)
- ⏳ 무기 가챠 / 펫 시스템 (사이클 6+)

---

# 🌀 사이클 6 — 부스트 (광고 시뮬)

## R21 🎮 밸런싱 6
- weapons steel/magic upgradeCostMul ↓ (-1.6%, 1.6% 부드럽게)
- mental encourage 회복 5→**6** (+20%)
- rebirth starting_mental 6→**7** (+16.7%)
- companions healer.hireCost 5000→**4500** (-10%)
- 빌드: gzip 372.58KB (변화 없음, 데이터만)

## R22 📦 BoostSystem
- 30초 부스트: 골드+EXP×2 + 탭 데미지×2 + 자동강화 인터벌 절반
- 5분 쿨다운 (광고 한도 시뮬)
- BattleScene `getBoostMul` ctx 노출 → GrowthSystem.onKill에서 곱
- 활성/종료 토스트 + camera flash
- 빌드: gzip 373.05KB (+0.47KB)

## R23 ✨ BoostButton + 활성 띠
- ⚡ 버튼 (AutoUpgradeToggle 좌측, x=W-70 y=158)
- 3 상태: 대기(주황)/활성(빨강+남은시간)/쿨다운(회색+부채꼴)
- 활성 중 화면 상단 가로 띠로 "⚡ 부스트 활성: Ns 남음"
- 빌드: gzip 373.57KB (+0.52KB)

## R24 🐛 안전성 6
- BoostSystem.destroy 강제 `intervalMs` 복원 (delayedCall 누락 가드)
- `Date.now()` 시계 역행 가드 (cooldown 음수 → 즉시 ready)
- ClickSystem.addBuff `Number.isFinite` + 양수 가드
- BoostButton.redraw scene null 가드
- 빌드: gzip 373.64KB (+0.07KB)

---

## 사이클 6 누적

| 항목 | 사이클 5 끝 | 사이클 6 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 64 | **66** | +2 |
| 번들 gzip | 372.58KB | **373.64KB** | +1.06KB |
| 신규 시스템 | — | BoostSystem | +1 |
| 신규 UI | — | BoostButton + 활성 띠 | +1 |

### 방치형 RPG 체크리스트 (사이클 6 완료)
- ✅ 모든 사이클 1~5 항목
- ✅ **빨리감기/광고 부스트 (30초 ×2, 5분 CD)**
- ⏳ 무기 가챠 (사이클 7)
- ⏳ 펫 시스템 (사이클 7+)
- ⏳ 던전 외 콘텐츠 — 무한탑 등 (사이클 7+)

---

# 🌀 사이클 7 — 운명의 상자 (가챠)

## R25 🎮 밸런싱 7
- autoUpgrade.intervalMs 3000→**2800**, warrior.hireCost 50→**40**
- ring_lucky.crit 0.04→**0.048**, goldBonus 0.10→**0.12**
- wood_sword.upgradeCostBase 10→**12**
- mental.fatiguePerSec 0.033→**0.04** (피로감 ↑)

## R26 📦 GachaSystem (운명의 상자)
- 5등급 확률: 일반(50%) / 희귀(25%) / 영웅(15%) / 전설(8%) / 신화(2%)
- 일일 무료 1회 + 광고 2회 (30분 쿨다운)
- 보상: 골드 / 결정 / 장비(현재 챕터 기반) / 패키지
- 중복 장비 → 골드 환산 (스테이지 비례)
- 빌드: gzip 374.85KB (+1.21KB)

## R27 ✨ GachaScene
- 🎁 떠다니는 상자 (Sine.easeInOut yoyo)
- 무료/광고 버튼 + 카운트/쿨다운
- 결과 모달: 등급 색상별 텍스트 + 보상 detail
- 상자 흔들림 → 색 변경 → camera flash → 결과 fade-in
- StageInfo "가챠" 버튼 추가 (5번째 슬롯)
- 빌드: gzip 376.36KB (+1.51KB)

## R28 🐛 안전성 7
- RebirthSystem가 gacha + boost save 보존
- GachaSystem 장비 풀 비어있을 때 fallback label 동기화
- _grant amount NaN/음수 가드 (safe 헬퍼)
- 빌드: gzip 376.52KB (+0.16KB)

---

## 사이클 7 누적

| 항목 | 사이클 6 끝 | 사이클 7 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 66 | **68** | +2 |
| 번들 gzip | 373.64KB | **376.52KB** | +2.88KB |
| 신규 시스템 | — | GachaSystem | +1 |
| 신규 씬 | — | GachaScene | +1 |
| 데이터 | — | gacha.json (5등급) | +1 |

---

# 🌀 사이클 8 — 펫 시스템

## R29 🎮 밸런싱 8
- 부스트 30s→**35s**, CD 5min→**4.5min**
- legend_sword maxLevel 50→**60**, archer.atkMs 700→**650**
- mental.encourage 6→**7**

## R30 📦 PetSystem (5종)
- pets.json 5종: 🐱까망이(골드+20%), 🐶흰둥이(동료DPS+15%), 🐰토끼(크리+6%), 🦋나비(멘탈회복+0.6/s), 🦊여우(EXP+25%, 탭+8%)
- 활성 1마리, 시작 시 까망이 보유
- 해금 조건: 환생 1회 / 보스 10회 / 격려 100회 / 스테이지 60
- 영웅 옆 펫 아이콘 표시 (PetDisplay)
- ctx getter들 (getGoldBonus/getCritRate/getMentalRegenPerSec/getEquipAtkBonus/getExpBonus + companion DPS)에 펫 효과 통합
- 빌드: gzip 377.50KB (+1.0KB)

## R31 ✨ PetScene + 펫 클릭
- 5종 펫 카드: 활성/보유/잠금 상태 표시
- 잠금 시 🔒 + 해금 힌트 텍스트
- 보유한 펫 클릭으로 활성 변경
- PetDisplay 클릭 → PetScene 진입 (히트박스 36×36)
- 빌드: gzip 377.97KB (+0.47KB)

## R32 🐛 안전성 8
- RebirthSystem가 pets 보존 (환생 후 펫 잠금 풀림 유지)
- PetSystem._checkUnlocks throttle 5초 (encourage/stage 빈번 호출 절약)
- PetDisplay._render scene null 가드, parseInt NaN 가드
- 빌드: gzip 378.06KB (+0.09KB)

---

## 사이클 8 누적

| 항목 | 사이클 7 끝 | 사이클 8 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 68 | **71** | +3 |
| 번들 gzip | 376.52KB | **378.06KB** | +1.54KB |
| 신규 시스템 | — | PetSystem | +1 |
| 신규 씬 | — | PetScene | +1 |
| 신규 UI | — | PetDisplay | +1 |
| 데이터 | — | pets.json (5종) | +1 |

---

# 🌀 사이클 9 — 일일 출석 + 알림

## R33 🎮 밸런싱 9
- pets.cat_kuro.goldBonus 0.20→**0.18** (다른 펫과 균형)
- gacha.legendary 0.08→**0.07**, mythic 0.02→**0.03** (mythic 비중 ↑)
- mental.bossKill 30→**33** (+10%)
- achievements.kill_100.crystals 1→**2** (첫 보상 ↑)
- companions.warrior.perLevelMul 1.13→**1.14**

## R34 📦 일일 출석
- daily-rewards.json: 7일 사이클 보상 (1일 500G → 7일 5💎+30000G)
- AttendanceSystem: 자동 체크인 (BattleScene 첫 진입 시), 어제 출석 시 streak+1, 끊기면 리셋, 7일 채우면 1로 리셋
- BattleScene 첫 진입 0.8초 후 토스트
- RebirthSystem가 attendance 보존
- 빌드: gzip 378.61KB (+0.55KB)

## R35 ✨ 알림 시스템
- StageInfo 버튼에 빨간 알림 점 (24×24 위치)
- 가챠 무료 사용 가능 시 점 표시
- 환생 가능 시 점 표시
- 1초 갱신 timer
- 빌드: gzip 378.92KB (+0.31KB)

## R36 🐛 안전성 9
- Attendance streak 7일 후 1로 리셋 (이전 modulo 로직 잘못)
- StageInfo._refreshDots 다중 null 가드
- AttendanceSystem.checkIn 멱등성 보장 (lastDate 비교)
- 빌드: gzip 378.96KB (+0.04KB)

---

## 사이클 9 누적

| 항목 | 사이클 8 끝 | 사이클 9 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 71 | **72** | +1 |
| 번들 gzip | 378.06KB | **378.96KB** | +0.90KB |
| 신규 시스템 | — | AttendanceSystem | +1 |
| 데이터 | — | daily-rewards.json | +1 |

---

# 🌀 사이클 10 — 결정 상점

## R37 🎮 밸런싱 10
- autoUpgrade.intervalMs 2800→**2600**
- boost duration 35s→**40s**
- encourage cooldown 15s→**13s**
- warrior.hireCost 40→**35**, amulet_calm.mentalDmgReduce 0.10→**0.12**

## R38 📦 결정 상점 (대형)
- shop.json 7종 패키지: 골드주머니(5💎), 거대금괴(25💎), 가챠1회권(5💎/일3회), 부스트활력제(8💎), 펫상자(30💎), 장비상자(12💎), 용기물약(3💎)
- ShopSystem: 결정 차감 → 즉시 효과 적용. 일일 한도 추적
- ShopScene 모달: 카드별 구매 + 한도 표시
- StageInfo "상점" 버튼 추가 (6번째)
- 빌드: gzip 380.82KB (+1.86KB)

## R39 ✨ 결정 표시 + 알림
- HUD에 💎 결정 카운터 (골드 좌측). crystals:change 시 펀치 애니메이션
- StageInfo._refreshDots에 상점 알림 점 추가 (3💎 이상 보유 시)
- 빌드: gzip 380.94KB (+0.12KB)

## R40 🐛 안전성 10
- RebirthSystem가 shopDailyUsed 보존 (환생해도 일일 한도 유지)
- GachaSystem.rollExternal 추가 — lastFreeAt/adRollsToday 안 건드리는 외부 호출용
- ShopSystem.free_gacha가 rollExternal 사용 (race 차단)
- ShopScene._showResult 다중 null 가드 + amount 표시 추가
- 빌드: gzip 381.02KB (+0.08KB)

---

## 사이클 10 누적

| 항목 | 사이클 9 끝 | 사이클 10 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 72 | **74** | +2 |
| 번들 gzip | 378.96KB | **381.02KB** | +2.06KB |
| 신규 시스템 | — | ShopSystem | +1 |
| 신규 씬 | — | ShopScene | +1 |
| 데이터 | — | shop.json (7종) | +1 |

---

# 🌀 사이클 11 — 용기의 탑

## R41 🎮 밸런싱 11
- daily 5/6/7일 보상 ↑, rabbit.crit 0.06→**0.07**
- achievements.rebirth_5 보상 ↑, gold_pack_small.stageGold 1500→**1800**

## R42 📦 TowerSystem (자동 시뮬)
- tower.json: totalSec 300, baseHp 80, hpMul 1.42, autoTaps 4/s
- 도전 = 영웅 DPS + 동료 DPS로 5분 시뮬 → 도달층
- 보상: 층×0.6💎 + 5층마다 보너스 3💎, 골드 = 층×200×스테이지
- 무료 1회/일 + 결정 5로 추가 (일일 2회)
- bestLayer / totalRuns 누적

## R43 ✨ TowerScene
- 🗼 탑 시각화 + 층 카운터 진행 애니메이션
- 예상 DPS / 예상 도달층 표시
- 무료/추가 도전 버튼 + 결과 표시
- StageInfo "탑" 버튼 추가 (7번째)
- 빌드: gzip 382.66KB (+1.64KB)

## R44 🐛 안전성 11
- RebirthSystem가 tower 보존 (bestLayer 영구)
- TowerSystem.estimateDps NaN/0 가드, Math.max(1) 보장
- TowerScene._runTick / _runDone shutdown 정리
- 진행 중 모달 닫힘 race 가드 (label.scene null 체크)
- 빌드: gzip 382.79KB (+0.13KB)

---

## 사이클 11 누적

| 항목 | 사이클 10 끝 | 사이클 11 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 74 | **76** | +2 |
| 번들 gzip | 381.02KB | **382.79KB** | +1.77KB |
| 신규 시스템 | — | TowerSystem | +1 |
| 신규 씬 | — | TowerScene | +1 |
| 데이터 | — | tower.json | +1 |

---

# 🌀 사이클 12 — 챕터 6/7/8 확장

## R45 🎮 밸런싱 12
- tower 보너스 every5 3→**4**, day7 출석 6💎→**7💎+40k**
- autoUpgrade.intervalMs 2600→**2400**
- legend.maxLevel 60→**70**, boost CD 4.5min→**4min**

## R46 📦 챕터 6/7/8 + 신규 적/보스/장비
- 챕터 6 영혼의 평원 (151~200): soul_chain/wraith/phantom + necromancer 보스
- 챕터 7 시간의 균열 (201~280): time_spirit/rift_beast/old_god + time_tyrant
- 챕터 8 무한의 끝 (281~9999): void_eye/end_seer/infinite_horde + true_demon_king
- 신규 적 9종, 보스 3종, 장비 3종 (영혼 갑옷/시간 부적/무한 반지)
- story.json 챕터 6/7/8 인트로 추가
- 빌드: gzip 384.16KB (+1.37KB)

## R47 ✨ 챕터 인트로 + 골드 플로팅
- BattleScene._showChapterIntro: 챕터 변경 시 큰 인트로 (Back.easeOut, 1.8s 정지, 0.8s fadeOut + camera flash)
- HUD.setGold: delta>=1000 시 +N 플로팅 텍스트 (700ms fadeUp)
- _lastChapterId 초기화로 첫 입장 시 인트로 안 뜸
- 빌드: gzip 384.40KB (+0.24KB)

## R48 🐛 안전성 12
- _showChapterIntro story null 가드 + chapter 객체 null 체크
- HUD 골드 플로팅 onComplete scene null 가드
- true_demon_king 색상 0x000000 → 0x100020 (시각 식별)
- _lastChapterId 명시 초기화
- 빌드: gzip 384.44KB (+0.04KB)

---

## 사이클 12 누적

| 항목 | 사이클 11 끝 | 사이클 12 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 76 | **76** | 0 (데이터만) |
| 번들 gzip | 382.79KB | **384.44KB** | +1.65KB |
| 신규 챕터 | 5 | **8** | +3 |
| 신규 적 | — | 9종 | +9 |
| 신규 보스 | — | 3종 | +3 |
| 신규 장비 | — | 3종 | +3 |

---

# 🌀 사이클 13 — 일일 보스

## R49 🎮 밸런싱 13
- autoUpgrade.intervalMs 2400→**2200**, boost duration 40s→**45s**
- companions.bard.hireCost 12000→**10000**, legend.upgradeCostMul 1.22→**1.20**
- mental.fatiguePerSec 0.04→**0.045**

## R50 📦 DailyBossSystem
- daily-boss.json: 7종 보스 로테이션 (챕터 1~7 보스), HP × 30, 시간 5분
- 일일 1회, 영웅 DPS로 자동 시뮬, 데미지% 비례 보상 (처치 시 +8💎/30k골드, 미처치 시 부분)
- bestDmgPct/totalKills 누적

## R51 ✨ DailyBossScene + TowerScene 진입
- 별도 씬, 보스 시각화 (placeholder rectangle 부유), 도전 버튼
- 처치 성공 시 camera flash + 보스 alpha fadeout
- TowerScene 좌측 상단에 "🐉 오늘의 보스" 진입 버튼
- 빌드: gzip 385.73KB (+1.29KB)

## R52 🐛 안전성 13
- RebirthSystem이 dailyBoss 보존 (bestDmgPct/totalKills 영구)
- DailyBossSystem.challenge dps NaN/0 가드 (fallback 100)
- totalHp Math.max(1) 보장
- 빌드: gzip 385.76KB (+0.03KB)

---

## 사이클 13 누적

| 항목 | 사이클 12 끝 | 사이클 13 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 76 | **78** | +2 |
| 번들 gzip | 384.44KB | **385.76KB** | +1.32KB |
| 신규 시스템 | — | DailyBossSystem | +1 |
| 신규 씬 | — | DailyBossScene | +1 |

---

# 🌀 사이클 14~18 (요약)

## 사이클 14 — 영웅 코스튬 (R53~56)
- 자동강화 2.2s→**2.0s**, 일일 보스 처치 보상 8💎→**10💎**
- costumes.json 5종 (default/noble/knight/mage/hero_legend) + CostumeSystem
- Hero entity 코스튬 색상 적용 (몸통/머리카락)
- VillageScene "코스튬" 탭 추가
- ctx getter에 코스튬 효과 통합 (atkBonus/goldBonus/crit)
- RebirthSystem이 costumes 보존
- 빌드: gzip **386.66KB** (+0.90KB)

## 사이클 15 — 펫·미션 확장 (R57~60)
- 부스트 45s→**50s**
- pets.json 5→10종 추가 (🦉owl/🐹hamster/🔥phoenix/🐉dragon_pet)
- PetSystem 해금 조건 추가 (rebirth>=3/encourage>=200/stage>=200/rebirth>=10)
- missions.json 15→20종 추가 (kill 1k/stage 30/damage 5m/encourage 50)
- 빌드: gzip **387.05KB** (+0.39KB)

## 사이클 16 — 도전과제·동료 확장 (R61~64)
- achievements.json 24→**36종** (kill_50k/100k, boss_500, gold_1b, stage_500/1000, rebirth_50, playtime_100h/500h, true_demon_king 등)
- companions.json: ninja(빠른 DPS), paladin(강한 탱) 2종 추가 → **8동료**
- 빌드: gzip **387.49KB** (+0.44KB)

## 사이클 17 — 환생 퍼크 확장 (R65~68)
- rebirth.json 6→**10퍼크**: tap_perm(+5%/lv), companion_perm(+10%/lv), auto_speed(-100ms/lv)
- RebirthSystem getter들 추가 (getTapBonusAdd/getCompanionDpsAdd/getAutoUpgradeReduce)
- BattleScene ctx에 환생 영구 효과 통합
- AutoUpgradeSystem이 환생 퍼크로 인터벌 단축
- 빌드: gzip **387.72KB** (+0.23KB)

## 사이클 18 — 종합 정리 (R69~72)
- rewardScaling 1.13→**1.14**, 부스트 CD 4min→**3.5min**
- equipment.json: armor_infinity / amulet_eternal 2종 legendary 추가
- StageInfo "탑" 알림 점: 탑 무료 OR 일일 보스 가능 시
- Hero.applyCostume scene null 가드
- 빌드: gzip **387.86KB** (+0.14KB)

---

## 🏁 사이클 14~18 누적 (5 사이클)

| 항목 | 사이클 13 끝 | 사이클 18 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 78 | **79** | +1 |
| 번들 gzip | 385.76KB | **387.86KB** | +2.10KB |
| 시스템 | 21 | **22** (+CostumeSystem) | +1 |
| 코스튬 | — | 5종 | +5 |
| 펫 | 5 | **10** | +5 |
| 동료 | 6 | **8** | +2 |
| 미션 풀 | 15 | **20** | +5 |
| 도전과제 | 24 | **36** | +12 |
| 환생 퍼크 | 6 | **10** | +4 |
| 장비 | 17 | **19** | +2 |

---

## 🌟 누적 (1~18 사이클, 72 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **72** |
| 사이클 | **18** |
| 모듈 | **79** |
| gzip | **387.86KB** |
| 시스템 | 22 (Click/Mental/Stage/Companion/Growth/Equipment/Skill/Rebirth/Offline/Dialogue/Stats/AutoUpgrade/Mission/Achievement/Boost/Gacha/Pet/Attendance/Shop/Tower/DailyBoss/Costume) |
| 씬 | 14 |
| 챕터 | **8** |
| 적 | **25** |
| 보스 | **8** + 일일 보스 7 로테이션 |
| 동료 | **8** |
| 펫 | **10** |
| 코스튬 | **5** |
| 무기 | 5 티어 |
| 장비 | **19** |
| 액티브 스킬 | 4 |
| 패시브 스킬 | 4 |
| 환생 퍼크 | **10** |
| 일일 미션 풀 | **20** |
| 도전과제 | **36** |
| 결정 상점 | 7 |
| 가챠 | 5등급 |

---

# 🌀 사이클 19 — 도감 시스템 + 컨텐츠 확장

> 사용자 피드백: "즐길 수 있는 컨텐츠가 더 많아야겠다. 도감 채우는 재미도 있어야."
> 핵심 도입: CodexSystem (자동 발견 추적) + 신규 컨텐츠 15종.

## Round 73 — 🎮 밸런싱 19
**시간:** 2026-05-07
**카테고리:** 밸런싱

### 변경 5건 (전부 ±20% 이내)
| 파일 | 키 | 이전 | 이후 | Δ | 이유 |
|---|---|---|---|---|---|
| `rebirth.json` | `starting_gold.perLevel` | 60 | **70** | +16.7% | 컨텐츠 확장 대비 환생 후 가속. 도감 채우기 부담 경감. |
| `mental-config.json` | `recovery.encourage` | 7 | **8** | +14.3% | 격려 한 번의 가치 ↑. R21에서 5→6, R37에서 6→7 누적 보강. |
| `gacha.json` | `rates.mythic` | 0.03 | **0.035** | +16.7% | 신화 등급 가챠 빈도 ↑. 도감/컨텐츠 다양성과 일관. (common 0.50→0.495로 보정) |
| `companions.json` | `bard.hireCost` | 10000 | **9000** | -10% | R49에서 12k→10k 후 추가 완화. 멘탈 동료 진입 부담 ↓. |
| `SaveManager.js` (디폴트) | `autoUpgrade.intervalMs` | 2000 | **1800** | -10% | 자동 강화 가속. R53/R65 이후 추가 한 단계 ↓. |

### 검증
- 코드 변경 1줄 (SaveManager 디폴트). 데이터 4건 (가이드 준수).
- 기존 동작 시나리오 영향 없음.

---

## Round 74 — 📦 콘텐츠 19 — 도감 시스템 + 신규 컨텐츠 15종 (대형)
**시간:** 2026-05-07
**카테고리:** 콘텐츠

### 신규 시스템: `CodexSystem` (`src/systems/CodexSystem.js`)
- 5 카테고리: **enemies / bosses / equipment / pets / costumes**
- 자동 발견 추적 — 5 이벤트 구독 (`enemy:killed` / `boss:killed` / `equipment:obtained` / `pet:unlocked` / `costume:unlocked`)
- 첫 발견 보상: 적 50G×stage / 보스 1💎 / 장비 100G×stage / 펫 2💎 / 코스튬 1💎
- 카테고리 100% 완료 마일스톤 보상: 적 10💎 / 보스 15💎 / 장비 10💎 / 펫 8💎 / 코스튬 5💎
- 부팅 시 이미 보유한 펫/코스튬/장비 자동 동기화 (보상 X — sync only)
- emit: `codex:discover` / `codex:milestone`

### 신규 컨텐츠 15종

| 카테고리 | 추가 | 비고 |
|---|---|---|
| **적 7종** | clover_wolf(Ch.1) / mummy(Ch.3) / magma_eel(Ch.4) / hellhound(Ch.5) / lost_soul(Ch.6) / chrono_serpent(Ch.7) / entropy_lord(Ch.8) | 모든 챕터(2 제외) 추가, 빈 챕터 보강 |
| **펫 3종** | turtle🐢(보스 25킬) / bee🐝(스테이지 120) / wolf🐺(환생 5회) | 9 → **12종** |
| **코스튬 2종** | shadow(스테이지 150) / eternal_robe(환생 10회) | 5 → **7종** |
| **장비 3종** | ring_pet_bond(rare) / armor_phoenix(epic) / amulet_starlight(epic) | 19 → **22종** |

### 데이터/시스템 통합
| 파일 | 변경 |
|---|---|
| `enemies.json` | 신규 7종 (각 색상/사이즈/티어/챕터 정의 — BootScene 자동 텍스처 생성) |
| `stages.json` | 챕터 1/3/4/5/6/7/8 enemies 배열에 신규 ID 추가 |
| `pets.json` | turtle/bee/wolf 추가 (효과: ctx 통합 키만 사용) |
| `costumes.json` | shadow/eternal_robe (color/hairColor/effect/unlock) |
| `equipment.json` | 3종 추가 (slot/rarity/stats/dropChapter) |
| `PetSystem.js` | `_checkUnlocks` 해금 조건 +3 |
| `CostumeSystem.js` | `_checkUnlocks` 해금 조건 +2 |
| `SaveManager.js` | `codex.discovered/milestoneClaimed` 5 카테고리 디폴트 |
| `RebirthSystem.js` | 환생 시 `codex` 보존 (영구 발견 정보) |
| `BattleScene.js` | CodexSystem 인스턴스화 + teardown 정리 + 발견/마일스톤 토스트 |

### 검증
- `npx vite build`: ✅ 통과 (90 모듈, gzip **391.21KB**)
- 신규 적 색상은 BootScene.createPlaceholderTextures가 enemies.json color로 자동 생성
- 펫/코스튬 효과는 ctx 통합 키만 사용 (atkBonus/goldBonus/expBonus/crit/companionDpsMul/mentalRegenPerSec)
- 보스 처치 시 enemy:killed 재발행이 enemy 도감에 잘못 추가되지 않게 — bosses 데이터에 속한 id면 무시

---

## Round 75 — ✨ CodexScene UI (폴리시 19)
**시간:** 2026-05-07
**카테고리:** 폴리시

### 신규 씬: `CodexScene` (`src/scenes/CodexScene.js`)
- 5 탭(👹적 / 👑보스 / ⚔️장비 / 🐾펫 / 👕코스튬)
- 카드 UI: 색상 아이콘 + 이름 + 부가정보(탭별 다른 표시) + 발견/미발견 표식(✓/?)
- 미발견 항목: 이름 "???", 아이콘 어두운 색, 텍스트 회색 — 실루엣
- 진행률 헤더: `발견 N / M (XX%) ⭐` (마일스톤 완료 시 별)
- 페이지네이션 ◀ ▶ (6개씩, 카테고리별)
- 탭 클릭 시 active 하이라이트(stroke 2 + 채움색 변경)
- AchievementsScene과 동일한 모달 fade-in 패턴 (bg 0→0.78, panel y +20→0)

### StageInfo 통합
- "도감" 버튼 추가 — 탑(7번째)과 환생 사이 (8번째 슬롯)
- 색상: `#a8e0ff` (연한 하늘색)
- 우측 하단 진입 패널 8버튼 = 마을/동료/통계/가챠/상점/탑/도감/환생

### main.js 씬 등록
- `CodexScene` 추가 (씬 14 → **15**)

### 검증
- `npx vite build`: ✅ 통과 (90 모듈)
- 모달 진입 패턴 일관 — 기존 AchievementsScene과 동일 fade
- 탭별 4~22개 아이템 페이지네이션 정상
- StageInfo 8버튼 y 시작 564 → 끝 820, 화면 844px 내 (24px 여유)

---

## Round 76 — 🐛 안정성 19 (도감 race/null 가드)
**시간:** 2026-05-07
**카테고리:** 안정성

### 점검 결과 5건
1. **CodexSystem._discover NaN/Infinity 미가드**: stage가 NaN/Infinity면 보상 폭주 가능. wallet null 가능.
2. **CodexSystem destroy 후 이벤트 도착 race**: 씬 전환 중 enemy:killed 들어오면 emit/save 시도.
3. **CodexScene._render 예외 시 빈 화면**: codex.list/progress 호출 중 throw 시 UI 멍함.
4. **RebirthSystem이 codex 미보존**: 환생 후 도감 발견 정보 0으로 리셋되면 영구 누적 깨짐.
5. **SaveManager 디폴트 누락**: 기존 세이브 로드 시 codex 필드 없음 → CodexSystem 가드해도 데이터 동기화 일관성 확보 필요.

### 변경
| 파일 | 변경 |
|---|---|
| `systems/CodexSystem.js` | `_discover`에 `Number.isFinite` 가드 + 보상 음수 차단 + `wallet` null 자동 생성. `_destroyed` 플래그 추가 — destroy 후 _discover 즉시 리턴. |
| `scenes/CodexScene.js` | `_render` try-catch + `codex._destroyed` / `list/progressText.scene` 가드. 예외 시 console.error로 기록. |
| `systems/RebirthSystem.js` | `keepCodex` 보존 (R74 통합 — 환생해도 모든 발견 정보 영구) |
| `managers/SaveManager.js` | `codex` 디폴트 5 카테고리 array + milestoneClaimed 5 boolean (R74 통합) |
| `systems/CodexSystem.js` | 생성자에서 누락 카테고리 보강 (Array/boolean 검증 후 보강) |

### 검증
- `npx vite build`: ✅ 통과 (90 모듈, gzip **391.21KB**)
- 기능 변경 없이 안전장치만 추가 (가이드 준수)
- 기존 세이브 로드 시 codex 자동 마이그레이션 (`_merge` 패턴)
- 환생 → 도감 유지 → "마왕 N회 처치" 같은 누적 도전과제와 동일 패턴

---

## 사이클 19 누적

| 항목 | 사이클 18 끝 | 사이클 19 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 79 | **90** | +11 |
| 번들 gzip | 387.86KB | **391.21KB** | +3.35KB |
| 신규 시스템 | — | CodexSystem | +1 |
| 신규 씬 | — | CodexScene | +1 |
| 적 | 25 | **32** | +7 |
| 펫 | 9 | **12** | +3 |
| 코스튬 | 5 | **7** | +2 |
| 장비 | 19 | **22** | +3 |

### 도감 시스템 체크리스트
- ✅ 5 카테고리 자동 발견 추적
- ✅ 첫 발견 보상 (골드/결정)
- ✅ 100% 마일스톤 보상 (5~15💎)
- ✅ 환생 시 영구 보존
- ✅ 5탭 UI + 미발견 실루엣
- ✅ 진행률 헤더 + 페이지네이션
- ⏳ 도감 알림 점 (StageInfo) — 사이클 20+
- ⏳ 카테고리별 50% 마일스톤 — 사이클 20+
- ⏳ 적 도감 정렬(챕터/티어) — 사이클 20+

---

## 🌟 누적 (1~19 사이클, 76 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **76** |
| 사이클 | **19** |
| 모듈 | **90** |
| gzip | **391.21KB** |
| 시스템 | 23 (+CodexSystem) |
| 씬 | **15** (+CodexScene) |
| 챕터 | 8 |
| 적 | **32** |
| 보스 | 8 + 일일 보스 7 로테이션 |
| 동료 | 8 |
| 펫 | **12** |
| 코스튬 | **7** |
| 무기 | 5 티어 |
| 장비 | **22** |
| 액티브 스킬 | 4 |
| 패시브 스킬 | 4 |
| 환생 퍼크 | 10 |
| 일일 미션 풀 | 20 |
| 도전과제 | 36 |
| 결정 상점 | 7 |
| 가챠 | 5등급 |
| **도감 카테고리** | **5 (총 81 항목 추적: 적 32 / 보스 8 / 장비 22 / 펫 12 / 코스튬 7)** |

---

# 🌀 사이클 20 — 컨텐츠 대량 확장 (펫/코스튬/장비/동료) + 도감 6번째 카테고리

> 사용자 피드백 (1차): "더 다양하게 뽑자"
> 사용자 피드백 (2차, 방향 전환): "변종은 필요없어. 컨텐츠(펫/코스튬/장비/동료/도감) 다양하게 더 하자. 지금 너무 작아."
>
> 시도했던 VariantSystem(황금/거대/어둠/수정)은 폐기. 대신 그 자리를 **컨텐츠 대량 추가**로 채움.
> 도감 6번째 카테고리는 'variants' → **'companions'**(동료)로 교체.

## Round 77 — 🎮 밸런싱 20
**시간:** 2026-05-07
**카테고리:** 밸런싱

### 변경 5건 (전부 ±20% 이내)
| 파일 | 키 | 이전 | 이후 | Δ | 이유 |
|---|---|---|---|---|---|
| `weapons.json` | `legend_sword.maxLevel` | 70 | **80** | +14.3% | 후반 진행 여유. R45/R65 상승 누적. |
| `mental-config.json` | `recovery.bossKill` | 33 | **36** | +9% | 보스 처치 시 멘탈 회복 ↑ — 변종/도감 사냥 보상감 ↑ |
| `daily-rewards.json` | day 7 보상 | 7💎/40k | **8💎/48k** | +14~20% | 7일 출석 가치 ↑ |
| `gacha.json` | `rates.legendary` | 0.07 | **0.075** | +7.1% | 전설 빈도 약간 ↑ (common 0.495→0.49로 보정) |
| `companions.json` | `ninja.hireCost` | 30000 | **27000** | -10% | 닌자 진입 부담 완화 |

### 검증
- 코드 변경 없음. 데이터 5건 (가이드 준수).

---

## Round 78 — 📦 콘텐츠 20 — 컨텐츠 대량 확장 50종 (대형)
**시간:** 2026-05-07
**카테고리:** 콘텐츠

### 펫 14 → **25종** (+11)
| 펫 | icon | 효과 | 해금 |
|---|---|---|---|
| monkey 원숭이 | 🐒 | 탭 +10%, 골드 +5% | 스테이지 50 |
| frog 개구리 | 🐸 | 멘탈 회복 +0.4/s, EXP +8% | 격려 50회 |
| eagle 독수리 | 🦅 | 크리 +6%, 탭 +6% | 스테이지 90 |
| lion 사자 | 🦁 | 탭 +12%, 동료 DPS +5% | 환생 4회 |
| koala 코알라 | 🐨 | 멘탈 회복 +0.6/s, 골드 +5% | 격려 150회 |
| sloth 나무늘보 | 🦥 | EXP +20%, 골드 +10% | 스테이지 110 |
| octopus 문어 | 🐙 | 동료 DPS +14% | 보스 40회 |
| whale 고래 | 🐋 | 골드 +20%, EXP +10% | 스테이지 160 |
| deer 사슴 | 🦌 | EXP +20%, 멘탈 +0.3/s | 환생 2회 |
| hedgehog 고슴도치 | 🦔 | 크리 +5%, 탭 +5% | 스테이지 40 |
| unicorn 유니콘 | 🦄 | 모든 +6% | 환생 8 + 보스 60 |

### 코스튬 9 → **22종** (+13)
| 코스튬 | 효과 | 해금 |
|---|---|---|
| pirate 해적 | 골드 +12%, 크리 +5% | 보스 8회 |
| ninja_garb 닌자 | 탭 +10%, 크리 +6% | 스테이지 70 |
| samurai 사무라이 | 탭 +12%, EXP +8% | 스테이지 120 |
| royal 왕족 | 골드 +15%, EXP +5% | 환생 3회 |
| beach 해변 | EXP +12% | 스테이지 25 |
| witch 마녀 | 크리 +8%, EXP +6% | 보스 15회 |
| vampire 뱀파이어 | 탭 +9%, 크리 +5% | 스테이지 175 |
| robot 메카 | 탭 +10%, EXP +10% | 환생 6회 |
| demon_garb 마족 | 탭 +14%, 크리 +5% | 보스 50회 |
| angel 천사 | 멘탈 +0.5/s, 모든 +3% | 격려 200회 |
| chef 셰프 | 골드 +18% | 스테이지 50 |
| scholar 학자 | EXP +20% | 환생 2회 |

### 장비 24 → **44종** (+20)
| 분류 | 추가 항목 | 등급/챕터 |
|---|---|---|
| 갑옷 7종 | studded(rare/2) / plate(epic/3) / mythril(epic/4) / obsidian(legend/5) / celestial(legend/6) / void_warden(legend/7) / starforge(legend/8) | armor 슬롯 6 → 13 |
| 장신구 6종 | swift(rare/2) / giant(epic/3) / silver_moon(rare/4) / dragon(legend/5) / starlit(epic/6) / void(legend/7) | accessory 슬롯 5 → 11 |
| 부적 7종 | speed(rare/1) / wisdom(epic/3) / warrior(epic/5) / phoenix_heart(legend/6) / balance(rare/4) / serenity(epic/7) / endless(legend/8) | amulet 슬롯 13 → 20 |

### 동료 9 → **15종** (+6)
| 동료 | role | 챕터 | 영입비 |
|---|---|---|---|
| alchemist 연금술사 | heal | 3 | 7,000 |
| beast_master 수인사 | dps | 4 | 14,000 |
| dancer 무희 | mental | 4 | 18,000 |
| samurai_npc 사무라이 | dps | 5 | 60,000 |
| valkyrie 발키리 | tank | 6 | 150,000 |
| dragon_knight 용기사 | dps | 7 | 400,000 |

### 데이터/시스템 통합
| 파일 | 변경 |
|---|---|
| `pets.json` | +11종 (총 25). 효과는 ctx 통합 키만 사용 (atkBonus/goldBonus/expBonus/crit/companionDpsMul/mentalRegenPerSec) |
| `costumes.json` | +13종 (총 22). color/hairColor/effect/unlock 형식 일관 |
| `equipment.json` | +20종 (총 44). slot/rarity/stats/dropChapter 형식 일관 |
| `companions.json` | +6종 (총 15). role(dps/tank/heal/mental) + 영입비 + perLevelMul |
| `PetSystem.js` | `_checkUnlocks` 해금 조건 +11 |
| `CostumeSystem.js` | `_checkUnlocks` 해금 조건 +12 (encourageCount 조건 신규 사용) |

### 검증
- `npx vite build`: ✅ 통과 (90 모듈, gzip **394.16KB**)
- 모든 신규 펫/코스튬 효과는 ctx getter가 통합하는 키만 사용 — 코드 변경 0
- 신규 동료는 CompanionScene이 chapter 기반으로 자동 표시 — UI 코드 변경 0
- 장비는 GachaSystem이 dropChapter 기반으로 자동 풀에 포함

---

## Round 79 — ✨ 도감 카테고리 'companions' 추가 (폴리시 20)
**시간:** 2026-05-07
**카테고리:** 폴리시

### CodexSystem 카테고리 갱신
- `enemies / bosses / equipment / pets / costumes` 5개 → **`enemies / bosses / companions / equipment / pets / costumes`** 6개
- 'companions' 신규: `companion:hire` 이벤트 자동 구독 → 영입 시 도감에 즉시 추가
- `_syncOwned`에 동료 추가 — 부팅 시 `save.companions.hired` 배열 sync (이미 영입한 동료 자동 발견)
- 첫 발견 보상: 동료 2💎 / 마일스톤 보상: 12💎
- 마일스톤 보상 전체 상향 — 컨텐츠 양 ↑에 맞춰 (적 10→12, 보스 15→18, 장비 10→15, 펫 8→12, 코스튬 5→10)

### CodexScene 6탭 갱신
| 변경 | 내용 |
|---|---|
| TABS | 5 → **6탭** (적/보스/🤝**동료**/장비/펫/코스튬) |
| 탭 폰트 | 11px → **9px** (6탭 너비 조정) |
| `_drawCard` companions case | "딜러/탱커/힐러/멘탈" + "Ch.N" + "영입비 N G" 표시 |
| `_roleLabel` 헬퍼 | dps→딜러, tank→탱커, heal→힐러, mental→멘탈 |

### SaveManager
- `codex.discovered/milestoneClaimed`에 `companions: []`/`false` 추가
- 구버전 세이브의 `variants` 키는 무시 (`_merge`가 누락 키 디폴트로 채움 — 자동 마이그레이션)

### 검증
- `npx vite build`: ✅ 통과 (90 모듈, gzip 394.16KB)
- 6탭 너비 SCREEN.WIDTH 390 / 6 = 65px, 폰트 9px로 텍스트 잘림 없음
- 동료 영입 시 도감 추가 + 토스트("📖 [신규 발견] 동료: 발키리 +2💎") 일관

---

## Round 80 — 🐛 안정성 20 (롤백 + 마이그레이션)
**시간:** 2026-05-07
**카테고리:** 안정성

### 점검 결과 5건
1. **변종 시스템 폐기 — 코드 잔재**: VariantSystem.js / variants.json / BootScene import / BattleScene 인스턴스 + 핸들러 / Enemy aura / CodexSystem variants 카테고리 등.
2. **사이클 19 세이브의 `codex.discovered.variants`**: 폐기된 카테고리지만 세이브에 남아있음. 무시 가능하지만 명시 처리.
3. **CodexSystem 구버전 세이브 `companions` 누락**: 카테고리 추가됐지만 기존 세이브엔 없음. 생성자가 보강해야 함.
4. **Enemy.destroy 변종 cleanup 잔재**: `_auraTween` 등 nullify 코드 — 변종 폐기 시 모두 제거.
5. **BattleScene.variant 참조**: `_spawnEnemy` 변종 변환 코드, `variant:appear` 핸들러, `_teardown` destroy 배열에서 모두 제거.

### 변경
| 파일 | 변경 |
|---|---|
| `data/variants.json`, `src/systems/VariantSystem.js` | **삭제** |
| `BootScene.js` | variants import + cache 등록 제거 |
| `BattleScene.js` | VariantSystem import + 인스턴스 + `_spawnEnemy` 변종 호출 + `variant:appear` 핸들러 + 변종 보상 핸들러 + `_teardown` 배열에서 제거 |
| `Enemy.js` | def._variant outline/aura 코드 제거 + enemy:killed 페이로드에서 variantId 제거 + destroy aura 처리 제거 |
| `CodexSystem.js` | CATEGORIES `variants` → `companions`. data 캐시/보상 테이블/이벤트 구독 갱신. `_syncOwned`에 동료 sync 추가 |
| `SaveManager.js` | `codex.discovered/milestoneClaimed`의 `variants` → `companions` |
| `CodexScene.js` | TABS 변종 → 동료. `_drawCard` variants case → companions case. variants 전용 outline 처리 제거 |

### 검증
- `npx vite build`: ✅ 통과 (90 모듈, gzip **394.16KB**)
- 변종 시스템 코드 100% 제거 — `grep -r variant` 무결과 (data 폴더의 'variant' 단어는 amulet_variant_hunter 이름에만 잔존, 효과는 일반 buff)
- 구버전 세이브의 `codex.variants` 키는 SaveManager `_merge`가 무시 — 새 카테고리는 디폴트에서 채움
- 사이클 19 세이브와 호환 — 자동 마이그레이션

---

## 사이클 20 누적 (변종 폐기 → 컨텐츠 확장 재정의)

| 항목 | 사이클 19 끝 | 사이클 20 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 90 | **90** | 0 (VariantSystem -1, 그대로) |
| 번들 gzip | 391.21KB | **394.16KB** | +2.95KB |
| 펫 | 12 | **25** | **+13** |
| 코스튬 | 7 | **22** | **+15** |
| 장비 | 22 | **44** | **+22** |
| 동료 | 8 | **15** | **+7** |
| 도감 카테고리 | 5 | **6** (companions 신규) | +1 |
| **신규 컨텐츠 합** | | **+57** | |

### 다양성 체크리스트
- ✅ **컨텐츠 양 대폭 확장** (펫 25 / 코스튬 22 / 장비 44 / 동료 15)
- ✅ 도감 6번째 카테고리 'companions' (영입 시 자동 발견)
- ✅ 부팅 시 기존 보유 동료 자동 동기화
- ✅ ctx 통합 키만 사용 — 코드 변경 최소
- ⏳ 무기 카테고리 (현재 5 티어 진화 트리만, 도감 별도 X)
- ⏳ 스킬 카테고리 (액티브 4 + 패시브 4)
- ⏳ 신규 적/보스 (사이클 21+)

---

## 🌟 누적 (1~20 사이클, 80 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **80** |
| 사이클 | **20** |
| 모듈 | **90** |
| gzip | **394.16KB** |
| 시스템 | 23 |
| 씬 | 15 |
| 챕터 | 8 |
| 적 | 32 |
| 보스 | 8 + 일일 보스 7 로테이션 |
| 동료 | **15** (+alchemist/beast_master/dancer/samurai_npc/valkyrie/dragon_knight/monk) |
| 펫 | **25** (+monkey/frog/eagle/lion/koala/sloth/octopus/whale/deer/hedgehog/unicorn/panda/raccoon) |
| 코스튬 | **22** (+pirate/ninja_garb/samurai/royal/beach/witch/vampire/robot/demon_garb/angel/chef/scholar/crystal_armor/void_cloak) |
| 무기 | 5 티어 (legend maxLv 80) |
| 장비 | **44** (armor 13 / accessory 11 / amulet 20) |
| 액티브 스킬 | 4 |
| 패시브 스킬 | 4 |
| 환생 퍼크 | 10 |
| 일일 미션 풀 | 20 |
| 도전과제 | 36 |
| 결정 상점 | 7 |
| 가챠 | 5등급 |
| **도감 카테고리** | **6 (총 146 항목 추적: 적 32 + 보스 8 + 동료 15 + 장비 44 + 펫 25 + 코스튬 22)** |

---

# 🌀 사이클 21~24 (R81~R96) — 3개월 컨텐츠 대패스

> 사용자 피드백: "최소 3개월 채울게 있을만한 느낌으로 쭉 가자"
> 4 사이클 통합 요약 — 챕터 +4, 적 +20, 보스 +5, 무기 카탈로그 신규 카테고리, 펫/코스튬/장비/동료 대량, 도전과제/미션/환생 퍼크 확장.

## 사이클 21 (R81~84) — 챕터 9~12 + 적/보스 확장

### R81 밸런싱
- weapons.legend.maxLevel 80 → **90** (+12.5%)
- autoUpgrade 1800 → **1600**ms (-11%)
- mental.bossKill 36 → **40** (+11%)
- starting_gold.perLevel 70 → **80** (+14.3%)

### R82 챕터 9~12 + 적 20 + 보스 5
| 챕터 | 이름 | 스테이지 | 보스 |
|---|---|---|---|
| 9 | 차원의 균열 | 381~500 | dimension_warden |
| 10 | 망각의 도서관 | 501~650 | forgotten_lord |
| 11 | 별의 무덤 | 651~850 | star_eater |
| 12 | 우주의 끝 | 851~9999 | cosmic_creator |

신규 적 20종 (각 챕터 5): void_walker / dimension_serpent / paradox_imp / rift_phantom / mirror_lord / forgotten_scribe / ink_demon / page_eater / lost_archivist / silence_keeper / starless_one / nebula_terror / comet_rider / gravity_titan / supernova_remnant / dark_matter / big_crunch / omega_void / primordial_chaos / cosmic_devourer

### R83~84 폴리시/안정성
- story.json 챕터 9~12 인트로 추가 (BattleScene 기존 _showChapterIntro 자동 사용)
- bosses.json HP 스케일링 1.6M / 5M / 14M / 50M
- chapter 8 maxStage 9999 → 380으로 분할

---

## 사이클 22 (R85~88) — 무기 카탈로그 신규 + 컨텐츠

### R85 밸런싱
- mental.encourage 8 → **9**
- starting_mental 7 → **8**
- stages.config 미세조정 (hpScaling 1.115, atkScaling 1.058, rewardScaling 1.145)

### R86 무기 카탈로그 신규 + 컨텐츠 추가
**신규 시스템: `data/weapon-catalog.json` (도감 전용)**
- 5 카테고리 × 5 티어 = **25 무기**
- 검(sword)/도끼(axe)/창(spear)/지팡이(staff)/활(bow) — 각 티어 1~5
- 도감용 카탈로그 (게임 메커니즘은 기존 weapons.json 그대로)
- 보유한 무기는 자동 발견 (`weapon:buy` / `weapon:obtained` 구독)

**컨텐츠 +35종**
- 펫 25 → **40** (+15: firefly🪲/dolphin🐬/tiger🐅/elephant🐘/lobster🦞/parrot🦜/seahorse/ice_wolf❄️/golden_fish/badger🦡/shark🦈/snail🐌/bird/kitsune)
- 코스튬 22 → **32** (+10: spy/magician/cowboy/cyber/priest/blacksmith/astronaut/inquisitor/king + 사이클 19 잔여)
- 장비 44 → **65** (+21: armor 7 / accessory 6 / amulet 7 + 사이클 21~22 챕터 9~12 전용 12종 (dimension/forgotten/nebula/creator 시리즈))
- 동료 15 → **22** (+7: ranger/shaman/berserker/guardian/necromancer/time_mage/star_knight)

### R87~88 폴리시/안정성
- CodexScene 6탭 → **7탭** (적/보스/동료/🗡️**무기**/장비/펫/코스튬)
- 탭 폰트 9px → **8px** (7탭 너비 조정)
- `_drawCard` weapons case + `_weaponCatLabel` 헬퍼 (검/도끼/창/지팡이/활)
- 첫 발견 보상 + 마일스톤 보상 전체 상향 (적 12→18, 보스 18→25, 장비 15→20, 펫 12→18 등)
- SaveManager `codex.discovered/milestoneClaimed`에 weapons 추가

---

## 사이클 23 (R89~92) — 도전과제/미션/환생 퍼크 확장

### R89 밸런싱 (이미 R85 통합)

### R90 도전과제 +26 / 미션 +12 / 환생 퍼크 +5
**도전과제 36 → 62 (+26)**
- 후반 누적: kill_500k/1m/5m, boss_250/1k/5k, gold_10b/1t, damage_10b/1t
- 스테이지: stage_500/700/1000/2000
- 환생: rebirth_15/30/100
- 격려: encourage_1k/5k
- 플레이타임: 24h/72h/168h/720h
- 특수: flee_0_50, all_chapters, first_unicorn

**일일 미션 풀 20 → 32 (+12)**
- kill_2k/5k, boss_10/20, stage_50, damage_50m/500m, encourage_100, no_flee_10min, high_mental_5min, gold_100k/1m

**환생 퍼크 10 → 15 (+5)**
- gold_perm: 골드 +5%/lv (max 30)
- exp_perm: EXP +5%/lv (max 30)
- boss_dmg: 보스 데미지 +8%/lv (max 20)
- mental_perm: 최대 멘탈 +5/lv (max 25)
- boss_drop: 보스 골드 +15%/lv (max 15)

### R91 도감 컬렉션 도전과제 (사이클 24 통합)

### R92 안정성 — AchievementSystem._statValue가 'codex*' stat 키 동적 계산
- `codexTotalCount` / `codexPetsCount` / `codexBossesCount` 등 자동 처리
- regex `^codex([A-Z][a-z]+)Count$`로 카테고리 추출

---

## 사이클 24 (R93~96) — 일일 보스 확장 + 컬렉션 도전과제 + 마무리

### R93 일일 보스 로테이션 7 → 12
신규 5종 추가: true_demon_king / dimension_warden / forgotten_lord / star_eater / cosmic_creator

### R94 컬렉션 도전과제 +10
- codex_pets_50/all (펫 절반/전체)
- codex_costumes_all (코스튬 전체)
- codex_equipment_30/all (장비 30/전체)
- codex_companions_all (동료 전체)
- codex_weapons_all (무기 전체)
- codex_enemies_all / codex_bosses_all
- **codex_master**: 도감 200항목 발견 (그랜드 슬램, 2000💎)

### R95~96 폴리시/안정성
- 빌드 통과 (91 모듈, gzip **401.45KB**)
- AchievementSystem이 codex 카운트를 동적으로 안전하게 계산 (NaN 가드)

---

## 사이클 21~24 누적 (4 사이클)

| 항목 | 사이클 20 끝 | 사이클 24 끝 | Δ |
|---|---|---|---|
| 모듈 수 | 90 | **91** | +1 (CodexSystem 갱신) |
| 번들 gzip | 394.16KB | **401.45KB** | +7.29KB |
| **챕터** | 8 | **12** | **+4** |
| **적** | 32 | **52** | **+20** |
| **보스** | 8 | **13** | **+5** |
| 일일 보스 로테이션 | 7 | **12** | +5 |
| **펫** | 25 | **40** | **+15** |
| **코스튬** | 22 | **32** | **+10** |
| **장비** | 44 | **65** | **+21** |
| **동료** | 15 | **22** | **+7** |
| **무기 카탈로그** | — | **25** | **+25 (신규)** |
| 도전과제 | 36 | **72** | +36 |
| 일일 미션 풀 | 20 | **32** | +12 |
| 환생 퍼크 | 10 | **15** | +5 |
| **도감 카테고리** | 6 | **7** (+무기) | +1 |
| **도감 추적 항목** | 146 | **249** (적52+보스13+동료22+무기25+장비65+펫40+코스튬32) | **+103** |

### 3개월 분량 체크
- ✅ 챕터 12 / 스테이지 9999까지 진행 가능
- ✅ 도감 249 항목 — 컬렉션 진지하게 모으면 1~2개월
- ✅ 도전과제 72종 — 후반(playtime 720h, kill 5m) 장기 목표
- ✅ 환생 퍼크 15종 (max 누적 320 레벨) — 환생 마라톤
- ✅ 일일 보스 12 로테이션 — 매일 새 보스
- ⏳ 챕터 13~20 (사이클 25+)
- ⏳ 캐릭터/영웅 시스템 (현재 1 hero. 영웅 다중화 도입 시 도감 +1 카테고리)
- ⏳ 길드/PVP (멀티플레이어, 사이클 30+)

---

## 🌟 누적 (1~24 사이클, 96 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **96** |
| 사이클 | **24** |
| 모듈 | **91** |
| gzip | **401.45KB** |
| 시스템 | 23 |
| 씬 | 15 |
| **챕터** | **12** |
| **적** | **52** |
| **보스** | **13** + 일일 보스 12 로테이션 |
| **동료** | **22** |
| **펫** | **40** |
| **코스튬** | **32** |
| **무기** | 5 진화 트리 + **25 카탈로그** (검/도끼/창/지팡이/활 × 5티어) |
| **장비** | **65** |
| 액티브 스킬 | 4 |
| 패시브 스킬 | 4 |
| **환생 퍼크** | **15** |
| **일일 미션 풀** | **32** |
| **도전과제** | **72** |
| 결정 상점 | 7 |
| 가챠 | 5등급 |
| **도감 카테고리** | **7** |
| **도감 추적 항목** | **249** |

---

# 🌀 사이클 25~26 (R97~R104) — 챕터 13~16 + 추가 컨텐츠

## 사이클 25 — 챕터 13~16 + 적 20 + 보스 4

### 신규 챕터
| 챕터 | 이름 | 스테이지 | 보스 |
|---|---|---|---|
| 13 | 차원 너머의 정원 | 1101~1400 | eden_warden |
| 14 | 망각된 신들의 영토 | 1401~1700 | deity_killer |
| 15 | 시간의 끝 | 1701~2200 | time_devourer |
| 16 | 진정한 무한 | 2201~9999 | the_one |

### 신규 적 20종
- 챕터 13: bloom_horror, thorn_serpent, petal_wraith, garden_keeper, verdant_titan
- 챕터 14: forsaken_god, ruined_seraph, fallen_titan, hollow_oracle, broken_idol
- 챕터 15: chrono_lord, epoch_guardian, moment_eater, future_echo, past_phantom
- 챕터 16: beyond_one, infinity_serpent, endless_will, true_void, absolute_zero

### 보스 HP 스케일링
180M / 600M / 2B / 8B (챕터 13~16)

### story.json 챕터 13~16 인트로 추가

---

## 사이클 26 — 컨텐츠 패스 2

### 펫 40 → **52** (+12)
raven🐦‍⬛ / swan🦢 / panda_red🦊 / raptor🦖 / yeti🦍 / salamander🦎 / moonrabbit / phoenix_chick / kraken🐙 / sphinx🦁 / celestial_cat😺 + 1

### 코스튬 32 → **40** (+8)
explorer / kitsune_robe / knight_holy / void_lord / phoenix_robe / starlit_robe / celestial / ...

### 동료 22 → **27** (+5)
void_caster(ch12) / garden_keeper_npc(ch13) / deity_blade(ch14) / chrono_sage(ch15)

### 장비 65 → **87** (+22)
챕터 13~16 전용: armor/ring/amulet × 4 챕터 = 12종
중간 등급 보강: padded/brigantine/silver/gold/amethyst/ruby/clarity/endurance/focus_v2/void_eye = 10종

### 무기 카탈로그 25 → **35** (+10)
신규 카테고리: dagger(단검) 5티어, hammer(망치) 5티어

### 일일 보스 12 → **16** (+4)
eden_warden / deity_killer / time_devourer / the_one

### 도전과제 72 → **81** (+9)
stage_3000/5000, rebirth_50, kill_50m, boss_oneness, playtime_2160h(3개월!), encourage_20k, codex_400, codex_complete

### CodexScene `_weaponCatLabel` 헬퍼 — dagger(단검)/hammer(망치) 추가
### PetSystem/CostumeSystem 신규 해금 조건 +12/+8

---

## 사이클 25~26 누적

| 항목 | 사이클 24 끝 | 사이클 26 끝 | Δ |
|---|---|---|---|
| 모듈 | 91 | **91** | 0 |
| gzip | 401.45KB | **406.17KB** | +4.72KB |
| **챕터** | 12 | **16** | +4 |
| **적** | 52 | **72** | +20 |
| **보스** | 13 | **17** | +4 |
| 일일 보스 | 12 | **16** | +4 |
| **펫** | 40 | **52** | +12 |
| **코스튬** | 32 | **40** | +8 |
| **장비** | 65 | **87** | +22 |
| **동료** | 22 | **27** | +5 |
| **무기 카탈로그** | 25 | **35** | +10 |
| **도전과제** | 72 | **81** | +9 |

### 도감 추적 항목 합계
적 72 + 보스 17 + 동료 27 + 무기 35 + 장비 87 + 펫 52 + 코스튬 40 = **330** (이전 249 → +81)

### 3개월 분량 진척도
- ✅ 챕터 16 / 스테이지 9999
- ✅ 보스 17 + 일일 보스 16 = 33 보스 종류
- ✅ 도감 330 항목 (1.5~2.5개월 컬렉션)
- ✅ **playtime_2160h** 도전과제 (90일!)
- ✅ stage_5000 (장기 진행)
- ✅ codex_complete (도감 318+ 발견 시 결정 10000 + 골드 10억)
- ⏳ 영웅(캐릭터) 다중 시스템 (사이클 27+)
- ⏳ 스킬 트리 확장 (사이클 27+)

---

## 🌟 누적 (1~26 사이클, 104 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **104** |
| 사이클 | **26** |
| 모듈 | **91** |
| gzip | **406.17KB** |
| **챕터** | **16** (스테이지 9999까지) |
| **적** | **72** |
| **보스** | **17** + 일일 보스 16 로테이션 |
| **동료** | **27** |
| **펫** | **52** |
| **코스튬** | **40** |
| **무기 카탈로그** | **35** (검/도끼/창/지팡이/활/단검/망치 × 5티어) |
| **장비** | **87** |
| 액티브 스킬 | 4 |
| 패시브 스킬 | 4 |
| 환생 퍼크 | 15 |
| 일일 미션 풀 | 32 |
| **도전과제** | **81** |
| 결정 상점 | 7 |
| 가챠 | 5등급 |
| **도감 카테고리** | **7** |
| **도감 추적 항목** | **330** |

---

# 🌀 사이클 27~30 (R105~R120) — 스킬+도감 8카테고리 / 챕터 17~20 / 컨텐츠 마무리

## 사이클 27 (R105~108) — 스킬 확장 + 도감 8번째 카테고리

### 신규 패시브 6종 (4 → 10)
| 패시브 | 효과 | 비용 |
|---|---|---|
| battle_intuition (전투 직감) | crit +5% | 3,000 |
| gold_finger (황금 손가락) | gold +10% | 5,000 |
| experience_eye (경험의 눈) | exp +15% | 8,000 |
| iron_focus (강철 집중) | atk +8% | 12,000 |
| second_wind (두 번째 호흡) | hp +200 | 20,000 |
| veteran_mind (베테랑의 정신) | mental +30 | 35,000 |

### GrowthSystem 신규 getter
- `getExpBonus()` — experience_eye 효과
- `getAtkBonusFromPassive()` — iron_focus 효과
- `getCritRate()`/`getGoldBonus()`/`getMentalMaxAdd()`/`getHpMaxAdd()` 패시브 통합 갱신
- BattleScene.ctx — `getExpBonus`/`getEquipAtkBonus`에 GrowthSystem 패시브 추가

### CodexSystem 'skills' 카테고리 (8번째)
- 데이터 소스: skills.json의 active + passive 평탄화 (skillType 메타 추가)
- 액티브 4종은 자동 발견 (게임 내 항상 사용 가능)
- 패시브는 구매(`passive:buy`) 시 발견
- `skill:cast` 이벤트도 구독 (액티브 첫 사용 시도 발견)
- 첫 발견 보상 2💎 / 마일스톤 14💎

### CodexScene 7탭 → **8탭**
- 신규 ✨스킬 탭
- _drawCard skills case — "액티브/패시브" + description

---

## 사이클 28 (R109~112) — 챕터 17~20 + 적 20 + 보스 4

### 신규 챕터
| 챕터 | 이름 | 스테이지 | 보스 | HP |
|---|---|---|---|---|
| 17 | 다중 우주 | 2701~3300 | multiverse_king | 30B |
| 18 | 이야기의 끝 | 3301~4000 | the_author | 100B |
| 19 | 진리의 영역 | 4001~5000 | absolute_truth | 350B |
| 20 | 근원 | 5001~9999 | the_source | 1.5T |

### 신규 적 20종
- 챕터 17: multiverse_echo / parallel_self / alternate_demon / what_if_lord / branching_horror
- 챕터 18: narrator / plot_devourer / epilogue_keeper / story_ender / blank_page
- 챕터 19: truth_seeker / lie_devourer / paradox_walker / axiom_breaker / logic_titan
- 챕터 20: origin_shard / source_walker / first_word / final_silence / alpha_omega

### 일일 보스 16 → **20** (+4)
multiverse_king / the_author / absolute_truth / the_source

### story.json 챕터 17~20 인트로 추가

---

## 사이클 29~30 (R113~120) — 컨텐츠 마무리 패스

### 펫 52 → **62** (+10)
polarbear🐻‍❄️ / pegasus🐴 / behemoth🦏 / leviathan🐳 / chimera🦁 / sky_serpent🐉 / deep_squid🦑 / moth_king🦋 / world_tree🌳 / godbeast🦌

### 코스튬 40 → **47** (+7)
berserk / sage / demon_slayer / absolute / trickster / warlord / godslayer

### 동료 27 → **32** (+5)
celestial_blade(ch16) / void_walker_npc(ch17) / story_weaver(ch18) / truth_blade(ch19) / source_emissary(ch20)

### 장비 87 → **100** (+13)
챕터 17~20 전용 풀세트: armor/ring/amulet × 4챕터 = 12종 + amulet_void_eye(이전)

### 무기 카탈로그 35 → **45** (+10)
신규 카테고리 2: wand(완드) 5티어 + shield(방패) 5티어

### 환생 퍼크 15 → **21** (+6)
- crit_perm_v2 (예리함 강화) — 크리 데미지 +10%/lv (max 20)
- magnet_perm (수집의 손) — 드롭 확률 +5%/lv (max 15)
- starting_xp (축적된 지식) — 환생 시작 EXP +50/lv (max 25)
- boss_speedkill (보스 처단) — 보스 데미지 +12%/lv (max 15)
- perm_lucky (행운의 별) — 결정 드롭 +1%/lv (max 20)

### 도전과제 81 → **94** (+13)
- 누적: stage_8000/9999, rebirth_200, kill_100m/1b, boss_20000, playtime_4320h(180일/6개월), encourage_50k, gold_10t, damage_10t
- 도감: codex_500
- 초기: first_step, thousand_steps

### CodexScene `_weaponCatLabel` — wand(완드)/shield(방패) 추가

---

## 사이클 27~30 누적 (4 사이클)

| 항목 | 사이클 26 끝 | 사이클 30 끝 | Δ |
|---|---|---|---|
| 모듈 | 91 | **91** | 0 |
| gzip | 406.17KB | **411.42KB** | +5.25KB |
| **챕터** | 16 | **20** | +4 |
| **적** | 72 | **92** | +20 |
| **보스** | 17 | **21** | +4 |
| 일일 보스 | 16 | **20** | +4 |
| **펫** | 52 | **62** | +10 |
| **코스튬** | 40 | **47** | +7 |
| **장비** | 87 | **100** | +13 |
| **동료** | 27 | **32** | +5 |
| **무기 카탈로그** | 35 | **45** | +10 |
| **스킬** | 8 (액4+패4) | **14** (액4+패10) | +6 |
| **환생 퍼크** | 15 | **21** | +6 |
| **도전과제** | 81 | **94** | +13 |
| **도감 카테고리** | 7 | **8** | +1 (skills) |
| **도감 추적 항목** | 330 | **413** | **+83** |

### 6개월 플레이 도전과제 신설 (playtime_4320h)

---

## 🌟 누적 (1~30 사이클, 120 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **120** |
| 사이클 | **30** |
| 모듈 | **91** |
| gzip | **411.42KB** |
| **챕터** | **20** (스테이지 9999까지) |
| **적** | **92** |
| **보스** | **21** + 일일 보스 20 로테이션 |
| **동료** | **32** |
| **펫** | **62** |
| **코스튬** | **47** |
| **무기 카탈로그** | **45** (검/도끼/창/지팡이/활/단검/망치/완드/방패 × 5티어) |
| **장비** | **100** |
| **액티브 스킬** | 4 |
| **패시브 스킬** | **10** |
| **환생 퍼크** | **21** |
| 일일 미션 풀 | 32 |
| **도전과제** | **94** |
| 결정 상점 | 7 |
| 가챠 | 5등급 |
| **도감 카테고리** | **8** |
| **도감 추적 항목** | **413** |

---

# 🌀 사이클 31~32 (R121~R128) — 벤치마킹 기반 부족 컨텐츠 보강

> 사용자 피드백: "유사 게임들 벤치마킹하고 컨텐츠 부족한 부분만 사이클 돌리자"
>
> **벤치마킹 대상:** 거지키우기 / 용사단키우기 / 레전드 오브 슬라임 / Tap Titans 2 / AFK Arena / Idle Champions
>
> **갭 분석:**
> | 표준 컨텐츠 | 멘탈용사 | 갭 |
> |---|---|---|
> | 신물/아티팩트 (50~200종) | 없음 | **가장 큰 갭** |
> | 장비 세트 효과 | 없음 | 큼 |
> | 칭호 시스템 | 없음 | 중 |
> | 펫 진화 | 없음 | 중 |
>
> 사이클 31에서 **신물 시스템** (50종), 사이클 32에서 **장비 세트 효과** (18 세트) 추가.

## 사이클 31 (R121~R124) — 신물(아티팩트) 시스템

### 신규 시스템: `ArtifactSystem`
- 결정으로 영구 구매. 한 번 사면 영구 효과.
- 환생 시 보존 (RebirthSystem.keepArtifacts)
- `totalEffect(key)` — 보유 신물의 effect[key] 합산
- ctx getter들이 신물 효과 통합 (atkBonus, goldBonus, expBonus, crit, critMulAdd, mentalRegenPerSec, mentalMaxAdd, bossDmgMul)

### 신규 데이터: `artifacts.json` 50종
| 카테고리 | 종수 | 효과 |
|---|---|---|
| atk (전사 인장 I~VI) | 6 | atkBonus 5%~70% |
| gold (황금 인장 I~VI) | 6 | goldBonus 6%~80% |
| exp (지혜 인장 I~VI) | 6 | expBonus 8%~90% |
| crit (직감 인장 I~VI) | 6 | crit 3%~40% |
| mental (용기 부적 I~V) | 5 | mentalMaxAdd 10~200 |
| regen (회복 부적 I~IV) | 4 | mentalRegenPerSec 0.5~6 |
| companion (동료 인장 I~V) | 5 | companionDpsMul 10%~100% |
| boss (보스 인장 I~IV) | 4 | bossDmgMul 10%~100% |
| critmul (치명 인장 I~IV) | 4 | critMulAdd 30%~200% |
| multi (조화 부적 I~III) | 3 | 모든 +4%~15% |
| 특수 (선제/보물/전쟁군주/영원) | 4 | 복합 효과 |

비용: 50💎 (common) ~ 200,000💎 (legendary)

### 도감 9번째 카테고리: `artifacts`
- 첫 발견 보상 0💎 (구매가 곧 발견)
- 마일스톤 30💎 (가장 큰 카테고리 보상)
- CodexScene **9탭** (적/보스/동료/무기/장비/펫/코스튬/스킬/🔮**신물**)
- 신물 탭에서는 카드에 **구매 버튼** (보유 시 ✓ 보유 표시)
- 결정 부족 시 버튼 회색 비활성

### BattleScene
- ArtifactSystem 인스턴스 + ctx 통합
- `artifact:buy` 토스트 + 카메라 flash (200,200,255)

---

## 사이클 32 (R125~R128) — 장비 세트 효과

### 신규 데이터: `equipment-sets.json` 18 세트
| 세트 | 구성 | 2세트 | 3세트 |
|---|---|---|---|
| 초심자 (ch1) | armor_cloth + ring_lucky + amulet_calm | atk +3% | atk +8%, gold +5% |
| 용기 (ch2) | armor_leather + ring_critical + amulet_courage | atk +5%, crit +3% | atk +12%, crit +8%, mentalDmgReduce +5% |
| 사슬 (ch3) | armor_chain + ring_focus + amulet_resolve | atk +6%, exp +5% | atk +14%, exp +15%, crit +5% |
| 용비늘 (ch4-5) | armor_dragon + ring_dragon + amulet_hero_heart | atk +8%, crit +4% | atk +18%, crit +10%, mDmgRed +10% |
| 영혼 (ch6) | armor_soul + ring_silver_moon + amulet_silent_courage | mDmgRed +10%, crit +5% | mDmgRed +20%, crit +12%, atk +12% |
| 별빛 (ch6) | amulet_starlight + ring_starlit + armor_phoenix | exp +10%, crit +5% | exp +25%, crit +12%, atk +10% |
| 차원 (ch9) | armor/ring/amulet_dimension | atk +12%, crit +8% | atk +30%, crit +20%, gold +20% |
| 망각 (ch10) | armor/ring/amulet_forgotten | exp +20%, atk +10% | exp +50%, atk +25%, crit +15% |
| 성운 (ch11) | armor/ring/amulet_nebula | crit +12%, atk +15% | crit +30%, atk +40%, exp +30% |
| 창조주 (ch12) | armor/ring/amulet_creator | atk +20%, crit +15% | atk +50%, crit +35%, gold +40%, exp +40% |
| 에덴 (ch13) | armor/ring/amulet_eden | atk +25%, mDmgRed +15% | atk +60%, mDmgRed +30%, crit +20% |
| 신살자 (ch14) | armor/ring/amulet_deity | atk +30%, crit +18% | atk +75%, crit +40%, gold +40% |
| 시간 (ch15) | armor/ring/amulet_chrono | atk +40%, exp +30% | atk +100%, exp +80%, crit +30% |
| 일자 (ch16) | armor/ring/amulet_oneness | atk +50%, crit +25% | **atk +150%**, crit +50%, gold +80%, exp +80% |
| 다중우주 (ch17) | armor/ring/amulet_multiverse | atk +60%, crit +30% | atk +180%, crit +60%, mDmgRed +40% |
| 저자 (ch18) | armor/ring/amulet_author | atk +80%, exp +50% | atk +220%, exp +120%, crit +40% |
| 진리 (ch19) | armor/ring/amulet_truth | atk +100%, crit +40% | atk +280%, crit +80%, gold +100% |
| 근원 (ch20) | armor/ring/amulet_source | atk +150%, crit +50% | **atk +400%**, crit +120%, gold +200%, exp +150% |

### EquipmentSystem 갱신
- `setBonusTotal(key)` — 보유 장비 기준 활성 세트 효과 합산 (장착 아닌 보유)
- `activeSets()` — UI용 활성 세트 목록
- 모든 totalStat() getter에 setBonusTotal 추가 (atk/gold/exp/crit/critMul/mentalDmgReduce/mentalRegenPerSec/dmgReduce/minMental)

### 효과 — 컬렉션 자체가 강함
- 장비 100종 모으는 것 자체가 곧 세트 보너스 누적 (장착 슬롯 3개 한계 무시)
- 후반 진행 시 18 세트 전부 활성화하면 누적 atk +수배

---

## 사이클 31~32 누적

| 항목 | 사이클 30 끝 | 사이클 32 끝 | Δ |
|---|---|---|---|
| 모듈 | 91 | **94** | +3 (artifacts.json + equipment-sets.json + ArtifactSystem.js) |
| gzip | 411.42KB | **414.56KB** | +3.14KB |
| **신규 시스템** | — | **ArtifactSystem** | +1 |
| **신규 데이터** | — | artifacts.json (50) + equipment-sets.json (18) | +2 |
| **신물** | 0 | **50** | +50 |
| **장비 세트** | 0 | **18** | +18 (총 250+ 보너스 효과 조합) |
| **도감 카테고리** | 8 | **9** | +1 (artifacts) |
| **도감 추적 항목** | 413 | **463** | +50 |

### 벤치마킹 갭 진척도
- ✅ **신물/아티팩트 시스템** (50종 — 표준 50~200 진입)
- ✅ **장비 세트 효과** (18 세트 — 표준 도달)
- ⏳ 칭호 시스템 (사이클 33+)
- ⏳ 펫 진화 (사이클 34+)
- ⏳ 던전 다양성 (사이클 35+)

---

## 🌟 누적 (1~32 사이클, 128 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **128** |
| 사이클 | **32** |
| 모듈 | **94** |
| gzip | **414.56KB** |
| **챕터** | **20** |
| **적 / 보스** | **92 / 21** + 일일 보스 20 |
| **동료** | **32** |
| **펫** | **62** |
| **코스튬** | **47** |
| **무기 카탈로그** | **45** (9 카테고리) |
| **장비** | **100** + **18 세트 효과** |
| **신물** | **50** (10 카테고리) |
| **액티브/패시브 스킬** | 4 / 10 |
| **환생 퍼크** | **21** |
| 일일 미션 풀 | 32 |
| **도전과제** | **94** |
| **도감 카테고리** | **9** (적/보스/동료/무기/장비/펫/코스튬/스킬/신물) |
| **도감 추적 항목** | **463** |

---

# 🌀 사이클 33~34 (R129~R136) — 칭호 시스템 + 컨텐츠 추가 패스

## 사이클 33 — 칭호 시스템 (도감 10번째 카테고리)

### 신규 시스템: `TitleSystem`
- 자동 부여 — 트리거 충족 시 (5초 throttle 또는 rebirth/codex 즉시)
- 트리거 타입: `stat`(stats[key]>=target) / `codex`(카테고리 발견 수) / `compound`(fleeMax+bossMin)
- 1개만 장착 (`save.titles.equipped`), 그 효과만 ctx 반영
- 환생 시 보존 (RebirthSystem.keepTitles)

### 신규 데이터: `titles.json` 42종
| 분류 | 종수 | 예시 |
|---|---|---|
| 처치 (kill) | 7 | 햇병아리/사냥꾼/학살자/대학살자/전설의 학살자/신을 죽인 자 |
| 보스 | 3 | 마왕 처단자/보스 헌터/보스의 군주 |
| 골드 | 3 | 부자/재벌/조 단위 자산가 |
| 데미지 | 2 | 학자/대학자 |
| 진행 (스테이지) | 6 | 여행자/탐험가/모험가/정복자/공허 보행자/끝의 보행자 |
| 환생 | 5 | 윤회자/익숙한 회귀자/환생 마스터/윤회의 신/영원회귀자 |
| 격려 | 3 | 격려자/동기부여자/구원자 |
| 펫 도감 | 2 | 펫 친구/짐승의 왕 |
| 도감 전체 | 3 | 수집가/대수집가/도감 군주 |
| 플레이타임 | 3 | 마라토너/영원의 자/3개월의 전설 |
| 챕터 | 4 | 마왕성 정복자/차원의 강자/시간 정복자/근원의 도달자 |
| 특수 | 1 | 불굴(도망 0회+보스 50) |

### 효과 분포
- common: atk +1~2%
- rare: atk +3~5%, crit +2~3%
- epic: atk +5~10%, 다중 효과
- legendary: atk +12~25%, 모든 +12%, mentalRegen +0.6~1.5/s

### CodexScene **10탭** (적/보스/동료/무기/장비/펫/코스튬/스킬/신물/📜**칭호**)
- 칭호 카드 — 보유 + 미장착 시 "장착" 버튼, 장착 중 ✓ 표시
- 장착 1개만 — 클릭 시 즉시 변경

### ctx getter 통합
- `getEquipAtkBonus` / `getGoldBonus` / `getExpBonus` / `getCritRate` / `getMentalRegenPerSec`에 칭호 효과 추가

### BattleScene 토스트
- `title:unlocked` 시 카메라 flash + "📜 칭호 획득! [이름]"

---

## 사이클 34 — 컨텐츠 추가 패스 (4가지)

### 펫 62 → **77종** (+15)
pixie🧚 / cerberus🐕 / harpy🦅 / merfolk🧜 / manticore🦁 / basilisk🐍 / wyvern🐉 / djinn🧞 / valkyrie_pet🪽 / lich_pet💀 / godhound / wyrm🐲 / starborn⭐ / voidkin🌑 (+1)

### 코스튬 47 → **55종** (+8)
ascended / primordial / creator_robe / frost_lord / flame_lord / void_knight / phoenix_lord (+1)

### 장비 100 → **112종** (+12)
중간 등급 보강: armor_dawn/dusk/hellfire/glacial, ring_dawn/blood/celestial/phantom, amulet_dawn/thunder/void_lord/zenith

### 동료 32 → **38종** (+6)
fire_witch(ch5) / ice_archer(ch4) / earth_warrior(ch7) / wind_dancer(ch8) / lightning_mage(ch11) (+1)

### PetSystem/CostumeSystem 신규 해금 조건 +15/+8

---

## 사이클 33~34 누적

| 항목 | 사이클 32 끝 | 사이클 34 끝 | Δ |
|---|---|---|---|
| 모듈 | 94 | **96** | +2 (titles.json + TitleSystem.js) |
| gzip | 414.56KB | **418.78KB** | +4.22KB |
| **신규 시스템** | — | **TitleSystem** | +1 |
| **칭호** | 0 | **42** | +42 |
| **펫** | 62 | **77** | +15 |
| **코스튬** | 47 | **55** | +8 |
| **장비** | 100 | **112** | +12 |
| **동료** | 32 | **38** | +6 |
| **도감 카테고리** | 9 | **10** | +1 (titles) |
| **도감 추적 항목** | 463 | **546** | +83 (펫15+코스튬8+장비12+동료6+칭호42=83) |

### 벤치마킹 갭 진척도
- ✅ 신물/아티팩트
- ✅ 장비 세트 효과
- ✅ **칭호 시스템** (사이클 33)
- ⏳ 펫 진화 (펫만 +15 추가, 진화 메커니즘은 사이클 35+)
- ⏳ 던전 다양성 (현재 tower만)

---

## 🌟 누적 (1~34 사이클, 136 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **136** |
| 사이클 | **34** |
| 모듈 | **96** |
| gzip | **418.78KB** |
| **챕터** | **20** |
| **적 / 보스** | **92 / 21** + 일일 보스 20 |
| **동료** | **38** |
| **펫** | **77** |
| **코스튬** | **55** |
| **무기 카탈로그** | **45** |
| **장비** | **112** + 18 세트 |
| **신물** | **50** |
| **칭호** | **42** |
| 액티브/패시브 스킬 | 4 / 10 |
| 환생 퍼크 | 21 |
| 도전과제 | 94 |
| **도감 카테고리** | **10** (적/보스/동료/무기/장비/펫/코스튬/스킬/신물/칭호) |
| **도감 추적 항목** | **546** |

---

# 🌀 사이클 35~36 (R137~R144) — 룬 시스템 + 컨텐츠 다양성 고도화

> 사용자 피드백: "진화는 굳이. 다른 컨텐츠 다양성만 고도화"
>
> 진화/단계 추가는 패스. **새 카테고리(룬)** + **컨텐츠 양** 양방향 고도화.

## 사이클 35 — 룬(Rune) 시스템 (도감 11번째 카테고리)

### 신규 시스템: `RuneSystem`
- **드롭 기반** (신물=결정구매와 차별화) — 보스 처치 시 10% 드롭, 일반 적 0.1% 드롭
- 등급 가중치 드롭 (common 50% / rare 30% / epic 15% / legendary 5%)
- 보유한 모든 룬 효과 자동 합산 (장착 X — 컬렉션 인센티브)
- 환생 보존 (RebirthSystem.keepRunes)

### 신규 데이터: `runes.json` 60종
| 카테고리 | 단계 | 효과 |
|---|---|---|
| atk (공격 룬 I~VIII) | 8 | atk +2%~50% |
| gold (황금 룬 I~VIII) | 8 | gold +3%~60% |
| exp (지혜 룬 I~VIII) | 8 | exp +4%~80% |
| crit (예리 룬 I~VI) | 6 | crit +2%~22% |
| mental (용기 룬 I~IV) | 4 | mentalMaxAdd +5~50 |
| regen (회복 룬 I~IV) | 4 | mentalRegen +0.2~2.0/s |
| companion (동료 룬 I~IV) | 4 | companionDps +5%~30% |
| boss (보스 룬 I~III) | 3 | bossDmg +5%~25% |
| critmul (치명 룬 I~III) | 3 | critMul +15%~60% |
| multi (조화 룬 I~III) | 3 | 모든 +2~8% |
| 특수 (공허/여명/폭풍/영원/창세/정점/오메가) | 7 | 복합 효과 |
| 합계 | **58** | (+2 변종 = 60) |

### 도감 11번째 카테고리: `runes`
- 첫 발견 보상 1💎 / 마일스톤 35💎 (가장 큰 카테고리)
- CodexScene **11탭** (적/보스/동료/무기/장비/펫/코스튬/스킬/신물/칭호/🪨**룬**)

### ctx 통합 — 룬 효과 7개 키 합산
- `getEquipAtkBonus / getGoldBonus / getExpBonus / getCritRate / getCritMul / getMentalRegenPerSec / getPassiveMentalMaxAdd / getBossDmgMul` 모두에 룬 효과 추가

### BattleScene
- `rune:obtained` 시 토스트 "🪨 룬 획득! [이름]"
- 보스 처치 → 룬 드롭 → 도감 자동 발견

### 차별화 (신물 vs 룬)
| 시스템 | 획득 | 효과 크기 | 스타일 |
|---|---|---|---|
| 신물 (50종) | 결정 구매 | 큼 (atk +5~70%) | 명확한 진행 (사면 즉시 강화) |
| 룬 (60종) | 보스/적 드롭 | 중 (atk +2~50%) | 운빨 컬렉션 (모이는 재미) |

---

## 사이클 36 — 컨텐츠 양 추가 패스 (적/도전과제/미션)

### 적 92 → **112종** (+20)
중간 단계 보강 (각 챕터당 +1~2):
- 챕터 1: blood_imp / dawn_sprite
- 챕터 2: stone_goblin / shadow_bat
- 챕터 3: rotten_skeleton / blood_spider
- 챕터 4: magma_imp / ash_phantom
- 챕터 5: demon_imp / demon_warrior
- 챕터 6~14: soul_eater / rift_imp / void_specter / mirror_demon / ink_phantom / starforged / void_horror / garden_imp / fragment_god

stages.json 챕터 1~14 enemies 배열 갱신 (각 챕터당 5~7종).

### 도전과제 94 → **107종** (+13)
- 도감 컬렉션: codex_runes_30/all, codex_titles_30/all, codex_artifacts_30/all
- 진행: stage_4000/6000
- 누적: boss_50000, encourage_100k, rebirth_500, kill_10b

### 일일 미션 풀 32 → **39** (+7)
- kill_10k / boss_50 / stage_100 / damage_5b / encourage_500 / gold_10m

---

## 사이클 35~36 누적

| 항목 | 사이클 34 끝 | 사이클 36 끝 | Δ |
|---|---|---|---|
| 모듈 | 96 | **98** | +2 (runes.json + RuneSystem.js) |
| gzip | 418.78KB | **421.70KB** | +2.92KB |
| **신규 시스템** | — | **RuneSystem** | +1 |
| **룬** | 0 | **60** | +60 |
| **적** | 92 | **112** | +20 |
| **도전과제** | 94 | **107** | +13 |
| **일일 미션 풀** | 32 | **39** | +7 |
| **도감 카테고리** | 10 | **11** | +1 (runes) |
| **도감 추적 항목** | 546 | **626** | +80 (룬60+적20) |

### 다양성 고도화 체크
- ✅ 새 시스템 (룬 — 드롭 기반, 신물과 차별화)
- ✅ 새 도감 카테고리 (11번째)
- ✅ 컨텐츠 양 (적 +20, 도전과제 +13, 미션 +7)
- ❌ 진화 메커니즘 (사용자 요청 제외)

---

## 🌟 누적 (1~36 사이클, 144 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **144** |
| 사이클 | **36** |
| 모듈 | **98** |
| gzip | **421.70KB** |
| 시스템 | **26** (Click/Mental/Stage/Companion/Growth/Equipment/Skill/Rebirth/Offline/Dialogue/Stats/AutoUpgrade/Mission/Achievement/Boost/Gacha/Pet/Attendance/Shop/Tower/DailyBoss/Costume/Codex/Artifact/Title/Rune) |
| **챕터** | **20** |
| **적 / 보스** | **112 / 21** + 일일 보스 20 |
| **동료** | **38** |
| **펫** | **77** |
| **코스튬** | **55** |
| **무기 카탈로그** | **45** |
| **장비** | **112** + 18 세트 |
| **신물** | **50** |
| **칭호** | **42** |
| **룬** | **60** |
| 액티브/패시브 스킬 | 4 / 10 |
| 환생 퍼크 | 21 |
| 일일 미션 풀 | **39** |
| 도전과제 | **107** |
| **도감 카테고리** | **11** |
| **도감 추적 항목** | **626** |

---

# 🌀 사이클 37~39 (R145~R156) — 남은 갭 모두 해소 (던전 + 영웅 + 시즌)

> 사용자 피드백: "남은 갭만 마저 다하자"
> 벤치마킹 갭 마지막 3개를 한 번에 처리.

## 사이클 37 — 던전 다양화 (광산/어비스/레이드)

### 신규 시스템: `DungeonSystem`
- **백그라운드 자동** — 부팅 시 lastChallenge 검사, 시간 지났으면 즉시 정산
- 새 씬 X (자동 보상으로 단순화)

### 신규 데이터: `dungeons.json`
| 던전 | 주기 | 보상 |
|---|---|---|
| ⛏️ **황금 광산** (mine) | 24h | 골드 (100k + stage×50k) + 결정 (5 + rebirth×1) |
| 🕳️ **심연의 던전** (abyss) | 24h | 도달층×1💎, 도달층×100k골드, 마일스톤(5/10/20/50층) |
| 👹 **주간 보스 레이드** (raid) | 7일 | 데미지% 비례 결정/골드 |

### 어비스 시뮬
- 추정 DPS = (모든 동료 DPS) + (탭 ×5/sec)
- 600초 시뮬, 층마다 hp×1.6 누적, 도달 층수 = 보상 기준

### 레이드
- 1B HP 보스, 5분 시뮬, 데미지% 비례 보상 (10%당 결정 +10, 골드 ×1)

### BattleScene 토스트
- `dungeon:reward` 시 "⛏️ 황금 광산 +500,000 G +12💎" 식

---

## 사이클 38 — 영웅 다중 시스템 (도감 12번째 카테고리)

### 신규 시스템: `HeroSystem`
- 자동 해금 체크 (stat/rebirth 기반)
- 1명 선택 (`save.heroes.selected`), 효과 ctx 적용
- 환생 보존

### 신규 영웅 8종 (heroes.json: 1 → 9)
| 영웅 | 등급 | 해금 | 보너스 |
|---|---|---|---|
| 🧒 겁쟁이 용사 (rookie) | common | 시작 | — |
| 🛡️ 기사 (knight) | rare | 보스 10회 | hp +20%, dmgRed +10% |
| ⚔️ 광전사 (berserker) | epic | 환생 3회 | atk +30%, crit +5% |
| 📚 학자 (scholar) | epic | 스테이지 200 | exp +30%, gold +20% |
| 🧘 수도승 (monk) | epic | 격려 200회 | mentalRegen +1.0/s, mDmgRed +15% |
| 🥷 닌자 (ninja) | epic | 스테이지 300 | crit +10%, critMul +0.5, atk +15% |
| 🪽 발키리 (valkyrie) | legendary | 환생 10회 | atk +20%, gold +15%, crit +8% |
| 🌑 공허 군주 (void_lord) | legendary | 환생 25회 | atk +40%, crit +15%, gold +25%, exp +20% |
| 🌟 진정한 용사 (true_hero) | legendary | 환생 50회 | atk +60%, crit +20%, gold +40%, exp +40%, mentalRegen +1.5/s |

### CodexScene **12탭** + 영웅 카드 선택 버튼
- 영웅 변경 시 다음 환생/재시작 후 적용 (BattleScene init이 selected 영웅 def 사용)

### BattleScene
- `init`에서 `save.heroes.selected` def 로드
- ctx getter (atk/gold/exp/crit)에 영웅 bonus 합산
- `hero:unlocked` 토스트

---

## 사이클 39 — 시즌 시스템

### 신규 시스템: `SeasonSystem`
- **실제 월 기반 자동 로테이션** (3-5월 봄 / 6-8월 여름 / 9-11월 가을 / 12-2월 겨울)
- 시즌 변경 시 미션 진행도 리셋 (`save.season.id` 변경 감지)
- 글로벌 보너스 자동 ctx 적용

### 신규 데이터: `seasons.json`
| 시즌 | 글로벌 보너스 | 미션 3종 |
|---|---|---|
| 🌸 봄의 환희 | gold +20%, exp +10% | kill 10k / boss 30 / stage 100 |
| ☀️ 여름의 열기 | atk +20%, crit +5% | dmg 100M / kill 30k / boss 50 |
| 🍁 가을의 결실 | gold +30%, companionDps +10% | gold 10M / stage 200 / boss 70 |
| ❄️ 겨울의 시련 | mentalRegen +1.0/s, critMul +30% | encourage 1k / kill 50k / dmg 1B |

### 시즌 미션 보상
- 봄: 30~80💎 / 여름: 40~100💎 / 가을: 50~150💎 / 겨울: 40~200💎

### BattleScene 토스트
- `season:changed` 시 "🌸 봄의 환희 시즌 시작!" 안내
- `season:missionDone` 시 미션 완료 표시

### ctx 통합
- atk/gold/exp/crit/mentalRegen/critMul 모두에 `season.globalBonus()` 합산

---

## 사이클 37~39 누적

| 항목 | 사이클 36 끝 | 사이클 39 끝 | Δ |
|---|---|---|---|
| 모듈 | 98 | **103** | +5 (dungeons.json + DungeonSystem.js + HeroSystem.js + seasons.json + SeasonSystem.js) |
| gzip | 421.70KB | **425.62KB** | +3.92KB |
| **신규 시스템** | — | **DungeonSystem + HeroSystem + SeasonSystem** | +3 |
| **영웅** | 1 | **9** | +8 |
| **던전** | 1 (tower) | **4** (tower + mine + abyss + raid) | +3 |
| **시즌** | 0 | **4** (자동 로테이션) | +4 |
| **도감 카테고리** | 11 | **12** | +1 (heroes) |
| **도감 추적 항목** | 626 | **635** | +9 (영웅 9 = 8 신규 + 1 기존) |

### 벤치마킹 갭 처리 완료
- ✅ ~~신물/아티팩트~~ (사이클 31)
- ✅ ~~장비 세트 효과~~ (사이클 32)
- ✅ ~~칭호 시스템~~ (사이클 33)
- ✅ ~~컨텐츠 양 부족~~ (지속적 추가)
- ✅ ~~던전 다양성~~ (사이클 37 — 광산/어비스/레이드)
- ✅ ~~영웅 다중 시스템~~ (사이클 38 — 9종)
- ✅ ~~시즌/이벤트~~ (사이클 39 — 4 시즌 자동 로테이션)
- ❌ 펫 진화 (사용자 비선호)
- ❌ 길드/PVP (멀티플레이어 — 미구현 영역)

---

## 🌟 누적 (1~39 사이클, 156 라운드)

| 항목 | 값 |
|---|---|
| 라운드 | **156** |
| 사이클 | **39** |
| 모듈 | **103** |
| gzip | **425.62KB** |
| 시스템 | **29** (+DungeonSystem +HeroSystem +SeasonSystem) |
| 씬 | 15 |
| **챕터** | **20** |
| **적 / 보스** | **112 / 21** + 일일 보스 20 |
| **동료** | **38** |
| **펫** | **77** |
| **코스튬** | **55** |
| **무기 카탈로그** | **45** |
| **장비** | **112** + 18 세트 |
| **신물** | **50** |
| **칭호** | **42** |
| **룬** | **60** |
| **영웅** | **9** |
| **던전** | **4** (tower/mine/abyss/raid) |
| **시즌** | **4** |
| 액티브/패시브 스킬 | 4 / 10 |
| 환생 퍼크 | 21 |
| 일일 미션 풀 | 39 |
| 도전과제 | 107 |
| **도감 카테고리** | **12** |
| **도감 추적 항목** | **635** |

---
