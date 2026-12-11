'use client'

import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useTransactions } from '@/hooks/useTransactions'
import { DashboardHeader } from '../components/DashboardHeader'

export default function TransactionsPage() {
  const { user } = useAuth()
  const { transactions, loading, addTransaction } = useTransactions(user?.id)

  const [showForm, setShowForm] = useState(false)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('')
  const [type, setType] = useState<'income' | 'expense'>('expense')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const amountNum = parseFloat(amount)
    if (!description.trim()) {
      setFormError('Escribe una descripción.')
      return
    }
    if (!amountNum || amountNum <= 0) {
      setFormError('El monto debe ser mayor que cero.')
      return
    }
    if (!user) {
      setFormError('Debes iniciar sesión para agregar transacciones.')
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      await addTransaction({
        profile_id: user.id,
        description: description.trim(),
        amount: amountNum,
        category: category.trim() || 'General',
        type,
        date,
        currency: 'USD',
      })
      setDescription('')
      setAmount('')
      setCategory('')
      setType('expense')
      setShowForm(false)
    } catch {
      setFormError('No se pudo guardar la transacción. Inténtalo de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-4">Cargando transacciones...</div>
  }

  return (
    <div className="space-y-6">
      <DashboardHeader />

      <div className="px-6 space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Transacciones</h2>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-blue-700"
          >
            {showForm ? 'Cancelar' : 'Nueva transacción'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white p-4 rounded-lg border space-y-4"
          >
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Descripción</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ej. Supermercado"
                  className="w-full border rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Monto (USD)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full border rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Categoría</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Ej. Comida"
                  className="w-full border rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fecha</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tipo</label>
              <div className="grid grid-cols-2 gap-2 max-w-sm">
                {(
                  [
                    { id: 'expense', name: 'Gasto' },
                    { id: 'income', name: 'Ingreso' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setType(t.id)}
                    className={`rounded-md border px-3 py-2 text-sm ${
                      type === t.id
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
            {formError && (
              <div className="text-sm text-red-700 bg-red-50 rounded-md p-3">
                {formError}
              </div>
            )}
            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar transacción'}
            </button>
          </form>
        )}

        {transactions.length === 0 ? (
          <div className="text-gray-500">No hay transacciones registradas</div>
        ) : (
          <div className="space-y-4">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="bg-white p-4 rounded-lg border">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold">{transaction.description}</h3>
                    <p className="text-sm text-gray-500">{transaction.category}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {transaction.amount.toLocaleString(undefined, {
                        style: 'currency',
                        currency: transaction.currency || 'USD',
                      })}
                    </p>
                    <p className="text-sm text-gray-500">{transaction.date}</p>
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
