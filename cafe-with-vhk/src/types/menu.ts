export type MenuSale = {
  id: string
  date: string
  menuName: string
  quantity: number
  unitPrice: number
  unitCost: number
  createdAt: string
}

export type MenuSaleInput = {
  date: string
  menuName: string
  quantity: number
  unitPrice: number
  unitCost: number
}
