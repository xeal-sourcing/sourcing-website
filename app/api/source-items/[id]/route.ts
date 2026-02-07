import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { SourcingEngine } from '@/lib/services/sourcing-engine'
import { APIResponse } from '@/lib/types'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const { action, companyData } = body

    if (action === 'approve') {
      if (!companyData) {
        return Response.json(
          { error: 'companyData is required for approval' },
          { status: 400 }
        )
      }

      const company = await SourcingEngine.approveSourceItem(
        params.id,
        companyData
      )

      return Response.json({
        success: true,
        data: company,
        message: 'Source item approved and company created',
      } as APIResponse<any>)
    } else if (action === 'ignore') {
      await SourcingEngine.ignoreSourceItem(params.id)

      return Response.json({
        success: true,
        message: 'Source item ignored',
      } as APIResponse<any>)
    } else {
      return Response.json(
        { error: 'Invalid action. Use "approve" or "ignore".' },
        { status: 400 }
      )
    }
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
