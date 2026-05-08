# 멘탈용사 — 플레이테스트 체크리스트

## 1. 테스트 방법

### 로컬 dev
```bash
npm install
npm run dev      # http://localhost:5173 자동 열림 또는 다른 포트
```
브라우저 DevTools(F12) **Console**과 **Network** 탭 항상 열어둘 것.

### 빌드 결과물
```bash
npm run build
npm run preview  # http://localhost:4173
```

### 모바일 실기기
같은 네트워크의 PC에서 `npm run dev` 실행 후, 모바일 브라우저로 표시되는 IP:5173 접속.

## 2. 정상 동작 체크리스트

### 시작
- [ ] BootScene 진입 후 자동으로 TitleScene으로 전환
- [ ] 콘솔에 `loaderror` 없음
- [ ] 데이터 JSON 30+ 정상 로드 (`이번 cache: heroes, enemies, ...` 등)

### 타이틀 → 전투
- [ ] "시작" 버튼 탭 → BattleScene 진입
- [ ] 영웅 sprite 표시 (placeholder 사각형 X)
- [ ] 첫 적 spawn (우측에서 Back.easeOut으로 슬라이드 인)
- [ ] HUD: HP / 멘탈 / 골드 / 스테이지 / 챕터

### 탭 / 공격
- [ ] 적 또는 빈 공간 탭 → 영웅 검 휘두르기 anim
- [ ] 영웅 16px forward dash (60ms 왕복)
- [ ] 카메라 살짝 흔들림
- [ ] 데미지 팝업 위로 떠오름 (crit 시 28px 황금)
- [ ] 적 hit flash + scale punch (1.12x → 1.0x)

### 적 처치 / 챕터 진행
- [ ] 적 처치 시 `fx_dust_kill` (먼지) sprite 재생
- [ ] 다음 적 자동 spawn (450ms 후)
- [ ] 10스테이지마다 보스 등장
  - [ ] 어두운 빨강 flash (380ms) + shake (220ms) + 1.3x 줌인
  - [ ] `fx_boss_banner` sprite 표시
  - [ ] 보스 좌측 향해 flipX
  - [ ] introLine 텍스트 (말풍선)
- [ ] 보스 처치 시 `fx_sparkle_burst` + 카메라 flash + shake 강하게
- [ ] 챕터 변경 시 `fx_chapter_banner` + 배경 PNG 자동 swap

### 멘탈 시스템
- [ ] 적 공격 받으면 멘탈 감소
- [ ] 멘탈 tier 변화 시 영웅 sprite anim 전환 (idle ↔ fear)
- [ ] 멘탈 0 → 도망 (영웅 좌측 슬라이드, 스테이지 후퇴)
- [ ] 격려 버튼 탭 → 멘탈 회복

### 동료 / 펫
- [ ] 동료 영입 후 좌측 하단 슬롯에 sprite 표시 (50px 간격, 7명 줄바꿈)
- [ ] 동료 자동 DPS 발동 시 pulse + attack anim
- [ ] 펫 활성화 시 영웅 좌상에 PNG sprite 부유
- [ ] 펫 탭 (48×48 hit) → PetScene 열림

### 레벨업 / 환생
- [ ] 영웅 레벨업 시 `fx_levelup_beam` (황금 빔)
- [ ] 환생 후 selected hero 유지

### 저장
- [ ] 5초마다 `localStorage` 자동 저장
- [ ] 새로고침 후 진행 유지
- [ ] DevTools Application → LocalStorage에서 `mental-hero:save:v1` 확인

## 3. 모바일 테스트 체크리스트

### 화면 / 레이아웃
- [ ] 390×844 비율에서 UI 잘리지 않음
- [ ] HUD 상단 (y < 110)이 노치와 겹치지 않음
- [ ] 하단 스킬 버튼 (y > 764)이 홈바와 겹치지 않음
- [ ] 펫 hit 영역(48×48)이 영웅 탭과 분리됨

### 터치
- [ ] 탭 정확하게 감지 (300ms 딜레이 X)
- [ ] 멀티터치 시 충돌 없음
- [ ] 화면 밖 드래그 시 stuck 없음
- [ ] 모든 인터랙티브 버튼 44×44 이상

### 성능
- [ ] 평균 60fps (낮은 사양에서 30fps 이상)
- [ ] 적/보스 spawn 시 끊김 없음
- [ ] 애니메이션 부드러움
- [ ] 10분 플레이 후 메모리 누수 없음 (Chrome DevTools Memory)

### 오디오
- [ ] iOS Safari에서 첫 탭 후 사운드 재생 (AudioContext resume)
- [ ] 사운드 On/Off 토글 동작
- [ ] 탭 비활성 시 BGM 일시정지 (현재 SE만 — 추후 BGM 추가 시)

## 4. 앱인토스 적용 전 확인 항목

### SDK 통합 (현재 미적용 — P0 작업)
- [ ] `getUserKeyForGame` 호출 + undefined 폴백
- [ ] Mock 모드 ↔ 실환경 분기
- [ ] `grantPromotionRewardForGame` 에러코드 6종 핸들링 (4100/4109/4110/4112/4114/4116)
- [ ] `TEST_` 프로모션 코드 프로덕션에서 제거
- [ ] 광고 SDK `isSupported()` 사전 체크
- [ ] 보상형 광고 `userEarnedReward` 콜백에서만 보상 지급
- [ ] Safe Area 적용 (노치/홈바)

### 디버그 잔존
- [ ] `console.log`/`console.debug`/`debugger` 0건
- [ ] `TODO`/`FIXME`/`HACK` 0건
- [ ] 더미 텍스트("테스트", "Coming Soon", "준비 중") 0건
- [ ] localhost / 127.0.0.1 0건
- [ ] 시크릿 키 클라이언트 노출 0건

### 법적 / 정책
- [ ] 가챠 확률표 UI 공개 (data/gacha.json `rates` 표시)
- [ ] 프로모션 보상 고정형 (Deterministic) 확인
- [ ] 1인당 프로모션 총액 5,000포인트 이내
- [ ] 자산 라이선스 정리

### 빌드 / 성능 (앱인토스 심사 기준)
- [ ] `npm run build` 에러 0건
- [ ] 번들 사이즈 33MB 이하 ✅ (현재 32MB)
- [ ] 초기 로딩 5초 미만 (목표 2초)
- [ ] 첫 프레임 10초 미만 (목표 3초)
- [ ] 런타임 메모리 300MB 미만 (목표 150MB)
- [ ] 평균 FPS 20 이상 (목표 50)

## 5. 알려진 이슈 (재현 가능한 것만)
- `data/enemy-sprite-map.json` 일부 챕터에서 적 ID와 시트 시각 불일치
- `data/*-icon-map.json` 자동 매핑이라 시각 검증 후 보정 필요
- 영웅 1장이 Photoroom 미처리 (`raw_assets/`에 1536×1024로 출력된 1장)
- BattleScene에 인스턴스화된 시스템 22종 — 첫 진입 시간이 약간 길 수 있음

## 6. 빠른 디버그 팁
- `localStorage.removeItem('mental-hero:save:v1')` 후 새로고침 → 깔끔한 신규 게임
- BattleScene에 BUG 시: `BootScene` 까지 도달했는지 콘솔 확인
- sprite 안 보임: Network 탭에서 `assets/<category>/<file>.png` 200 OK 확인
