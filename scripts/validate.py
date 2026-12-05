#!/usr/bin/env python3
"""
CLUB EXAM 全量资产与题库一致性校验脚本
用法：python scripts/validate.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLUBS_JS = os.path.join(ROOT, "js", "data", "clubs.js")
THEMES_CSS = os.path.join(ROOT, "styles", "themes.css")
ENGINE_JS = os.path.join(ROOT, "js", "engine", "quiz_engine.js")


def main():
    clubs_txt = open(CLUBS_JS, encoding="utf-8").read()
    themes_txt = open(THEMES_CSS, encoding="utf-8").read()
    engine_txt = open(ENGINE_JS, encoding="utf-8").read()

    # 只截取 CLUBS 数组部分，排除 UPCOMING_CLUBS
    clubs_block = clubs_txt.split("export const UPCOMING_CLUBS")[0]
    club_ids = re.findall(r'^\s+id:\s*"([a-z0-9_]+)",', clubs_block, flags=re.M)

    if not club_ids:
        print("FAIL: No clubs found in js/data/clubs.js")
        sys.exit(1)

    errors = []
    for cid in club_ids:
        crest_path = os.path.join(ROOT, "assets", "crests", f"{cid}.png")
        q_path = os.path.join(ROOT, "js", "data", "questions", f"{cid}.js")

        if not os.path.isfile(crest_path):
            errors.append(f"[{cid}] Missing crest PNG: assets/crests/{cid}.png")
        if not os.path.isfile(q_path):
            errors.append(f"[{cid}] Missing question file: js/data/questions/{cid}.js")
            continue
        if f'body[data-club="{cid}"]' not in themes_txt:
            errors.append(f"[{cid}] Missing theme block in styles/themes.css")
        if f"{cid}:" not in engine_txt:
            errors.append(f"[{cid}] Not registered in QUESTION_BANK (js/engine/quiz_engine.js)")

        q_txt = open(q_path, encoding="utf-8").read()
        stages = [int(m) for m in re.findall(r"stage:\s*(\d+)", q_txt)]
        answers = [int(m) for m in re.findall(r"answer:\s*(\d+)", q_txt)]

        if len(stages) != 24 or len(answers) != 24:
            errors.append(f"[{cid}] Expected 24 questions, got stages={len(stages)} answers={len(answers)}")
            continue
        for st in (1, 2, 3, 4):
            if stages.count(st) != 6:
                errors.append(f"[{cid}] Stage {st} has {stages.count(st)} questions (expected 6)")
        if not all(0 <= a <= 3 for a in answers):
            errors.append(f"[{cid}] Invalid answer index out of 0..3")

        dist = [answers.count(i) for i in range(4)]
        print(f"OK  {cid:14s} | 24q | stages=6/6/6/6 | ans={dist}")

    if errors:
        print("\nVALIDATION FAILED:")
        for e in errors:
            print("  -", e)
        sys.exit(1)

    print(f"\nALL {len(club_ids)} TEAMS ({len(club_ids) * 24} QUESTIONS) PASSED!")


if __name__ == "__main__":
    main()
