/* visualization.js — NeetCode 250
 * 4 widget SVG tái sử dụng (SPEC §11): array, window, search, stack.
 * Hoạt động offline hoàn toàn (file://): không CDN, không fetch, không script ngoài.
 * Mọi node SVG tạo bằng createElementNS; mọi chuỗi gán qua textContent (tự escape).
 * Attribute thiếu hoặc parse lỗi → bỏ qua widget đó, KHÔNG throw ra ngoài.
 * Theme-aware: dùng CSS var (--surface, --border, --fg, --accent, --muted) trong SVG.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------- tiện ích an toàn ---------- */

  function createSvgEl(name, attrs) {
    var node = document.createElementNS(SVG_NS, name);
    if (attrs) {
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key) && attrs[key] != null) {
          node.setAttribute(key, String(attrs[key]));
        }
      }
    }
    return node;
  }

  function createText(x, y, content, attrs) {
    var t = createSvgEl('text', attrs || null);
    t.setAttribute('x', String(x));
    t.setAttribute('y', String(y));
    t.textContent = String(content); // escape tự nhiên, không ghép HTML
    return t;
  }

  /** Đọc attribute; null nếu vắng mặt hoặc toàn khoảng trắng (coi như không có). */
  function readAttr(el, name) {
    var raw = el.getAttribute(name);
    if (raw == null) return null;
    raw = String(raw).trim();
    return raw === '' ? null : raw;
  }

  /** "2,7,11,15" → ['2','7','11','15']; null nếu rỗng hoặc có token rỗng. */
  function parseValues(raw) {
    if (raw == null) return null;
    var parts = String(raw).split(',');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var token = parts[i].trim();
      if (token === '') return null; // phẩy đôi / token rỗng → không hợp lệ
      out.push(token);
    }
    return out.length > 0 ? out : null;
  }

  /** Số nguyên; null nếu thiếu hoặc sai. */
  function parseIntStrict(raw) {
    if (raw == null) return null;
    var s = String(raw).trim();
    if (!/^-?\d+$/.test(s)) return null;
    var n = parseInt(s, 10);
    return isFinite(n) ? n : null;
  }

  /** "0,3" → [0,3]; null nếu có token không phải số nguyên không âm. */
  function parseIndexList(raw) {
    if (raw == null) return null;
    var parts = String(raw).split(',');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (!/^\d+$/.test(p)) return null;
      out.push(parseInt(p, 10));
    }
    return out;
  }

  /** "i:0;j:3" → [{name:'i',pos:0},{name:'j',pos:3}]; null nếu sai định dạng. */
  function parseCursors(raw) {
    if (raw == null) return null;
    var parts = String(raw).split(';');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i].trim();
      if (seg === '') continue; // dấu ; thừa ở đầu/cuối
      var c = seg.indexOf(':');
      if (c <= 0) return null;
      var name = seg.slice(0, c).trim();
      var posStr = seg.slice(c + 1).trim();
      if (name === '' || !/^\d+$/.test(posStr)) return null;
      out.push({ name: name, pos: parseInt(posStr, 10) });
    }
    return out.length > 0 ? out : null;
  }

  /* ---------- geometry dùng chung ---------- */

  var CELL_W = 46;
  var CELL_H = 40;
  var GAP = 6;
  var PAD_X = 14;

  function cellX(i) {
    return PAD_X + i * (CELL_W + GAP);
  }

  function rowWidth(n) {
    return PAD_X * 2 + n * CELL_W + Math.max(0, n - 1) * GAP;
  }

  /** Giảm cỡ chữ khi giá trị dài để khỏi tràn ô. */
  function valueFontSize(s) {
    var len = String(s).length;
    if (len <= 3) return 13;
    if (len <= 5) return 11;
    if (len <= 7) return 9;
    return 8;
  }

  /** Vẽ dải ô + giá trị + chỉ số. highlightSet: object dạng {idx:true}. */
  function drawCells(svg, values, y, highlightSet) {
    for (var i = 0; i < values.length; i++) {
      var x = cellX(i);
      var isHi = !!(highlightSet && highlightSet[i]);
      svg.appendChild(createSvgEl('rect', {
        x: x,
        y: y,
        width: CELL_W,
        height: CELL_H,
        rx: 6,
        fill: isHi ? 'var(--accent, #4a9eff)' : 'var(--surface, #ffffff)',
        'fill-opacity': isHi ? '0.3' : '1',
        stroke: isHi ? 'var(--accent, #4a9eff)' : 'var(--border, #9aa0a6)',
        'stroke-width': isHi ? 2 : 1
      }));
      svg.appendChild(createText(x + CELL_W / 2, y + CELL_H / 2 + 4, values[i], {
        'text-anchor': 'middle',
        'font-size': valueFontSize(values[i]),
        'font-weight': isHi ? '700' : '500',
        fill: 'var(--fg, #1f2328)'
      }));
      svg.appendChild(createText(x + CELL_W / 2, y + CELL_H + 14, String(i), {
        'text-anchor': 'middle',
        'font-size': '11',
        fill: 'var(--muted, #6b7280)'
      }));
    }
  }

  /** Gắn SVG (+ figcaption nếu có data-caption) vào container. */
  function mount(container, svg, width, height, caption) {
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('width', '100%');
    svg.setAttribute('style', 'display:block;width:100%;height:auto;max-width:100%');
    svg.setAttribute('role', 'img');
    if (caption) svg.setAttribute('aria-label', caption);
    container.appendChild(svg);
    if (caption) {
      var fig = document.createElement('figcaption');
      fig.textContent = caption;
      container.appendChild(fig);
    }
  }

  /* ---------- 4 renderer ---------- */

  /**
   * array: data-values (bắt buộc), data-cursors "tên:vị-tri;...",
   *        data-highlight "0,3", data-caption.
   */
  function renderArray(el) {
    var values = parseValues(readAttr(el, 'data-values'));
    if (!values) return false;
    var n = values.length;

    var cursors = null;
    var rawCursors = readAttr(el, 'data-cursors');
    if (rawCursors) {
      cursors = parseCursors(rawCursors);
      if (!cursors) return false;
      for (var c = 0; c < cursors.length; c++) {
        if (cursors[c].pos >= n) return false; // vị trí ngoài mảng → widget lỗi
      }
    }

    var hiSet = null;
    var rawHi = readAttr(el, 'data-highlight');
    if (rawHi) {
      var highlight = parseIndexList(rawHi);
      if (!highlight) return false;
      hiSet = {};
      for (var h = 0; h < highlight.length; h++) {
        if (highlight[h] >= n) return false;
        hiSet[highlight[h]] = true;
      }
    }

    var caption = readAttr(el, 'data-caption');

    // nhiều con trỏ cùng ô → xếp chồng nhãn
    var perIndex = {};
    var maxStack = 1;
    if (cursors) {
      for (var k = 0; k < cursors.length; k++) {
        var p = cursors[k].pos;
        perIndex[p] = (perIndex[p] || 0) + 1;
        if (perIndex[p] > maxStack) maxStack = perIndex[p];
      }
    }

    var top = 16;
    var cellY = top;
    var idxY = cellY + CELL_H + 14;
    var cursorY0 = idxY + 18;
    var height = cursors ? cursorY0 + (maxStack - 1) * 16 + 10 : idxY + 10;
    var width = rowWidth(n);

    var svg = createSvgEl('svg');
    drawCells(svg, values, cellY, hiSet);

    if (cursors) {
      var used = {};
      for (var ci = 0; ci < cursors.length; ci++) {
        var cur = cursors[ci];
        var cx = cellX(cur.pos) + CELL_W / 2;
        var level = used[cur.pos] || 0;
        used[cur.pos] = level + 1;
        var ly = cursorY0 + level * 16;
        // tam giác trỏ hướng lên ô
        svg.appendChild(createSvgEl('polygon', {
          points:
            (cx - 5) + ',' + (ly - 11) + ' ' +
            (cx + 5) + ',' + (ly - 11) + ' ' +
            cx + ',' + (ly - 5),
          fill: 'var(--accent, #4a9eff)'
        }));
        svg.appendChild(createText(cx, ly + 3, cur.name, {
          'text-anchor': 'middle',
          'font-size': '12',
          'font-weight': '700',
          fill: 'var(--accent, #4a9eff)'
        }));
      }
    }

    mount(el, svg, width, height, caption);
    return true;
  }

  /** window: data-values + data-left + data-right → tô dải [left..right] + nhãn. */
  function renderWindow(el) {
    var values = parseValues(readAttr(el, 'data-values'));
    if (!values) return false;
    var n = values.length;

    var left = parseIntStrict(readAttr(el, 'data-left'));
    var right = parseIntStrict(readAttr(el, 'data-right'));
    if (left == null || right == null) return false;
    if (left < 0 || right >= n || left > right) return false;

    var caption = readAttr(el, 'data-caption');
    var top = 24; // chừa chỗ nhãn "window [l..r]" phía trên
    var cellY = top;
    var idxY = cellY + CELL_H + 14;
    var height = idxY + 10;
    var width = rowWidth(n);

    var svg = createSvgEl('svg');
    drawCells(svg, values, cellY, null);

    var bx = cellX(left) - 5;
    var bw = cellX(right) + CELL_W + 5 - bx;
    svg.appendChild(createSvgEl('rect', {
      x: bx,
      y: cellY - 7,
      width: bw,
      height: CELL_H + 14,
      rx: 8,
      fill: 'var(--accent, #4a9eff)',
      'fill-opacity': '0.18',
      stroke: 'var(--accent, #4a9eff)',
      'stroke-width': '1.5'
    }));
    svg.appendChild(createText(bx + bw / 2, top - 10, 'window [' + left + '..' + right + ']', {
      'text-anchor': 'middle',
      'font-size': '12',
      'font-weight': '700',
      fill: 'var(--accent, #4a9eff)'
    }));

    mount(el, svg, width, height, caption);
    return true;
  }

  /** search: data-values + data-lo + data-hi (+ data-mid) → dải [lo..hi], ô mid viền đậm, nhãn lo/mid/hi. */
  function renderSearch(el) {
    var values = parseValues(readAttr(el, 'data-values'));
    if (!values) return false;
    var n = values.length;

    var lo = parseIntStrict(readAttr(el, 'data-lo'));
    var hi = parseIntStrict(readAttr(el, 'data-hi'));
    if (lo == null || hi == null) return false;
    if (lo < 0 || hi >= n || lo > hi) return false;

    var mid = null;
    var rawMid = readAttr(el, 'data-mid');
    if (rawMid) {
      mid = parseIntStrict(rawMid);
      if (mid == null || mid < 0 || mid >= n) return false;
    }

    var caption = readAttr(el, 'data-caption');
    var top = 16;
    var cellY = top;
    var idxY = cellY + CELL_H + 14;
    var labY0 = idxY + 16;

    // nhãn lo/mid/hi; nếu trùng ô thì xếp chồng theo level
    var marks = [{ pos: lo, text: 'lo' }];
    if (mid != null) marks.push({ pos: mid, text: 'mid' });
    marks.push({ pos: hi, text: 'hi' });
    var levels = {};
    var maxLevel = 1;
    for (var m = 0; m < marks.length; m++) {
      var lv = levels[marks[m].pos] || 0;
      marks[m].level = lv;
      levels[marks[m].pos] = lv + 1;
      if (lv + 1 > maxLevel) maxLevel = lv + 1;
    }

    var height = labY0 + (maxLevel - 1) * 15 + 10;
    var width = rowWidth(n);

    var svg = createSvgEl('svg');
    drawCells(svg, values, cellY, null);

    // tô dải khoảng tìm kiếm [lo..hi]
    var bx = cellX(lo) - 5;
    var bw = cellX(hi) + CELL_W + 5 - bx;
    svg.appendChild(createSvgEl('rect', {
      x: bx,
      y: cellY - 6,
      width: bw,
      height: CELL_H + 12,
      rx: 8,
      fill: 'var(--accent, #4a9eff)',
      'fill-opacity': '0.16',
      stroke: 'var(--accent, #4a9eff)',
      'stroke-width': '1'
    }));

    // ô mid: viền đậm
    if (mid != null) {
      svg.appendChild(createSvgEl('rect', {
        x: cellX(mid) - 2,
        y: cellY - 2,
        width: CELL_W + 4,
        height: CELL_H + 4,
        rx: 7,
        fill: 'none',
        stroke: 'var(--accent, #4a9eff)',
        'stroke-width': '3'
      }));
    }

    for (var t = 0; t < marks.length; t++) {
      var mk = marks[t];
      svg.appendChild(createText(cellX(mk.pos) + CELL_W / 2, labY0 + mk.level * 15, mk.text, {
        'text-anchor': 'middle',
        'font-size': '11',
        'font-weight': '700',
        fill: 'var(--accent, #4a9eff)'
      }));
    }

    mount(el, svg, width, height, caption);
    return true;
  }

  /** stack: data-values (top ở CUỐI mảng) → xếp dọc, đỉnh đánh dấu "top". */
  function renderStack(el) {
    var values = parseValues(readAttr(el, 'data-values'));
    if (!values) return false;
    var n = values.length;

    var caption = readAttr(el, 'data-caption');
    var padX = 16;
    var boxW = 132;
    var boxH = 36;
    var gapV = 6;
    var topLabelH = 22; // chừa chỗ nhãn "top" phía trên
    var width = padX * 2 + boxW;
    var height = topLabelH + n * boxH + (n - 1) * gapV + 14;

    var svg = createSvgEl('svg');

    // values[0] ở đáy, values[n-1] ở đỉnh (top)
    for (var i = 0; i < n; i++) {
      var y = topLabelH + (n - 1 - i) * (boxH + gapV);
      var isTop = i === n - 1;
      svg.appendChild(createSvgEl('rect', {
        x: padX,
        y: y,
        width: boxW,
        height: boxH,
        rx: 6,
        fill: 'var(--surface, #ffffff)',
        stroke: isTop ? 'var(--accent, #4a9eff)' : 'var(--border, #9aa0a6)',
        'stroke-width': isTop ? 2 : 1
      }));
      svg.appendChild(createText(padX + 12, y + boxH / 2 + 4, values[i], {
        'font-size': valueFontSize(values[i]),
        'font-weight': '500',
        fill: 'var(--fg, #1f2328)'
      }));
    }

    // nhãn "top" + tam giác trỏ xuống ô trên cùng
    var cx = padX + boxW / 2;
    svg.appendChild(createText(cx, 13, 'top', {
      'text-anchor': 'middle',
      'font-size': '12',
      'font-weight': '700',
      fill: 'var(--accent, #4a9eff)'
    }));
    svg.appendChild(createSvgEl('polygon', {
      points: (cx - 5) + ',15 ' + (cx + 5) + ',15 ' + cx + ',20',
      fill: 'var(--accent, #4a9eff)'
    }));

    mount(el, svg, width, height, caption);
    return true;
  }

  /* ---------- khởi tạo ---------- */

  var RENDERERS = {
    array: renderArray,
    window: renderWindow,
    search: renderSearch,
    stack: renderStack
  };

  function renderAll() {
    var nodes = document.querySelectorAll('[data-viz]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.getAttribute('data-viz-rendered') === '1') continue; // không render trùng
      var kind = String(el.getAttribute('data-viz') || '').trim();
      var render = RENDERERS[kind];
      if (!render) continue; // loại widget lạ → bỏ qua im lặng
      try {
        if (render(el)) el.setAttribute('data-viz-rendered', '1');
      } catch (err) {
        // widget lỗi → bỏ qua, không làm sập trang
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[viz] bỏ qua widget "' + kind + '":', err);
        }
      }
    }
  }

  function init() {
    try {
      renderAll();
    } catch (err) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[viz] renderAll lỗi:', err);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
