import 'server-only';
import type { Task } from '@/types/task';

let _twilioClient: any = null;

function getTwilioClient() {
  if (!_twilioClient) {
    const twilio = require('twilio');
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!accountSid || !accountSid.startsWith('AC') || !authToken) {
      throw new Error('[Twilio] Credentials not configured or invalid (Account SID must start with AC).');
    }
    _twilioClient = twilio(accountSid, authToken);
  }
  return _twilioClient;
}

function formatDueDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export async function sendOverdueAlert(task: Task, recipientPhone: string): Promise<void> {
  const client = getTwilioClient();
  const dueDateStr = task.dueDate ? formatDueDate(task.dueDate) : 'unknown date';
  
  await client.messages.create({
    body: `⚠ OVERDUE TASK ALERT\n"${task.title}" was due ${dueDateStr}.\nStatus: ${task.status.replace('_', ' ').toUpperCase()}\nUpdate your status now → ${process.env.NEXT_PUBLIC_APP_URL}/deck`,
    from: process.env.TWILIO_PHONE_NUMBER!,
    to: recipientPhone,
  });
}
