#!/usr/bin/env python3
"""In danh sách bài dạng TSV cho agent tra cứu nhanh.

Usage:
  python3 tools/list_problems.py                  # tất cả 250 bài
  python3 tools/list_problems.py --topic trees     # 1 topic
  python3 tools/list_problems.py --difficulty Hard
Columns: globalIndex  indexInTopic  difficulty  leetcode  title  folder  page  href
"""
import argparse
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--topic", default=None)
    ap.add_argument("--difficulty", default=None, choices=["Easy", "Medium", "Hard"])
    args = ap.parse_args()
    data = json.loads((ROOT / "data" / "problems.json").read_text(encoding="utf-8"))
    rows = []
    for p in data["problems"]:
        if args.topic and p["topicSlug"] != args.topic:
            continue
        if args.difficulty and p["difficulty"] != args.difficulty:
            continue
        rows.append(p)
    # tính folder/page như gen_data_js
    import importlib.util
    spec = importlib.util.spec_from_file_location("g", ROOT / "tools" / "gen_data_js.py")
    g = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(g)
    counts: dict[str, int] = {}
    for p in data["problems"]:
        counts[p["topicSlug"]] = counts.get(p["topicSlug"], 0) + 1
    print("globalIndex\tindexInTopic\tdifficulty\tleetcode\ttitle\tfolder\tpage\thref")
    for p in rows:
        folder = g.FOLDERS[p["topicSlug"]]
        page = g.page_file(p["indexInTopic"], counts[p["topicSlug"]])
        href = f"{folder}/{page}#lesson-{p['globalIndex']:03d}"
        lc = p["leetcodeNumber"] or "-"
        print(f"{p['globalIndex']}\t{p['indexInTopic']}\t{p['difficulty']}\t{lc}\t{p['title']}\t{folder}\t{page}\t{href}")
    print(f"# {len(rows)} bài", file=sys.stderr)


if __name__ == "__main__":
    main()
