#!/bin/bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LOG_DIR="$PROJECT_DIR/logs"
ROUND_LOG="$PROJECT_DIR/ROUND_LOG.md"
STOP_FILE="$PROJECT_DIR/STOP"

source "$(dirname "$0")/config.sh"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()     { echo -e "${BLUE}[$(date '+%H:%M:%S')]${NC} $1"; }
success() { echo -e "${GREEN}✅ $1${NC}"; }
warn()    { echo -e "${YELLOW}⚠️  $1${NC}"; }
fail()    { echo -e "${RED}❌ $1${NC}"; }

CATEGORIES=("balance" "content" "polish" "stability")
CATEGORY_NAMES=("밸런싱" "콘텐츠 추가" "폴리시/UX" "버그/안정성")
CATEGORY_EMOJIS=("🎮" "📦" "✨" "🐛")

get_current_round() {
  if [[ -f "$ROUND_LOG" ]]; then
    grep -c "^## Round" "$ROUND_LOG" 2>/dev/null || echo 0
  else
    echo 0
  fi
}

check_stop() {
  if [[ -f "$STOP_FILE" ]]; then
    log "🛑 STOP 파일 감지 — 중단합니다. (마지막 라운드: $1)"
    log "재개: rm $STOP_FILE && bash $0"
    rm "$STOP_FILE"
    exit 0
  fi
}

run_round() {
  local round_num=$1
  local cat_index=$(( (round_num - 1) % 4 ))
  local category="${CATEGORIES[$cat_index]}"
  local cat_name="${CATEGORY_NAMES[$cat_index]}"
  local cat_emoji="${CATEGORY_EMOJIS[$cat_index]}"
  local log_file="$LOG_DIR/round_${round_num}.log"

  log "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  log "${cat_emoji} Round $round_num: $cat_name"
  log "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  local cat_md="$PROJECT_DIR/automation/enhance_categories/${category}.md"
  if [[ ! -f "$cat_md" ]]; then
    fail "카테고리 프롬프트 누락: $cat_md"
    return 1
  fi

  local prompt
  prompt=$(cat <<EOF
먼저 CLAUDE.md를 읽고 현재 프로젝트 상태를 파악해.
그 다음 ROUND_LOG.md를 읽고 이전 라운드들의 변경 내역을 확인해.

지금은 **강화 루프 Round $round_num**이야.
이번 라운드의 카테고리는 **"$cat_name"**.

$(cat "$cat_md")

작업 순서:
1. 코드와 데이터 파일을 분석해서 개선 포인트 3~5개를 도출
2. 임팩트 큰 것부터 구현
3. \`npm run build\`가 성공하는지 확인
4. 변경 내역과 이유를 정리해서 보고

⚠️ 작동하는 기능을 깨뜨리지 마.
⚠️ 새 기능보다 기존 기능 개선 우선.
⚠️ 모든 수치 변경은 data/*.json에서만.
⚠️ 한 라운드에 3~5개 작은 개선만.
EOF
)

  cd "$PROJECT_DIR"
  if ! command -v claude >/dev/null 2>&1; then
    fail "claude CLI 미설치. https://docs.claude.com/en/docs/claude-code/setup 참고."
    return 1
  fi

  claude -p "$prompt" \
    --allowedTools "Read,Edit,Write,Bash,Grep,Glob" \
    --max-turns "${ENHANCE_MAX_TURNS:-15}" \
    --output-format text \
    2>&1 | tee "$log_file" || true

  if npm run build > /dev/null 2>&1; then
    success "Round $round_num 빌드 성공"
  else
    warn "빌드 실패 — 자동 수정 시도"
    local build_error
    build_error=$(npm run build 2>&1 | tail -20)
    claude -p "이전 라운드에서 빌드가 깨졌어. 에러를 분석하고 수정해. 에러:
$build_error

⚠️ 기능을 추가하지 말고 깨진 부분만 고쳐." \
      --allowedTools "Read,Edit,Write,Bash,Grep,Glob" \
      --max-turns 10 \
      2>&1 | tee -a "$log_file" || true

    if ! npm run build > /dev/null 2>&1; then
      fail "수정 실패 — 이번 라운드 변경 롤백"
      if [[ -d "$PROJECT_DIR/.git" ]]; then
        git checkout -- . || true
      fi
      return 1
    fi
  fi

  local timestamp
  timestamp=$(date '+%Y-%m-%d %H:%M')
  local summary
  summary=$(tail -40 "$log_file" | head -25)

  cat >> "$ROUND_LOG" <<EOF

## Round $round_num — ${cat_emoji} $cat_name
**시간:** $timestamp
**카테고리:** $cat_name

### 요약 (자동 추출 — 자세한 건 logs/round_${round_num}.log)
\`\`\`
$summary
\`\`\`

---
EOF

  if [[ -d "$PROJECT_DIR/.git" ]]; then
    git add -A 2>/dev/null || true
    git commit -m "🔄 Round $round_num: $cat_name" --allow-empty 2>/dev/null || true
    git tag -f "round-${round_num}" 2>/dev/null || true
  fi

  success "Round $round_num 완료"
  return 0
}

main() {
  log "🔄 무한 강화 루프 시작"
  log "프로젝트: $PROJECT_DIR"
  log "중단: touch $STOP_FILE"
  log ""

  mkdir -p "$LOG_DIR"

  if [[ ! -f "$ROUND_LOG" ]]; then
    cat > "$ROUND_LOG" <<EOF
# 🔄 강화 루프 기록

이 파일은 매 라운드 결과를 자동 기록합니다.

**중단:** \`touch STOP\`
**재개:** \`rm STOP && bash automation/enhance_loop.sh\`
**롤백:** \`git checkout round-N\`

---
EOF
  fi

  local round
  round=$(($(get_current_round) + 1))
  local max_rounds=${MAX_ENHANCE_ROUNDS:-999}

  while [[ $round -le $max_rounds ]]; do
    check_stop "$round"
    if ! run_round "$round"; then
      warn "Round $round 실패 — 다음으로 진행"
    fi
    round=$((round + 1))

    log "⏱️  ${ENHANCE_COOLDOWN:-30}초 대기..."
    for i in $(seq 1 "${ENHANCE_COOLDOWN:-30}"); do
      check_stop "$((round - 1))"
      sleep 1
    done
  done

  log "최대 라운드($max_rounds) 도달."
}

main "$@"
