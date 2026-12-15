"use strict";
/* v19.6 preview: one-tap Simple ⇄ Full screen chip on the Today header.
   Simple: "🧰 முழு திரை / Full screen" next to the colour dots → full screen (same PIN gate as ☰ More → Full screen).
   Full: "✨ எளிய திரை / Simple screen" on the Today header → back to simple, saved, short toast.
   Hidden in worker view; English line under ta / hi / mr, not doubled in English; fits 360px. */
const fs = require("fs");
const path = require("path");
module.exports.run = async function run(ctx) {
  const { rawBrowser, assert } = ctx;
  const url = ctx.url;
  const FN = fs.readFileSync(path.join(__dirname, "en-audit-fn.js"), "utf8");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const SETTINGS = "kadai-tracker-settings-v3";
  const C = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  const vis = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e || e.closest("[hidden]")) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; }, sel);
  const settings = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), SETTINGS);
  const simple = (p) => p.evaluate(() => document.body.classList.contains("simple"));
  async function open(lang, extra) {
    const p = await rawBrowser.newPage();
    await p.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(url, { waitUntil: "networkidle0" });
    await p.evaluate((S, lang, extra) => { localStorage.clear(); localStorage.setItem(S, JSON.stringify(Object.assign({ lang, guideSeen: true, introV194: true, profileAsked: true, enSubV1941: true, lastBackup: new Date().toISOString(), shopName: "முருகன் டீ கடை", ownerName: "முருகன்" }, extra || {}))); }, SETTINGS, lang, extra);
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(400);
    return p;
  }
  const fits = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); const row = e.parentElement.getBoundingClientRect(); return { ok: r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth && r.height <= 44, oneLine: Math.round(r.top) >= Math.round(row.top) - 1 && Math.round(r.bottom) <= Math.round(row.bottom) + 1, r: [Math.round(r.left), Math.round(r.right), Math.round(r.height)], sw: document.documentElement.scrollWidth }; }, sel);
  const auditChip = (p, sel) => p.evaluate(FN + '("' + sel + '")');

  for (const lang of ["ta", "hi", "mr"]) {
    const p = await open(lang);
    assert(await simple(p), "v19.6 (" + lang + "): starts on the simple screen");
    assert(await vis(p, "#chipFull") && !(await vis(p, "#chipSimple")), "v19.6 (" + lang + "): simple screen shows the Full screen chip only");
    const f = await fits(p, "#chipFull");
    assert(f.ok && f.oneLine, "v19.6 (" + lang + "): chip fits 360px in the dots row, no wrap / overflow: " + JSON.stringify(f));
    const dots = await p.evaluate(() => { const d = document.getElementById("colorDots").getBoundingClientRect(); return d.right <= innerWidth && d.left > document.getElementById("chipFull").getBoundingClientRect().right - 1; });
    assert(dots, "v19.6 (" + lang + "): colour dots still fully on screen, right of the chip");
    const t = await p.$eval("#chipFull", (b) => b.innerText);
    assert(/Full screen/.test(t) && (lang !== "ta" || /முழு திரை/.test(t)), "v19.6 (" + lang + "): chip text with English line: " + t);
    let miss = await auditChip(p, "#chipFull");
    assert(miss.length === 0, "v19.6 (" + lang + "): English line under the chip: " + JSON.stringify(miss));
    // no PIN → straight to the full screen
    await C(p, "#chipFull"); await sleep(400);
    assert(!(await simple(p)) && (await settings(p)).simpleUI === false, "v19.6 (" + lang + "): chip → full screen (saved)");
    assert(await vis(p, "#chipSimple") && !(await vis(p, "#chipFull")), "v19.6 (" + lang + "): full screen shows the Simple screen chip");
    const f2 = await fits(p, "#chipSimple");
    assert(f2.ok, "v19.6 (" + lang + "): Simple chip fits 360px: " + JSON.stringify(f2));
    miss = await auditChip(p, "#chipSimple");
    assert(miss.length === 0, "v19.6 (" + lang + "): English line under the Simple chip: " + JSON.stringify(miss));
    await C(p, '.tabbar [data-tab="Kadan"], [data-tab="Kadan"]'); await sleep(300);
    assert(!(await vis(p, "#chipSimple")), "v19.6 (" + lang + "): chip only on Today");
    await p.evaluate(() => { const b = document.querySelector('[data-tab="Today"]'); if (b) b.click(); }); await sleep(300);
    await C(p, "#chipSimple"); await sleep(400);
    assert((await simple(p)) && (await settings(p)).simpleUI === true, "v19.6 (" + lang + "): Simple chip → simple screen (saved)");
    const toast = await p.evaluate(() => { const t = document.getElementById("toast"); return t ? t.innerText : ""; });
    assert(/Simple screen/.test(toast), "v19.6 (" + lang + "): short toast: " + toast);
    await p.reload({ waitUntil: "networkidle0" }); await sleep(300);
    assert(await simple(p), "v19.6 (" + lang + "): simple kept after reload");
    // More item and Settings checkbox still there
    assert(await p.evaluate(() => !!document.querySelector('#moreList [data-more="classic"]') && !!document.getElementById("setSimpleUI")), "v19.6: More → Full screen and the Settings switch are kept");
    await p.close();
  }
  // English UI: one line, not doubled
  {
    const p = await open("en");
    const t = await p.evaluate(() => [...document.querySelectorAll("#chipFull .ta, #chipFull .en")].filter((e) => e.getClientRects().length && getComputedStyle(e).display !== "none").map((e) => e.textContent.trim()));
    assert(t.length === 1 && /Full screen/.test(t[0]), "v19.6 en: chip shows 'Full screen' once: " + JSON.stringify(t));
    await p.close();
  }
  // PIN: worker view hides the chip; a forced tap asks for the PIN like ☰ More → Full screen
  {
    const p = await open("ta");
    await C(p, "#btnSettings"); await p.waitForSelector("#settings:not([hidden])");
    await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await C(p, "#btnPinSet"); await p.waitForSelector("#pinModal:not([hidden])");
    const pin = async (d) => { for (const k of d) await p.evaluate((k) => document.querySelector('#pinPad [data-pk="' + k + '"]').click(), k); await sleep(380); };
    await pin("1234"); await pin("1234");
    await p.waitForSelector("#pinViewSetup:not([hidden])");
    await p.select("#pinQSel", "mother");
    await p.evaluate(() => { const e = document.getElementById("pinASet"); e.value = "Lakshmi"; e.dispatchEvent(new Event("input", { bubbles: true })); });
    await C(p, "#pinSetupSave"); await p.waitForFunction(() => document.getElementById("pinModal").hidden);
    await C(p, "#closeSettings"); await sleep(200);
    await C(p, "#btnLock"); await sleep(300);
    assert(await p.evaluate(() => document.body.classList.contains("worker-mode")), "v19.6: worker view on");
    assert(!(await vis(p, "#chipFull")) && !(await vis(p, "#chipSimple")), "v19.6 worker view: no screen chip");
    await C(p, "#chipFull"); await sleep(300);
    assert(await vis(p, "#pinModal") && (await simple(p)), "v19.6: going full asks for the PIN first (same gate as ☰ More)");
    await pin("1234"); await sleep(400);
    assert(!(await simple(p)) && (await settings(p)).simpleUI === false, "v19.6: right PIN → full screen");
    await p.close();
  }

  /* ===== v19.6 part 2: a new phone does not assume an idli / dosa / tea stall ===== */
  const ENTRIES = "kadai-tracker-v3";
  async function freshPhone(lang, opts) {
    opts = opts || {};
    const p = await rawBrowser.newPage();
    await p.evaluateOnNewDocument(() => { window.__KADAI_LEGACY_DEFAULTS__ = false; }); // the real new-phone defaults
    await p.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(url, { waitUntil: "networkidle0" });
    await p.evaluate(() => localStorage.clear());
    await p.reload({ waitUntil: "networkidle0" });
    await p.waitForSelector("#langFirst:not([hidden])");
    await p.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang);
    await sleep(500);
    if (opts.keepWizard) return p;
    await p.evaluate(() => { const w = document.getElementById("shopFirst"); if (w && !w.hidden) document.getElementById("wizSkip").click(); });
    await sleep(400);
    if (opts.keepGuide) return p;
    await p.evaluate(() => { const g = document.getElementById("guide"); if (g && !g.hidden) document.getElementById("guideSkip").click(); });
    await sleep(400);
    await p.evaluate(() => { const t = document.getElementById("toast"); if (t) t.classList.remove("show"); });
    return p;
  }
  const noOverflow = (p) => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: innerWidth, bad: [...document.querySelectorAll("header *, #menuEmpty *")].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.id || e.className).slice(0, 5) }));
  for (const lang of ["ta", "hi", "mr"]) {
    const p = await freshPhone(lang);
    const st = await settings(p);
    assert(st.shopName === "" && Array.isArray(st.menu) && st.menu.length === 0 && st.newDefaultsV196 === true, "v19.6 fresh (" + lang + "): no shop name, no items saved: " + JSON.stringify({ n: st.shopName, m: (st.menu || []).length, f: st.newDefaultsV196 }));
    const h = await p.evaluate(() => ({ ph: document.getElementById("shopName").classList.contains("shop-ph"), t: document.getElementById("shopName").innerText, av: document.getElementById("shopAvLetter").textContent }));
    assert(h.ph && /Add your shop name/.test(h.t) && !/இட்லி|Idli|इडली/.test(h.t) && h.av === "🏪", "v19.6 fresh (" + lang + "): header placeholder + 🏪: " + JSON.stringify(h));
    if (lang === "ta") assert(/உங்க கடை பெயர் போடுங்க/.test(h.t), "v19.6 fresh: Tamil placeholder wording");
    const hint = await p.evaluate(() => ({ t: document.getElementById("micHint").innerText, q: document.getElementById("quickEntry").placeholder }));
    assert(/Say: item name \+ quantity/.test(hint.t) && !/இட்லி|Idli|इडली/i.test(hint.t + hint.q) && /[A-Za-z]{3}/.test(hint.q), "v19.6 fresh (" + lang + "): neutral voice / type hints with English: " + JSON.stringify(hint));
    if (lang === "ta") assert(/சொல்லுங்க: பொருள் \+ எண்ணிக்கை/.test(hint.t), "v19.6 fresh: Tamil neutral hint");
    assert(await vis(p, "#menuEmpty") && await vis(p, "#menuEmptyAdd") && await vis(p, "#menuEmptyTea"), "v19.6 fresh (" + lang + "): empty item card with Add your item + Use tea stall menu");
    let miss = await p.evaluate(FN + '("body")');
    assert(miss.length === 0, "v19.6 fresh (" + lang + "): English line under every word: " + JSON.stringify(miss.slice(0, 6)));
    const ph = await p.evaluate(() => [...document.querySelectorAll("#shopName .en, #menuEmpty .en")].filter((e) => e.getClientRects().length).map((e) => e.textContent));
    assert(ph.includes("Add your shop name") && ph.includes("Add your item") && ph.includes("Use tea stall menu"), "v19.6 fresh (" + lang + "): English lines present: " + JSON.stringify(ph));
    const o = await noOverflow(p);
    assert(o.sw <= 360 && o.bad.length === 0, "v19.6 fresh (" + lang + "): no overflow at 360px: " + JSON.stringify(o));
    if (lang === "ta") {
      // the share / summary text has no tea-stall name
      const share = await p.evaluate(() => window.KadaiLogic.daySummaryTextLang([], "2026-12-15", "", "ta", {}));
      assert(!/இட்லி தோசை/.test(share), "v19.6 fresh: summary text has no default shop name");
      // header tap opens the shop profile
      await C(p, "#headId"); await sleep(300);
      assert(await vis(p, "#profileSheet"), "v19.6 fresh: tapping the placeholder opens the shop profile");
      assert(await p.evaluate(() => document.getElementById("pfAvLetter").textContent === "🏪" && document.getElementById("pfShop").value === ""), "v19.6 fresh: profile has an empty name and 🏪");
      await C(p, "#closeProfileSheet"); await sleep(250);
      // typed / voice parsing works with an empty item list
      await C(p, "#btnTypeToggle"); await sleep(200);
      await p.evaluate(() => { const q = document.getElementById("quickEntry"); q.value = "சமோசா 2 20"; document.getElementById("quickBtn").click(); }); await sleep(700);
      // a new item the app does not know yet: it asks "income or expense?" (same as before v19.6) — tap Income
      await p.evaluate(() => { const b = document.querySelector('[data-kind="income"]'); if (b) b.click(); }); await sleep(600);
      const e1 = await p.evaluate((E) => JSON.parse(localStorage.getItem(E) || "[]").filter((e) => !e.deleted), ENTRIES);
      assert(e1.length === 1 && e1[0].amount > 0, "v19.6 fresh: a typed sale saves with an empty item list: " + JSON.stringify(e1.map((e) => [e.item, e.amount])));
      const ti = (await p.$eval("#totIncome", (e) => e.textContent)).trim();
      assert(/₹/.test(ti) && ti !== "₹0", "v19.6 fresh: totals update: " + ti + " " + JSON.stringify(e1));
      // tea stall menu in one tap, with Undo
      await p.evaluate(() => { const t = document.getElementById("toast"); if (t) t.classList.remove("show"); });
      await C(p, "#menuEmptyTea"); await sleep(400);
      let m = (await settings(p)).menu;
      assert(m.length === 6 && m.map((x) => x.id).join(",") === "idli,dosa,vada,pongal,tea,coffee" && m[0].price === 10, "v19.6: Use tea stall menu loads the 6 items with prices");
      assert(!(await vis(p, "#menuEmpty")), "v19.6: card goes away once there are items");
      const h2 = await p.evaluate(() => ({ t: document.getElementById("micHint").innerText, q: document.getElementById("quickEntry").placeholder }));
      assert(/சொல்லுங்க: இட்லி 2/.test(h2.t) && /Say: Idli 2/.test(h2.t) && /இட்லி 2/.test(h2.q) && /Idli 2/.test(h2.q), "v19.6: hints use the shop's first item: " + JSON.stringify(h2));
      assert(await vis(p, "#toastUndo"), "v19.6: tea menu toast offers Undo");
      await C(p, "#toastUndo"); await sleep(400);
      assert((await settings(p)).menu.length === 0 && await vis(p, "#menuEmpty"), "v19.6: Undo takes the tea menu away again");
      await p.reload({ waitUntil: "networkidle0" }); await sleep(400);
      assert((await settings(p)).menu.length === 0 && await vis(p, "#menuEmpty"), "v19.6: an empty item list stays empty after reload (no idli / dosa sneaking back)");
      await C(p, "#menuEmptyTea"); await sleep(300);
      await p.reload({ waitUntil: "networkidle0" }); await sleep(400);
      assert((await settings(p)).menu.length === 6, "v19.6: the tea menu is kept after reload");
      // typed item from the menu still parses by name
      await C(p, "#btnTypeToggle"); await sleep(200);
      await p.evaluate(() => { const q = document.getElementById("quickEntry"); q.value = "இட்லி 3"; document.getElementById("quickBtn").click(); }); await sleep(700);
      const e2 = await p.evaluate((E) => JSON.parse(localStorage.getItem(E) || "[]").filter((e) => !e.deleted), ENTRIES);
      assert(e2.some((e) => e.amount === 30), "v19.6: once items exist, 'இட்லி 3' uses the ₹10 price: " + JSON.stringify(e2.map((e) => [e.item, e.amount])));
    }
    await p.close();
  }
  // Add your item → Settings item editor with a new empty row
  {
    const p = await freshPhone("ta");
    await C(p, "#menuEmptyAdd"); await sleep(400);
    assert(await vis(p, "#settings") && await p.evaluate(() => document.querySelectorAll('#menuEditor input[data-k="nameTa"]').length === 1 && document.activeElement && document.activeElement.getAttribute("data-k") === "nameTa"), "v19.6: Add your item opens the item editor with one new row, cursor in the name");
    await p.close();
  }
  // full screen on a new phone: placeholder + card too, placeholder opens the profile
  {
    const p = await freshPhone("ta");
    await C(p, "#chipFull"); await sleep(500);
    assert(!(await simple(p)) && await vis(p, "#menuEmpty") && await p.evaluate(() => document.getElementById("shopName").classList.contains("shop-ph")), "v19.6 fresh full screen: placeholder name + empty item card");
    const miss = await p.evaluate(FN + '("header, #menuEmpty")');
    assert(miss.length === 0, "v19.6 fresh full screen: English lines: " + JSON.stringify(miss));
    const o = await noOverflow(p);
    assert(o.sw <= 360 && o.bad.length === 0, "v19.6 fresh full screen: no overflow at 360px: " + JSON.stringify(o));
    await C(p, "#shopName"); await sleep(300);
    assert(await vis(p, "#profileSheet"), "v19.6 fresh full screen: tapping the placeholder opens the shop profile");
    await p.close();
  }
  // first-run: the wizard does not pre-pick the tea stall; the guide name step shows mixed examples
  {
    const p = await freshPhone("ta", { keepWizard: true });
    const w = await p.evaluate(() => ({ on: [...document.querySelectorAll("#wizGrid [data-tpl].on")].map((b) => b.getAttribute("data-tpl")), ph: document.getElementById("wizName").placeholder }));
    assert(w.on.length === 0 && /Vada pav/.test(w.ph) && /மெடிக்கல்/.test(w.ph), "v19.6 wizard: nothing pre-chosen, mixed name examples: " + JSON.stringify(w));
    await p.evaluate(() => { document.getElementById("wizName").value = "ராஜா மெடிக்கல்"; document.getElementById("wizStart").click(); }); await sleep(500);
    const st = await settings(p);
    assert(st.shopName === "ராஜா மெடிக்கல்" && st.menu.length === 0, "v19.6 wizard Start with only a name: name saved, still no items: " + JSON.stringify({ n: st.shopName, m: st.menu.length }));
    await p.close();
    const q = await freshPhone("ta", { keepGuide: true });
    await q.waitForSelector("#guide:not([hidden])");
    for (let i = 0; i < 3; i++) { await C(q, "#guideNext"); await sleep(250); }
    const g = await q.evaluate(() => ({ v: document.getElementById("gShop").value, ph: document.getElementById("gShop").placeholder, ex: (document.querySelector("#gForm .g-ex") || {}).innerText || "" }));
    assert(/வடா பாவ்/.test(g.ex) && /e\.g\. Vada pav, Medical, Tea stall/.test(g.ex), "v19.6 guide name step: examples line with English: " + g.ex);
    const gm = await q.evaluate(FN + '("#guide")');
    assert(gm.length === 0, "v19.6 guide name step: English lines: " + JSON.stringify(gm));
    assert(g.v === "" && /வடா பாவ், மெடிக்கல், டீ கடை/.test(g.ph) && /Vada pav, Medical, Tea stall/.test(g.ph), "v19.6 guide name step: empty with mixed examples: " + JSON.stringify(g));
    await q.close();
  }
  // existing phones: nothing changes in the saved data
  {
    const p = await rawBrowser.newPage();
    await p.evaluateOnNewDocument(() => { window.__KADAI_LEGACY_DEFAULTS__ = false; });
    await p.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(url, { waitUntil: "networkidle0" });
    // (a) an old phone with the built-in name + built-in items (menu saved as the old default)
    const oldMenu = [{ id: "idli", nameTa: "இட்லி", nameEn: "Idli", price: 12, unit: "எண்ணிக்கை", costPrice: 3.5 }, { id: "tea", nameTa: "டீ", nameEn: "Tea", price: 10, unit: "கிளாஸ்", costPrice: 4 }];
    await p.evaluate((S, E, menu) => { localStorage.clear(); localStorage.setItem(S, JSON.stringify({ lang: "ta", shopName: "இட்லி தோசை டீ கடை", menu, guideSeen: true, introV194: true, profileAsked: true, enSubV1941: true, wizardDone: true, lastBackup: new Date().toISOString() })); localStorage.setItem(E, JSON.stringify([{ id: "x1", type: "income", date: new Date(Date.now() - 3 * 3600000).toLocaleDateString("en-CA", { timeZone: "Asia/Calcutta" }), item: "இட்லி", qty: 2, unit: "", unitPrice: 12, amount: 24, payMode: "cash", customerName: "", vehicleNo: "", note: "", createdAt: new Date().toISOString() }])); }, SETTINGS, ENTRIES, oldMenu);
    await p.reload({ waitUntil: "networkidle0" }); await sleep(400);
    let st = await settings(p);
    assert(st.shopName === "இட்லி தோசை டீ கடை" && JSON.stringify(st.menu.map((m) => [m.id, m.price])) === JSON.stringify([["idli", 12], ["tea", 10]]) && !st.newDefaultsV196, "v19.6 existing phone: saved name + items untouched: " + JSON.stringify({ n: st.shopName, m: st.menu.map((m) => m.id) }));
    assert(!(await vis(p, "#menuEmpty")), "v19.6 existing phone: no empty-item card");
    assert(await p.evaluate(() => document.body.classList.contains("simple") && !!document.querySelector("#entryList .row") && document.querySelector("#entryList .row").getClientRects().length > 0), "v19.6 existing phone with items (simple screen, tiles hidden): today's entries shown, no empty card");
    assert(/சொல்லுங்க: இட்லி 2/.test(await p.$eval("#micHint", (e) => e.innerText)), "v19.6 existing phone: voice hint from its own first item");
    assert(await p.evaluate(() => document.getElementById("shopName").classList.contains("shop-ph")), "v19.6 existing phone with the old built-in name: shown as 'Add your shop name' (stored value kept)");
    // (b) an old phone that never saved a menu keeps the 6 built-in items
    await p.evaluate((S) => { const s = JSON.parse(localStorage.getItem(S)); delete s.menu; s.shopName = "Raja Vadapav"; localStorage.setItem(S, JSON.stringify(s)); }, SETTINGS);
    await p.reload({ waitUntil: "networkidle0" }); await sleep(400);
    st = await settings(p);
    assert(await p.evaluate(() => document.getElementById("shopName").textContent === "Raja Vadapav"), "v19.6 existing phone: own shop name shown as is");
    const n = await p.evaluate(() => { try { return window.KadaiLogic.normalizeMenu(undefined).length; } catch (e) { return -1; } });
    assert(n === 6, "v19.6 existing phone without a saved menu still gets the 6 old items (normalizeMenu unchanged)");
    await p.close();
  }
  assert(errs.length === 0, "v19.6: no JS errors: " + errs.join(" | "));
  console.log("v19.6 screen-chip checks passed");
};
