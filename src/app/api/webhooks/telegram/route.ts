import { type NextRequest } from 'next/server';
import type { TelegramUpdate } from '@/lib/types';
import { getSupabase } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function GET() {
  return Response.json({
    status: 'ok',
    service: 'telegram-webhook',
    timestamp: new Date().toISOString(),
    env_check: {
      telegram_token: !!process.env.TELEGRAM_BOT_TOKEN,
      supabase_url: !!process.env.SUPABASE_URL,
      supabase_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      anthropic_key: !!process.env.ANTHROPIC_API_KEY,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    // Проверка secret token
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (secret) {
      const header = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
      if (header !== secret) {
        return Response.json({ error: 'unauthorized' }, { status: 401 });
      }
    }

    const update: TelegramUpdate = await request.json();

    // Только business_message
    const msg = update.business_message || update.edited_business_message;
    if (!msg) {
      return Response.json({ ok: true });
    }

    // Пропускаем ботов
    if (msg.from?.is_bot) {
      return Response.json({ ok: true });
    }

    const chat = msg.chat;

    const myChatId = Number(process.env.TELEGRAM_MY_CHAT_ID || 0);

    const record = {
      chat_id: chat.id,
      from_name: msg.from ? [msg.from.first_name, msg.from.last_name].filter(Boolean).join(' ') : null,
      from_username: msg.from?.username || null,
      message_text: msg.text || msg.caption || null,
      business_connection_id: msg.business_connection_id || null,
      is_from_owner: msg.from?.id === myChatId,
      chat_title: chat.title || null,
      chat_type: chat.type || 'private',
      message_id: msg.message_id || null,
    };

    const supabase = getSupabase();
    const { error } = await supabase.from('messages').insert(record);

    if (error) {
      console.error('Supabase insert error:', error.message);
    }
  } catch (e) {
    console.error('Webhook error:', e instanceof Error ? e.message : String(e));
  }

  // Всегда 200 — Telegram не должен ретраить
  return Response.json({ ok: true });
}
