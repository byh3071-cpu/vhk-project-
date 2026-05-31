import type { Settlement, SettlementInput } from '@/types/settlement'

export function calcNetProfit(input: Pick<SettlementInput, 'revenue' | 'cost' | 'laborCost' | 'otherCost'>): number {
  return input.revenue - input.cost - input.laborCost - input.otherCost
}

export function calcMarginRate(revenue: number, netProfit: number): number {
  if (revenue <= 0) return 0
  return (netProfit / revenue) * 100
}

export function buildSettlement(input: SettlementInput, id?: string, createdAt?: string): Settlement {
  const netProfit = calcNetProfit(input)
  return {
    id: id ?? crypto.randomUUID(),
    ...input,
    netProfit,
    marginRate: calcMarginRate(input.revenue, netProfit),
    createdAt: createdAt ?? new Date().toISOString(),
  }
}

export type MonthlyAggregate = {
  month: string
  revenue: number
  cost: number
  laborCost: number
  otherCost: number
  netProfit: number
}

export function aggregateByMonth(settlements: Settlement[]): MonthlyAggregate[] {
  const map = new Map<string, MonthlyAggregate>()

  for (const s of settlements) {
    const month = s.date.slice(0, 7)
    const cur = map.get(month) ?? {
      month,
      revenue: 0,
      cost: 0,
      laborCost: 0,
      otherCost: 0,
      netProfit: 0,
    }
    cur.revenue += s.revenue
    cur.cost += s.cost
    cur.laborCost += s.laborCost
    cur.otherCost += s.otherCost
    cur.netProfit += s.netProfit
    map.set(month, cur)
  }

  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month))
}

export type MonthComparison = {
  delta: number
  rate: number | null
  direction: 'up' | 'down' | 'flat' | 'none'
}

export function compareToPreviousMonth(
  current: number,
  previous: number | undefined,
): MonthComparison {
  if (previous === undefined) {
    return { delta: 0, rate: null, direction: 'none' }
  }
  const delta = current - previous
  if (delta === 0) return { delta: 0, rate: 0, direction: 'flat' }
  const rate = previous === 0 ? null : (delta / previous) * 100
  return {
    delta,
    rate,
    direction: delta > 0 ? 'up' : 'down',
  }
}
