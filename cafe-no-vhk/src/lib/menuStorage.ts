import type { MenuSale, MenuSaleInput } from '@/types/menu'

const STORAGE_KEY = 'cafe-menu-sales'

function readAll(): MenuSale[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as MenuSale[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export type StorageError = 'QUOTA_EXCEEDED' | 'WRITE_FAILED'

function writeAll(sales: MenuSale[]): { ok: true } | { ok: false; error: StorageError } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sales))
    return { ok: true }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      return { ok: false, error: 'QUOTA_EXCEEDED' }
    }
    return { ok: false, error: 'WRITE_FAILED' }
  }
}

export function getMenuSales(): MenuSale[] {
  return readAll().sort((a, b) => b.date.localeCompare(a.date))
}

export type SaveMenuSaleResult =
  | { ok: true; sale: MenuSale }
  | { ok: false; error: 'NOT_FOUND' | StorageError }

export function saveMenuSale(input: MenuSaleInput, editingId?: string): SaveMenuSaleResult {
  const sales = readAll()

  if (editingId) {
    const index = sales.findIndex((item) => item.id === editingId)
    if (index < 0) return { ok: false, error: 'NOT_FOUND' }

    const record: MenuSale = {
      ...sales[index],
      ...input,
    }
    sales[index] = record
    const writeResult = writeAll(sales)
    if (!writeResult.ok) return { ok: false, error: writeResult.error }
    return { ok: true, sale: record }
  }

  const record: MenuSale = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: new Date().toISOString(),
  }
  sales.push(record)
  const writeResult = writeAll(sales)
  if (!writeResult.ok) return { ok: false, error: writeResult.error }
  return { ok: true, sale: record }
}

export function deleteMenuSale(id: string): { ok: true } | { ok: false; error: StorageError } {
  return writeAll(readAll().filter((item) => item.id !== id))
}

export type ImportMenuSalesResult =
  | { ok: true; count: number }
  | { ok: false; error: StorageError }

export function importMenuSales(
  incoming: MenuSale[],
  mode: 'merge' | 'replace'
): ImportMenuSalesResult {
  const existing = readAll()
  const merged = mode === 'replace' ? incoming : [...existing, ...incoming]
  const writeResult = writeAll(merged)
  if (!writeResult.ok) return { ok: false, error: writeResult.error }
  return { ok: true, count: incoming.length }
}
