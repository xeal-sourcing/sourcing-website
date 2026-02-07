import { prisma } from '@/lib/prisma'
import { SourcingMetrics } from '@/lib/types'

/**
 * Aggregates and tracks sourcing metrics
 */
export class MetricsAggregator {
  /**
   * Generate daily metrics for a thesis version
   */
  static async aggregateDaily(
    thesisVersionId: string,
    date?: Date
  ): Promise<SourcingMetrics> {
    const targetDate = date || new Date()
    targetDate.setHours(0, 0, 0, 0)

    const tomorrow = new Date(targetDate)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Count discoveries (new source items)
    const discoveries = await prisma.sourceItem.count({
      where: {
        discoveredAt: {
          gte: targetDate,
          lt: tomorrow,
        },
        status: 'new',
      },
    })

    // Count approvals (companies created from source items)
    const approvals = await prisma.company.count({
      where: {
        thesisVersionId,
        createdAt: {
          gte: targetDate,
          lt: tomorrow,
        },
      },
    })

    // Count duplicates merged
    const duplicatesMerged = 0 // Could track if we maintain merge history

    // Calculate average quality score
    const qualityStats = await prisma.company.aggregate({
      where: { thesisVersionId },
      _avg: { qualityScore: true },
    })

    const confidenceStats = await prisma.company.aggregate({
      where: { thesisVersionId },
      _avg: { confidenceScore: true },
    })

    // Estimate spend (1 unit per discovery)
    const budgetUsage = await prisma.budgetUsage.findFirst({
      where: {
        date: targetDate,
      },
    })

    const spendEstimate = budgetUsage?.dailyCost || 0

    // Get top sources
    const topSourcesData = await prisma.sourceItem.groupBy({
      by: ['sourceType'],
      where: {
        discoveredAt: {
          gte: targetDate,
          lt: tomorrow,
        },
      },
      _count: true,
      orderBy: {
        _count: {
          sourceType: 'desc',
        },
      },
      take: 5,
    })

    const topSources = topSourcesData.map(
      (s) => `${s.sourceType}: ${(s as any)._count}`
    )

    const metrics: SourcingMetrics = {
      date: targetDate,
      discoveries,
      approvals,
      duplicatesMerged,
      avgQualityScore: qualityStats._avg.qualityScore || 50,
      avgConfidenceScore: confidenceStats._avg.confidenceScore || 50,
      spendEstimate,
      topSources,
    }

    return metrics
  }

  /**
   * Save metrics to database
   */
  static async saveMetrics(
    thesisVersionId: string,
    metrics: SourcingMetrics
  ): Promise<any> {
    const date = new Date(metrics.date)
    date.setHours(0, 0, 0, 0)

    // Check if metrics already exist for this day
    const existing = await prisma.metrics.findFirst({
      where: {
        thesisVersionId,
        date,
      },
    })

    const data = {
      discoveries: metrics.discoveries,
      approvals: metrics.approvals,
      duplicatesMerged: metrics.duplicatesMerged,
      avgQualityScore: metrics.avgQualityScore,
      avgConfidenceScore: metrics.avgConfidenceScore,
      spendEstimate: metrics.spendEstimate,
      topSources: JSON.stringify(metrics.topSources || []),
    }

    if (existing) {
      return prisma.metrics.update({
        where: { id: existing.id },
        data,
      })
    }

    return prisma.metrics.create({
      data: {
        date,
        thesisVersionId,
        ...data,
      },
    })
  }

  /**
   * Get metrics for a date range
   */
  static async getMetricsRange(
    thesisVersionId: string,
    startDate: Date,
    endDate: Date
  ): Promise<SourcingMetrics[]> {
    const metrics = await prisma.metrics.findMany({
      where: {
        thesisVersionId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { date: 'asc' },
    })

    return metrics.map((m) => ({
      date: m.date,
      discoveries: m.discoveries,
      approvals: m.approvals,
      duplicatesMerged: m.duplicatesMerged,
      avgQualityScore: m.avgQualityScore,
      avgConfidenceScore: m.avgConfidenceScore,
      spendEstimate: m.spendEstimate,
      topSources: m.topSources ? JSON.parse(m.topSources) : [],
    }))
  }

  /**
   * Calculate conversion rate (approvals / discoveries)
   */
  static calculateConversionRate(
    discoveries: number,
    approvals: number
  ): number {
    if (discoveries === 0) return 0
    return (approvals / discoveries) * 100
  }

  /**
   * Get performance by thesis version
   */
  static async getPerformanceByThesis(): Promise<any[]> {
    const performance = await prisma.metrics.groupBy({
      by: ['thesisVersionId'],
      _sum: {
        discoveries: true,
        approvals: true,
        duplicatesMerged: true,
      },
      _avg: {
        avgQualityScore: true,
        avgConfidenceScore: true,
        spendEstimate: true,
      },
    })

    const results = []
    for (const p of performance) {
      const thesis = await prisma.thesis.findUnique({
        where: { id: p.thesisVersionId },
      })

      if (thesis) {
        results.push({
          thesisName: thesis.name,
          version: thesis.version,
          totalDiscoveries: p._sum.discoveries || 0,
          totalApprovals: p._sum.approvals || 0,
          conversionRate: this.calculateConversionRate(
            p._sum.discoveries || 0,
            p._sum.approvals || 0
          ),
          avgQualityScore: p._avg.avgQualityScore || 0,
          avgConfidenceScore: p._avg.avgConfidenceScore || 0,
          totalSpend: p._sum.spendEstimate || 0,
        })
      }
    }

    return results
  }
}
