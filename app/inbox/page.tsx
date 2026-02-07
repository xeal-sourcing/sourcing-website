'use client'

import { ProtectedRoute } from '@/lib/utils/protect-route'

function InboxContent() {
  return (
    <>
      <h1 className="text-4xl font-bold text-slate-900 mb-2">Sourcing Inbox</h1>
      <p className="text-slate-600 mb-8">Review and approve discovered companies</p>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <p className="text-slate-600">Inbox coming soon...</p>
      </div>
    </>
  )
}

export default function InboxPage() {
  return (
    <ProtectedRoute>
      <InboxContent />
    </ProtectedRoute>
  )
}
