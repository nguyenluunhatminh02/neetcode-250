# NeetCode 250 — Verification Report

**Generated:** 2026-12-21
**Output:** `/home/kronosss2002/Desktop/AIBook/neetcode-250/data/problems.json`

## Sources fetched (URLs + date)

| # | Source | URL | Fetched |
|---|--------|-----|---------|
| 1 | NeetCode practice page (HTML) | `https://neetcode.io/practice` | 2026-12-21 |
| 2 | NeetCode official JS bundle (primary data) | `https://neetcode.io/main.72be6010a488009b.js` (1,616,561 bytes) | 2026-12-21 |
| 3 | NeetCode rendered page (live DOM via Playwright) | `https://neetcode.io/practice/practice/neetcode250` | 2026-12-21 |
| 4 | LeetCode problem pages (browser spot-checks) | `https://leetcode.com/problems/<slug>/` | 2026-12-21 |
| 5 | GitHub repo search (mirror discovery, cross-check only) | `https://api.github.com/search/repositories?q=neetcode+250` | 2026-12-21 |

Note: LeetCode's unauthenticated API (`https://leetcode.com/api/problems/all/`) returned HTTP 403 (Cloudflare challenge) to `curl`, and GitHub's REST API was rate-limited (0 remaining) during this session; neither was usable as a full-list cross-check. Raw `raw.githubusercontent.com` fetches worked (README of `AseemBaranwal/Neetcode-250-DSA` confirmed it mirrors the neetcode.io list) but no machine-readable mirror list was found, so the second full cross-check was done against the live rendered page instead.

## Method

1. Fetched `https://neetcode.io/practice`, extracted the JS bundle path (`main.72be6010a488009b.js`) from the HTML.
2. Downloaded the bundle and located the embedded problem array `A=[{problem:"...",pattern:"...",link:"...",difficulty:"...",code:"...",neetcode250:!0,...}, ...]` (620 problem objects total, 250 flagged `neetcode250:!0`).
3. Parsed all flagged objects; extracted title, topic (`pattern`), LeetCode slug (`link`), difficulty, and LeetCode number (from the `code` field, e.g. `0001-two-sum` → 1; 2 entries had unpadded codes `860-...`, `135-...`, handled by a non-fixed-width regex).
4. Ordered topics per the task-specified 18-topic order and assigned `globalIndex` 1..250, `topicIndex` 1..18, `indexInTopic` 1..N within each topic. Within-topic problem order is the order used by neetcode.io itself (confirmed against the rendered page).
5. Cross-verified against the live rendered page: expanded all 18 accordion sections with Playwright and extracted every problem row (internal NeetCode link + LeetCode anchor) — see cross-check results below.
6. Spot-checked LeetCode URLs in a real browser (see below).

## Cross-check #1: rendered page vs parsed bundle

Programmatic comparison of the Playwright DOM extraction against the parsed bundle data:

- **250/250 titles match**, in the **same per-topic order** — 0 mismatches.
- **250/250 LeetCode URLs match** exactly (the site's own `leetcode.com` anchors) — 0 mismatches.
- Per-topic counts match the sidebar counters shown on the page (e.g. Arrays & Hashing 0/22, Trees 0/23, Easy 0/60 / Medium 0/155 / Hard 0/35, total 0/250).

## Cross-check #2: LeetCode URL spot-checks (browser)

Direct `curl` to LeetCode returned **403** for all URLs (bot protection), so spot-checks were done with a real browser (Playwright, same-origin `fetch` from leetcode.com). A control probe confirmed LeetCode returns **404 "Page Not Found - LeetCode"** for a bogus slug (`this-slug-should-not-exist-xyz987`), so HTTP 200 responses are meaningful.

**14 spot-checked (mix of Easy/Medium/Hard; first/middle/last of several topics; global first/mid/last) — all returned HTTP 200 with the expected page title:**

| globalIndex | Difficulty | Title | URL | Result |
|---|---|---|---|---|
| 1 | Easy | Concatenation of Array | https://leetcode.com/problems/concatenation-of-array/ | 200 + title OK (first/Arrays & Hashing, global first) |
| 23 | Easy | Reverse String | https://leetcode.com/problems/reverse-string/ | 200 + title OK (first/Two Pointers) |
| 45 | Easy | Baseball Game | https://leetcode.com/problems/baseball-game/ | 200 + title OK (first/Stack) |
| 66 | Medium | Find Minimum in Rotated Sorted Array | https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/ | 200 + title OK (mid/Binary Search) |
| 80 | Medium | Find the Duplicate Number | https://leetcode.com/problems/find-the-duplicate-number/ | 200 + title OK (mid/Linked List) |
| 87 | Easy | Binary Tree Inorder Traversal | https://leetcode.com/problems/binary-tree-inorder-traversal/ | 200 + title OK (first/Trees) |
| 118 | Medium | Generate Parentheses | https://leetcode.com/problems/generate-parentheses/ | 200 + title OK (mid/Backtracking) |
| 125 | Hard | N-Queens II | https://leetcode.com/problems/n-queens-ii/ | 200 + title OK (global mid) |
| 142 | Hard | IPO | https://leetcode.com/problems/ipo/ | 200 + title OK (last/Heap / Priority Queue) |
| 143 | Easy | Island Perimeter | https://leetcode.com/problems/island-perimeter/ | 200 + title OK (first/Graphs) |
| 174 | Easy | Climbing Stairs | https://leetcode.com/problems/climbing-stairs/ | 200 + title OK (first/1-D DP) |
| 214 | Medium | Gas Station | https://leetcode.com/problems/gas-station/ | 200 + title OK (mid/Greedy) |
| 227 | Hard | Minimum Interval to Include Each Query | https://leetcode.com/problems/minimum-interval-to-include-each-query/ | 200 + title OK (last/Intervals) |
| 250 | Medium | Minimum Array End | https://leetcode.com/problems/minimum-array-end/ | 200 + title OK (last/Bit Manipulation, global last) |

Additionally, all 14 URLs returned HTTP 200 in an earlier bulk `fetch` pass, and `https://leetcode.com/problems/two-sum/` was loaded by full navigation (title: "Two Sum - LeetCode").

## Per-topic counts

| # | Topic | topicSlug | Count |
|---|-------|-----------|-------|
| 1 | Arrays & Hashing | arrays-and-hashing | 22 |
| 2 | Two Pointers | two-pointers | 13 |
| 3 | Sliding Window | sliding-window | 9 |
| 4 | Stack | stack | 14 |
| 5 | Binary Search | binary-search | 14 |
| 6 | Linked List | linked-list | 14 |
| 7 | Trees | trees | 23 |
| 8 | Backtracking | backtracking | 17 |
| 9 | Tries | tries | 4 |
| 10 | Heap / Priority Queue | heap-priority-queue | 12 |
| 11 | Graphs | graphs | 21 |
| 12 | Advanced Graphs | advanced-graphs | 10 |
| 13 | 1-D Dynamic Programming | 1d-dynamic-programming | 17 |
| 14 | 2-D Dynamic Programming | 2d-dynamic-programming | 16 |
| 15 | Greedy | greedy | 14 |
| 16 | Intervals | intervals | 7 |
| 17 | Math & Geometry | math-and-geometry | 13 |
| 18 | Bit Manipulation | bit-manipulation | 10 |
| | **Total** | | **250** |

**Per-difficulty:** Easy 60 · Medium 155 · Hard 35 (total 250).

## Validation results (all PASS)

- Exactly 250 entries; `globalIndex` 1..250 unique and contiguous
- No duplicate `(title, leetcodeNumber)` pairs; no duplicate titles
- Topic counts sum to 250; per-topic counts match entry counts
- Every entry has `title`, `difficulty`, `topicSlug`, `url`
- `difficulty` values only Easy / Medium / Hard
- 18 topics present in the task-specified order; `topicIndex` and `indexInTopic` consistent
- All 250 entries have a LeetCode URL and a non-null integer `leetcodeNumber`

## Topic-order discrepancy (documented, not a gap)

The task specified topic order differs from the order currently rendered by neetcode.io in three places:

| Position | Task order (used in output) | neetcode.io rendered order |
|---|---|---|
| 4–6 | Stack, Binary Search, Linked List | Binary Search, Linked List, Stack |
| 8–9 | Backtracking, Tries | Tries, Backtracking |
| 17–18 | Math & Geometry, Bit Manipulation | Bit Manipulation, Math & Geometry |

The output follows the **task-specified order** as required. Within-topic problem order is identical to neetcode.io's (verified item-by-item). The bundle's own category array also matches the site's rendered order, confirming the discrepancy is only about which ordering convention was requested.

## Unverified / gapped entries

**None.** All 250 entries were parsed from the official neetcode.io bundle, fully cross-checked against the live rendered page (titles, order, and LeetCode URLs — 0 mismatches), and 14 URLs were additionally spot-checked directly against LeetCode with matching page titles. No `gaps` array is needed.

Minor caveats (do not affect completeness):

- LeetCode numbers come from neetcode.io's `code` field (zero-padded `NNNN-slug`), not from LeetCode's own API (which was Cloudflare-blocked during this session). They were spot-validated implicitly by the URL/title spot-checks but not machine-verified against LeetCode's ID for all 250.
- 4 problems in the full list use premium LeetCode links or slightly different site slugs; none of these affect the 250 flagged entries' `link` fields — all 250 have standard `https://leetcode.com/problems/<slug>/` URLs.
