import { chromium } from 'playwright'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const BASE = 'http://localhost:3001'
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const issues = []

function fail(msg) {
  issues.push(msg)
  console.log(`[FAIL] ${msg}`)
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.evaluate(() => localStorage.clear())
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('text=불러오는 중', { state: 'hidden', timeout: 15000 }).catch(() => {})

  // merge: seed settlement, import same date overwrite
  await page.getByRole('button', { name: '일별 정산' }).click()
  await page.fill('input[type="date"]', '2026-06-01')
  await page.locator('input[type="number"]').nth(0).fill('100000')
  await page.getByRole('button', { name: '정산 저장' }).click()
  await page.waitForTimeout(400)

  const dupPath = path.join(__dirname, '.tmp-dup.csv')
  fs.writeFileSync(
    dupPath,
    'date,revenue,cost,laborCost,otherCost\n2026-06-01,200000,50000,40000,10000'
  )
  await page.getByRole('button', { name: '데이터' }).click()
  await page.waitForTimeout(300)
  await page.locator('input[type="file"]').setInputFiles(dupPath)
  await page.waitForTimeout(700)
  fs.unlinkSync(dupPath)

  const revenue = await page.evaluate(() => {
    const items = JSON.parse(localStorage.getItem('cafe-settlements') || '[]')
    return items.find((s) => s.date === '2026-06-01')?.revenue
  })
  if (revenue !== 200000) fail(`병합 덮어쓰기: 매출 기대 200000, 실제 ${revenue}`)

  const count = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('cafe-settlements') || '[]').length
  )
  if (count !== 1) fail(`병합 후 정산 건수 기대 1, 실제 ${count}`)

  // menu CSV import
  const menuPath = path.join(__dirname, '.tmp-menu.csv')
  fs.writeFileSync(
    menuPath,
    'date,menuName,quantity,unitPrice,unitCost\n2026-06-02,라떼,5,5000,1000'
  )
  await page.locator('input[type="file"]').setInputFiles(menuPath)
  await page.waitForTimeout(700)
  fs.unlinkSync(menuPath)

  const menuCount = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('cafe-menu-sales') || '[]').length
  )
  if (menuCount !== 1) fail(`메뉴 CSV import: 기대 1건, 실제 ${menuCount}`)

  const menuName = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('cafe-menu-sales') || '[]')[0]?.menuName
  )
  if (menuName !== '라떼') fail(`메뉴명 기대 라떼, 실제 ${menuName}`)

  await browser.close()

  if (issues.length === 0) {
    console.log('extra-verify: 모두 통과')
    process.exit(0)
  }
  process.exit(1)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
