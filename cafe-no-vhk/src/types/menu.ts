export interface MenuSale {
  id: string
  date: string
  menuName: string
  quantity: number
  unitPrice: number
  unitCost: number
  createdAt: string
}

export interface MenuSaleInput {
  date: string
  menuName: string
  quantity: number
  unitPrice: number
  unitCost: number
}

export interface MenuStats {
  menuName: string
  totalQuantity: number
  totalRevenue: number
  totalCost: number
  marginRate: number
}
