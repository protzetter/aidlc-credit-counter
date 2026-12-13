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
 * @param {{caption:string, head:string[], rows:{cells:string[], kind?:'subtotal'|'total'}[],
 *          numeric:boolean[], rowHeaders?:number}} spec
 * @returns {string}
 */
export function renderTable({ caption, head, rows, numeric, rowHeaders = 0 }) {
  const cls = (i) => (numeric[i] ? ' class="num"' : '');
  const out = ['<table>', `<caption>${escapeHtml(caption)}</caption>`, '<thead>', '<tr>'];
  head.forEach((h, i) => out.push(`<th scope="col"${cls(i)}>${escapeHtml(h)}</th>`));
  out.push('</tr>', '</thead>', '<tbody>');
  for (const r of rows) {
    out.push(r.kind ? `<tr class="${r.kind}">` : '<tr>');
    r.cells.forEach((c, i) => {
      const cell = escapeHtml(c);
      if (i < rowHeaders && c !== '') out.push(`<th scope="row"${cls(i)}>${cell}</th>`);
      else out.push(`<td${cls(i)}>${cell}</td>`);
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
  '.scroll{overflow-x:auto}',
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
 * @param {{title:string, headline?:string[], notes?:string[], sections?:string[], css?:string, script?:string}} spec
 * @returns {string}
 */
export function renderPage({ title, headline = [], notes = [], sections = [], css = '', script = '' }) {
  const p = (t) => `<p>${escapeHtml(t)}</p>`;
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
    ...sections.map((s) => `<div class="scroll">\n${s}\n</div>`),
    ...notes.map(p),
    '</main>',
    ...(script ? [`<script>\n${script}\n</script>`] : []),
    '</body>',
    '</html>',
    '',
  ].join('\n');
}
