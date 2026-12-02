#!/usr/bin/env python3
"""Собрать web/content.json из markdown-уроков. Секреты и .env не копируются."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"

LEVELS = [
    {
        "id": "level-0",
        "title": "Level 0",
        "kicker": "Пройден",
        "state": "done",
        "blurb": "Что такое LLM, промпт, токены и почему модели врут.",
    },
    {
        "id": "level-1",
        "title": "Level 1",
        "kicker": "Сейчас",
        "state": "current",
        "blurb": "Вызвать модель из Python, получить JSON и увидеть цену.",
    },
]

UPCOMING = [
    {"title": "Level 2", "blurb": "Свой текст в промпте: primitive RAG."},
    {"title": "Level 3", "blurb": "Нормальный RAG и проверка качества."},
    {"title": "Level 4", "blurb": "Агент с инструментами."},
    {"title": "Level 5", "blurb": "Логи, стоимость и деплой."},
]


def route_slug(path: Path) -> str:
    stem = path.stem
    if stem.lower() == "readme":
        return "readme"
    return stem


def lesson_title(markdown: str, fallback: str) -> str:
    for line in markdown.splitlines():
        if line.startswith("# "):
            return line[2:].strip()
    return fallback


def collect_level(level_id: str) -> list[dict]:
    folder = ROOT / level_id
    files: list[Path] = []
    readme = folder / "README.md"
    if readme.exists():
        files.append(readme)
    numbered = sorted(p for p in folder.glob("[0-9][0-9]-*.md"))
    files.extend(numbered)
    for name in ("glossary.md", "links.md"):
        path = folder / name
        if path.exists():
            files.append(path)
    journal = folder / "notes" / "journal.md"
    if journal.exists():
        files.append(journal)
    scripts = sorted((folder / "scripts").glob("*.py")) if (folder / "scripts").is_dir() else []

    lessons = []
    for path in files:
        text = path.read_text(encoding="utf-8")
        rel = path.relative_to(ROOT).as_posix()
        slug = route_slug(path)
        kind = "notes" if path.name == "journal.md" else "md"
        lessons.append(
            {
                "route": f"{level_id}/{slug}",
                "path": rel,
                "title": lesson_title(text, path.stem),
                "kind": kind,
                "markdown": text,
            }
        )
    for path in scripts:
        rel = path.relative_to(ROOT).as_posix()
        source = re.sub(r"sk-[A-Za-z0-9_.-]{3,}", "your-key", path.read_text(encoding="utf-8"))
        lessons.append(
            {
                "route": f"{level_id}/{route_slug(path)}",
                "path": rel,
                "title": f"Скрипт {path.name}",
                "kind": "code",
                "language": "python",
                "markdown": source,
            }
        )
    return lessons


def main() -> None:
    about = (ROOT / "README.md").read_text(encoding="utf-8")
    levels = []
    for meta in LEVELS:
        item = dict(meta)
        item["lessons"] = collect_level(meta["id"])
        levels.append(item)

    payload = {
        "title": "Путь AI-инженера",
        "about": {
            "route": "about",
            "path": "README.md",
            "title": "Как устроен путь",
            "kind": "md",
            "markdown": about,
        },
        "levels": levels,
        "upcoming": UPCOMING,
    }
    WEB.mkdir(parents=True, exist_ok=True)
    out = WEB / "content.json"
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    count = 1 + sum(len(level["lessons"]) for level in levels)
    print(f"wrote {out.relative_to(ROOT)} ({count} lessons)")


if __name__ == "__main__":
    main()
