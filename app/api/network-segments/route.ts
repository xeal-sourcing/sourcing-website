import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { prisma } from '@/lib/prisma'
import { APIResponse } from '@/lib/types'

export async function GET() {
  try {
    await requireAuthRoute()

    const segments = await prisma.networkSegment.findMany({
      orderBy: { createdAt: 'desc' },
    })

    return Response.json({
      success: true,
      data: segments,
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const {
      name,
      description,
      stageFocus,
      sectorFocus,
      geoFocus,
      emailRecipients,
    } = body

    if (!name) {
      return Response.json(
        { error: 'Segment name is required' },
        { status: 400 }
      )
    }

    const segment = await prisma.networkSegment.create({
      data: {
        name,
        description,
        stageFocus: JSON.stringify(stageFocus || []),
        sectorFocus: JSON.stringify(sectorFocus || []),
        geoFocus: JSON.stringify(geoFocus || []),
        emailRecipients: JSON.stringify(emailRecipients || []),
      },
    })

    return Response.json({
      success: true,
      data: segment,
      message: 'Network segment created successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
