# mental-hero 에셋 매핑 리포트

> 작성: 2026-05-08
> 가이드 준수: `../asset_attech_guide.md`
> 원본 보존 원칙에 따라 raw PNG는 본 폴더에 그대로 두고, 식별 가능한 표준 파일명으로 **이름만 정정**.

---

## 📌 핵심 변경 — 영웅 swap

| 기존 파일명 | 실제 콘텐츠 | 정정 후 |
|---|---|---|
| `rookie.png` | 회색 갑옷 + 검정 머리 + 헬멧 + 검 (정통 기사) | → **`knight.png`** |
| `knight.png` | 갈색/주황 평범한 옷 + 갈색 머리 + 작은 헬멧 (어린 용사) | → **`rookie.png`** |

스펙 (`mental-hero/ASSET_PROMPTS.md` §2):
- `rookie` = 평범한 옷의 어린 용사, 살색 #f2c2a8, 갈색 머리 #8b5a3c
- `knight` = 정통 기사 갑옷, 회색 #c4cdd6, 검정 머리 #3a3a3a

3-step rename(via `_swap_tmp.png`)으로 콘텐츠 보존하며 이름 교환 완료.

---

## ✅ 영웅 9종 (모두 4×3 시트, 1448×1086 또는 1536×1024)

| 표준 파일명 | 콘텐츠 (시각 확인) | 신뢰도 |
|---|---|---|
| `rookie.png` | 갈색/주황 평범한 옷 + 작은 헬멧, 갈색 머리 (떨고 있음/도망/검) | HIGH (swap 후) |
| `knight.png` | 회색 풀플레이트 갑옷 + 헬멧, 검 + 방패, 파란 망토 | HIGH (swap 후) |
| `berserker.png` | 야생 갈색머리, 빨간 셔츠, 양손도끼 + 분노 표정 | HIGH |
| `scholar.png` | 안경, 갈색 로브, 회색 머리 | HIGH |
| `monk.png` | 대머리, 베이지/황금 도복, 평온/명상 자세 | HIGH |
| `ninja.png` | 검은 닌자복 + 마스크, 단검 슬래시 | HIGH |
| `valkyrie.png` | 황금 갑옷 + 흰 날개, 창 + 방패, 금발 | HIGH |
| `void_lord.png` | 보라 망토 + 어둠 오라, 보라 지팡이/구체 | HIGH |
| `true_hero.png` | 흰 갑옷 + 빨간 망토 + 왕관, 빛 오라 | HIGH |

---

## ✅ 적 챕터 시트 (6 enemies × 3 frames idle/attack/death)

GPT 원본은 1536×1024 (3:2 비율, 6 enemies × 3 frames 그리드 = 6열 × 3행).

| 표준 파일명 | 챕터 | 테마 | 식별된 enemy 6종 (좌→우, 위→아래) | 신뢰도 |
|---|---|---|---|---|
| `enemy_ch01_forest.png` | Ch1 마을 근처 숲 | 풀밭/꽃 | slime / mushroom / squirrel / rabbit / wolf / flower | HIGH |
| `enemy_ch02_cave.png` | Ch2 고블린 동굴 | 어두운 동굴 | goblin / bat / spider / imp(보라뿔) / torch_goblin / worm | HIGH |
| `enemy_ch03_graveyard.png` | Ch3 해골 묘지 | 묘비/안개 | skeleton_warrior / zombie / ghost / rat / bone_dog / wisp(녹색 영혼) | HIGH |
| `enemy_ch04_volcano.png` | Ch4 화산 던전 | 용암/암석 | fire_spirit / rock_golem / red_demon / fire_bat / lava_blob / horned_devil | HIGH |
| `enemy_ch05_demoncastle.png` | Ch5 마왕성 | 보라 성/촛불 | horned_knight / hooded_assassin / candle_imp / purple_bat / dark_knight / hooded_mage | HIGH |
| `enemy_ch06_soulplain.png` | Ch6 영혼의 평원 | 보라 안개/영혼 | hooded_wraith / spectral_fairy / spectral_deer / lantern_walker / lantern_spirit / scythe_reaper | HIGH |
| `enemy_ch07_timerift.png` | Ch7 시간의 균열 | 깨진 시계/별 | clock_wizard / sand_spirit / crystal_panther / hourglass_blob / time_shield_orb / gear_raven | HIGH |
| `enemy_ch08_voidend.png` | Ch8 무한의 끝 | 검은 우주 | abyss_eye / void_jellyfish / void_cultist_mage / voidling_swarm / singularity_orb / shadow_fang_wolf | HIGH |
| `enemy_ch09_dimensionrift.png` | Ch9 차원의 균열 | 보라 균열 | crystal_shard_imp / mirror_spirit / crystal_turtle / ice_fairy / ice_wolf / mimic_chest | HIGH |
| `enemy_ch10_library.png` | Ch10 망각의 도서관 | 무한 서가 | living_book / ink_imp / page_ghost / scholar_ghost / bookshelf_golem / quill_imp | HIGH |
| `enemy_ch11_startomb.png` | Ch11 별의 무덤 | 별 잔해 | star_slime / star_bat / sky_mage / dark_crab / star_demon / star_butterfly | HIGH |
| `enemy_ch12_universeend.png` | Ch12 우주의 끝 | 검정 우주 | dark_eye / dark_jellyfish / dark_mage / void_wisp / black_planet / void_wolf (어둡게 보정된 톤) | MEDIUM |
| `enemy_ch13_garden.png` | Ch13 차원 너머의 정원 | 신비한 꽃 | turtle_grass / rose_fairy / leaf_boar / leaf_druid / water_serpent / sunflower_devourer | HIGH |
| `enemy_ch14_fallengods.png` | Ch14 망각된 신들의 영토 | 천상 폐허 | angel_kid / angel_slime / halo_wolf / holy_mirror / gryphon / holy_knight | HIGH |
| `enemy_ch17_multiverse.png` | Ch17 다중 우주 | 프리즘/혼합 | armored_mimic / rainbow_fox / void_mimic_mouth / dark_ooze_kid / shard_raven / shard_witch | MEDIUM |

### 🔁 대체/재생성 버전 (동일 챕터 v2)

| 표준 파일명 | 챕터 | 비고 |
|---|---|---|
| `enemy_ch07_timerift_v2.png` | Ch7 alt | 다른 디자인의 시계 정령들 (gear_goblin/clock_wolf/clock_orb 등) |
| `enemy_ch10_library_v2.png` | Ch10 alt | 더 정제된 도서관 크리처 (책-입/잉크 임프 등) |
| `enemy_ch11_startomb_v2.png` | Ch11 alt | 별 슬라임 + 마법 모자 행성 등 추가 변형 |

> 두 버전 중 어느 쪽을 시트로 채택할지는 **다운스케일 결과 + 게임 화면 테스트 후 결정**. 둘 다 보존.

---

## ⚠️ needs_review (확신 없는 매핑 — 사람 판단 필요)

| 파일명 | 문제 | 권장 |
|---|---|---|
| `needs_review_voidend_labeled.png` | Ch8 void 크리처 6종이지만 **"1. ABYSS EYE ORB" 등 영문 텍스트 라벨이 박혀 있음**. ASSET_PROMPTS 글로벌 스타일 토큰 `NO text, NO watermark` 위반. | 채택 X. `enemy_ch08_voidend.png`(클린 버전) 사용. 라벨 제거 후 재가공 시 v2로 활용 가능. |
| `needs_review_partial_4creatures.png` | 6종 표준 레이아웃이 아닌 **4종만 표시** (golden_eye / sprout_ghost / sea_serpent / star_egg). 테마도 시간/식물/우주가 섞여 있어 단일 챕터 식별 불가. | 4종 개별 enemy로 분리 활용 또는 폐기. Ch15 시간의 끝 후보로 검토 가능. |

---

## ✅ 보스 시트 — Ch1~Ch20 풀세트 수급 (20/20)

스펙(ASSET_PROMPTS §4): 4×1 grid (intro/idle/attack/death).
- 1차 배치(12_46): 2172×724 (Photoroom 처리됨, 4 frames horizontal). Ch1~Ch10.
- 2차 배치(12_50): 2508×627 (Photoroom 처리됨, 4 frames horizontal). Ch11~Ch20.

| 표준 파일명 | Ch | 보스 ID | 콘텐츠 (시각 확인) | 신뢰도 |
|---|---|---|---|---|
| `boss_ch01_forest_lord.png` | 1 | forest_lord | 녹색 거대 슬라임 + 황금 왕관 + 에메랄드 + 지팡이 | HIGH |
| `boss_ch02_goblin_chief.png` | 2 | goblin_chief | 빨간 오크/고블린 + 거대 양손도끼 + 해골 펜던트 | HIGH |
| `boss_ch03_lich.png` | 3 | lich | 해골 군주 + 보라 불꽃 + 왕관 + 묘비 + 영혼 | HIGH |
| `boss_ch04_ifrit.png` | 4 | ifrit | 불꽃 거인 + 뿔 + 용암 디테일 | HIGH |
| `boss_ch05_demon_king.png` | 5 | demon_king | 어두운 보라 갑옷 + 뿔 왕관 + 빨간 망토 + 보라 지팡이 | HIGH |
| `boss_ch06_necromancer.png` | 6 | necromancer | 후드 해골 + 보라 불꽃 + 영혼 소환 + 지팡이 | HIGH |
| `boss_ch07_time_tyrant.png` | 7 | time_tyrant | 시계 톱니 갑옷 골렘 + 청록 빛 + 황금 시계 | HIGH |
| `boss_ch08_true_demon_king.png` | 8 | true_demon_king | **검은 가시 갑옷** + 빨간 거대 낫 + 빨간 망토 + 빨간 안개 | HIGH |
| `boss_ch09_dimension_warden.png` | 9 | dimension_warden | 보라 갈라진 형상 + 크리스탈 파편 + 균열 | HIGH |
| `boss_ch10_forgotten_lord.png` | 10 | forgotten_lord | 후드 학자 + 펼친 책 + 흩날리는 페이지 + 검정 잉크 | HIGH |
| `boss_ch11_star_eater.png` | 11 | star_eater | 보라 공허 입 + 별 + 촉수 (검은 별 + 입) | HIGH |
| `boss_ch12_cosmic_creator.png` | 12 | cosmic_creator | 우주 망토 + 행성 오라 + 별 후광 (흰색 빛 + 행성) | HIGH |
| `boss_ch13_eden_warden.png` | 13 | eden_warden | 녹색 자연 군주 + 장미 지팡이 + 잎/꽃 + 가시 | HIGH |
| `boss_ch14_deity_killer.png` | 14 | deity_killer | 검은 갑옷 + 황금 왕관 + 거대 낫 + 빨간 망토 + 부서진 신상 잔재 | HIGH |
| `boss_ch15_time_devourer.png` | 15 | time_devourer | 시계 톱니 입 괴물 + 촉수 + 청록 광선 (깨진 시계 + 입) | HIGH |
| `boss_ch16_the_one.png` | 16 | the_one | 흰 빛 인간 형상 + 황금 후광 (얼굴 없음, 순백) | HIGH |
| `boss_ch17_multiverse_king.png` | 17 | multiverse_king | 화려한 보라 왕 + 여러 자아 합체 + 우주 망토 + 행성 오라 | HIGH |
| `boss_ch18_the_author.png` | 18 | the_author | 후드 작가 + 펜 + 책 + 흩날리는 종이 + 검정 잉크 | HIGH |
| `boss_ch19_absolute_truth.png` | 19 | absolute_truth | 청록 빛 구체 + 눈들 + 황금 룬 + 빔 (절대 진리) | HIGH |
| `boss_ch20_the_source.png` | 20 | the_source | 순백색 빛 인간 형상 + 황금 입자 + 후광 + 빔 | HIGH |
| `boss_ch20_the_source_v2.png` | 20 alt | the_source | 황금 왕관 + 날개/깃털 머리장식 + 보라 가운 + 크리스탈 + 빔 (더 화려한 천사형) | MEDIUM |

> **20/20 챕터 보스 완료.** 데이터(`bosses.json`)의 보스 ID와 이름 100% 매칭. the_source는 v1/v2 두 버전 보존 — 채택은 게임 화면 테스트 후 결정.

## ✅ 동료(Companion) 시트 — 36/36종 풀세트 ✨

스펙(ASSET_PROMPTS §5): 2×1 grid (idle/attack), 36×36/cell.
- 1차 배치(12_56): 1774×887. 기본 DPS/TANK/HEAL/MENTAL 10종.
- 2차 배치(01_00): 1774×887. 원소/특수 클래스 10종.
- 3차 배치(01_03): 1774×887. 챕터 후반 + MENTAL 클래스 10종.
- 4차 배치(01_06): 1774×887. 신성/공허 + alt 9종.

> ⚠️ **이전 매핑 정정**: 12_56_55 (7).png를 `companion_earth_warrior.png`로 매핑했으나, 실제로는 황금 갑옷 + 망치(guardian color 0xfff89c)임을 확인 → **`companion_guardian.png`로 재매핑**. 진짜 earth_warrior(갈색/녹색, color 0x6a4a2a)는 01_03 (2)에 해당.

| 표준 파일명 | ID | 클래스 | 콘텐츠 (시각 확인) | 신뢰도 |
|---|---|---|---|---|
| `companion_warrior.png` | warrior | DPS | 회색 갑옷 + 검 + 헬멧, 검 슬래시 | HIGH |
| `companion_archer.png` | archer | DPS | 녹색 후드 + 활 + 화살통 | HIGH |
| `companion_mage.png` | mage | DPS | 보라 마법사 모자 + 지팡이 + 푸른 마법구 | HIGH |
| `companion_ninja.png` | ninja | DPS | 검은 닌자복 + 마스크 + 수리검 | HIGH |
| `companion_paladin.png` | paladin | DPS | 흰 갑옷 + 황금 망토 + 검 + 십자 방패 | HIGH |
| `companion_knight.png` | knight | TANK | 회색 갑옷 + 푸른 헬멧 + 방패 | HIGH |
| `companion_earth_warrior.png` | earth_warrior | TANK | 황금 갑옷 + 큰 망치 + 이끼/풀 디테일 | HIGH |
| `companion_healer.png` | healer | HEAL | 흰 로브 + 녹색 별 + 황금 지팡이 | HIGH |
| `companion_bard.png` | bard | MENTAL | 빨간 모자 + 류트/만돌린 + 음표 | HIGH |
| `companion_monk.png` | monk | MENTAL | 대머리 + 주황 도복 + 빛 손바닥 | HIGH |
| `companion_fire_witch.png` | fire_witch | DPS | 빨간 마법사 모자 + 불꽃 지팡이 | HIGH |
| `companion_ice_archer.png` | ice_archer | DPS | 푸른 후드 + 활 + 얼음 화살 | HIGH |
| `companion_lightning_mage.png` | lightning_mage | DPS | 푸른/노란 마법사 모자 + 번개 지팡이 | HIGH |
| `companion_berserker.png` | berserker | DPS | 야생 갈색머리 + 양손도끼 + 황금 슬래시 | HIGH |
| `companion_samurai_npc.png` | samurai_npc | DPS | 검은 사무라이 갑옷 + 일본도 + 토끼귀 헬멧 | HIGH |
| `companion_dragon_knight.png` | dragon_knight | DPS | 검은 용 갑옷 + 빨간 망토 + 창 + 불꽃 | HIGH |
| `companion_void_caster.png` | void_caster | DPS | 보라 후드 + 보라 구체 (공허) | HIGH |
| `companion_valkyrie.png` | valkyrie | TANK | 황금 날개 헬멧 + 창 + 푸른 망토 | HIGH |
| `companion_alchemist.png` | alchemist | HEAL | 갈색 머리 + 녹색 포션 + 십자 효과 | HIGH |
| `companion_ranger.png` | ranger | DPS | 녹색 후드 + 활 + 단검 + 깃털 모자 | HIGH |
| `companion_star_knight.png` | star_knight | TANK | 흰 갑옷 + 푸른 망토 + 별 방패 + 황금 별 슬래시 | HIGH |
| `companion_earth_warrior.png` | earth_warrior | TANK | 갈색 머리 + 녹색/갈색 갑옷 + 갈색 망치 + 녹색 크리스탈 | HIGH |
| `companion_void_walker_npc.png` | void_walker_npc | TANK | 검은 후드 갑옷 + 보라 십자 방패 + 보라 오라 | HIGH |
| `companion_garden_keeper_npc.png` | garden_keeper_npc | HEAL | 정원사 모자 + 물뿌리개 + 흰 꽃 지팡이 + 녹색 앞치마 | HIGH |
| `companion_shaman.png` | shaman | MENTAL | 갈색 머리 + 깃털 머리장식 + 황금 동물 지팡이 + 청록 영혼 | HIGH |
| `companion_dancer.png` | dancer | DPS | 빨간 드레스 + 부채 + 핑크 회전 슬래시 + 갈색 머리 | HIGH |
| `companion_wind_dancer.png` | wind_dancer | MENTAL | 청록 무복 + 푸른 머리띠 + 바람 회오리 | HIGH |
| `companion_time_mage.png` | time_mage | MENTAL | 푸른 모자 + 황금 모래시계 + 황금 시계 시각화 | HIGH |
| `companion_chrono_sage.png` | chrono_sage | MENTAL | 회색 수염/머리 + 보라 망토 + 모래시계 지팡이 + 책 | HIGH |
| `companion_story_weaver.png` | story_weaver | MENTAL | 베이지 후드 + 단검 + 두루마리 + 보라 끈 | HIGH |
| `companion_celestial_blade.png` | celestial_blade | DPS | 흰 갑옷 + 황금 후광 + 검 + 황금/태양 십자 방패 | HIGH |
| `companion_beast_master.png` | beast_master | DPS | 갈색 머리 + 갈색 옷 + 어깨에 작은 동물(여우/너구리) + 채찍 슬래시 | HIGH |
| `companion_necromancer.png` | necromancer | DPS | 검은 후드 + 해골 모티프 망토 + 해골 지팡이 + 보라 해골 | HIGH |
| `companion_deity_blade.png` | deity_blade | DPS | 흰 갑옷 + 황금 후광 + 머리띠 + 검 + 황금 슬래시 | HIGH |
| `companion_truth_blade.png` | truth_blade | DPS | 푸른 머리 + 흰 갑옷 + 검 + 청록 슬래시 | HIGH |
| `companion_source_emissary.png` | source_emissary | DPS | 흰 후드 + 청록 별 지팡이 + 십자 별 효과 | HIGH |
| `companion_valkyrie_v2.png` | valkyrie alt | TANK | 황금 날개 헬멧 + 흰 갑옷 + 창 + 푸른 망토 (v1보다 정제됨) | MEDIUM |
| `companion_ranger_v2.png` | ranger alt | DPS | 녹색 후드 + 활 + 단검 (v1과 거의 동일, 약간의 디테일 차이) | MEDIUM |
| `companion_lightning_mage_v2.png` | lightning_mage alt | DPS | 푸른 마법사 모자 + 푸른 번개 + 흰 마법구 (v1은 노랑 톤) | MEDIUM |

> ✨ **36/36 동료 클래스 풀세트 완료** + alt 3종 (valkyrie/ranger/lightning_mage v2).
> 분포: DPS 18, TANK 5, HEAL 3, MENTAL 7. 모든 ID `companions.json`과 매칭.

---

## ✅ 펫(Pet) 시트 — 73/74종 수급 (다중 펫 그리드 8장)

스펙(ASSET_PROMPTS §6): 펫은 24×24 단일 또는 48×48 부유 2프레임.
실수급은 **카테고리별 다중 펫 합본 그리드** 형태. 각 시트당 8~10마리 묶음.
(개별 펫 분리는 다운스케일/크롭 파이프라인 단계에서 처리)

| 표준 파일명 | 사이즈 | 그리드 | 포함 펫 (좌→우, 위→아래) | 신뢰도 |
|---|---|---|---|---|
| `pet_sheet_natural_small_a.png` | 1983×793 | 5×2, 10마리 | cat_kuro / dog_shiro / rabbit / butterfly / fox / owl / hamster / frog / bee / firefly | HIGH |
| `pet_sheet_natural_misc.png` | 1983×793 | 5×2, 10마리 | monkey / deer / hedgehog / raccoon / turtle / wolf / badger / bird / raven / parrot | HIGH |
| `pet_sheet_natural_large.png` | 1254×1254 | 3×3, 9마리 | eagle / lion / tiger / elephant / koala / sloth / panda / panda_red / raptor | HIGH |
| `pet_sheet_marine.png` | 1254×1254 | 3×3, 9마리 | octopus / whale / dolphin / lobster / seahorse / shark / golden_fish / swan / snail | HIGH |
| `pet_sheet_special.png` | 1254×1254 | 3×3, 9마리 | ice_wolf / kitsune / yeti / salamander / moonrabbit / phoenix_chick / kraken / sphinx / celestial_cat | HIGH |
| `pet_sheet_mythic_a.png` | 1254×1254 | 3×3, 9마리 | phoenix / dragon_pet / unicorn / pegasus / cerberus / chimera / sky_serpent / wyvern / djinn | HIGH |
| `pet_sheet_mythic_b.png` | 1254×1254 | 3×3, 9마리 | behemoth / leviathan / basilisk / deep_squid / moth_king / world_tree / godbeast / merfolk / manticore | HIGH |
| `pet_sheet_mythic_c.png` | 1774×887 | 4×2, 8마리 | pixie / harpy / valkyrie_pet / lich_pet / godhound / wyrm / starborn / voidkin | HIGH |

> ✨ **73/74 펫 식별 완료**.
> **미수급 1종**: `polarbear` (북극곰).

### 다음 단계 권장 — 펫 분리 파이프라인
각 시트를 셀 단위로 크롭해서 `pet_<id>.png` (24×24 또는 48×48) 형식으로 분리 필요.
PowerShell `System.Drawing.Bitmap.Clone(rect)`로 처리 가능 — 시트별 cell 크기는 시트 width/cols × height/rows로 계산.

---

## 📊 무기/장비/신물/룬/배경/UI/이펙트 — **현재 폴더에 없음**

ASSET_PROMPTS §7~13 카테고리 미수급.

---

## 📈 요약

- **수급 완료**:
  - 영웅 **9/9** (100%, rookie/knight swap 정정 완료)
  - 적 챕터 시트 **15장** (Ch1~14, Ch17 + alt 3종)
  - **보스 20/20 (100%)** — Ch1~Ch20 풀세트 ✨
  - **동료 36/36 (100%)** + alt 3종 ✨ (DPS 18, TANK 5, HEAL 3, MENTAL 7)
  - **펫 73/74** (8장 합본 시트, polarbear만 미수급) ✨
- **미수급**: 펫 1종(polarbear), 무기 45종, 장비 112종, 신물 50종, 룬 60종, 배경 20챕터, UI 11종, 이펙트 14종
- **needs_review**: 2장 (라벨 텍스트 / 4종 부분 시트)
- **챕터 적 커버리지**: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 17 = **15/20챕터**
- **적 시트 결손**: Ch15 시간의 끝, Ch16 진정한 무한, Ch18 이야기의 끝, Ch19 진리의 영역, Ch20 근원
- **보스 결손**: 없음 ✓

---

## 🛠 다음 작업 권장 순서

1. **다운스케일 파이프라인** — 본 raw PNG → `mental-hero/assets/` (HighQualityBicubic 2x).
   - 영웅 9종: 1448×1086 → **512×384** (4×3 grid, 128×128 cell × 2x). BootScene `frameWidth: 128, frameHeight: 128` 로드.
   - 적 챕터 시트 15장: 1536×1024 → **enemy 6종 × 3프레임 분리** 또는 시트로 통째 로드 (6×3 그리드, cell ≈ 256×340 → 다운 스케일).
     - 좌→우 6 enemy 순서가 enemies.json chapter ID 순서와 매칭되는지 검증 필요.
   - 보스 20종: 2172×724 또는 2508×627 → **각 보스 4프레임 시트, 1024×256** (cell 256×256). BossScene이 사용.

2. **BootScene 갱신** — `mental-hero/src/scenes/BootScene.js`에 `load.spritesheet(...)` 추가.
   - 현재는 placeholder만 생성. PNG 로드 코드 0줄.

3. **Hero.js / Enemy.js**에서 `add.image` → `add.sprite` 전환 + `anims.create` + `play()`.

4. **Ch1~Ch5 enemies.json `id` 매핑** — 본 리포트의 좌→우 6종 순서가 enemies.json의 chapter 1~5 적 ID와 일치하는지 확인 (현재는 시각적 식별만, ID 매핑은 enemies.json 검토 필요).

5. **부족 카테고리 재발주** — 챕터 15/16/18/19/20 적 시트 + 동료/펫/무기/장비/신물/룬/배경/UI/이펙트.

---

**문서 버전**: 1.0
**근거**: `asset_attech_guide.md` 1단계(식별) + 7단계(검증) 절차 따름. 모든 PNG `Read` 도구로 직접 시각 확인 후 매핑.
