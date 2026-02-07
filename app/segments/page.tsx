'use client'

import { ProtectedRoute } from '@/lib/utils/protect-route'

function SegmentsContent() {
  return (
    <>
      <h1 className="text-4xl font-bold text-slate-900 mb-2">Network Segments</h1>
      <p className="text-slate-600 mb-8">Define audience segments for distribution</p>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <p className="text-slate-600">Segments coming soon...</p>
      </div>
    </>
  )
}

export default function SegmentsPage() {
  return (
    <ProtectedRoute>
      <SegmentsContent />
    </ProtectedRoute>
  )
}
