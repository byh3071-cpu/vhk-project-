import { buildSettlement } from '@/lib/calc'
import type { Settlement, SettlementInput } from '@/types/settlement'

const KEY = 'cafe-settlements'

export function loadSettlements(): Settlement[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Settlement[]
    return Array.isArray(parsed) ? parsed.map(normalize) : []
  } catch {
    return []
  }
}

function normalize(s: Settlement): Settlement {
  return buildSettlement(
    {
      date: s.date,
      revenue: s.revenue,
      cost: s.cost ?? 0,
      laborCost: s.laborCost ?? 0,
      otherCost: s.otherCost ?? 0,
    },
    s.id,
    s.createdAt,
  )
}

export function saveSettlements(list: Settlement[]): void {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function upsertSettlement(input: SettlementInput, editingId?: string): Settlement[] {
  const list = loadSettlements()
  const record = buildSettlement(input, editingId)

  if (editingId) {
    const idx = list.findIndex((s) => s.id === editingId)
    if (idx === -1) throw new Error('수정할 정산을 찾을 수 없습니다.')
    const next = [...list]
    next[idx] = record
    saveSettlements(next)
    return next
  }

  const dupIdx = list.findIndex((s) => s.date === input.date)
  const next = [...list]
  if (dupIdx >= 0) next[dupIdx] = record
  else next.push(record)
  next.sort((a, b) => b.date.localeCompare(a.date))
  saveSettlements(next)
  return next
}

export function deleteSettlement(id: string): Settlement[] {
  const next = loadSettlements().filter((s) => s.id !== id)
  saveSettlements(next)
  return next
}
