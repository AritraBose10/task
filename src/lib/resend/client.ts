import 'server-only';

export interface BlockerEmailPayload {
  taskId: string;
  taskTitle: string;
  employeeName: string;
  employeeEmail: string;
  note?: string;
}

export async function sendBlockerEmail(payload: BlockerEmailPayload): Promise<void> {
  // Lazy import to avoid module-level crash during build when env is absent
  const { Resend } = await import('resend');
  const resend = new Resend(process.env.RESEND_API_KEY!);

  await resend.emails.send({
    from: `Task System <ops@${process.env.RESEND_DOMAIN ?? 'updates.example.com'}>`,
    to: process.env.BOSS_EMAIL!,
    subject: `🚨 BLOCKER FLARE — ${payload.taskTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#002147;font-family:monospace;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#002147;padding:40px 0;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:3px solid #FFD700;">
                <tr>
                  <td style="background:#FF3B30;padding:20px 30px;">
                    <p style="margin:0;color:#ffffff;font-size:11px;letter-spacing:3px;font-family:monospace;text-transform:uppercase;">BLOCKER FLARE TRIGGERED</p>
                    <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-family:monospace;">${payload.taskTitle}</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <table cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td style="padding-bottom:16px;border-bottom:2px solid #002147;">
                          <p style="margin:0;font-family:monospace;font-size:11px;color:#002147;letter-spacing:2px;text-transform:uppercase;">EMPLOYEE</p>
                          <p style="margin:4px 0 0;font-family:monospace;font-size:16px;color:#002147;font-weight:bold;">${payload.employeeName}</p>
                          <p style="margin:2px 0 0;font-family:monospace;font-size:12px;color:#666;">${payload.employeeEmail}</p>
                        </td>
                      </tr>
                      ${payload.note ? `
                      <tr>
                        <td style="padding-top:16px;">
                          <p style="margin:0;font-family:monospace;font-size:11px;color:#002147;letter-spacing:2px;text-transform:uppercase;">BLOCKER NOTE</p>
                          <p style="margin:8px 0 0;font-family:monospace;font-size:14px;color:#002147;background:#f5f5f5;padding:12px;border-left:3px solid #FF3B30;">${payload.note}</p>
                        </td>
                      </tr>
                      ` : ''}
                    </table>
                    <div style="margin-top:24px;padding-top:16px;border-top:2px solid #002147;">
                      <a href="${process.env.NEXT_PUBLIC_APP_URL}/boss/tasks/${payload.taskId}"
                         style="display:inline-block;background:#002147;color:#FFD700;font-family:monospace;font-size:12px;letter-spacing:2px;text-decoration:none;padding:12px 24px;text-transform:uppercase;">
                        → VIEW TASK
                      </a>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="background:#002147;padding:12px 30px;">
                    <p style="margin:0;font-family:monospace;font-size:10px;color:#ffffff;opacity:0.5;letter-spacing:1px;">AUTOMATED ALERT · TASK MANAGEMENT SYSTEM</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  });
}

export interface DueSoonEmailPayload {
  taskId: string;
  taskTitle: string;
  employeeName: string;
  employeeEmail: string;
  dueDate: number;
}

export async function sendDueSoonEmail(payload: DueSoonEmailPayload): Promise<void> {
  const { Resend } = await import('resend');
  const resend = new Resend(process.env.RESEND_API_KEY!);

  await resend.emails.send({
    from: `Task System <ops@${process.env.RESEND_DOMAIN ?? 'updates.example.com'}>`,
    to: payload.employeeEmail,
    subject: `⚠️ TASK DUE SOON — ${payload.taskTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#002147;font-family:monospace;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#002147;padding:40px 0;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border:3px solid #FFD700;">
                <tr>
                  <td style="background:#FFD700;padding:20px 30px;">
                    <p style="margin:0;color:#002147;font-size:11px;letter-spacing:3px;font-family:monospace;text-transform:uppercase;">TASK DUE SOON</p>
                    <h1 style="margin:8px 0 0;color:#002147;font-size:24px;font-family:monospace;">${payload.taskTitle}</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <table cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td style="padding-bottom:16px;border-bottom:2px solid #002147;">
                          <p style="margin:0;font-family:monospace;font-size:11px;color:#002147;letter-spacing:2px;text-transform:uppercase;">ASSIGNEE</p>
                          <p style="margin:4px 0 0;font-family:monospace;font-size:16px;color:#002147;font-weight:bold;">${payload.employeeName}</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-top:16px;">
                          <p style="margin:0;font-family:monospace;font-size:11px;color:#002147;letter-spacing:2px;text-transform:uppercase;">DUE DATE</p>
                          <p style="margin:8px 0 0;font-family:monospace;font-size:16px;color:#FF3B30;font-weight:bold;">${new Date(payload.dueDate).toLocaleString()}</p>
                        </td>
                      </tr>
                    </table>
                    <div style="margin-top:24px;padding-top:16px;border-top:2px solid #002147;">
                      <a href="${process.env.NEXT_PUBLIC_APP_URL}/deck/tasks/${payload.taskId}"
                         style="display:inline-block;background:#002147;color:#FFD700;font-family:monospace;font-size:12px;letter-spacing:2px;text-decoration:none;padding:12px 24px;text-transform:uppercase;">
                        → START EXECUTION
                      </a>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="background:#002147;padding:12px 30px;">
                    <p style="margin:0;font-family:monospace;font-size:10px;color:#ffffff;opacity:0.5;letter-spacing:1px;">AUTOMATED ALERT · TASK MANAGEMENT SYSTEM</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  });
}

