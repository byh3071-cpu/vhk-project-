import type { MenuSaleInput } from '@/types/menu'
import type { SettlementInput } from '@/types/settlement'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function isValidDate(date: string): boolean {
  if (!DATE_RE.test(date)) return false
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

export function parseAmount(value: string): number | null {
  const n = Number(value.trim())
  if (!Number.isFinite(n)) return null
  return n
}

export function validateSettlementInput(input: SettlementInput): string | null {
  if (!isValidDate(input.date)) return '올바른 날짜(YYYY-MM-DD)를 입력하세요.'
  if (input.revenue <= 0) return '매출은 0보다 커야 합니다.'
  if (input.cost < 0 || input.laborCost < 0 || input.otherCost < 0) {
    return '비용은 0 이상이어야 합니다.'
  }
  return null
}

export function validateMenuSaleInput(input: MenuSaleInput): string | null {
  if (!isValidDate(input.date)) return '올바른 날짜(YYYY-MM-DD)를 입력하세요.'
  if (!input.menuName.trim()) return '메뉴명을 입력하세요.'
  if (input.quantity < 1) return '수량은 1 이상이어야 합니다.'
  if (input.unitPrice <= 0) return '단가는 0보다 커야 합니다.'
  if (input.unitCost < 0) return '원가는 0 이상이어야 합니다.'
  return null
}

export function validateAmountField(
  value: string,
  options?: { required?: boolean; min?: number },
): string | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return options?.required !== false ? '값을 입력하세요.' : null
  }
  const n = parseAmount(trimmed)
  if (n === null) return '숫자로 입력하세요.'
  if (n < 0) return '음수는 입력할 수 없습니다.'
  if (options?.min !== undefined && n < options.min) {
    return `${options.min} 이상이어야 합니다.`
  }
  return null
}

export function validateRequiredText(value: string, label: string): string | null {
  if (!value.trim()) return `${label}을(를) 입력하세요.`
  return null
}
