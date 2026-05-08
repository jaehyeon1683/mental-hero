# 멘탈용사 — GPT/이미지 생성 AI 에셋 프롬프트 가이드

> 게임: 멘탈용사 키우기 (모바일 세로 390×844)
> 스타일: 도트 픽셀아트 + 카이로소프트/뱀파이어 서바이버즈 감성
> 사용처: DALL-E 3 / Midjourney / Stable Diffusion / NovelAI 등 이미지 생성 AI

---

## 0. 빠른 사용법

### 워크플로우
1. 이 문서의 **글로벌 스타일 토큰**을 모든 프롬프트 앞에 붙임
2. 카테고리별 **마스터 템플릿**에 항목명을 끼워서 생성
3. 결과를 BootScene에서 자동 로드 (현재 placeholder 대체)
4. 스프라이트 시트는 TexturePacker / Aseprite로 합치거나 단일 그리드 PNG로 직접 생성

### 파일 명명 규칙
```
assets/
├── heroes/         hero_<id>.png  (단일) 또는 hero_<id>_sheet.png (시트)
├── enemies/        enemy_<id>.png 또는 enemy_<id>_sheet.png
├── bosses/         boss_<id>.png 또는 boss_<id>_sheet.png
├── companions/     comp_<id>.png
├── pets/           pet_<id>.png
├── weapons/        weapon_<id>.png  (정적 아이콘)
├── equipment/      equip_<id>.png
├── artifacts/      artifact_<id>.png
├── runes/          rune_<id>.png
├── costumes/       costume_<id>.png
├── backgrounds/    bg_chapter_<n>.png + ground_chapter_<n>.png
├── ui/             ui_<name>.png
└── effects/        fx_<name>.png 또는 fx_<name>_sheet.png
```

---

## 1. 글로벌 스타일 토큰 (모든 프롬프트 공통)

```
[STYLE]
2D pixel art, 16-bit retro game style, clean black outline,
vibrant saturated colors, limited 32-color palette,
mobile portrait game asset, transparent PNG background,
top-down or 3/4 perspective sprite, no shadow on ground,
crisp edges (no anti-aliasing), single character per frame,
Korean indie mobile RPG aesthetic (Kairosoft + Vampire Survivors hybrid),
cute but slightly comical proportions (chibi 2-head ratio),
NO text, NO watermark, NO blurry, NO 3D render, NO realistic
```

### 컬러 팔레트 가이드
- **메인 액션 색**: `#ff5252 #4ad6e6 #ffd76b #6fcf6f`
- **그림자**: 베이스 색의 30% 어둡게
- **하이라이트**: 베이스 색의 20% 밝게
- **외곽선**: `#1a1a2a` 또는 검정

### 픽셀 사이즈 컨벤션
| 카테고리 | 권장 픽셀 (1x) | 시트 셀 |
|---|---|---|
| 영웅 | 64×64 | 64×64 |
| 일반 적 (weak/normal) | 32~40 | 64×64 (여백 포함) |
| 강한 적 (strong/elite) | 44~60 | 96×96 |
| 보스 | 90~180 | 192×192 |
| 동료 | 36×36 | 64×64 |
| 펫 | 24×24 | 32×32 |
| 무기/장비/신물/룬 (아이콘) | 48×48 | 48×48 |
| UI 버튼 | 60×26 | 가변 |
| 배경 | 390×400 (게임 영역) | 단일 PNG |

> 모든 PNG는 **2배 업스케일(nearest neighbor)** 권장 — 도트 선명도 유지

---

## 2. 영웅 (Heroes) — 9종 + 코스튬 변형

### 시트 사양
- **그리드**: 4×3 (12 프레임), 셀 64×64, 총 256×192 PNG
- **프레임 순서**:
  - Row 1 (idle): awake / normal / tense (3가지 표정)
  - Row 2 (위험): danger / fear / flee (도망) (3가지 표정)
  - Row 3 (액션): attack_1 / attack_2 / hit / levelup (4 프레임)

### 마스터 프롬프트
```
Pixel art 64x64 character sprite sheet, 4x3 grid layout (256x192 total).
Character: <NAME>, <DESCRIPTION>.
12 frames showing emotion + action states:
- Row 1: confident smile / neutral face / nervous worry
- Row 2: scared eyes / terrified crying / running away with back turned
- Row 3: sword swing pose 1 / sword swing pose 2 / hit recoil flash / levelup arms raised glowing

Style: <STYLE>, color palette dominated by <COLOR>, hair color <HAIR>.
Each frame must be perfectly aligned to 64x64 cells with transparent gaps.
NO background, NO text labels.
```

### 영웅 9종 항목

| ID | NAME | DESCRIPTION | 색상 | 머리 |
|---|---|---|---|---|
| `rookie` | 겁쟁이 용사 | 평범한 옷의 어린 용사, 떨고 있음 | 살색 #f2c2a8 | 갈색 #8b5a3c |
| `knight` | 기사 | 정통 기사 갑옷, 단단한 표정 | 회색 #c4cdd6 | 검정 #3a3a3a |
| `berserker` | 광전사 | 빨간 갑주, 분노 표정 | 진빨강 #c02020 | 야생 빨강 #ff5252 |
| `scholar` | 학자 | 갈색 로브, 안경 | 갈색 #6a4a2a | 회색 #aaaaaa |
| `monk` | 수도승 | 황금 도복, 평온 | 베이지 #e6c890 | 대머리/회색 |
| `ninja` | 닌자 | 검은 닌자복, 마스크 | 검정 #2a2a3a | 검정 |
| `valkyrie` | 발키리 | 황금 갑옷 + 날개 | 황금 #fff89c | 금발 #ffd76b |
| `void_lord` | 공허 군주 | 보라 망토, 어둠 오라 | 보라 #4a0a6a | 보라 #6a3a8a |
| `true_hero` | 진정한 용사 | 흰색 갑옷 + 빛 오라 | 흰색 #fffbe6 | 빨강 #ff5252 |

### 코스튬 (51종) — 영웅 색상 변형
영웅 베이스 위에 **색상 팔레트 스왑**으로 처리. 별도 시트 X. 데이터의 `color` / `hairColor`로 자동 적용.
PNG 필요한 코스튬: **legendary 등급만** (`hero_legend / void_cloak / eternal_robe / celestial / true_demon_king / phoenix_lord / godslayer 등 약 15종`) — 위 영웅 마스터 프롬프트 재활용.

---

## 3. 적 (Enemies) — 112종

### 시트 사양
- **그리드**: 3×1 (3 프레임), 셀 사이즈 def.size 기반
- **프레임**: idle (정지) / attack (공격 자세) / death (쓰러짐)

### 마스터 프롬프트
```
Pixel art enemy sprite sheet, 3x1 horizontal grid (cells <SIZE>x<SIZE>).
Enemy: <NAME>, <CHAPTER_TYPE> theme creature.
3 frames:
1. idle: <NAME> standing still, facing left (toward hero)
2. attack: <NAME> lunging forward, mouth open / arms swinging
3. death: <NAME> falling over, eyes X-shaped, defeated

Style: <STYLE>, primary color <COLOR>, sized <SIZE>x<SIZE> per cell.
Tier indicator: <TIER> (weak=cute small, normal=standard, strong=intimidating, elite=imposing).
NO background, perfectly aligned to grid.
```

### 챕터별 테마 가이드
| 챕터 | 환경 | 적 컨셉 |
|---|---|---|
| 1 마을 근처 숲 | 풀밭/꽃 | 슬라임/버섯/다람쥐/토끼/늑대 (귀엽고 작음) |
| 2 고블린 동굴 | 어두운 동굴 | 고블린/박쥐/거미/임프 (불길한 녹색/검정) |
| 3 해골 묘지 | 묘비/안개 | 해골/좀비/유령 (창백한 흰색/녹색) |
| 4 화산 던전 | 용암/암석 | 정령/골렘/도깨비 (붉은색 주조) |
| 5 마왕성 | 보라 성/촛불 | 악마/근위대/자객 (어두운 보라) |
| 6 영혼의 평원 | 안개/영혼 빛 | 사슬/망령/환영 (파스텔 보라/회색) |
| 7 시간의 균열 | 깨진 시계/별 | 시간 정령/괴수/옛 신 (청록/금) |
| 8 무한의 끝 | 검은 우주 | 공허 눈/예언자/무리 (검정/심해 파랑) |
| 9~12 차원/도서관/별/우주 | 추상 | 보다 신비롭고 추상적인 형태 |
| 13~16 정원/신/시간/무한 | 천상/공허 | 거대 + 신성/공포 |
| 17~20 다중우주/이야기/진리/근원 | 메타 추상 | 빛/입자/순수한 색 |

### 일괄 생성 팁
112종을 일일이 만들기보다 **챕터당 5~7종 베이스 + 색상 변형**으로 줄이는 것 추천.
또는 GPT에게 다음처럼 요청:
```
Generate a single 1024x1024 image containing 16 different pixel art enemy sprites for chapter <N> (<THEME>),
each 64x64, arranged in a 4x4 grid, with 3 frames each (idle/attack/death) — no, generate them as individual portraits instead, 16 variations of <THEME> creatures.
```

---

## 4. 보스 (Bosses) — 21종

### 시트 사양
- **그리드**: 4×1 (4 프레임), 셀 192×192
- **프레임**: intro (등장, 위협) / idle (호흡) / attack (공격) / death (쓰러짐)

### 마스터 프롬프트
```
Pixel art BOSS sprite sheet, 4x1 horizontal grid (192x192 cells, 768x192 total).
Boss: <NAME>, chapter <CHAPTER> final boss.
Description: <DESCRIPTION>, intimidating, large.
4 frames:
1. intro: dramatic pose, arms wide, glowing eyes, particles around
2. idle: breathing, slight body rise/fall
3. attack: lunging forward with weapon/claws/magic
4. death: falling backward, energy dispersing

Style: <STYLE>, primary color <COLOR>, MUCH LARGER than regular enemies (size 90~180px),
tier "boss" (most imposing version). Add subtle aura/particles around character.
NO background, perfectly aligned to 192x192 grid.
```

### 보스 21종 (요약)

| Ch | ID | 이름 | 컨셉 |
|---|---|---|---|
| 1 | forest_lord | 숲의 거대 슬라임 | 큰 녹색 슬라임, 왕관 |
| 2 | goblin_chief | 고블린 족장 | 빨간 도끼 든 고블린 |
| 3 | lich | 해골 군주 리치 | 보라 마법 해골 |
| 4 | ifrit | 이프리트 | 불꽃 거인 |
| 5 | demon_king | 마왕 | 어둠 망토 + 왕관 |
| 6 | necromancer | 죽음의 영혼술사 | 후드 + 영혼 소환 |
| 7 | time_tyrant | 시간의 폭군 | 시계 톱니 갑옷 |
| 8 | true_demon_king | 진(眞) 마왕 | 검은 가시 갑옷 + 빨간 눈 |
| 9 | dimension_warden | 차원의 수호자 | 보라 갈라진 형상 |
| 10 | forgotten_lord | 망각의 군주 | 책/잉크 + 후드 |
| 11 | star_eater | 별잡이 | 검은 별 + 입 |
| 12 | cosmic_creator | 우주의 창조자 | 흰색 빛 + 행성 오라 |
| 13 | eden_warden | 에덴의 수호자 | 정원 + 가시 + 꽃 |
| 14 | deity_killer | 신을 죽인 자 | 부서진 신상 잔재 |
| 15 | time_devourer | 시간의 포식자 | 깨진 시계 + 입 |
| 16 | the_one | 그 자 | 흰 빛 인간 형상 |
| 17 | multiverse_king | 다중우주의 왕 | 여러 자아 합쳐진 모습 |
| 18 | the_author | 저자 | 펜 + 책 + 회색 후드 |
| 19 | absolute_truth | 절대 진리 | 청록 빛 구체 + 눈들 |
| 20 | the_source | 근원 | 순백색 빛 형상 |

---

## 5. 동료 (Companions) — 36종

### 시트 사양
- **그리드**: 2×1 (2 프레임), 셀 36×36
- **프레임**: idle / attack

### 마스터 프롬프트
```
Pixel art companion sprite, 2x1 grid (72x36 total).
Companion: <NAME>, <ROLE> class.
2 frames:
1. idle: standing pose
2. attack: forward swing/cast

Small size (36x36 per cell), <ROLE> class clothing/weapon,
primary color <COLOR>, top-down perspective.
Style: <STYLE>. NO background.
```

### 36종 (역할 분류)
- **DPS (12)**: warrior / archer / mage / ninja / paladin / fire_witch / ice_archer / lightning_mage / berserker / samurai_npc / dragon_knight / void_caster / deity_blade / truth_blade / source_emissary / celestial_blade / beast_master / necromancer
- **TANK (5)**: knight / guardian / valkyrie / star_knight / earth_warrior / void_walker_npc
- **HEAL (3)**: healer / alchemist / garden_keeper_npc
- **MENTAL (5)**: bard / monk / dancer / shaman / wind_dancer / time_mage / chrono_sage / story_weaver / ranger

색상은 data/companions.json의 `color` 필드 참고.

---

## 6. 펫 (Pets) — 74종

### 시트 사양
- **단일 프레임 24×24** (혹은 부유 애니메이션 2프레임)

### 마스터 프롬프트
```
Pixel art tiny pet companion icon, 24x24 (or 48x48 with floating bob animation, 2 frames).
Pet: <NAME>, <DESCRIPTION>.
Cute, small, recognizable silhouette. Primary color <COLOR>.
Style: <STYLE>. Single frame OR 2 frames (idle floating up/down).
NO background.
```

### 분류 (74종)
- 자연: cat_kuro🐱 / dog_shiro🐶 / rabbit🐰 / butterfly🦋 / fox🦊 / owl🦉 / hamster🐹 / monkey🐒 / frog🐸 / eagle🦅 / lion🦁 / koala🐨 / sloth🦥 / octopus🐙 / whale🐋 / deer🦌 / hedgehog🦔 / panda🐼 / raccoon🦝 / turtle🐢 / bee🐝 / wolf🐺 / firefly / dolphin / tiger / elephant / lobster / parrot / seahorse / ice_wolf / golden_fish / badger / shark / snail / bird / kitsune / raven / swan / panda_red / raptor / yeti / salamander / moonrabbit / phoenix_chick / kraken / sphinx / celestial_cat
- 신화: phoenix🔥 / dragon_pet🐉 / unicorn🦄 / pegasus / behemoth / leviathan / chimera / sky_serpent / deep_squid / moth_king / world_tree / godbeast / pixie / cerberus / harpy / merfolk / manticore / basilisk / wyvern / djinn / valkyrie_pet / lich_pet / godhound / wyrm / starborn / voidkin

---

## 7. 무기 카탈로그 (Weapons) — 45종

### 사양
- **정적 아이콘 48×48**, 단일 프레임

### 마스터 프롬프트
```
Pixel art weapon item icon, 48x48 transparent PNG.
Weapon: <NAME>, <CATEGORY> type, tier <TIER>.
Pointing diagonally up-right, with <COLOR> primary color.
Tier visualization: 1=wooden/basic, 2=iron, 3=steel/ornate, 4=magical glow, 5=legendary aura.
Style: <STYLE>. Centered, symmetrical lighting.
```

### 카테고리 9 × 5티어 = 45
- **sword (검)** ×5: wood/iron/steel/magic/legend
- **axe (도끼)** ×5: wood/iron/battle/rune/earth
- **spear (창)** ×5: wood/iron/halberd/spirit/void
- **staff (지팡이)** ×5: wood/crystal/arcane/stardust/cosmic
- **bow (활)** ×5: wood/compound/elven/moon/phoenix
- **dagger (단검)** ×5: wood/iron/venom/shadow/infinity
- **hammer (망치)** ×5: wood/iron/war/thunder/creator
- **wand (완드)** ×5: wood/crystal/rune/moonlight/starlight
- **shield (방패)** ×5: wood/iron/knight/aegis/infinity

---

## 8. 장비 (Equipment) — 112종

### 사양
- **정적 아이콘 48×48** (slot별 형태)

### 마스터 프롬프트
```
Pixel art equipment icon, 48x48 transparent PNG.
Equipment: <NAME>, slot <SLOT>, rarity <RARITY>.
- slot armor: chest plate frontal view
- slot accessory: ring (round band with gem)
- slot amulet: necklace pendant on chain

Rarity glow: common=none, rare=blue tint, epic=purple aura, legendary=gold radiant.
Color theme matching name (e.g., "용비늘 갑옷" = scaled green/gold dragon armor).
Style: <STYLE>. Centered, symmetrical.
```

### 분류 (112종)
- **armor (갑옷)** 약 30종
- **accessory (반지)** 약 25종
- **amulet (부적)** 약 57종
data/equipment.json `id` / `name` / `slot` / `rarity` 참고.

---

## 9. 신물 (Artifacts) — 50종

### 마스터 프롬프트
```
Pixel art mystical artifact icon, 48x48 transparent PNG.
Artifact: <NAME>, category <CATEGORY>.
Floating mystical object with subtle glow aura.
Categories visualization:
- atk: glowing red rune/gem
- gold: gold coin or chest fragment
- exp: blue book or scroll
- crit: purple cross/star symbol
- mental: green leaf or heart
- regen: cyan dewdrop
- companion: pink heart-link symbol
- boss: red skull crown
- critmul: orange flame
- multi: rainbow prism

Style: <STYLE>. Tier indicated by glow intensity (I=faint, VI=blazing).
```

50종 모두 data/artifacts.json 참고.

---

## 10. 룬 (Runes) — 60종

### 마스터 프롬프트
```
Pixel art rune stone icon, 48x48 transparent PNG.
Rune: <NAME>, category <CATEGORY>, rarity <RARITY>.
Stone tablet shape (rounded rectangle), with engraved magical symbol.
Symbol matches category:
- atk=crossed swords, gold=$ coin, exp=star, crit=eye, mental=heart, regen=spiral, companion=people, boss=skull, critmul=lightning, multi=infinity
Background stone color matches rarity:
- common=gray, rare=blue, epic=purple, legendary=gold
Style: <STYLE>. Glowing engraving.
```

60종 모두 data/runes.json 참고.

---

## 11. 배경 (Backgrounds) — 20챕터

### 사양
- **390×400 PNG** (게임 영역), 별도 ground 200×100 (지면 스트립)

### 마스터 프롬프트
```
Pixel art game background, 390x400 portrait, parallax-friendly,
chapter <N>: <CHAPTER_NAME>, theme <THEME>.
Top 60% sky/atmosphere, bottom 40% ground (separate ground PNG also).
No characters, no UI. Calm static scene.
Mobile RPG game background style, single image (no tiling).
Color tone: <bgColor>.
Style: <STYLE>.
```

### 20챕터 테마
1. 마을 근처 숲 — 푸른 풀밭, 작은 나무, 꽃
2. 고블린 동굴 — 어두운 동굴, 횃불 박힌 벽, 종유석
3. 해골 묘지 — 묘비, 안개, 흩어진 뼈
4. 화산 던전 — 용암 풀, 검은 암석, 연기
5. 마왕성 — 보라 첨탑, 보라 양초, 어둠 안개
6. 영혼의 평원 — 보라 안개 평원, 떠다니는 영혼 빛
7. 시간의 균열 — 깨진 시계, 떠다니는 톱니, 별
8. 무한의 끝 — 검은 우주, 별, 멀리 보이는 행성
9. 차원의 균열 — 보라 균열 + 다른 풍경 엿보임
10. 망각의 도서관 — 무한 서가, 떠다니는 책장
11. 별의 무덤 — 죽은 별 잔해, 회색 우주
12. 우주의 끝 — 거의 검정, 멀리 빛 한 점
13. 차원 너머의 정원 — 신비한 꽃, 빛 안개
14. 망각된 신들의 영토 — 부서진 신상, 보라 폐허
15. 시간의 끝 — 정지된 폭포, 멈춘 시계
16. 진정한 무한 — 거의 흰색 또는 거의 검정 무한
17. 다중 우주 — 여러 풍경 콜라주
18. 이야기의 끝 — 책 페이지 풍경 + 잉크
19. 진리의 영역 — 청록 기하학 패턴
20. 근원 — 순백색 + 작은 한 점

---

## 12. UI 요소

### 사양 + 프롬프트
| 요소 | 크기 | 설명 |
|---|---|---|
| ui_button_normal | 60×26 | 보라 둥근 사각형, stroke 1px |
| ui_button_active | 60×26 | 황금 stroke 2px |
| ui_panel_modal | 360×744 | 어두운 보라 둥근 사각형, alpha 0.96 |
| ui_hp_bar_bg | 200×8 | 어두운 빨강 |
| ui_hp_bar_fill | 200×8 | 빨강 그라디언트 |
| ui_mental_bar_bg | 200×8 | 어두운 파랑 |
| ui_mental_bar_fill | 200×8 | 파랑 → 빨강 (티어별 색) |
| ui_exp_bar_fill | 200×6 | 노랑 |
| ui_joystick_base | 80×80 | 반투명 회색 원 |
| ui_joystick_stick | 40×40 | 흰색 원 |
| ui_dpad | — | (사용 안 함, 가상 조이스틱만) |

```
Pixel art mobile game UI element: <NAME>, <SIZE>, transparent PNG.
Korean indie RPG style, dark purple base color (#2a1d40) with light purple stroke (#6c5b87).
Clean, minimal, mobile-friendly. No text.
Style: <STYLE>.
```

---

## 13. 이펙트 (Effects) — 애니메이션 스프라이트 시트

### 시트 사양 + 프롬프트

| 이펙트 | 시트 | 프레임 | 설명 |
|---|---|---|---|
| fx_tap_ripple | 4×1, 32×32 | 4 | 탭 위치 흰 원 확장 + 페이드 |
| fx_hit_flash | 1 | 1 | 흰색 플래시 (적 위 합성) |
| fx_crit | 6×1, 64×64 | 6 | 노란 별 폭발 + 회전 |
| fx_levelup | 8×1, 96×96 | 8 | 황금 빛 위로 솟음 |
| fx_boss_intro | 6×1, 192×64 | 6 | 빨간 ⚠ BOSS 텍스트 펀치 |
| fx_chapter_intro | 8×1, 256×64 | 8 | 황금 챕터 라벨 페이드 |
| fx_mental_vignette | 1 | 1 | 화면 가장자리 빨간 빛 |
| fx_boost_band | 4×1, 390×30 | 4 | 화면 상단 노랑 띠 펄스 |
| fx_gacha_box | 6×1, 96×96 | 6 | 상자 흔들림 → 열림 → 빛 폭발 |
| fx_dust_kill | 4×1, 32×32 | 4 | 적 사망 시 먼지 |
| fx_pet_idle | 2×1, 32×32 | 2 | 펫 부유 (위/아래) |
| fx_artifact_glow | 6×1, 48×48 | 6 | 신물 빛 펄스 (상시 idle) |
| fx_rune_drop | 8×1, 48×48 | 8 | 룬 드롭 시 회전 낙하 |
| fx_season_change | 12×1, 256×128 | 12 | 시즌 전환 페이드 + 파티클 |

```
Pixel art effect sprite sheet: <NAME>, <FRAMES> frames horizontal grid (<W>x<H> per cell).
Animation: <DESCRIPTION>.
Style: <STYLE>, vibrant colors, transparent background, no character.
Each frame perfectly aligned, smooth keyframe progression.
```

---

## 14. 사운드 (참고 — 별도 생성)

현재 WebAudio 절차적 사운드 12종 (`AudioManager.js`).
PNG 에셋과 함께 .ogg/.mp3 교체 가능:

| 키 | 길이 | 컨셉 |
|---|---|---|
| tap | 80ms | 클릭 / 짧은 톤 |
| hit | 100ms | 타격 / 둔한 |
| kill | 200ms | 처치 / 톤 다운 |
| crit | 150ms | 크리 / 높은 띠링 |
| levelUp | 600ms | 레벨업 / 4음 상승 |
| bossIntro | 1.2s | 보스 등장 / 낮은 드론 |
| bossDown | 800ms | 보스 처치 / 폭발 |
| flee | 600ms | 도망 / 비명 + 발자국 |
| encourage | 300ms | 격려 / 부드러운 톤 |
| click | 60ms | UI 클릭 |
| milestone | 1.0s | 마일스톤 / 팡파레 |
| slash | 200ms | 슬래시 / 칼날 |

사운드 생성 프롬프트 (Suno / ElevenLabs Sound 등):
```
8-bit retro chiptune sound effect, <DESCRIPTION>, <DURATION>ms,
SNES JRPG style, mono, 22kHz OGG.
```

---

## 15. 일괄 생성 워크플로우 추천

### A. ChatGPT (DALL-E 3) — 자연어 + 그리드 명령
```
Generate a 4x3 pixel art sprite sheet for a 2D mobile RPG character.
Character: 겁쟁이 용사 (Cowardly Hero), young hero in plain clothes, trembling.
Layout: 4 columns x 3 rows, each cell 64x64 pixels (total 256x192).
Frame contents:
[Row 1] confident smile / neutral / worried
[Row 2] scared / crying / running away
[Row 3] sword swing 1 / sword swing 2 / hit recoil / levelup glow

Style: 2D pixel art, 16-bit retro, clean black outline, vibrant 32-color palette,
chibi 2-head proportions, transparent background, no text/watermark.
```

### B. Midjourney
```
/imagine prompt: pixel art sprite sheet, mobile RPG character "겁쟁이 용사",
4x3 grid 256x192, 12 frames showing emotions and actions, 16-bit retro,
clean outline, chibi style, transparent background --ar 4:3 --style raw --v 6
```

### C. Stable Diffusion (with PixelArt LoRA)
```
pixel art, sprite sheet 4x3 grid, character "cowardly hero", 12 frames,
emotion: smile/neutral/worry/scared/crying/running/attack1/attack2/hit/levelup,
16-bit, clean outline, transparent, chibi
Negative: 3d, realistic, blurry, anti-aliasing, text, signature, watermark
```

### D. NovelAI / 기타
유사 패턴. **그리드 레이아웃** + **글로벌 스타일 토큰** + **항목 디스크립션** 조합.

---

## 16. 우선순위 (제한된 예산일 때)

| 우선순위 | 카테고리 | 이유 |
|---|---|---|
| 🔴 1순위 | **영웅 9종** | 가장 자주 보임, 코스튬도 색 변형 |
| 🔴 1순위 | **챕터 1~5 적/보스** | 신규 유저 첫 인상 |
| 🔴 1순위 | **배경 챕터 1~8** | 분위기 결정 |
| 🟡 2순위 | 챕터 6~12 적/보스 | 중반 컨텐츠 |
| 🟡 2순위 | UI / 이펙트 (crit/levelup/boss intro) | 게임 필 ↑ |
| 🟢 3순위 | 동료/펫 (자주 본 것 위주) | 컬렉션 만족도 |
| 🟢 3순위 | 무기/장비/신물/룬 아이콘 | 도감용 |
| ⚪ 4순위 | 챕터 13~20 적/보스 | 후반 (오래 플레이한 유저만) |
| ⚪ 4순위 | 잘 안 쓰는 코스튬 | 컬렉션 슬롯 채우기용 |

**MVP 패치 1차 (최소 출시 가능 에셋):**
- 영웅 9종 시트 = 9 PNG
- 챕터 1~5 보스 5종 시트 = 5 PNG
- 챕터 1~5 적 약 30종 = 30 PNG
- 배경 1~8챕터 = 16 PNG (bg + ground)
- 핵심 이펙트 6종 = 6 PNG
- UI 요소 약 10개 = 10 PNG
**합계 ~76 PNG** — 실제 출시 가능 분량

---

## 17. 파일 변환 / 통합 도구

- **TexturePacker**: 개별 PNG → 스프라이트 시트 + JSON
- **Aseprite**: 픽셀 아트 + 애니메이션 편집 (시트 export)
- **ezgif.com**: GIF → 프레임 분할
- **TinyPNG**: PNG 압축 (게임 빌드 크기 ↓)
- **PixelMe**: 사진 → 픽셀 아트 변환 (참고용)

### Phaser 로딩 코드 예시 (BootScene 갱신 시)
```js
// 단일 프레임
this.load.image('hero_rookie', 'assets/heroes/hero_rookie.png');

// 스프라이트 시트
this.load.spritesheet('hero_rookie_sheet', 'assets/heroes/hero_rookie_sheet.png', {
  frameWidth: 64, frameHeight: 64
});

// 애니메이션 정의 (create에서)
this.anims.create({
  key: 'hero_idle_normal',
  frames: this.anims.generateFrameNumbers('hero_rookie_sheet', { start: 1, end: 1 }),
  frameRate: 1, repeat: -1
});
this.anims.create({
  key: 'hero_attack',
  frames: this.anims.generateFrameNumbers('hero_rookie_sheet', { frames: [8, 9] }),
  frameRate: 12, repeat: 0
});
```

---

## 18. 생성 후 체크리스트

- [ ] 모든 PNG 투명 배경 (alpha)
- [ ] 픽셀 그리드 정확히 정렬 (anti-aliasing 없음)
- [ ] 시트 셀 사이 1~2px 여백 (texture bleed 방지)
- [ ] 파일명 컨벤션 준수 (`<category>_<id>.png`)
- [ ] 데이터 파일의 `color` 필드 PNG 색과 매칭 또는 무시 결정
- [ ] BootScene에서 image / spritesheet 등록
- [ ] Enemy.js / Hero.js 등에서 `setTexture(key)` 또는 `play(animKey)` 사용
- [ ] 빌드 후 dist/assets 크기 확인 (목표 < 5MB)
- [ ] 모바일 실기기에서 텍스처 로딩 속도 확인

---

**문서 버전**: 1.0 (2026-05-07, 사이클 1~39 / 도감 12 카테고리 635 항목 기준)
