"""
Level 1: просим JSON и парсим его в Python.

Запуск:
  python scripts/json_mode.py
  python scripts/json_mode.py "чем RAG отличается от fine-tune"
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from common import get_model, make_client


SCHEMA_HINT = """
Верни ТОЛЬКО валидный JSON без markdown и без пояснений вне JSON.
Схема:
{
  "answer": string,
  "confidence": number,   // 0..1
  "topics": string[]
}
""".strip()


def main() -> None:
    question = " ".join(sys.argv[1:]).strip() or "Что такое prompt?"

    client = make_client()
    model = get_model()

    response = client.chat.completions.create(
        model=model,
        temperature=0,
        messages=[
            {"role": "system", "content": SCHEMA_HINT},
            {"role": "user", "content": question},
        ],
    )

    raw = response.choices[0].message.content or ""
    print("=== Raw ===")
    print(raw)

    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        print("\nНе удалось распарсить JSON:")
        print(exc)
        print("Усиль промпт или включи JSON mode у провайдера.")
        sys.exit(1)

    print("\n=== Parsed ===")
    print(f"answer: {data.get('answer')}")
    print(f"confidence: {data.get('confidence')}")
    print(f"topics: {data.get('topics')}")


if __name__ == "__main__":
    main()
