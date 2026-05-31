# 카페 운영 대시보드 PRD

## 한 줄 요약

Next.js + Tailwind + **localStorage** 기반 카페 운영 대시보드. DB·로그인·외부 API 없음.

## MVP 범위 (Goal 0–7)

| Goal | 기능 | 우선순위 |
|------|------|----------|
| 0 | 일별 매출·원가·인건비·기타비용 → 순이익 + 마진율 | P0 |
| 1 | 월별 집계 + 전월 대비 (증감액·증감률·시각 표시) | P0 |
| 2 | 메뉴별 판매 분석 (베스트/저효율) | P0 |
| 3 | 손익분기점(BEP) 계산기 | P0 |
| 4 | CSV보내기 / 가져오기 | P1 |
| 5 | 차트 2종 (매출 추이 + 메뉴 비중) | P1 |
| 6 | 입력 유효성 검사 + 에러 핸들링 | P1 |
| 7 | 다크 모드 | P2 |

## 기술 스택

| 항목 | 선택 |
|------|------|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Chart | Recharts |
| Storage | localStorage only |

## UI 구조 (탭 5개)

| 탭 | 내용 |
|----|------|
| 일별 정산 | 입력 폼 + 정산 목록 + (Goal 5) 매출 추이 차트 |
| 월별 집계 | 월별 합계 + 전월 대비 |
| 메뉴 분석 | 메뉴 판매 입력 + TOP3 + (Goal 5) 비중 차트 |
| 손익분기점 | BEP 계산기 (정산 데이터 불러오기) |
| 데이터 | CSV 백업/복원 |

## 데이터 모델 (localStorage)

### `cafe-settlements` — 일별 정산

| 필드 | 타입 | 설명 |
|------|------|------|
| id | string | UUID |
| date | string | YYYY-MM-DD |
| revenue | number | 매출 |
| cost | number | 원가 |
| laborCost | number | 인건비 |
| otherCost | number | 기타비용 |
| netProfit | number | 순이익 (계산) |
| marginRate | number | 마진율 % (계산) |

### `cafe-menu-sales` — 메뉴 판매

| 필드 | 타입 | 설명 |
|------|------|------|
| id | string | UUID |
| date | string | YYYY-MM-DD |
| menuName | string | 메뉴명 |
| quantity | number | 수량 |
| unitPrice | number | 단가 |
| unitCost | number | 원가 |

### `cafe-theme` — UI 설정

- 값: `light` | `dark` (정산 데이터와 무관)

## 계산 공식

| 항목 | 공식 |
|------|------|
| 순이익 | 매출 − 원가 − 인건비 − 기타비용 |
| 마진율 | 순이익 ÷ 매출 × 100 |
| BEP 매출 | 고정비 ÷ (1 − 변동비율/100) |
| BEP 수량 | 고정비 ÷ (단가 − 변동비) |

계산은 `lib/calc` 순수 함수로 분리.

## CSV 형식

**정산**

```csv
date,revenue,cost,laborCost,otherCost
2026-05-01,500000,150000,100000,50000
```

**메뉴**

```csv
date,menuName,quantity,unitPrice,unitCost
2026-05-01,아메리카노,42,4500,800
```

## 제약·금지

- localStorage 외 저장소 사용 금지
- 로그인, 외부 API, 서버 DB 금지
- 입력 검증 없는 폼 제출 금지
- 금액 input `step="1000"` 금지 (임의 금액 입력 허용)

## 세션 경계 (VHK Goal)

- **Goal 3 완료 후** — 세션 종료
- **세션 재개** — Goal 4부터 진행

## 제외 (Out of scope)

- 멀티 유저 / 권한
- 클라우드 동기화
- 모바일 네이티브 앱
