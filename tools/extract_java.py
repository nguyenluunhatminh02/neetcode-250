#!/usr/bin/env python3
"""Trích block Java từ fragment và biên dịch (javac --release 17), chạy main nếu có.

Quy tắc ghép unit (SPEC §5):
- Mỗi `<pre class="code-block" data-lang="java">` là một candidate.
- Block có `class Solution` → unit riêng (brute và optimized KHÔNG ghép chung).
- Block harness (`static void main` hoặc `runTests`) KHÔNG định nghĩa Solution
  → ghép với block Solution CUỐI CÙNG của bài (optimized) trong cùng file.
- File có `public class X` phải tên X.java; không public → tên tự do.

Usage:
  python3 tools/extract_java.py            # trích + compile + chạy main
  python3 tools/extract_java.py --only 42
  python3 tools/extract_java.py --no-run
Exit 0 = tất cả unit compile OK (và test chạy OK nếu có main).
"""
import argparse
import html as htmllib
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BUILD = ROOT / "build"

PRE_RE = re.compile(r"<pre\b[^>]*>(.*?)</pre>", re.S | re.I)
CODE_RE = re.compile(r"<code[^>]*>(.*?)</code>", re.S | re.I)


def extract_blocks(text: str) -> list[str]:
    """Trích nội dung các <pre class="code-block" data-lang="java">."""
    blocks = []
    for m in PRE_RE.finditer(text):
        # PRE_RE đã match từ '<pre', nên m.start() là vị trí mở đầu tag.
        # Lấy toàn bộ opening tag (từ '<pre' đến '>' đầu tiên sau đó).
        tag_end = text.find(">", m.start())
        if tag_end == -1:
            continue
        tag = text[m.start():tag_end + 1]
        if 'data-lang="java"' not in tag:
            continue
        inner = m.group(1)
        cm = CODE_RE.search(inner)
        raw = cm.group(1) if cm else inner
        blocks.append(htmllib.unescape(raw).strip("\n"))
    return blocks


def public_class_name(src: str) -> str | None:
    m = re.search(r"public\s+(?:final\s+|abstract\s+)?class\s+(\w+)", src)
    return m.group(1) if m else None


def has_main(src: str) -> bool:
    return bool(re.search(r"public\s+static\s+void\s+main\s*\(", src))


def defines_solution(src: str) -> bool:
    return bool(re.search(r"\bclass\s+Solution\b", src))


def build_units(gi: int, blocks: list[str]) -> list[tuple[str, str]]:
    """Trả về [(unit_name, source), ...] — mỗi Solution là unit riêng."""
    solutions = [b for b in blocks if defines_solution(b)]
    harnesses = [b for b in blocks if (has_main(b) or "runTests" in b) and not defines_solution(b)]
    others = [b for b in blocks if b not in solutions and b not in harnesses]

    units: list[tuple[str, str]] = []
    for i, b in enumerate(solutions):
        units.append((f"lesson{gi:03d}_sol{i}", b))
    last_sol = solutions[-1] if solutions else None
    for i, h in enumerate(harnesses):
        src = h if (defines_solution(h) or last_sol is None) else (
            f"// ===== Solution (optimized) =====\n{last_sol}\n\n"
            f"// ===== Harness =====\n{h}"
        )
        units.append((f"lesson{gi:03d}_harness{i}", src))
    for i, b in enumerate(others):
        units.append((f"lesson{gi:03d}_misc{i}", b))
    return units


def find_main_class(src: str) -> str | None:
    """Trả về tên class chứa `public static void main` (class khai báo gần nhất trước main)."""
    mm = re.search(r"public\s+static\s+void\s+main\s*\(", src)
    if not mm:
        return None
    main_pos = mm.start()
    cls = None
    for m in re.finditer(r"(?:public\s+)?(?:final\s+)?class\s+(\w+)", src):
        if m.start() > main_pos:
            break
        cls = m.group(1)
    return cls


def compile_unit(name: str, src: str, run: bool) -> tuple[bool, str]:
    udir = BUILD / "java" / name
    udir.mkdir(parents=True, exist_ok=True)
    pc = public_class_name(src)
    fname = f"{pc}.java" if pc else f"{name}.java"
    fpath = udir / fname
    fpath.write_text(src, encoding="utf-8")
    cdir = udir / "classes"
    cdir.mkdir(exist_ok=True)
    cp = subprocess.run(
        ["javac", "--release", "17", "-encoding", "UTF-8", "-d", str(cdir), str(fpath)],
        capture_output=True, text=True, timeout=60,
    )
    if cp.returncode != 0:
        return False, f"javac lỗi:\n{cp.stderr.strip()[:2000]}"
    if run and has_main(src):
        main_cls = find_main_class(src) or pc or name
        rp = subprocess.run(
            ["java", "-cp", str(cdir), main_cls],
            capture_output=True, text=True, timeout=60,
        )
        if rp.returncode != 0:
            return False, f"java run lỗi:\n{(rp.stderr or rp.stdout).strip()[:2000]}"
        return True, (rp.stdout or "").strip()[:500]
    return True, "compile OK"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", type=int, default=None)
    ap.add_argument("--from", dest="from_gi", type=int, default=None, help="globalIndex tối thiểu (bao gồm)")
    ap.add_argument("--to", dest="to_gi", type=int, default=None, help="globalIndex tối đa (bao gồm)")
    ap.add_argument("--no-run", action="store_true")
    args = ap.parse_args()

    data = json.loads((ROOT / "data" / "problems.json").read_text(encoding="utf-8"))
    problems = data["problems"]

    results = []
    fails = 0
    for p in problems:
        gi = p["globalIndex"]
        if args.only and gi != args.only:
            continue
        if args.from_gi and gi < args.from_gi:
            continue
        if args.to_gi and gi > args.to_gi:
            continue
        rel = f"fragments/{p['topicSlug']}/{gi:03d}.html"
        path = ROOT / rel
        if not path.is_file():
            results.append({"globalIndex": gi, "ok": False, "error": "fragment thiếu"})
            fails += 1
            continue
        blocks = extract_blocks(path.read_text(encoding="utf-8"))
        if not blocks:
            results.append({"globalIndex": gi, "ok": False, "error": "không có block Java"})
            fails += 1
            continue
        units = build_units(gi, blocks)
        ok_all = True
        msgs = []
        for name, src in units:
            ok, msg = compile_unit(name, src, run=not args.no_run)
            if not ok:
                ok_all = False
                msgs.append(f"{name}: {msg}")
        results.append({
            "globalIndex": gi, "title": p["title"], "ok": ok_all,
            "units": len(units), "errors": msgs,
        })
        if not ok_all:
            fails += 1
            print(f"FAIL {gi:03d} {p['title']}")
            for m in msgs:
                print("   " + m.replace("\n", "\n   ")[:800])

    out = BUILD / "java-report.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(results, ensure_ascii=False, indent=1), encoding="utf-8")
    total = len(results)
    print(f"Java check: {total - fails}/{total} OK -> {out.relative_to(ROOT)}")
    return 0 if fails == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
