import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { MetricsAggregator } from '@/lib/services/metrics-aggregator'
import { APIResponse } from '@/lib/types'

export async function GET(request: Request) {
  try {
    await requireAuthRoute()

    const { searchParams } = new URL(request.url)
    const thesisVersionId = searchParams.get('thesisVersionId')
    const type = searchParams.get('type') || 'performance'

    if (type === 'performance') {
      // Get performance by thesis
      const performance =
        await MetricsAggregator.getPerformanceByThesis()

      return Response.json({
        success: true,
        data: performance,
      } as APIResponse<any>)
    } else if (type === 'range' && thesisVersionId) {
      // Get metrics for a date range (last 30 days)
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - 30)

      const metrics = await MetricsAggregator.getMetricsRange(
        thesisVersionId,
        startDate,
        endDate
      )

      return Response.json({
        success: true,
        data: metrics,
      } as APIResponse<any>)
    } else {
      return Response.json(
        { error: 'Invalid query parameters' },
        { status: 400 }
      )
    }
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
