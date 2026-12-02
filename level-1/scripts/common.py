"""Общие хелперы Level 1: .env, клиент, модель."""

from __future__ import annotations

import os
import sys
from pathlib import Path

from dotenv import load_dotenv


LEVEL_DIR = Path(__file__).resolve().parents[1]


def load_env() -> None:
    # level-1/.env имеет приоритет
    load_dotenv(LEVEL_DIR / ".env")
    load_dotenv()  # на всякий случай корневой .env


def require_api_key() -> str:
    load_env()
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key or api_key.startswith("sk-your-key"):
        print(
            "Нет валидного OPENAI_API_KEY.\n"
            "1) cp level-1/.env.example level-1/.env\n"
            "2) вставь ключ в level-1/.env\n"
            "3) не коммить .env"
        )
        sys.exit(1)
    return api_key


def get_model() -> str:
    load_env()
    return os.getenv("OPENAI_MODEL", "gpt-4o-mini")


def make_client():
    try:
        from openai import OpenAI
    except ImportError:
        print("Пакет openai не установлен. Сделай:\n  pip install -r level-1/requirements.txt")
        sys.exit(1)

    api_key = require_api_key()
    base_url = os.getenv("OPENAI_BASE_URL")
    if base_url:
        return OpenAI(api_key=api_key, base_url=base_url)
    return OpenAI(api_key=api_key)
