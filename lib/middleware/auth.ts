import { cookies } from 'next/headers'

const ADMIN_TOKEN = process.env.ADMIN_TOKEN

export async function getAuthToken(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get('admin_token')?.value || null
}

export function verifyToken(token: string): boolean {
  if (!ADMIN_TOKEN) {
    console.warn('ADMIN_TOKEN not set in environment')
    return false
  }
  return token === ADMIN_TOKEN
}

export async function setAuthToken(token: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set('admin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  })
}

export async function clearAuthToken(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete('admin_token')
}

export async function requireAuth(): Promise<void> {
  const token = await getAuthToken()
  if (!token || !verifyToken(token)) {
    throw new Error('Unauthorized')
  }
}
