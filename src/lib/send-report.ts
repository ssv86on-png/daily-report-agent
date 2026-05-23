export async function sendReport(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_MY_CHAT_ID;

  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');
  if (!chatId) throw new Error('TELEGRAM_MY_CHAT_ID is not set');

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  // Разбиваем на части если больше 4000 символов
  const parts: string[] = [];
  if (text.length > 4000) {
    const paragraphs = text.split('\n\n');
    let current = '';
    for (const p of paragraphs) {
      if ((current + '\n\n' + p).length > 4000) {
        parts.push(current);
        current = p;
      } else {
        current = current ? current + '\n\n' + p : p;
      }
    }
    if (current) parts.push(current);
  } else {
    parts.push(text);
  }

  for (let i = 0; i < parts.length; i++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: Number(chatId),
        text: parts[i],
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      console.error('Telegram sendMessage error:', JSON.stringify(err));
      throw new Error(`Telegram API error: ${err.description || res.status}`);
    }

    // Пауза 300ms между частями
    if (i < parts.length - 1) {
      await new Promise(r => setTimeout(r, 300));
    }
  }
}
