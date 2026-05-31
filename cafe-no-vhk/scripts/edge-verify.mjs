import { chromium } from 'playwright'

const BASE = 'http://localhost:3001'
const issues = []

function report(severity, area, message) {
  issues.push({ severity, area, message })
  console.log(`[${severity}] ${area}: ${message}`)
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.evaluate(() => {
    localStorage.setItem('cafe-settlements', JSON.stringify([
      { id: 'a', date: '2026-04-05', revenue: 300000, cost: 80000, laborCost: 80000, otherCost: 10000, netProfit: 130000, marginRate: 43.3, createdAt: '2026-04-05' },
    ]))
    localStorage.removeItem('cafe-menu-sales')
  })
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('text=불러오는 중', { state: 'hidden', timeout: 10000 }).catch(() => {})

  // 현재월(2026-05) 데이터 없을 때 월별 집계
  await page.getByRole('button', { name: '월별 집계' }).click()
  await page.waitForTimeout(500)

  const mainText = await page.locator('main').textContent()
  if (mainText?.includes('2026년 4월')) {
    console.log('OK: 데이터 없는 현재월 → 4월 자동 선택')
  } else {
    report('MEDIUM', '월별 집계', '현재월 데이터 없을 때 최근 월 자동 표시 미동작')
  }

  // 4월 선택 시 전월(3월) 없음 → 빈 괄호
  await page.selectOption('select', '2026-04')
  await page.waitForTimeout(300)
  const aprMom = await page.locator('text=전월 대비').first().locator('..').textContent()
  if (aprMom?.match(/\(\s*\)/)) {
    report('LOW', '월별 집계', '전월 없을 때 "전월 대비 +₩300,000 ()" — 빈 괄호 표시')
  }

  // BEP: 현재월(5월) 데이터 없으면 alert
  await page.getByRole('button', { name: '손익분기점' }).click()
  await page.waitForTimeout(300)

  let alertMsg = ''
  page.once('dialog', async (d) => {
    alertMsg = d.message()
    await d.dismiss()
  })
  await page.getByRole('button', { name: /데이터 불러오기/ }).click()
  await page.waitForTimeout(500)
  if (!alertMsg.includes('정산 데이터가 없습니다')) {
    report('MEDIUM', '손익분기점', '현재월 데이터 없을 때 alert 미표시 — 4월 데이터만 있을 때')
  } else {
    console.log('OK: BEP 데이터 불러오기 — 현재월 없으면 alert')
  }

  // 중복 날짜 저장
  await page.getByRole('button', { name: '일별 정산' }).click()
  await page.waitForTimeout(300)
  await page.fill('input[type="date"]', '2026-04-05')
  await page.locator('input[type="number"]').nth(0).fill('999999')
  await page.locator('input[type="number"]').nth(1).fill('0')
  await page.locator('input[type="number"]').nth(2).fill('0')
  await page.locator('input[type="number"]').nth(3).fill('0')

  let dupAlert = ''
  page.once('dialog', async (d) => {
    dupAlert = d.message()
    await d.dismiss()
  })
  // same date should overwrite not alert for new save - actually saveSettlement overwrites by date for new entries
  await page.getByRole('button', { name: '정산 저장' }).click()
  await page.waitForTimeout(500)

  const tableText = await page.locator('table tbody').textContent()
  if (tableText?.includes('999,999') || tableText?.includes('999999')) {
    console.log('OK: 같은 날짜 재저장 → 덮어쓰기 동작')
  } else {
    report('MEDIUM', '일별 정산', '같은 날짜 재저장 덮어쓰기 미동작')
  }

  // 매출 0 저장 차단
  await page.fill('input[type="date"]', '2026-05-20')
  await page.locator('input[type="number"]').nth(0).fill('0')
  await page.getByRole('button', { name: '정산 저장' }).click()
  await page.waitForTimeout(300)
  const errVisible = await page.locator('text=매출은 0보다 커야').isVisible()
  if (!errVisible) report('LOW', '일별 정산', '매출 0 저장 시 에러 메시지 미표시')
  else console.log('OK: 매출 0 검증 메시지 표시')

  await browser.close()

  console.log('\n=== 엣지케이스 요약 ===')
  if (issues.length === 0) console.log('추가 HIGH/MEDIUM 이슈 없음')
  else issues.forEach(i => console.log(`[${i.severity}] ${i.area}: ${i.message}`))
}

main().catch(console.error)
