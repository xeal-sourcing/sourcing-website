import { prisma } from '@/lib/prisma'
import { BudgetManager } from '@/lib/services/budget-manager'
import { InvestorScorer } from '@/lib/services/investor-scorer'
import { SourceItemData } from '@/lib/types'

// Keywords that signal active fundraising
const POSITIVE_SIGNALS = [
  'raising',
  'fundraising',
  'looking to raise',
  'seed round',
  'series a',
  'series b',
  'series c',
  'stealth',
  'launch',
  'founded',
  'announced',
  'investment',
  'backed by',
]

// Keywords that signal fundraising is NOT happening
const NEGATIVE_SIGNALS = [
  'closed its round',
  'raised $',
  'completed funding',
  'acquired by',
  'shutting down',
  'ceased operations',
]

/**
 * Handles company sourcing from various sources
 */
export class SourcingEngine {
  /**
   * Analyze text for fundraising signals
   */
  static analyzeSignals(text: string): {
    signals: string[]
    confidence: number
  } {
    const lowerText = text.toLowerCase()
    const detectedSignals: string[] = []
    let confidence = 50 // Base confidence

    // Check for negative signals (reduces confidence)
    for (const signal of NEGATIVE_SIGNALS) {
      if (lowerText.includes(signal)) {
        detectedSignals.push(`negative: ${signal}`)
        confidence -= 20
      }
    }

    // Check for positive signals (increases confidence)
    for (const signal of POSITIVE_SIGNALS) {
      if (lowerText.includes(signal)) {
        detectedSignals.push(`positive: ${signal}`)
        confidence += 15
      }
    }

    // Clamp confidence between 0-100
    confidence = Math.max(0, Math.min(100, confidence))

    return {
      signals: detectedSignals,
      confidence,
    }
  }

  /**
   * Create a source item from discovery
   */
  static async createSourceItem(
    data: SourceItemData
  ): Promise<any> {
    // Check for duplicates
    const existing = await prisma.sourceItem.findUnique({
      where: { url: data.url },
    })

    if (existing) {
      return existing
    }

    // Analyze signals
    const analysis = this.analyzeSignals(
      `${data.title} ${data.snippet}`
    )

    // Check budget before recording
    const canSpend = await BudgetManager.canSpend(data.costUnits || 1)
    if (!canSpend) {
      throw new Error('Budget limit exceeded')
    }

    // Record cost
    await BudgetManager.recordCost(data.costUnits || 1)

    // Create source item
    const sourceItem = await prisma.sourceItem.create({
      data: {
        url: data.url,
        title: data.title,
        snippet: data.snippet,
        sourceType: data.sourceType,
        signalsDetected: JSON.stringify(analysis.signals),
        costUnits: data.costUnits || 1,
        status: 'new',
      },
    })

    return sourceItem
  }

  /**
   * Approve a source item and convert to company
   *
   * INVESTOR GEOGRAPHY SCORING:
   * After creating the company, we apply thesis investor geography constraints.
   * These are SOFT SIGNALS that adjust the confidence score:
   * - "ignore" (default): No adjustment based on investor geography
   * - "any": +10 if company has ANY investor in allowed geographies
   * - "primary": +15 if company's primary investor matches allowed geographies
   *
   * Investor geography NEVER blocks company approval - it only influences scoring.
   */
  static async approveSourceItem(
    sourceItemId: string,
    companyData: {
      name: string
      website?: string
      oneLiner?: string
      stage: string
      thesisVersionId: string
    }
  ): Promise<any> {
    const sourceItem = await prisma.sourceItem.findUnique({
      where: { id: sourceItemId },
    })

    if (!sourceItem) {
      throw new Error('Source item not found')
    }

    // Analyze to set initial scores
    const analysis = this.analyzeSignals(
      `${sourceItem.title} ${sourceItem.snippet}`
    )

    // Create company with initial confidence score
    const company = await prisma.company.create({
      data: {
        name: companyData.name,
        website: companyData.website,
        oneLiner: companyData.oneLiner,
        stage: companyData.stage,
        thesisVersionId: companyData.thesisVersionId,
        confidenceScore: analysis.confidence,
        qualityScore: 60, // Default quality score for new companies
        fundraisingStatus: 'Possibly',
      },
    })

    // Apply investor geography scoring adjustment
    // If the company has linked investors, their geography may boost confidence
    const adjustedConfidence = await InvestorScorer.scoreCompanyByInvestorGeo(
      company.id,
      companyData.thesisVersionId,
      analysis.confidence
    )

    // Update company with adjusted confidence if it changed
    if (adjustedConfidence !== analysis.confidence) {
      await prisma.company.update({
        where: { id: company.id },
        data: { confidenceScore: adjustedConfidence },
      })
    }

    // Add evidence from source item
    await prisma.fundraisingEvidence.create({
      data: {
        companyId: company.id,
        type: sourceItem.sourceType === 'rss' ? 'blog' : 'manual_note',
        url: sourceItem.url,
        summary: sourceItem.snippet,
        strength: 'medium',
      },
    })

    // Mark source item as approved
    await prisma.sourceItem.update({
      where: { id: sourceItemId },
      data: { status: 'approved' },
    })

    return company
  }

  /**
   * Ignore a source item
   */
  static async ignoreSourceItem(sourceItemId: string): Promise<void> {
    await prisma.sourceItem.update({
      where: { id: sourceItemId },
      data: { status: 'ignored' },
    })
  }

  /**
   * Get pending source items for review
   */
  static async getPendingItems(limit = 10, offset = 0): Promise<any[]> {
    return prisma.sourceItem.findMany({
      where: { status: 'new' },
      orderBy: { discoveredAt: 'desc' },
      take: limit,
      skip: offset,
    })
  }

  /**
   * Count pending items
   */
  static async getPendingCount(): Promise<number> {
    return prisma.sourceItem.count({
      where: { status: 'new' },
    })
  }
}
