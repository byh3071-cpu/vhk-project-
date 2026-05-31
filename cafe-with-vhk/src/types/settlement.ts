export type Settlement = {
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

export type SettlementInput = {
  date: string
  revenue: number
  cost: number
  laborCost: number
  otherCost: number
}
