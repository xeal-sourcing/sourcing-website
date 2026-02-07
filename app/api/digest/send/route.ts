import { requireAuthRoute, handleProtectedRouteError } from '@/lib/middleware/protected-route'
import { EmailService } from '@/lib/services/email'
import { prisma } from '@/lib/prisma'
import { APIResponse } from '@/lib/types'

export async function POST(request: Request) {
  try {
    await requireAuthRoute()

    const body = await request.json()
    const { digestId, recipients } = body

    if (!digestId || !recipients || recipients.length === 0) {
      return Response.json(
        { error: 'Missing required fields: digestId, recipients' },
        { status: 400 }
      )
    }

    // Get digest
    const digest = await prisma.digest.findUnique({
      where: { id: digestId },
    })

    if (!digest) {
      return Response.json(
        { error: 'Digest not found' },
        { status: 404 }
      )
    }

    if (!digest.html) {
      return Response.json(
        { error: 'Digest has no content. Generate first.' },
        { status: 400 }
      )
    }

    // Send email
    const result = await EmailService.sendDigest(
      recipients,
      `VC Sourcing - ${digest.month}/${digest.year} Digest`,
      digest.html,
      digest.month,
      digest.year
    )

    // Mark as sent
    await prisma.digest.update({
      where: { id: digestId },
      data: {
        status: 'sent',
        sentAt: new Date(),
      },
    })

    return Response.json({
      success: true,
      data: {
        id: result.id,
        recipientCount: recipients.length,
      },
      message: 'Digest sent successfully',
    } as APIResponse<any>)
  } catch (error) {
    return handleProtectedRouteError(error)
  }
}
