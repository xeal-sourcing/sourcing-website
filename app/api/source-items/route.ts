import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { SourcingEngine } from '@/lib/services/sourcing-engine'
import { prisma } from '@/lib/prisma'
import { APIResponse, SourceItemData } from '@/lib/types'

export async function GET(request: Request) {
  try {
    await requireAuthRoute()

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '10')
    const offset = parseInt(searchParams.get('offset') || '0')

    const items = await SourcingEngine.getPendingItems(limit, offset)
    const total = await SourcingEngine.getPendingCount()

    return Response.json({
      success: true,
      data: items,
      total,
      limit,
      offset,
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const { url, title, snippet, sourceType } = body as SourceItemData

    if (!url || !title) {
      return Response.json(
        { error: 'URL and title are required' },
        { status: 400 }
      )
    }

    const sourceItem = await SourcingEngine.createSourceItem({
      url,
      title,
      snippet: snippet || '',
      sourceType: sourceType || 'manual',
      costUnits: 1,
    })

    return Response.json({
      success: true,
      data: sourceItem,
      message: 'Source item created successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
