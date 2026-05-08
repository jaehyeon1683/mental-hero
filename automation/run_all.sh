#!/bin/bash
# Phase 0~5 완료된 상태에서 무한 강화 루프 진입
# (Phase 빌드는 이미 끝나있음 — 04 GDD 기준)

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
AUTOMATION_DIR="$(dirname "$0")"

echo "🎮 멘탈용사 키우기 — 무한 강화 루프 진입"
echo ""
echo "프로젝트: $PROJECT_DIR"
echo "중단: touch $PROJECT_DIR/STOP"
echo "재개: rm $PROJECT_DIR/STOP && bash $AUTOMATION_DIR/enhance_loop.sh"
echo "롤백: git checkout round-N"
echo ""

# 빌드 사전 확인
cd "$PROJECT_DIR"
if [[ ! -d node_modules ]]; then
  echo "📦 npm install 실행..."
  npm install --no-audit --no-fund
fi

echo "🔧 빌드 사전 검증..."
if ! npm run build > /dev/null 2>&1; then
  echo "❌ 현재 코드가 빌드 실패. 강화 루프 진입 전 수정 필요."
  npm run build
  exit 1
fi
echo "✅ 빌드 OK"
echo ""

bash "$AUTOMATION_DIR/enhance_loop.sh"
