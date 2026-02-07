import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { prisma } from '@/lib/prisma'
import { APIResponse } from '@/lib/types'

export async function GET(request: Request) {
  try {
    await requireAuthRoute()

    const thesis = await prisma.thesis.findMany({
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    })

    return Response.json({
      success: true,
      data: thesis,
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
      targetStages,
      sectors,
      keywordInclude,
      keywordExclude,
      geoFocus,
      customerFocus,
      allowedInvestorGeographies,
      investorGeoRequirement,
    } = body

    if (!name) {
      return Response.json(
        { error: 'Thesis name is required' },
        { status: 400 }
      )
    }

    // Get latest version for this name
    const latestVersion = await prisma.thesis.findFirst({
      where: { name },
      orderBy: { version: 'desc' },
    })

    const newVersion = (latestVersion?.version || 0) + 1

    const thesis = await prisma.thesis.create({
      data: {
        name,
        description,
        version: newVersion,
        isActive: true,
        targetStages: JSON.stringify(targetStages || []),
        sectors: JSON.stringify(sectors || []),
        keywordInclude: JSON.stringify(keywordInclude || []),
        keywordExclude: JSON.stringify(keywordExclude || []),
        geoFocus: JSON.stringify(geoFocus || []),
        customerFocus,
        allowedInvestorGeographies: allowedInvestorGeographies
          ? JSON.stringify(allowedInvestorGeographies)
          : null,
        investorGeoRequirement: investorGeoRequirement || 'ignore',
      },
    })

    return Response.json({
      success: true,
      data: thesis,
      message: 'Thesis created successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
