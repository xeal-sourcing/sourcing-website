import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { BudgetManager } from '@/lib/services/budget-manager'
import { SourcingEngine } from '@/lib/services/sourcing-engine'
import { APIResponse } from '@/lib/types'

export async function POST(request: Request) {
  try {
    await requireAuthRoute()

    // Check budget
    const budget = await BudgetManager.getStatus()
    if (budget.isOverBudget) {
      return Response.json(
        {
          error: 'Budget limit exceeded. Cannot run sourcing.',
        },
        { status: 429 }
      )
    }

    // For MVP, we'll simulate running sourcing
    // In production, this would trigger actual fetching from RSS feeds or APIs

    // Get pending items to review
    const pending = await SourcingEngine.getPendingItems(10, 0)

    return Response.json({
      success: true,
      data: {
        itemsReviewed: pending.length,
        budgetUsed: budget.dailyUsed,
        budgetLimit: budget.dailyLimit,
        message: 'Sourcing run completed',
      },
      message: 'Sourcing completed successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
