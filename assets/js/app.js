/* =============================================================================
   NeetCode 250 — app.js
   -----------------------------------------------------------------------------
   Runtime chính (SPEC §4): theme, 5 learning modes, reveal Think First,
   TOC, collapsible, copy code, highlight Java, quiz, flashcard,
   complete/bookmark, prev/next, site progress, home stats + topic cards,
   lesson list, reading progress, setLast.
   Classic script (KHÔNG module/fetch/import) — chạy được bằng double-click
   file://. Mọi hàm thiếu element đều im lặng (không throw); thiếu
   window.NC250 hoặc window.NC250Progress → fail-safe im lặng.
   ========================================================================== */
(function () {
  'use strict';

  /* ==========================================================================
     0. Tiện ích & fail-safe
     ========================================================================== */

  function hasData() {
    return !!(window.NC250 && Array.isArray(window.NC250.problems));
  }

  function hasProgress() {
    return !!(window.NC250Progress && typeof window.NC250Progress.get === 'function');
  }

  /* Đọc API progress; thiếu → null (caller tự bỏ qua). */
  function P() {
    return hasProgress() ? window.NC250Progress : null;
  }

  function problems() {
    return hasData() ? window.NC250.problems : [];
  }

  function topics() {
    return (window.NC250 && Array.isArray(window.NC250.topics)) ? window.NC250.topics : [];
  }

  function problemByGi(gi) {
    var list = problems();
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].globalIndex) === Number(gi)) return list[i];
    }
    return null;
  }

  function pad3(n) {
    var s = String(n);
    while (s.length < 3) s = '0' + s;
    return s;
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function qs(sel, root) {
    try {
      return (root || document).querySelector(sel);
    } catch (e) {
      return null;
    }
  }

  function qsa(sel, root) {
    try {
      return Array.prototype.slice.call((root || document).querySelectorAll(sel));
    } catch (e) {
      return [];
    }
  }

  function closestArticle(el) {
    if (!el || !el.closest) return null;
    try { return el.closest('article.lesson'); } catch (e) { return null; }
  }

  function currentTopicSlug() {
    var b = document.body;
    if (!b || !b.dataset) return '';
    return b.dataset.topic || '';
  }

  function currentPageKind() {
    var b = document.body;
    if (!b || !b.dataset) return '';
    return b.dataset.page || '';
  }

  /* --------------------------------------------------------------------------
     Tính href bài học theo vị trí trang hiện tại (SPEC §1):
     - Trang trong topic folder (body[data-topic] có slug):
         + cùng folder → chỉ "{page}.html#lesson-XXX"
         + khác folder → "../{folder}/{page}.html#lesson-XXX"
     - Trang ở root (home/cheatsheet): "{folder}/{page}.html#lesson-XXX"
     -------------------------------------------------------------------------- */
  function lessonHref(p) {
    if (!p) return '#';
    var topic = currentTopicSlug();
    var anchor = '#' + (p.lessonId || ('lesson-' + pad3(p.globalIndex)));
    if (!topic) {
      return (p.folder ? p.folder + '/' : '') + p.page + anchor;
    }
    if (p.topicSlug === topic) {
      return p.page + anchor;
    }
    return '../' + (p.folder ? p.folder + '/' : '') + p.page + anchor;
  }

  /* ==========================================================================
     1. THEME — áp state.theme, nút [data-theme-toggle]
     ========================================================================== */

  function applyTheme(theme) {
    var root = document.documentElement;
    if (!root || !root.dataset) return;
    root.dataset.theme = theme === 'light' ? 'light' : 'dark';
  }

  function initTheme() {
    var prog = P();
    var theme = 'dark';
    if (prog) {
      try { theme = prog.getTheme() || 'dark'; } catch (e) { theme = 'dark'; }
    }
    applyTheme(theme);

    var btn = qs('[data-theme-toggle]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var root = document.documentElement;
      var cur = (root && root.dataset && root.dataset.theme === 'light') ? 'light' : 'dark';
      var next = cur === 'light' ? 'dark' : 'light';
      applyTheme(next);
      var p = P();
      if (p) { try { p.setTheme(next); } catch (e) { /* bỏ qua */ } }
    });
  }

  /* ==========================================================================
     2. MODE BAR — trang lesson: 5 nút Learn / Think First / …
     ========================================================================== */

  var MODE_LABELS = [
    { key: 'learn', label: 'Learn' },
    { key: 'think', label: 'Think First' },
    { key: 'practice', label: 'Coding Practice' },
    { key: 'revision', label: 'Revision' },
    { key: 'quiz', label: 'Quiz' }
  ];

  function validMode(m) {
    for (var i = 0; i < MODE_LABELS.length; i++) {
      if (MODE_LABELS[i].key === m) return m;
    }
    return 'learn';
  }

  function setModeOnBody(mode) {
    mode = validMode(mode);
    if (document.body) document.body.dataset.mode = mode;

    var btns = qsa('.mode-bar .mode-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-mode') === mode;
      btns[i].classList.toggle('is-active', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    applyVisibility();
    return mode;
  }

  function initModeBar() {
    var main = qs('main') || document.body;
    if (!main) return;
    if (currentPageKind() !== 'lesson') return;

    var bar = document.createElement('nav');
    bar.className = 'mode-bar';
    bar.setAttribute('aria-label', 'Learning mode');

    for (var i = 0; i < MODE_LABELS.length; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mode-btn';
      b.setAttribute('data-mode', MODE_LABELS[i].key);
      b.setAttribute('aria-pressed', 'false');
      b.textContent = MODE_LABELS[i].label;
      bar.appendChild(b);
    }

    /* Làm phần tử đầu tiên của <main> (SPEC yêu cầu). */
    main.insertBefore(bar, main.firstChild);

    bar.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.getAttribute) return;
      var m = t.getAttribute('data-mode');
      if (!m) return;
      setModeOnBody(m);
      var prog = P();
      if (prog) { try { prog.setMode(m); } catch (e) { /* bỏ qua */ } }
    });

    /* Khôi phục mode đã lưu. */
    var prog = P();
    var mode = 'learn';
    if (prog) { try { mode = prog.getMode() || 'learn'; } catch (e) { mode = 'learn'; } }
    setModeOnBody(mode);
  }

  /* ==========================================================================
     3. VISIBILITY THEO MODE
        - Mọi element [data-modes]: hiện nếu modes.includes(currentMode)
          HOẶC (mode=think && có token "reveal-X" khớp revealedKeys của
          article CHỨA element đó).
        - mode=learn: hiện toàn bộ.
        - Áp lại sau mỗi lần đổi mode / đổi reveal.
        - Ghi CHỦNG inline display để thắng CSS ẩn trong style.css
          (CSS ẩn theo token mode; khi JS muốn hiện mà CSS ẩn → phải ép).
     ========================================================================== */

  function currentMode() {
    var b = document.body;
    if (!b || !b.dataset || !b.dataset.mode) return 'learn';
    return validMode(b.dataset.mode);
  }

  /* revealedKeys của article chứa el (mỗi article có data-revealed riêng;
     trang lesson có tới 10 article). Không có article → []. */
  function keysFor(el) {
    var art = closestArticle(el);
    if (!art || !art.dataset) return [];
    return String(art.dataset.revealed || '').split(/\s+/).filter(Boolean);
  }

  /* Display "tự nhiên" của element khi CSS đang ẩn nó: clone KHÔNG có
     data-modes (tránh rule ẩn theo mode) rồi đọc getComputedStyle. */
  function naturalDisplay(el) {
    try {
      var c = el.cloneNode(false);
      c.removeAttribute('data-modes');
      c.removeAttribute('id');
      c.style.display = '';
      document.body.appendChild(c);
      var nd = window.getComputedStyle(c).display;
      document.body.removeChild(c);
      if (nd && nd !== 'none') return nd;
    } catch (e) { /* rơi xuống fallback */ }
    if (el.classList &&
        (el.classList.contains('think-panel') ||
         el.classList.contains('lesson-actions'))) {
      return 'flex';
    }
    return 'block';
  }

  function applyOne(el, visible) {
    if (!visible) {
      el.style.display = 'none';
      el.setAttribute('aria-hidden', 'true');
      return;
    }
    /* Để CSS tự quyết nếu CSS đã hiện. */
    el.style.display = '';
    el.setAttribute('aria-hidden', 'false');
    var d = '';
    try { d = window.getComputedStyle(el).display; } catch (e) { d = ''; }
    if (d === 'none') {
      /* CSS ẩn dù JS muốn hiện (vd. reveal-brute trong think) → ép inline. */
      el.style.display = naturalDisplay(el);
    }
  }

  function applyVisibility() {
    var mode = currentMode();
    var els = qsa('[data-modes]');

    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var modes = String(el.getAttribute('data-modes') || '').split(/\s+/).filter(Boolean);
      var visible;

      if (mode === 'learn') {
        visible = true;
      } else if (modes.indexOf(mode) !== -1) {
        visible = true;
      } else if (mode === 'think') {
        visible = false;
        var keys = keysFor(el);
        for (var j = 0; j < modes.length; j++) {
          var m = modes[j];
          /* "reveal-brute" → key "brute" (slice sau "reveal-" = 7 ký tự). */
          if (m.indexOf('reveal-') === 0 && keys.indexOf(m.slice(7)) !== -1) {
            visible = true;
            break;
          }
        }
      } else {
        visible = false;
      }

      applyOne(el, visible);
    }

    /* .gated-code: trong think mode cần key "code" (SPEC §2.5). */
    var gated = qsa('.gated-code');
    for (var g = 0; g < gated.length; g++) {
      var gKeys = keysFor(gated[g]);
      var show = mode !== 'think' || gKeys.indexOf('code') !== -1;
      applyOne(gated[g], show);
    }

    /* .reveal-block[data-reveal-key] ẩn/hiện theo key (trong think mode). */
    var blocks = qsa('.reveal-block[data-reveal-key]');
    for (var b2 = 0; b2 < blocks.length; b2++) {
      var blk = blocks[b2];
      var bKey = blk.getAttribute('data-reveal-key');
      var bKeys = keysFor(blk);
      var open = mode !== 'think' || bKeys.indexOf(bKey) !== -1;
      blk.classList.toggle('is-open', open);
      if (open) blk.setAttribute('data-open', '1');
      else blk.removeAttribute('data-open');
    }

    syncRevealButtons();
  }

  /* ==========================================================================
     4. THINK PANEL — [data-reveal-toggle="K"] toggle key K trong
        article[data-revealed] của article CHỨA nút; label Show/Hide.
     ========================================================================== */

  function toggleRevealKey(key, art) {
    if (!art) art = qs('article.lesson');
    if (!art || !art.dataset || !key) return;
    var keys = String(art.dataset.revealed || '').split(/\s+/).filter(Boolean);
    var idx = keys.indexOf(key);
    if (idx === -1) keys.push(key);
    else keys.splice(idx, 1);
    art.dataset.revealed = keys.join(' ');
    applyVisibility();
  }

  function labelFor(btn, on) {
    if (!btn.getAttribute('data-label-show')) {
      btn.setAttribute('data-label-show', btn.textContent); /* "Show Hint 1"… */
    }
    var base = btn.getAttribute('data-label-show');
    return on ? ('Hide ' + base.replace(/^Show\s+/i, '')) : base;
  }

  function syncRevealButtons() {
    /* Nút [data-reveal-toggle] (think-panel). */
    var btns = qsa('[data-reveal-toggle]');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      var key = btn.getAttribute('data-reveal-toggle');
      if (!key) continue;
      var on = keysFor(btn).indexOf(key) !== -1;
      btn.classList.toggle('is-open', on);
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      btn.textContent = labelFor(btn, on);
    }

    /* Nút .reveal-btn bên trong .reveal-block[data-reveal-key]. */
    var rbtns = qsa('.reveal-block[data-reveal-key] .reveal-btn');
    for (var r = 0; r < rbtns.length; r++) {
      var rb = rbtns[r];
      var wrap = rb.closest ? rb.closest('.reveal-block[data-reveal-key]') : null;
      var rkey = wrap ? wrap.getAttribute('data-reveal-key') : null;
      if (!rkey) continue;
      var ron = keysFor(rb).indexOf(rkey) !== -1;
      rb.classList.toggle('is-open', ron);
      rb.setAttribute('aria-expanded', ron ? 'true' : 'false');
      rb.textContent = labelFor(rb, ron);
    }
  }

  function initReveal() {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.getAttribute) return;

      var key = t.getAttribute('data-reveal-toggle');
      if (key) {
        ev.preventDefault();
        toggleRevealKey(key, closestArticle(t));
        return;
      }

      /* Nút .reveal-btn nằm trong .reveal-block[data-reveal-key]. */
      if (t.classList && t.classList.contains('reveal-btn')) {
        var wrap = t.closest ? t.closest('.reveal-block[data-reveal-key]') : null;
        if (wrap) {
          ev.preventDefault();
          toggleRevealKey(wrap.getAttribute('data-reveal-key'), closestArticle(t));
        }
      }
    });

    applyVisibility(); /* đồng bộ lần đầu */
  }

  /* ==========================================================================
     5. QUIZ — .quiz-option so data-opt với data-answer của .quiz-question
     ========================================================================== */

  function initQuiz() {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.classList || !t.classList.contains('quiz-option')) return;

      var q = t.closest ? t.closest('.quiz-question') : null;
      if (!q) return;
      if (q.classList.contains('is-answered')) return; /* đã trả lời */

      var answer = String(q.getAttribute('data-answer') || '').trim().toUpperCase();
      var opts = qsa('.quiz-option', q);

      for (var i = 0; i < opts.length; i++) {
        var o = opts[i];
        var optVal = String(o.getAttribute('data-opt') || '').trim().toUpperCase();
        o.classList.remove('is-correct', 'is-wrong');
        if (optVal === answer) o.classList.add('is-correct');
        else if (o === t) o.classList.add('is-wrong');
        o.disabled = true; /* disable các nút */
      }

      q.classList.add('is-answered');
      var explain = qs('.quiz-explain', q);
      if (explain) {
        explain.style.display = 'block';
        explain.classList.add('is-open');
      }
    });
  }

  /* ==========================================================================
     6. FLASHCARD — click / Enter (tabindex=0) → toggle .is-flipped
     ========================================================================== */

  function toggleFlashcard(fc) {
    if (!fc) return;
    fc.classList.toggle('is-flipped');
    fc.setAttribute('aria-pressed', fc.classList.contains('is-flipped') ? 'true' : 'false');
  }

  function initFlashcards() {
    var cards = qsa('.flashcard');
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '0');
        if (!card.hasAttribute('role')) card.setAttribute('role', 'button');
        card.setAttribute('aria-pressed', 'false');

        card.addEventListener('click', function (ev) {
          /* Không lật khi bấm link/nút bên trong thẻ. */
          var t = ev.target;
          if (t && t.closest && t.closest('a,button,input,textarea,select')) return;
          toggleFlashcard(card);
        });

        card.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            toggleFlashcard(card);
          }
        });
      })(cards[i]);
    }
  }

  /* ==========================================================================
     7. COPY CODE — nút .copy-btn ("Copy" → "Copied!") + clipboard fallback
        (file:// có thể thiếu navigator.clipboard)
     ========================================================================== */

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text, done) {
    if (typeof navigator !== 'undefined' &&
        navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { done(true); },
        function () { done(fallbackCopy(text)); }
      );
      return;
    }
    done(fallbackCopy(text));
  }

  function initCopyButtons() {
    var blocks = qsa('.code-block');
    for (var i = 0; i < blocks.length; i++) {
      (function (block) {
        if (qs('.copy-btn', block)) return; /* không duplicate */

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'copy-btn';
        btn.textContent = 'Copy';
        btn.setAttribute('aria-label', 'Sao chép đoạn code');

        btn.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          var codeEl = qs('code', block);
          var text = codeEl ? codeEl.textContent : block.textContent;
          copyText(text, function (ok) {
            btn.textContent = ok ? 'Copied!' : 'Copy failed';
            btn.classList.add('copied', 'is-copied');
            window.setTimeout(function () {
              btn.textContent = 'Copy';
              btn.classList.remove('copied', 'is-copied');
            }, 1600);
          });
        });

        block.appendChild(btn);
      })(blocks[i]);
    }
  }

  /* ==========================================================================
     8. HIGHLIGHT JAVA — tokenize textContent → escape TỪNG token → bọc
        span.tok-*. KHÔNG bao giờ đưa text chưa escape vào innerHTML.
     ========================================================================== */

  var JAVA_KEYWORDS = {};
  ('abstract assert boolean break byte case catch char class const continue ' +
    'default do double else enum exports extends final finally float for goto ' +
    'if implements import instanceof int interface long module native new ' +
    'non-sealed open opens package permits private protected provides public ' +
    'record requires return sealed short static strictfp super switch ' +
    'synchronized this throw throws to transient transitive try uses var ' +
    'void volatile while with yield true false null')
    .split(/\s+/).forEach(function (w) { if (w) JAVA_KEYWORDS[w] = true; });

  var JAVA_TYPES = {};
  ('Boolean Byte Character Class Double Float Integer Long Math Object Short ' +
    'String StringBuilder System ArrayList LinkedList HashMap HashSet ' +
    'PriorityQueue Arrays Collections List Map Set Stack Queue Deque ' +
    'Comparator Iterator Stream BigInteger TreeMap LinkedHashSet ' +
    'LinkedHashMap ArrayDeque')
    .split(/\s+/).forEach(function (w) { if (w) JAVA_TYPES[w] = true; });

  /* Đưa chuỗi '…'/"…" và comment // … / block comment ra placeholder, để
     tokenize không highlight nhầm keyword nằm trong chuỗi/comment. Thêm
     pass @Annotation (bỏ qua khi @ nằm trong identifier như a@b.com). */
  function protectLiterals(src) {
    var lits = [];
    function ph(cls, text) {
      lits.push({ cls: cls, text: text });
      return '\u0000L' + (lits.length - 1) + '\u0000';
    }

    var out = src.replace(
      /(\/\/[^\n]*)|(\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*")|('(?:[^'\\]|\\.)*')/g,
      function (m, lineC, blockC) {
        return ph((lineC || blockC) ? 'com' : 'str', m);
      }
    );

    /* @Annotation — chỉ khi ký tự trước @ không phải word char. */
    out = out.replace(/@\w+/g, function (m, offset) {
      var prev = offset > 0 ? out[offset - 1] : '';
      if (/[\w$]/.test(prev)) return m; /* email a@b.com → giữ nguyên */
      return ph('ann', m);
    });

    return { text: out, lits: lits };
  }

  function highlightToken(tok) {
    if (/^@\w+$/.test(tok)) return '<span class="tok-ann">' + esc(tok) + '</span>';
    if (/^(?:0[xX][0-9a-fA-F_]+|\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?[fFdDlL]?)$/.test(tok)) {
      return '<span class="tok-num">' + esc(tok) + '</span>';
    }
    if (JAVA_KEYWORDS[tok]) return '<span class="tok-kw">' + esc(tok) + '</span>';
    if (JAVA_TYPES[tok]) return '<span class="tok-type">' + esc(tok) + '</span>';
    return esc(tok);
  }

  function highlightJava(text) {
    var p = protectLiterals(text);
    var tokenRe = /(\u0000L\d+\u0000)|([A-Za-z_$][\w$]*)|(\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?[fFdDlL]?)|(\s+|[^\s\w$])/g;
    var out = '';
    var m;
    while ((m = tokenRe.exec(p.text)) !== null) {
      if (m[1]) {
        var idx = parseInt(m[1].replace(/\u0000|\D/g, ''), 10);
        var lit = p.lits[idx];
        if (lit) out += '<span class="tok-' + lit.cls + '">' + esc(lit.text) + '</span>';
        else out += esc(m[1]);
      } else if (m[2]) {
        out += highlightToken(m[2]);
      } else if (m[3]) {
        out += '<span class="tok-num">' + esc(m[3]) + '</span>';
      } else {
        out += esc(m[4]);
      }
    }
    return out;
  }

  function initHighlight() {
    var blocks = qsa('.code-block');
    for (var i = 0; i < blocks.length; i++) {
      var code = qs('code', blocks[i]);
      if (!code) continue;
      var lang = blocks[i].getAttribute('data-lang');
      if (lang && lang.toLowerCase() !== 'java') continue; /* chỉ Java */
      if (code.getAttribute('data-highlighted') === '1') continue;

      var raw = code.textContent; /* text thuần (fragment đã escape sẵn) */
      if (!raw || !raw.trim()) continue;
      try {
        /* highlightJava escape từng token → an toàn với innerHTML. */
        code.innerHTML = highlightJava(raw);
        code.setAttribute('data-highlighted', '1');
      } catch (e) {
        code.textContent = raw; /* không được mất code nếu lỗi highlight */
      }
    }
  }

  /* ==========================================================================
     9. TOC — mỗi [data-toc] liệt kê .lesson-section có h3 của article chứa nó;
        section thiếu id → gán p{globalIndex}-{data-section}
     ========================================================================== */

  function ensureSectionIds(article) {
    if (!article) return;
    var gi = article.getAttribute('data-global-index') || '0';
    var sections = qsa('.lesson-section', article);
    for (var i = 0; i < sections.length; i++) {
      var s = sections[i];
      if (s.id) continue;
      var key = s.getAttribute('data-section') || String(i + 1);
      s.id = 'p' + gi + '-' + key;
    }
  }

  function buildToc(toc) {
    var article = closestArticle(toc);
    if (!article) return;

    ensureSectionIds(article);

    var sections = qsa('.lesson-section', article);
    var items = [];
    for (var i = 0; i < sections.length; i++) {
      var sec = sections[i];
      var h3 = qs('h3.section-title', sec) || qs('h3', sec);
      if (!h3 || !sec.id) continue; /* chỉ section có h3 */
      items.push({ id: sec.id, title: h3.textContent.trim() });
    }

    if (items.length === 0) { toc.style.display = 'none'; return; }

    var html = '<ol class="toc-list">';
    for (var j = 0; j < items.length; j++) {
      html += '<li><a href="#' + esc(items[j].id) + '">' + esc(items[j].title) + '</a></li>';
    }
    html += '</ol>';
    toc.innerHTML = html;

    /* Highlight mục đang xem khi cuộn. */
    var links = qsa('a', toc);
    function syncActive() {
      var best = 0;
      var bestTop = -Infinity;
      for (var k = 0; k < sections.length; k++) {
        var r = sections[k].getBoundingClientRect();
        if (r.top <= 140 && r.top > bestTop) { bestTop = r.top; best = k; }
      }
      for (var l = 0; l < links.length; l++) {
        var on = l === best;
        links[l].classList.toggle('is-active', on);
        if (on) links[l].setAttribute('aria-current', 'true');
        else links[l].removeAttribute('aria-current');
      }
    }
    window.addEventListener('scroll', syncActive, { passive: true });
    syncActive();
  }

  function initToc() {
    /* Gán id cho mọi article trước (dù có TOC hay không). */
    var articles = qsa('article.lesson');
    for (var a = 0; a < articles.length; a++) ensureSectionIds(articles[a]);

    var tocs = qsa('[data-toc]');
    for (var i = 0; i < tocs.length; i++) buildToc(tocs[i]);
  }

  /* ==========================================================================
     10. COLLAPSIBLE — .section-title toggle .is-collapsed trên section cha
     ========================================================================== */

  function initCollapsible() {
    var titles = qsa('.lesson-section > .section-title, .topic-section > .section-title');
    for (var i = 0; i < titles.length; i++) {
      (function (h) {
        if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '0');
        if (!h.hasAttribute('role')) h.setAttribute('role', 'button');
        h.setAttribute('aria-expanded', 'true');

        function flip() {
          var sec = h.closest ? h.closest('.lesson-section, .topic-section') : h.parentElement;
          if (!sec) return;
          var collapsed = sec.classList.toggle('is-collapsed');
          h.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        }
        h.addEventListener('click', flip);
        h.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flip(); }
        });
      })(titles[i]);
    }
  }

  /* ==========================================================================
     11. COMPLETE / BOOKMARK — .btn-complete[data-complete] / .btn-bookmark
         (đọc data-global-index hoặc id="lesson-XXX" → gi)
     ========================================================================== */

  function giFromArticle(article) {
    if (!article) return null;
    var gi = article.getAttribute('data-global-index');
    if (gi) return Number(gi);
    var m = /^lesson-(\d+)$/.exec(article.id || '');
    if (m) return parseInt(m[1], 10);
    return null;
  }

  function syncActionButtons() {
    var prog = P();
    if (!prog) return;
    var articles = qsa('article.lesson');
    for (var i = 0; i < articles.length; i++) {
      var gi = giFromArticle(articles[i]);
      if (gi === null) continue;

      var done, marked;
      try {
        done = prog.isCompleted(gi);
        marked = prog.isBookmarked(gi);
      } catch (e) { continue; }

      var cb = qs('.btn-complete', articles[i]);
      if (cb) {
        cb.classList.toggle('is-done', done);
        cb.setAttribute('aria-pressed', done ? 'true' : 'false');
        cb.textContent = done ? 'Completed' : 'Mark as Completed';
      }
      var bb = qs('.btn-bookmark', articles[i]);
      if (bb) {
        bb.classList.toggle('is-bookmarked', marked);
        bb.setAttribute('aria-pressed', marked ? 'true' : 'false');
        bb.textContent = marked ? 'Bookmarked' : 'Bookmark';
      }
    }
  }

  function initActions() {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var prog = P();
      if (!prog) return;

      var cb = t.closest('.btn-complete[data-complete]');
      if (cb) {
        var giC = giFromArticle(closestArticle(cb));
        if (giC !== null) {
          try { prog.toggleCompleted(giC); } catch (e) { /* bỏ qua */ }
          syncActionButtons();
          renderSiteProgress();
          refreshLessonLists();
          syncReviewBoxes(); /* completed → có/không lịch ôn → dựng/hủy box */
        }
        return;
      }

      var rb = t.closest('.review-btn[data-review]');
      if (rb) {
        var giR = Number(rb.getAttribute('data-gi'));
        var remembered = rb.getAttribute('data-review') === 'remembered';
        if (giR) {
          try { prog.markReviewed(giR, remembered); } catch (e) { /* bỏ qua */ }
          syncReviewBoxes();
        }
        return;
      }

      var bb = t.closest('.btn-bookmark[data-bookmark]');
      if (bb) {
        var giB = giFromArticle(closestArticle(bb));
        if (giB !== null) {
          try { prog.toggleBookmark(giB); } catch (e) { /* bỏ qua */ }
          syncActionButtons();
        }
      }
    });

    syncActionButtons();
    syncReviewBoxes();
  }

  /* ==========================================================================
     12. SITE PROGRESS — [data-site-progress-bar] + [data-site-progress-text]
     ========================================================================== */

  function renderSiteProgress() {
    var prog = P();
    if (!prog) return;
    var st;
    try { st = prog.stats(); } catch (e) { return; }

    var bar = qs('[data-site-progress-bar]');
    if (bar) bar.style.width = st.percent + '%';
    var txt = qs('[data-site-progress-text]');
    if (txt) txt.textContent = st.percent + '%';
  }

  /* ==========================================================================
     13. HOME — stats, 18 topic cards ({folder}/index.html), Continue
     ========================================================================== */

  function renderHome() {
    if (currentPageKind() !== 'home') return;
    var prog = P();
    if (!prog) return;
    var st;
    try { st = prog.stats(); } catch (e) { return; }

    var total = problems().length || (st.completed + st.remaining);
    var map = {
      total: String(total),
      completed: String(st.completed),
      remaining: String(st.remaining),
      due: String(typeof st.due === 'number' ? st.due : 0),
      percent: st.percent + '%'
    };
    var keys = Object.keys(map);
    for (var i = 0; i < keys.length; i++) {
      var el = qs('[data-stat="' + keys[i] + '"]');
      if (el) el.textContent = map[keys[i]];
    }

    /* Panel tiến độ tổng (nếu fragment có .pp-bar/.progress-bar). */
    var pbar = qs('.progress-panel .pp-bar, .progress-panel .progress-bar, [data-home-progress-bar]');
    if (pbar) pbar.style.width = st.percent + '%';
    var ptext = qs('.progress-panel .pp-text, .progress-panel .progress-text');
    if (ptext) ptext.textContent = st.completed + '/' + total + ' bài · ' + st.percent + '%';

    renderTopicCards(st);
    renderContinue();
    renderDueList();
  }

  function renderTopicCards(st) {
    var wrap = qs('[data-topic-cards]');
    if (!wrap) return;
    var list = topics();
    if (list.length === 0) { wrap.innerHTML = ''; return; }

    var html = '';
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (!t) continue;
      var stat = (st.byTopic && st.byTopic[t.slug])
        ? st.byTopic[t.slug] : { done: 0, total: t.count || 0 };
      var total = stat.total || t.count || 0;
      var done = stat.done || 0;
      var pct = total > 0 ? Math.round((done / total) * 100) : 0;
      var href = t.folder + '/index.html'; /* SPEC §9: link {folder}/index.html */

      html += '<a class="topic-card" href="' + esc(href) + '">';
      html += '<h3>' + esc(t.name) + '</h3>';
      html += '<p class="topic-count">' + total + ' bài' +
        (done > 0 ? ' · <span style="color:var(--success)">' + done + ' đã học</span>' : '') + '</p>';
      html += '<div class="badges">';
      html += '<span class="badge badge-difficulty" data-difficulty="Easy">Easy ' + (t.easy || 0) + '</span>';
      html += '<span class="badge badge-difficulty" data-difficulty="Medium">Medium ' + (t.medium || 0) + '</span>';
      html += '<span class="badge badge-difficulty" data-difficulty="Hard">Hard ' + (t.hard || 0) + '</span>';
      html += '</div>';
      html += '<div class="topic-progress"><i style="width:' + pct + '%"></i></div>';
      if (total > 0 && done >= total) {
        html += '<span class="badge" style="border-color:var(--success);color:var(--success)">✓ Hoàn thành</span>';
      }
      html += '</a>';
    }
    wrap.innerHTML = html;
  }

  function renderContinue() {
    var link = qs('[data-continue]');
    if (!link) return;
    var prog = P();
    if (!prog) return;

    var href = null;
    var last = null;
    try { last = prog.getLast(); } catch (e) { last = null; }

    /* Ưu tiên bài gần nhất; nếu không có → bài đầu tiên chưa hoàn thành. */
    if (last !== null && last !== undefined) {
      var p = problemByGi(last);
      if (p) href = lessonHref(p);
    }
    if (!href) {
      var list = problems();
      for (var i = 0; i < list.length; i++) {
        var done = false;
        try { done = prog.isCompleted(list[i].globalIndex); } catch (e) { done = false; }
        if (!done) { href = lessonHref(list[i]); break; }
      }
    }
    if (!href && problems().length > 0) href = lessonHref(problems()[0]);

    if (href) link.setAttribute('href', href);
    else link.setAttribute('aria-disabled', 'true');
  }

  /* ==========================================================================
     13b. DUE TODAY — [data-due-list] trên trang chủ (spaced repetition)
     ========================================================================== */

  function renderDueList() {
    var wrap = qs('[data-due-list]');
    if (!wrap) return;
    var prog = P();
    if (!prog) return;

    var due = [];
    try { due = prog.dueLessons() || []; } catch (e) { due = []; }

    if (due.length === 0) {
      wrap.innerHTML = '<li class="due-empty">Chưa có bài nào đến hạn ôn — ' +
        'bấm Mark as Completed khi học xong một bài để bắt đầu nhịp ôn tập.</li>';
      return;
    }

    var now = Date.now();
    var html = '';
    for (var i = 0; i < due.length; i++) {
      var d = due[i];
      var p = problemByGi(d.gi);
      if (!p) continue;
      var overdueDays = Math.floor((now - d.due) / (24 * 60 * 60 * 1000));
      var when = overdueDays >= 1
        ? 'quá hạn ' + overdueDays + ' ngày'
        : 'đến hạn hôm nay';
      html += '<li class="due-item">';
      html += '<a href="' + esc(lessonHref(p)) + '">' + esc(p.title) + '</a>';
      html += '<span class="badge badge-difficulty" data-difficulty="' +
        esc(p.difficulty) + '">' + esc(p.difficulty) + '</span>';
      html += '<span class="due-badge stage">Ôn lần ' + (d.stage + 1) + '</span>';
      html += '<span class="due-badge ' + (overdueDays >= 1 ? 'is-overdue' : 'is-today') +
        '">' + when + '</span>';
      html += '</li>';
    }
    wrap.innerHTML = html;
  }

  /* ==========================================================================
     13c. REVIEW BOX — nút "Nhớ ✓ / Quên" dưới .lesson-actions (lesson page)
          Chỉ hiện khi bài có lịch ôn (= đã Mark as Completed).
     ========================================================================== */

  function formatDueDate(ts) {
    var d = new Date(ts);
    var m = String(d.getMonth() + 1);
    if (m.length < 2) m = '0' + m;
    var day = String(d.getDate());
    if (day.length < 2) day = '0' + day;
    return day + '/' + m;
  }

  function syncReviewBoxes() {
    var prog = P();
    if (!prog) return;
    var articles = qsa('article.lesson');
    for (var i = 0; i < articles.length; i++) {
      var art = articles[i];
      var gi = giFromArticle(art);
      if (gi === null) continue;
      var actions = qs('.lesson-actions', art);
      if (!actions || !actions.parentNode) continue;

      var entry = null;
      try { entry = prog.getReview(gi); } catch (e) { entry = null; }

      var box = qs('.review-box', art);
      if (!entry) {
        if (box) box.parentNode.removeChild(box);
        continue;
      }
      if (!box) {
        box = document.createElement('div');
        box.className = 'review-box';
        /* Đặt làm SIBLING ngay sau .lesson-actions — không chèn vào trong
           flex container của prev/next để không phá layout 2 đầu. */
        actions.parentNode.insertBefore(box, actions.nextSibling);
      }

      var now = Date.now();
      var overdueDays = Math.floor((now - entry.due) / (24 * 60 * 60 * 1000));
      var when = entry.due <= now
        ? (overdueDays >= 1 ? 'quá hạn ' + overdueDays + ' ngày' : 'đến hạn hôm nay')
        : 'hạn ' + formatDueDate(entry.due);
      box.innerHTML =
        '<span class="review-status">Ôn lần ' + (entry.stage + 1) + ' · ' + when + '</span>' +
        '<button type="button" class="review-btn" data-review="remembered" data-gi="' +
        gi + '">Nhớ ✓</button>' +
        '<button type="button" class="review-btn review-btn-forget" data-review="forgot" data-gi="' +
        gi + '">Quên</button>';
    }
  }

  /* ==========================================================================
     14. LESSON LIST — [data-lesson-list="slug"] theo indexInTopic
     ========================================================================== */

  function buildLessonListHtml(slug) {
    var list = problems().filter(function (p) { return p.topicSlug === slug; });
    list.sort(function (a, b) { return a.indexInTopic - b.indexInTopic; });

    var prog = P();
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var done = false;
      if (prog) { try { done = prog.isCompleted(p.globalIndex); } catch (e) { done = false; } }
      html += '<li' + (done ? ' class="is-done"' : '') + '>';
      html += '<span class="lesson-idx">' + p.indexInTopic + '.</span>';
      html += '<a href="' + esc(lessonHref(p)) + '">' + esc(p.title) + '</a>';
      html += '<span class="badge badge-difficulty" data-difficulty="' + esc(p.difficulty) + '">' +
        esc(p.difficulty) + '</span>';
      if (done) html += '<span class="list-check" aria-label="đã hoàn thành">✓</span>';
      html += '</li>';
    }
    return html;
  }

  function renderLessonLists() {
    var els = qsa('[data-lesson-list]');
    for (var i = 0; i < els.length; i++) {
      var slug = els[i].getAttribute('data-lesson-list');
      if (!slug) continue;
      els[i].innerHTML = buildLessonListHtml(slug);
    }
  }

  function refreshLessonLists() {
    renderLessonLists();
  }

  /* ==========================================================================
     15. PREV / NEXT — inject .lesson-prev / .lesson-next vào .lesson-actions
     ========================================================================== */

  function initPrevNext() {
    var articles = qsa('article.lesson');
    var list = problems();

    for (var i = 0; i < articles.length; i++) {
      var art = articles[i];
      var gi = giFromArticle(art);
      if (gi === null) continue;

      var actions = qs('.lesson-actions', art);
      if (!actions) continue;
      if (qs('.lesson-prev', art) || qs('.lesson-next', art)) continue;

      var idx = -1;
      for (var j = 0; j < list.length; j++) {
        if (Number(list[j].globalIndex) === Number(gi)) { idx = j; break; }
      }
      if (idx === -1) continue;

      var prevP = idx > 0 ? list[idx - 1] : null;
      var nextP = idx < list.length - 1 ? list[idx + 1] : null;

      if (prevP) {
        var a1 = document.createElement('a');
        a1.className = 'lesson-prev';
        a1.href = lessonHref(prevP);
        a1.innerHTML = '<span class="pager-label">Bài trước</span>' +
          '<span>' + esc(prevP.title) + '</span>';
        actions.appendChild(a1);
      }
      if (nextP) {
        var a2 = document.createElement('a');
        a2.className = 'lesson-next';
        a2.href = lessonHref(nextP);
        a2.innerHTML = '<span class="pager-label">Bài tiếp</span>' +
          '<span>' + esc(nextP.title) + '</span>';
        actions.appendChild(a2);
      }
      if (prevP && nextP) {
        actions.style.display = 'flex';
        actions.style.justifyContent = 'space-between';
        actions.style.gap = '12px';
      }
    }
  }

  /* ==========================================================================
     16. READING PROGRESS — [data-reading-progress] width theo % cuộn trang
     ========================================================================== */

  function initReadingProgress() {
    var el = qs('[data-reading-progress]');
    if (!el) return;

    function update() {
      var doc = document.documentElement;
      var scrollTop = window.pageYOffset || doc.scrollTop || 0;
      var height = doc.scrollHeight - window.innerHeight;
      var pct = height > 0 ? (scrollTop / height) * 100 : 0;
      if (pct < 0) pct = 0;
      if (pct > 100) pct = 100;
      el.style.width = pct.toFixed(2) + '%';
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ==========================================================================
     17. setLast(gi) khi mở trang lesson (article ĐẦU TIÊN)
     ========================================================================== */

  function markLastVisited() {
    var prog = P();
    if (!prog) return;
    var article = qs('article.lesson');
    if (!article) return;
    var gi = giFromArticle(article);
    if (gi === null) return;
    try { prog.setLast(gi); } catch (e) { /* bỏ qua */ }
  }

  /* ==========================================================================
     INIT — chạy sau DOMContentLoaded (18. fail-safe: lỗi gì cũng không throw)
     ========================================================================== */

  function init() {
    initTheme(); /* không cần NC250 */

    try {
      initModeBar();
      initReveal();
      initQuiz();
      initFlashcards();
      initCopyButtons();
      initHighlight();
      initToc();
      initCollapsible();
      initActions();
      initPrevNext();
      syncReviewBoxes();
      initReadingProgress();
      markLastVisited();

      renderSiteProgress();
      renderHome();
      renderLessonLists();

      applyVisibility(); /* áp lần cuối sau khi DOM con đã dựng */
    } catch (e) {
      if (window.console && console.warn) {
        console.warn('[NC250 app.js] init error:', e);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();