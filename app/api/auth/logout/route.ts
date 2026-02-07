import { clearAuthToken, getAuthToken, verifyToken } from '@/lib/middleware/auth'

export async function POST() {
  try {
    const token = await getAuthToken()

    if (!token || !verifyToken(token)) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    await clearAuthToken()

    return Response.json({
      success: true,
      message: 'Logged out successfully',
    })
  } catch (error) {
    console.error('Logout error:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
