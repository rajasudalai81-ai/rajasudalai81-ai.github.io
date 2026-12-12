"use strict";
/* v13 browser checks: the in-app user manual (Read + Watch), Hindi/Marathi without Tamil, the practice shop never touching real data,
   the Back button, help.html, offline use. Called from ui-smoke.js:  await require("./ui-v13").run(ctx) */
const path = require("path");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root } = ctx;
  const ENTRIES = "kadai-tracker-v3";
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const newCtx = () => (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  const errs = [];
  const base = url.replace(/index\.html.*$/, "");
  async function newPage(bctx) {
    const page = await bctx.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    // a pretend speech engine: records what would be spoken, finishes quickly
    await page.evaluateOnNewDocument(() => {
      window.__spoken = [];
      class U { constructor(t) { this.text = t; this.lang = ""; } }
      window.SpeechSynthesisUtterance = U;
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
        getVoices: () => [], cancel: () => {}, pause() {}, resume() {},
        speak: (u) => { window.__spoken.push({ text: u.text, lang: u.lang }); setTimeout(() => u.onend && u.onend(), 60); }
      } });
    });
    return page;
  }
  async function fresh(page, lang) {
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.waitForSelector("#langFirst:not([hidden])");
    await page.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang || "en");
    await page.waitForFunction(() => document.getElementById("langFirst").hidden);
    await page.evaluate(() => { const w = document.getElementById("shopFirst"); if (w && !w.hidden) document.getElementById("wizSkip").click(); }); // v18: skip the shop wizard
  }
  const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); if (!b) throw new Error("no " + s); b.scrollIntoView({ block: "center" }); b.click(); }, sel);
  const visible = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden"; }, sel);
  const back = async (page, ms) => { await page.evaluate(() => history.back()).catch(() => {}); await sleep(ms || 260); };
  const tamilIn = (page, rootSel) => page.evaluate((rs) => {
    const bad = [];
    const walker = document.createTreeWalker(document.querySelector(rs) || document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!/[\u0B80-\u0BFF]/.test(n.textContent)) continue;
      const el = n.parentElement;
      if (!el || el.closest(".kh-langs")) continue; // the language names themselves (தமிழ் / हिन्दी) stay in their own script
      const st = getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || el.getClientRects().length === 0) continue;
      bad.push(n.textContent.trim().slice(0, 40));
    }
    return bad;
  }, rootSel || "body");
  const frameTamil = (page) => page.evaluate(() => {
    const d = document.querySelector(".kh-pl iframe").contentDocument, bad = [];
    const walker = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!/[\u0B80-\u0BFF]/.test(n.textContent)) continue;
      const el = n.parentElement, st = d.defaultView.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || el.getClientRects().length === 0) continue;
      bad.push(n.textContent.trim().slice(0, 40));
    }
    return bad;
  });
  const counter = (page) => page.evaluate(() => (document.querySelector(".kh-pl .kh-cnt") || {}).textContent || "");
  const waitCount = (page, c, to) => page.waitForFunction((c) => ((document.querySelector(".kh-pl .kh-cnt") || {}).textContent || "").trim() === c, { timeout: to || 15000 }, c);

  /* ================= 1. Read: menu, a section, Back button, Settings entry ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "ta");
    assert(await visible(p, "#btnHelp"), "v13 help: the ? button is on the Today header");
    await click(p, "#btnHelp");
    await p.waitForSelector("#help:not([hidden]) .kh-card");
    assert((await p.$$eval("#help .kh-card", (a) => a.length)) === 12, "v13 help: menu lists 12 sections");
    assert((await p.$$eval("#help [data-watch]", (a) => a.length)) === 10, "v13 help: 10 sections have a Watch button");
    assert((await p.$$eval("#help [data-read]", (a) => a.length)) === 12, "v13 help: all sections have a Read button");
    await p.screenshot({ path: path.join(root, "shot-v13-help-menu.png") });
    await click(p, '[data-read="voice"]');
    await p.waitForSelector("#help .kh-sec");
    await p.waitForFunction(() => { const i = document.querySelector("#help img[data-img]"); return i && /^data:image\/webp/.test(i.src) && i.naturalWidth > 0; });
    assert((await p.$$eval("#help .kh-steps li", (a) => a.length)) === 9, "v13 help: voice section shows its 9 steps");
    assert(await visible(p, '#help [data-watch="voice"]'), "v13 help: a Watch button inside the section");
    await p.evaluate(() => document.querySelector("#help .kh-steps").scrollIntoView({ block: "start" }));
    await sleep(150);
    await p.screenshot({ path: path.join(root, "shot-v13-read.png") });
    await p.evaluate(() => document.querySelector("#help .kh-sec").scrollIntoView({ block: "start" }));
    await sleep(100);
    await p.screenshot({ path: path.join(root, "shot-v13-read-top.png") });
    await back(p);
    assert((await visible(p, "#help")) && (await p.$$eval("#help .kh-card", (a) => a.length)) === 12, "v13 back: Back goes from a section to the menu");
    await back(p);
    assert(!(await visible(p, "#help")), "v13 back: second Back closes Help");
    // Settings button
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    await click(p, "#btnHelpSet");
    await p.waitForSelector("#help:not([hidden]) .kh-card");
    await click(p, '#help [data-act="close"]');
    await sleep(200);
    assert(!(await visible(p, "#help")), "v13 help: the Close button closes Help");
    await p.close();
    await bctx.close();
  }

  /* ================= 2. Hindi / Marathi / English: no Tamil in the manual, the sections or the captions ================= */
  for (const lang of ["hi", "mr", "en"]) {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, lang);
    await click(p, "#btnHelp");
    await p.waitForSelector("#help:not([hidden]) .kh-card");
    if (lang !== "en") assert((await tamilIn(p, "#help")).length === 0, "v13 " + lang + ": Help menu has no Tamil: " + JSON.stringify(await tamilIn(p, "#help")));
    for (const id of ["setup", "typing", "voice", "undo", "kadan", "suppliers", "stock", "galla", "summary", "backup", "install", "faq"]) {
      await click(p, '[data-read="' + id + '"]');
      await p.waitForSelector("#help .kh-sec");
      const bad = await tamilIn(p, "#help");
      assert(bad.length === 0, "v13 " + lang + ": section " + id + " has no Tamil: " + JSON.stringify(bad));
      await click(p, '#help [data-act="home"]');
      await p.waitForSelector("#help .kh-card");
    }
    if (lang !== "en") {
      // captions + the practice shop while playing
      await click(p, '[data-watch="kadan"]');
      await p.waitForSelector(".kh-pl iframe");
      await waitCount(p, "2 / 8");
      const bad = await tamilIn(p, ".kh-pl");
      assert(bad.length === 0, "v13 " + lang + ": Watch player has no Tamil: " + JSON.stringify(bad));
      const spoken = await p.evaluate(() => window.__spoken);
      assert(spoken.length >= 1 && spoken.every((s) => s.lang === (lang === "hi" ? "hi-IN" : "mr-IN")), "v13 " + lang + ": narration uses " + lang + " voice code", JSON.stringify(spoken[0]));
      assert(!/[\u0B80-\u0BFF]/.test(spoken.map((s) => s.text).join(" ")), "v13 " + lang + ": spoken text has no Tamil");
      const fb = await frameTamil(p);
      assert(fb.length === 0, "v13 " + lang + ": practice shop shows no Tamil: " + JSON.stringify(fb));
    }
    await p.close();
    await bctx.close();
  }

  /* ================= 3. Watch: play / pause / next / prev, highlight, narration, real data untouched ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "ta");
    // some real data that must stay exactly as it is
    await p.evaluate(() => {
      const q = document.getElementById("quickEntry"); q.value = "tea 10 rupees"; q.dispatchEvent(new Event("input", { bubbles: true }));
      document.getElementById("quickBtn").click();
    });
    await sleep(500);
    const realBefore = await p.evaluate((k) => localStorage.getItem(k), ENTRIES);
    assert(realBefore && realBefore.length > 10, "v13 watch: real entry exists before the demo");
    await click(p, "#btnHelp");
    await p.waitForSelector("#help:not([hidden]) .kh-card");
    await click(p, '[data-watch="typing"]');
    await p.waitForSelector(".kh-pl iframe");
    await waitCount(p, "1 / 7");
    await p.waitForFunction(() => { const f = document.querySelector(".kh-pl iframe"); return f && f.contentWindow.__kadaiDemoApi && f.contentWindow.__kadaiDemoApi.ready; });
    assert(await p.evaluate(() => !!document.querySelector(".kh-pl iframe").contentDocument.querySelector("body.demo")), "v13 watch: the practice shop runs in demo mode");
    await p.waitForFunction(() => !!document.querySelector(".kh-pl iframe").contentDocument.getElementById("__khhl"), { timeout: 8000 });
    assert(true, "v13 watch: a highlight box appears");
    const capTa = await p.$eval("#kh-cap", (e) => e.textContent);
    assert(/[\u0B80-\u0BFF]/.test(capTa) && /[A-Za-z]/.test(capTa), "v13 watch: caption is Tamil with small English under it");
    const nShop0 = await p.evaluate(() => document.querySelector(".kh-pl iframe").contentDocument.querySelectorAll("#entryList .row").length);
    await waitCount(p, "3 / 7");
    // pause → the counter must hold still
    await click(p, '.kh-pl [data-pl="play"]');
    const paused = await counter(p);
    await sleep(2600);
    assert((await counter(p)) === paused, "v13 watch: Pause stops the steps (" + paused + ")");
    assert((await p.$eval('.kh-pl [data-pl="play"]', (e) => e.textContent)) === "▶", "v13 watch: the pause button turns into play");
    // next
    await click(p, '.kh-pl [data-pl="next"]');
    await sleep(900);
    const afterNext = await counter(p);
    assert(afterNext !== paused && /^\d \/ 7$/.test(afterNext.trim()), "v13 watch: Next moves on (" + paused + " → " + afterNext + ")");
    // prev (reloads the practice shop and replays the earlier steps)
    await click(p, '.kh-pl [data-pl="prev"]');
    await p.waitForFunction((a) => ((document.querySelector(".kh-pl .kh-cnt") || {}).textContent || "").trim() !== a, { timeout: 12000 }, afterNext);
    const afterPrev = await counter(p);
    assert(parseInt(afterPrev) < parseInt(afterNext), "v13 watch: Previous goes back (" + afterNext + " → " + afterPrev + ")");
    await p.screenshot({ path: path.join(root, "shot-v13-watch.png") });
    // resume and let it run to the end
    await click(p, '.kh-pl [data-pl="play"]');
    await p.waitForSelector('.kh-pl [data-pl="replay"]', { timeout: 40000 });
    const nShop1 = await p.evaluate(() => document.querySelector(".kh-pl iframe").contentDocument.querySelectorAll("#entryList .row").length);
    assert(nShop1 > nShop0, "v13 watch: the demo typed entries into the practice shop (" + nShop0 + " → " + nShop1 + ")");
    const realAfter = await p.evaluate((k) => localStorage.getItem(k), ENTRIES);
    assert(realAfter === realBefore, "v13 watch: your real entries are untouched by the demo");
    assert(await p.evaluate(() => document.querySelector(".kh-pl iframe").contentWindow.localStorage !== window.localStorage), "v13 watch: the practice shop has its own storage");
    const spoken = await p.evaluate(() => window.__spoken);
    assert(spoken.length >= 7 && spoken.every((s) => s.lang === "ta-IN"), "v13 watch: narration spoke the steps in ta-IN (" + spoken.length + ")");
    // sound toggle
    await click(p, '.kh-pl [data-pl="snd"]');
    assert((await p.$eval('.kh-pl [data-pl="snd"]', (e) => e.textContent)) === "🔇", "v13 watch: sound can be turned off");
    // Back closes the player first, then Help stays
    await back(p);
    assert(!(await visible(p, ".kh-pl")) && (await visible(p, "#help")), "v13 back: Back closes the player but keeps Help open");
    await back(p);
    assert(!(await visible(p, "#help")), "v13 back: then Back closes Help");
    // everything in the real app is still fine after the demo
    assert(await visible(p, "#btnAdd") && await visible(p, "#quickEntry"), "v13 watch: the real app still works after the demo");
    // each Watch section can at least start: practice shop loads, every highlighted item exists
    await p.close();
    await bctx.close();
  }

  /* ================= 4. every Watch section: practice shop loads and steps run in all 4 languages (fast walk) ================= */
  {
    const bctx = await newCtx();
    const H = require("../help-core.js");
    for (const lang of ["ta", "en", "hi", "mr"]) {
      for (const sec of H.SECTIONS.filter((s) => s.demo)) {
        const p = await newPage(bctx);
        await p.goto(base + "index.html?demo=1&lang=" + lang, { waitUntil: "networkidle0" });
        const rep = await p.evaluate(async (id, lang) => KadaiHelp.walk(window, KadaiHelp.byId(id), lang), sec.id, lang);
        const bad = rep.filter((r) => r.sel && (!r.found || !r.visible));
        assert(bad.length === 0, "v13 walk " + lang + "/" + sec.id + ": every highlighted item is on screen " + JSON.stringify(bad));
        assert(await p.evaluate(() => !!window.__kadaiDemoApi && document.body.classList.contains("demo")), "v13 walk " + lang + "/" + sec.id + ": demo mode on");
        await p.close();
      }
    }
    await bctx.close();
  }

  /* ================= 5. help.html (readable outside the app) ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    for (const lang of ["ta", "hi", "mr", "en"]) {
      await p.goto(base + "help.html?lang=" + lang, { waitUntil: "networkidle0" });
      await p.waitForSelector(".kh-sec");
      assert((await p.$$eval(".kh-sec", (a) => a.length)) === 12, "v13 help.html " + lang + ": lists all 12 sections");
      assert((await p.$eval("html", (e) => e.lang)) === lang, "v13 help.html " + lang + ": page language");
      await p.waitForFunction(() => Array.prototype.every.call(document.querySelectorAll("img[data-img]"), (i) => !i.getAttribute("src") || i.naturalWidth > 0), { timeout: 8000 }).catch(() => {});
      assert((await p.$$eval("img[data-img]", (a) => a.filter((i) => /^data:image\/webp/.test(i.src)).length)) >= 1, "v13 help.html " + lang + ": pictures load");
      if (lang === "hi" || lang === "mr") {
        const bad = await tamilIn(p, "body");
        assert(bad.length === 0, "v13 help.html " + lang + ": no Tamil: " + JSON.stringify(bad));
      }
      assert((await p.$$eval('[data-act="print"],[data-act="share"]', (a) => a.length)) === 2, "v13 help.html " + lang + ": Print and Share buttons");
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "v13 help.html " + lang + ": no sideways scrolling on a phone");
    }
    await p.goto(base + "help.html?lang=en#kh-s-kadan", { waitUntil: "networkidle0" });
    await sleep(300);
    assert(await p.evaluate(() => { const r = document.getElementById("kh-s-kadan").getBoundingClientRect(); return r.top < 300 && r.top > -50; }), "v13 help.html: a #section link scrolls to it");
    await p.screenshot({ path: path.join(root, "shot-v13-help-page.png") });
    await p.close();
    await bctx.close();
  }

  /* ================= 6. offline: manual and practice shop come from the cache ================= */
  if (!ctx.LIVE_URL || /^https:/.test(url)) {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.waitForFunction(async () => { const ks = await caches.keys(); for (const k of ks) { const c = await caches.open(k); if (await c.match(new URL("help-img-en.js", location.href)) && await c.match(new URL("help-core.js", location.href))) return true; } return false; }, { timeout: 15000 });
    await p.setOfflineMode(true);
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForSelector("#btnHelp");
    await click(p, "#btnHelp");
    await p.waitForSelector("#help:not([hidden]) .kh-card");
    await click(p, '[data-read="typing"]');
    await p.waitForFunction(() => { const i = document.querySelector("#help img[data-img]"); return i && /^data:image\/webp/.test(i.src); }, { timeout: 8000 });
    assert(true, "v13 offline: manual and its picture open with no internet");
    await click(p, '#help [data-watch="typing"]');
    await p.waitForFunction(() => { const f = document.querySelector(".kh-pl iframe"); return f && f.contentWindow.__kadaiDemoApi && f.contentWindow.__kadaiDemoApi.ready; }, { timeout: 12000 });
    assert(true, "v13 offline: the practice shop loads with no internet");
    await p.setOfflineMode(false);
    await p.close();
    await bctx.close();
  }

  assert(errs.length === 0, "v13: no JS errors on the help pages: " + errs.join(" | "));
  console.log("v13 UI checks passed");
};
