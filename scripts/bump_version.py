#!/usr/bin/env python3
"""
CLUB EXAM 静态资源缓存版本号一键升级脚本
用法：
  python scripts/bump_version.py          # 自动 +1
  python scripts/bump_version.py 25       # 指定升级到 ?v=25
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET_FILES = [
    os.path.join(ROOT, "index.html"),
    os.path.join(ROOT, "js", "main.js"),
    os.path.join(ROOT, "js", "engine", "quiz_engine.js"),
    os.path.join(ROOT, "js", "ui", "app_controller.js"),
    os.path.join(ROOT, "js", "ui", "poster_generator.js"),
]


def main():
    versions = []
    for path in TARGET_FILES:
        txt = open(path, encoding="utf-8").read()
        versions.extend(int(m) for m in re.findall(r"\?v=(\d+)", txt))

    current = max(versions) if versions else 1
    next_ver = int(sys.argv[1]) if len(sys.argv) > 1 else current + 1

    total_repl = 0
    for path in TARGET_FILES:
        txt = open(path, encoding="utf-8").read()
        new_txt, count = re.subn(r"\?v=\d+", f"?v={next_ver}", txt)
        if count > 0:
            open(path, "w", encoding="utf-8", newline="\n").write(new_txt)
            total_repl += count
            rel = os.path.relpath(path, ROOT)
            print(f"Updated {rel}: {count} refs -> ?v={next_ver}")

    print(f"\nCache version bumped: ?v={current} -> ?v={next_ver} ({total_repl} references)")


if __name__ == "__main__":
    main()
