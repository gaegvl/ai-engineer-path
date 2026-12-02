"""
Level 1: каждый запрос пишем в notes/usage.csv

Запуск:
  python scripts/usage_log.py
  python scripts/usage_log.py "длинный вопрос ..."
"""

from __future__ import annotations

import csv
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from common import LEVEL_DIR, get_model, make_client

USAGE_PATH = LEVEL_DIR / "notes" / "usage.csv"
FIELDNAMES = [
    "ts_utc",
    "model",
    "prompt_tokens",
    "completion_tokens",
    "total_tokens",
    "question",
]


def append_usage(row: dict[str, object]) -> None:
    USAGE_PATH.parent.mkdir(parents=True, exist_ok=True)
    new_file = not USAGE_PATH.exists()
    with USAGE_PATH.open("a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
        if new_file:
            writer.writeheader()
        writer.writerow(row)


def main() -> None:
    question = " ".join(sys.argv[1:]).strip() or "Коротко: что такое token в LLM?"
    client = make_client()
    model = get_model()

    response = client.chat.completions.create(
        model=model,
        temperature=0,
        max_tokens=200,
        messages=[
            {"role": "system", "content": "Отвечай максимально кратко."},
            {"role": "user", "content": question},
        ],
    )

    text = response.choices[0].message.content or ""
    usage = response.usage

    print("=== Ответ ===")
    print(text)

    row = {
        "ts_utc": datetime.now(timezone.utc).isoformat(),
        "model": model,
        "prompt_tokens": getattr(usage, "prompt_tokens", ""),
        "completion_tokens": getattr(usage, "completion_tokens", ""),
        "total_tokens": getattr(usage, "total_tokens", ""),
        "question": question[:120],
    }
    append_usage(row)

    print("\n=== Usage ===")
    print(row)
    print(f"\nЗаписано в {USAGE_PATH}")


if __name__ == "__main__":
    main()
