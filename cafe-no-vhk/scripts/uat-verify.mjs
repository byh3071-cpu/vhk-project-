import { chromium } from 'playwright'

const BASE = 'http://localhost:3001'
const issues = []

function report(severity, area, message) {
  issues.push({ severity, area, message })
  console.log(`[${severity}] ${area}: ${message}`)
}

async function clearStorage(page) {
  await page.evaluate(() => {
    localStorage.removeItem('cafe-settlements')
    localStorage.removeItem('cafe-menu-sales')
  })
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()

  try {
    const res = await page.goto(BASE, { waitUntil: 'networkidle', timeout: 30000 })
    if (!res?.ok()) report('CRITICAL', '접속', `HTTP ${res?.status()}`)
  } catch (e) {
    report('CRITICAL', '접속', `서버 연결 실패 — npm run dev 확인 필요 (${e.message})`)
    await browser.close()
    printSummary()
    process.exit(1)
  }

  await page.waitForSelector('text=카페 운영 대시보드', { timeout: 10000 })
  await clearStorage(page)
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('text=불러오는 중', { state: 'hidden', timeout: 10000 }).catch(() => {})

  // --- 1. 일별 정산 ---
  console.log('\n=== 1. 일별 정산 ===')

  const todayUtc = new Date().toISOString().slice(0, 10)
  await page.fill('input[type="date"]', '2026-05-15')
  await page.locator('input[type="number"]').nth(0).fill('500000')
  await page.locator('input[type="number"]').nth(1).fill('150000')
  await page.locator('input[type="number"]').nth(2).fill('120000')
  await page.locator('input[type="number"]').nth(3).fill('30000')
  await page.getByRole('button', { name: '정산 저장' }).click()
  await page.waitForTimeout(500)

  const listText = await page.locator('table tbody').textContent()
  if (!listText?.includes('2026년 5월 15일')) {
    report('HIGH', '일별 정산', '저장 후 목록에 날짜 미표시')
  }
  if (!listText?.includes('₩200,000') && !listText?.includes('200,000')) {
    report('HIGH', '일별 정산', '순이익 200,000원 미반영 (500k-150k-120k-30k)')
  }

  const marginPreview = await page.locator('text=마진율').first().locator('..').textContent()
  if (!marginPreview?.includes('40')) {
    report('MEDIUM', '일별 정산', '마진율 40% 미표시 (200k/500k)')
  }

  await page.getByRole('button', { name: '수정' }).first().click()
  await page.waitForTimeout(300)
  await page.locator('input[type="number"]').nth(0).fill('600000')
  await page.getByRole('button', { name: '수정 저장' }).click()
  await page.waitForTimeout(500)

  const afterEdit = await page.locator('table tbody').textContent()
  if (!afterEdit?.includes('600,000') && !afterEdit?.includes('₩600,000')) {
    report('HIGH', '일별 정산', '수정 저장 후 매출 미반영')
  }

  await page.fill('input[type="date"]', '2026-04-10')
  await page.locator('input[type="number"]').nth(0).fill('400000')
  await page.locator('input[type="number"]').nth(1).fill('100000')
  await page.locator('input[type="number"]').nth(2).fill('100000')
  await page.locator('input[type="number"]').nth(3).fill('20000')
  await page.getByRole('button', { name: '정산 저장' }).click()
  await page.waitForTimeout(500)

  // --- 2. 월별 집계 ---
  console.log('\n=== 2. 월별 집계 ===')
  await page.getByRole('button', { name: '월별 집계' }).click()
  await page.waitForTimeout(500)

  const monthlyText = await page.locator('main').textContent()
  if (!monthlyText?.includes('월 매출')) report('HIGH', '월별 집계', '월별 집계 UI 미표시')

  await page.selectOption('select', '2026-05')
  await page.waitForTimeout(300)
  const mayText = await page.locator('main').textContent()
  if (!mayText?.includes('600,000') && !mayText?.includes('₩600,000')) {
    report('MEDIUM', '월별 집계', '2026-05 월 매출 600,000 미표시')
  }

  await page.selectOption('select', '2026-04')
  await page.waitForTimeout(300)
  const aprText = await page.locator('main').textContent()
  if (!aprText?.includes('400,000') && !aprText?.includes('₩400,000')) {
    report('MEDIUM', '월별 집계', '2026-04 월 매출 400,000 미표시')
  }

  const momSection = await page.locator('text=전월 대비').first().locator('..').textContent()
  if (momSection?.includes('()')) {
    report('LOW', '월별 집계', '전월 데이터 없을 때 빈 괄호 "()" 표시')
  }

  // --- 3. 메뉴 분석 ---
  console.log('\n=== 3. 메뉴 분석 ===')
  await page.getByRole('button', { name: '메뉴 분석' }).click()
  await page.waitForTimeout(500)

  await page.locator('input[type="text"]').fill('아메리카노')
  await page.locator('form').locator('input[type="number"]').nth(0).fill('50')
  await page.locator('form').locator('input[type="number"]').nth(1).fill('4500')
  await page.locator('form').locator('input[type="number"]').nth(2).fill('800')
  await page.getByRole('button', { name: '저장', exact: true }).click()
  await page.waitForTimeout(500)

  await page.locator('input[type="text"]').fill('카페라떼')
  await page.locator('form').locator('input[type="number"]').nth(0).fill('20')
  await page.locator('form').locator('input[type="number"]').nth(1).fill('5500')
  await page.locator('form').locator('input[type="number"]').nth(2).fill('1200')
  await page.getByRole('button', { name: '저장', exact: true }).click()
  await page.waitForTimeout(500)

  const menuText = await page.locator('main').textContent()
  if (!menuText?.includes('아메리카노')) report('HIGH', '메뉴 분석', '베스트셀러에 아메리카노 미표시')
  if (!menuText?.includes('50')) report('MEDIUM', '메뉴 분석', '판매량 집계 미표시')

  await page.getByRole('button', { name: '수정' }).first().click()
  await page.waitForTimeout(300)
  await page.locator('form').locator('input[type="number"]').nth(0).fill('60')
  await page.getByRole('button', { name: '수정 저장' }).click()
  await page.waitForTimeout(500)

  // --- 4. 손익분기점 ---
  console.log('\n=== 4. 손익분기점 ===')
  await page.getByRole('button', { name: '손익분기점' }).click()
  await page.waitForTimeout(500)

  await page.getByRole('button', { name: /데이터 불러오기/ }).click()
  await page.waitForTimeout(300)

  const fixedVal = await page.locator('input[placeholder*="인건비"]').inputValue()
  if (!fixedVal || fixedVal === '0') {
    report('MEDIUM', '손익분기점', '정산 데이터 불러오기 — 고정비 미채움 (현재월 데이터 없을 수 있음)')
  }

  await page.locator('input[placeholder*="인건비"]').fill('150000')
  await page.locator('input[placeholder*="원가"]').fill('30')
  await page.waitForTimeout(300)

  const bepText = await page.locator('main').textContent()
  if (!bepText?.includes('손익분기')) {
    report('HIGH', '손익분기점', 'BEP 결과 미표시')
  }
  const expectedBep = 150000 / 0.7
  if (!bepText?.includes('214') && !bepText?.includes('215')) {
    report('MEDIUM', '손익분기점', `BEP 약 ${Math.round(expectedBep).toLocaleString()}원 미표시`)
  }

  // --- 날짜 UTC 이슈 ---
  console.log('\n=== 5. 날짜/타임존 ===')
  await page.getByRole('button', { name: '일별 정산' }).click()
  await page.waitForTimeout(300)
  const defaultDate = await page.locator('input[type="date"]').inputValue()
  const localDate = new Date()
  const localStr = `${localDate.getFullYear()}-${String(localDate.getMonth() + 1).padStart(2, '0')}-${String(localDate.getDate()).padStart(2, '0')}`
  if (defaultDate !== localStr) {
    report('MEDIUM', '날짜', `기본 날짜 UTC 오프셋 — 표시: ${defaultDate}, 로컬: ${localStr} (todayString() UTC 사용)`)
  }

  // --- 삭제 ---
  console.log('\n=== 6. 삭제 ===')
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: '삭제' }).first().click()
  await page.waitForTimeout(500)

  await browser.close()
  printSummary()
  process.exit(issues.some((i) => i.severity === 'CRITICAL' || i.severity === 'HIGH') ? 1 : 0)
}

function printSummary() {
  console.log('\n========== 진단 요약 ==========')
  if (issues.length === 0) {
    console.log('발견된 문제 없음')
    return
  }
  const bySeverity = { CRITICAL: [], HIGH: [], MEDIUM: [], LOW: [] }
  for (const i of issues) bySeverity[i.severity].push(i)
  for (const [sev, list] of Object.entries(bySeverity)) {
    if (list.length === 0) continue
    console.log(`\n[${sev}] ${list.length}건`)
    list.forEach((i) => console.log(`  - [${i.area}] ${i.message}`))
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
