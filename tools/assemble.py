#!/usr/bin/env python3
"""Ghép fragments thành trang HTML hoàn chỉnh (file:// ready, không network).

- fragments/_root/home.html          -> index.html
- fragments/_root/cheatsheet.html    -> pattern-cheatsheet.html
- fragments/_topic/<slug>.html       -> <folder>/index.html
- fragments/<slug>/<idx3>.html       -> <folder>/<aa>-<bb>.html (≤10 bài/trang)

Usage:
  python3 tools/assemble.py                # build tất cả, thiếu fragment -> exit 1
  python3 tools/assemble.py --allow-partial # build phần có, liệt kê phần thiếu
  python3 tools/assemble.py --only <slug>   # chỉ build 1 topic
"""
import argparse
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
TPL_PATH = ROOT / "templates" / "page_shell.html"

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


def page_file(index_in_topic: int, count: int) -> str:
    start = ((index_in_topic - 1) // 10) * 10 + 1
    end = min(start + 9, count)
    return f"{start:02d}-{end:02d}.html"


def render_shell(tpl: str, *, title: str, body: str, kind: str, topic_slug: str,
                 topic_name: str, breadcrumb: str, pager: str, prefix: str) -> str:
    out = tpl
    for k, v in {
        "{{TITLE}}": title,
        "{{BODY}}": body,
        "{{PAGE_KIND}}": kind,
        "{{TOPIC_SLUG}}": topic_slug,
        "{{TOPIC_NAME}}": topic_name.replace('"', "&quot;"),
        "{{BREADCRUMB}}": breadcrumb,
        "{{PAGER}}": pager,
        "{{ASSET_PREFIX}}": prefix,
    }.items():
        out = out.replace(k, v)
    leftover = re.findall(r"\{\{[A-Z_]+\}\}", out)
    if leftover:
        raise SystemExit(f"placeholder chưa thay: {leftover}")
    return out


def crumbs(items: list[tuple[str, str]]) -> str:
    """items = [(href, label), ...]; href='' cho chặng cuối (plain text)."""
    parts = []
    for i, (href, label) in enumerate(items):
        sep = ' <span class="crumb-sep">/</span> ' if i else ""
        if href:
            parts.append(f'{sep}<a href="{href}">{label}</a>')
        else:
            parts.append(f'{sep}<span class="crumb-current">{label}</span>')
    return "".join(parts)


def pager_html(prev_: tuple[str, str] | None, nxt: tuple[str, str] | None) -> str:
    parts = []
    if prev_:
        parts.append(f'<a class="pager-link pager-prev" href="{prev_[0]}">← {prev_[1]}</a>')
    else:
        parts.append('<span class="pager-link pager-disabled"></span>')
    if nxt:
        parts.append(f'<a class="pager-link pager-next" href="{nxt[0]}">{nxt[1]} →</a>')
    else:
        parts.append('<span class="pager-link pager-disabled"></span>')
    return "".join(parts)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--allow-partial", action="store_true")
    ap.add_argument("--only", default=None, help="chỉ build 1 topicSlug")
    args = ap.parse_args()

    tpl = TPL_PATH.read_text(encoding="utf-8")
    data = json.loads((ROOT / "data" / "problems.json").read_text(encoding="utf-8"))
    problems = data["problems"]

    by_topic: dict[str, list[dict]] = {}
    for p in problems:
        by_topic.setdefault(p["topicSlug"], []).append(p)
    for items in by_topic.values():
        items.sort(key=lambda p: p["indexInTopic"])

    missing: list[str] = []
    written: list[str] = []

    def read_frag(rel: str) -> str | None:
        path = ROOT / rel
        if not path.is_file():
            missing.append(rel)
            return None
        return path.read_text(encoding="utf-8")

    def emit(rel_out: str, html: str) -> None:
        path = ROOT / rel_out
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(html, encoding="utf-8")
        written.append(rel_out)

    # ---- Root pages ----
    home_body = read_frag("fragments/_root/home.html")
    if home_body is not None:
        emit("index.html", render_shell(
            tpl, title="Trang chủ", body=home_body, kind="home",
            topic_slug="", topic_name="", breadcrumb="", pager="", prefix=""))

    cheat_body = read_frag("fragments/_root/cheatsheet.html")
    if cheat_body is not None:
        emit("pattern-cheatsheet.html", render_shell(
            tpl, title="Pattern Cheatsheet", body=cheat_body, kind="cheatsheet",
            topic_slug="", topic_name="",
            breadcrumb=crumbs([("index.html", "Trang chủ"), ("", "Pattern Cheatsheet")]),
            pager="", prefix=""))

    # Thứ tự trang toàn cục (cho prev/next giữa topic)
    global_pages: list[dict] = []  # {folder, page, topicSlug, topicName, start, end}
    topic_plan = []
    for slug in FOLDERS:
        if args.only and slug != args.only:
            continue
        items = by_topic.get(slug, [])
        if not items:
            continue
        folder = FOLDERS[slug]
        count = len(items)
        chunks: list[tuple[int, int, list[dict]]] = []
        for i in range(0, count, 10):
            group = items[i:i + 10]
            chunks.append((group[0]["indexInTopic"], group[-1]["indexInTopic"], group))
        topic_plan.append((slug, folder, items[0]["topicName"], chunks))
        for start, end, _ in chunks:
            global_pages.append({
                "folder": folder, "page": page_file(start, count),
                "topicSlug": slug, "topicName": items[0]["topicName"],
                "start": start, "end": end,
            })

    # ---- Topic index ----
    for slug, folder, tname, _chunks in topic_plan:
        body = read_frag(f"fragments/_topic/{slug}.html")
        if body is None:
            continue
        emit(f"{folder}/index.html", render_shell(
            tpl, title=tname, body=body, kind="topic",
            topic_slug=slug, topic_name=tname,
            breadcrumb=crumbs([("index.html", "Trang chủ"), ("", tname)]),
            pager="", prefix="../"))

    # ---- Lesson pages ----
    for gi, pg in enumerate(global_pages):
        folder, page = pg["folder"], pg["page"]
        items = [p for p in by_topic[pg["topicSlug"]]
                 if page_file(p["indexInTopic"], len(by_topic[pg["topicSlug"]])) == page]
        bodies = []
        for p in items:
            rel = f"fragments/{pg['topicSlug']}/{p['globalIndex']:03d}.html"
            b = read_frag(rel)
            if b is not None:
                bodies.append(b)
        if not bodies:
            continue

        tname = pg["topicName"]
        # breadcrumb từ trang trong topic (prefix ../ cho trang chủ)
        breadcrumb = crumbs([
            ("../index.html", "Trang chủ"),
            ("index.html", tname),
            ("", f"Bài {pg['start']:02d}–{pg['end']:02d}"),
        ])

        prev_ = None
        if gi > 0:
            q = global_pages[gi - 1]
            href = (f"{q['page']}" if q["folder"] == folder else f"../{q['folder']}/{q['page']}")
            prev_ = (href, f"{q['topicName']} {q['start']:02d}–{q['end']:02d}")
        nxt = None
        if gi < len(global_pages) - 1:
            q = global_pages[gi + 1]
            href = (f"{q['page']}" if q["folder"] == folder else f"../{q['folder']}/{q['page']}")
            nxt = (href, f"{q['topicName']} {q['start']:02d}–{q['end']:02d}")

        title = f"{tname} · Bài {pg['start']:02d}–{pg['end']:02d}"
        emit(f"{folder}/{page}", render_shell(
            tpl, title=title, body="\n".join(bodies), kind="lesson",
            topic_slug=pg["topicSlug"], topic_name=tname,
            breadcrumb=breadcrumb, pager=pager_html(prev_, nxt), prefix="../"))

    print(f"Đã ghi {len(written)} trang.")
    if missing:
        uniq = sorted(set(missing))
        print(f"THIẾU {len(uniq)} fragment:", file=sys.stderr)
        for m in uniq:
            print(f"  - {m}", file=sys.stderr)
        if not args.allow_partial:
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
