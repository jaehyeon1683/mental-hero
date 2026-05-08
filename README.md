# 멘탈용사 키우기 (mental-hero)

> 자신감 제로인 겁쟁이 용사를 탭으로 다독이며 마왕까지 키우는 클리커 RPG.

## 장르
모바일 세로형 클리커 / 방치형 RPG (앱인토스 WebView 대상).

## 핵심 차별점 — 멘탈 게이지
HP는 물리적 체력, 멘탈은 심리적 의지.
- HP 0 → 기절 (일시 정지, 회복)
- 멘탈 0 → 도망 (스테이지 강제 후퇴)
- 두 게이지 동시 관리 = 코어 전략

## 사용 스택
- **Vite 5** + ES Modules
- **Phaser.js 3.80**
- 서버/백엔드 없음 (LocalStorage 기반 저장)
- 가로형 화면 미지원 (모바일 세로 390×844 전용)

## 실행 방법
```bash
npm install
npm run dev      # http://localhost:5173
```

## 빌드 방법
```bash
npm run build    # dist/ 생성
npm run preview  # 빌드 결과물 미리보기
```

## 주요 기능
- 탭 기반 클리커 전투 + 멘탈 게이지 시스템
- 영웅 9종 (`rookie` ~ `true_hero`) — 환생/스테이지 도달 해금
- 보스 20종 (Ch1~20) — 4프레임 시트 (intro/idle/attack/death)
- 적 90+ 종 (15 챕터 × 6마리) — 시트 sprite + flipX 정렬
- 동료 36종 (DPS/TANK/HEAL/MENTAL) + 펫 73종
- 강화 시스템: 무기 카탈로그 45종 / 장비 109종 / 신물 50종 / 룬 60종
- 환생(프레스티지) / 일일 보스 / 가챠 / 도전과제 / 코스튬 / 도감
- 챕터 1~20 PNG 배경 + sprite 그림자 + 등장 연출 FX

## 자산
- `public/assets/` — 다운스케일된 게임용 PNG (BootScene 로드 대상)
- `raw_assets/` — 원본 PNG (152장, 향후 재가공 시 사용)
- 자세한 매핑은 `raw_assets/ASSET_MAPPING_REPORT.md` 참고
- 모든 PNG는 ChatGPT/DALL·E 생성 (커스텀, 임시 에셋 — 라이선스 정리 후 정식 사용 권장)

## 데이터
모든 게임 수치는 `data/*.json`에 분리:
- `heroes`, `enemies`, `bosses`, `companions`, `pets`
- `weapon-catalog`, `equipment`, `artifacts`, `runes`
- `stages`, `dungeons`, `seasons`, `gacha`, `shop`, `tower`
- `mental-config`, `dialogues`, `story`, `missions`, `achievements`

## 저장 키
- `localStorage`: `mental-hero:save:v1` (단일 키)
- 진행 자동 저장 (5초마다)

## 문서
- [`docs/HANDOFF.md`](docs/HANDOFF.md) — 프로젝트 인수 안내
- [`docs/PLAYTEST.md`](docs/PLAYTEST.md) — 테스트 체크리스트
- [`ASSET_PROMPTS.md`](ASSET_PROMPTS.md) — 에셋 생성 프롬프트 가이드
- [`CLAUDE.md`](CLAUDE.md) — 개발 컨텍스트 (이벤트 버스 / 아키텍처)
- [`ROUND_LOG.md`](ROUND_LOG.md) — 강화 루프 라운드 로그

## 라이선스
미정 (사내 프로젝트). 정식 출시 전 자산/코드 라이선스 명시 예정.
