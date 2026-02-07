import { setAuthToken, verifyToken } from '@/lib/middleware/auth'

export async function POST(request: Request) {
  try {
    const { token } = await request.json()

    if (!token) {
      return Response.json(
        { error: 'Token is required' },
        { status: 400 }
      )
    }

    if (!verifyToken(token)) {
      return Response.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    await setAuthToken(token)

    return Response.json({
      success: true,
      message: 'Logged in successfully',
    })
  } catch (error) {
    console.error('Login error:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
