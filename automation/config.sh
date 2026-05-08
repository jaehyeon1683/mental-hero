#!/bin/bash
# ─── 기초 빌드 (Phase 0~5) ───
export MAX_TURNS=25
export MAX_RETRIES=3
export PHASE_COOLDOWN=10
export START_PHASE=0
export END_PHASE=5

# ─── 무한 강화 루프 ───
export ENHANCE_MAX_TURNS=15        # 라운드당 최대 턴
export ENHANCE_COOLDOWN=30         # 라운드 간 대기 (초)
export MAX_ENHANCE_ROUNDS=999      # 최대 라운드 수

# 비용 가이드
# 라운드당 ~$0.30~0.80 (Sonnet, 15턴)
# STOP 파일로 언제든 중단
