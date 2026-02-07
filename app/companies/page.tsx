'use client'

import { ProtectedRoute } from '@/lib/utils/protect-route'

function CompaniesContent() {
  return (
    <>
      <h1 className="text-4xl font-bold text-slate-900 mb-2">Companies</h1>
      <p className="text-slate-600 mb-8">View and manage your sourced companies</p>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <p className="text-slate-600">Companies list coming soon...</p>
      </div>
    </>
  )
}

export default function CompaniesPage() {
  return (
    <ProtectedRoute>
      <CompaniesContent />
    </ProtectedRoute>
  )
}
