import { prisma } from '@/lib/prisma'

/**
 * Enriches company data from safe, public sources
 * IMPORTANT: Never scrapes LinkedIn or authenticated content
 */
export class EnrichmentService {
  /**
   * Enrich company with public data
   * For MVP: validates and normalizes input data
   * Can be extended with safe public APIs (Company House, SEC filings, etc.)
   */
  static async enrichCompany(
    companyId: string,
    data: {
      website?: string
      oneLiner?: string
      investors?: string[]
      tags?: string[]
    }
  ): Promise<any> {
    const company = await prisma.company.findUnique({
      where: { id: companyId },
    })

    if (!company) {
      throw new Error('Company not found')
    }

    const updates: any = {}

    // Normalize and validate website
    if (data.website) {
      updates.website = this.normalizeWebsite(data.website)
    }

    // Update one-liner if provided
    if (data.oneLiner) {
      updates.oneLiner = data.oneLiner.trim().substring(0, 200)
    }

    // Store investors as JSON
    if (data.investors && data.investors.length > 0) {
      updates.investors = JSON.stringify(data.investors)
    }

    // Store tags as JSON
    if (data.tags && data.tags.length > 0) {
      updates.tags = JSON.stringify(data.tags)
    }

    return prisma.company.update({
      where: { id: companyId },
      data: updates,
    })
  }

  /**
   * Normalize website URL
   */
  static normalizeWebsite(url: string): string {
    try {
      const urlObj = new URL(
        url.startsWith('http') ? url : `https://${url}`
      )
      return urlObj.href
    } catch {
      return url
    }
  }

  /**
   * Validate company data completeness
   */
  static getEnrichmentScore(company: any): number {
    let score = 0
    const maxScore = 100

    // Website (20 points)
    if (company.website) score += 20

    // One-liner (20 points)
    if (company.oneLiner && company.oneLiner.length > 10) score += 20

    // Fundraising evidence (20 points)
    if (company.fundraisingEvidence && company.fundraisingEvidence.length > 0) {
      score += 20
    }

    // Investors (20 points)
    if (company.investors) {
      try {
        const investors = JSON.parse(company.investors)
        if (investors.length > 0) score += 20
      } catch {
        // Invalid JSON
      }
    }

    // LinkedIn references (10 points bonus)
    if (
      company.linkedinReferences &&
      company.linkedinReferences.length > 0
    ) {
      score = Math.min(maxScore, score + 10)
    }

    return Math.min(score, maxScore)
  }

  /**
   * Add LinkedIn reference (manual only, never scraped)
   */
  static async addLinkedInReference(
    companyId: string,
    founderName: string,
    linkedinUrl: string,
    note?: string
  ): Promise<any> {
    // Validate LinkedIn URL format
    if (!this.isValidLinkedInUrl(linkedinUrl)) {
      throw new Error('Invalid LinkedIn URL')
    }

    return prisma.linkedInReference.create({
      data: {
        companyId,
        founderName: founderName || undefined,
        linkedinUrl,
        note,
        addedByHuman: true,
      },
    })
  }

  /**
   * Validate LinkedIn URL format
   */
  private static isValidLinkedInUrl(url: string): boolean {
    try {
      const urlObj = new URL(url)
      return (
        urlObj.hostname.includes('linkedin.com') &&
        (urlObj.pathname.includes('/in/') || urlObj.pathname.includes('/company/'))
      )
    } catch {
      return false
    }
  }

  /**
   * Get enrichment recommendations for a company
   */
  static getEnrichmentRecommendations(company: any): string[] {
    const recommendations = []

    if (!company.website) {
      recommendations.push('Add company website')
    }

    if (!company.oneLiner || company.oneLiner.length < 10) {
      recommendations.push('Add or improve one-liner description')
    }

    if (
      !company.investors ||
      (typeof company.investors === 'string' &&
        JSON.parse(company.investors).length === 0)
    ) {
      recommendations.push('Add known investors')
    }

    if (
      !company.fundraisingEvidence ||
      company.fundraisingEvidence.length === 0
    ) {
      recommendations.push('Add fundraising evidence')
    }

    if (
      !company.linkedinReferences ||
      company.linkedinReferences.length === 0
    ) {
      recommendations.push('Add LinkedIn reference (founder or company page)')
    }

    return recommendations
  }
}
