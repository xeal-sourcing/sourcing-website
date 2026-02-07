import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { InvestorScorer } from '@/lib/services/investor-scorer'
import { prisma } from '@/lib/prisma'
import { APIResponse } from '@/lib/types'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuthRoute()

    const companyInvestors = await prisma.companyInvestor.findMany({
      where: { companyId: params.id },
      include: { investor: true },
      orderBy: { createdAt: 'asc' },
    })

    const investors = companyInvestors.map((ci) => ci.investor)
    const summary = await InvestorScorer.getInvestorGeoSummary(params.id)

    return Response.json({
      success: true,
      data: {
        investors,
        summary: summary.summary,
      },
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const { investorId } = body

    if (!investorId) {
      return Response.json(
        { error: 'investorId is required' },
        { status: 400 }
      )
    }

    // Verify company exists
    const company = await prisma.company.findUnique({
      where: { id: params.id },
    })

    if (!company) {
      return Response.json(
        { error: 'Company not found' },
        { status: 404 }
      )
    }

    // Verify investor exists
    const investor = await prisma.investor.findUnique({
      where: { id: investorId },
    })

    if (!investor) {
      return Response.json(
        { error: 'Investor not found' },
        { status: 404 }
      )
    }

    // Link investor to company
    const link = await InvestorScorer.linkInvestor(params.id, investorId)

    // Recalculate confidence score with new investor
    const adjustedConfidence = await InvestorScorer.scoreCompanyByInvestorGeo(
      params.id,
      company.thesisVersionId,
      company.confidenceScore
    )

    // Update company if score changed
    if (adjustedConfidence !== company.confidenceScore) {
      await prisma.company.update({
        where: { id: params.id },
        data: { confidenceScore: adjustedConfidence },
      })
    }

    return Response.json({
      success: true,
      data: link,
      message: 'Investor linked successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
