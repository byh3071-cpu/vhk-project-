---
id: cafe-no-vhk-handoff
date: 2026-05-31
tags: [handoff, context, cafe-dashboard]
---

# 카페 운영 대시보드 — 프로젝트 핸드오프

> **새 채팅/세션에서 작업할 때 이 문서를 먼저 읽으세요.**

## 한 줄 요약

Next.js + Tailwind + localStorage 기반 **카페 운영 대시보드**. DB·로그인·외부 API 없음. dev 서버 포트 **3001** (3000은 다른 앱 사용 중). **핵심 기능 8개** (탭 5개).

---

## 진화 과정 (대화 히스토리)

| 단계 | 내용 |
|------|------|
| 1 | **카페 일일 정산기** — 매출/원가/인건비, 순이익, 차트, localStorage |
| 2 | 수정 버그 수정 — 저장 시 `id` 기준 업데이트 (날짜만으로 찾던 문제) |
| 3 | **카페 운영 대시보드**로 확장 — 기타비용, 마진율, 월별 집계, 메뉴 분석, BEP |
| 4 | UAT 진단 후 버그 수정 — `step="1000"`, UTC 날짜, 월별 UI, BEP 월 선택 |
| 5 | 기능 확장 — CSV 백업/복원, 차트 2종(Line+Pie), 유효성·에러 처리, 다크 모드 |

---

## 실행

```bash
cd cafe-no-vhk
npm install
npm run dev   # http://localhost:3001
npm run build
```

---

## 프로젝트 구조

```
cafe-no-vhk/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # ThemeProvider 래핑, lang=ko
│   │   ├── page.tsx                # <Dashboard />만 렌더
│   │   └── globals.css             # @custom-variant dark
│   ├── components/
│   │   ├── Dashboard.tsx           # 탭 네비 + 5탭 라우팅
│   │   ├── SettlementForm.tsx      # 일별 정산 입력/수정
│   │   ├── SettlementList.tsx      # 정산 테이블
│   │   ├── RevenueChart.tsx        # Recharts Line — 일별 매출·순이익 (최근 14일)
│   │   ├── MenuShareChart.tsx      # Recharts Pie — 메뉴 매출 비중
│   │   ├── MonthlySummary.tsx      # 월별 집계 + 전월 대비
│   │   ├── MenuPanel.tsx           # 메뉴 판매 + TOP3 + MenuShareChart
│   │   ├── BepCalculator.tsx       # 손익분기점 계산기
│   │   ├── DataBackupPanel.tsx     # CSV보내기/가져오기
│   │   ├── ThemeProvider.tsx       # 다크 모드 context
│   │   └── ThemeToggle.tsx         # 헤더 토글 버튼
│   ├── lib/
│   │   ├── storage.ts              # 정산 CRUD + importSettlements
│   │   ├── menuStorage.ts          # 메뉴 CRUD + importMenuSales
│   │   ├── calculations.ts         # 월별/BEP/메뉴 집계, normalizeSettlement
│   │   ├── format.ts               # 통화·날짜·퍼센트 포맷
│   │   ├── validation.ts           # Settlement/Menu 입력 검증
│   │   ├── csvData.ts              # CSV 파싱·보내기·헤더 자동 구분
│   │   ├── theme.ts                # cafe-theme 읽기/쓰기
│   │   └── errors.ts               # storage/save 에러 메시지
│   └── types/
│       ├── settlement.ts           # Settlement 타입 + calcNetProfit
│       └── menu.ts                 # MenuSale 타입 + MenuStats
├── scripts/                        # Playwright 검증 (dev 서버 필요)
│   ├── uat-verify.mjs              # 기존 기능 1–4 E2E
│   ├── feature-verify.mjs          # 신규 기능 5–8 E2E
│   ├── extra-verify.mjs            # CSV 병합·메뉴 import 보조
│   ├── edge-verify.mjs
│   ├── fix-verify.mjs
│   └── logic-verify.mjs            # @/ path 미설정 — Node 단독 실행 불가
├── docs/
│   └── PROJECT-HANDOFF.md          # ← 이 문서
├── AGENTS.md
└── README.md
```

---

## UI 구조 (탭 5개)

`Dashboard.tsx`의 `activeTab` 상태:

| 탭 ID | 라벨 | 컴포넌트 |
|-------|------|----------|
| `daily` | 일별 정산 | SettlementForm + RevenueChart(Line) + SettlementList |
| `monthly` | 월별 집계 | MonthlySummary |
| `menu` | 메뉴 분석 | MenuPanel + MenuShareChart(Pie) |
| `bep` | 손익분기점 | BepCalculator |
| `data` | 데이터 | DataBackupPanel |

헤더: **ThemeToggle** (다크/라이트), `localStorage` 배지.

---

## 핵심 기능 (8개)

| # | 기능 | 위치 |
|---|------|------|
| 1 | 일별 정산 | `daily` 탭 |
| 2 | 월별 집계 | `monthly` 탭 |
| 3 | 메뉴 분석 (TOP3) | `menu` 탭 |
| 4 | 손익분기점 | `bep` 탭 |
| 5 | CSV보내기/가져오기 | `data` 탭 — `csvData.ts`, `DataBackupPanel` |
| 6 | 차트 2종 | Line: `RevenueChart` / Pie: `MenuShareChart` |
| 7 | 입력 유효성 + 에러 | `validation.ts`, `errors.ts`, storage `QUOTA_EXCEEDED` |
| 8 | 다크 모드 | `ThemeProvider`, `cafe-theme`, `html.dark` + Tailwind `dark:` |

---

## 데이터 저장 (localStorage)

### 키 1: `cafe-settlements` — 일별 정산

```typescript
interface Settlement {
  id: string              // crypto.randomUUID()
  date: string            // "YYYY-MM-DD"
  revenue: number
  cost: number            // 원가(재료비)
  laborCost: number       // 인건비
  otherCost: number       // 기타비용 — 구버전은 로드 시 0으로 마이그레이션
  netProfit: number       // revenue - cost - laborCost - otherCost
  marginRate: number      // (netProfit / revenue) * 100
  createdAt: string       // ISO 문자열
}
```

**저장 규칙** (`storage.ts`):

- **신규**: 같은 `date` → **덮어쓰기** (1일 1건)
- **수정**: `editingId`로 id 기준 (`DUPLICATE_DATE` 시 alert)
- **삭제**: id 필터 — 실패 시 `StorageError` 반환
- **CSV import**: `importSettlements(data, mode)` — `merge` 시 날짜별 덮어쓰기, `replace` 시 전체 교체

### 키 2: `cafe-menu-sales` — 메뉴 판매

```typescript
interface MenuSale {
  id: string
  date: string
  menuName: string        // trim 후 저장
  quantity: number
  unitPrice: number
  unitCost: number
  createdAt: string
}
```

**CSV import**: `importMenuSales` — `merge` 시 기존 + 추가, `replace` 시 전체 교체.

### 키 3: `cafe-theme` — UI 설정 (정산 스키마와 무관)

- 값: `'light'` | `'dark'`
- 없으면 `prefers-color-scheme` → 기본 `light`
- `applyTheme()` → `document.documentElement.classList.toggle('dark')`

---

## CSV 형식 (`csvData.ts`)

헤더로 파일 종류 자동 구분 (`detectCsvType`).

**정산** (`cafe-settlements.csv`):

```csv
date,revenue,cost,laborCost,otherCost
2026-05-01,500000,150000,100000,50000
```

**메뉴** (`cafe-menu-sales.csv`):

```csv
date,menuName,quantity,unitPrice,unitCost
2026-05-01,아메리카노,42,4500,800
```

- import 전 행 단위 `validateSettlementInput` / `validateMenuSaleInput`
- 실패 시 행 번호와 함께 에러 목록 표시
- `normalizeSettlement`로 import 후에도 기존 JSON 스키마 유지

---

## 계산 공식

| 항목 | 공식 |
|------|------|
| 순이익 | `매출 − 원가 − 인건비 − 기타비용` |
| 마진율 | `순이익 ÷ 매출 × 100` |
| 월별 집계 | 해당 월 `Settlement[]` 합산 |
| 전월 대비 | 전월 데이터 **있을 때만** 증감, 없으면 `전월 대비 —` |
| BEP 매출 | `고정비 ÷ (1 − 변동비율/100)` |
| BEP 일별 | `BEP 매출 ÷ 30` |
| 데이터 불러오기 | 선택 월 `인건비+기타` → 고정비, `원가÷매출` → 변동비율 |

---

## 입력 유효성 (`validation.ts`)

| 대상 | 규칙 |
|------|------|
| 날짜 | `YYYY-MM-DD`, 실제 달력 날짜 |
| 정산 매출 | > 0, 원가/인건비/기타 ≥ 0 |
| 메뉴 | 메뉴명 trim 필수, 수량 ≥ 1, 단가 > 0, 원가 ≥ 0 |
| 금액 파싱 | `parseAmountInput` — 비숫자 시 폼 에러 |

저장 실패: `settlementSaveErrorMessage` / `storageErrorMessage` → alert 또는 인라인 `role="alert"`.

---

## 주요 의사결정 / 제약

- **디자인**: stone + amber, `dark:` 변형, 탭 단일 페이지
- **포트 3001**: `package.json` → `"dev": "next dev -p 3001"`
- **날짜**: `todayString()` 로컬 타임존
- **금액 input**: `step="1"` (`step="1000"` 금지)
- **차트**: 일별 Line 최근 14일 / 메뉴 Pie 상위 8개
- **없는 것**: 로그인, API, DB, 서버 persistence, CSV export 파일 E2E 자동 검증

---

## 알려진 한계 (의도적/미구현)

- 메뉴명 대소문자·공백 구분 없음
- 브라우저/기기별 localStorage 분리
- `MenuPanel`은 `refreshKey`로 CSV import 후 갱신 (Dashboard settlements와 분리)
- BEP: 현재월 데이터 없을 때 alert 미표시 (4월만 있을 때) — `edge-verify` MEDIUM
- CSV **다운로드** 내용은 수동 확인 (Playwright 미검증)

---

## 수정 이력

| 이슈 | 해결 |
|------|------|
| 수정 버튼 저장 안 됨 | `saveSettlement(input, editingId)` |
| 1000원 단위 아닌 금액 저장 실패 | `step="1"` + `reportValidity()` |
| KST 새벽 날짜 틀림 | 로컬 `todayString()` |
| 전월 없을 때 `+₩300,000 ()` | `MonthOverMonth` |
| BEP 현재월만 불러오기 | 월 `<select>` |
| (5단계) storage 쓰기 실패 무음 | `QUOTA_EXCEEDED` / `WRITE_FAILED` 반환 |

---

## 검증 스크립트

dev 서버(`npm run dev`) 실행 후:

```bash
node scripts/uat-verify.mjs       # 기능 1–4 회귀
node scripts/feature-verify.mjs   # 기능 5–8
node scripts/extra-verify.mjs     # CSV 병합·메뉴 import
node scripts/edge-verify.mjs      # 엣지 케이스
node scripts/fix-verify.mjs       # 수정 회귀
```

**2026-05-31 검증 결과**: `uat-verify`, `feature-verify`, `extra-verify` 통과. `edge-verify` MEDIUM 1건(BEP alert, 기존).

의존성: `playwright` (devDependency)

---

## 새 작업 시 체크리스트

- [ ] `npm run dev` → 3001 포트
- [ ] `'use client'` (localStorage)
- [ ] storage 변경 시 `normalizeSettlement` / CSV 헤더 동기화
- [ ] `cafe-settlements` / `cafe-menu-sales` JSON 스키마 변경 금지 (필드 추가만 신중히)
- [ ] 금액 input `step="1000"` 금지
- [ ] 다크 모드: `globals.css` `@custom-variant dark` + `html.dark`
- [ ] `AGENTS.md` — Next.js 16 breaking changes

---

## 관련 문서

- [README.md](../README.md) — 실행·기능 8개·CSV 형식
- [AGENTS.md](../AGENTS.md) — AI 에이전트 규칙
