import { prisma } from '@/lib/prisma'

/**
 * Investor Geography Scoring
 *
 * This service applies thesis investor geography constraints to company scores.
 * Investor geography is a SOFT SIGNAL that influences confidence/quality scoring,
 * NOT a hard filter. Companies are never blocked based on investor geography.
 *
 * Scoring Rules:
 * - "ignore": Don't consider investor geography (no score adjustment)
 * - "any": If company has ANY investor in allowed geographies, +10 to confidence
 * - "primary": If company's primary investor is in allowed geographies, +15 to confidence
 *
 * Primary investor = first investor in the CompanyInvestor relation.
 */
export class InvestorScorer {
  /**
   * Apply investor geography score adjustment based on thesis
   *
   * Returns adjusted confidence score (0-100 range)
   */
  static async scoreCompanyByInvestorGeo(
    companyId: string,
    thesisVersionId: string,
    currentConfidence: number
  ): Promise<number> {
    // Fetch thesis investor criteria
    const thesis = await prisma.thesis.findUnique({
      where: { id: thesisVersionId },
    })

    if (!thesis || thesis.investorGeoRequirement === 'ignore') {
      // No adjustment if thesis doesn't require investor geo scoring
      return currentConfidence
    }

    const allowedGeos = thesis.allowedInvestorGeographies
      ? JSON.parse(thesis.allowedInvestorGeographies)
      : []

    if (allowedGeos.length === 0) {
      return currentConfidence
    }

    // Fetch company's investors
    const companyInvestors = await prisma.companyInvestor.findMany({
      where: { companyId },
      include: { investor: true },
      orderBy: { createdAt: 'asc' }, // Earliest = primary
    })

    if (companyInvestors.length === 0) {
      // No investors linked; no adjustment
      return currentConfidence
    }

    let adjustment = 0

    if (thesis.investorGeoRequirement === 'any') {
      // Check if ANY investor is in allowed geographies
      const hasMatchingInvestor = companyInvestors.some((ci) =>
        allowedGeos.includes(ci.investor.geography)
      )
      if (hasMatchingInvestor) {
        adjustment = 10
      }
    } else if (thesis.investorGeoRequirement === 'primary') {
      // Check if PRIMARY (first) investor is in allowed geographies
      const primaryInvestor = companyInvestors[0]?.investor
      if (primaryInvestor && allowedGeos.includes(primaryInvestor.geography)) {
        adjustment = 15
      }
    }

    // Apply adjustment and clamp to 0-100
    const adjusted = currentConfidence + adjustment
    return Math.max(0, Math.min(100, adjusted))
  }

  /**
   * Get investor geography summary for a company
   *
   * Useful for display/auditing why a score changed
   */
  static async getInvestorGeoSummary(companyId: string): Promise<{
    investors: Array<{ name: string; geography: string; type: string }>
    summary: string
  }> {
    const companyInvestors = await prisma.companyInvestor.findMany({
      where: { companyId },
      include: { investor: true },
      orderBy: { createdAt: 'asc' },
    })

    const investors = companyInvestors.map((ci) => ({
      name: ci.investor.name,
      geography: ci.investor.geography,
      type: ci.investor.type,
    }))

    const summary =
      investors.length === 0
        ? 'No investors linked'
        : `${investors.length} investor(s): ${investors
            .map((i) => `${i.name} (${i.geography})`)
            .join(', ')}`

    return { investors, summary }
  }

  /**
   * Batch score companies by investor geo for a thesis
   *
   * Apply investor geography scoring to multiple companies at once
   */
  static async scoreCompaniesForThesis(
    thesisVersionId: string
  ): Promise<Array<{ companyId: string; adjustedConfidence: number }>> {
    const companies = await prisma.company.findMany({
      where: { thesisVersionId },
      select: { id: true, confidenceScore: true },
    })

    const results = []
    for (const company of companies) {
      const adjusted = await this.scoreCompanyByInvestorGeo(
        company.id,
        thesisVersionId,
        company.confidenceScore
      )
      results.push({
        companyId: company.id,
        adjustedConfidence: adjusted,
      })
    }

    return results
  }

  /**
   * Link investor to company
   *
   * Used when enriching company data or manual additions
   */
  static async linkInvestor(
    companyId: string,
    investorId: string
  ): Promise<any> {
    return prisma.companyInvestor.create({
      data: {
        companyId,
        investorId,
      },
    })
  }

  /**
   * Get or create investor by name
   *
   * Convenience method for enrichment
   */
  static async getOrCreateInvestor(
    name: string,
    geography: string,
    type: string = 'VC'
  ): Promise<any> {
    let investor = await prisma.investor.findUnique({
      where: { name },
    })

    if (!investor) {
      investor = await prisma.investor.create({
        data: { name, geography, type },
      })
    }

    return investor
  }
}
