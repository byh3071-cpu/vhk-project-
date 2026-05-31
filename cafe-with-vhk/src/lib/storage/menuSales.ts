import type { MenuSale, MenuSaleInput } from '@/types/menu'

const KEY = 'cafe-menu-sales'

export function loadMenuSales(): MenuSale[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as MenuSale[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveMenuSales(list: MenuSale[]): void {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function addMenuSale(input: MenuSaleInput): MenuSale[] {
  const record: MenuSale = {
    id: crypto.randomUUID(),
    date: input.date,
    menuName: input.menuName.trim(),
    quantity: input.quantity,
    unitPrice: input.unitPrice,
    unitCost: input.unitCost,
    createdAt: new Date().toISOString(),
  }
  const next = [...loadMenuSales(), record].sort((a, b) => b.date.localeCompare(a.date))
  saveMenuSales(next)
  return next
}

export function deleteMenuSale(id: string): MenuSale[] {
  const next = loadMenuSales().filter((s) => s.id !== id)
  saveMenuSales(next)
  return next
}
