export type BepInput = {
  fixedCost: number
  variableCostPerUnit: number
  unitPrice: number
}

export type BepResult =
  | { ok: true; quantity: number; revenue: number }
  | { ok: false; error: string }

export function calcBep(input: BepInput): BepResult {
  const { fixedCost, variableCostPerUnit, unitPrice } = input

  if (fixedCost < 0 || variableCostPerUnit < 0 || unitPrice < 0) {
    return { ok: false, error: '금액은 0 이상이어야 합니다.' }
  }

  const marginPerUnit = unitPrice - variableCostPerUnit
  if (marginPerUnit <= 0) {
    return { ok: false, error: '단가가 변동비보다 커야 손익분기점을 계산할 수 있습니다.' }
  }

  const quantity = fixedCost / marginPerUnit
  const revenue = quantity * unitPrice

  if (!Number.isFinite(quantity) || !Number.isFinite(revenue)) {
    return { ok: false, error: '계산할 수 없는 값입니다.' }
  }

  return { ok: true, quantity, revenue }
}

/** PRD: BEP 매출 = 고정비 / (1 - 변동비율/100) */
export function calcBepRevenueFromRate(fixedCost: number, variableCostRate: number): BepResult {
  if (fixedCost < 0 || variableCostRate < 0 || variableCostRate >= 100) {
    return { ok: false, error: '고정비≥0, 변동비율은 0~99% 사이여야 합니다.' }
  }
  const denominator = 1 - variableCostRate / 100
  if (denominator <= 0) {
    return { ok: false, error: '변동비율이 100%에 가까우면 계산할 수 없습니다.' }
  }
  const revenue = fixedCost / denominator
  return { ok: true, quantity: NaN, revenue }
}
