'use client'

import { useEffect, useState } from 'react'
import { ProtectedRoute } from '@/lib/utils/protect-route'
import { BudgetStatus } from '@/lib/types'

function DashboardContent() {
  const [budget, setBudget] = useState<BudgetStatus | null>(null)
  const [pendingItems, setPendingItems] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/sourcing/status')
        const data = await response.json()
        if (data.success) {
          setBudget(data.data.budget)
          setPendingItems(data.data.pendingItems)
        }
      } catch (err) {
        setError('Failed to load dashboard data')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-600">Loading...</p>
      </div>
    )
  }

  return (
    <>
      <h1 className="text-4xl font-bold text-slate-900 mb-2">Dashboard</h1>
      <p className="text-slate-600 mb-8">
        Overview of your sourcing operations
      </p>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Budget Status */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Monthly Budget
          </h2>
          {budget && (
            <>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium text-slate-700">
                      Monthly Spend
                    </span>
                    <span className="text-sm font-medium text-slate-700">
                      {budget.percentUsed}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        budget.isOverBudget
                          ? 'bg-red-500'
                          : budget.percentUsed > 80
                            ? 'bg-yellow-500'
                            : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(budget.percentUsed, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-600">Monthly Used</p>
                    <p className="text-xl font-semibold text-slate-900">
                      ${budget.monthlyUsed}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-600">Monthly Limit</p>
                    <p className="text-xl font-semibold text-slate-900">
                      ${budget.monthlyLimit}
                    </p>
                  </div>
                </div>
              </div>

              {budget.isOverBudget && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
                  ⚠️ Budget limit exceeded. Sourcing is disabled.
                </div>
              )}
            </>
          )}
        </div>

        {/* Quick Stats */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Quick Stats
          </h2>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-slate-600">Pending Items</p>
              <p className="text-3xl font-bold text-slate-900">
                {pendingItems}
              </p>
            </div>
            <button className="w-full bg-slate-900 text-white py-2 px-4 rounded-lg font-medium hover:bg-slate-800 transition-colors">
              Run Sourcing Now
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Getting Started
        </h2>
        <ol className="space-y-2 text-slate-600 list-decimal list-inside">
          <li>Create an investment thesis</li>
          <li>Run sourcing to discover companies</li>
          <li>Review and approve items in your inbox</li>
          <li>Create network segments for targeting</li>
          <li>Generate and send monthly digests</li>
        </ol>
      </div>
    </>
  )
}

export default function Home() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  )
}
