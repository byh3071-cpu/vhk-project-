---
id: cafe-no-vhk-readme
date: 2026-05-31
tags: [cafe, dashboard, nextjs]
---

# 카페 운영 대시보드

매출·원가·인건비·기타비용 정산, 월별 집계, 메뉴 분석, 손익분기점 계산을 localStorage로 관리하는 웹앱입니다.

## 기술 스택

| 항목 | 선택 |
|------|------|
| Framework | Next.js 16 (App Router) |
| Styling | Tailwind CSS 4 |
| Chart | Recharts |
| Storage | localStorage |

## 핵심 기능 (8개)

### 기존 (1–4)

1. **일별 정산** — 매출·원가·인건비·기타비용 → 순이익 + 마진율 자동 계산
2. **월별 집계** — 월별 합계 + 전월 대비 매출/순이익 증감
3. **메뉴 분석** — 메뉴별 판매 입력 → 베스트셀러 / 저효율 메뉴 TOP 3
4. **손익분기점** — 고정비·변동비율 입력 → BEP 매출 계산 (정산 데이터 불러오기 지원)

### 추가 (5–8)

5. **CSV보내기 / 가져오기** — `데이터` 탭에서 정산·메뉴 판매 CSV 백업/복원 (병합·전체 교체)
6. **차트** — 일별 매출 추이(Line), 메뉴 매출 비중(Pie)
7. **입력 유효성 검사** — 날짜·금액·수량 검증 + 저장 실패 시 사용자 메시지
8. **다크 모드** — 헤더 토글, 설정은 `cafe-theme` 키에 저장

## 실행

```bash
npm install
npm run dev
```

→ [http://localhost:3001](http://localhost:3001)

## localStorage 키

| 키 | 데이터 |
|----|--------|
| `cafe-settlements` | 일별 정산 (JSON 배열, 스키마 변경 없음) |
| `cafe-menu-sales` | 메뉴 판매 |
| `cafe-theme` | `light` \| `dark` (UI 설정만, 정산 데이터와 무관) |

## CSV 형식

**정산** (`cafe-settlements.csv`)

```csv
date,revenue,cost,laborCost,otherCost
2026-05-01,500000,150000,100000,50000
```

**메뉴 판매** (`cafe-menu-sales.csv`)

```csv
date,menuName,quantity,unitPrice,unitCost
2026-05-01,아메리카노,42,4500,800
```

가져오기 시 헤더로 파일 종류를 자동 구분합니다.

## AI / 새 세션 핸드오프

다른 채팅에서 이어서 작업할 때 → **[docs/PROJECT-HANDOFF.md](docs/PROJECT-HANDOFF.md)**

## 스크립트

| 명령 | 설명 |
|------|------|
| `npm run dev` | 개발 서버 (포트 3001) |
| `npm run build` | 프로덕션 빌드 |
| `npm start` | 프로덕션 서버 |
