import { getAuthToken, verifyToken } from '@/lib/middleware/auth'

export async function GET() {
  try {
    const token = await getAuthToken()

    if (!token || !verifyToken(token)) {
      return Response.json(
        { authenticated: false },
        { status: 401 }
      )
    }

    return Response.json({
      authenticated: true,
      message: 'Authenticated',
    })
  } catch (error) {
    console.error('Auth check error:', error)
    return Response.json(
      { authenticated: false },
      { status: 401 }
    )
  }
}
