# Level 1 — LLM из кода

Цель уровня: **вызвать модель из Python**, управлять промптом в коде и видеть токены/цену.  
Браузерный чат больше не основной инструмент — теперь ты инженер.

Нужно: Python 3.10+, интернет, API-ключ (OpenAI или совместимый).

---

## Порядок

| # | Файл | Зачем |
|---|------|--------|
| 1 | [01-setup.md](01-setup.md) | venv, ключ, `.env`, безопасность |
| 2 | [02-first-call.md](02-first-call.md) | Первый рабочий запрос из кода |
| 3 | [03-messages-and-params.md](03-messages-and-params.md) | roles, model, temperature, max_tokens |
| 4 | [04-structured-output.md](04-structured-output.md) | Ответ в JSON, который парсится |
| 5 | [05-conversation.md](05-conversation.md) | Многоходовый диалог в коде |
| 6 | [06-usage-and-cost.md](06-usage-and-cost.md) | Токены, лог, грубая оценка $ |
| 7 | [07-errors.md](07-errors.md) | Типичные ошибки и что с ними делать |
| — | [glossary.md](glossary.md) | Словарь |
| — | [links.md](links.md) | Ссылки must / optional / later |

---

## Скрипты

| Скрипт | Файл уровня |
|--------|-------------|
| [scripts/chat.py](scripts/chat.py) | 02–03 |
| [scripts/json_mode.py](scripts/json_mode.py) | 04 |
| [scripts/conversation.py](scripts/conversation.py) | 05 |
| [scripts/usage_log.py](scripts/usage_log.py) | 06 |

Общее:

- [requirements.txt](requirements.txt)
- [.env.example](.env.example)
- [scripts/common.py](scripts/common.py) — загрузка ключа и клиент

---

## Правила Level 1

1. Ключ **никогда** не коммить.
2. Каждое задание — запусти скрипт и запиши вывод/вывод в [notes/journal.md](notes/journal.md).
3. Если нет денег на API — используй бесплатный/дешёвый tier или совместимый endpoint (см. 01).
4. Не прыгай в RAG и агентов — это Level 2+.

## Критерий «Level 1 пройден»

Ты умеешь:

1. Поднять venv и вызвать chat completions.
2. Менять system/user и параметры.
3. Получить и распарсить JSON-ответ.
4. Вести короткий диалог в коде.
5. Залогировать tokens и примерно понять стоимость.
6. Объяснить 3 частые ошибки API.

Когда так — в journal: `Level 1 done`. Дальше → Level 2 (контекст и primitive RAG).
