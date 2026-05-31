export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('ko-KR', {
    style: 'currency',
    currency: 'KRW',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDate(date: string): string {
  const [year, month, day] = date.split('-')
  return `${year}년 ${Number(month)}월 ${Number(day)}일`
}

export function formatMonth(month: string): string {
  const [year, mon] = month.split('-')
  return `${year}년 ${Number(mon)}월`
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`
}

export function formatChange(value: number, isPercent = false): string {
  const prefix = value > 0 ? '+' : ''
  if (isPercent) return `${prefix}${value.toFixed(1)}%`
  return `${prefix}${formatCurrency(value)}`
}

export function todayString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function currentMonthString(): string {
  return todayString().slice(0, 7)
}
