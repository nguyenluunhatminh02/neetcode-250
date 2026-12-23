#!/usr/bin/env python3
"""Sinh assets/js/data.js từ data/problems.json.

Trang phải chạy được bằng file:// nên KHÔNG dùng fetch() — dữ liệu nhúng
thành window.NC250 qua script cổ điển.

Usage: python3 tools/gen_data_js.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

# Thứ tự folder theo SPEC §1 (18 topic cố định)
FOLDERS = {
    "arrays-and-hashing": "01-arrays-and-hashing",
    "two-pointers": "02-two-pointers",
    "sliding-window": "03-sliding-window",
    "stack": "04-stack",
    "binary-search": "05-binary-search",
    "linked-list": "06-linked-list",
    "trees": "07-trees",
    "backtracking": "08-backtracking",
    "tries": "09-tries",
    "heap-priority-queue": "10-heap-priority-queue",
    "graphs": "11-graphs",
    "advanced-graphs": "12-advanced-graphs",
    "1d-dynamic-programming": "13-1d-dynamic-programming",
    "2d-dynamic-programming": "14-2d-dynamic-programming",
    "greedy": "15-greedy",
    "intervals": "16-intervals",
    "math-and-geometry": "17-math-and-geometry",
    "bit-manipulation": "18-bit-manipulation",
}

TOPIC_NAMES = {
    "arrays-and-hashing": "Arrays & Hashing",
    "two-pointers": "Two Pointers",
    "sliding-window": "Sliding Window",
    "stack": "Stack",
    "binary-search": "Binary Search",
    "linked-list": "Linked List",
    "trees": "Trees",
    "backtracking": "Backtracking",
    "tries": "Tries",
    "heap-priority-queue": "Heap / Priority Queue",
    "graphs": "Graphs",
    "advanced-graphs": "Advanced Graphs",
    "1d-dynamic-programming": "1-D Dynamic Programming",
    "2d-dynamic-programming": "2-D Dynamic Programming",
    "greedy": "Greedy",
    "intervals": "Intervals",
    "math-and-geometry": "Math & Geometry",
    "bit-manipulation": "Bit Manipulation",
}


def page_file(index_in_topic: int, count: int) -> str:
    """Công thức trang theo SPEC §1: 01-10.html, 11-20.html, …"""
    start = ((index_in_topic - 1) // 10) * 10 + 1
    end = min(start + 9, count)
    return f"{start:02d}-{end:02d}.html"


def main() -> None:
    data = json.loads((ROOT / "data" / "problems.json").read_text(encoding="utf-8"))
    problems = data["problems"]
    assert len(problems) == 250, f"expected 250, got {len(problems)}"

    # Nhóm theo topic, giữ thứ tự topicIndex
    by_topic: dict[str, list[dict]] = {}
    for p in problems:
        by_topic.setdefault(p["topicSlug"], []).append(p)

    topics = []
    out_problems = []
    for slug, folder in sorted(FOLDERS.items(), key=lambda kv: list(FOLDERS).index(kv[0])):
        items = sorted(by_topic.get(slug, []), key=lambda p: p["indexInTopic"])
        if not items:
            raise SystemExit(f"topic rỗng: {slug}")
        count = len(items)
        diffs = {"Easy": 0, "Medium": 0, "Hard": 0}
        for p in items:
            diffs[p["difficulty"]] += 1
        topics.append({
            "slug": slug,
            "name": TOPIC_NAMES[slug],
            "folder": folder,
            "topicIndex": items[0]["topicIndex"],
            "count": count,
            "easy": diffs["Easy"],
            "medium": diffs["Medium"],
            "hard": diffs["Hard"],
            "firstGlobal": items[0]["globalIndex"],
            "lastGlobal": items[-1]["globalIndex"],
            "pages": sorted({page_file(p["indexInTopic"], count) for p in items}),
        })
        for p in items:
            out_problems.append({
                "globalIndex": p["globalIndex"],
                "topicSlug": slug,
                "topicName": p["topicName"],
                "topicIndex": p["topicIndex"],
                "indexInTopic": p["indexInTopic"],
                "title": p["title"],
                "leetcodeNumber": p["leetcodeNumber"],
                "difficulty": p["difficulty"],
                "url": p["url"],
                "folder": folder,
                "page": page_file(p["indexInTopic"], count),
                "lessonId": f"lesson-{p['globalIndex']:03d}",
                "href": f"{folder}/{page_file(p['indexInTopic'], count)}#lesson-{p['globalIndex']:03d}",
            })

    topics.sort(key=lambda t: t["topicIndex"])
    out_problems.sort(key=lambda p: p["globalIndex"])

    payload = {
        "source": data.get("source", ""),
        "counts": data.get("counts", {}),
        "topics": topics,
        "problems": out_problems,
    }

    js = (
        "/* Tự động sinh từ tools/gen_data_js.py — KHÔNG chỉnh tay. */\n"
        "window.NC250 = " + json.dumps(payload, ensure_ascii=False, indent=1) + ";\n"
    )
    out = ROOT / "assets" / "js" / "data.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(js, encoding="utf-8")
    print(f"OK {out.relative_to(ROOT)} ({out.stat().st_size} bytes, {len(out_problems)} problems, {len(topics)} topics)")


if __name__ == "__main__":
    main()
