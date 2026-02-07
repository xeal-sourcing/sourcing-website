import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { prisma } from '@/lib/prisma'
import { APIResponse } from '@/lib/types'

export async function GET(request: Request) {
  try {
    await requireAuthRoute()

    const { searchParams } = new URL(request.url)
    const stage = searchParams.get('stage')
    const thesisVersionId = searchParams.get('thesisVersionId')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const where: any = {}
    if (stage) where.stage = stage
    if (thesisVersionId) where.thesisVersionId = thesisVersionId

    const companies = await prisma.company.findMany({
      where,
      include: {
        fundraisingEvidence: true,
        linkedinReferences: true,
      },
      orderBy: { lastSeenDate: 'desc' },
      take: limit,
      skip: offset,
    })

    const total = await prisma.company.count({ where })

    return Response.json({
      success: true,
      data: companies,
      total,
      limit,
      offset,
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
      website,
      oneLiner,
      stage,
      thesisVersionId,
      fundraisingStatus,
    } = body

    if (!name || !stage || !thesisVersionId) {
      return Response.json(
        {
          error: 'Missing required fields: name, stage, thesisVersionId',
        },
        { status: 400 }
      )
    }

    const company = await prisma.company.create({
      data: {
        name,
        website,
        oneLiner,
        stage,
        thesisVersionId,
        fundraisingStatus: fundraisingStatus || 'Possibly',
      },
    })

    return Response.json({
      success: true,
      data: company,
      message: 'Company created successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
