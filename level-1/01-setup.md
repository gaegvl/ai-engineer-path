# 01. Setup: окружение и ключ

## Теория (коротко)

Чтобы звать LLM из кода, нужно:

1. **API-ключ** у провайдера (OpenAI, Anthropic, Groq, OpenRouter и т.д.).
2. **SDK** или обычный HTTP.
3. Переменная окружения — ключ **не** в коде и **не** в git.

В этом уровне используем пакет `openai` (он же часто работает с совместимыми API).

Безопасность:

- Файл `.env` — локально, в `.gitignore`.
- В git только `.env.example` без секретов.
- Если ключ светился в чате/скрине — отзови и создай новый.

## Задания

- [ ] Создай venv в корне репо (или в `level-1/`):

```bash
cd level-1
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

- [ ] Скопируй env-пример:

```bash
cp .env.example .env
```

- [ ] Вставь ключ в `.env` (`OPENAI_API_KEY=...`).
- [ ] Проверь, что `.env` **не** попадает в git: `git status` — `.env` не должен светиться как новый файл для коммита.
- [ ] В [notes/journal.md](notes/journal.md) запиши провайдера и модель, которую будешь использовать (например `gpt-4o-mini`).

## Если нет OpenAI

Варианты:

- другой провайдер с OpenAI-compatible API → в `.env` задай `OPENAI_BASE_URL`;
- временно маленький платный бюджет / trial.

Главное — получить **любой** рабочий chat endpoint.

## Проверка себя

1. Где должен лежать ключ?
2. Почему нельзя писать ключ прямо в `chat.py`?

## Ссылки

- Must: docs «API keys» твоего провайдера.
- Optional: [python-dotenv](https://pypi.org/project/python-dotenv/)
- Later: секреты в CI / cloud (Level 5).
