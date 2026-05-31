import type { MenuSale } from '@/types/menu'
import type { Settlement } from '@/types/settlement'
import type { MonthlyAggregate } from '@/lib/calc/settlement'

export type BepPrefill = {
  fixedCost: number
  variableCostPerUnit?: number
  unitPrice?: number
  sourceLabel: string
}

export type BepPrefillResult =
  | { ok: true; data: BepPrefill }
  | { ok: false; error: string }

function weightedUnitCosts(sales: MenuSale[]): { unitPrice: number; unitCost: number } | null {
  let qty = 0
  let revenue = 0
  let cost = 0
  for (const s of sales) {
    qty += s.quantity
    revenue += s.quantity * s.unitPrice
    cost += s.quantity * s.unitCost
  }
  if (qty <= 0) return null
  return { unitPrice: revenue / qty, unitCost: cost / qty }
}

export function prefillBepFromSettlement(
  settlement: Settlement,
  menuSales: MenuSale[],
): BepPrefillResult {
  const fixedCost = settlement.laborCost + settlement.otherCost
  const dayMenus = menuSales.filter((m) => m.date === settlement.date)
  const weighted = weightedUnitCosts(dayMenus)

  if (!weighted) {
    return {
      ok: true,
      data: {
        fixedCost,
        sourceLabel: `${settlement.date} 정산 — 고정비(인건비+기타)만 반영. 단가·변동비는 메뉴 판매 입력 후 다시 불러오세요.`,
      },
    }
  }

  return {
    ok: true,
    data: {
      fixedCost,
      variableCostPerUnit: weighted.unitCost,
      unitPrice: weighted.unitPrice,
      sourceLabel: `${settlement.date} 정산 + 메뉴 판매 가중평균`,
    },
  }
}

export function prefillBepFromMonth(
  month: MonthlyAggregate,
  menuSales: MenuSale[],
): BepPrefillResult {
  const fixedCost = month.laborCost + month.otherCost
  const monthMenus = menuSales.filter((m) => m.date.startsWith(month.month))
  const weighted = weightedUnitCosts(monthMenus)

  if (!weighted) {
    return {
      ok: true,
      data: {
        fixedCost,
        sourceLabel: `${month.month}월 정산 — 고정비(인건비+기타)만 반영. 단가·변동비는 메뉴 판매 입력 후 다시 불러오세요.`,
      },
    }
  }

  return {
    ok: true,
    data: {
      fixedCost,
      variableCostPerUnit: weighted.unitCost,
      unitPrice: weighted.unitPrice,
      sourceLabel: `${month.month}월 정산 + 메뉴 판매 가중평균`,
    },
  }
}
