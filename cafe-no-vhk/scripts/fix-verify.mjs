import { chromium } from 'playwright'

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
let ok = 0
let fail = 0

function check(name, cond) {
  if (cond) {
    ok++
    console.log('OK:', name)
  } else {
    fail++
    console.log('FAIL:', name)
  }
}

await page.goto('http://localhost:3001', { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(1000)

await page.fill('input[type=date]', '2026-05-15')
await page.locator('input[type=number]').nth(0).fill('500000')
await page.getByRole('button', { name: '정산 저장' }).click()
await page.waitForTimeout(600)
await page.fill('input[type=date]', '2026-05-15')
await page.locator('input[type=number]').nth(0).fill('888888')
await page.getByRole('button', { name: '정산 저장' }).click()
await page.waitForTimeout(600)
const rev = await page.evaluate(() => JSON.parse(localStorage.getItem('cafe-settlements'))[0].revenue)
check('888888 overwrite', rev === 888888)

await page.evaluate(() => {
  localStorage.setItem('cafe-settlements', JSON.stringify([
    { id: 'a', date: '2026-04-05', revenue: 300000, cost: 80000, laborCost: 80000, otherCost: 10000, netProfit: 130000, marginRate: 43.3, createdAt: '' },
  ]))
})
await page.reload({ waitUntil: 'networkidle' })
await page.waitForTimeout(1000)
await page.getByRole('button', { name: '월별 집계' }).click()
await page.selectOption('select', '2026-04')
await page.waitForTimeout(300)
const mom = await page.locator('section').first().innerText()
check('no empty parens', !mom.includes('()'))
check('no previous dash', mom.includes('전월 대비 —'))

await page.getByRole('button', { name: '손익분기점' }).click()
await page.waitForTimeout(300)
await page.selectOption('select', '2026-04')
await page.getByRole('button', { name: '데이터 불러오기' }).click()
await page.waitForTimeout(300)
const fixed = await page.locator('input[placeholder*="인건비"]').inputValue()
check('BEP load april', Number(fixed) === 90000)

const localDate = await page.evaluate(() => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
})
await page.getByRole('button', { name: '일별 정산' }).click()
await page.waitForTimeout(300)
const defaultDate = await page.locator('input[type=date]').inputValue()
check('local today date', defaultDate === localDate)

console.log(`\nResult: ${ok} ok, ${fail} fail`)
await browser.close()
process.exit(fail > 0 ? 1 : 0)
