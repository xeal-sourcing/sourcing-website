'use client'

import { ProtectedRoute } from '@/lib/utils/protect-route'

function MetricsContent() {
  return (
    <>
      <h1 className="text-4xl font-bold text-slate-900 mb-2">Metrics & Performance</h1>
      <p className="text-slate-600 mb-8">Track sourcing effectiveness</p>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <p className="text-slate-600">Metrics dashboard coming soon...</p>
      </div>
    </>
  )
}

export default function MetricsPage() {
  return (
    <ProtectedRoute>
      <MetricsContent />
    </ProtectedRoute>
  )
}
