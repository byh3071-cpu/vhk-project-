import type { MenuSale } from '@/types/menu'

export type MenuAggregate = {
  menuName: string
  quantity: number
  revenue: number
  cost: number
}

export function aggregateMenuSales(sales: MenuSale[]): MenuAggregate[] {
  const map = new Map<string, MenuAggregate>()

  for (const s of sales) {
    const name = s.menuName.trim()
    const cur = map.get(name) ?? { menuName: name, quantity: 0, revenue: 0, cost: 0 }
    cur.quantity += s.quantity
    cur.revenue += s.quantity * s.unitPrice
    cur.cost += s.quantity * s.unitCost
    map.set(name, cur)
  }

  return [...map.values()]
}

export type MenuRankings = {
  bestByQuantity: MenuAggregate[]
  bestByRevenue: MenuAggregate[]
  lowPerformers: MenuAggregate[]
}

export function rankMenus(aggregates: MenuAggregate[], topN = 3): MenuRankings {
  const byQty = [...aggregates].sort((a, b) => b.quantity - a.quantity)
  const byRev = [...aggregates].sort((a, b) => b.revenue - a.revenue)
  const low = [...aggregates].sort((a, b) => a.quantity - b.quantity)

  return {
    bestByQuantity: byQty.slice(0, topN),
    bestByRevenue: byRev.slice(0, topN),
    lowPerformers: low.slice(0, topN),
  }
}
