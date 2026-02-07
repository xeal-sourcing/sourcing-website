const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create thesis
  const thesis = await prisma.thesis.create({
    data: {
      name: 'Enterprise AI SaaS',
      description: 'AI-powered B2B SaaS for enterprise customers',
      version: 1,
      isActive: true,
      targetStages: JSON.stringify(['Seed', 'Series A', 'Series B']),
      sectors: JSON.stringify(['enterprise software', 'AI/ML', 'SaaS']),
      keywordInclude: JSON.stringify([
        'AI',
        'enterprise',
        'SaaS',
        'automation',
      ]),
      keywordExclude: JSON.stringify(['consumer', 'gaming', 'social']),
      geoFocus: JSON.stringify(['US', 'EU']),
      customerFocus: 'Enterprise, Fortune 500',
      // Investor geography criteria (soft signal for scoring, not a hard filter)
      allowedInvestorGeographies: JSON.stringify(['US', 'UK', 'EU']),
      investorGeoRequirement: 'primary',
    },
  })

  console.log(`Created thesis: ${thesis.id}`)

  // Create sample investors
  const investors = [
    { name: 'Sequoia Capital', geography: 'US', type: 'VC' },
    { name: 'a16z', geography: 'US', type: 'VC' },
    { name: 'Accel', geography: 'EU', type: 'VC' },
    { name: 'GGV Capital', geography: 'US', type: 'VC' },
    { name: 'Index Ventures', geography: 'UK', type: 'VC' },
    { name: 'Point72', geography: 'US', type: 'Corporate' },
    { name: 'Balderton Capital', geography: 'EU', type: 'VC' },
  ]

  const createdInvestors = []
  for (const investor of investors) {
    const created = await prisma.investor.create({ data: investor })
    createdInvestors.push(created)
    console.log(`Created investor: ${created.name} (${created.geography})`)
  }

  // Create sample companies
  const companies = [
    {
      name: 'DataFlow AI',
      website: 'https://dataflow-ai.io',
      oneLiner: 'AI-powered data pipeline automation for enterprises',
      stage: 'Seed',
      thesisVersionId: thesis.id,
      confidenceScore: 75,
      qualityScore: 80,
      fundraisingStatus: 'Raising',
      investors: JSON.stringify(['Sequoia Capital', 'a16z']),
      tags: JSON.stringify(['AI', 'Data', 'Enterprise']),
    },
    {
      name: 'ComplianceBot',
      website: 'https://compliancebot.ai',
      oneLiner: 'Automated compliance monitoring for regulated industries',
      stage: 'Series A',
      thesisVersionId: thesis.id,
      confidenceScore: 85,
      qualityScore: 85,
      fundraisingStatus: 'Raising',
      investors: JSON.stringify(['Accel', 'GGV']),
      tags: JSON.stringify(['AI', 'Compliance', 'Enterprise']),
    },
    {
      name: 'InsightEngine',
      website: 'https://insightengine.dev',
      oneLiner: 'Generative AI for business intelligence',
      stage: 'Series B',
      thesisVersionId: thesis.id,
      confidenceScore: 70,
      qualityScore: 75,
      fundraisingStatus: 'Possibly',
      investors: JSON.stringify(['Index Ventures', 'Point72']),
      tags: JSON.stringify(['AI', 'Analytics', 'Enterprise']),
    },
  ]

  for (let i = 0; i < companies.length; i++) {
    const company = companies[i]
    const created = await prisma.company.create({ data: company })
    console.log(`Created company: ${created.name}`)

    // Link to investors (assign 1-2 random investors per company)
    const numInvestors = Math.floor(Math.random() * 2) + 1
    const investorIndices = new Set()
    while (investorIndices.size < numInvestors) {
      investorIndices.add(Math.floor(Math.random() * createdInvestors.length))
    }

    for (const investorIdx of investorIndices) {
      await prisma.companyInvestor.create({
        data: {
          companyId: created.id,
          investorId: createdInvestors[investorIdx].id,
        },
      })
    }

    // Add fundraising evidence
    await prisma.fundraisingEvidence.create({
      data: {
        companyId: created.id,
        type: 'news',
        url: `https://techcrunch.com/${created.name.replace(/\s+/g, '-').toLowerCase()}`,
        summary: `${created.name} raises funding round`,
        strength: 'strong',
      },
    })

    // Add LinkedIn reference
    await prisma.linkedInReference.create({
      data: {
        companyId: created.id,
        founderName: 'Jane Doe',
        linkedinUrl: `https://linkedin.com/in/jane-${created.name.replace(/\s+/g, '-').toLowerCase()}`,
        note: 'CEO and co-founder',
        addedByHuman: true,
      },
    })
  }

  // Create network segments
  const segment1 = await prisma.networkSegment.create({
    data: {
      name: 'Tier 1 VCs',
      description: 'Top-tier venture capital firms',
      stageFocus: JSON.stringify(['Seed', 'Series A']),
      sectorFocus: JSON.stringify(['AI/ML', 'Enterprise']),
      geoFocus: JSON.stringify(['US']),
      emailRecipients: JSON.stringify(['partners@top-vc.com']),
    },
  })

  const segment2 = await prisma.networkSegment.create({
    data: {
      name: 'Angel Network',
      description: 'Angel investors and founders',
      stageFocus: JSON.stringify(['Seed']),
      sectorFocus: JSON.stringify(['AI/ML']),
      geoFocus: JSON.stringify(['US', 'EU']),
      emailRecipients: JSON.stringify(['angels@network.com']),
    },
  })

  console.log(`Created segments: ${segment1.id}, ${segment2.id}`)

  // Create sample source items
  await prisma.sourceItem.create({
    data: {
      url: 'https://techcrunch.com/dataflow-ai-raises-seed',
      title: 'DataFlow AI Raises $2M Seed Round',
      snippet:
        'DataFlow AI, an AI-powered data pipeline automation startup, announced today...',
      sourceType: 'rss',
      signalsDetected: JSON.stringify(['positive: raising', 'positive: seed']),
      costUnits: 1,
      status: 'new',
    },
  })

  console.log('Seed data created successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
