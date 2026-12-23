/* =============================================================================
   NeetCode 250 — progress.js
   -----------------------------------------------------------------------------
   window.NC250Progress: tiến độ học lưu trong localStorage
   (SPEC §4 — "localStorage key nc250-progress-v1").
   Classic script, chạy được trên file://, không fetch, không module.
   Mọi đọc/ghi localStorage đều bọc try/catch để file:// hoặc trình duyệt
   chặn storage (private mode) không làm sập trang.
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'nc250-progress-v1';

  var VALID_MODES = ['learn', 'think', 'practice', 'revision', 'quiz'];

  function defaultState() {
    return {
      version: 1,
      completed: {},
      bookmarks: {},
      lastVisited: null,
      mode: 'learn',
      theme: 'dark'
    };
  }

  /* --- tiện ích ---------------------------------------------------------- */

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function toGILocalKey(gi) {
    return String(gi);
  }

  function readRaw() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  /* Merge dữ liệu đã lưu với default: thiếu key → default; sai kiểu → default. */
  function normalize(stored) {
    var s = defaultState();
    if (!isPlainObject(stored)) return s;

    if (stored.version !== undefined && typeof stored.version === 'number') {
      s.version = stored.version;
    }
    if (isPlainObject(stored.completed)) s.completed = stored.completed;
    if (isPlainObject(stored.bookmarks)) s.bookmarks = stored.bookmarks;
    if (stored.lastVisited === null ||
        (typeof stored.lastVisited === 'number' && isFinite(stored.lastVisited))) {
      s.lastVisited = stored.lastVisited;
    }
    if (typeof stored.mode === 'string' && VALID_MODES.indexOf(stored.mode) !== -1) {
      s.mode = stored.mode;
    }
    if (stored.theme === 'light' || stored.theme === 'dark') {
      s.theme = stored.theme;
    }
    return s;
  }

  /* Cache trong RAM: đọc 1 lần từ localStorage, các lần sau dùng cache.
     Ghi luôn xuống localStorage để các API đọc/ghi nhất quán. */
  var cached = null;
  var writeFailed = false; /* nếu ghi 1 lần lỗi, không thử lại để tránh spam */

  function load() {
    if (cached === null) cached = normalize(readRaw());
    return cached;
  }

  function persist() {
    if (writeFailed || cached === null) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
    } catch (e) {
      /* quota exceeded / storage bị chặn → giữ state trong RAM, không throw */
      writeFailed = true;
    }
  }

  /* --- API --------------------------------------------------------------- */

  function get() {
    /* Trả về bản sao để caller không vô tình mutate state nội bộ. */
    var s = load();
    return {
      version: s.version,
      completed: Object.assign({}, s.completed),
      bookmarks: Object.assign({}, s.bookmarks),
      lastVisited: s.lastVisited,
      mode: s.mode,
      theme: s.theme
    };
  }

  function save(state) {
    cached = normalize(isPlainObject(state) ? state : null);
    persist();
    return get();
  }

  function isCompleted(gi) {
    var s = load();
    return s.completed[toGILocalKey(gi)] === true;
  }

  function toggleCompleted(gi) {
    var s = load();
    var k = toGILocalKey(gi);
    if (s.completed[k] === true) {
      delete s.completed[k];
    } else {
      s.completed[k] = true;
    }
    persist();
    return s.completed[k] === true;
  }

  function isBookmarked(gi) {
    var s = load();
    return s.bookmarks[toGILocalKey(gi)] === true;
  }

  function toggleBookmark(gi) {
    var s = load();
    var k = toGILocalKey(gi);
    if (s.bookmarks[k] === true) {
      delete s.bookmarks[k];
    } else {
      s.bookmarks[k] = true;
    }
    persist();
    return s.bookmarks[k] === true;
  }

  function getLast() {
    return load().lastVisited;
  }

  function setLast(gi) {
    var s = load();
    var n = Number(gi);
    s.lastVisited = isFinite(n) && n > 0 ? Math.round(n) : null;
    persist();
    return s.lastVisited;
  }

  function getMode() {
    return load().mode;
  }

  function setMode(m) {
    var s = load();
    if (typeof m === 'string' && VALID_MODES.indexOf(m) !== -1) {
      s.mode = m;
      persist();
    }
    return s.mode;
  }

  function getTheme() {
    return load().theme;
  }

  function setTheme(t) {
    var s = load();
    if (t === 'light' || t === 'dark') {
      s.theme = t;
      persist();
    }
    return s.theme;
  }

  /* Thống kê dựa trên window.NC250 (nếu data.js chưa nạp → mốc an toàn). */
  function stats() {
    var s = load();
    var nc = window.NC250;
    var problems = (nc && Array.isArray(nc.problems)) ? nc.problems : [];
    var topics = (nc && Array.isArray(nc.topics)) ? nc.topics : [];

    var total = problems.length;
    if (total === 0 && nc && nc.counts && typeof nc.counts.total === 'number') {
      total = nc.counts.total;
    }

    var done = 0;
    var i;
    for (i = 0; i < problems.length; i++) {
      if (s.completed[toGILocalKey(problems[i].globalIndex)] === true) done++;
    }

    /* Nếu data.js lỗi (không có problems) thì completed vẫn đếm được
       theo các key đã lưu — tránh báo 0/0 sai. */
    if (problems.length === 0) {
      var keys = Object.keys(s.completed);
      for (i = 0; i < keys.length; i++) {
        if (s.completed[keys[i]] === true) done++;
      }
      if (done > total) total = done;
    }

    var byTopic = {};
    for (i = 0; i < topics.length; i++) {
      var t = topics[i];
      if (t && t.slug) byTopic[t.slug] = { done: 0, total: 0 };
    }

    var byDifficulty = {
      Easy: { done: 0, total: 0 },
      Medium: { done: 0, total: 0 },
      Hard: { done: 0, total: 0 }
    };

    for (i = 0; i < problems.length; i++) {
      var p = problems[i];
      var key = toGILocalKey(p.globalIndex);
      var isDone = s.completed[key] === true;

      if (p.topicSlug && byTopic[p.topicSlug]) {
        byTopic[p.topicSlug].total++;
        if (isDone) byTopic[p.topicSlug].done++;
      }
      if (p.difficulty && byDifficulty[p.difficulty]) {
        byDifficulty[p.difficulty].total++;
        if (isDone) byDifficulty[p.difficulty].done++;
      }
    }

    var remaining = total - done;
    if (remaining < 0) remaining = 0;
    var percent = total > 0 ? Math.round((done / total) * 100) : 0;

    return {
      completed: done,
      remaining: remaining,
      percent: percent,
      byTopic: byTopic,
      byDifficulty: byDifficulty
    };
  }

  /* Xóa completed + bookmarks; GIỮ theme (SPEC: "reset() — xóa
     completed/bookmarks, giữ theme"; mode/lastVisited không đụng tới). */
  function reset() {
    var s = load();
    s.completed = {};
    s.bookmarks = {};
    persist();
    return get();
  }

  window.NC250Progress = {
    STORAGE_KEY: STORAGE_KEY,
    MODES: VALID_MODES.slice(),
    get: get,
    save: save,
    isCompleted: isCompleted,
    toggleCompleted: toggleCompleted,
    isBookmarked: isBookmarked,
    toggleBookmark: toggleBookmark,
    getLast: getLast,
    setLast: setLast,
    getMode: getMode,
    setMode: setMode,
    getTheme: getTheme,
    setTheme: setTheme,
    stats: stats,
    reset: reset
  };
})();