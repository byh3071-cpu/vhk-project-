import { calcBep, compareMonths, analyzeMenus, summarizeMonth } from '../src/lib/calculations.ts'
import { calcNetProfit, calcMarginRate } from '../src/types/settlement.ts'

const issues = []

function assert(condition, area, msg) {
  if (!condition) issues.push({ area, msg })
}

// 계산 로직
assert(calcNetProfit(500000, 150000, 120000, 30000) === 200000, '계산', '순이익 공식 오류')
assert(calcMarginRate(500000, 200000) === 40, '계산', '마진율 40% 기대')
assert(calcBep({ fixedCosts: 150000, variableCostRate: 30 }).breakEvenRevenue === 150000 / 0.7, 'BEP', 'BEP 공식 오류')

const settlements = [
  { id: '1', date: '2026-05-15', revenue: 600000, cost: 150000, laborCost: 120000, otherCost: 30000, netProfit: 300000, marginRate: 50, createdAt: '' },
  { id: '2', date: '2026-04-10', revenue: 400000, cost: 100000, laborCost: 100000, otherCost: 20000, netProfit: 180000, marginRate: 45, createdAt: '' },
]

const may = summarizeMonth(settlements, '2026-05')
assert(may.revenue === 600000 && may.days === 1, '월별', '5월 집계 오류')

const mom = compareMonths(settlements, '2026-05')
assert(mom.revenueChange === 200000, '월별', '전월 대비 매출 증감 200000 기대')
assert(mom.previous?.revenue === 400000, '월별', '전월 4월 데이터 참조 오류')

const apr = compareMonths(settlements, '2026-04')
assert(apr.previous === null, '월별', '3월 데이터 없으면 previous null')
assert(apr.revenueChange === 400000, '월별', '전월 없을 때 revenueChange = current 전체 (오해 소지)')

const menus = analyzeMenus([
  { id: '1', date: '2026-05-01', menuName: '아메', quantity: 10, unitPrice: 4000, unitCost: 1000, createdAt: '' },
  { id: '2', date: '2026-05-02', menuName: '아메', quantity: 5, unitPrice: 4000, unitCost: 1000, createdAt: '' },
  { id: '3', date: '2026-05-01', menuName: '라떼', quantity: 3, unitPrice: 5000, unitCost: 3000, createdAt: '' },
])
assert(menus[0].menuName === '아메' && menus[0].totalQuantity === 15, '메뉴', '메뉴명 집계 오류')
assert(menus.find(m => m.menuName === '라떼')?.marginRate === 40, '메뉴', '라떼 마진율 40%')

console.log('=== 계산/로직 진단 ===')
if (issues.length === 0) {
  console.log('계산 로직 이상 없음')
} else {
  issues.forEach(i => console.log(`[${i.area}] ${i.msg}`))
}

// 설계상 주의점 (버그는 아님)
console.log('\n=== 설계상 주의점 ===')
console.log('- compareMonths: 전월 데이터 없을 때 revenueChange = 당월 전체 (증감률 0%)')
console.log('- analyzeMenus: 메뉴명 대소문자/공백 구분 (별도 키 없음)')
console.log('- todayString(): UTC 기준 — KST 자정~09시 전날 날짜 표시 가능')

process.exit(issues.length > 0 ? 1 : 0)
