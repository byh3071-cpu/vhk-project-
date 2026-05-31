# cafe-with-vhk — Rules

> 프로젝트 규칙의 단일 소스(SoT). 규칙 변경은 항상 이 파일에서만.
> `vhk sync` 가 Cursor·Claude·Windsurf·Copilot·Antigravity 규칙으로 전파합니다.

## 프로젝트 정체성
- 한 줄 설명: Cafe dashboard with VHK harness
- 스택: Next.js + TypeScript + Tailwind CSS + shadcn/ui + Supabase + Vercel

## 기술 스택
- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase
- Vercel

## 코딩 규칙
- TypeScript strict (any 금지)
- try-catch 필수, 빈 catch 금지
- console.log 프로덕션 제거
- 파일명은 kebab-case

## 커밋 컨벤션
- feat: / fix: / refactor: / docs: / chore:

## 기록 규칙
- 세션 종료 시 docs/log/YYYY-MM-DD-{작업명}.md 생성
- 기술 선택 시 docs/adr/ADR-{번호}-{제목}.md 생성