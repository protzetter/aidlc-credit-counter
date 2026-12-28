// Plain-string HTML for the --html option of `report` and `combine`. Pure functions: no file access,
// no clock. The page is one self-contained HTML5 document: inline CSS, no link, no image, no outside
// resource; a page with charts carries one small inline script for its legend buttons.

/** Escape text for HTML content and double-quoted attributes. */
export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * A real table: a caption, header cells with `scope="col"`, the first `rowHeaders` cells of a row as
 * `scope="row"` header cells (an empty one stays a plain cell), numeric columns right-aligned.
 * Optional: `colClass[i]` adds a class to column i; `negCols` lists columns whose negative figures get
 * the `neg` class (a visible marker, not colour alone); `sortable` marks the table for the page script
 * (rows with `fixed: true` stay at the bottom); a row's `href` links its first row header.
 * @param {{caption:string, head:string[], rows:{cells:string[], kind?:'subtotal'|'total', fixed?:boolean, href?:string}[],
 *          numeric:boolean[], rowHeaders?:number, colClass?:string[], negCols?:number[], sortable?:boolean}} spec
 * @returns {string}
 */
export function renderTable({ caption, head, rows, numeric, rowHeaders = 0, colClass = [], negCols = [], sortable = false }) {
  const classes = (i, extra = []) => {
    const list = [numeric[i] ? 'num' : '', colClass[i] ?? '', ...extra].filter(Boolean);
    return list.length ? ` class="${list.join(' ')}"` : '';
  };
  const out = ['<table' + (sortable ? ' data-sortable' : '') + '>', `<caption>${escapeHtml(caption)}</caption>`, '<thead>', '<tr>'];
  head.forEach((h, i) => out.push(`<th scope="col"${classes(i)}>${escapeHtml(h)}</th>`));
  out.push('</tr>', '</thead>', '<tbody>');
  const last = []; // last non-empty row header per column, repeated on plain rows that leave it blank
  for (const r of rows) {
    const attrs = [r.kind ? `class="${r.kind}"` : '', r.fixed ? 'data-fixed' : ''].filter(Boolean).join(' ');
    out.push(attrs ? `<tr ${attrs}>` : '<tr>');
    r.cells.forEach((c, i) => {
      if (i < rowHeaders && c !== '') last[i] = c;
      if (i < rowHeaders && c === '' && !r.kind && last[i] !== undefined) {
        // A continuation row keeps its context for screen readers and for a reader who scrolled here.
        out.push(`<th scope="row" class="cont${numeric[i] ? ' num' : ''}">${escapeHtml(last[i])}</th>`);
        return;
      }
      const cell = escapeHtml(c);
      if (i < rowHeaders && c !== '') {
        const inner = i === 0 && r.href ? `<a href="${escapeHtml(r.href)}">${cell}</a>` : cell;
        out.push(`<th scope="row"${classes(i)}>${inner}</th>`);
      } else out.push(`<td${classes(i, negCols.includes(i) && /^-\d/.test(c) ? ['neg'] : [])}>${cell}</td>`);
    });
    out.push('</tr>');
  }
  out.push('</tbody>', '</table>');
  return out.join('\n');
}

const CSS = [
  'body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1a1a1a;background:#ffffff;margin:0 auto;max-width:72rem;padding:1rem;line-height:1.4}',
  'h1{font-size:1.5rem;margin:0 0 .75rem}',
  'h2{font-size:1.15rem;margin:1.5rem 0 .5rem}',
  'p{margin:.4rem 0}',
  'pre{overflow-x:auto;max-width:100%;padding:.5rem .75rem;background:#f5f5f5;border:1px solid #d0d0d0;border-radius:4px}',
  '.scroll{overflow-x:auto}',
  '.scroll:focus-visible{outline:2px solid #1a1a1a;outline-offset:2px}',
  '.tablewrap{max-height:80vh;overflow:auto;background:linear-gradient(to right,#fff,#fff),linear-gradient(to right,rgba(0,0,0,.18),rgba(0,0,0,0)),linear-gradient(to left,#fff,#fff),linear-gradient(to left,rgba(0,0,0,.18),rgba(0,0,0,0));background-repeat:no-repeat;background-size:1.5rem 100%,.6rem 100%,1.5rem 100%,.6rem 100%;background-position:left,left,right,right;background-attachment:local,scroll,local,scroll}',
  '.tablewrap table{margin:0 0 1rem}',
  'thead th{position:sticky;top:0;z-index:2;white-space:nowrap}',
  'tbody th:first-child{position:sticky;left:0;z-index:1;background:#fff}',
  'thead th:first-child{left:0;z-index:3}',
  'tr.subtotal th:first-child{background:#f3f3f3}',
  'tr.total th:first-child{background:#e8e8e8}',
  'th.cont{font-weight:400;color:#595959}',
  'td.neg::before{content:"\\25BC\\00a0"}',
  'th.ref,td.ref{color:#595959;font-weight:400}',
  'th.key,td.key{font-weight:700}',
  'nav.sections{display:flex;flex-wrap:wrap;gap:.25rem 1.25rem;margin:.5rem 0 1rem}',
  'nav.sections a{color:#1a1a1a}',
  'h2{scroll-margin-top:.5rem}',
  'thead th button{font:inherit;font-weight:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit}',
  'thead th button:focus-visible{outline:2px solid #1a1a1a;outline-offset:2px}',
  'thead th[aria-sort="ascending"] button::after{content:" \\25B2"}',
  'thead th[aria-sort="descending"] button::after{content:" \\25BC"}',
  'tbody th a{color:inherit}',
  'table{border-collapse:collapse;margin:.5rem 0 1rem;font-size:.9rem}',
  'caption{text-align:left;font-weight:600;padding:.25rem 0}',
  'th,td{border:1px solid #767676;padding:.25rem .6rem;text-align:left;vertical-align:top}',
  'thead th{background:#e8e8e8}',
  'th.num,td.num{text-align:right;font-variant-numeric:tabular-nums}',
  'tr.subtotal th,tr.subtotal td{font-weight:600;background:#f3f3f3}',
  'tr.total th,tr.total td{font-weight:700;background:#e8e8e8;border-top:2px solid #1a1a1a}',
].join('\n');

/**
 * One HTML5 document. `headline` and `notes` are lists of paragraphs of text (escaped here);
 * `sections` are ready HTML strings (tables, charts, headings) placed between them. A page with charts
 * passes their `css` and the one inline `script` (no outside resource either way); without them the
 * page has no script at all.
 * `nav` is a ready HTML string placed after the headline.
 * @param {{title:string, headline?:string[], notes?:string[], sections?:string[], css?:string, script?:string, nav?:string}} spec
 * @returns {string}
 */
export function renderPage({ title, headline = [], notes = [], sections = [], css = '', script = '', nav = '' }) {
  const p = (t) => `<p>${escapeHtml(t)}</p>`;
  // A table gets a labelled, keyboard-focusable scroll region so a narrow or short window can still reach it.
  const wrap = (s) => {
    const cap = /^<table>\n<caption>(.*?)<\/caption>/.exec(s);
    return cap
      ? `<div class="scroll tablewrap" role="region" aria-label="${cap[1]}" tabindex="0">\n${s}\n</div>`
      : `<div class="scroll">\n${s}\n</div>`;
  };
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    `<style>\n${CSS}${css ? `\n${css}` : ''}\n</style>`,
    '</head>',
    '<body>',
    '<main>',
    `<h1>${escapeHtml(title)}</h1>`,
    ...headline.map(p),
    ...(nav ? [nav] : []),
    ...sections.map(wrap),
    ...notes.map(p),
    '</main>',
    ...(script ? [`<script>\n${script}\n</script>`] : []),
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/**
 * Inline script for a page with a sortable table and per-intent `details`. A sort button is added to each
 * header of `table[data-sortable]` (click: ascending, again: descending, again: the original order);
 * rows marked `data-fixed` and the total row stay at the bottom. A link to a closed `details` opens it.
 * Without the script the table and the sections stay readable. No outside resource, no inline handler.
 */
export const SORT_SCRIPT = [
  '(function () {',
  '  var t = document.querySelector("table[data-sortable]");',
  '  if (t && t.tBodies.length) {',
  '    var body = t.tBodies[0];',
  '    var ths = Array.prototype.slice.call(t.tHead.rows[0].cells);',
  '    var rows = Array.prototype.slice.call(body.rows);',
  '    rows.forEach(function (r, i) { r.setAttribute("data-i", String(i)); });',
  '    var movable = function () { return Array.prototype.slice.call(body.rows).filter(function (r) { return !r.hasAttribute("data-fixed") && r.className.indexOf("total") < 0; }); };',
  '    var anchor = function () { return Array.prototype.slice.call(body.rows).filter(function (r) { return r.hasAttribute("data-fixed") || r.className.indexOf("total") >= 0; })[0] || null; };',
  '    var val = function (r, i, num) { var c = r.cells[i]; var x = c ? c.textContent.trim() : ""; if (!num) return x.toLowerCase(); var v = parseFloat(x); return isNaN(v) ? null : v; };',
  '    ths.forEach(function (th, i) {',
  '      var b = document.createElement("button");',
  '      b.type = "button";',
  '      b.textContent = th.textContent;',
  '      th.textContent = "";',
  '      th.appendChild(b);',
  '      b.addEventListener("click", function () {',
  '        var cur = th.getAttribute("aria-sort");',
  '        var dir = cur === "ascending" ? "descending" : cur === "descending" ? "none" : "ascending";',
  '        ths.forEach(function (o) { o.removeAttribute("aria-sort"); });',
  '        if (dir !== "none") th.setAttribute("aria-sort", dir);',
  '        var num = th.className.indexOf("num") >= 0;',
  '        var list = movable();',
  '        list.sort(function (a, c) {',
  '          if (dir === "none") return Number(a.getAttribute("data-i")) - Number(c.getAttribute("data-i"));',
  '          var x = val(a, i, num), y = val(c, i, num);',
  '          if (x === null && y === null) return 0;',
  '          if (x === null) return 1;',
  '          if (y === null) return -1;',
  '          var d = x < y ? -1 : x > y ? 1 : 0;',
  '          return dir === "ascending" ? d : -d;',
  '        });',
  '        var end = anchor();',
  '        list.forEach(function (r) { body.insertBefore(r, end); });',
  '      });',
  '    });',
  '  }',
  '  var openTarget = function () {',
  '    var id = decodeURIComponent(location.hash.slice(1));',
  '    var el = id ? document.getElementById(id) : null;',
  '    if (el && el.tagName === "DETAILS") { el.open = true; el.scrollIntoView(); }',
  '  };',
  '  window.addEventListener("hashchange", openTarget);',
  '  openTarget();',
  '})();',
].join('\n');
