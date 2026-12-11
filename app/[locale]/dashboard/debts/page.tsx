'use client'

import { useMemo, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useDebts } from '@/hooks/useDebts'
import { DashboardHeader } from '../components/DashboardHeader'
import {
  calculateAvalancheStrategy,
  calculateSnowballStrategy,
} from '@/lib/debt-strategies'

type Strategy = 'avalanche' | 'snowball'

export default function DebtsPage() {
  const { user } = useAuth()
  const { debts, loading } = useDebts(user?.id)
  const [budget, setBudget] = useState('500')
  const [strategy, setStrategy] = useState<Strategy>('avalanche')

  const currency = debts[0]?.currency || 'USD'
  const totalDebt = debts.reduce((sum, d) => sum + (d.current_balance || 0), 0)
  const totalMin = debts.reduce((sum, d) => sum + (d.minimum_payment || 0), 0)
  const budgetNum = parseFloat(budget) || 0

  const avalanche = useMemo(
    () =>
      debts.length > 0 && budgetNum > 0
        ? calculateAvalancheStrategy(debts, budgetNum)
        : null,
    [debts, budgetNum]
  )
  const snowball = useMemo(
    () =>
      debts.length > 0 && budgetNum > 0
        ? calculateSnowballStrategy(debts, budgetNum)
        : null,
    [debts, budgetNum]
  )

  const selected = strategy === 'avalanche' ? avalanche : snowball
  const other = strategy === 'avalanche' ? snowball : avalanche

  const fmt = (n: number) =>
    n.toLocaleString(undefined, { style: 'currency', currency })

  const fmtMonths = (months: number) =>
    months > 0 ? `${months} meses (${Math.floor(months / 12)}a ${months % 12}m)` : '—'

  const budgetError =
    budgetNum <= 0
      ? 'Escribe cuánto puedes pagar al mes.'
      : budgetNum < totalMin
        ? `Tu presupuesto mensual (${fmt(budgetNum)}) es menor que la suma de pagos mínimos (${fmt(totalMin)}). Ajusta el monto.`
        : null

  const unpaidDebt = selected?.debts.some((d) => d.payoffMonth === 0)

  if (loading) {
    return <div className="p-4">Cargando deudas...</div>
  }

  return (
    <div className="space-y-6">
      <DashboardHeader />

      <div className="px-6 space-y-6">
        <h2 className="text-xl font-semibold">Mis Deudas</h2>

        <div className="grid md:grid-cols-3 gap-3">
          <div className="bg-white p-4 rounded-lg border">
            <div className="text-xs text-gray-500">Deuda total</div>
            <div className="text-2xl font-semibold">{fmt(totalDebt)}</div>
          </div>
          <div className="bg-white p-4 rounded-lg border">
            <div className="text-xs text-gray-500">Deudas activas</div>
            <div className="text-2xl font-semibold">{debts.length}</div>
          </div>
          <div className="bg-white p-4 rounded-lg border">
            <div className="text-xs text-gray-500">Suma de pagos mínimos</div>
            <div className="text-2xl font-semibold">{fmt(totalMin)}</div>
          </div>
        </div>

        {debts.length === 0 ? (
          <div className="bg-white p-10 rounded-lg border text-center text-gray-500">
            No hay deudas registradas
          </div>
        ) : (
          <div className="bg-white p-4 rounded-lg border space-y-4">
            <h3 className="font-semibold">Simulador</h3>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  ¿Cuánto puedes pagar al mes? ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Estrategia</label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'avalanche', name: 'Avalancha', desc: 'Mayor interés primero (ahorra más)' },
                      { id: 'snowball', name: 'Bola de nieve', desc: 'Menor saldo primero (motivación)' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStrategy(s.id)}
                      className={`rounded-md border px-3 py-2 text-sm text-left ${
                        strategy === s.id
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200'
                      }`}
                    >
                      <div className="font-medium">{s.name}</div>
                      <div className="text-xs text-gray-500">{s.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {budgetError ? (
              <div className="text-sm text-red-700 bg-red-50 rounded-md p-3">
                {budgetError}
              </div>
            ) : (
              selected && (
                <>
                  <div className="grid md:grid-cols-3 gap-3 pt-2">
                    <div className="bg-gray-50 p-3 rounded-md">
                      <div className="text-xs text-gray-500">Tiempo para salir</div>
                      <div className="text-lg font-semibold">
                        {fmtMonths(selected.totalMonths)}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-md">
                      <div className="text-xs text-gray-500">Intereses totales</div>
                      <div className="text-lg font-semibold text-red-600">
                        {fmt(selected.totalInterestPaid)}
                      </div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-md">
                      <div className="text-xs text-gray-500">Total pagado</div>
                      <div className="text-lg font-semibold">
                        {fmt(totalDebt + selected.totalInterestPaid)}
                      </div>
                    </div>
                  </div>

                  {unpaidDebt && (
                    <div className="text-sm text-amber-800 bg-amber-50 rounded-md p-3">
                      Con este presupuesto alguna deuda no se liquida: el pago no
                      cubre sus intereses. Sube el monto mensual.
                    </div>
                  )}

                  {other &&
                    selected.totalInterestPaid !== other.totalInterestPaid && (
                      <div className="text-xs text-gray-600 bg-gray-100 rounded-md p-3">
                        Con estrategia{' '}
                        {strategy === 'avalanche' ? 'Avalancha' : 'Bola de nieve'}{' '}
                        {selected.totalInterestPaid < other.totalInterestPaid
                          ? 'ahorras'
                          : 'pagas'}{' '}
                        {fmt(
                          Math.abs(selected.totalInterestPaid - other.totalInterestPaid)
                        )}{' '}
                        {selected.totalInterestPaid < other.totalInterestPaid
                          ? 'vs'
                          : 'más que con'}{' '}
                        {strategy === 'avalanche' ? 'Bola de nieve' : 'Avalancha'}.
                      </div>
                    )}

                  {selected.debts.length > 0 && (
                    <div className="pt-2">
                      <div className="text-sm font-medium mb-2">Orden de pago</div>
                      <div className="space-y-1.5">
                        {selected.debts.map((d, i) => (
                          <div
                            key={d.id}
                            className="flex items-center justify-between text-sm border-b border-gray-100 pb-1.5 last:border-0"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 grid place-items-center text-xs font-medium">
                                {i + 1}
                              </span>
                              <span>{d.name}</span>
                            </div>
                            <span className="text-gray-500 text-xs">
                              {d.payoffMonth > 0
                                ? `Mes ${d.payoffMonth}`
                                : 'No se liquida'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )
            )}
          </div>
        )}

        {debts.length > 0 && (
          <div className="space-y-4">
            {debts.map((debt) => (
              <div key={debt.id} className="bg-white p-4 rounded-lg border">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold">{debt.name}</h3>
                    <p className="text-sm text-gray-500">{debt.debt_type}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {debt.current_balance.toLocaleString(undefined, {
                        style: 'currency',
                        currency: debt.currency || 'USD',
                      })}
                    </p>
                    <p className="text-sm text-gray-500">{debt.interest_rate}% interés</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
