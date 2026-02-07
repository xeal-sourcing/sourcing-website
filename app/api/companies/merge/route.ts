import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { DuplicateDetector } from '@/lib/services/duplicate-detector'
import { APIResponse } from '@/lib/types'

export async function POST(request: Request) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const { primaryId, duplicateId, canonicalData } = body

    if (!primaryId || !duplicateId) {
      return Response.json(
        {
          error:
            'Missing required fields: primaryId, duplicateId',
        },
        { status: 400 }
      )
    }

    const merged = await DuplicateDetector.mergeCompanies(
      primaryId,
      duplicateId,
      canonicalData || {}
    )

    return Response.json({
      success: true,
      data: merged,
      message: 'Companies merged successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
