# Development Guide

Comprehensive guide for local development, testing, and contributing to VC Sourcing.

## Local Setup

### 1. Clone & Install

```bash
git clone <repo>
cd sourcing-website
npm install
```

### 2. Create Local Environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
ADMIN_TOKEN=dev-token-12345
DATABASE_URL="file:./dev.db"
RESEND_API_KEY=optional-for-local-testing
DAILY_API_COST_LIMIT=50
MONTHLY_API_COST_LIMIT=1000
SOURCING_ENABLED=true
NODE_ENV=development
```

### 3. Initialize Database

```bash
# Generate Prisma client
npm run prisma:generate

# Create database and run migrations
npm run prisma:migrate

# (Optional) Seed with sample data
npm run prisma:seed
```

### 4. Start Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and login with token: `dev-token-12345`

## Prisma CLI Cheatsheet

```bash
# Generate Prisma client (after schema changes)
npm run prisma:generate

# Create new migration
npm run prisma:migrate -- --name <description>

# Apply existing migrations
npx prisma migrate deploy

# Reset database (wipes all data - local only!)
npx prisma migrate reset

# Open Prisma Studio GUI
npm run prisma:studio

# Format schema
npx prisma format

# Validate schema
npx prisma validate
```

## Project Structure Deep Dive

```
app/
  ├── api/
  │   ├── auth/              # Authentication routes
  │   ├── companies/         # Company CRUD + duplicates
  │   ├── thesis/            # Thesis management
  │   ├── sourcing/          # Sourcing control
  │   ├── source-items/      # Inbox operations
  │   ├── digest/            # Digest generation
  │   ├── network-segments/  # Segmentation
  │   └── metrics/           # Performance metrics
  ├── (auth)/
  │   └── login/             # Login page
  ├── page.tsx               # Dashboard
  ├── thesis/                # Thesis management page
  ├── inbox/                 # Inbox page
  ├── companies/             # Companies listing
  ├── digest/                # Digest builder
  ├── segments/              # Segment manager
  └── metrics/               # Metrics dashboard
  ├── layout.tsx             # Root layout
  ├── globals.css            # Tailwind + global styles
  └── page.tsx               # Dashboard

components/
  ├── layouts/
  │   └── admin-layout.tsx   # Main sidebar layout
  └── features/              # (Expandable) Feature components

lib/
  ├── services/
  │   ├── budget-manager.ts      # Budget tracking
  │   ├── sourcing-engine.ts     # Discovery + signal detection
  │   ├── duplicate-detector.ts  # Fuzzy matching
  │   ├── digest-generator.ts    # Digest creation
  │   ├── metrics-aggregator.ts  # Performance tracking
  │   ├── enrichment.ts          # Data enrichment
  │   └── email.ts               # Email service
  ├── middleware/
  │   ├── auth.ts                # Token verification
  │   └── protected-route.ts     # Route protection
  ├── utils/
  │   └── protect-route.tsx      # Client-side route guard
  ├── types.ts                   # TypeScript definitions
  └── prisma.ts                  # Prisma client singleton

prisma/
  ├── schema.prisma             # Database schema
  ├── seed.js                    # Sample data
  └── migrations/                # Migration history

```

## Adding a New Feature

### Example: Add "Sources" Page

1. **Create the page**:
```tsx
// app/sources/page.tsx
'use client'
import { ProtectedRoute } from '@/lib/utils/protect-route'

function SourcesContent() {
  return (
    <>
      <h1>Sources</h1>
      {/* Your content */}
    </>
  )
}

export default function SourcesPage() {
  return (
    <ProtectedRoute>
      <SourcesContent />
    </ProtectedRoute>
  )
}
```

2. **Add navigation** in `components/layouts/admin-layout.tsx`:
```tsx
const navItems = [
  // ... existing items
  { href: '/sources', label: 'Sources', icon: '🔗' },
]
```

3. **Create API route** if needed:
```typescript
// app/api/sources/route.ts
import { requireAuthRoute } from '@/lib/middleware/protected-route'

export async function GET() {
  await requireAuthRoute()
  // Your logic
}
```

4. **Test your changes**

## Testing Workflow

### Manual Testing Checklist

- [ ] Login/logout works
- [ ] Create thesis
- [ ] View companies list
- [ ] Create a company
- [ ] Update company fields
- [ ] Add fundraising evidence
- [ ] Add LinkedIn reference
- [ ] Find duplicates
- [ ] Merge companies
- [ ] Generate digest
- [ ] View metrics
- [ ] Budget controls work

### TypeScript & Linting

```bash
# Type check without building
npm run typecheck

# Run ESLint
npx eslint .

# Fix auto-fixable issues
npx eslint . --fix

# Build (catches errors)
npm run build
```

### Database Testing

```bash
# Reset to clean state
npx prisma migrate reset

# Verify schema
npx prisma validate

# Check data
npm run prisma:studio  # Opens GUI to inspect data
```

## Common Development Tasks

### Add a New Prisma Model

1. Edit `prisma/schema.prisma`:
```prisma
model MyModel {
  id        String  @id @default(cuid())
  name      String
  createdAt DateTime @default(now())
}
```

2. Create migration:
```bash
npm run prisma:migrate -- --name add_my_model
```

3. Update types in `lib/types.ts` if needed

### Modify an API Response

1. Update the route handler
2. Check TypeScript compilation: `npm run typecheck`
3. Test with curl or Postman:
```bash
curl -X GET http://localhost:3000/api/companies \
  -H "Cookie: admin_token=dev-token-12345"
```

### Add Service Method

1. Create/edit file in `lib/services/`
2. Export class with static methods
3. Import and use in API routes
4. Example:
```typescript
// lib/services/my-service.ts
export class MyService {
  static async doSomething(): Promise<any> {
    // implementation
  }
}

// In API route:
import { MyService } from '@/lib/services/my-service'
const result = await MyService.doSomething()
```

### Debugging

#### Log in Node/API Route

```typescript
// app/api/example/route.ts
export async function GET() {
  console.log('DEBUG:', someVariable)
  // Logs appear in terminal where npm run dev is running
}
```

#### Log in Browser/Client

```tsx
// In React component
console.log('CLIENT DEBUG:', value)
// Logs appear in browser DevTools console
```

#### Inspect Database

```bash
npm run prisma:studio
# Opens http://localhost:5555 - GUI to browse/edit data
```

#### Check Environment Variables

```bash
# In any Node file:
console.log(process.env.ADMIN_TOKEN)

# Or from CLI:
env | grep ADMIN_TOKEN
```

## Performance Tips

### Optimize Queries

```typescript
// Bad: N+1 queries
const companies = await prisma.company.findMany()
for (const c of companies) {
  const evidence = await prisma.fundraisingEvidence.findMany({
    where: { companyId: c.id }
  })
}

// Good: Include relations
const companies = await prisma.company.findMany({
  include: { fundraisingEvidence: true }
})
```

### Pagination

```typescript
// Always paginate large queries
await prisma.company.findMany({
  take: 50,     // Limit
  skip: 100,    // Offset
  orderBy: { createdAt: 'desc' }
})
```

### Caching

For expensive operations, cache results:
```typescript
let cachedThesis = null

export async function getThesis() {
  if (!cachedThesis) {
    cachedThesis = await prisma.thesis.findMany()
  }
  return cachedThesis
}
```

## Error Handling

### API Error Pattern

```typescript
export async function GET(request: Request) {
  try {
    await requireAuthRoute()

    const data = await someOperation()
    return Response.json({ success: true, data })
  } catch (error) {
    if (error.message === 'Unauthorized') {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Request error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}
```

### Component Error Handling

```tsx
const [error, setError] = useState('')

const handleClick = async () => {
  try {
    const res = await fetch('/api/something', { method: 'POST' })
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || 'Request failed')
      return
    }
    // Success
  } catch (err) {
    setError('Network error')
  }
}
```

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/my-feature

# Make changes and commit
git add .
git commit -m "Add my feature"

# Push and create PR
git push origin feature/my-feature

# After approval, merge to main
git checkout main
git merge feature/my-feature
git push origin main
```

## Code Style

- **Components**: Use React 18 functional components with hooks
- **Naming**: camelCase for variables/functions, PascalCase for components/classes
- **Files**: Lowercase with hyphens (`my-file.ts`), except React files (`MyComponent.tsx`)
- **Imports**: Absolute imports with `@/` prefix
- **Styling**: Tailwind CSS classes, no inline styles

## Troubleshooting

### Port Already in Use

```bash
# Kill process on port 3000
npx kill-port 3000

# Or use different port
npm run dev -- -p 3001
```

### Database Locked

```bash
# SQLite locks if multiple processes access it
# Close other terminals running npm run dev
# Or reset:
npx prisma migrate reset
```

### TypeScript Errors

```bash
# Update Prisma types
npm run prisma:generate

# Restart TypeScript server in editor
# Or clear cache
rm -rf node_modules/.cache
```

### Stale Data

```bash
# Browser caching
# Clear cookies and localStorage:
# DevTools → Application → Clear site data

# Or hard refresh:
# Cmd+Shift+R (Mac) or Ctrl+Shift+R (Windows)
```

## Environment Variables Reference

| Variable | Purpose | Example |
|----------|---------|---------|
| `ADMIN_TOKEN` | Admin authentication | `secret-token` |
| `DATABASE_URL` | Prisma database | `file:./dev.db` |
| `RESEND_API_KEY` | Email service | `re_...` |
| `DAILY_API_COST_LIMIT` | Daily budget | `50` |
| `MONTHLY_API_COST_LIMIT` | Monthly budget | `1000` |
| `SOURCING_ENABLED` | Enable/disable sourcing | `true` |
| `NODE_ENV` | Environment | `development` |

## Resources

- **Next.js**: https://nextjs.org/docs
- **Prisma**: https://pris.ly/docs
- **TypeScript**: https://www.typescriptlang.org/docs
- **Tailwind**: https://tailwindcss.com/docs
- **React**: https://react.dev

## Getting Help

1. Check logs: `npm run dev` terminal output
2. Search Prisma docs: https://pris.ly/d/common-db-errors
3. Review schema: `prisma/schema.prisma`
4. Inspect data: `npm run prisma:studio`
5. Ask questions in code comments
