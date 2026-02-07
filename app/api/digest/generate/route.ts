import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { DigestGenerator } from '@/lib/services/digest-generator'
import { prisma } from '@/lib/prisma'
import { APIResponse } from '@/lib/types'

export async function POST(request: Request) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const { month, year, networkSegmentId } = body

    if (!month || !year || !networkSegmentId) {
      return Response.json(
        {
          error:
            'Missing required fields: month, year, networkSegmentId',
        },
        { status: 400 }
      )
    }

    // Generate digest
    const { html, markdown, companyIds } =
      await DigestGenerator.generateDigest({
        month,
        year,
        networkSegmentId,
      })

    // Save to database
    const digest = await DigestGenerator.saveDigest(
      month,
      year,
      networkSegmentId,
      html,
      markdown,
      companyIds
    )

    return Response.json({
      success: true,
      data: {
        id: digest.id,
        month: digest.month,
        year: digest.year,
        companyCount: companyIds.length,
        preview: markdown.substring(0, 500),
      },
      message: 'Digest generated successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
