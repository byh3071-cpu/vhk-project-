import { chromium } from 'playwright'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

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
    localStorage.removeItem('cafe-theme')
    document.documentElement.classList.remove('dark')
  })
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()

  try {
    const res = await page.goto(BASE, { waitUntil: 'networkidle', timeout: 30000 })
    if (!res?.ok()) report('CRITICAL', '접속', `HTTP ${res?.status()}`)
  } catch (e) {
    report('CRITICAL', '접속', `서버 연결 실패 (${e.message})`)
    await browser.close()
    printSummary()
    process.exit(1)
  }

  await page.waitForSelector('text=카페 운영 대시보드', { timeout: 15000 })
  await clearStorage(page)
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('text=불러오는 중', { state: 'hidden', timeout: 15000 }).catch(() => {})

  // --- 5. CSV / 데이터 탭 ---
  console.log('\n=== 5. CSV보내기/가져오기 ===')

  const dataTab = page.getByRole('button', { name: '데이터' })
  if ((await dataTab.count()) === 0) {
    report('CRITICAL', '데이터 탭', '데이터 탭 버튼 없음')
  } else {
    await dataTab.click()
    await page.waitForTimeout(400)

    const backupText = await page.locator('main').textContent()
    if (!backupText?.includes('CSV')) {
      report('HIGH', '데이터 탭', 'CSV 백업 UI 미표시')
    }

    // 정산 시드 → CSV export → clear → import
    await page.getByRole('button', { name: '일별 정산' }).click()
    await page.waitForTimeout(300)
    await page.fill('input[type="date"]', '2026-05-20')
    await page.locator('input[type="number"]').nth(0).fill('300000')
    await page.locator('input[type="number"]').nth(1).fill('90000')
    await page.locator('input[type="number"]').nth(2).fill('80000')
    await page.locator('input[type="number"]').nth(3).fill('10000')
    await page.getByRole('button', { name: '정산 저장' }).click()
    await page.waitForTimeout(500)

    const storedBefore = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('cafe-settlements') || '[]')
    )
    if (storedBefore.length !== 1) {
      report('HIGH', 'CSV', `시드 정산 저장 실패 (건수 ${storedBefore.length})`)
    }

    const csvContent = `date,revenue,cost,laborCost,otherCost
2026-05-21,400000,100000,90000,20000
2026-05-22,500000,120000,100000,30000`

    await dataTab.click()
    await page.waitForTimeout(300)

    const __dirname = path.dirname(fileURLToPath(import.meta.url))
    const csvPath = path.join(__dirname, '.tmp-import-settlements.csv')
    fs.writeFileSync(csvPath, csvContent, 'utf8')

    await page.evaluate(() => {
      localStorage.removeItem('cafe-settlements')
    })

    const afterClear = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('cafe-settlements') || '[]')
    )
    if (afterClear.length !== 0) {
      report('MEDIUM', 'CSV', '테스트용 localStorage 초기화 실패')
    }

    await page.locator('input[type="file"]').setInputFiles(csvPath)
    await page.waitForTimeout(800)

    const importMsg = await page.locator('main').textContent()
    if (!importMsg?.includes('가져왔습니다')) {
      report('HIGH', 'CSV 가져오기', '성공 메시지 미표시 — import 실패 가능')
    }

    const storedAfter = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('cafe-settlements') || '[]')
    )
    if (storedAfter.length !== 2) {
      report('HIGH', 'CSV 가져오기', `정산 2건 기대, 실제 ${storedAfter.length}건`)
    }

    const schemaOk = storedAfter.every(
      (item) =>
        item.id &&
        item.date &&
        typeof item.revenue === 'number' &&
        typeof item.otherCost === 'number' &&
        typeof item.netProfit === 'number'
    )
    if (!schemaOk) {
      report('HIGH', 'CSV 가져오기', 'localStorage 스키마 깨짐 (필드 누락/타입)')
    }

    fs.unlinkSync(csvPath)

    // 잘못된 CSV
    const badCsv = path.join(__dirname, '.tmp-bad.csv')
    fs.writeFileSync(badCsv, 'foo,bar\n1,2', 'utf8')
    await page.locator('input[type="file"]').setInputFiles(badCsv)
    await page.waitForTimeout(600)
    const badText = await page.locator('main').textContent()
    if (!badText?.includes('실패') && !badText?.includes('인식')) {
      report('MEDIUM', 'CSV 가져오기', '잘못된 CSV에 대한 에러 피드백 미약')
    }
    fs.unlinkSync(badCsv)
  }

  // --- 6. 차트 ---
  console.log('\n=== 6. 차트 ===')

  await page.getByRole('button', { name: '일별 정산' }).click()
  await page.waitForTimeout(400)

  const lineChart = page.locator('.recharts-line')
  if ((await lineChart.count()) === 0) {
    report('HIGH', '일별 매출 차트', 'Line 차트(recharts-line) 미렌더')
  }

  await page.getByRole('button', { name: '메뉴 분석' }).click()
  await page.waitForTimeout(400)

  await page.locator('input[type="text"]').fill('에스프레소')
  await page.locator('form').locator('input[type="number"]').nth(0).fill('10')
  await page.locator('form').locator('input[type="number"]').nth(1).fill('4000')
  await page.locator('form').locator('input[type="number"]').nth(2).fill('500')
  await page.getByRole('button', { name: '저장', exact: true }).click()
  await page.waitForTimeout(500)

  const pieChart = page.locator('.recharts-pie')
  if ((await pieChart.count()) === 0) {
    report('HIGH', '메뉴 비중 차트', 'Pie 차트(recharts-pie) 미렌더')
  }

  const menuMain = await page.locator('main').textContent()
  if (!menuMain?.includes('메뉴 매출 비중')) {
    report('MEDIUM', '메뉴 비중 차트', '차트 제목 미표시')
  }

  // --- 7. 유효성 검사 ---
  console.log('\n=== 7. 유효성 검사 ===')

  await page.getByRole('button', { name: '일별 정산' }).click()
  await page.waitForTimeout(300)
  await page.fill('input[type="date"]', '2026-05-25')
  await page.locator('input[type="number"]').nth(0).fill('0')
  await page.locator('input[type="number"]').nth(1).fill('0')
  await page.locator('input[type="number"]').nth(2).fill('0')
  await page.locator('input[type="number"]').nth(3).fill('0')
  await page.getByRole('button', { name: '정산 저장' }).click()
  await page.waitForTimeout(400)

  const validationText = await page.locator('form').textContent()
  if (!validationText?.includes('매출은 0보다')) {
    report('HIGH', '유효성', '매출 0원 저장 차단 메시지 없음')
  }

  await page.getByRole('button', { name: '메뉴 분석' }).click()
  await page.waitForTimeout(300)
  await page.locator('input[type="text"]').fill('   ')
  await page.locator('form').locator('input[type="number"]').nth(0).fill('0')
  await page.getByRole('button', { name: '저장', exact: true }).click()
  await page.waitForTimeout(400)

  const menuFormText = await page.locator('form').first().textContent()
  if (!menuFormText?.includes('메뉴명') && !menuFormText?.includes('수량')) {
    report('HIGH', '유효성', '메뉴 빈값/0수량 저장 차단 메시지 없음')
  }

  // --- 8. 다크 모드 ---
  console.log('\n=== 8. 다크 모드 ===')

  const toggle = page.getByRole('button', { name: /다크 모드|라이트 모드/ })
  if ((await toggle.count()) === 0) {
    report('CRITICAL', '다크 모드', '토글 버튼 없음')
  } else {
    await toggle.click()
    await page.waitForTimeout(200)

    const isDark = await page.evaluate(() =>
      document.documentElement.classList.contains('dark')
    )
    if (!isDark) {
      report('HIGH', '다크 모드', '토글 후 html.dark 클래스 미적용')
    }

    const themeStored = await page.evaluate(() => localStorage.getItem('cafe-theme'))
    if (themeStored !== 'dark') {
      report('HIGH', '다크 모드', `cafe-theme 저장값 기대 dark, 실제 ${themeStored}`)
    }

    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForSelector('text=불러오는 중', { state: 'hidden', timeout: 15000 }).catch(() => {})

    const persisted = await page.evaluate(() =>
      document.documentElement.classList.contains('dark')
    )
    if (!persisted) {
      report('HIGH', '다크 모드', '새로고침 후 테마 미유지')
    }

    await toggle.click()
    await page.waitForTimeout(200)
    const isLight = await page.evaluate(() =>
      !document.documentElement.classList.contains('dark')
    )
    if (!isLight) {
      report('MEDIUM', '다크 모드', '라이트 모드 복귀 실패')
    }
  }

  // --- 기존 UAT 핵심 회귀 (간략) ---
  console.log('\n=== 회귀: 기존 탭 ===')
  for (const tab of ['월별 집계', '손익분기점']) {
    await page.getByRole('button', { name: tab }).click()
    await page.waitForTimeout(300)
    const main = await page.locator('main').textContent()
    if (!main || main.length < 20) {
      report('HIGH', '회귀', `${tab} 탭 콘텐츠 비어 있음`)
    }
  }

  await browser.close()
  printSummary()
  process.exit(issues.some((i) => i.severity === 'CRITICAL' || i.severity === 'HIGH') ? 1 : 0)
}

function printSummary() {
  console.log('\n========== feature-verify 요약 ==========')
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
