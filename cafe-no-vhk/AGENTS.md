<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# 카페 운영 대시보드 — AI 작업 가이드

**새 채팅에서 이 프로젝트를 이어서 작업할 때:**

1. **[docs/PROJECT-HANDOFF.md](docs/PROJECT-HANDOFF.md)** 를 먼저 읽을 것  
   - 생성된 파일 목록, localStorage 스키마, 계산 공식, 버그 수정 이력, 포트 3001 등 전부 정리됨
2. [README.md](README.md) — 실행 방법·기능 8개 요약

## 빠른 참조

| 항목 | 값 |
|------|-----|
| 앱 이름 | 카페 운영 대시보드 |
| 스택 | Next.js 16 + Tailwind 4 + Recharts |
| 저장소 | localStorage (`cafe-settlements`, `cafe-menu-sales`, `cafe-theme`) |
| dev 포트 | **3001** |
| 메인 UI | `src/components/Dashboard.tsx` (탭 5개) |
