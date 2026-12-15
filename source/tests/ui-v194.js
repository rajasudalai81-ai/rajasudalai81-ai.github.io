"use strict";
/* v19.4 preview 7 browser checks:
   1. First-run guide on a brand-new install: 3 full-screen steps, one short line each, spoken aloud, Skip + Next, shown once, re-openable from ☰ More.
   2. One-time "What's new" card for an existing user (never on a fresh install); OK dismisses it for good.
   3. Credit (கடன்) tab: big "They owe me" card, big mic + small Type, people rows, person screen with Give / Received, ding + speak-back on credit saves.
   4. ☰ More: 2-column tiles without heavy borders that fit one screen; Summary: Close Day first, big numbers, the rest collapsed.
   Uses rawBrowser (so the guide / What's-new are NOT suppressed) and sets window.__KADAI_NO_INTRO__ itself where a page should not see them. */
module.exports.run = async function run(ctx) {
  const { rawBrowser, assert } = ctx;
  const url = ctx.url;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const SETTINGS = "kadai-tracker-settings-v3";
  const ENTRIES = "kadai-tracker-v3";
  const bizToday = () => new Date(Date.now() - 3 * 3600000).toLocaleDateString("en-CA", { timeZone: "Asia/Calcutta" });

  async function newPage(opts) {
    opts = opts || {};
    const page = await rawBrowser.newPage();
    await page.setViewport({ width: opts.width || 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message + " @ " + String(e.stack || "").split("\n").slice(1, 3).join(" ")));
    await page.evaluateOnNewDocument((noIntro) => {
      if (noIntro) window.__KADAI_NO_INTRO__ = true;
      window.__said = [];
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speak(u) { window.__said.push(u.text); }, cancel() {}, getVoices() { return []; } } });
      window.__ac = 0;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { const W = class extends AC { constructor(...a) { super(...a); window.__ac++; } }; window.AudioContext = W; window.webkitAudioContext = W; }
    }, !!opts.noIntro);
    return page;
  }
  const settings = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), SETTINGS);
  const entries = (p) => p.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k) || "[]"); return (Array.isArray(d) ? d : d.entries || []).filter((e) => !e.deleted); }, ENTRIES);
  const vis = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; }, sel);
  const jsClick = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
  const hideToast = (p) => p.evaluate(() => { const t = document.getElementById("toast"); if (t) t.classList.remove("show"); });
  const fillIn = (p, id, text) => p.evaluate((id, text) => { const el = document.getElementById(id); el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); }, id, text);
  const hideBanners = (p) => p.evaluate(() => { for (const id of ["installBanner", "storageBanner", "updateBanner", "backupBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
  async function fresh(p, lang) {
    await p.goto(url, { waitUntil: "networkidle0" });
    await p.evaluate(() => localStorage.clear());
    await p.goto(url, { waitUntil: "networkidle0" });
    await p.waitForSelector("#langFirst:not([hidden])");
    await p.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang || "ta");
    await p.waitForFunction(() => document.getElementById("langFirst").hidden);
  }
  async function skipWizard(p) {
    await p.waitForSelector("#shopFirst:not([hidden])");
    await jsClick(p, "#wizSkip");
    await p.waitForFunction(() => document.getElementById("shopFirst").hidden);
  }
  const creditSale = (id, name, amount, daysAgo) => { const d = new Date(Date.now() - 3 * 3600000 - (daysAgo || 0) * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Calcutta" }); return { id, type: "income", date: d, item: "இட்லி", qty: null, unit: "", unitPrice: null, amount, vehicleNo: "", note: "", payMode: "credit", customerName: name, createdAt: new Date().toISOString() }; };
  const cashSale = (id, amount) => ({ id, type: "income", date: bizToday(), item: "டீ", qty: null, unit: "", unitPrice: null, amount, vehicleNo: "", note: "", payMode: "cash", createdAt: new Date().toISOString() });
  async function seed(p, list) {
    await p.evaluate((k, list) => { localStorage.setItem(k, JSON.stringify(list)); }, ENTRIES, list);
    await p.reload({ waitUntil: "networkidle0" });
    await hideBanners(p);
  }

  /* ===== 1. first-run guide ===== */
  {
    const p = await newPage();
    await fresh(p, "ta");
    await skipWizard(p);
    await p.waitForSelector("#guide:not([hidden])");
    assert(await vis(p, "#guide") && await p.evaluate(() => document.body.classList.contains("guide-open")), "v19.4 guide: a brand-new install opens the guide full screen");
    const full = await p.evaluate(() => { const r = document.getElementById("guide").getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), innerWidth, innerHeight]; });
    assert(full[0] >= full[2] - 1 && full[1] >= full[3] - 1, "v19.4 guide: it covers the whole screen " + JSON.stringify(full));
    const steps = [];
    for (let i = 1; i <= 4; i++) { // v19.5: a 4th step asks the shop name + owner name
      const s = await p.evaluate(() => ({ step: document.getElementById("guide").getAttribute("data-step"), ta: document.getElementById("guideTa").textContent, en: document.getElementById("guideEn").textContent, art: document.getElementById("guideArt").innerText.length + document.querySelectorAll("#guideArt svg, #guideArt div").length, dots: document.querySelectorAll("#guideDots i").length, on: document.querySelectorAll("#guideDots i.on").length, skip: !document.getElementById("guideSkip").hidden, next: document.getElementById("guideNextTa").textContent }));
      steps.push(s);
      assert(s.step === String(i) && s.dots === 4 && s.on === 1 && s.art > 0, "v19.4 guide: step " + i + " of 4 with a picture and 4 dots: " + JSON.stringify(s));
      if (i < 4) { assert(s.skip, "v19.4 guide: Skip is there on step " + i); await jsClick(p, "#guideNext"); await sleep(80); }
    }
    assert(/இட்லி 5/.test(steps[0].ta) && /Idli 5/.test(steps[0].en), "v19.4 guide 1: tap the mic, say Idli 5: " + steps[0].ta);
    assert(/திரும்பப் பெறு/.test(steps[1].ta) && /Undo/.test(steps[1].en), "v19.4 guide 2: Mistake? tap Undo: " + steps[1].ta);
    assert(/கணக்கு முடி/.test(steps[2].ta) && /Close Day/i.test(steps[2].en), "v19.4 guide 3: at night Close Day: " + steps[2].ta);
    assert(steps.every((s) => s.ta.length <= 40), "v19.4 guide: one short line each");
    const said = await p.evaluate(() => window.__said);
    assert(said.length >= 3 && said.some((t) => /இட்லி 5/.test(t)) && said.some((t) => /கணக்கு முடி/.test(t)) && said.every((t) => !/ \/ /.test(t)), "v19.4 guide: each step is spoken aloud, in Tamil only: " + JSON.stringify(said));
    assert(await vis(p, "#guideSkip") && /ஆரம்பி|start/i.test(await p.$eval("#guideNext", (b) => b.textContent)), "v19.5 guide: the last (shop name) step can be skipped; the big button says Let's start");
    assert(/கடை பேர்/.test(steps[3].ta) && /shop name/i.test(steps[3].en), "v19.5 guide 4: say your shop name: " + steps[3].ta);
    await jsClick(p, "#guideNext");
    await p.waitForFunction(() => document.getElementById("guide").hidden);
    assert(!(await p.evaluate(() => document.body.classList.contains("guide-open"))), "v19.4 guide: closes after the last step");
    const st = await settings(p);
    assert(st.guideSeen === true && !st.guidePending, "v19.4 guide: remembered as seen: " + JSON.stringify({ seen: st.guideSeen, pending: st.guidePending }));
    assert(!(await vis(p, "#whatsNew")), "v19.4 guide: a fresh install never sees the What's new card");
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(300);
    assert(!(await vis(p, "#guide")) && !(await vis(p, "#whatsNew")), "v19.4 guide: not shown again after a reload (shown once)");
    // re-open from ☰ More
    await jsClick(p, "#navMore");
    await p.waitForSelector("#moreSheet:not([hidden])");
    await jsClick(p, '#moreList [data-more="guide"]');
    await p.waitForSelector("#guide:not([hidden])");
    assert((await p.evaluate(() => document.getElementById("guide").getAttribute("data-step"))) === "1", "v19.4 guide: ☰ More → Guide opens it again from step 1");
    await jsClick(p, "#guideSkip");
    await p.waitForFunction(() => document.getElementById("guide").hidden);
    assert(!(await vis(p, "#guide")), "v19.4 guide: Skip closes it at once");
    await p.close();
  }
  {
    // speak-back OFF → silent guide
    const p = await newPage();
    await fresh(p, "en");
    await p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k) || "{}"); s.speakBack = false; localStorage.setItem(k, JSON.stringify(s)); }, SETTINGS);
    await p.reload({ waitUntil: "networkidle0" });
    await skipWizard(p).catch(() => {});
    await p.waitForSelector("#guide:not([hidden])");
    assert((await p.evaluate(() => window.__said.length)) === 0, "v19.4 guide: nothing is spoken when speak-back is off");
    assert((await p.evaluate(() => document.getElementById("guideTa").textContent)) === "Tap the mic, say 'Idli 5'" && !(await vis(p, "#guideEn")), "v19.4 guide (English): one line only");
    await p.close();
  }

  /* ===== 2. What's new for an existing user ===== */
  {
    const p = await newPage();
    await p.goto(url, { waitUntil: "networkidle0" });
    await p.evaluate((k, e, s) => { localStorage.clear(); localStorage.setItem(s, JSON.stringify({ lang: "ta" })); localStorage.setItem(k, JSON.stringify(e)); }, ENTRIES, [cashSale("w1", 50)], SETTINGS);
    await p.reload({ waitUntil: "networkidle0" });
    await p.waitForSelector("#whatsNew:not([hidden])");
    const wn = await p.evaluate(() => ({ lines: document.querySelectorAll("#whatsNew .wn-row, #whatsNew li, #whatsNew .wn-line").length, txt: document.getElementById("whatsNew").innerText.replace(/\s+/g, " "), ok: !!document.getElementById("whatsNewOk") }));
    assert(wn.lines === 3 && wn.ok, "v19.4 what's new: exactly 3 lines and one OK button: " + JSON.stringify(wn));
    assert(/மைக்/.test(wn.txt) && /UPI/.test(wn.txt) && /Settings/.test(wn.txt), "v19.4 what's new: big mic + sound / UPI default / item buttons in Settings: " + wn.txt);
    assert(!(await vis(p, "#guide")), "v19.4 what's new: an existing user does not get the guide");
    await jsClick(p, "#whatsNewOk");
    await p.waitForFunction(() => document.getElementById("whatsNew").hidden);
    assert((await settings(p)).introV194 === true, "v19.4 what's new: OK is remembered");
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(300);
    assert(!(await vis(p, "#whatsNew")) && !(await vis(p, "#guide")), "v19.4 what's new: never shown again");
    await p.close();
  }

  /* ===== 3. Credit tab ===== */
  {
    const p = await newPage({ noIntro: true });
    await fresh(p, "ta");
    await skipWizard(p).catch(() => {});
    await hideBanners(p);
    await seed(p, [creditSale("c1", "முருகன்", 80, 1), creditSale("c2", "ரவி", 200, 3), creditSale("c3", "குமார்", 120, 2)]);
    await jsClick(p, "#navKadan");
    await p.waitForSelector("#panelKadan:not([hidden])");
    await sleep(250);
    const hero = await p.evaluate(() => { const t = document.getElementById("twRecTile"); const r = t.getBoundingClientRect(); return { txt: t.innerText.replace(/\s+/g, " "), h: Math.round(r.height), w: Math.round(r.width), fs: parseFloat(getComputedStyle(document.getElementById("twRec")).fontSize), bg: getComputedStyle(t).backgroundImage.slice(0, 40) }; });
    assert(/நமக்கு வர வேண்டியது/.test(hero.txt) && /They owe me/.test(hero.txt) && /₹400/.test(hero.txt), "v19.4 credit: one big 'They owe me' card with the total: " + hero.txt);
    assert(hero.fs >= 38 && hero.w >= 330 && /gradient/.test(hero.bg), "v19.4 credit: the total is a big number on a gradient card " + JSON.stringify(hero));
    assert(await vis(p, "#micCredit") && (await p.$eval("#micCredit", (e) => e.getBoundingClientRect().width)) >= 120, "v19.4 credit: a big mic is on the Credit tab");
    assert(await vis(p, "#btnKTypeToggle") && !(await vis(p, "#kEntry")), "v19.4 credit: a small ⌨ Type button, the text box starts hidden");
    const rows = await p.evaluate(() => [...document.querySelectorAll("#peopleView .pp-row")].map((r) => ({ av: !!r.querySelector(".av, .pp-av, [class*=av]"), name: r.querySelector("strong").textContent, amt: r.querySelector(".pp-amt").firstChild.textContent, cls: r.querySelector(".pp-amt").className, sub: r.querySelector(".pp-main small").textContent, h: Math.round(r.getBoundingClientRect().height) })));
    assert(rows.length === 3 && rows.every((r) => r.av && /₹/.test(r.amt) && /\d\d-\d\d-\d{4}/.test(r.sub) && r.h >= 56), "v19.4 credit: people are simple rows (avatar, name, amount, last date): " + JSON.stringify(rows));
    assert(rows[0].name === "ரவி" || rows.some((r) => r.name === "ரவி"), "v19.4 credit: Ravi is in the list");
    // typed credit with ding + speak-back
    await p.evaluate(() => { window.__said.length = 0; });
    await jsClick(p, "#btnKTypeToggle");
    await p.waitForSelector("#kEntry", { visible: true });
    const ac0 = await p.evaluate(() => window.__ac);
    await fillIn(p, "kEntry", "முருகன் 50 கடன்");
    await jsClick(p, "#kQuickBtn");
    await p.waitForFunction(() => /₹450/.test(document.getElementById("twRecTile").innerText), {}, );
    const sp1 = await p.evaluate(() => window.__said.slice());
    assert(sp1.some((t) => /முருகன்/.test(t) && /50/.test(t) && /கடன்/.test(t)), "v19.4 credit: the save is spoken back ('முருகன், 50 ரூபாய் கடன்'): " + JSON.stringify(sp1));
    assert((await p.evaluate(() => window.__ac)) > ac0, "v19.4 credit: the ding plays on a credit save");
    const es = await entries(p);
    assert(es.some((e) => e.customerName === "முருகன்" && Number(e.amount) === 50 && e.payMode === "credit"), "v19.4 credit: 'முருகன் 50 கடன்' is a credit entry for Murugan");
    await hideToast(p);
    // payment received
    await p.evaluate(() => { window.__said.length = 0; });
    await fillIn(p, "kEntry", "முருகன் 30 கொடுத்தார்");
    await jsClick(p, "#kQuickBtn");
    await p.waitForFunction(() => /₹420/.test(document.getElementById("twRecTile").innerText));
    const sp2 = await p.evaluate(() => window.__said.slice());
    assert(sp2.some((t) => /முருகன்/.test(t) && /30/.test(t)), "v19.4 credit: 'முருகன் 30 கொடுத்தார்' lowers what Murugan owes (₹420 total) and is spoken: " + JSON.stringify(sp2));
    await hideToast(p);
    // person screen: two big buttons
    await p.evaluate(() => { [...document.querySelectorAll("#peopleView .pp-row")].find((r) => r.querySelector("strong").textContent === "ரவி").click(); });
    await p.waitForSelector("#plGive, #plGave", { visible: true });
    const pl = await p.evaluate(() => { const g = document.getElementById("plGave"), r = document.getElementById("plGot"); const bg = g.getBoundingClientRect(), br = r.getBoundingClientRect(); return { g: g.innerText.replace(/\s+/g, " "), r: r.innerText.replace(/\s+/g, " "), gh: Math.round(bg.height), rh: Math.round(br.height), gw: Math.round(bg.width), amt: document.getElementById("plAmt").textContent, hist: document.querySelectorAll("#plBody .pl-tx, .pl-tx").length }; });
    assert(/கடன் கொடு/.test(pl.g) && /Give/.test(pl.g) && /வாங்கு/.test(pl.r) && /Received/.test(pl.r) && pl.gh >= 56 && pl.rh >= 56 && pl.gw >= 140, "v19.4 person: two big buttons கடன் கொடு / வாங்கு (Give / Received): " + JSON.stringify(pl));
    assert(pl.amt === "₹200" && pl.hist >= 1, "v19.4 person: the balance and a clean history: " + JSON.stringify(pl));
    // Received ₹50 from Ravi through the big button
    await p.evaluate(() => { window.__said.length = 0; });
    await jsClick(p, "#plGot");
    await p.waitForSelector("#mvAmt", { visible: true });
    await fillIn(p, "mvAmt", "50");
    await jsClick(p, '#dlgActions [data-dlgact="1"]');
    await p.waitForFunction(() => document.getElementById("plAmt").textContent === "₹150");
    const sp3 = await p.evaluate(() => window.__said.slice());
    assert(sp3.some((t) => /ரவி/.test(t) && /50/.test(t)), "v19.4 person: Received ₹50 → ₹150 left and the save is spoken: " + JSON.stringify(sp3));
    await jsClick(p, "#plBack");
    await p.waitForFunction(() => !document.getElementById("plBack") || document.getElementById("plBack").getClientRects().length === 0 || document.getElementById("peopleView").getClientRects().length > 0);
    // old controls still exist
    for (const id of ["twRecTile", "twPayTile", "kadanBookWrap", "peopleView", "timelineView", "twViews", "twPills"]) assert(await p.$("#" + id), "v19.4 credit: id kept #" + id);
    await p.close();
  }
  {
    // empty Credit tab: a calm zero state, no JS errors
    const p = await newPage({ noIntro: true });
    await fresh(p, "ta");
    await skipWizard(p).catch(() => {});
    await jsClick(p, "#navKadan");
    await p.waitForSelector("#panelKadan:not([hidden])");
    const z = await p.evaluate(() => document.getElementById("twRecTile").innerText.replace(/\s+/g, " "));
    assert(/₹0/.test(z), "v19.4 credit: empty state shows ₹0: " + z);
    assert(await vis(p, "#micCredit"), "v19.4 credit: the mic is there even when nobody owes anything");
    await p.close();
  }

  /* ===== 4. ☰ More + Summary ===== */
  {
    const p = await newPage({ noIntro: true });
    await fresh(p, "ta");
    await skipWizard(p).catch(() => {});
    await seed(p, [cashSale("s1", 250), creditSale("s2", "ரவி", 30, 0)]);
    await jsClick(p, "#navMore");
    await p.waitForSelector("#moreSheet:not([hidden])");
    await sleep(250);
    const mo = await p.evaluate(() => {
      const items = [...document.querySelectorAll("#moreList .more-item")].filter((e) => e.getClientRects().length);
      const sh = document.getElementById("moreSheet");
      const r = sh.getBoundingClientRect();
      const first = items[0].getBoundingClientRect(), second = items[1].getBoundingClientRect();
      const cs = getComputedStyle(items[0]);
      return { n: items.length, cols: first.top === second.top ? 2 : 1, border: cs.borderTopWidth, fits: sh.scrollHeight <= sh.clientHeight + 1, bottom: Math.round(Math.max(...items.map((e) => e.getBoundingClientRect().bottom))), ih: innerHeight, ico: !!items[0].querySelector(".mi-ico"), labels: items.map((e) => e.querySelector(".ta").textContent), guide: !!document.querySelector('#moreList [data-more="guide"]') };
    });
    assert(mo.cols === 2 && mo.border === "0px" && mo.ico && mo.guide, "v19.4 more: 2-column borderless tiles with an icon and a Guide tile: " + JSON.stringify(mo));
    assert(mo.fits && mo.bottom <= mo.ih, "v19.4 more: all tiles fit one phone screen without scrolling: " + JSON.stringify({ fits: mo.fits, bottom: mo.bottom, ih: mo.ih }));
    assert(mo.labels.every((l) => l.split(/[\s/]+/).filter(Boolean).length <= 2), "v19.4 more: 1–2 word labels: " + JSON.stringify(mo.labels));
    await jsClick(p, "#closeMore");
    await jsClick(p, '.tabbar [data-tab="Summary"]').catch(() => {});
    // Summary via More
    await jsClick(p, "#navMore");
    await p.waitForSelector("#moreSheet:not([hidden])");
    await jsClick(p, '#moreList [data-more="summary"]');
    await p.waitForSelector("#panelSummary:not([hidden])");
    await sleep(250);
    const su = await p.evaluate(() => {
      const top = (id) => { const e = document.getElementById(id); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      const more = document.getElementById("sumMore");
      return { close: top("btnCloseDay"), eod: top("eodCard"), more: top("sumMore"), open: more.open, galla: more.contains(document.getElementById("gallaCard")), wa: more.contains(document.getElementById("btnWhatsApp")), vfs: parseFloat(getComputedStyle(document.querySelector("#eodCard .eod-v")).fontSize), txt: document.getElementById("eodCard").innerText.replace(/\s+/g, " ") };
    });
    assert(su.close < su.eod && su.eod < su.more, "v19.4 summary: Close Day first, then the big numbers, then the rest: " + JSON.stringify(su));
    assert(!su.open && su.galla && su.wa, "v19.4 summary: the rest (cash box, WhatsApp, reports) is collapsed in 'More': " + JSON.stringify(su));
    assert(su.vfs >= 40 && /₹280/.test(su.txt), "v19.4 summary: today's profit is a big number: " + su.txt + " / " + su.vfs + "px");
    await jsClick(p, "#sumMore > summary");
    await sleep(150);
    assert(await vis(p, "#gallaCard"), "v19.4 summary: opening 'More' shows the cash box");
    await p.close();
  }

  /* ===== 5. backup strip: Tamil line + small English line, only after 3 days ===== */
  {
    const p = await newPage({ noIntro: true });
    await fresh(p, "ta");
    await skipWizard(p).catch(() => {});
    await p.evaluate((k, list) => { localStorage.setItem(k, JSON.stringify(list)); }, ENTRIES, [creditSale("b1", "ரவி", 30, 4)]);
    await p.reload({ waitUntil: "networkidle0" });
    await p.waitForSelector("#backupBanner:not([hidden])");
    const bk = await p.evaluate(() => ({ ta: document.querySelector("#backupBanner .bk-text .ta").textContent, en: (document.querySelector("#backupBanner .bk-text .en") || {}).textContent }));
    assert(/காப்பு இல்லை/.test(bk.ta) && /No backup yet|days without backup/.test(bk.en || ""), "v19.4 backup strip: Tamil line + English line: " + JSON.stringify(bk));
    await p.evaluate((k, list) => { localStorage.setItem(k, JSON.stringify(list)); }, ENTRIES, [creditSale("b2", "ரவி", 30, 0)]);
    await p.reload({ waitUntil: "networkidle0" });
    assert(!(await vis(p, "#backupBanner")), "v19.4 backup strip: not shown while the data is under 3 days old");
    await p.close();
  }

  /* ===== no JS errors ===== */
  assert(errs.length === 0, "v19.4: no JS errors: " + errs.join(" | "));
  console.log("v19.4 browser checks passed");
};
