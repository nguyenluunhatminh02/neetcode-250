export const meta = {
  name: 'nc250-review-shard',
  description: 'Review đối kháng NeetCode 250 theo shard (args: from, to, platform) — soát lại và sửa tại chỗ',
  phases: [
    { title: 'Review', detail: '1 agent/bài: tự suy lại lời giải, soát quiz/dry-run/Bản quyền, fix' },
    { title: 'Repair', detail: 'sửa phần reviewer không tự xử lý được' },
    { title: 'Platform', detail: 'review trang chủ/cheatsheet/topic/tools/UI (chỉ shard có platform: true)' },
  ],
}

const ROOT = '/home/kronosss2002/Desktop/AIBook/neetcode-250'
const FROM = (args && args.from) || 1
const TO = (args && args.to) || 250
const PLATFORM = !!(args && args.platform)
// args.gids: mảng GID cụ thể (backfill) — nếu có thì bỏ qua from/to
const GIDS = (args && Array.isArray(args.gids) && args.gids.length)
  ? args.gids.slice().sort((a, b) => a - b)
  : Array.from({ length: TO - FROM + 1 }, (_, i) => FROM + i)
const SHARD_LABEL = (args && Array.isArray(args.gids) && args.gids.length)
  ? 'backfill(' + GIDS.length + ' bài: ' + GIDS[0] + '…' + GIDS[GIDS.length - 1] + ')'
  : FROM + '-' + TO

const COMMON = 'Bạn là Senior Algorithm Reviewer cho dự án "NeetCode 250 – Interactive Algorithm Learning Platform".\n' +
  'ROOT = ' + ROOT + ' — chỉ làm việc trong thư mục này.\n\n' +
  'BẮT BUỘC ĐỌC TRƯỚC bằng Read tool:\n' +
  '1. ROOT/data/SPEC.md — hợp đồng nội dung (§2 cấu trúc fragment, §0 nguyên tắc giảng dạy).\n' +
  '2. Fragment bài được giao (đường dẫn bên dưới).\n' +
  '3. Metadata: jq trên ROOT/data/problems.json (lệnh bên dưới).\n\n' +
  'Quy tắc:\n' +
  '- Sửa tại chỗ bằng Edit khi phát hiện vấn đề; KHÔNG viết lại cả bài nếu chưa thực sự cần (giữ cấu trúc SPEC).\n' +
  '- Sau MỌI sửa: chạy lại tool kiểm tra (bên dưới) — cả 2 phải PASS trước khi báo cáo.\n' +
  '- KHÔNG sửa SPEC.md, problems.json, tools/, fragment của bài khác.\n' +
  '- Tiếng Việt có dấu; thuật ngữ Anh giữ theo SPEC §0.\n' +
  '- Trả JSON đúng schema — KHÔNG bỏ qua StructuredOutput.'

const R = {
  type: 'object',
  properties: {
    gi: { type: 'number' },
    verdict: { type: 'string', enum: ['ok', 'fixed', 'issues'] },
    fixed: { type: 'number', description: 'số vấn đề đã sửa' },
    remaining: { type: 'array', items: { type: 'string' }, description: 'vấn đề chưa sửa được' },
    notes: { type: 'string', description: '1-2 câu đánh giá chất lượng bài' },
  },
  required: ['gi', 'verdict', 'fixed', 'remaining', 'notes'],
}

function jqCmd(gi) {
  return "jq -r '.problems[] | select(.globalIndex==" + gi + ") | {title, leetcodeNumber, difficulty, topicSlug, indexInTopic, url}' data/problems.json"
}

function reviewPrompt(gi) {
  const p3 = String(gi).padStart(3, '0')
  return COMMON + '\n\n' +
    'NHIỆM VỤ: Review đối kháng bài globalIndex=' + gi + '. Mục tiêu: tìm mọi sai sót về TÍNH ĐÚNG và CHẤT LƯỢNG GIẢNG DẠY, sửa tại chỗ.\n\n' +
    'BƯỚC 1 — Chuẩn bị:\n' +
    '- Chạy: ' + jqCmd(gi) + '\n' +
    '- Đọc fragment: fragments/<topicSlug>/' + p3 + '.html (lấy topicSlug từ jq).\n' +
    '- Đọc SPEC.md.\n\n' +
    'BƯỚC 2 — TỰ GIẢI LẠI TỪ ĐẦU (quan trọng nhất, làm TRƯỚC khi đọc lời giải trong fragment):\n' +
    '- Từ metadata + hiểu biết của bạn về problem này, tự suy ra cách giải tối ưu và edge cases.\n' +
    '- Rồi so với fragment: optimized solution trong fragment có KHỚP cách bạn suy không? Sai khác nào quan trọng?\n' +
    '- (Nếu không chắc chắn về đề bài/signature: được phép WebSearch/WebFetch để đối chiếu LeetCode — dùng ToolSearch để nạp tool.)\n\n' +
    'BƯỚC 3 — RÀ SOÁT CHI TIẾT (sửa ngay bằng Edit khi sai):\n' +
    '1. Tính đúng: optimized KHỚP independent derivation của bạn? Brute force đúng (chỉ chậm)? Sai → sửa code + mọi chỗ liên quan (dry run, proof, quiz liên quan).\n' +
    '2. Big-O: từng claim có khớp code thật không (ví dụ code lồng vòng là O(n²) chứ không phải O(n))? Có giải thích lý do không?\n' +
    '3. Dry run: tự tính lại TỪNG bước — trạng thái/output phải khớp chính xác.\n' +
    '4. Quiz: tự tính đáp án TỪNG câu; data-answer hoặc explain sai → sửa. Đúng hết thì bỏ qua.\n' +
    '5. Proof: invariant/induction/greedy có thực chứng minh được claim không?\n' +
    '6. Signature: class Solution khớp chuẩn LeetCode (tên method, tham số, kiểu trả về) — đối chiếu với url/metadata, dùng web nếu cần.\n' +
    '7. Testing: cases có đụng các nhánh logic khác nhau không (ít nhất normal + edge)? Harness có assert THẬT không?\n' +
    '8. Tiếng Việt: dấu đủ, tự nhiên, KHÔNG sáo rỗng/chung chung, KHÔNG đoạn tiếng Anh nguyên văn đề bài (bản quyền → viết lại lời mình), KHÔNG dịch máy cứng.\n' +
    '9. Pedagogy: section E (Find the Optimization) có thực sự BRIDGE từ brute sang optimized không (cấm nhảy cóc)? Hint1 có lộ đáp án? Các section có mâu thuẫn nhau không?\n' +
    '10. Nhất quán: attribute khớp problems.json; data-estimated-min hợp lý (Easy 20–40, Medium 40–70, Hard 60–100 phút); data-pattern có phù hợp bài không?\n\n' +
    'BƯỚC 4 — KIỂM TRA BẮT BUỘC (cả 2 phải PASS):\n' +
    '- python3 tools/validate.py --only ' + gi + '\n' +
    '- python3 tools/extract_java.py --only ' + gi + '\n\n' +
    'Chính sách sửa: tối thiểu nhưng đủ — bài tốt thì không đụng; lỗi lớn (solution sai) thì sửa đúng phần hỏng, không viết lại toàn bài trừ khi bắt buộc.\n' +
    'Trả schema R: gi, verdict = ok (không sửa gì) | fixed (đã sửa, tools PASS) | issues (còn remaining), fixed (số lỗi đã sửa), remaining, notes (1–2 câu chất lượng bài).'
}

function repairPrompt(gi, remaining) {
  const p3 = String(gi).padStart(3, '0')
  return COMMON + '\n\n' +
    'TASK: Sửa dứt điểm bài globalIndex=' + gi + ' (fragment: fragments/<topicSlug>/' + p3 + '.html, topicSlug lấy bằng: ' + jqCmd(gi) + ').\n' +
    'Vấn đề reviewer trước không xử lý được:\n' + JSON.stringify(remaining, null, 1) + '\n\n' +
    '- Fragment thiếu → viết mới theo SPEC.md + data/EXAMPLE_FRAGMENT.html.\n' +
    '- Còn lại → sửa từng lỗi bằng Edit.\n' +
    '- BẮT BUỘC: validate --only ' + gi + ' PASS && extract_java --only ' + gi + ' PASS.\n' +
    'Trả schema R.'
}

// ------------------------------------------------------------------ REVIEW
phase('Review')
log('Shard review ' + SHARD_LABEL + (PLATFORM ? ' (+platform)' : ''))

const results = await pipeline(
  GIDS,
  gi => agent(reviewPrompt(gi), { label: 'review ' + gi, phase: 'Review', schema: R }),
  (r, gi) => {
    if (r && Array.isArray(r.remaining) && r.remaining.length > 0) {
      return agent(repairPrompt(gi, r.remaining), { label: 'fix ' + gi, phase: 'Repair', schema: R })
        .then(x => Object.assign({}, r, { repair: x }))
    }
    return r
  },
)

const done = results.filter(Boolean)
const verdicts = { ok: 0, fixed: 0, issues: 0 }
for (const r of done) {
  if (verdicts[r.verdict] !== undefined) verdicts[r.verdict]++
}
const missing = GIDS.length - done.length
const stillBad = done.filter(r => r.verdict === 'issues' || (r.repair && r.repair.remaining && r.repair.remaining.length))
const remainingList = stillBad.flatMap(r => (r.repair && r.repair.remaining ? r.repair.remaining : r.remaining).map(x => 'gi=' + r.gi + ': ' + x))
log('Review ' + SHARD_LABEL + ': ok=' + verdicts.ok + ' fixed=' + verdicts.fixed + ' issues=' + verdicts.issues + ' missing=' + missing + ' còn lại=' + remainingList.length)

// ------------------------------------------------------------------ PLATFORM
let platform = null
if (PLATFORM) {
  phase('Platform')

  const PLAT_R = {
    type: 'object',
    properties: {
      area: { type: 'string' },
      verdict: { type: 'string', enum: ['ok', 'fixed', 'issues'] },
      fixed: { type: 'number' },
      remaining: { type: 'array', items: { type: 'string' } },
      summary: { type: 'string' },
    },
    required: ['area', 'verdict', 'fixed', 'remaining', 'summary'],
  }

  const cheatsheetReview = COMMON + '\n\n' +
    'NHIỆM VỤ (Platform — Cheatsheet & Trang chủ & README):\n' +
    '1. Đọc fragments/_root/cheatsheet.html — rà từng 17 pattern-card:\n' +
    '   - Đủ 7 data-pc; nội dung When/Recognize/Core/Complexity/Mistakes có CHÍNH XÁC và cụ thể không (sửa nếu sáo rỗng/sai).\n' +
    '   - Template Java trong mỗi card: trích ra (tạo file tạm trong build/), biên dịch javac --release 17 — SAI thì sửa template cho chạy được.\n' +
    '   - Representative problems: href có khớp cột href của python3 tools/list_problems.py không (sai → sửa).\n' +
    '2. Đọc fragments/_root/home.html — số liệu tĩnh phải khớp problems.json (250/60/155/35); 7 data-tsec đủ; nội dung 5 Learning Mode chính xác với app.js.\n' +
    '3. Đọc README.md — đối chiếu thực tế (đường dẫn tools, key localStorage nc250-progress-v1, tên file) — chỗ nào sai thực tế thì sửa README.\n' +
    '4. Chạy python3 tools/validate.py --no-lessons (phải PASS).\n' +
    'Trả schema PLAT_R (area: "cheatsheet-home-readme").'

  const topicReview = COMMON + '\n\n' +
    'NHIỆM VỤ (Platform — 18 Topic Guide):\n' +
    'Đọc lần lượt fragments/_topic/*.html (18 file). Với mỗi file kiểm tra:\n' +
    '1. Đủ 12 data-tsec (hero what why prereq ds patterns signals mistakes links list roadmap diagram) — thiếu thì sửa.\n' +
    '2. ul[data-lesson-list] đúng slug, RỖNG (app.js điền) — có bài viết tay vào thì bỏ.\n' +
    '3. Có SVG diagram tự vẽ + caption.\n' +
    '4. Roadmap gán level khớp difficulty thật (jq đối chiếu problems.json).\n' +
    '5. Chất lượng tiếng Việt: đủ sâu (≥4000 ký tự), có ví dụ tên bài thật, không sáo rỗng — chỗ nào quá nông thì bổ sung.\n' +
    '6. Không thẻ html/head/body; link internal hợp lệ.\n' +
    'Sau khi sửa: chạy python3 tools/assemble.py --allow-partial rồi python3 tools/validate.py --no-lessons (phải PASS).\n' +
    'Trả schema PLAT_R (area: "topic-guides").'

  const infraReview = COMMON + '\n\n' +
    'NHIỆM VỤ (Platform — Infrastructure & Tính toàn vẹn):\n' +
    '1. python3 tools/validate.py (FULL, có lessons) — phải PASS; nếu fail do fragment thì sửa fragment bằng Edit (đây là ngoại lệ được phép sửa fragment ở shard khác — chỉ sửa lỗi cụ thể, không cải biên).\n' +
    '2. Offline/file://: grep assets/js/*.js và *.html tìm fetch(, type="module", http://, https://cdn — PHẢI không có (link https://leetcode.com trong content thì OK, chỉ cấm load tài nguyên mạng). Sai → sửa.\n' +
    '3. Link toàn bộ55 trang HTML: viết script python ngắn quét mọi href nội bộ (không http/#) — file đích phải tồn tại; sai → sửa (thường do assemble/fragment). Sau khi sửa fragment thì chạy lại assemble.\n' +
    '4. Đếm nhận dạng: 250 article.lesson, mỗi trang ≤10 bài, đúng 18 folder, 17 pattern-card — khớp thì ghi nhận.\n' +
    '5. progress.json parse được; data.js chứa 250 problems.\n' +
    'Trả schema PLAT_R (area: "infra-links").'

  const uiReview = COMMON + '\n\n' +
    'NHIỆM VỤ (Platform — UI smoke test):\n' +
    'Playwright MCP bị chặn file:// nên:\n' +
    '1. Bash: cd ' + ROOT + ' && (python3 -m http.server 8643 --bind 127.0.0.1 >/tmp/nc250-ui.log 2>&1 &) && sleep 1\n' +
    '2. Dùng ToolSearch nạp mcp playwright tools (browser_navigate, browser_evaluate, browser_click, browser_console_messages, browser_snapshot).\n' +
    '3. Test: mở http://127.0.0.1:8643/index.html → console không có lỗi (bỏ qua favicon 404); 18 topic cards; mở 01-arrays-and-hashing/01-10.html → 10 article, mode bar có; bấm Think First → body[data-mode]=think, section brute ẩn; bấm Reveal Brute Force → hiện; bấm 1 option quiz → hiện explain; bấm theme toggle → data-theme đổi; localStorage có key nc250-progress-v1.\n' +
    '4. LỖI JS/TÌNH NĂNG SAI → sửa assets/js/*.js rồi test lại.\n' +
    '5. Dọn dẹp: pkill -f "http.server 8643".\n' +
    'Nếu MCP playwright không dùng được → ghi rõ trong remaining, chuyển sang kiểm bằng grep/code đọc.\n' +
    'Trả schema PLAT_R (area: "ui-smoke").'

  const platResults = await parallel([
    () => agent(cheatsheetReview, { label: 'plat: cheatsheet+home+readme', phase: 'Platform', schema: PLAT_R }),
    () => agent(topicReview, { label: 'plat: 18 topic guides', phase: 'Platform', schema: PLAT_R }),
    () => agent(infraReview, { label: 'plat: infra+links', phase: 'Platform', schema: PLAT_R }),
    () => agent(uiReview, { label: 'plat: ui smoke', phase: 'Platform', schema: PLAT_R }),
  ])
  platform = platResults.filter(Boolean)
  log('Platform review xong: ' + platform.length + '/4')
}

return {
  shard: SHARD_LABEL,
  reviewed: done.length,
  missing,
  verdicts,
  remainingCount: remainingList.length,
  remaining: remainingList.slice(0, 40),
  qualityNotes: done.slice(0, 5).map(r => 'gi=' + r.gi + ': ' + (r.notes || '')),
  platform: platform ? platform.map(p => ({ area: p.area, verdict: p.verdict, fixed: p.fixed, remaining: (p.remaining || []).slice(0, 10), summary: p.summary })) : null,
}
