"""
Level 1: многоходовый диалог. История живёт только в этом запуске.

Запуск:
  python scripts/conversation.py

Выход: пустая строка или /exit
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from common import get_model, make_client


def main() -> None:
    client = make_client()
    model = get_model()

    messages: list[dict[str, str]] = [
        {
            "role": "system",
            "content": "Ты учебный ассистент. Отвечай кратко. Если не знаешь — скажи прямо.",
        }
    ]

    print("Диалог начат. Пустая строка или /exit — выход.\n")

    while True:
        try:
            user_text = input("you> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nПока!")
            break

        if not user_text or user_text == "/exit":
            print("Пока!")
            break

        messages.append({"role": "user", "content": user_text})

        response = client.chat.completions.create(
            model=model,
            temperature=0.3,
            max_tokens=250,
            messages=messages,
        )
        reply = response.choices[0].message.content or ""
        messages.append({"role": "assistant", "content": reply})

        print(f"bot> {reply}\n")

        usage = getattr(response, "usage", None)
        if usage is not None:
            print(
                f"[tokens prompt={usage.prompt_tokens} "
                f"completion={usage.completion_tokens} "
                f"total={usage.total_tokens} | messages={len(messages)}]\n"
            )


if __name__ == "__main__":
    main()
