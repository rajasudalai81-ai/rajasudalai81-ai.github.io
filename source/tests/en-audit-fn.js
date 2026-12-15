/* v19.4.1: every visible Tamil / Hindi / Marathi text must have a small English line with it.
   Returns the misses: [{ t, where, kind }]. Allowed without English: numbers, ₹ amounts, dates, and user data (people / item / shop names).
   Called as page.evaluate(src + "(rootSelector)"). */
(function (rootSel) {
  const NE = /[\u0B80-\u0BFF\u0900-\u097F]/;
  const LAT = /[A-Za-z]{2,}/;
  // user data only (names the shop owner typed): the shop name, people, item names, notes. Everything else needs English.
  const USER = [
    "#shopName", "[data-user]", "#liveBox.has-text", "input", "textarea", "select", "option", "datalist", "#setLangGrid .lg-n", ".lg-n", "#langFirst .lf-n"
].join(",");
  const DATE = /^(?:[\d\u0966-\u096F\s,./:\-–—·()|]|ஞாயிறு|திங்கள்|செவ்வாய்|புதன்|வியாழன்|வெள்ளி|சனி|ஜனவரி|பிப்ரவரி|மார்ச்|ஏப்ரல்|மே|ஜூன்|ஜூலை|ஆகஸ்ட்|செப்டம்பர்|அக்டோபர்|நவம்பர்|டிசம்பர்|रविवार|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|जनवरी|फ़रवरी|फरवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|रविवार|सोमवार|मंगळवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|जानेवारी|फेब्रुवारी|एप्रिल|मे|जुलै|ऑगस्ट|सप्टेंबर|ऑक्टोबर|नोव्हेंबर|डिसेंबर)+$/;
  const vis = (el) => { if (!el || el.closest("[hidden]")) return false; const r = el.getClientRects(); if (!r.length) return false; const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) === 0) return false; let n = el; while (n && n.nodeType === 1) { if (parseFloat(getComputedStyle(n).opacity) === 0) return false; n = n.parentElement; } const b = el.getBoundingClientRect(); return b.width > 2 && b.height > 2; }; // 1px screen-reader-only text is not seen
  const latinVisibleIn = (el) => { if (!el) return false; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode; if (LAT.test(n.textContent.replace(/\bUPI\b|₹/g, "")) && vis(n.parentElement)) return true; } return false; };
  const desc = (el) => { const a = []; let n = el; for (let i = 0; i < 3 && n && n !== document.body; i++) { a.unshift(n.tagName.toLowerCase() + (n.id ? "#" + n.id : "") + (n.className && typeof n.className === "string" ? "." + n.className.trim().split(/\s+/).slice(0, 2).join(".") : "")); n = n.parentElement; } return a.join(" > "); };
  const out = [];
  const root = document.querySelector(rootSel || "body") || document.body;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, t = n.textContent.trim();
    if (!t || !NE.test(t)) continue;
    const el = n.parentElement;
    if (!el || el.closest("script, style, svg, " + USER) || !vis(el)) continue;
    if (DATE.test(t.replace(/₹[\d,.]+/g, ""))) continue;
    // the English line: inside the same element (inline "ta / en" or an .en child), or a pure-English sibling of the element
    // (or of its parent, for <span class="ta"> inside .bi / .tl)
    const pureEn = (x) => x && x.nodeType === 1 && !NE.test(x.textContent) && latinVisibleIn(x);
    const sibEn = (x) => { if (!x || !x.parentElement) return false; for (const c of x.parentElement.children) if (c !== x && pureEn(c)) return true; return false; };
    const up = el.parentElement;
    const ok = latinVisibleIn(el) || sibEn(el) || (up && up !== document.body && up.children.length <= 3 && sibEn(up));
    if (!ok) out.push({ t: t.slice(0, 40), where: desc(el) });
  }
  // Tamil / Hindi placeholders need English too
  document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((i) => { const p = i.getAttribute("placeholder") || ""; if (NE.test(p) && !LAT.test(p) && vis(i)) out.push({ t: "placeholder: " + p.slice(0, 40), where: desc(i) }); });
  return out;
})
