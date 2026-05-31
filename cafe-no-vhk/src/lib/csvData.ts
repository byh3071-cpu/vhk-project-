import { normalizeSettlement } from '@/lib/calculations'
import { validateMenuSaleInput, validateSettlementInput } from '@/lib/validation'
import type { MenuSale, MenuSaleInput } from '@/types/menu'
import type { Settlement, SettlementInput } from '@/types/settlement'

const SETTLEMENT_HEADERS = ['date', 'revenue', 'cost', 'laborCost', 'otherCost'] as const
const MENU_HEADERS = ['date', 'menuName', 'quantity', 'unitPrice', 'unitCost'] as const

export type CsvImportMode = 'merge' | 'replace'

export type CsvImportResult =
  | { ok: true; count: number }
  | { ok: false; errors: string[] }

function escapeCsvField(value: string | number): string {
  const str = String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function rowToCsv(fields: (string | number)[]): string {
  return fields.map(escapeCsvField).join(',')
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"'
        i++
      } else if (char === '"') {
        inQuotes = false
      } else {
        current += char
      }
    } else if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      fields.push(current)
      current = ''
    } else {
      current += char
    }
  }
  fields.push(current)
  return fields
}

function parseCsv(text: string): { headers: string[]; rows: string[][] } {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  if (lines.length === 0) {
    return { headers: [], rows: [] }
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim())
  const rows = lines.slice(1).map(parseCsvLine)
  return { headers, rows }
}

function parseNumber(value: string, label: string, row: number): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return 0
  const num = Number(trimmed.replace(/,/g, ''))
  if (!Number.isFinite(num)) {
    throw new Error(`${row}행: ${label}은(는) 숫자여야 합니다.`)
  }
  return num
}

function headersMatch(actual: string[], expected: readonly string[]): boolean {
  if (actual.length !== expected.length) return false
  return expected.every((header, index) => actual[index]?.toLowerCase() === header.toLowerCase())
}

export function exportSettlementsCsv(settlements: Settlement[]): string {
  const lines = [
    rowToCsv([...SETTLEMENT_HEADERS]),
    ...settlements
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) =>
        rowToCsv([item.date, item.revenue, item.cost, item.laborCost, item.otherCost])
      ),
  ]
  return lines.join('\n')
}

export function exportMenuSalesCsv(sales: MenuSale[]): string {
  const lines = [
    rowToCsv([...MENU_HEADERS]),
    ...sales
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) =>
        rowToCsv([
          item.date,
          item.menuName,
          item.quantity,
          item.unitPrice,
          item.unitCost,
        ])
      ),
  ]
  return lines.join('\n')
}

export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export function parseSettlementsCsv(text: string): CsvImportResult & { data?: Settlement[] } {
  const { headers, rows } = parseCsv(text)

  if (!headersMatch(headers, SETTLEMENT_HEADERS)) {
    return {
      ok: false,
      errors: [`헤더가 올바르지 않습니다. 필요: ${SETTLEMENT_HEADERS.join(', ')}`],
    }
  }

  const errors: string[] = []
  const data: Settlement[] = []

  rows.forEach((row, index) => {
    const rowNum = index + 2
    try {
      const [date, revenueRaw, costRaw, laborRaw, otherRaw] = row
      const input: SettlementInput = {
        date: date?.trim() ?? '',
        revenue: parseNumber(revenueRaw ?? '', '매출', rowNum) ?? 0,
        cost: parseNumber(costRaw ?? '', '원가', rowNum) ?? 0,
        laborCost: parseNumber(laborRaw ?? '', '인건비', rowNum) ?? 0,
        otherCost: parseNumber(otherRaw ?? '', '기타비용', rowNum) ?? 0,
      }

      const validation = validateSettlementInput(input)
      if (!validation.ok) {
        errors.push(`${rowNum}행: ${validation.message}`)
        return
      }

      data.push(
        normalizeSettlement({
          id: crypto.randomUUID(),
          ...input,
          createdAt: new Date().toISOString(),
        })
      )
    } catch (err) {
      errors.push(err instanceof Error ? err.message : `${rowNum}행: 파싱 오류`)
    }
  })

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, count: data.length, data }
}

export function parseMenuSalesCsv(text: string): CsvImportResult & { data?: MenuSale[] } {
  const { headers, rows } = parseCsv(text)

  if (!headersMatch(headers, MENU_HEADERS)) {
    return {
      ok: false,
      errors: [`헤더가 올바르지 않습니다. 필요: ${MENU_HEADERS.join(', ')}`],
    }
  }

  const errors: string[] = []
  const data: MenuSale[] = []

  rows.forEach((row, index) => {
    const rowNum = index + 2
    try {
      const [date, menuName, qtyRaw, priceRaw, costRaw] = row
      const input: MenuSaleInput = {
        date: date?.trim() ?? '',
        menuName: (menuName ?? '').trim(),
        quantity: parseNumber(qtyRaw ?? '', '수량', rowNum) ?? 0,
        unitPrice: parseNumber(priceRaw ?? '', '판매 단가', rowNum) ?? 0,
        unitCost: parseNumber(costRaw ?? '', '원가 단가', rowNum) ?? 0,
      }

      const validation = validateMenuSaleInput(input)
      if (!validation.ok) {
        errors.push(`${rowNum}행: ${validation.message}`)
        return
      }

      data.push({
        id: crypto.randomUUID(),
        ...input,
        createdAt: new Date().toISOString(),
      })
    } catch (err) {
      errors.push(err instanceof Error ? err.message : `${rowNum}행: 파싱 오류`)
    }
  })

  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, count: data.length, data }
}

export function detectCsvType(text: string): 'settlements' | 'menu' | 'unknown' {
  const { headers } = parseCsv(text)
  if (headersMatch(headers, SETTLEMENT_HEADERS)) return 'settlements'
  if (headersMatch(headers, MENU_HEADERS)) return 'menu'
  return 'unknown'
}
