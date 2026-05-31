import { normalizeSettlement } from '@/lib/calculations'
import { todayString } from '@/lib/format'
import type { Settlement, SettlementInput } from '@/types/settlement'
import { calcMarginRate, calcNetProfit } from '@/types/settlement'

const STORAGE_KEY = 'cafe-settlements'

function readAll(): Settlement[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Partial<Settlement>[]
    if (!Array.isArray(parsed)) return []
    return parsed.map((item) =>
      normalizeSettlement({
        id: item.id ?? crypto.randomUUID(),
        date: item.date ?? todayString(),
        revenue: item.revenue,
        cost: item.cost,
        laborCost: item.laborCost,
        otherCost: item.otherCost,
        netProfit: item.netProfit,
        marginRate: item.marginRate,
        createdAt: item.createdAt,
      })
    )
  } catch {
    return []
  }
}

export type StorageError = 'QUOTA_EXCEEDED' | 'WRITE_FAILED'

function writeAll(settlements: Settlement[]): { ok: true } | { ok: false; error: StorageError } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settlements))
    return { ok: true }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      return { ok: false, error: 'QUOTA_EXCEEDED' }
    }
    return { ok: false, error: 'WRITE_FAILED' }
  }
}

function buildRecord(
  input: SettlementInput,
  base?: Pick<Settlement, 'id' | 'createdAt'>
): Settlement {
  const netProfit = calcNetProfit(input.revenue, input.cost, input.laborCost, input.otherCost)

  return {
    id: base?.id ?? crypto.randomUUID(),
    date: input.date,
    revenue: input.revenue,
    cost: input.cost,
    laborCost: input.laborCost,
    otherCost: input.otherCost,
    netProfit,
    marginRate: calcMarginRate(input.revenue, netProfit),
    createdAt: base?.createdAt ?? new Date().toISOString(),
  }
}

export function getSettlements(): Settlement[] {
  return readAll().sort((a, b) => b.date.localeCompare(a.date))
}

export type SaveSettlementResult =
  | { ok: true; settlement: Settlement }
  | { ok: false; error: 'NOT_FOUND' | 'DUPLICATE_DATE' | StorageError }

export function saveSettlement(
  input: SettlementInput,
  editingId?: string
): SaveSettlementResult {
  const settlements = readAll()

  if (editingId) {
    const index = settlements.findIndex((item) => item.id === editingId)
    if (index < 0) return { ok: false, error: 'NOT_FOUND' }

    const duplicate = settlements.some(
      (item) => item.date === input.date && item.id !== editingId
    )
    if (duplicate) return { ok: false, error: 'DUPLICATE_DATE' }

    const record = buildRecord(input, settlements[index])
    settlements[index] = record
    const writeResult = writeAll(settlements)
    if (!writeResult.ok) return { ok: false, error: writeResult.error }
    return { ok: true, settlement: record }
  }

  const existingIndex = settlements.findIndex((item) => item.date === input.date)
  const record = buildRecord(
    input,
    existingIndex >= 0 ? settlements[existingIndex] : undefined
  )

  if (existingIndex >= 0) {
    settlements[existingIndex] = record
  } else {
    settlements.push(record)
  }

  const writeResult = writeAll(settlements)
  if (!writeResult.ok) return { ok: false, error: writeResult.error }
  return { ok: true, settlement: record }
}

export function deleteSettlement(id: string): { ok: true } | { ok: false; error: StorageError } {
  return writeAll(readAll().filter((item) => item.id !== id))
}

export type ImportSettlementsResult =
  | { ok: true; count: number }
  | { ok: false; error: StorageError }

export function importSettlements(
  incoming: Settlement[],
  mode: 'merge' | 'replace'
): ImportSettlementsResult {
  const existing = readAll()
  let merged: Settlement[]

  if (mode === 'replace') {
    merged = incoming
  } else {
    const byDate = new Map(existing.map((item) => [item.date, item]))
    for (const item of incoming) {
      byDate.set(item.date, item)
    }
    merged = [...byDate.values()]
  }

  const writeResult = writeAll(merged)
  if (!writeResult.ok) return { ok: false, error: writeResult.error }
  return { ok: true, count: incoming.length }
}
