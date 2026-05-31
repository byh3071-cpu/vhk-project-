import { buildSettlement } from '@/lib/calc'
import { parseCsv, toCsv } from '@/lib/csv/parse'
import { isValidDate, parseAmount, validateSettlementInput } from '@/lib/validation'
import type { Settlement, SettlementInput } from '@/types/settlement'

const HEADERS = ['date', 'revenue', 'cost', 'laborCost', 'otherCost'] as const

export function exportSettlementsCsv(list: Settlement[]): string {
  const rows: string[][] = [HEADERS.slice()]
  for (const s of [...list].sort((a, b) => a.date.localeCompare(b.date))) {
    rows.push([
      s.date,
      String(s.revenue),
      String(s.cost),
      String(s.laborCost),
      String(s.otherCost),
    ])
  }
  return toCsv(rows)
}

export type CsvImportResult<T> =
  | { ok: true; data: T[] }
  | { ok: false; message: string }

export function importSettlementsCsv(text: string): CsvImportResult<Settlement> {
  const rows = parseCsv(text.trim())
  if (rows.length === 0) {
    return { ok: false, message: 'CSV 파일이 비어 있습니다.' }
  }

  const header = rows[0].map((h) => h.toLowerCase())
  const expected = HEADERS as unknown as string[]
  const headerOk =
    header.length === expected.length && expected.every((h, i) => header[i] === h)

  if (!headerOk) {
    return {
      ok: false,
      message: `헤더가 올바르지 않습니다. 필요: ${expected.join(',')}`,
    }
  }

  const data: Settlement[] = []
  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i]
    if (cols.length < 5) {
      return { ok: false, message: `${i + 1}행: 열 개수가 부족합니다.` }
    }

    const [date, revS, costS, laborS, otherS] = cols
    if (!isValidDate(date)) {
      return { ok: false, message: `${i + 1}행: 날짜 형식이 올바르지 않습니다 (${date}).` }
    }

    const revenue = parseAmount(revS)
    const cost = parseAmount(costS)
    const laborCost = parseAmount(laborS)
    const otherCost = parseAmount(otherS)

    if (revenue === null || cost === null || laborCost === null || otherCost === null) {
      return { ok: false, message: `${i + 1}행: 금액은 숫자여야 합니다.` }
    }

    const input: SettlementInput = { date, revenue, cost, laborCost, otherCost }
    const err = validateSettlementInput(input)
    if (err) {
      return { ok: false, message: `${i + 1}행: ${err}` }
    }

    data.push(buildSettlement(input))
  }

  data.sort((a, b) => b.date.localeCompare(a.date))
  return { ok: true, data }
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
