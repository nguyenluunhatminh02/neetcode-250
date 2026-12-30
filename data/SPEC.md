# SPEC.md — Hợp đồng nội dung & kỹ thuật cho NeetCode 250

Đây là **nguồn sự thật duy nhất** (single source of truth) cho mọi agent sinh nội dung.
Mọi lesson fragment, trang topic, trang chủ PHẢI tuân thủ đúng hợp đồng này.

Danh sách bài: `data/problems.json` (đã xác minh). KHÔNG bịa bài, KHÔNG đổi thứ tự, KHÔNG đổi topic.

---

## 0. Nguyên tắc

1. **Chất lượng giảng dạy > tốc độ.** Giải thích TẠI SAO, không học thuộc.
2. First Principles · Problem Decomposition · Pattern Recognition · Socratic · Visual · Complexity Analysis.
3. Ngôn ngữ giảng dạy: **Tiếng Việt**. Code: **Java 17** (biên dịch bằng `javac --release 17`).
4. Giữ nguyên thuật ngữ Anh: Time Complexity, Space Complexity, Sliding Window, Two Pointers, HashMap, HashSet, Binary Search, Dynamic Programming, Recursion, Backtracking, Graph Traversal, BFS, DFS, Topological Sort, Union Find, Monotonic Stack, Heap, Greedy, Invariant.
5. Không sao chép nguyên văn đề bài có bản quyền — viết tóm tắt đề bằng lời mình, giữ nguyên ràng buộc kỹ thuật.
6. Mỗi bài phải có: brute force → tìm điểm nghẽn → optimized, và PHẢI giải thích quá trình suy luận chuyển tiếp (cấm nhảy cóc).
7. Mọi claim Big-O phải kèm lý do. Mọi Java code phải đúng signature LeetCode, chạy được.

---

## 1. Cấu trúc thư mục

```
neetcode-250/
├── index.html                      # trang chủ (assemble từ fragments/_root/home.html)
├── pattern-cheatsheet.html         # (assemble từ fragments/_root/cheatsheet.html)
├── README.md
├── progress.json                   # seed tiến độ (runtime dùng localStorage)
├── assets/css/style.css
├── assets/js/data.js               # window.NC250 = {problems:[...]} — sinh từ problems.json
├── assets/js/progress.js
├── assets/js/visualization.js
├── assets/js/app.js
├── templates/page_shell.html       # shell cho MỌI trang (placeholder {{...}})
├── fragments/
│   ├── _root/home.html, cheatsheet.html
│   ├── _topic/<topicSlug>.html     # guide từng topic
│   └── <topicSlug>/<idx3>.html     # lesson fragment, idx3 = globalIndex 3 chữ số (001..250)
├── 01-arrays-and-hashing/
│   ├── index.html
│   └── 01-10.html  11-20.html ...  # mỗi trang tối đa 10 bài
├── 02-two-pointers/ ... 18-bit-manipulation/
├── data/problems.json, SPEC.md, VERIFICATION.md
├── tools/assemble.py, validate.py, gen_data_js.py, extract_java.py
└── build/                          # artifact kiểm thử (java compile), không ship
```

### Mapping topic (18 topic, cố định theo thứ tự NeetCode 250)

| # | topicSlug | topicName (VI) | folder |
|---|-----------|----------------|--------|
| 1 | arrays-and-hashing | Arrays & Hashing | 01-arrays-and-hashing |
| 2 | two-pointers | Two Pointers | 02-two-pointers |
| 3 | sliding-window | Sliding Window | 03-sliding-window |
| 4 | stack | Stack | 04-stack |
| 5 | binary-search | Binary Search | 05-binary-search |
| 6 | linked-list | Linked List | 06-linked-list |
| 7 | trees | Trees | 07-trees |
| 8 | backtracking | Backtracking | 08-backtracking |
| 9 | tries | Tries | 09-tries |
| 10 | heap-priority-queue | Heap / Priority Queue | 10-heap-priority-queue |
| 11 | graphs | Graphs | 11-graphs |
| 12 | advanced-graphs | Advanced Graphs | 12-advanced-graphs |
| 13 | 1d-dynamic-programming | 1-D Dynamic Programming | 13-1d-dynamic-programming |
| 14 | 2d-dynamic-programming | 2-D Dynamic Programming | 14-2d-dynamic-programming |
| 15 | greedy | Greedy | 15-greedy |
| 16 | intervals | Intervals | 16-intervals |
| 17 | math-and-geometry | Math & Geometry | 17-math-and-geometry |
| 18 | bit-manipulation | Bit Manipulation | 18-bit-manipulation |

**Quy tắc file trang bài học:** trong topic có N bài, chia trang theo `indexInTopic` cứ 10 bài/trang:
`01-10.html`, `11-20.html`, … trang cuối ví dụ `21-25.html` (số 2 chữ số, zero-pad). KHÔNG trang >10 bài.

---

## 2. Hợp đồng HTML — Lesson Fragment

Mỗi bài = đúng 1 file: `fragments/<topicSlug>/<globalIndex 3 chữ số>.html`.
File chứa **một** `<article>` duy nhất, KHÔNG có `<!DOCTYPE>`, `<head>`, `<html>`, `<body>`, KHÔNG `<link>`/`<script>` ngoài.

### 2.1 Thẻ article (bắt buộc đủ attribute)

```html
<article class="lesson" id="lesson-001"
  data-global-index="1"
  data-topic-slug="arrays-and-hashing"
  data-index-in-topic="1"
  data-difficulty="Easy"
  data-leetcode="1"
  data-pattern="Hashing"
  data-estimated-min="45"
  data-prerequisites="Java cơ bản; Array; Loop"
  data-skills="HashMap; HashSet">
```

- `data-leetcode`: số LeetCode hoặc `none`.
- `data-pattern`: tên algorithm pattern chính (tiếng Anh, một trong 17 pattern của cheatsheet hoặc biến thể rõ ràng).
- `data-difficulty`: đúng `Easy|Medium|Hard` theo problems.json.

### 2.2 Header & TOC

```html
<header class="lesson-header" data-modes="learn think practice revision quiz">
  <div class="lesson-badges">
    <span class="badge badge-difficulty" data-difficulty="Easy">Easy</span>
    <span class="badge badge-pattern">Hashing</span>
    <span class="badge badge-time">~45 phút</span>
    <a class="badge badge-link" href="https://leetcode.com/problems/..." target="_blank" rel="noopener">LeetCode ↗</a>
  </div>
  <h2 class="lesson-title">1. Two Sum</h2>
  <p class="lesson-summary">1–2 câu tóm tắt bài (tiếng Việt).</p>
</header>
<nav class="lesson-toc" data-toc data-modes="learn"></nav>  <!-- rỗng, app.js tự dựng -->
```

### 2.3 Các section BẮT BUỘC

Mỗi bài phải có **đủ 14 section** sau, đúng thứ tự, mỗi section là:

```html
<section class="lesson-section" data-section="<key>" data-modes="<các mode>">
  <h3 class="section-title">Tiêu đề tiếng Việt</h3>
  ...
</section>
```

| key | Title gợi ý | data-modes (bắt buộc) | Nội dung tối thiểu |
|-----|-------------|----------------------|--------------------|
| `overview` | A. Problem Overview | `learn think practice revision quiz` | Bảng metadata: problem name, LC number, difficulty, topic, algorithm pattern, link, estimated time, prerequisites, skills |
| `understand` | B. Understand the Problem | `learn think` | Tóm tắt đề tiếng Việt: yêu cầu, input, output, constraints, edge cases, cái gì khiến bài khó + 1 ví dụ minh họa nhỏ |
| `think` | C. Before Coding – Think Like an Engineer | `learn think` | Phân tích đề, câu hỏi Socratic (≥4 câu, dạng bold), dữ liệu cấu trúc nên cân nhắc, DẤU HIỆU nhận biết pattern — KHÔNG tiết lộ đáp án tối ưu |
| `brute` | D. Brute Force Solution | `learn reveal-brute` | Ý tưởng, tại sao nghĩ ra, các bước, pseudocode, **Java code**, dry run từng bước, Time/Space Complexity kèm lý do, ưu/nhược điểm |
| `optimize` | E. Find the Optimization | `learn reveal-brute reveal-optimized` | Điểm nghẽn brute force, phép tính lặp lại, cách lưu trữ trung gian, invariant — **chuỗi suy luận dẫn tới optimized, cấm nhảy cóc** |
| `optimized` | F. Optimized Solution | `learn reveal-optimized` | Core Idea, Key Observation, Algorithm, step-by-step, pseudocode, **Java 17 `class Solution` đúng signature**, dry run, Edge Cases |
| `visual` | G. Visual Explanation | `learn` | SVG/HTML/CSS minh họa (array state, pointer, window, stack, tree, graph, DP table…). Nếu thật sự không phù hợp: ghi rõ 1 câu vì sao + minh họa thay thế đơn giản (vd bảng step-by-step) |
| `complexity` | H. Complexity Analysis | `learn reveal-optimized revision` | Time/Space/Auxiliary, best/avg/worst nếu có nghĩa, **giải thích vì sao**, BẢNG SO SÁNH brute vs optimized |
| `proof` | I. Correctness Proof | `learn reveal-optimized` | Loop Invariant / Induction / Greedy Choice / Optimal Substructure — chọn phương pháp PHÙ HỢP, không chọn bừa |
| `mistakes` | J. Common Mistakes | `learn revision` | ≥5 lỗi thường gặp (off-by-one, boundary, null, overflow, duplicate…) + giải thích tại sao lỗi xảy ra |
| `testing` | K. Testing | `learn` | Bảng test cases: normal, edge, empty (nếu được), single element, duplicates, large input, boundary + harness Java chạy được |
| `followup` | L. Interview Follow-up | `learn` | 2–4 câu mở rộng + hướng suy luận (không đáp án đầy đủ) |
| `flashcards` | M. Flashcards | `learn revision` | 3–5 flashcard |
| `quiz` | Quiz | `learn quiz` | 3–5 câu hỏi trắc nghiệm có giải thích đáp án |

Nếu section `visual`/`brute` áp dụng: **vẫn phải có section**, nội dung nêu rõ lý do "không phù hợp" nếu cần — không được bỏ trống, không được xóa section.

### 2.4 Java code block

```html
<pre class="code-block" data-lang="java"><code>// Java 17 — giữ nguyên khoảng trắng, escape &lt; &amp; &gt;
class Solution {
    public int[] twoSum(int[] nums, int target) { ... }
}</code></pre>
```

- **KHÔNG** viết nút Copy (app.js tự thêm).
- Brute force: 1 block. Optimized: **bắt buộc 1 block `class Solution` đúng signature LeetCode**.
- Tên biến dễ hiểu, comment giải thích đoạn khó, code phải thật (không pseudo giả dạng Java).
- `class Solution` phải `javac --release 17` được khi extract ra file (xem §5).

### 2.5 Think-First panel & reveal (chế độ Think First)

```html
<div class="think-panel" data-modes="think">
  <button type="button" data-reveal-toggle="hint1">Show Hint 1</button>
  <button type="button" data-reveal-toggle="hint2">Show Hint 2</button>
  <button type="button" data-reveal-toggle="hint3">Show Hint 3</button>
  <button type="button" data-reveal-toggle="brute">Reveal Brute Force</button>
  <button type="button" data-reveal-toggle="optimized">Reveal Optimized Solution</button>
  <button type="button" data-reveal-toggle="code">Reveal Code</button>
</div>
```

- 3 hint nằm trong section `think`, mỗi hint là block tăng dần (không lộ đáp án ở Hint 1):

```html
<div class="reveal-block" data-reveal-key="hint1">
  <button type="button" class="reveal-btn">Show Hint 1</button>
  <div class="reveal-body">Gợi ý mức 1…</div>
</div>
```

- `hint2`, `hint3` tương tự (mức độ sâu dần).
- Section `brute` tự động gắn key `brute`; section `optimized` tự gắn key `optimized`.
- Mọi `<pre class="code-block">` trong section `optimized` bọc thêm class `gated-code` (mặc định ẩn ở think mode cho tới khi bấm Reveal Code).
- Quy tắc: section có `data-modes` chứa `reveal-brute` → ẩn khi mode=think cho tới khi revealed `brute`; chứa `reveal-optimized` → cần `optimized`.

### 2.6 Quiz

```html
<div class="quiz-question" data-answer="B">
  <p class="quiz-q">Câu hỏi…</p>
  <button type="button" class="quiz-option" data-opt="A">Đáp án A</button>
  <button type="button" class="quiz-option" data-opt="B">Đáp án B</button>
  <button type="button" class="quiz-option" data-opt="C">Đáp án C</button>
  <button type="button" class="quiz-option" data-opt="D">Đáp án D</button>
  <div class="quiz-explain">Vì sao B đúng, vì sao các câu còn lại sai.</div>
</div>
```

### 2.7 Flashcard

```html
<div class="flashcard" tabindex="0">
  <div class="fc-front">Mặt trước (câu hỏi)</div>
  <div class="fc-back">Mặt sau (trả lời)</div>
</div>
```

### 2.8 Practice mode

Section `overview` phải chứa khối `practice-box` với: tóm tắt đề, Input/Output, Constraints, vùng textarea cho người học viết code (`<textarea class="code-editor" spellcheck="false"></textarea>`), bảng test cases kèm expected output. Compiler online KHÔNG bắt buộc.

### 2.9 Actions

```html
<div class="lesson-actions" data-modes="learn think practice revision quiz">
  <button type="button" class="btn-complete" data-complete="1">Mark as Completed</button>
  <button type="button" class="btn-bookmark" data-bookmark="1">Bookmark</button>
</div>
```

---

## 3. Hợp đồng trang (shell)

`templates/page_shell.html` — placeholders:

- `{{TITLE}}` — tiêu đề trang
- `{{BODY}}` — nội dung (fragment đã assemble)
- `{{PAGE_KIND}}` — `home|topic|lesson|cheatsheet`
- `{{TOPIC_SLUG}}` — slug topic hoặc `""`
- `{{TOPIC_NAME}}` — tên topic VI hoặc `""`
- `{{BREADCRUMB}}` — HTML breadcrumb (assemble.py sinh)
- `{{PAGER}}` — HTML prev/next (assemble.py sinh; trang home/cheatsheet để rỗng)
- `{{ASSET_PREFIX}}` — `""` ở root, `"../"` ở trang trong topic

Trang dùng classic `<script>` (KHÔNG `type="module"`, KHÔNG `fetch()` file local — phải chạy được khi mở bằng `file://`):

```html
<link rel="stylesheet" href="{{ASSET_PREFIX}}assets/css/style.css">
...
<script src="{{ASSET_PREFIX}}assets/js/data.js"></script>
<script src="{{ASSET_PREFIX}}assets/js/progress.js"></script>
<script src="{{ASSET_PREFIX}}assets/js/visualization.js"></script>
<script src="{{ASSET_PREFIX}}assets/js/app.js"></script>
```

---

## 4. Trách nhiệm các file assets (agent nền tảng)

- **style.css**: design system sạch, dark/light (`:root[data-theme]`), responsive laptop/desktop, badge, lesson-section, code-block, quiz, flashcard, think-panel, reveal, TOC, pager, progress bar, bảng so sánh. Đọc được ở cả 2 theme.
- **data.js**: `window.NC250 = { problems: [...], topics: [...] }` — sinh tự động từ problems.json (không viết tay).
- **progress.js**: localStorage key `nc250-progress-v1` → `{completed:{}, bookmarks:{}, reviews:{}, lastVisited, mode, theme}`; API: `NC250Progress.get/set/toggleCompleted/toggleBookmark/reset/stats/getReview/markReviewed/dueLessons`; seed từ `progress.json`.
- Spaced repetition (SM-2 lite): `toggleCompleted(true)` tự tạo lịch stage 0 (hạn +1 ngày); `markReviewed(gi, remembered)` → stage kế theo mốc **1/3/7/14/30 ngày** (nhớ) hoặc về stage 0 (quên); `dueLessons(now)` → bài đã đến hạn sắp theo hạn sớm; `stats().due` = số bài đến hạn. Trang chủ render `[data-due-list]`; trang bài inject `.review-box` (nút Nhớ ✓ / Quên). `reset()` xóa completed/bookmarks/reviews, mode về learn, lastVisited về null, GIỮ theme.
- **app.js**: mode switching (learn/think/practice/revision/quiz — set `document.body.dataset.mode`), reveal buttons, TOC dựng từ `data-section`, collapsible sections, copy code (tự thêm nút), highlight Java đơn giản (regex, không thư viện ngoài), complete/bookmark wiring, prev/next, reading progress, theme toggle, khôi phục trạng thái khi refresh.
- **visualization.js**: vài widget SVG tái sử dụng (array pointer, sliding window, binary search range) dùng được qua `data-viz="..."`; phần lớn minh họa là SVG tĩnh trong fragment.

**Tiêu chí bắt buộc:** mở được bằng double-click file://, không network, không backend, offline hoàn toàn.

---

## 5. Kiểm thử Java (bắt buộc với mọi fragment)

- `tools/extract_java.py`: trích mọi `<pre class="code-block" data-lang="java">` từ fragment → `build/java/<globalIndex>_<n>.java`.
- `class Solution` phải compile: `javac --release 17 -d build/classes <file>.java`.
- Harness trong section `testing`: viết dạng class có `public static void main` hoặc method `static void runTests()` — được wrap vào `Main.java` chạy được.
- Agent kiểm thử phải CHẠY thực tế (`javac` + `java`), không chỉ đọc. Nếu môi trường không chạy được, ghi rõ "chỉ phân tích tĩnh".

---

## 6. Cấm (reject nếu vi phạm)

- Bịa tên bài / URL / số LeetCode không khớp problems.json.
- Thiếu section, thiếu brute force (không có lý do), thiếu optimized `class Solution`.
- Big-O không kèm lý do; code giả; sai signature; API không tồn tại.
- HTML fragment có thẻ html/head/body; trang >10 bài; dùng fetch/module ngoài.
- Sao chép nguyên văn đề bài tiếng Anh có bản quyền.
- Nội dung sơ sài để đủ số (mỗi section phải có độ sâu tối thiểu nêu ở §2.3).

---

## 7. Learning modes (runtime)

| Mode | Hiển thị |
|------|----------|
| Learn | toàn bộ nội dung |
| Think First | overview + understand + think (+hints/panel); brute/optimized/code ẩn tới khi reveal |
| Coding Practice | overview (practice-box) + test cases; textarea code |
| Revision | pattern, core idea, template Java, complexity, common mistakes, flashcards |
| Quiz | chỉ section quiz |

`data-modes` trên section quyết định; app.js set `body[data-mode]` và CSS ẩn/hiện. Default mode: `learn`. Lưu vào localStorage.

---

## 8. Hợp đồng — Topic Index fragment

File: `fragments/_topic/<topicSlug>.html` → assemble thành `<NN-topic>/index.html`.
Không có html/head/body. Toàn bộ tiếng Việt.

```html
<div class="topic-page" data-topic-slug="<topicSlug>">
  <header class="topic-header" data-tsec="hero">
    <h1>…</h1><p class="topic-lead">…</p>
  </header>
  <section class="topic-section" data-tsec="what">1. Topic này giải quyết loại bài toán gì?</section>
  <section class="topic-section" data-tsec="why">2. Tại sao cần học topic này?</section>
  <section class="topic-section" data-tsec="prereq">3. Kiến thức nền tảng cần biết</section>
  <section class="topic-section" data-tsec="ds">4. Cấu trúc dữ liệu liên quan</section>
  <section class="topic-section" data-tsec="patterns">5. Các algorithm patterns trong topic</section>
  <section class="topic-section" data-tsec="signals">6. Dấu hiệu nhận diện dạng bài</section>
  <section class="topic-section" data-tsec="mistakes">7. Những lỗi thường gặp</section>
  <section class="topic-section" data-tsec="links">8. Mối liên hệ với các topic khác</section>
  <section class="topic-section" data-tsec="list">9. Danh sách bài học
    <ul class="lesson-list" data-lesson-list="<topicSlug>"></ul>  <!-- app.js render từ NC250 -->
  </section>
  <section class="topic-section" data-tsec="roadmap">10. Learning roadmap
    3 cột/lớp: Beginner → Intermediate → Advanced (danh sách bài theo indexInTopic, gán level)
  </section>
  <figure class="topic-diagram" data-tsec="diagram">SVG sơ đồ liên kết tri thức (tĩnh, tự vẽ)</figure>
</div>
```

Bắt buộc đủ các `data-tsec`: hero, what, why, prereq, ds, patterns, signals, mistakes, links, list, roadmap, diagram. `lesson-list` PHẢI là `<ul data-lesson-list="<slug>">` rỗng (app.js điền) — không viết tay link bài học.

## 9. Hợp đồng — Home fragment

File: `fragments/_root/home.html` → `index.html`.

```html
<div class="home-page">
  <section class="hero" data-tsec="hero">  <!-- tiêu đề, mô tả nền tảng, nút Continue Learning -->
    <a class="btn btn-primary" data-continue href="#">Tiếp tục học →</a>  <!-- app.js set href = bài gần nhất -->
  </section>
  <section class="stats-row" data-tsec="stats">
    <div class="stat-card"><span class="stat-num" data-stat="total">250</span><span>Tổng bài</span></div>
    <div class="stat-card"><span class="stat-num" data-stat="completed">0</span><span>Đã hoàn thành</span></div>
    <div class="stat-card"><span class="stat-num" data-stat="remaining">250</span><span>Còn lại</span></div>
    <div class="stat-card"><span class="stat-num" data-stat="percent">0%</span><span>Tiến độ</span></div>
    <div class="stat-card"><span class="stat-num" data-stat="due">0</span><span>Đến hạn ôn</span></div>
  </section>
  <section class="due-section" data-tsec="due">
    <!-- Spaced repetition: app.js render [data-due-list] từ NC250Progress.dueLessons() -->
    <ul class="due-list" data-due-list></ul>
  </section>
  <section class="progress-panel" data-tsec="progress"><!-- thanh tiến độ tổng, app.js cập nhật --></section>
  <section class="difficulty-dist" data-tsec="difficulty">
    <!-- 3 bar Easy 60 / Medium 155 / Hard 35 (số tĩnh đúng problems.json) -->
  </section>
  <section class="topic-cards-section" data-tsec="topics">
    <div class="topic-cards" data-topic-cards></div>  <!-- app.js render 18 card từ NC250.topics -->
  </section>
  <section class="how-to-use" data-tsec="guide">5 Learning Modes + gợi ý cách học</section>
  <section class="learning-path" data-tsec="path">Lộ trình đề xuất ( Beginner → … → Advanced )</section>
</div>
```

## 10. Hợp đồng — Pattern Cheatsheet fragment

File: `fragments/_root/cheatsheet.html` → `pattern-cheatsheet.html`.
Đúng **17 pattern**: Hashing, Two Pointers, Sliding Window, Stack, Binary Search, Linked List Manipulation, Tree DFS, Tree BFS, Backtracking, Graph DFS/BFS, Topological Sort, Union Find, Heap, Greedy, Dynamic Programming, Intervals, Bit Manipulation.

```html
<div class="cheatsheet-page">
  <header data-tsec="hero"><h1>Pattern Cheatsheet</h1>…</header>
  <section class="pattern-card" data-pattern="Sliding Window">
    <h3>Sliding Window</h3>
    <div class="pc-block" data-pc="when">When to use — …</div>
    <div class="pc-block" data-pc="recognize">How to recognize — …</div>
    <div class="pc-block" data-pc="core">Core idea — …</div>
    <div class="pc-block" data-pc="template">General template in Java
      <pre class="code-block" data-lang="java"><code>…template thật, chạy được…</code></pre>
    </div>
    <div class="pc-block" data-pc="complexity">Time Complexity — …</div>
    <div class="pc-block" data-pc="mistakes">Common mistakes — …</div>
    <div class="pc-block" data-pc="problems">Representative problems —
      <a href="<folder>/<page>.html#lesson-XXX">Title</a>  <!-- href tính theo §1 công thức trang -->
    </div>
  </section>
  ×17 …
</div>
```

Mỗi pattern-card phải đủ 7 `data-pc`. Đại diện bài chọn từ problems.json (2–4 bài/topic liên quan), href đúng công thức trang (§1).

---

## 11. Visual widget (tùy chọn) — `assets/js/visualization.js`

Minh họa **ưu tiên SVG/HTML tĩnh** nhúng thẳng trong fragment (được SPEC §2.3 cho phép).
Ngoài ra được dùng 4 widget động sau (app tự render khi gặp `data-viz`):

```html
<div class="viz" data-viz="array"
     data-values="2,7,11,15"
     data-cursors="i:0;j:3"
     data-highlight="0,3"
     data-caption="Mảng và vị trí 2 con trỏ"></div>

<div class="viz" data-viz="window"
     data-values="1,3,2,5,8,7"
     data-left="0" data-right="2"
     data-caption="Sliding Window [left..right]"></div>

<div class="viz" data-viz="search"
     data-values="1,3,5,7,9,11"
     data-lo="0" data-hi="5" data-mid="2"
     data-caption="Không gian tìm kiếm Binary Search"></div>

<div class="viz" data-viz="stack"
     data-values="c,b,a"
     data-caption="Stack — top ở bên phải"></div>
```

Quy tắc: `data-values` phân cách bằng dấu phẩy; `data-cursors` dạng `tên:vị-trí` cách nhau `;`.
Widget không đủ diễn tả → dùng SVG tĩnh. Fragment vẫn phải hợp lệ khi mở file:// (không JS ngoài app bundle).

## 12. Tra cứu nhanh cho agent

```bash
python3 tools/list_problems.py                  # TSV 250 bài (có cột href)
python3 tools/list_problems.py --topic trees    # 1 topic
python3 tools/validate.py --only 42             # kiểm 1 fragment
python3 tools/extract_java.py --only 42         # compile+run Java của 1 fragment
python3 tools/assemble.py --allow-partial       # ghép trang
```
