(function (rootSel, minRatio) {
  function parse(c) { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }
  function blend(fg, bg) { return { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 }; }
  const out = [];
  const rootEl = document.querySelector(rootSel) || document.body;
  const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
  const skipTop = ".lg-n, #setLangGrid, .kh-langs";
  while (w.nextNode()) {
    const n = w.currentNode, t = n.textContent.trim();
    if (!t) continue;
    const el = n.parentElement;
    if (!el || el.closest("svg, script, style, " + skipTop) || el.getClientRects().length === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") continue;
    let op = 1, bg = null, skip = false, node = el, chain = [];
    while (node && node.nodeType === 1) {
      const s = getComputedStyle(node);
      op *= parseFloat(s.opacity);
      if (s.backgroundImage && s.backgroundImage !== "none" && !bg) { skip = true; break; }
      const b = parse(s.backgroundColor);
      if (b && b.a > 0 && !bg) { if (b.a >= 0.99) { bg = b; } else { chain.push(b); } }
      if (bg) break;
      node = node.parentElement;
    }
    if (skip) continue;
    let base = bg || { r: 255, g: 255, b: 255, a: 1 };
    if (!bg) { const hb = parse(getComputedStyle(document.documentElement).backgroundColor); const bb = parse(getComputedStyle(document.body).backgroundColor); base = (bb && bb.a > 0 ? bb : (hb && hb.a > 0 ? hb : base)); if (base.a < 1) base = blend(base, { r: 255, g: 255, b: 255, a: 1 }); }
    chain.reverse().forEach((c) => { base = blend(c, base); });
    let fg = parse(cs.color); if (!fg) continue;
    fg = blend({ r: fg.r, g: fg.g, b: fg.b, a: fg.a * op }, base);
    const L1 = lum(fg), L2 = lum(base);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (ratio < minRatio) out.push({ t: t.slice(0, 30), r: +ratio.toFixed(2), op: +op.toFixed(2), col: cs.color, fg: `${Math.round(fg.r)},${Math.round(fg.g)},${Math.round(fg.b)}`, bg: `${Math.round(base.r)},${Math.round(base.g)},${Math.round(base.b)}`, cls: (el.className || el.tagName).toString().slice(0, 30), px: cs.fontSize });
  }
  return out;
})
