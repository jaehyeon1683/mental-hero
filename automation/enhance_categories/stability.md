# 🐛 버그/안정성 강화 라운드

이번 라운드에서는 코드 안정성을 높입니다.

## 분석 대상
1. **null/undefined 위험**
   - 모든 프로퍼티 접근부에 안전장치 (Optional chaining 활용)
   - `cache.json.get(...)` 결과 사용 전 null 체크
2. **이벤트/타이머 누수**
   - 등록된 EventBus 리스너가 씬 종료 시 모두 off되는지
   - `time.addEvent` 가 shutdown에서 remove되는지
   - `tweens.add` 참조가 정리되는지
3. **큰 숫자 안정성**
   - 후반 골드/데미지가 Infinity/NaN으로 가지 않는지
   - `BigNumber.format`이 음수/Infinity 처리하는지
4. **저장 안정성**
   - `SaveManager.load()` 가 손상된 JSON 처리하는지
   - 새 필드 추가 시 마이그레이션 (이미 _merge 패턴 있음 — 확인)
5. **메모리**
   - `update()` 내 `new` 키워드 사용 금지
   - DamagePopup이 풀링되는지 (이미 됨 — 확인)

## 자동 점검 패턴
```bash
# update 내 new 검색
grep -nE "new\s+(Phaser|[A-Z])" src/**/*.js | grep -i "update"

# off 짝 누락 확인 (대략적)
grep -c "EventBus.on(" src/**/*.js
grep -c "EventBus.off\|this._offs" src/**/*.js

# console.log 잔존 검색
grep -rn "console\.log" src/

# 매직 넘버 (코드 내 직접 숫자) 검색
grep -nE "= [0-9]{3,}" src/systems/*.js
```

## 수행 규칙
- 기능 변경 없이 안전장치만 추가
- Optional chaining (`?.`), nullish coalescing (`??`) 적극 활용
- try-catch는 외부 의존성 (localStorage, fetch, JSON.parse) 호출부에만
- `console.error`는 유지, `console.log`는 제거
- 수정 후 반드시 `npm run build` 통과 확인

## 검증
- 빌드 성공
- 새로 깨진 import/export 없음
- 기존 게임플레이 시나리오에 변화 없음 (수치 동일, 동작 동일)
