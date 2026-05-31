import type { MenuSaleInput } from '@/types/menu'
import type { SettlementInput } from '@/types/settlement'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export type ValidationResult =
  | { ok: true }
  | { ok: false; message: string }

function isValidDateString(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

export function validateDate(value: string): ValidationResult {
  if (!value.trim()) return { ok: false, message: '날짜를 입력하세요.' }
  if (!isValidDateString(value)) return { ok: false, message: '올바른 날짜 형식(YYYY-MM-DD)이 아닙니다.' }
  return { ok: true }
}

export function validateSettlementInput(input: SettlementInput): ValidationResult {
  const dateResult = validateDate(input.date)
  if (!dateResult.ok) return dateResult

  if (!isNonNegativeNumber(input.revenue) || input.revenue <= 0) {
    return { ok: false, message: '매출은 0보다 커야 합니다.' }
  }
  if (!isNonNegativeNumber(input.cost)) {
    return { ok: false, message: '원가는 0 이상의 숫자여야 합니다.' }
  }
  if (!isNonNegativeNumber(input.laborCost)) {
    return { ok: false, message: '인건비는 0 이상의 숫자여야 합니다.' }
  }
  if (!isNonNegativeNumber(input.otherCost)) {
    return { ok: false, message: '기타비용은 0 이상의 숫자여야 합니다.' }
  }

  return { ok: true }
}

export function validateMenuSaleInput(input: MenuSaleInput): ValidationResult {
  const dateResult = validateDate(input.date)
  if (!dateResult.ok) return dateResult

  if (!input.menuName.trim()) {
    return { ok: false, message: '메뉴명을 입력하세요.' }
  }
  if (!Number.isFinite(input.quantity) || input.quantity < 1) {
    return { ok: false, message: '판매 수량은 1 이상이어야 합니다.' }
  }
  if (!isNonNegativeNumber(input.unitPrice) || input.unitPrice <= 0) {
    return { ok: false, message: '판매 단가는 0보다 커야 합니다.' }
  }
  if (!isNonNegativeNumber(input.unitCost)) {
    return { ok: false, message: '원가 단가는 0 이상의 숫자여야 합니다.' }
  }

  return { ok: true }
}

export function parseAmountInput(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return 0
  const parsed = Number(trimmed.replace(/,/g, ''))
  if (!Number.isFinite(parsed)) return null
  return parsed
}
