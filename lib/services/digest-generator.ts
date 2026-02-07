import { prisma } from '@/lib/prisma'
import { DigestOptions } from '@/lib/types'

/**
 * Generates monthly digests for network distribution
 */
export class DigestGenerator {
  /**
   * Generate digest for a network segment
   */
  static async generateDigest(
    options: DigestOptions
  ): Promise<{ html: string; markdown: string; companyIds: string[] }> {
    const segment = await prisma.networkSegment.findUnique({
      where: { id: options.networkSegmentId },
    })

    if (!segment) {
      throw new Error('Network segment not found')
    }

    // Parse criteria from segment
    const stageFocus = segment.stageFocus
      ? JSON.parse(segment.stageFocus)
      : []
    const sectorFocus = segment.sectorFocus
      ? JSON.parse(segment.sectorFocus)
      : []

    // Build query filters
    const stageFilter =
      stageFocus.length > 0 ? { stage: { in: stageFocus } } : {}
    const sectorFilter =
      sectorFocus.length > 0
        ? {
            // Sectors stored as JSON in company tags
            tags: {
              contains: sectorFocus[0],
            },
          }
        : {}

    // Fetch companies for digest
    const companies = await prisma.company.findMany({
      where: {
        fundraisingStatus: { in: ['Raising', 'Possibly'] },
        ...stageFilter,
        ...sectorFilter,
      },
      include: {
        fundraisingEvidence: {
          orderBy: { createdAt: 'desc' },
          take: 2,
        },
        linkedinReferences: true,
      },
      orderBy: [
        { stage: 'asc' },
        { qualityScore: 'desc' },
        { lastSeenDate: 'desc' },
      ],
    })

    const companyIds = companies.map((c) => c.id)

    // Generate markdown
    const markdown = this.generateMarkdown(
      companies,
      options.month,
      options.year,
      segment.name
    )

    // Generate HTML
    const html = this.generateHTML(markdown)

    return { html, markdown, companyIds }
  }

  /**
   * Generate markdown digest
   */
  private static generateMarkdown(
    companies: any[],
    month: number,
    year: number,
    segmentName: string
  ): string {
    const monthName = new Date(year, month - 1).toLocaleString('en-US', {
      month: 'long',
    })

    let markdown = `# Monthly Sourcing Digest\n\n`
    markdown += `**${monthName} ${year}** | ${segmentName}\n\n`
    markdown += `---\n\n`

    // Group by stage
    const byStage = this.groupByStage(companies)

    for (const [stage, stageCompanies] of Object.entries(byStage)) {
      markdown += `## ${stage}\n\n`

      for (const company of stageCompanies as any[]) {
        const investors = company.investors
          ? JSON.parse(company.investors).join(', ')
          : ''

        let evidence = 'No evidence'
        if (company.fundraisingEvidence.length > 0) {
          const ev = company.fundraisingEvidence[0]
          if (ev.url) {
            evidence = `[${ev.type}](${ev.url})`
          } else {
            evidence = `${ev.type}: ${ev.summary || ''}`
          }
        }

        markdown += `**${company.name}** – ${company.oneLiner || 'N/A'} | Latest: ${company.stage}`

        if (investors) {
          markdown += ` – ${investors}`
        }

        markdown += ` | Website: ${company.website || 'N/A'} | Evidence: ${evidence}\n\n`
      }
    }

    markdown += `---\n\n`
    markdown += `Generated: ${new Date().toISOString()}\n`

    return markdown
  }

  /**
   * Convert markdown to HTML
   */
  private static generateHTML(markdown: string): string {
    // Simple markdown to HTML conversion
    // In production, use a library like markdown-it or remark
    let html = markdown
      .replace(/^# (.*?)$/gm, '<h1>$1</h1>')
      .replace(/^## (.*?)$/gm, '<h2>$1</h2>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br/>')

    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:sans-serif;line-height:1.6;max-width:800px;margin:0 auto;padding:20px;background:#f8fafc}h1,h2{color:#334155}a{color:#0284c7}</style></head><body><p>${html}</p></body></html>`
  }

  /**
   * Group companies by stage
   */
  private static groupByStage(
    companies: any[]
  ): Record<string, any[]> {
    const grouped: Record<string, any[]> = {}

    for (const company of companies) {
      if (!grouped[company.stage]) {
        grouped[company.stage] = []
      }
      grouped[company.stage].push(company)
    }

    // Sort stages in logical order
    const stageOrder = ['Seed', 'Series A', 'Series B', 'Series C', 'Series D+']
    const sorted: Record<string, any[]> = {}

    for (const stage of stageOrder) {
      if (grouped[stage]) {
        sorted[stage] = grouped[stage]
      }
    }

    // Add any unknown stages
    for (const stage of Object.keys(grouped)) {
      if (!sorted[stage]) {
        sorted[stage] = grouped[stage]
      }
    }

    return sorted
  }

  /**
   * Save digest to database
   */
  static async saveDigest(
    month: number,
    year: number,
    networkSegmentId: string,
    html: string,
    markdown: string,
    companyIds: string[]
  ): Promise<any> {
    // Check if digest already exists
    const existing = await prisma.digest.findFirst({
      where: {
        month,
        year,
        networkSegmentId,
      },
    })

    if (existing) {
      // Update existing draft
      return prisma.digest.update({
        where: { id: existing.id },
        data: {
          html,
          markdown,
          includedCompanyIds: JSON.stringify(companyIds),
        },
      })
    }

    // Create new digest
    return prisma.digest.create({
      data: {
        month,
        year,
        networkSegmentId,
        html,
        markdown,
        includedCompanyIds: JSON.stringify(companyIds),
        status: 'draft',
      },
    })
  }

  /**
   * Export digest as CSV
   */
  static generateCSV(companies: any[]): string {
    const headers = [
      'Company',
      'Stage',
      'Website',
      'One-liner',
      'Quality Score',
      'Confidence Score',
    ]

    let csv = headers.join(',') + '\n'

    for (const company of companies) {
      csv += [
        `"${company.name}"`,
        company.stage,
        company.website || '',
        `"${company.oneLiner || ''}"`,
        company.qualityScore,
        company.confidenceScore,
      ].join(',')
      csv += '\n'
    }

    return csv
  }
}
