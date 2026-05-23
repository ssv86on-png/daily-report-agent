# Daily Report Agent

## Что это
Telegram-агент для топ-менеджера. Собирает переписки за день в Supabase
и присылает вечерний отчёт с анализом через Claude API.

## Стек
- Next.js (App Router) + TypeScript strict
- Telegram Business API
- Supabase (Postgres, service_role)
- Anthropic Claude API (claude-sonnet-4-20250514)
- Vercel (деплой + cron)

## Правила
- TypeScript strict, без any
- Все секреты в .env.local (в .gitignore)
- API Routes в src/app/api/
- Комментарии в коде — по-русски
- При работе с внешними библиотеками ВСЕГДА use context7
- Никаких TODO — код пишем сразу готовым
