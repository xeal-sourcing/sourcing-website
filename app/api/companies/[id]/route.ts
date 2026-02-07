import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { prisma } from '@/lib/prisma'
import { APIResponse } from '@/lib/types'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuthRoute()

    const company = await prisma.company.findUnique({
      where: { id: params.id },
      include: {
        fundraisingEvidence: true,
        linkedinReferences: true,
        thesisVersion: true,
      },
    })

    if (!company) {
      return Response.json(
        { error: 'Company not found' },
        { status: 404 }
      )
    }

    return Response.json({
      success: true,
      data: company,
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const {
      name,
      website,
      oneLiner,
      stage,
      fundraisingStatus,
      qualityScore,
      confidenceScore,
      notes,
      tags,
      investors,
    } = body

    const updateData: any = {}
    if (name !== undefined) updateData.name = name
    if (website !== undefined) updateData.website = website
    if (oneLiner !== undefined) updateData.oneLiner = oneLiner
    if (stage !== undefined) updateData.stage = stage
    if (fundraisingStatus !== undefined)
      updateData.fundraisingStatus = fundraisingStatus
    if (qualityScore !== undefined)
      updateData.qualityScore = Math.max(0, Math.min(100, qualityScore))
    if (confidenceScore !== undefined)
      updateData.confidenceScore = Math.max(0, Math.min(100, confidenceScore))
    if (notes !== undefined) updateData.notes = notes
    if (tags !== undefined) updateData.tags = JSON.stringify(tags)
    if (investors !== undefined) updateData.investors = JSON.stringify(investors)

    updateData.lastSeenDate = new Date()

    const company = await prisma.company.update({
      where: { id: params.id },
      data: updateData,
      include: {
        fundraisingEvidence: true,
        linkedinReferences: true,
      },
    })

    return Response.json({
      success: true,
      data: company,
      message: 'Company updated successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuthRoute()

    await prisma.company.delete({
      where: { id: params.id },
    })

    return Response.json({
      success: true,
      message: 'Company deleted successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
