import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { DuplicateDetector } from '@/lib/services/duplicate-detector'
import { APIResponse } from '@/lib/types'

export async function POST(request: Request) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const { name, website, threshold } = body

    if (!name) {
      return Response.json(
        { error: 'Company name is required' },
        { status: 400 }
      )
    }

    const duplicates = await DuplicateDetector.findDuplicates(
      name,
      website,
      threshold || 0.75
    )

    return Response.json({
      success: true,
      data: duplicates,
      count: duplicates.length,
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
