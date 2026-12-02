"""
Level 1: простой chat completion.

Запуск:
  cd level-1
  source .venv/bin/activate
  python scripts/chat.py
  python scripts/chat.py "Что такое temperature?"
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from common import get_model, make_client


def main() -> None:
    question = " ".join(sys.argv[1:]).strip() or "Объясни, что такое LLM, простыми словами."

    client = make_client()
    model = get_model()

    try:
        response = client.chat.completions.create(
            model=model,
            temperature=0.2,
            max_tokens=300,
            messages=[
                {
                    "role": "system",
                    "content": "Ты спокойный преподаватель AI Engineering. Отвечай коротко и ясно.",
                },
                {"role": "user", "content": question},
            ],
        )
    except Exception as exc:  # noqa: BLE001 - учебный скрипт
        print(f"Ошибка API: {type(exc).__name__}: {exc}")
        sys.exit(1)

    text = response.choices[0].message.content
    print("=== Ответ ===")
    print(text)

    usage = getattr(response, "usage", None)
    if usage is not None:
        print("\n=== Usage ===")
        print(f"prompt_tokens: {usage.prompt_tokens}")
        print(f"completion_tokens: {usage.completion_tokens}")
        print(f"total_tokens: {usage.total_tokens}")


if __name__ == "__main__":
    main()
