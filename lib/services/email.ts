import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

/**
 * Email service for digest distribution
 */
export class EmailService {
  /**
   * Send digest to email recipients
   */
  static async sendDigest(
    recipients: string[],
    subject: string,
    html: string,
    month: number,
    year: number
  ): Promise<any> {
    if (!recipients || recipients.length === 0) {
      throw new Error('No recipients provided')
    }

    if (!process.env.RESEND_API_KEY) {
      console.warn('RESEND_API_KEY not configured. Skipping email send.')
      return { id: 'mock', success: true }
    }

    try {
      const result = await resend.emails.send({
        from: 'VC Sourcing <noreply@sourcing.vc>',
        to: recipients[0],
        bcc: recipients.slice(1),
        subject,
        html,
      })

      return result
    } catch (error) {
      console.error('Failed to send digest email:', error)
      throw error
    }
  }

  /**
   * Send test email
   */
  static async sendTest(email: string): Promise<any> {
    if (!process.env.RESEND_API_KEY) {
      console.warn('RESEND_API_KEY not configured. Test email not sent.')
      return { id: 'mock', success: true }
    }

    try {
      const result = await resend.emails.send({
        from: 'VC Sourcing <noreply@sourcing.vc>',
        to: email,
        subject: 'VC Sourcing - Test Email',
        html: this.generateTestEmail(),
      })

      return result
    } catch (error) {
      console.error('Failed to send test email:', error)
      throw error
    }
  }

  /**
   * Generate test email HTML
   */
  private static generateTestEmail(): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            h1 { color: #334155; margin-bottom: 10px; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>VC Sourcing Platform</h1>
            <p>This is a test email from your VC sourcing platform.</p>
            <p>Your email is configured correctly and ready to receive digests.</p>
            <div class="footer">
              <p>VC Sourcing MVP | Monthly Distribution</p>
            </div>
          </div>
        </body>
      </html>
    `
  }
}
