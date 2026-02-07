import { compareTwoStrings } from 'string-similarity'
import { prisma } from '@/lib/prisma'
import { DuplicateMatch } from '@/lib/types'

/**
 * Detects potential duplicate companies
 */
export class DuplicateDetector {
  /**
   * Find potential duplicates for a company
   */
  static async findDuplicates(
    companyName: string,
    website?: string,
    threshold = 0.75
  ): Promise<DuplicateMatch[]> {
    const companies = await prisma.company.findMany({
      where: {
        NOT: { name: companyName },
      },
      select: {
        id: true,
        name: true,
        website: true,
      },
    })

    const matches: DuplicateMatch[] = []

    for (const company of companies) {
      const nameScore = this.calculateNameSimilarity(companyName, company.name)

      // Check exact website match
      if (website && company.website) {
        const domain1 = this.extractDomain(website)
        const domain2 = this.extractDomain(company.website)

        if (domain1 && domain2 && domain1 === domain2) {
          matches.push({
            id: company.id,
            name: company.name,
            website: company.website,
            similarity: 1.0,
            reason: 'Exact domain match',
          })
          continue
        }
      }

      // Check name similarity
      if (nameScore >= threshold) {
        matches.push({
          id: company.id,
          name: company.name,
          website: company.website || undefined,
          similarity: nameScore,
          reason: `Name similarity: ${Math.round(nameScore * 100)}%`,
        })
      }
    }

    // Sort by similarity descending
    return matches.sort((a, b) => b.similarity - a.similarity)
  }

  /**
   * Calculate similarity score between company names
   */
  private static calculateNameSimilarity(
    name1: string,
    name2: string
  ): number {
    // Normalize names
    const normalize = (s: string) => {
      return s
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .trim()
    }

    const normalized1 = normalize(name1)
    const normalized2 = normalize(name2)

    if (normalized1 === normalized2) return 1.0
    if (normalized1.includes(normalized2) || normalized2.includes(normalized1))
      return 0.9

    // Use string similarity algorithm
    return compareTwoStrings(normalized1, normalized2)
  }

  /**
   * Extract domain from URL
   */
  private static extractDomain(url: string): string | null {
    try {
      const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`)
      return urlObj.hostname.replace('www.', '')
    } catch {
      return null
    }
  }

  /**
   * Merge two companies, keeping canonical data
   */
  static async mergeCompanies(
    primaryId: string,
    duplicateId: string,
    canonicalData: Partial<any>
  ): Promise<any> {
    const primary = await prisma.company.findUnique({
      where: { id: primaryId },
      include: {
        fundraisingEvidence: true,
        linkedinReferences: true,
      },
    })

    const duplicate = await prisma.company.findUnique({
      where: { id: duplicateId },
      include: {
        fundraisingEvidence: true,
        linkedinReferences: true,
      },
    })

    if (!primary || !duplicate) {
      throw new Error('One or both companies not found')
    }

    // Transfer evidence to primary
    if (duplicate.fundraisingEvidence.length > 0) {
      await prisma.fundraisingEvidence.updateMany({
        where: { companyId: duplicateId },
        data: { companyId: primaryId },
      })
    }

    // Transfer LinkedIn references to primary
    if (duplicate.linkedinReferences.length > 0) {
      await prisma.linkedInReference.updateMany({
        where: { companyId: duplicateId },
        data: { companyId: primaryId },
      })
    }

    // Update primary with canonical data
    const updated = await prisma.company.update({
      where: { id: primaryId },
      data: {
        ...canonicalData,
        lastSeenDate: new Date(),
      },
    })

    // Delete duplicate
    await prisma.company.delete({
      where: { id: duplicateId },
    })

    return updated
  }
}
