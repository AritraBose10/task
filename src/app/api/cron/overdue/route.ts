import { adminDb } from '@/lib/firebase/admin';
import { sendOverdueAlert } from '@/lib/twilio/client';
import { Timestamp } from 'firebase-admin/firestore';
import type { Task } from '@/types/task';
import type { AppUser } from '@/types/user';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  // Security: validate shared cron secret
  const secret = request.headers.get('x-cron-secret');
  if (secret !== process.env.CRON_SECRET) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const now = Date.now();

    // Query: tasks where dueDate < now AND status not in approved/in_review
    const snapshot = await adminDb
      .collection('tasks')
      .where('dueDate', '<', now)
      .get();

    const overdueTasks = snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() } as Task))
      .filter((t) => !['approved', 'in_review'].includes(t.status) && t.dueDate !== null);

    if (overdueTasks.length === 0) {
      return Response.json({ processed: 0, message: 'No overdue tasks.' });
    }

    // Fetch all relevant employee docs
    const employeeUids = [...new Set(overdueTasks.map((t) => t.assignedTo))];
    const employeeDocs = await Promise.all(
      employeeUids.map((uid) => adminDb.collection('users').doc(uid).get())
    );
    const employeeMap: Record<string, AppUser> = {};
    employeeDocs.forEach((doc) => {
      if (doc.exists) {
        const data = doc.data() as AppUser;
        employeeMap[data.uid] = data;
      }
    });

    // Send alerts
    const results = await Promise.allSettled(
      overdueTasks.map(async (task) => {
        const employee = employeeMap[task.assignedTo];
        if (!employee?.phone) return { skipped: true, reason: 'no phone', taskId: task.id };
        await sendOverdueAlert(task, employee.phone);
        return { sent: true, taskId: task.id };
      })
    );

    const sent = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results.filter((r) => r.status === 'rejected').length;

    return Response.json({
      processed: overdueTasks.length,
      sent,
      failed,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Cron] Error:', err);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}
