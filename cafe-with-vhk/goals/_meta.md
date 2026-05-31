---
vhk_format: 1
type: meta
project: cafe-dashboard
---
# 공통 게이트 (모든 goal 전제)
1. npm run lint — exit 0
2. npm run typecheck — exit 0
3. npm run build — 성공
## 금지
- localStorage 외 저장소 금지
- 계산 로직은 lib/calc 순수함수로 분리
- 입력 검증 없는 폼 제출 금지
