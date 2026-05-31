---
vhk_format: 1
type: goal
id: 3
title: BEP 계산기
status: DONE
priority: P0
completed: 2026-05-31
---
# Goal 3: 손익분기점(BEP) 계산기

> **세션 경계:** 이 goal `done` 직후 세션 끊기

## Completion Check
- [x] 고정비·변동비·단가 입력
- [x] BEP 수량 = 고정비 / (단가 - 변동비)
- [x] BEP 매출액 표시
- [x] 0 나눗셈/음수 방어
- [x] 정산 데이터 불러오기 (월별·일별 + 메뉴 가중평균)
## Mandatory Reading
1. docs/PRD.md
2. lib/calc
## When Stuck
3사이클 진전 없으면 blocker 기록 후 다음 goal로
