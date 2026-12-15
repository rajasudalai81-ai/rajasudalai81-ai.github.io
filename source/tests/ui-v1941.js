"use strict";
/* v19.4.1 browser checks — "every Tamil / Hindi / Marathi word has a small English line":
   1. In ta / hi / mr, every visible non-English text node on every main screen and state (Today, toast + UPI→Cash + Undo, voice not-understood card,
      type box, Sale / Expense forms, edit / delete dialogs, Credit tab, person page + Give / Received dialogs, ☰ More, Summary / Close day, Settings with
      every section open, full screen, Backup / Restore, theme + language sheets, Help, first-run guide, What's new, empty screens) has an English line
      (tests/en-audit-fn.js). Allowed without English: numbers, ₹ amounts, dates and names the owner typed ([data-user]).
   2. The English screen never doubles the words (no visible .en lines).
   3. Phones that had the lines switched off by the old v19 – v19.3 default get them back once; a choice made after that is kept.
   4. The audit itself flags a planted Tamil-only label (so it cannot silently pass). */
const fs = require("fs");
const path = require("path");
module.exports.run = async function run(ctx) {
  const { browser, rawBrowser, assert } = ctx;
  const url = ctx.url;
  const FN = fs.readFileSync(path.join(__dirname, "en-audit-fn.js"), "utf8");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const SETTINGS = "kadai-tracker-settings-v3";
  const ENTRIES = "kadai-tracker-v3";
  const bizToday = () => new Date(Date.now() - 3 * 3600000).toLocaleDateString("en-CA", { timeZone: "Asia/Calcutta" });
  const C = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  const FSR = (p) => p.evaluate(() => { class F { constructor() { window.__fsr = this; } start() { setTimeout(() => { this.onstart && this.onstart(); }, 10); } stop() {} abort() {} } window.SpeechRecognition = F; window.webkitSpeechRecognition = F; });
  const say = async (p, text, mic) => {
    await FSR(p); await C(p, mic); await sleep(300);
    await p.evaluate((t) => { const f = window.__fsr; const r = [{ transcript: t, confidence: 0.9 }]; r.isFinal = true; f.onresult({ resultIndex: 0, results: [r] }); }, text);
    await sleep(300); await C(p, mic); await sleep(1200);
  };
  const audit = (p) => p.evaluate(FN + '("body")');

  async function newPage(b) {
    const page = await (b || browser).newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    await page.evaluateOnNewDocument(() => {
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speak() {}, cancel() {}, getVoices() { return []; } } });
    });
    return page;
  }
  /** a shop with sales, an expense and four people on credit, in language `lang` */
  async function shop(p, lang, opts) {
    opts = opts || {};
    await p.goto(url, { waitUntil: "networkidle0" });
    await p.evaluate((S, E, lang, day, opts) => {
      localStorage.clear();
      const ago = (d) => { const t = new Date(Date.parse(day + "T12:00:00+05:30") - d * 86400000); return t.toISOString().slice(0, 10); };
      const s = { lang, guideSeen: true, introV194: !opts.whatsnew, lastBackup: new Date().toISOString(), enSubV1941: true };
      if (opts.guide) { delete s.guideSeen; s.guidePending = true; }
      localStorage.setItem(S, JSON.stringify(s));
      if (opts.empty) { localStorage.setItem(E, "[]"); return; }
      const at = (date, h) => new Date(Date.parse(date + "T" + h + ":00+05:30")).toISOString();
      const mk = (id, type, item, qty, price, amount, payMode, name, h) => ({ id, type, date: day, item, qty, unit: "", unitPrice: price, amount, vehicleNo: "", note: "", payMode, customerName: name || "", createdAt: at(day, h) });
      const cr = (id, date, name, amount, h) => ({ id, type: "income", date, item: "வரவு", qty: null, unit: "", unitPrice: null, amount, vehicleNo: "", note: "", payMode: "credit", customerName: name, createdAt: at(date, h) });
      localStorage.setItem(E, JSON.stringify([
        mk("s1", "income", "இட்லி", 2, 10, 20, "cash", "", "07:40"), mk("s2", "income", "டீ", 2, 10, 20, "upi", "", "08:05"),
        mk("s3", "income", "இட்லி", 3, 10, 30, "credit", "ரவி", "09:10"), mk("s4", "expense", "பால்", null, null, 60, "cash", "", "09:30"),
        cr("c1", ago(1), "முருகன்", 50, "16:20"), cr("c2", ago(3), "குமார்", 120, "12:05"), cr("c3", ago(5), "லட்சுமி", 200, "18:40")]));
    }, SETTINGS, ENTRIES, lang, bizToday(), opts);
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(500);
  }
  const typeSave = async (p, text) => { await C(p, "#btnTypeToggle"); await p.evaluate((t) => { const q = document.getElementById("quickEntry"); q.value = t; document.getElementById("quickBtn").click(); }, text); await sleep(600); };
  const openPerson = async (p) => { await C(p, '.tabbar [data-tab="Kadan"]'); await sleep(400); await C(p, "#panelKadan [data-person]"); await sleep(500); };
  const STATES = [
    ["Today", {}, async () => {}],
    ["Today (bottom)", {}, async (p) => { await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(300); }],
    ["toast after a save", {}, async (p) => { await typeSave(p, "இட்லி 5"); }],
    ["toast after UPI → Cash", {}, async (p) => { await typeSave(p, "இட்லி 5"); await C(p, "#toastPay"); await sleep(400); }],
    ["toast for text it could not read", {}, async (p) => { await typeSave(p, "சும்மா"); }],
    ["voice not understood card", {}, async (p) => { await FSR(p); await C(p, "#micBig"); await sleep(250); await C(p, "#micBig"); await sleep(600); }],
    ["voice review card", {}, async (p) => { await say(p, "முருகன் சேவு 20 கடன் பால் 30 செலவு", "#micBig"); }],
    ["Credit voice review", {}, async (p) => { await C(p, '.tabbar [data-tab="Kadan"]'); await sleep(400); await say(p, "முருகன் 50 கடன்", ".k-mic .mic-giant"); }],
    ["type box", {}, async (p) => { await C(p, "#btnTypeToggle"); await sleep(300); await p.evaluate(() => document.getElementById("quickEntry").blur()); }],
    ["Sale form", {}, async (p) => { await C(p, "#btnIncome"); await sleep(500); }],
    ["Expense form", {}, async (p) => { await C(p, "#btnExpense"); await sleep(500); }],
    ["row opened", {}, async (p) => { await C(p, "#entryList .row[data-id]"); await sleep(300); }],
    ["edit form", {}, async (p) => { await C(p, "#entryList .row[data-id]"); await sleep(250); await C(p, '#entryList [data-act="edit"]'); await sleep(500); }],
    ["delete dialog", {}, async (p) => { await C(p, "#entryList .row[data-id]"); await sleep(250); await C(p, '#entryList [data-act="delete"]'); await sleep(500); }],
    ["Credit tab", {}, async (p) => { await C(p, '.tabbar [data-tab="Kadan"]'); await sleep(500); }],
    ["Credit type box", {}, async (p) => { await C(p, '.tabbar [data-tab="Kadan"]'); await sleep(300); await C(p, "#btnKTypeToggle"); await sleep(300); await p.evaluate(() => { const e = document.getElementById("kEntry"); if (e) e.blur(); }); }],
    ["person page", {}, openPerson],
    ["person: Give credit", {}, async (p) => { await openPerson(p); await C(p, '[data-plact="gave"]'); await sleep(500); }],
    ["person: Received", {}, async (p) => { await openPerson(p); await C(p, '[data-plact="got"]'); await sleep(500); }],
    ["person: reminder", {}, async (p) => { await openPerson(p); await C(p, '[data-plact="remind"]'); await sleep(500); }],
    ["☰ More", {}, async (p) => { await C(p, "#navMore"); await sleep(400); }],
    ["language sheet", {}, async (p) => { await C(p, "#btnLangQuick"); await sleep(400); }],
    ["Summary", {}, async (p) => { await C(p, "#heroReport"); await sleep(600); }],
    ["Close day", {}, async (p) => { await C(p, "#closeDayHome"); await sleep(600); }],
    ["Shop", {}, async (p) => { await C(p, "#navMore"); await sleep(250); await C(p, '[data-more="shop"]'); await sleep(500); await p.evaluate(() => document.querySelectorAll("#panelShop details").forEach((d) => (d.open = true))); await sleep(300); }],
    ["Settings (all open)", {}, async (p) => { await C(p, "#btnSettings"); await sleep(400); await p.evaluate(() => document.querySelectorAll("#settings details").forEach((d) => (d.open = true))); await sleep(300); }],
    ["Backup", {}, async (p) => { await C(p, "#btnBackupQuick"); await sleep(700); }],
    ["theme sheet", {}, async (p) => { await C(p, "#navMore"); await sleep(250); await C(p, '[data-more="theme"]'); await sleep(500); }],
    ["Help", {}, async (p) => { await C(p, "#navMore"); await sleep(250); await C(p, '[data-more="help"]'); await sleep(700); }],
    ["full screen", {}, async (p) => { await C(p, "#navMore"); await sleep(250); await C(p, '[data-more="classic"]'); await sleep(800); }],
    ["empty Today", { empty: 1 }, async () => {}],
    ["empty Credit", { empty: 1 }, async (p) => { await C(p, '.tabbar [data-tab="Kadan"]'); await sleep(500); }],
    ["What's new card", { whatsnew: 1, raw: 1 }, async (p) => { await p.waitForSelector("#whatsNew:not([hidden])", { timeout: 6000 }); await sleep(300); }],
    ["first-run guide (step 1)", { guide: 1, raw: 1 }, async (p) => { await p.waitForSelector("#guide:not([hidden])", { timeout: 6000 }); await sleep(300); }],
    ["first-run guide (step 2)", { guide: 1, raw: 1 }, async (p) => { await p.waitForSelector("#guide:not([hidden])", { timeout: 6000 }); await C(p, "#guideNext"); await sleep(400); }],
    ["first-run guide (step 3)", { guide: 1, raw: 1 }, async (p) => { await p.waitForSelector("#guide:not([hidden])", { timeout: 6000 }); await C(p, "#guideNext"); await sleep(300); await C(p, "#guideNext"); await sleep(400); }],
  ];
  let checked = 0;
  for (const lang of ["ta", "hi", "mr"]) {
    for (const [name, opts, fn] of STATES) {
      if (process.env.V1941_DEBUG) console.log("  v19.4.1 audit:", lang, name);
      const p = await newPage(opts.raw ? rawBrowser : browser);
      await shop(p, lang, opts);
      await fn(p);
      const miss = await audit(p);
      const uniq = [...new Set(miss.map((m) => m.t + " @ " + m.where))];
      assert(uniq.length === 0, "v19.4.1 English line under every " + lang + " word — " + name + ": " + uniq.slice(0, 8).join(" | "));
      checked++;
      await p.close();
    }
  }
  // the English screen: no doubled words
  {
    const p = await newPage();
    await shop(p, "en");
    for (const step of [async () => {}, async () => { await C(p, '.tabbar [data-tab="Kadan"]'); await sleep(400); }, async () => { await C(p, "#btnSettings"); await sleep(400); }]) {
      await step();
      const dup = await p.evaluate(() => [...document.querySelectorAll(".bi > .en, .tl > .en, .kh-be, .lq-en")].filter((e) => e.getClientRects().length && getComputedStyle(e).display !== "none" && !e.closest("[hidden]")).map((e) => e.textContent.trim()).filter(Boolean).slice(0, 6));
      assert(dup.length === 0, "v19.4.1 English screen: no second English line: " + JSON.stringify(dup));
    }
    await p.close();
  }
  // 3. migration: an old v19 – v19.3 phone (simpleEnSub:false saved by the old default) gets the lines back once
  {
    const p = await newPage();
    await p.goto(url, { waitUntil: "networkidle0" });
    await p.evaluate((S) => { localStorage.clear(); localStorage.setItem(S, JSON.stringify({ lang: "ta", guideSeen: true, introV194: true, simpleUI: true, simpleEnSub: false, showEnSub: true, lastBackup: new Date().toISOString() })); }, SETTINGS);
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(400);
    const r = await p.evaluate(() => ({ off: document.body.classList.contains("no-en-sub"), en: getComputedStyle(document.querySelector("#navToday .en, .tabbar .en")).display }));
    assert(!r.off && r.en !== "none", "v19.4.1: a phone with the old default (simpleEnSub:false) shows the English lines again: " + JSON.stringify(r));
    await typeSave(p, "இட்லி 1");
    const s1 = await p.evaluate((S) => JSON.parse(localStorage.getItem(S)), SETTINGS);
    assert(s1.enSubV1941 === true && s1.simpleEnSub === true, "v19.4.1: the one-time switch is saved: " + JSON.stringify({ f: s1.enSubV1941, s: s1.simpleEnSub }));
    // switching them off after the update is kept
    await C(p, "#btnSettings"); await sleep(400);
    await p.evaluate(() => { const c = document.getElementById("setShowEnSub"); c.checked = false; c.dispatchEvent(new Event("change", { bubbles: true })); });
    await sleep(300);
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(400);
    const off2 = await p.evaluate(() => document.body.classList.contains("no-en-sub"));
    assert(off2, "v19.4.1: switching the English lines off after the update is kept after a reload");
    await p.close();
  }
  // 4. the audit catches a Tamil-only label and ignores a typed name
  {
    const p = await newPage();
    await shop(p, "ta");
    const r = await p.evaluate((FN) => { const d = document.createElement("div"); d.style.cssText = "position:fixed;top:0;left:0;z-index:99;background:#fff"; d.innerHTML = '<b>தமிழ் மட்டும்</b> <i data-user>ரவி</i>'; document.body.appendChild(d); return (0, eval)(FN)("body").map((m) => m.t); }, FN);
    assert(r.length === 1 && r[0] === "தமிழ் மட்டும்", "v19.4.1 audit self-check flags only the Tamil-only label: " + JSON.stringify(r));
    await p.close();
  }
  assert(errs.length === 0, "v19.4.1: no JS errors: " + errs.join(" | "));
  console.log("v19.4.1 English-line checks passed (" + checked + " screens × states)");
};
