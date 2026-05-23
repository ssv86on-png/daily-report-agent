import { getSupabase } from './supabase';
import type { Message } from './types';

export async function analyzeMessages(): Promise<string | null> {
  const supabase = getSupabase();

  // Текущий день по Москве
  const now = new Date();
  const mskOffset = 3 * 60 * 60 * 1000; // UTC+3
  const mskNow = new Date(now.getTime() + mskOffset);
  const dayStart = new Date(Date.UTC(mskNow.getFullYear(), mskNow.getMonth(), mskNow.getDate())).toISOString();

  const { data: messages, error } = await supabase
    .from('messages')
    .select('*')
    .gte('received_at', dayStart)
    .order('received_at', { ascending: true });

  if (error) {
    throw new Error(`Supabase query error: ${error.message}`);
  }

  if (!messages || messages.length === 0) {
    return null;
  }

  // Группируем по chat_id
  const groups = new Map<number, Message[]>();
  for (const msg of messages) {
    const list = groups.get(msg.chat_id) || [];
    list.push(msg);
    groups.set(msg.chat_id, list);
  }

  // Форматируем
  let context = '';
  for (const [, msgs] of groups) {
    const first = msgs[0];
    const name = first.from_name || 'Неизвестный';
    const username = first.from_username ? ` (@${first.from_username})` : '';
    context += `\nДиалог с ${name}${username}:\n`;
    for (const m of msgs) {
      const time = new Date(m.received_at).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Moscow',
      });
      const text = m.message_text || '(медиа/без текста)';
      context += `- [${time}] ${text}\n`;
    }
  }

  // Вызов Claude API
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

  const dateStr = mskNow.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const systemPrompt = `Ты — персональный ассистент топ-менеджера НейроСферы.
Пишешь кратко, по-русски, без воды. Используешь Markdown для Telegram (жирный = *текст*, курсив = _текст_).`;

  const userPrompt = `<переписки за сегодня>\n\n${context}\n\nПроанализируй. Верни отчёт строго в формате:

📊 *Отчёт за ${dateStr}*

*Топ-5 событий дня:*
1. ...
2. ...

*Кому нужно ответить:*
• @username — краткая причина

*Риски и незакрытые вопросы:*
• ...

*Рекомендация на завтра:*
...`;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Claude API error: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.content?.[0]?.text || null;
}
