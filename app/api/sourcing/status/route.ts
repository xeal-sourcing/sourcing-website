import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { BudgetManager } from '@/lib/services/budget-manager'
import { SourcingEngine } from '@/lib/services/sourcing-engine'
import { APIResponse } from '@/lib/types'

export async function GET() {
  try {
    await requireAuthRoute()

    const budget = await BudgetManager.getStatus()
    const pendingCount = await SourcingEngine.getPendingCount()

    return Response.json({
      success: true,
      data: {
        budget,
        pendingItems: pendingCount,
        shouldWarn: BudgetManager.shouldWarn(budget),
        warningLevel: BudgetManager.getWarningLevel(budget),
      },
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
