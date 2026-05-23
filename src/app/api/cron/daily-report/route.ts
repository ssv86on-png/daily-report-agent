import { type NextRequest } from 'next/server';
import { analyzeMessages } from '@/lib/analyze';
import { sendReport } from '@/lib/send-report';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  try {
    // Проверка CRON_SECRET
    const auth = request.headers.get('Authorization');
    const expected = `Bearer ${process.env.CRON_SECRET}`;
    if (!auth || auth !== expected) {
      return Response.json({ error: 'unauthorized' }, { status: 401 });
    }

    const result = await analyzeMessages();

    if (!result) {
      await sendReport('📭 Сегодня не было новых переписок.');
      return Response.json({ ok: true, sent: true, charCount: 0 });
    }

    await sendReport(result);
    return Response.json({ ok: true, sent: true, charCount: result.length });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error('Cron error:', message);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
