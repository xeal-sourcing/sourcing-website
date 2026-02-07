import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { prisma } from '@/lib/prisma'
import { APIResponse } from '@/lib/types'

export async function GET(request: Request) {
  try {
    await requireAuthRoute()

    const { searchParams } = new URL(request.url)
    const geography = searchParams.get('geography')
    const type = searchParams.get('type')

    const where: any = {}
    if (geography) where.geography = geography
    if (type) where.type = type

    const investors = await prisma.investor.findMany({
      where,
      orderBy: [{ geography: 'asc' }, { name: 'asc' }],
    })

    return Response.json({
      success: true,
      data: investors,
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const { name, geography, type } = body

    if (!name || !geography) {
      return Response.json(
        { error: 'Missing required fields: name, geography' },
        { status: 400 }
      )
    }

    // Check if investor already exists
    const existing = await prisma.investor.findUnique({
      where: { name },
    })

    if (existing) {
      return Response.json(
        { error: 'Investor with this name already exists' },
        { status: 409 }
      )
    }

    const investor = await prisma.investor.create({
      data: {
        name,
        geography,
        type: type || 'VC',
      },
    })

    return Response.json({
      success: true,
      data: investor,
      message: 'Investor created successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
