export interface Settlement {
  id: string
  date: string
  revenue: number
  cost: number
  laborCost: number
  otherCost: number
  netProfit: number
  marginRate: number
  createdAt: string
}

export interface SettlementInput {
  date: string
  revenue: number
  cost: number
  laborCost: number
  otherCost: number
}

export function calcNetProfit(
  revenue: number,
  cost: number,
  laborCost: number,
  otherCost: number
): number {
  return revenue - cost - laborCost - otherCost
}

export function calcMarginRate(revenue: number, netProfit: number): number {
  if (revenue <= 0) return 0
  return (netProfit / revenue) * 100
}
