'use client'

import { ProtectedRoute } from '@/lib/utils/protect-route'

function DigestContent() {
  return (
    <>
      <h1 className="text-4xl font-bold text-slate-900 mb-2">Monthly Digest</h1>
      <p className="text-slate-600 mb-8">Generate and distribute monthly digests</p>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <p className="text-slate-600">Digest builder coming soon...</p>
      </div>
    </>
  )
}

export default function DigestPage() {
  return (
    <ProtectedRoute>
      <DigestContent />
    </ProtectedRoute>
  )
}
