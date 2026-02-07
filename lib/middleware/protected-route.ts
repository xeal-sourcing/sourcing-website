import { getAuthToken, verifyToken } from '@/lib/middleware/auth'

/**
 * Middleware to protect API routes
 * Call this at the start of any protected route handler
 */
export async function requireAuthRoute(): Promise<void> {
  const token = await getAuthToken()

  if (!token || !verifyToken(token)) {
    throw new Error('Unauthorized')
  }
}

/**
 * Error handler for route protection
 */
export function handleProtectedRouteError(error: any) {
  if (error.message === 'Unauthorized') {
    return Response.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  console.error('Route error:', error)
  return Response.json(
    { error: 'Internal server error' },
    { status: 500 }
  )
}
