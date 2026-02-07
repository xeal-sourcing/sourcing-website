# VC Sourcing MVP

A production-ready web application for venture sourcing and monthly network distribution, optimized for VC workflows with strict compliance guardrails.

## Overview

VC Sourcing helps venture capitalists:
- Source companies that appear to be actively fundraising
- Manually add companies with enriched LinkedIn references
- Organize companies by stage and thesis fit
- Produce monthly distributable digests for targeted networks
- Track sourcing effectiveness over time
- Maintain strict cost controls and budget limits

## Key Features

- **Thesis Versioning**: Create multiple investment thesis versions with stage, sector, geographic, and investor geography focus
- **Investor Geography Signals**: Soft scoring adjustments based on investor headquarters (US, UK, EU)
- **Smart Sourcing**: Automated signal detection from curated sources (with human approval)
- **Duplicate Detection**: Find and merge potential duplicate company records
- **Network Segmentation**: Create targeted audience segments for digest distribution
- **Monthly Digests**: Generate professional HTML/Markdown/CSV digests grouped by stage
- **Budget Controls**: Hard limits on daily and monthly API usage
- **Metrics Tracking**: Monitor discoveries, approvals, quality scores, and ROI per thesis

## Compliance & Ethical Guidelines

⚠️ **Important**: This application is built with strict compliance constraints:

- **No LinkedIn Scraping**: LinkedIn is used as a signal and reference ONLY
  - Founders manually paste LinkedIn URLs for founder/company pages
  - URLs are stored as references, never scraped or accessed programmatically
  - Clear disclaimers in the UI indicate LinkedIn usage

- **Human-in-the-Loop**: All sourcing items require human approval before becoming companies

- **Budget Enforcement**: Hard stops at daily/monthly cost limits to prevent runaway spending

- **Robot.txt Compliance**: All RSS/API sourcing respects robots.txt and rate limits

## Tech Stack

- **Framework**: Next.js 14 (App Router) with TypeScript
- **UI**: Tailwind CSS + shadcn/ui
- **Database**: Prisma ORM with SQLite (dev) / Postgres (prod)
- **Email**: Resend
- **Scheduled Jobs**: node-cron
- **Auth**: Simple token-based admin authentication

## Setup

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repo>
cd sourcing-website
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your values:
```
ADMIN_TOKEN=your-secret-admin-token-here
DATABASE_URL="file:./dev.db"
RESEND_API_KEY=your-resend-api-key
DAILY_API_COST_LIMIT=50
MONTHLY_API_COST_LIMIT=1000
SOURCING_ENABLED=true
```

4. Generate Prisma client:
```bash
npm run prisma:generate
```

5. Create database and seed with sample data:
```bash
npm run prisma:migrate
npm run prisma:seed
```

6. Start the development server:
```bash
npm run dev
```

7. Open [http://localhost:3000](http://localhost:3000) in your browser

8. Login with your `ADMIN_TOKEN`

## How Sourcing Works

### 1. Create a Thesis

A thesis defines your investment criteria:
- Target stages (Seed, Series A, B, C)
- Sectors and keywords
- Geographic focus
- Customer profile

Thesis versions are preserved historically to track performance per version.

### 2. Run Sourcing

Sourcing fetches from safe, public sources:
- RSS feeds of relevant news
- Public company APIs
- Curated discovery lists
- Manual submissions

**Signal Detection**: Each discovery is analyzed for keywords like:
- **Positive**: "raising", "seed round", "fundraising", "stealth"
- **Negative**: "closed its round", "acquired", "shutting down"

Confidence scores are calculated automatically (0-100).

### 3. Approve in Inbox

Raw discoveries appear in the "Sourcing Inbox" for human review:
- View title, snippet, detected signals
- See confidence score
- Approve → creates Company record
- Ignore → removed from queue
- Flag duplicate → merge later

### 4. Enrich & Manage Companies

For each company, you can:
- Edit name, website, one-liner
- Add fundraising evidence (articles, blog posts, founder posts, etc.)
- Add LinkedIn references (founder URLs, company pages)
- Assign quality score (0-100)
- Tag with sectors, regions
- Track investor relationships

**LinkedIn References**: Only manual references are supported. The UI provides fields for:
- Founder name
- Founder LinkedIn URL (e.g., linkedin.com/in/...)
- Company page URL (e.g., linkedin.com/company/...)

These are stored as metadata for reference and credibility, never programmatically accessed.

### 5. Detect & Merge Duplicates

The system automatically detects potential duplicates via:
- Fuzzy name matching
- Website domain matching

You can manually merge, choosing which fields to keep from each record.

### 6. Generate Monthly Digest

Create a digest for a specific network segment:
- Filter by stage, sector, geography
- Group companies by stage
- Format as editorial list:
  ```
  Name – one-liner | Latest: Stage – Investors | Website: URL | Evidence: type + link
  ```
- Export as HTML, Markdown, or CSV
- Send via email or copy to clipboard

### 7. Track Metrics

Monitor effectiveness:
- Discoveries vs approvals (conversion rate)
- Average quality & confidence scores
- Duplicate rate
- Performance per thesis version
- Cost efficiency

## Thesis Versioning

When you edit a thesis, a new version is created. Old versions remain active for historical tracking.

Example workflow:
1. Create "Series A AI" thesis v1 in Jan
2. In Feb, update it with new sectors → creates v2
3. Compare metrics: v1 discovered 50 companies, v2 discovered 60
4. Both versions can coexist; only one is "active" for new sourcing

### Investor Geography Constraints

Each thesis can define investor geography preferences (US, UK, EU). These are **soft signals** that influence company scoring, NOT hard filters:

- **"ignore"** (default): Investor geography not considered
- **"any"**: +10 confidence if company has ANY investor in allowed geographies
- **"primary"**: +15 confidence if company's primary investor matches allowed geographies

Companies are never blocked due to investor geography—only scored differently. This allows flexibility while capturing regional investor preferences.

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with token
- `GET /api/auth/check` - Check authentication status
- `POST /api/auth/logout` - Logout

### Companies
- `GET /api/companies` - List companies (with filters)
- `POST /api/companies` - Create company
- `GET /api/companies/[id]` - Get single company
- `PUT /api/companies/[id]` - Update company
- `DELETE /api/companies/[id]` - Delete company
- `POST /api/companies/duplicates` - Find duplicates
- `POST /api/companies/merge` - Merge two companies

### Thesis
- `GET /api/thesis` - List all thesis versions
- `POST /api/thesis` - Create new thesis

### Sourcing
- `POST /api/sourcing/run` - Trigger one-shot sourcing
- `GET /api/sourcing/status` - Get sourcing status & budget
- `GET /api/source-items` - Get pending inbox items
- `POST /api/source-items` - Add new source item
- `POST /api/source-items/[id]` - Approve or ignore item

### Digest
- `POST /api/digest/generate` - Generate digest
- `POST /api/digest/send` - Send digest via email

### Network Segments
- `GET /api/network-segments` - List segments
- `POST /api/network-segments` - Create segment

### Metrics
- `GET /api/metrics` - Get performance metrics

## Cost Controls

Budget is tracked daily and monthly:
- Each API call costs 1 unit
- MVP sourcing is low-cost (~1-5 units per run)
- Hard stop at limits; sourcing becomes disabled

To configure:
```
DAILY_API_COST_LIMIT=50      # ~$5/day (example)
MONTHLY_API_COST_LIMIT=1000  # ~$100/month (example)
```

## File Structure

```
├── app/                      # Next.js app
│   ├── api/                  # API routes
│   ├── (auth)/               # Auth pages
│   ├── page.tsx              # Dashboard
│   ├── thesis/               # Thesis pages
│   ├── inbox/                # Inbox pages
│   ├── companies/            # Companies pages
│   ├── digest/               # Digest pages
│   ├── segments/             # Segment pages
│   └── metrics/              # Metrics pages
├── components/               # React components
│   ├── layouts/              # Layout components
│   └── features/             # Feature components
├── lib/                      # Utilities & services
│   ├── services/             # Business logic (Budget, Sourcing, Digest, etc.)
│   ├── middleware/           # Auth middleware
│   ├── types.ts              # Type definitions
│   └── prisma.ts             # Prisma client
├── prisma/
│   ├── schema.prisma         # Database schema
│   └── seed.js               # Sample seed data
└── public/                   # Static files
```

## Development

### Database Commands

```bash
# Generate Prisma client
npm run prisma:generate

# Create migration
npm run prisma:migrate

# Seed database
npm run prisma:seed

# Open Prisma Studio
npm run prisma:studio
```

### Build & Test

```bash
# Type check
npm run typecheck

# Build for production
npm run build

# Start production server
npm start
```

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for instructions on deploying to Vercel with Postgres.

## Design Philosophy

- **Clean, professional**: Neutral colors, ample whitespace, list-style output
- **VC-friendly**: Digest output matches editorial standards
- **Credible**: Every company has evidence trail
- **Transparent**: Budget limits shown prominently
- **Compliant**: No ToS violations or hidden scraping

## Roadmap (Future)

- [ ] CSV bulk import for companies
- [ ] Slack digest distribution
- [ ] Advanced filtering & search
- [ ] Investor CRM integration
- [ ] Deal tracking
- [ ] Performance prediction models

## Support & Questions

For questions about setup, usage, or compliance, refer to [DEVELOPMENT.md](./DEVELOPMENT.md).

---

Built with ❤️ for venture capitalists who source with integrity.
