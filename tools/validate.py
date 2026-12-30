#!/usr/bin/env python3
"""Kiểm tra cấu trúc NeetCode 250: fragment, trang, link, dữ liệu.

Usage:
  python3 tools/validate.py                  # toàn bộ
  python3 tools/validate.py --only 42        # 1 bài (globalIndex)
  python3 tools/validate.py --skip-pages     # bỏ qua kiểm tra trang đã assemble
  python3 tools/validate.py --json           # in JSON report

Exit code 0 = đạt, 1 = có lỗi.
"""
import argparse
import json
import pathlib
import re
import sys
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent

REQUIRED_SECTIONS = [
    "overview", "understand", "think", "brute", "optimize", "optimized",
    "visual", "complexity", "proof", "mistakes", "testing", "followup",
    "flashcards", "quiz",
]
THINK_BUTTONS = ["hint1", "hint2", "hint3", "brute", "optimized", "code"]
FORBIDDEN_TAGS = {"html", "head", "body", "link", "script"}
TOPIC_TSEC = ["hero", "what", "why", "prereq", "ds", "patterns", "signals",
              "mistakes", "links", "list", "roadmap", "diagram"]
HOME_TSEC = ["hero", "stats", "progress", "difficulty", "topics", "guide", "path"]
PC_KEYS = ["when", "recognize", "core", "template", "complexity", "mistakes", "problems"]
PATTERNS17 = ["Hashing", "Two Pointers", "Sliding Window", "Stack", "Binary Search",
              "Linked List Manipulation", "Tree DFS", "Tree BFS", "Backtracking",
              "Graph DFS/BFS", "Topological Sort", "Union Find", "Heap", "Greedy",
              "Dynamic Programming", "Intervals", "Bit Manipulation"]

issues: list[dict] = []


def err(where: str, msg: str) -> None:
    issues.append({"where": where, "msg": msg})


class TagScan(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.tags: list[tuple[str, dict]] = []
        self._in_pre = 0
        self._pre_langs: list[str] = []
        self.java_blocks: list[str] = []
        self._buf: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        d = dict(attrs)
        self.tags.append((tag, d))
        if tag == "pre":
            self._in_pre += 1
            self._buf = []
            if d.get("data-lang") == "java" or "java" in (d.get("class") or ""):
                self._pre_langs.append("java")
            else:
                self._pre_langs.append(d.get("data-lang") or "")
        if tag == "img":
            pass

    def handle_endtag(self, tag: str) -> None:
        if tag == "pre" and self._in_pre:
            self._in_pre -= 1
            lang = self._pre_langs.pop() if self._pre_langs else ""
            if lang == "java":
                self.java_blocks.append("".join(self._buf))

    def handle_data(self, data: str) -> None:
        if self._in_pre:
            self._buf.append(data)


def count_attr(tags, attr: str, value: str | None = None) -> int:
    n = 0
    for _, d in tags:
        v = d.get(attr)
        if v is None:
            continue
        if value is None or v == value:
            n += 1
    return n


def check_lesson(p: dict, only: int | None) -> None:
    gi = p["globalIndex"]
    if only and gi != only:
        return
    rel = f"fragments/{p['topicSlug']}/{gi:03d}.html"
    path = ROOT / rel
    if not path.is_file():
        err(rel, "fragment thiếu")
        return
    text = path.read_text(encoding="utf-8")
    where = rel

    if len(text) < 6000:
        err(where, f"quá ngắn ({len(text)} ký tự) — nội dung sơ sài")
    if re.search(r"<!DOCTYPE|<html[\s>]|<head[\s>]|<body[\s>]", text, re.I):
        err(where, "fragment không được chứa html/head/body")
    if re.search(r"<script\s+[^>]*src=", text, re.I):
        err(where, "fragment không được chứa script src ngoài")
    if re.search(r"<link\s", text, re.I):
        err(where, "fragment không được chứa <link>")

    scan = TagScan()
    try:
        scan.feed(text)
    except Exception as e:  # noqa: BLE001
        err(where, f"HTML không parse được: {e}")
        return

    for tag, _ in scan.tags:
        if tag in FORBIDDEN_TAGS:
            err(where, f"tag cấm <{tag}>")

    # article + attributes
    art = next(((t, d) for t, d in scan.tags if t == "article" and "lesson" in (d.get("class") or "")), None)
    if not art:
        err(where, "thiếu <article class=\"lesson\">")
        return
    ad = art[1]
    checks = {
        "id": f"lesson-{gi:03d}",
        "data-global-index": str(gi),
        "data-topic-slug": p["topicSlug"],
        "data-index-in-topic": str(p["indexInTopic"]),
        "data-difficulty": p["difficulty"],
    }
    for k, want in checks.items():
        got = ad.get(k)
        if got != want:
            err(where, f"attribute {k}={got!r}, mong đợi {want!r}")
    lc = ad.get("data-leetcode")
    want_lc = str(p["leetcodeNumber"]) if p["leetcodeNumber"] else "none"
    if lc != want_lc:
        err(where, f"data-leetcode={lc!r}, mong đợi {want_lc!r}")
    if not (ad.get("data-pattern") or "").strip():
        err(where, "thiếu data-pattern")
    if not (ad.get("data-estimated-min") or "").strip():
        err(where, "thiếu data-estimated-min")
    if not (ad.get("data-prerequisites") or "").strip():
        err(where, "thiếu data-prerequisites")
    if not (ad.get("data-skills") or "").strip():
        err(where, "thiếu data-skills")

    # sections
    sec_keys: list[str] = []
    for tag, d in scan.tags:
        if tag == "section" and d.get("data-section"):
            key = d["data-section"]
            sec_keys.append(key)
            if key in REQUIRED_SECTIONS and not (d.get("data-modes") or "").strip():
                err(where, f"section {key} thiếu data-modes")
    missing = [s for s in REQUIRED_SECTIONS if s not in sec_keys]
    if missing:
        err(where, f"thiếu section: {', '.join(missing)}")
    dupes = {s for s in sec_keys if sec_keys.count(s) > 1}
    if dupes:
        err(where, f"section trùng: {', '.join(sorted(dupes))}")

    # think panel
    has_panel = any(t == "div" and "think-panel" in (d.get("class") or "") for t, d in scan.tags)
    if not has_panel:
        err(where, "thiếu .think-panel")
    for b in THINK_BUTTONS:
        if not any(d.get("data-reveal-toggle") == b for _, d in scan.tags):
            err(where, f"think-panel thiếu nút data-reveal-toggle={b}")
    for h in ("hint1", "hint2", "hint3"):
        if not any(d.get("data-reveal-key") == h for _, d in scan.tags):
            err(where, f"thiếu reveal-block hint {h}")

    # java code
    if len(scan.java_blocks) < 2:
        err(where, f"cần ≥2 block Java (brute + optimized), thấy {len(scan.java_blocks)}")
    has_solution = any("class Solution" in b for b in scan.java_blocks)
    if not has_solution:
        err(where, "thiếu block `class Solution`")
    else:
        # signature check vs title heuristics: at least one public method
        if not re.search(r"public\s+\w+[\[\]<>,\s]*\w+\s*\(", " ".join(scan.java_blocks)):
            err(where, "class Solution không có method public nào")

    # quiz 3–5
    n_quiz = sum(1 for _, d in scan.tags
                 if "quiz-question" in (d.get("class") or ""))
    if not (3 <= n_quiz <= 5):
        err(where, f"số quiz-question = {n_quiz} (cần 3–5)")
    for _, d in scan.tags:
        if "quiz-question" in (d.get("class") or "") and not d.get("data-answer"):
            err(where, "quiz-question thiếu data-answer")
    # flashcards 3–5
    n_fc = sum(1 for _, d in scan.tags if "flashcard" in (d.get("class") or "").split())
    if not (3 <= n_fc <= 5):
        err(where, f"số flashcard = {n_fc} (cần 3–5)")

    # practice box
    if not any("practice-box" in (d.get("class") or "") for _, d in scan.tags):
        err(where, "thiếu .practice-box (Mode Coding Practice)")
    # actions
    if not any("btn-complete" in (d.get("class") or "") for _, d in scan.tags):
        err(where, "thiếu nút .btn-complete")
    if not any("btn-bookmark" in (d.get("class") or "") for _, d in scan.tags):
        err(where, "thiếu nút .btn-bookmark")

    # nội dung tiếng Việt: kiểm tra có ký tự tiếng Việt trong text thường
    plain = re.sub(r"<[^>]+>", " ", text)
    if not re.search(r"[ăâđêôơưĂÂĐÊÔƠƯạ-ỹ]", plain):
        err(where, "không thấy dấu tiếng Việt — nội dung có thể không phải tiếng Việt")


def check_home() -> None:
    path = ROOT / "fragments" / "_root" / "home.html"
    if not path.is_file():
        err("fragments/_root/home.html", "thiếu")
        return
    text = path.read_text(encoding="utf-8")
    scan = TagScan()
    scan.feed(text)
    tsecs = {d.get("data-tsec") for _, d in scan.tags if d.get("data-tsec")}
    for k in HOME_TSEC:
        if k not in tsecs:
            err("fragments/_root/home.html", f"thiếu data-tsec={k}")
    if "data-topic-cards" not in text:
        err("fragments/_root/home.html", "thiếu [data-topic-cards]")
    if "data-continue" not in text:
        err("fragments/_root/home.html", "thiếu [data-continue] Continue Learning")
    for s in ("data-stat=\"total\"", "data-stat=\"completed\"", "data-stat=\"remaining\"", "data-stat=\"percent\""):
        if s not in text:
            err("fragments/_root/home.html", f"thiếu {s}")


def check_cheatsheet() -> None:
    path = ROOT / "fragments" / "_root" / "cheatsheet.html"
    if not path.is_file():
        err("fragments/_root/cheatsheet.html", "thiếu")
        return
    text = path.read_text(encoding="utf-8")
    scan = TagScan()
    scan.feed(text)
    cards = [d for t, d in scan.tags if t == "section" and "pattern-card" in (d.get("class") or "")]
    names = {d.get("data-pattern") for d in cards}
    for pat in PATTERNS17:
        if pat not in names:
            err("fragments/_root/cheatsheet.html", f"thiếu pattern-card {pat!r}")
    if len(cards) != 17:
        err("fragments/_root/cheatsheet.html", f"số pattern-card = {len(cards)} (cần đúng 17)")
    # mỗi card đủ 7 data-pc — kiểm theo khối sequence
    for m in re.finditer(r'data-pattern="([^"]+)"(.*?)(?=data-pattern="|</div>\s*</main>|$)', text, re.S):
        body = m.group(2)
        for k in PC_KEYS:
            if f'data-pc="{k}"' not in body:
                err("fragments/_root/cheatsheet.html", f"pattern {m.group(1)!r} thiếu data-pc={k}")


def check_topic(slug: str, tname: str) -> None:
    rel = f"fragments/_topic/{slug}.html"
    path = ROOT / rel
    if not path.is_file():
        err(rel, "thiếu topic guide fragment")
        return
    text = path.read_text(encoding="utf-8")
    if re.search(r"<!DOCTYPE|<html[\s>]|<head[\s>]|<body[\s>]", text, re.I):
        err(rel, "không được chứa html/head/body")
    scan = TagScan()
    scan.feed(text)
    tsecs = [d.get("data-tsec") for _, d in scan.tags if d.get("data-tsec")]
    for k in TOPIC_TSEC:
        if k not in tsecs:
            err(rel, f"thiếu data-tsec={k}")
    if f'data-lesson-list="{slug}"' not in text:
        err(rel, f"thiếu <ul data-lesson-list=\"{slug}\">")
    if "<svg" not in text:
        err(rel, "thiếu SVG diagram")
    if len(text) < 4000:
        err(rel, f"quá ngắn ({len(text)} ký tự)")


def _is_lesson_page_path(tp: pathlib.Path) -> bool:
    """True nếu tp là trang bài học dạng <topicFolder>/<NN>-<NN>.html (chưa assemble khi thiếu fragment)."""
    try:
        rel = tp.relative_to(ROOT)
    except ValueError:
        return False
    parts = rel.parts
    return (len(parts) == 2
            and bool(re.match(r"^\d{2}-", parts[0]))
            and bool(re.match(r"^\d{2}-\d{2}\.html$", parts[1])))


def check_pages(problems: list[dict], *, no_lessons: bool = False) -> None:
    # trang home/cheatsheet
    for f in ("index.html", "pattern-cheatsheet.html"):
        if not (ROOT / f).is_file():
            err(f, "chưa assemble (chạy tools/assemble.py)")

    by_topic: dict[str, list[dict]] = {}
    for p in problems:
        by_topic.setdefault(p["topicSlug"], []).append(p)

    folders = {}
    for p in problems:
        # folder từ data.js rule — lấy từ file fragment path? dùng mapping đại diện qua trang
        pass

    # M4 fix: bắt cả href='...' (single quote) ngoài double quote
    link_re = re.compile(r'(?:href|src)=["\']([^"\']+)["\']')
    html_files = [ROOT / "index.html", ROOT / "pattern-cheatsheet.html"]
    for d in sorted(ROOT.iterdir()):
        if d.is_dir() and re.match(r"^\d{2}-", d.name):
            html_files.extend(sorted(d.glob("*.html")))

    for hf in html_files:
        if not hf.is_file():
            continue
        text = hf.read_text(encoding="utf-8")
        rel = str(hf.relative_to(ROOT))
        # ≤10 lesson per page
        n_lessons = len(re.findall(r'<article[^>]+class="[^"]*lesson', text))
        if n_lessons > 10:
            err(rel, f"{n_lessons} bài trên 1 trang (tối đa 10)")
        # link nội bộ phân giải được
        for href in link_re.findall(text):
            if href.startswith(("http://", "https://", "mailto:", "#", "data:")):
                continue
            target = href.split("#")[0].split("?")[0]
            if not target:
                continue
            tp = (hf.parent / target).resolve()
            if not tp.exists():
                if no_lessons and _is_lesson_page_path(tp):
                    continue  # trang bài học chưa assemble — bình thường khi --no-lessons
                err(rel, f"broken link: {href}")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", type=int, default=None)
    ap.add_argument("--skip-pages", action="store_true")
    ap.add_argument("--no-lessons", action="store_true", help="bỏ qua fragment bài học (dùng lúc chưa có lesson)")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    data = json.loads((ROOT / "data" / "problems.json").read_text(encoding="utf-8"))
    problems = data["problems"]

    if len(problems) != 250:
        err("data/problems.json", f"tổng = {len(problems)} (cần 250)")
    idxs = [p["globalIndex"] for p in problems]
    if sorted(idxs) != list(range(1, 251)):
        err("data/problems.json", "globalIndex không liên tục 1..250")
    seen = set()
    for p in problems:
        key = (p["title"], p.get("leetcodeNumber"))
        if key in seen:
            err("data/problems.json", f"trùng bài: {key}")
        seen.add(key)

    if args.only is None:
        check_home()
        check_cheatsheet()
        seen_topics = set()
        for p in problems:
            if p["topicSlug"] not in seen_topics:
                seen_topics.add(p["topicSlug"])
                check_topic(p["topicSlug"], p["topicName"])

    if not args.no_lessons:
        for p in problems:
            check_lesson(p, args.only)

    if not args.skip_pages and args.only is None:
        check_pages(problems, no_lessons=args.no_lessons)

    report = {"totalIssues": len(issues), "issues": issues[:500], "checked": args.only or "all"}
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=1))
    else:
        if not issues:
            print("PASS — không có lỗi.")
        else:
            print(f"FAIL — {len(issues)} vấn đề:")
            for i in issues[:80]:
                print(f"  [{i['where']}] {i['msg']}")
            if len(issues) > 80:
                print(f"  … và {len(issues) - 80} nữa (dùng --json)")
    out = ROOT / "build" / "validation-report.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    return 0 if not issues else 1


if __name__ == "__main__":
    sys.exit(main())
