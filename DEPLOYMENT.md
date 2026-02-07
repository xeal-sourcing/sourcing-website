# Deployment Guide

This guide covers deploying VC Sourcing to production on Vercel with a managed Postgres database.

## Production Checklist

- [ ] Database provisioned and migrated
- [ ] Environment variables set
- [ ] Email service configured
- [ ] Admin token secured
- [ ] Build passes locally
- [ ] Deployed to staging first

## Database Setup

### Option 1: Vercel Postgres (Recommended)

1. Go to [Vercel Postgres Dashboard](https://vercel.com/dashboard/stores?type=postgres)
2. Create a new database
3. Copy the connection string

### Option 2: Neon

1. Go to [Neon Console](https://console.neon.tech)
2. Create a new project
3. Copy the connection string

### Option 3: Railway or Supabase

Follow their respective documentation for Postgres setup.

## Environment Variables

Create a `.env.production` file with:

```
# Database (from provider above)
DATABASE_URL=postgresql://user:password@host:port/dbname

# Admin Authentication
ADMIN_TOKEN=your-very-secret-token-here-min-32-chars

# Email Service
RESEND_API_KEY=your-resend-api-key

# Budget Limits
DAILY_API_COST_LIMIT=100
MONTHLY_API_COST_LIMIT=2000

# Sourcing
SOURCING_ENABLED=true
SOURCING_SCHEDULE="0 8 * * *"  # 8 AM daily

# Environment
NODE_ENV=production
```

**⚠️ Security**: Never commit `.env.production`. Store secrets in Vercel's dashboard:

1. Go to your Vercel project settings
2. Environment Variables
3. Add each secret individually
4. Set to "Production" environment

## Vercel Deployment

### 1. Connect Repository

```bash
# Push code to GitHub
git add .
git commit -m "Ready for deployment"
git push origin main
```

Then in Vercel dashboard:
1. Import project from Git
2. Select repository
3. Configure build settings (defaults are fine)

### 2. Set Environment Variables

In Vercel dashboard:
1. Project Settings → Environment Variables
2. Add all keys from production checklist
3. Mark as Production

### 3. Deploy

```bash
# Deploy from CLI
vercel --prod
```

Or merge to main and Vercel auto-deploys.

### 4. Run Migrations

After first deployment, run migrations on production database:

```bash
# Via Vercel CLI
vercel env pull  # Get production env vars locally
npx prisma migrate deploy  # Run migrations

# Or use Vercel Functions
```

### 5. Seed Production (Optional)

```bash
DATABASE_URL=<prod-url> npm run prisma:seed
```

## Database Migrations

### Create Migration

After schema changes:

```bash
npx prisma migrate dev --name <description>
```

This creates a migration file in `prisma/migrations/`.

### Deploy Migration

On Vercel, migrations run automatically during deployment if:
1. `prisma/migrations/` folder is committed
2. `prisma migrate deploy` is in build process

Add to `package.json`:
```json
"scripts": {
  "build": "prisma migrate deploy && next build"
}
```

## Monitoring & Logs

### View Logs

In Vercel dashboard:
1. Deployments → select deployment
2. Logs tab
3. Filter by Function or Application logs

### Database Logs

Most providers have query logs:
- Vercel Postgres: Metrics dashboard
- Neon: SQL Editor → Query History
- Supabase: Database → Query Performance

## Backup & Recovery

### Automated Backups

Most providers have daily backups:
- Vercel Postgres: Automatic daily backups (7-day retention)
- Neon: Automatic backups
- Supabase: Free daily backups

### Manual Backup

```bash
# Backup locally
pg_dump $DATABASE_URL > backup.sql

# Restore
psql $DATABASE_URL < backup.sql
```

## Troubleshooting

### Deployment Fails

Check build logs:
1. Vercel dashboard → Deployments → Failed deployment
2. Look for TypeScript or build errors
3. Common issues:
   - Missing env vars → Add to Vercel dashboard
   - Type errors → Run `npm run typecheck` locally
   - Import errors → Check `next.config.js`

### Database Connection Errors

```
Error: connect ENOENT /var/run/postgresql/.s.PGSQL.5432
```

- DATABASE_URL is missing or wrong
- Check Vercel env vars are set
- Run `vercel env pull` to verify locally

### Out of Memory

If Prisma migration fails due to memory:
1. Increase Vercel Function timeout
2. Break migration into smaller parts
3. Use managed database provider's direct interface

## Performance Optimization

### Database Indexes

Prisma schema already includes indexes on:
- `Company.thesisVersionId`
- `Company.stage`
- `SourceItem.status`
- `Digest.networkSegmentId`

For additional queries, add indexes in schema:
```prisma
model Company {
  // ...
  @@index([qualityScore])
  @@index([lastSeenDate])
}
```

### Caching

Add to `next.config.js`:
```javascript
const nextConfig = {
  headers: async () => [
    {
      source: '/api/:path*',
      headers: [
        { key: 'Cache-Control', value: 'no-store' },
      ],
    },
  ],
}
```

## Scheduled Jobs

Currently uses simple API endpoints. For production, upgrade to:

### Option 1: Vercel Cron Functions

```typescript
// app/api/cron/daily-metrics.ts
export const config = {
  runtime: 'nodejs',
}

export default async function handler(req, res) {
  // Verify cron secret
  if (req.headers['authorization'] !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).send('Unauthorized')
  }

  // Run aggregation
  await MetricsAggregator.aggregateDaily(...)
  return res.status(200).json({ success: true })
}
```

Then in Vercel dashboard:
1. Settings → Cron Jobs
2. Add endpoint: `https://yourdomain.com/api/cron/daily-metrics`
3. Schedule: `0 1 * * *` (1 AM UTC daily)

### Option 2: External Service

Use services like:
- Checkly
- Cronitor
- AWS Lambda + EventBridge

## Custom Domain

1. In Vercel dashboard: Settings → Domains
2. Add your domain
3. Update DNS records per instructions
4. Wait for DNS propagation

## SSL/TLS

Vercel auto-provisions Let's Encrypt SSL for all deployments. No action needed.

## Rollback

To rollback to previous deployment:

1. Vercel dashboard → Deployments
2. Select previous deployment
3. Click "Redeploy"

⚠️ **Caution**: If database schema changed, ensure migrations are compatible.

## Support

For Vercel support: https://vercel.com/help
For Prisma support: https://pris.ly/help
