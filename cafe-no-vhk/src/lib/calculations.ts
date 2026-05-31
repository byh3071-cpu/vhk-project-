import { calcMarginRate, calcNetProfit } from '@/types/settlement'
import type { Settlement } from '@/types/settlement'
import type { MenuSale, MenuStats } from '@/types/menu'

export interface MonthlySummary {
  month: string
  revenue: number
  cost: number
  laborCost: number
  otherCost: number
  netProfit: number
  marginRate: number
  days: number
}

export interface MonthComparison {
  current: MonthlySummary
  previous: MonthlySummary | null
  revenueChange: number
  revenueChangeRate: number
  profitChange: number
  profitChangeRate: number
}

export function getMonthKey(date: string): string {
  return date.slice(0, 7)
}

export function summarizeMonth(settlements: Settlement[], month: string): MonthlySummary {
  const items = settlements.filter((item) => getMonthKey(item.date) === month)

  const revenue = items.reduce((sum, item) => sum + item.revenue, 0)
  const cost = items.reduce((sum, item) => sum + item.cost, 0)
  const laborCost = items.reduce((sum, item) => sum + item.laborCost, 0)
  const otherCost = items.reduce((sum, item) => sum + item.otherCost, 0)
  const netProfit = items.reduce((sum, item) => sum + item.netProfit, 0)

  return {
    month,
    revenue,
    cost,
    laborCost,
    otherCost,
    netProfit,
    marginRate: calcMarginRate(revenue, netProfit),
    days: items.length,
  }
}

export function compareMonths(
  settlements: Settlement[],
  month: string
): MonthComparison {
  const current = summarizeMonth(settlements, month)
  const [year, mon] = month.split('-').map(Number)
  const prevDate = new Date(year, mon - 2, 1)
  const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`
  const previous = summarizeMonth(settlements, prevMonth)

  const hasPrevious = previous.days > 0
  const revenueChange = current.revenue - (hasPrevious ? previous.revenue : 0)
  const profitChange = current.netProfit - (hasPrevious ? previous.netProfit : 0)

  return {
    current,
    previous: hasPrevious ? previous : null,
    revenueChange,
    revenueChangeRate: hasPrevious && previous.revenue > 0
      ? (revenueChange / previous.revenue) * 100
      : 0,
    profitChange,
    profitChangeRate: hasPrevious && previous.netProfit !== 0
      ? (profitChange / Math.abs(previous.netProfit)) * 100
      : 0,
  }
}

export function getAvailableMonths(settlements: Settlement[]): string[] {
  const months = new Set(settlements.map((item) => getMonthKey(item.date)))
  return [...months].sort((a, b) => b.localeCompare(a))
}

export function analyzeMenus(sales: MenuSale[]): MenuStats[] {
  const map = new Map<string, MenuStats>()

  for (const sale of sales) {
    const existing = map.get(sale.menuName) ?? {
      menuName: sale.menuName,
      totalQuantity: 0,
      totalRevenue: 0,
      totalCost: 0,
      marginRate: 0,
    }

    existing.totalQuantity += sale.quantity
    existing.totalRevenue += sale.quantity * sale.unitPrice
    existing.totalCost += sale.quantity * sale.unitCost
    map.set(sale.menuName, existing)
  }

  return [...map.values()]
    .map((item) => ({
      ...item,
      marginRate:
        item.totalRevenue > 0
          ? ((item.totalRevenue - item.totalCost) / item.totalRevenue) * 100
          : 0,
    }))
    .sort((a, b) => b.totalQuantity - a.totalQuantity)
}

export interface BepInput {
  fixedCosts: number
  variableCostRate: number
}

export interface BepResult {
  breakEvenRevenue: number
  dailyBreakEven: number
  contributionMarginRate: number
}

export function calcBep({ fixedCosts, variableCostRate }: BepInput): BepResult {
  const contributionMarginRate = 100 - variableCostRate

  if (contributionMarginRate <= 0) {
    return { breakEvenRevenue: 0, dailyBreakEven: 0, contributionMarginRate }
  }

  const breakEvenRevenue = fixedCosts / (contributionMarginRate / 100)

  return {
    breakEvenRevenue,
    dailyBreakEven: breakEvenRevenue / 30,
    contributionMarginRate,
  }
}

export function deriveBepFromSettlements(settlements: Settlement[], month: string): BepInput {
  const summary = summarizeMonth(settlements, month)

  if (summary.revenue <= 0) {
    return { fixedCosts: 0, variableCostRate: 0 }
  }

  return {
    fixedCosts: summary.laborCost + summary.otherCost,
    variableCostRate: (summary.cost / summary.revenue) * 100,
  }
}

export function normalizeSettlement(raw: Partial<Settlement> & Pick<Settlement, 'id' | 'date'>): Settlement {
  const revenue = raw.revenue ?? 0
  const cost = raw.cost ?? 0
  const laborCost = raw.laborCost ?? 0
  const otherCost = raw.otherCost ?? 0
  const netProfit = calcNetProfit(revenue, cost, laborCost, otherCost)

  return {
    id: raw.id,
    date: raw.date,
    revenue,
    cost,
    laborCost,
    otherCost,
    netProfit,
    marginRate: calcMarginRate(revenue, netProfit),
    createdAt: raw.createdAt ?? new Date().toISOString(),
  }
}
