const AdvancedCopy = (() => {
  const SKIP = new Set([
    'SCRIPT', 'STYLE', 'NAV', 'NOSCRIPT', 'SVG', 'HEADER', 'FOOTER',
    'ASIDE', 'FORM', 'IFRAME', 'BUTTON',
  ]);

  function extractNow(win = window) {
    const doc = win.document;
    const sel = win.getSelection?.();
    if (sel?.rangeCount && !sel.isCollapsed) {
      return extractRange(sel.getRangeAt(0), doc);
    }
    return extractRoot(doc);
  }

  function extractRoot(doc) {
    const root = doc.querySelector('article, [role="main"], main') || doc.body;
    const nodes = [];
    if (root) walk(root, nodes);
    return meta(doc, nodes);
  }

  function extractRange(range, doc) {
    const nodes = [];
    const anc = range.commonAncestorContainer;
    const pre = (anc.nodeType === Node.ELEMENT_NODE ? anc : anc.parentElement)?.closest('pre');
    if (pre) {
      // Selection inside one code block: keep raw text (indentation).
      const v = range.toString().replace(/\n$/, '');
      if (v) nodes.push({ t: 'code', v, lang: langOf(pre.querySelector('code') || pre) || langOf(pre) });
      return meta(doc, nodes);
    }
    walk(range.cloneContents(), nodes);
    return meta(doc, nodes);
  }

  function meta(doc, nodes) {
    const loc = doc.defaultView?.location;
    return {
      title: doc.title || '',
      url: loc ? loc.href : '',
      nodes,
    };
  }

  function walk(root, out) {
    for (const el of root.childNodes) {
      if (el.nodeType === Node.TEXT_NODE) {
        const v = el.textContent.replace(/\s+/g, ' ').trim();
        if (v) out.push({ t: 'p', v });
        continue;
      }
      if (el.nodeType !== Node.ELEMENT_NODE) continue;
      const tag = el.tagName;
      if (SKIP.has(tag) || el.hidden || el.getAttribute('aria-hidden') === 'true') continue;

      if (/^H[1-6]$/.test(tag)) {
        const v = el.textContent.trim();
        if (v) out.push({ t: 'h', n: +tag[1], v });
        continue;
      }
      if (tag === 'PRE') {
        const codeEl = el.querySelector('code');
        const src = codeEl || el;
        out.push({
          t: 'code',
          v: src.textContent.replace(/\n$/, ''),
          lang: langOf(src) || langOf(el),
        });
        continue;
      }
      if (tag === 'CODE') {
        const v = el.textContent;
        if (!v) continue;
        if (v.includes('\n')) out.push({ t: 'code', v: v.replace(/\n$/, ''), lang: langOf(el) });
        else out.push({ t: 'p', v: '`' + v.replace(/`/g, '\\`') + '`' });
        continue;
      }
      if (tag === 'A' && el.href) {
        const v = el.textContent.trim();
        if (v) out.push({ t: 'a', v, href: el.href });
        continue;
      }
      if (tag === 'IMG') {
        const src = el.src;
        if (src) out.push({ t: 'img', alt: (el.alt || '').trim(), src });
        continue;
      }
      if (tag === 'TABLE') {
        const table = readTable(el);
        if (table) out.push(table);
        continue;
      }
      if (tag === 'LI') {
        const v = el.textContent.trim();
        if (v) out.push({ t: 'li', v, ordered: el.parentElement?.tagName === 'OL' });
        continue;
      }
      if (tag === 'BR') continue;
      walk(el, out);
    }
  }

  function langOf(el) {
    const cls = el.className;
    if (typeof cls !== 'string') return undefined;
    return cls.match(/language-(\w+)/)?.[1];
  }

  function readTable(el) {
    const rows = [...el.querySelectorAll('tr')].map((tr) =>
      [...tr.querySelectorAll('th,td')].map((c) =>
        c.textContent.trim().replace(/\s+/g, ' ').replace(/\|/g, '\\|')
      )
    ).filter((r) => r.length);
    if (!rows.length) return null;
    return { t: 'table', rows };
  }

  function render(data, profile, now = new Date()) {
    if (profile === 'code') return toCode(data);
    if (profile === 'plain') return toPlain(data);
    return toAi(data, now);
  }

  function payload(data, profile, now = new Date()) {
    if (!data?.nodes?.length) return { empty: true };
    return { empty: false, plain: render(data, profile, now), html: toHtml(data) };
  }

  function toAi({ title, url, nodes }, now = new Date()) {
    const clipped = now.toISOString().slice(0, 10);
    const p = [
      '---',
      `title: ${yamlEsc(title)}`,
      `source: ${url}`,
      `clipped: ${clipped}`,
      '---',
      '',
      `# ${title}`,
      '',
    ];
    emitMd(nodes, p);
    return p.join('\n').trim();
  }

  function emitMd(nodes, p) {
    for (const n of nodes) {
      if (n.t === 'h') p.push(`${'#'.repeat(n.n)} ${n.v}`, '');
      else if (n.t === 'code') p.push('```' + (n.lang || ''), n.v, '```', '');
      else if (n.t === 'a') p.push(`[${n.v}](${n.href})`, '');
      else if (n.t === 'img') p.push(`![${n.alt}](${n.src})`, '');
      else if (n.t === 'li') p.push(`${n.ordered ? '1.' : '-'} ${n.v}`);
      else if (n.t === 'table') p.push(tableMd(n.rows), '');
      else p.push(n.v, '');
    }
  }

  function tableMd(rows) {
    const width = Math.max(...rows.map((r) => r.length));
    const pad = (r) => {
      const cells = r.slice();
      while (cells.length < width) cells.push('');
      return `| ${cells.join(' | ')} |`;
    };
    const lines = [pad(rows[0]), `| ${Array(width).fill('---').join(' | ')} |`];
    for (let i = 1; i < rows.length; i++) lines.push(pad(rows[i]));
    return lines.join('\n');
  }

  function toCode({ nodes }) {
    const code = nodes.filter((n) => n.t === 'code');
    const src = code.length ? code : nodes;
    return src.map((n) => n.v || n.alt || '').filter(Boolean).join('\n\n');
  }

  function toPlain({ nodes }) {
    return nodes.map((n) => {
      if (n.t === 'a') return `${n.v} (${n.href})`;
      if (n.t === 'img') return n.alt || n.src;
      if (n.t === 'table') return n.rows.map((r) => r.join('\t')).join('\n');
      return n.v;
    }).filter(Boolean).join('\n\n');
  }

  function toHtml({ title, nodes }) {
    const body = nodes.map((n) => {
      if (n.t === 'h') return `<h${n.n}>${esc(n.v)}</h${n.n}>`;
      if (n.t === 'code') return `<pre><code>${esc(n.v)}</code></pre>`;
      if (n.t === 'a') return `<p><a href="${esc(n.href)}">${esc(n.v)}</a></p>`;
      if (n.t === 'img') return `<p><img alt="${esc(n.alt)}" src="${esc(n.src)}"></p>`;
      if (n.t === 'li') return `<li>${esc(n.v)}</li>`;
      if (n.t === 'table') {
        const rows = n.rows.map((r) =>
          `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`
        ).join('');
        return `<table>${rows}</table>`;
      }
      return `<p>${esc(n.v)}</p>`;
    }).join('');
    return `<article><h1>${esc(title)}</h1>${body}</article>`;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    ));
  }

  function yamlEsc(s) {
    if (/[:#{}[\],&*?!<>=|]/.test(s) || /^\s|\s$/.test(s)) {
      return `"${s.replace(/"/g, '\\"')}"`;
    }
    return s;
  }

  return {
    extractNow,
    extractRoot,
    extractRange,
    walk,
    render,
    payload,
    toAi,
    toCode,
    toPlain,
    toHtml,
  };
})();

if (typeof module === 'object' && module.exports) {
  module.exports = AdvancedCopy;
}
