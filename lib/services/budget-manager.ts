import { prisma } from '@/lib/prisma'
import { BudgetStatus } from '@/lib/types'

const DAILY_LIMIT = parseInt(process.env.DAILY_API_COST_LIMIT || '50')
const MONTHLY_LIMIT = parseInt(process.env.MONTHLY_API_COST_LIMIT || '1000')

/**
 * Manages API cost budgeting and limits
 */
export class BudgetManager {
  /**
   * Record an API call cost
   */
  static async recordCost(costUnits: number): Promise<void> {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    let budget = await prisma.budgetUsage.findFirst({
      where: {
        date: today,
      },
    })

    if (!budget) {
      budget = await prisma.budgetUsage.create({
        data: {
          date: today,
          dailyCost: costUnits,
          monthlyCost: costUnits,
        },
      })
    } else {
      await prisma.budgetUsage.update({
        where: { id: budget.id },
        data: {
          dailyCost: {
            increment: costUnits,
          },
          monthlyCost: {
            increment: costUnits,
          },
        },
      })
    }
  }

  /**
   * Check if budget allows an operation
   */
  static async canSpend(costUnits: number): Promise<boolean> {
    const status = await this.getStatus()
    return (
      status.dailyUsed + costUnits <= status.dailyLimit &&
      status.monthlyUsed + costUnits <= status.monthlyLimit
    )
  }

  /**
   * Get current budget status
   */
  static async getStatus(): Promise<BudgetStatus> {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)

    const dailyBudget = await prisma.budgetUsage.findFirst({
      where: { date: today },
    })

    const dailyUsed = dailyBudget?.dailyCost || 0
    const monthlyUsed =
      (
        await prisma.budgetUsage.aggregate({
          where: {
            date: {
              gte: monthStart,
              lte: today,
            },
          },
          _sum: {
            monthlyCost: true,
          },
        })
      )._sum.monthlyCost || 0

    const isOverBudget =
      dailyUsed > DAILY_LIMIT || monthlyUsed > MONTHLY_LIMIT

    return {
      dailyUsed,
      dailyLimit: DAILY_LIMIT,
      monthlyUsed,
      monthlyLimit: MONTHLY_LIMIT,
      isOverBudget,
      percentUsed: Math.round((monthlyUsed / MONTHLY_LIMIT) * 100),
    }
  }

  /**
   * Reset daily budget (called at midnight)
   */
  static async resetDaily(): Promise<void> {
    // Just create a new entry for tomorrow, old entries stay for history
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(0, 0, 0, 0)

    const exists = await prisma.budgetUsage.findFirst({
      where: { date: tomorrow },
    })

    if (!exists) {
      await prisma.budgetUsage.create({
        data: {
          date: tomorrow,
          dailyCost: 0,
          monthlyCost: 0,
        },
      })
    }
  }

  /**
   * Get budget warning level (0-100)
   */
  static getWarningLevel(status: BudgetStatus): number {
    const monthlyPercent = (status.monthlyUsed / status.monthlyLimit) * 100
    const dailyPercent = (status.dailyUsed / status.dailyLimit) * 100
    return Math.max(monthlyPercent, dailyPercent)
  }

  /**
   * Check if should show warning
   */
  static shouldWarn(status: BudgetStatus): boolean {
    return this.getWarningLevel(status) >= 80
  }
}
