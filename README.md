# NeetCode 250 – Interactive Algorithm Learning Platform

Nền tảng học thuật toán cá nhân: **250 bài NeetCode** được biến thành các bài học hoàn chỉnh bằng tiếng Việt — từ cách tư duy giải vấn đề, brute force, quá trình tìm lời giải tối ưu, chứng minh đúng đắn, phân tích Time/Space Complexity, đến Java 17 implementation và test cases.

Mọi nội dung chạy **offline** trực tiếp trên trình duyệt (file://), không backend, không database.

## Nguồn dữ liệu

- Danh sách 250 bài lấy và xác minh từ `https://neetcode.io/practice` (JS bundle chính thức + đối chiếu trang render bằng Playwright + spot-check 14 URL LeetCode).
- Chi tiết quá trình xác minh: [`data/VERIFICATION.md`](data/VERIFICATION.md) — dữ liệu gốc: [`data/problems.json`](data/problems.json).
- Phân bố: Easy 60 · Medium 155 · Hard 35 · 18 topic.
- Đề bài được viết lại bằng lời văn riêng (tóm tắt), không sao chép nguyên văn có bản quyền; mỗi bài có link tới LeetCode/NeetCode.

## Cách mở website

```bash
# Không cần cài gì — mở trực tiếp bằng trình duyệt:
open index.html            # macOS
xdg-open index.html        # Linux
# hoặc kéo-thả index.html vào Chrome/Firefox/Edge
```

- Hoạt động hoàn toàn offline sau khi có thư mục `neetcode-250/`.
- Khuyến nghị: Chrome/Edge/Firefox mới nhất. Không chạy `file://` qua extension chặn script nếu có.

## Cấu trúc thư mục

```
neetcode-250/
├── index.html                  # Trang chủ: tiến độ, 18 topic, tiếp tục học
├── pattern-cheatsheet.html     # 17 algorithm patterns (khi dùng, dấu hiệu, template Java)
├── README.md
├── progress.json               # Seed tiến độ (runtime dùng localStorage)
├── assets/
│   ├── css/style.css           # Design system, dark/light mode, responsive
│   └── js/
│       ├── data.js             # window.NC250 — tự sinh từ data/problems.json
│       ├── progress.js         # NC250Progress — localStorage API
│       ├── visualization.js    # widget SVG (array, window, search, stack)
│       └── app.js              # learning modes, reveal, quiz, TOC, highlight…
├── 01-arrays-and-hashing/      # Mỗi topic 1 thư mục:
│   ├── index.html              #   hướng dẫn topic (10 mục + sơ đồ + roadmap)
│   ├── 01-10.html              #   trang bài học, tối đa 10 bài/trang
│   └── 11-20.html
├── 02-two-pointers/ … 18-bit-manipulation/
├── data/
│   ├── problems.json           # 250 bài đã xác minh
│   ├── SPEC.md                 # Hợp đồng nội dung/kỹ thuật (single source of truth)
│   ├── EXAMPLE_FRAGMENT.html   # Ví dụ fragment đạt kiểm tra
│   └── VERIFICATION.md         # Báo cáo xác minh dữ liệu
├── fragments/                  # Nguồn HTML của từng bài (assemble → trang)
├── templates/page_shell.html   # Shell chung cho mọi trang
├── tools/                      # Script build/kiểm thử (Python 3)
└── build/                      # Artifact kiểm thử (java-report, validation-report)
```

**Quy tắc trang:** mỗi HTML tối đa 10 bài, chia theo topic trước — không có "trang khổng lồ" 250 bài.

## Điều hướng học

- **Trang chủ** → chọn topic → trang hướng dẫn topic (`index.html` của topic) → trang bài học `01-10.html`…
- Mỗi bài có: breadcrumb, nút trang trước/sau, Previous/Next Problem (app.js tự gắn), Table of Contents.
- **5 Learning Modes** (thanh mode bar trên trang bài):
  1. **Learn** — toàn bộ nội dung bài học.
  2. **Think First** — ẩn lời giải; tự suy trước với Hint 1/2/3 rồi mới Reveal Brute Force → Optimized → Code.
  3. **Coding Practice** — đề, input/output, constraints, vùng viết code, test cases.
  4. **Revision** — pattern, core idea, template Java, complexity, common mistakes, flashcards.
  5. **Quiz** — 3–5 câu trắc nghiệm, có giải thích đáp án sau khi trả lời.
- **Pattern Cheatsheet** (`pattern-cheatsheet.html`): tra dấu hiệu đề bài → nhận ra pattern → áp template.

## Tiến độ được lưu ở đâu

- **localStorage**, key `nc250-progress-v1` (origin của file:// trên trình duyệt đó) — refresh không mất.
- Dữ liệu: bài đã hoàn thành, bookmark, **lịch ôn spaced repetition (1→3→7→14→30 ngày)**, bài gần nhất (Continue Learning), mode, theme.
- **Spaced repetition**: khi bạn Mark as Completed, bài tự vào lịch ôn sau 1 ngày. Trang chủ có mục **"Đến hạn ôn hôm nay"**; ở trang bài có nút **Nhớ ✓ / Quên** — nhớ thì lên mốc kế (3→7→14→30 ngày), quên thì học lại từ đầu sau 1 ngày. Nghiên cứu về spaced repetition cho cách này giúp nhớ lâu hơn học dồn một lần.
- API cho console: `NC250Progress.stats()`, `.get()`, `.reset()`.

## Reset tiến độ

```js
// 1) Từ console trình duyệt (trang bất kỳ):
NC250Progress.reset()   // xóa completed/bookmarks/lịch ôn, mode về Learn, giữ theme

// 2) Hoặc: DevTools → Application → Local Storage → xóa key nc250-progress-v1
```

`progress.json` chỉ là seed mẫu — không ảnh hưởng khi reset.

## Version Java

- **Java 17** (target của mọi code trong bài).
- Kiểm thử thực tế bằng `javac --release 17` (môi trường dev dùng OpenJDK 21, `--release 17` đảm bảo đúng chuẩn 17).
- Harness trong mỗi bài có `main` và assert thật — chạy được bằng `java`.

## Kiểm thử kỹ thuật (dành cho người phát triển)

```bash
python3 tools/gen_data_js.py                 # sinh assets/js/data.js từ problems.json
python3 tools/assemble.py                    # ghép fragments → trang HTML
python3 tools/assemble.py --allow-partial    # build phần còn thiếu
python3 tools/validate.py                    # kiểm cấu trúc toàn bộ (fragment/trang/link)
python3 tools/validate.py --only 42          # kiểm 1 bài
python3 tools/extract_java.py                # trích + compile + run Java toàn bộ
python3 tools/extract_java.py --only 42      # kiểm Java 1 bài
python3 tools/extract_java.py --from 1 --to 85   # kiểm theo lô
python3 tools/list_problems.py               # TSV 250 bài (tra cho agent/bạn)
```

Exit code 0 = PASS. Report: `build/validation-report.json`, `build/java-report.json`.

## Gợi ý học

1. **Học theo thứ tự topic** (01 → 18): mỗi topic là một "pattern" riêng, bài sau xây trên bài trước.
2. Với mỗi bài: đọc **Understand** → đóng tab lại, tự suy ở **Think First** (bấm Hint tối đa 2 lần) → mới xem Brute Force → tự tìm điểm nghẽn trước khi xem **Optimized**.
3. **Gõ lại code Java từ đầu** thay vì copy — dùng nút Copy chỉ để đối chiếu.
4. Làm **Quiz** và tự trả lời **Flashcards** trước khi chuyển bài; đánh dấu **Completed** để giữ tiến độ.
5. Ôn lại bằng **Revision mode** + **Pattern Cheatsheet** sau mỗi 5–10 bài.
6. Đặt mục tiêu: 2–4 bài/ngày (Easy 20–30 phút, Medium 45–60 phút, Hard 60–90 phút).

## Giấy phép / nguồn

- Đề bài thuộc bản quyền LeetCode/NeetCode — nền tảng này chỉ tóm tắt + phân tích để học tập cá nhân.
- Nội dung giảng dạy, code lời giải và minh họa: tạo cho dự án này.
