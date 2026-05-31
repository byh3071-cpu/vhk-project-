import { parseCsv, toCsv } from '@/lib/csv/parse'
import { isValidDate, parseAmount, validateMenuSaleInput } from '@/lib/validation'
import type { MenuSale, MenuSaleInput } from '@/types/menu'

const HEADERS = ['date', 'menuName', 'quantity', 'unitPrice', 'unitCost'] as const

export function exportMenuCsv(list: MenuSale[]): string {
  const rows: string[][] = [HEADERS.slice()]
  for (const s of [...list].sort((a, b) => a.date.localeCompare(b.date))) {
    rows.push([
      s.date,
      s.menuName,
      String(s.quantity),
      String(s.unitPrice),
      String(s.unitCost),
    ])
  }
  return toCsv(rows)
}

export type CsvImportResult<T> =
  | { ok: true; data: T[] }
  | { ok: false; message: string }

export function importMenuCsv(text: string): CsvImportResult<MenuSale> {
  const rows = parseCsv(text.trim())
  if (rows.length === 0) {
    return { ok: false, message: 'CSV 파일이 비어 있습니다.' }
  }

  const header = rows[0].map((h) => h.toLowerCase())
  const expected = ['date', 'menuname', 'quantity', 'unitprice', 'unitcost']
  const headerOk =
    header.length === expected.length && expected.every((h, i) => header[i] === h)

  if (!headerOk) {
    return {
      ok: false,
      message: `헤더가 올바르지 않습니다. 필요: date,menuName,quantity,unitPrice,unitCost`,
    }
  }

  const data: MenuSale[] = []
  const now = new Date().toISOString()

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i]
    if (cols.length < 5) {
      return { ok: false, message: `${i + 1}행: 열 개수가 부족합니다.` }
    }

    const [date, menuName, qtyS, priceS, costS] = cols
    if (!isValidDate(date)) {
      return { ok: false, message: `${i + 1}행: 날짜 형식이 올바르지 않습니다.` }
    }

    const quantity = parseAmount(qtyS)
    const unitPrice = parseAmount(priceS)
    const unitCost = parseAmount(costS)

    if (quantity === null || unitPrice === null || unitCost === null) {
      return { ok: false, message: `${i + 1}행: 숫자 필드를 확인하세요.` }
    }

    const input: MenuSaleInput = {
      date,
      menuName,
      quantity,
      unitPrice,
      unitCost,
    }
    const err = validateMenuSaleInput(input)
    if (err) {
      return { ok: false, message: `${i + 1}행: ${err}` }
    }

    data.push({
      id: crypto.randomUUID(),
      date,
      menuName: menuName.trim(),
      quantity,
      unitPrice,
      unitCost,
      createdAt: now,
    })
  }

  data.sort((a, b) => b.date.localeCompare(a.date))
  return { ok: true, data }
}
