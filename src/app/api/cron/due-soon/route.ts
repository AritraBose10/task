import { adminDb } from '@/lib/firebase/admin';
import { sendDueSoonEmail } from '@/lib/resend/client';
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
    const oneDayFromNow = now + 24 * 60 * 60 * 1000;

    // Fetch all tasks and filter in-memory to prevent composite index errors
    const snapshot = await adminDb.collection('tasks').get();

    const dueSoonTasks = snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() } as Task))
      .filter((t) => 
        t.dueDate !== null &&
        t.dueDate > now &&
        t.dueDate <= oneDayFromNow &&
        !['approved', 'in_review'].includes(t.status) &&
        !t.reminderSentAt
      );

    if (dueSoonTasks.length === 0) {
      return Response.json({ processed: 0, message: 'No tasks due soon.' });
    }

    // Fetch all relevant employee docs
    const employeeUids = [...new Set(dueSoonTasks.map((t) => t.assignedTo))];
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

    // Send email alerts and update task docs with reminderSentAt
    const results = await Promise.allSettled(
      dueSoonTasks.map(async (task) => {
        const employee = employeeMap[task.assignedTo];
        if (!employee?.email) return { skipped: true, reason: 'no email', taskId: task.id };
        
        await sendDueSoonEmail({
          taskId: task.id,
          taskTitle: task.title,
          employeeName: employee.displayName || employee.email,
          employeeEmail: employee.email,
          dueDate: task.dueDate!,
        });

        // Mark reminder as sent
        await adminDb.collection('tasks').doc(task.id).update({
          reminderSentAt: now,
          updatedAt: now,
        });

        return { sent: true, taskId: task.id };
      })
    );

    const sent = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results.filter((r) => r.status === 'rejected').length;

    return Response.json({
      processed: dueSoonTasks.length,
      sent,
      failed,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Cron Due Soon] Error:', err);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}
