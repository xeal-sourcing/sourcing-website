'use client'

import { ProtectedRoute } from '@/lib/utils/protect-route'

function ThesisContent() {
  return (
    <>
      <h1 className="text-4xl font-bold text-slate-900 mb-2">Investment Thesis</h1>
      <p className="text-slate-600 mb-8">Create and manage your investment thesis versions</p>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <p className="text-slate-600">Thesis management coming soon...</p>
      </div>
    </>
  )
}

export default function ThesisPage() {
  return (
    <ProtectedRoute>
      <ThesisContent />
    </ProtectedRoute>
  )
}
