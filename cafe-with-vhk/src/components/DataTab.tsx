'use client'

import { useRef, useState } from 'react'
import { downloadCsv, exportSettlementsCsv, importSettlementsCsv } from '@/lib/csv/settlements'
import { exportMenuCsv, importMenuCsv } from '@/lib/csv/menu'
import { loadMenuSales, saveMenuSales } from '@/lib/storage/menuSales'
import { loadSettlements, saveSettlements } from '@/lib/storage/settlements'

type Props = {
  onChange: () => void
}

export function DataTab({ onChange }: Props) {
  const settlementInputRef = useRef<HTMLInputElement>(null)
  const menuInputRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  function showOk(text: string) {
    setMessage({ type: 'ok', text })
  }

  function showErr(text: string) {
    setMessage({ type: 'err', text })
  }

  function handleExportSettlements() {
    const list = loadSettlements()
    downloadCsv('cafe-settlements.csv', exportSettlementsCsv(list))
    showOk(`정산 ${list.length}건을 보냈습니다.`)
  }

  function handleExportMenu() {
    const list = loadMenuSales()
    downloadCsv('cafe-menu-sales.csv', exportMenuCsv(list))
    showOk(`메뉴 판매 ${list.length}건을 보냈습니다.`)
  }

  async function readFile(file: File): Promise<string> {
    return file.text()
  }

  async function handleImportSettlements(file: File | undefined) {
    if (!file) return
    try {
      const text = await readFile(file)
      const result = importSettlementsCsv(text)
      if (!result.ok) {
        showErr(result.message)
        return
      }
      if (
        !confirm(
          `정산 ${result.data.length}건을 가져옵니다. 기존 정산 데이터는 모두 대체됩니다. 계속할까요?`,
        )
      ) {
        return
      }
      saveSettlements(result.data)
      showOk(`정산 ${result.data.length}건을 가져왔습니다.`)
      onChange()
    } catch (err) {
      showErr(err instanceof Error ? err.message : '파일을 읽지 못했습니다.')
    } finally {
      if (settlementInputRef.current) settlementInputRef.current.value = ''
    }
  }

  async function handleImportMenu(file: File | undefined) {
    if (!file) return
    try {
      const text = await readFile(file)
      const result = importMenuCsv(text)
      if (!result.ok) {
        showErr(result.message)
        return
      }
      if (
        !confirm(
          `메뉴 판매 ${result.data.length}건을 가져옵니다. 기존 메뉴 데이터는 모두 대체됩니다. 계속할까요?`,
        )
      ) {
        return
      }
      saveMenuSales(result.data)
      showOk(`메뉴 판매 ${result.data.length}건을 가져왔습니다.`)
      onChange()
    } catch (err) {
      showErr(err instanceof Error ? err.message : '파일을 읽지 못했습니다.')
    } finally {
      if (menuInputRef.current) menuInputRef.current.value = ''
    }
  }

  const cardClass =
    'rounded-xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800'

  return (
    <div className="space-y-6">
      {message && (
        <p
          role="alert"
          className={`rounded-lg px-4 py-3 text-sm ${
            message.type === 'ok'
              ? 'bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200'
              : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200'
          }`}
        >
          {message.text}
        </p>
      )}

      <section className={cardClass}>
        <h2 className="mb-2 text-lg font-semibold">일별 정산 CSV</h2>
        <p className="mb-4 text-sm text-stone-600 dark:text-stone-400">
          헤더: date,revenue,cost,laborCost,otherCost
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportSettlements}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            CSV보내기
          </button>
          <label className="cursor-pointer rounded-lg border border-stone-300 px-4 py-2 text-sm dark:border-stone-600">
            CSV 가져오기
            <input
              ref={settlementInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => void handleImportSettlements(e.target.files?.[0])}
            />
          </label>
        </div>
      </section>

      <section className={cardClass}>
        <h2 className="mb-2 text-lg font-semibold">메뉴 판매 CSV</h2>
        <p className="mb-4 text-sm text-stone-600 dark:text-stone-400">
          헤더: date,menuName,quantity,unitPrice,unitCost
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportMenu}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            CSV보내기
          </button>
          <label className="cursor-pointer rounded-lg border border-stone-300 px-4 py-2 text-sm dark:border-stone-600">
            CSV 가져오기
            <input
              ref={menuInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => void handleImportMenu(e.target.files?.[0])}
            />
          </label>
        </div>
      </section>
    </div>
  )
}
