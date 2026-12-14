"use strict";
/* v19.3 browser checks (review fixes):
   1. PIN: in worker view (PIN set, owner not unlocked) the simple screen's 💾, ☰ More → Settings / Backup / Reports / Shop / Full screen all ask for the PIN
      (they are also hidden), Summary / Shop never stay open, and the PIN cannot be turned off from there.
   2. Voice / typed "Ravi kitta 500 vaanginen": clears Ravi's Credit book first (addKadanPayment), only the rest is a new income entry, today's sales are not
      counted twice, and Undo reverses both.
   3. Backdrop: with a dialog open over Settings, tapping the dim backdrop closes the dialog only (Settings stays) — one layer at a time.
   4. Simple Today: Cash / UPI pill is always there; one slim #simpleStatus line (reminders, low stock) appears only when needed; the install banner is not CSS-hidden.
   5. ☰ More is a 2-column grid that fits one phone screen; Summary starts with Close Day + Cash box, heavy reports sit in a collapsible block.
   Writes shot-v193-main.png, shot-v193-more.png, shot-v193-summary.png, shot-v193-worker-pin.png (390 px). */
const path = require("path");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root, LIVE_URL } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const ENTRIES = "kadai-tracker-v3";
  const SETTINGS = "kadai-tracker-settings-v3";
  const shot = (p, name) => p.screenshot({ path: path.join(root, name) });

  async function newPage(width) {
    const page = await browser.newPage();
    await page.setViewport({ width: width || 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    await page.evaluateOnNewDocument(() => {
      window.__phrase = "";
      class FakeSR {
        constructor() { this.lang = ""; this.maxAlternatives = 1; }
        start() {
          const self = this;
          setTimeout(() => {
            self.onstart && self.onstart(); self.onaudiostart && self.onaudiostart();
            if (!window.__phrase) return;
            setTimeout(() => {
              self.onsoundstart && self.onsoundstart(); self.onspeechstart && self.onspeechstart();
              const fin = [{ transcript: window.__phrase, confidence: 0.9 }]; fin.isFinal = true;
              self.onresult && self.onresult({ resultIndex: 0, results: [fin] });
            }, 80);
          }, 40);
        }
        stop() { setTimeout(() => this.onend && this.onend(), 10); }
        abort() { this.stop(); }
      }
      window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
    });
    return page;
  }
  async function fresh(page, lang) {
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.waitForSelector("#langFirst:not([hidden])");
    await page.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang || "ta");
    await page.waitForFunction(() => document.getElementById("langFirst").hidden);
    await page.evaluate(() => { const w = document.getElementById("shopFirst"); if (w && !w.hidden) document.getElementById("wizSkip").click(); });
    await page.evaluate(() => { for (const id of ["installBanner", "storageBanner", "updateBanner", "backupBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
  }
  const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; }, sel);
  const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); b.scrollIntoView({ block: "center" }); b.click(); }, sel);
  const jsClick = (page, sel) => page.evaluate((s) => document.querySelector(s).click(), sel); // works on hidden controls too (what a script / old cache could do)
  const hideToast = (page) => page.evaluate(() => { const t = document.getElementById("toast"); if (t) t.classList.remove("show"); });
  const entries = (page) => page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k) || "[]"); return (Array.isArray(d) ? d : d.entries || []).filter((e) => !e.deleted); }, ENTRIES);
  const settings = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), SETTINGS);
  const fillIn = (page, id, text) => page.evaluate((id, text) => { const el = document.getElementById(id); el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); }, id, text);
  async function pinType(page, digits) {
    for (const d of digits) await page.evaluate((k) => document.querySelector('#pinPad [data-pk="' + k + '"]').click(), d);
    await sleep(380);
  }
  const bizToday = () => new Date(Date.now() - 3 * 3600000).toLocaleDateString("en-CA", { timeZone: "Asia/Calcutta" });
  async function seed(page, list) {
    await page.evaluate((k, list) => { localStorage.setItem(k, JSON.stringify(list)); }, ENTRIES, list);
    await page.reload({ waitUntil: "networkidle0" });
    await page.evaluate(() => { for (const id of ["installBanner", "storageBanner", "updateBanner", "backupBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
  }
  const creditSale = (id, name, amount) => ({ id, type: "income", date: bizToday(), item: "இட்லி", qty: null, unit: "", unitPrice: null, amount, vehicleNo: "", note: "", payMode: "credit", customerName: name, createdAt: new Date().toISOString() });

  /* ===== 1. PIN on the simple screen ===== */
  {
    const p = await newPage();
    await fresh(p, "ta");
    assert(await p.evaluate(() => document.body.classList.contains("simple")), "v19.3: simple screen is on");
    await click(p, "#btnBackupQuick");
    await p.waitForSelector("#settings:not([hidden])");
    assert(await p.evaluate(() => document.getElementById("pinModal").hidden), "v19.3 no PIN yet: 💾 opens Settings straight away (nothing to protect)");
    await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#btnPinSet", { visible: true });
    await click(p, "#btnPinSet");
    await p.waitForSelector("#pinModal:not([hidden])");
    await pinType(p, "1234"); await pinType(p, "1234");
    await p.waitForSelector("#pinViewSetup:not([hidden])");
    await p.select("#pinQSel", "mother");
    await fillIn(p, "pinASet", "Lakshmi");
    await click(p, "#pinSetupSave");
    await p.waitForFunction(() => document.getElementById("pinModal").hidden);
    await click(p, "#closeSettings");
    await jsClick(p, "#btnLock"); // lock now → worker view
    await sleep(300);
    assert(await p.evaluate(() => document.body.classList.contains("worker-mode")), "v19.3: worker view is on after locking");
    assert(!(await vis(p, "#btnBackupQuick")), "v19.3 worker: 💾 (#btnBackupQuick) is not shown");
    await jsClick(p, "#navMore");
    await p.waitForSelector("#moreSheet:not([hidden])");
    for (const k of ["settings", "backup", "summary", "shop", "classic"]) assert(!(await vis(p, '#moreList [data-more="' + k + '"]')), "v19.3 worker: ☰ More has no '" + k + "' tile");
    for (const k of ["people", "due", "date", "help"]) assert(await vis(p, '#moreList [data-more="' + k + '"]'), "v19.3 worker: ☰ More still has '" + k + "'");
    await jsClick(p, "#closeMore");
    // even if something presses the hidden controls, the PIN pad comes up and nothing opens
    const tries = [["#btnBackupQuick", "💾"], ['#moreList [data-more="settings"]', "More→Settings"], ['#moreList [data-more="backup"]', "More→Backup"], ['#moreList [data-more="summary"]', "More→Reports"], ['#moreList [data-more="shop"]', "More→Shop"], ['#moreList [data-more="classic"]', "More→Full screen"]];
    for (const [sel, name] of tries) {
      await jsClick(p, sel);
      await sleep(150);
      const st = await p.evaluate(() => ({ pin: !document.getElementById("pinModal").hidden, settings: !document.getElementById("settings").hidden, tab: document.querySelector(".tabbar button.on") ? document.querySelector(".tabbar button.on").getAttribute("data-tab") : "", sum: !document.getElementById("panelSummary").hidden, shop: !document.getElementById("panelShop").hidden, simple: document.body.classList.contains("simple") }));
      assert(st.pin && !st.settings && !st.sum && !st.shop && st.simple, "v19.3 worker: " + name + " asks for the PIN and opens nothing: " + JSON.stringify(st));
      if (sel === "#btnBackupQuick") await shot(p, "shot-v193-worker-pin.png");
      await p.evaluate(() => { const b = document.getElementById("pinCancel") || document.querySelector("#pinModal .x, #pinModal [data-pincancel]"); if (b) b.click(); else document.getElementById("backdrop").click(); });
      await sleep(150);
      assert(await p.evaluate(() => document.getElementById("pinModal").hidden), "v19.3 worker: PIN pad closes again after " + name);
      await p.evaluate(() => { document.getElementById("moreSheet").hidden = true; });
    }
    // wrong PIN does not open it; the right PIN does
    await jsClick(p, '#moreList [data-more="settings"]');
    await p.waitForSelector("#pinModal:not([hidden])");
    await pinType(p, "9999"); await sleep(300);
    assert(await p.evaluate(() => document.getElementById("settings").hidden), "v19.3 worker: a wrong PIN does not open Settings");
    await p.evaluate(() => { const b = document.getElementById("pinCancel"); if (b) b.click(); });
    await jsClick(p, "#btnBackupQuick");
    await p.waitForSelector("#pinModal:not([hidden])");
    await pinType(p, "1234");
    await p.waitForSelector("#settings:not([hidden])");
    assert(await p.evaluate(() => !document.body.classList.contains("worker-mode")), "v19.3: the right PIN unlocks the owner view and opens Settings");
    // PIN off needs the PIN again even for the owner session? (it asks to verify) — here: the control exists but asks
    await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await click(p, "#btnPinOff");
    await p.waitForSelector("#pinModal:not([hidden])");
    assert(await p.evaluate(() => !!JSON.parse(localStorage.getItem("kadai-tracker-settings-v3")).pin), "v19.3: 'turn off the PIN' still asks for the PIN first (the PIN is untouched)");
    await p.evaluate(() => document.getElementById("pinCancel") && document.getElementById("pinCancel").click());
    await click(p, "#closeSettings");
    // Summary open + lock → back to Today
    await jsClick(p, '#navMore'); await jsClick(p, '#moreList [data-more="summary"]'); await sleep(200);
    assert(await p.evaluate(() => !document.getElementById("panelSummary").hidden), "v19.3 owner: Summary opens");
    await jsClick(p, "#btnLock"); await sleep(300);
    assert(await p.evaluate(() => document.getElementById("panelSummary").hidden && !document.getElementById("panelToday").hidden), "v19.3: locking while on Summary returns to Today");
    await p.close();
  }

  /* ===== 2. "Ravi kitta 500 vaanginen" clears the Credit book, no double count ===== */
  {
    const p = await newPage();
    await fresh(p, "ta");
    await seed(p, [creditSale("c1", "Ravi", 500)]);
    const speak = async (phrase) => { await hideToast(p); await p.evaluate((ph) => { window.__phrase = ph; document.getElementById("micBig").click(); }, phrase); await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; }, { timeout: 5000 }); };
    const incomeText = () => p.evaluate(() => document.getElementById("totIncome").textContent);
    assert(/500/.test(await incomeText()), "v19.3 voice: today's sales start at ₹500 (the credit sale)");
    await speak("Ravi kitta 500 vaanginen");
    await p.evaluate(() => document.getElementById("vrSaveAll").click());
    await sleep(400);
    let es = await entries(p);
    let st = await settings(p);
    assert(es.length === 1, "v19.3 voice: no extra income entry (the 500 only cleared credit): " + es.length + " entries");
    assert((st.kadanPay || []).length === 1 && st.kadanPay[0].amount === 500 && /ravi/i.test(st.kadanPay[0].name), "v19.3 voice: a Credit-book payment of ₹500 was recorded: " + JSON.stringify(st.kadanPay));
    assert(/500/.test(await incomeText()) && !/1,?000/.test(await incomeText()), "v19.3 voice: today's sales are still ₹500, not ₹1000: " + (await incomeText()));
    await jsClick(p, '.tabbar button[data-tab="Kadan"]');
    await sleep(200);
    const book = await p.evaluate(() => document.getElementById("kadanList").innerText);
    assert(!/Ravi/i.test(book.split("சமீபத்தில்")[0] || book) || /No outstanding|நிலுவைக் கடன் இல்லை/.test(book), "v19.3 voice: Ravi no longer owes in the Credit book: " + book.slice(0, 80));
    // Undo reverses the payment
    await jsClick(p, '.tabbar button[data-tab="Today"]');
    await p.waitForFunction(() => document.getElementById("toast").classList.contains("show"), { timeout: 3000 }).catch(() => {});
    await p.evaluate(() => document.getElementById("toastUndo").click());
    await sleep(300);
    st = await settings(p);
    assert((st.kadanPay || []).length === 0, "v19.3 voice: Undo removes the Credit-book payment too");
    // partly: owed 300, Ravi gives 500 → 300 clears credit, 200 is new income
    await seed(p, [creditSale("c2", "Ravi", 300)]);
    await speak("Ravi kitta 500 vaanginen");
    await p.evaluate(() => document.getElementById("vrSaveAll").click());
    await sleep(400);
    es = await entries(p); st = await settings(p);
    const recv = es.filter((e) => e.category === "received-from");
    assert(recv.length === 1 && recv[0].amount === 200, "v19.3 voice: only the leftover ₹200 is a new 'received from' entry: " + JSON.stringify(recv.map((e) => e.amount)));
    assert((st.kadanPay || []).length === 1 && st.kadanPay[0].amount === 300, "v19.3 voice: ₹300 cleared the credit: " + JSON.stringify(st.kadanPay));
    await p.evaluate(() => document.getElementById("toastUndo").click());
    await sleep(300);
    es = await entries(p); st = await settings(p);
    assert(es.filter((e) => e.category === "received-from").length === 0 && (st.kadanPay || []).length === 0, "v19.3 voice: Undo reverses both the payment and the leftover income");
    // typed, someone who owes nothing: stays a plain 'received from'
    await hideToast(p);
    await fillIn(p, "quickEntry", "Suresh kitta 100 vaanginen");
    await jsClick(p, "#quickBtn");
    await sleep(500);
    const needCard = await p.evaluate(() => { const c = document.getElementById("voiceReview"); return !!c && !c.hidden; });
    if (needCard) await p.evaluate(() => document.getElementById("vrSaveAll").click());
    await sleep(400);
    es = await entries(p);
    assert(es.some((e) => e.category === "received-from" && e.customerName === "Suresh" && e.amount === 100), "v19.3 typed: someone who owes nothing is still recorded as 'received from': " + JSON.stringify(es.map((e) => [e.category, e.customerName, e.amount])));
    await p.close();
  }

  /* ===== 3. backdrop closes one layer at a time ===== */
  {
    const p = await newPage();
    await fresh(p, "ta");
    await click(p, "#btnBackupQuick");
    await p.waitForSelector("#settings:not([hidden])");
    await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    // the Restore dialog (Merge / Replace) opens over Settings
    const f = path.join(require("os").tmpdir(), "kadai-v193-backup.json");
    require("fs").writeFileSync(f, JSON.stringify({ app: "kadai-tracker", version: 5, exportedAt: new Date().toISOString(), settings: { shopName: "Test", lang: "ta" }, entries: [] }));
    const h = await p.$("#importFile");
    await h.uploadFile(f);
    await p.waitForSelector("#dlg:not([hidden])", { timeout: 6000 });
    await p.evaluate(() => document.getElementById("backdrop").click());
    await sleep(250);
    const st = await p.evaluate(() => ({ dlg: !document.getElementById("dlg").hidden, settings: !document.getElementById("settings").hidden, bd: !document.getElementById("backdrop").hidden }));
    assert(!st.dlg && st.settings && st.bd, "v19.3 backdrop: dialog over Settings → only the dialog closes, Settings and the dim backdrop stay: " + JSON.stringify(st));
    await p.evaluate(() => document.getElementById("backdrop").click());
    await sleep(250);
    const st2 = await p.evaluate(() => ({ settings: !document.getElementById("settings").hidden, bd: !document.getElementById("backdrop").hidden }));
    assert(!st2.settings && !st2.bd, "v19.3 backdrop: the next tap closes Settings and removes the backdrop: " + JSON.stringify(st2));
    await p.close();
  }

  /* ===== 4 + 5. simple Today (UPI pill, status line), More grid, Summary order ===== */
  {
    const p = await newPage();
    await fresh(p, "ta");
    assert(!(await vis(p, "#menuPaySeg")), "v19.4: no always-on Cash / UPI pill on Today (UPI is the default; a chip appears after saving)");
    // v19.4: a typed sale defaults to UPI, the chip flips it to Cash, "cash" in the line keeps Cash
    await p.evaluate(() => { const q = document.getElementById("quickEntry"); q.value = "tea 2 x 10"; document.getElementById("quickBtn").click(); });
    await p.waitForSelector("#toastPay:not([hidden])");
    const e1 = await p.evaluate(() => JSON.parse(localStorage.getItem("kadai-tracker-v3")).filter((e) => !e.deleted).map((e) => e.payMode));
    assert(e1.length === 1 && e1[0] === "upi", "v19.4: a typed sale with no payment word saves as UPI: " + JSON.stringify(e1));
    assert((await p.evaluate(() => document.getElementById("totUpi").textContent.trim())) === "₹20", "v19.4: UPI total counts it");
    await p.evaluate(() => document.getElementById("toastPay").click());
    await p.waitForFunction(() => document.getElementById("totUpi").textContent.trim() === "₹0");
    const e2 = await p.evaluate(() => JSON.parse(localStorage.getItem("kadai-tracker-v3")).filter((e) => !e.deleted).map((e) => e.payMode));
    assert(e2[0] === "cash", "v19.4: the chip switched the entry to Cash: " + JSON.stringify(e2));
    await p.evaluate(() => { const q = document.getElementById("quickEntry"); q.value = "tea 1 x 10 cash"; document.getElementById("quickBtn").click(); });
    await sleep(400);
    const e3 = await p.evaluate(() => JSON.parse(localStorage.getItem("kadai-tracker-v3")).filter((e) => !e.deleted).map((e) => e.payMode));
    assert(e3.length === 2 && e3.every((m) => m === "cash"), "v19.4: saying cash keeps Cash: " + JSON.stringify(e3));
    await p.evaluate(() => { const c = document.getElementById("setShowItems"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
    await p.waitForFunction(() => document.body.classList.contains("show-items"));
    assert(await vis(p, "#menuPaySeg"), "v19.4: the Cash / UPI pill returns above the item buttons when they are on");
    await p.evaluate(() => localStorage.clear());
    await fresh(p, "ta");
    assert(!(await vis(p, "#simpleStatus")), "v19.3: no status line when there is nothing to say (Today stays clean)");
    // a reminder + a low stock item → one slim line, both tappable
    await p.evaluate((k, ek, today, sale) => {
      const s = JSON.parse(localStorage.getItem(k) || "{}");
      s.reminders = [{ id: "r1", name: "Ravi", due: today, note: "", createdAt: new Date().toISOString(), doneAt: "" }];
      s.stock = [{ id: "st1", nameTa: "பால்", nameEn: "Milk", unit: "லிட்டர்", qty: 1, minAlert: 5 }];
      localStorage.setItem(k, JSON.stringify(s));
      localStorage.setItem(ek, JSON.stringify([sale]));
    }, SETTINGS, ENTRIES, bizToday(), creditSale("c9", "Ravi", 120));
    await p.reload({ waitUntil: "networkidle0" });
    await p.evaluate(() => { for (const id of ["installBanner", "storageBanner", "updateBanner", "backupBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
    await sleep(300);
    const line = await p.evaluate(() => { const e = document.getElementById("simpleStatus"); return e && !e.hidden ? { text: e.innerText.replace(/\s+/g, " ").trim(), n: e.querySelectorAll("button").length, h: e.getBoundingClientRect().height } : null; });
    assert(line && line.n === 2 && /⏰/.test(line.text) && /⚠️/.test(line.text) && line.h < 80, "v19.3: slim status line shows what needs attention: " + JSON.stringify(line));
    assert(!(await vis(p, "#menuPaySeg")), "v19.4: the Cash / UPI pill stays off the Today screen (chip after saving instead)");
    await shot(p, "shot-v193-main.png");
    // the install banner is no longer CSS-hidden in simple mode
    const bannerCss = await p.evaluate(() => { const b = document.getElementById("installBanner"); b.hidden = false; const d = getComputedStyle(b).display; b.hidden = true; return d; });
    assert(bannerCss !== "none", "v19.3: #installBanner is not forced hidden by the simple screen");
    // More = 2-column grid, no scrolling
    await jsClick(p, "#navMore");
    await p.waitForSelector("#moreSheet:not([hidden])");
    await sleep(250);
    const g = await p.evaluate(() => {
      const sh = document.getElementById("moreSheet"); const r = sh.getBoundingClientRect();
      const items = [...document.querySelectorAll("#moreList .more-item")].filter((b) => !b.hidden && b.getBoundingClientRect().width > 0);
      const xs = new Set(items.map((b) => Math.round(b.getBoundingClientRect().left)));
      return { n: items.length, cols: xs.size, sheetH: Math.round(r.height), bottom: Math.round(r.bottom), scroll: sh.scrollHeight - sh.clientHeight, vh: innerHeight, foot: !!document.getElementById("moreRights") };
    });
    assert(g.cols === 2 && g.n >= 10, "v19.3: ☰ More is a 2-column tile grid: " + JSON.stringify(g));
    assert(g.scroll <= 2 && g.bottom <= g.vh + 1, "v19.3: ☰ More fits one phone screen without scrolling: " + JSON.stringify(g));
    assert(g.foot, "v19.3: the © line is still in the More footer");
    await shot(p, "shot-v193-more.png");
    for (const k of ["summary", "shop", "people", "due", "date", "backup", "settings", "help", "theme", "classic"]) assert(await p.evaluate((k) => !!document.querySelector('#moreList [data-more="' + k + '"]'), k), "v19.3: data-more=" + k + " is still there");
    await jsClick(p, '#moreList [data-more="summary"]');
    await sleep(300);
    const order = await p.evaluate(() => {
      const ids = ["btnCloseDay", "gallaCard", "rollCard", "weekCard", "monthCard", "personSumCard", "topCard"];
      const tops = Object.fromEntries(ids.map((i) => [i, document.getElementById(i).getBoundingClientRect().top + scrollY]));
      const d = document.getElementById("sumMore");
      return { tops, open: d.open, rollVisible: document.getElementById("rollCard").getBoundingClientRect().height > 0 };
    });
    assert(order.tops.btnCloseDay < order.tops.gallaCard && order.tops.gallaCard < order.tops.rollCard, "v19.3: Summary starts with Close Day, then the Cash box, then the reports: " + JSON.stringify(order.tops));
    assert(!order.open, "v19.3: the heavy reports are collapsed by default");
    await p.evaluate(() => window.scrollTo(0, 0));
    await sleep(100);
    await shot(p, "shot-v193-summary.png");
    await p.evaluate(() => { document.getElementById("sumMore").open = true; });
    await sleep(150);
    assert(await vis(p, "#rollCard") && await vis(p, "#weekCard") && await vis(p, "#topCard"), "v19.3: opening the block shows the 7/30-day, week, month, people and top-item reports");
    await p.close();
  }

  /* ===== 7. v19.4 preview 6: speak first, instant reward, friendly "didn't get it" ===== */
  {
    const p = await newPage();
    await fresh(p, "ta");
    await p.evaluate(() => {
      window.__osc = 0; window.__spoken = []; window.__cancel = 0;
      window.AudioContext = class { constructor() { this.currentTime = 0; this.state = "running"; this.destination = {}; }
        resume() {} createOscillator() { window.__osc++; return { type: "", frequency: { value: 0 }, connect() {}, start() {}, stop() {} }; }
        createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } };
      window.webkitAudioContext = window.AudioContext;
      window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [], cancel() { window.__cancel++; }, speak(u) { window.__spoken.push({ text: u.text, lang: u.lang }); } } });
    });
    // defaults
    const st0 = await settings(p);
    assert(st0.sound !== false && st0.speakBack !== false, "v19.4 p6: Sound and Speak back default ON: " + JSON.stringify({ s: st0.sound, b: st0.speakBack }));
    assert(!(await vis(p, "#quickEntry")) && !(await vis(p, "#quickBtn")) && !(await vis(p, "#btnIncome")) && !(await vis(p, "#btnExpense")), "v19.4 p6: type box and Sale / Expense hidden by default");
    // type panel
    await jsClick(p, "#btnTypeToggle");
    await p.waitForFunction(() => document.body.classList.contains("typing"));
    assert(await vis(p, "#quickEntry") && await vis(p, "#btnIncome"), "v19.4 p6: Type opens the type box and Sale / Expense");
    await p.evaluate(() => { const q = document.getElementById("quickEntry"); q.value = "இட்லி 5"; document.getElementById("quickBtn").click(); });
    await sleep(500);
    let fb = await p.evaluate(() => ({ osc: window.__osc, spoken: window.__spoken.slice(), ok: document.querySelectorAll(".row.saved-ok").length, typing: document.body.classList.contains("typing") }));
    assert(fb.osc >= 2, "v19.4 p6: a ding (WebAudio) plays after a save: " + JSON.stringify(fb));
    assert(fb.spoken.length === 1 && /இட்லி/.test(fb.spoken[0].text) && /50/.test(fb.spoken[0].text) && /ரூபாய்/.test(fb.spoken[0].text) && fb.spoken[0].lang === "ta-IN", "v19.4 p6: the entry is spoken back in Tamil: " + JSON.stringify(fb.spoken));
    assert(fb.ok === 1, "v19.4 p6: the new entry shows the green check: " + fb.ok);
    assert(!fb.typing, "v19.4 p6: the type panel closes after a typed save");
    // item tile (third way to save) also rewards
    await p.evaluate(() => { const c = document.getElementById("setShowItems"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
    await hideToast(p);
    await p.evaluate(() => { window.__osc = 0; window.__spoken = []; document.querySelector('#menuGrid [data-menu="idli"]').click(); });
    await sleep(300);
    fb = await p.evaluate(() => ({ osc: window.__osc, spoken: window.__spoken.length }));
    assert(fb.osc >= 2 && fb.spoken === 1, "v19.4 p6: a tile tap also dings and speaks: " + JSON.stringify(fb));
    // switches
    await p.evaluate(() => { for (const id of ["setSound", "setSpeakBack"]) { const c = document.getElementById(id); c.checked = false; c.dispatchEvent(new Event("change", { bubbles: true })); } window.__osc = 0; window.__spoken = []; });
    const st1 = await settings(p);
    assert(st1.sound === false && st1.speakBack === false, "v19.4 p6: Sound / Speak back switches are saved");
    await hideToast(p);
    await p.evaluate(() => document.querySelector('#menuGrid [data-menu="idli"]').click());
    await sleep(300);
    fb = await p.evaluate(() => ({ osc: window.__osc, spoken: window.__spoken.length }));
    assert(fb.osc === 0 && fb.spoken === 0, "v19.4 p6: with both switches OFF the save is silent: " + JSON.stringify(fb));
    await p.evaluate(() => { for (const id of ["setSound", "setSpeakBack"]) { const c = document.getElementById(id); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); } window.__spoken = []; });
    // voice that cannot be understood → big friendly card, retry mic, no technical text
    await hideToast(p);
    await p.evaluate(() => { window.__phrase = "ப ப ப ப"; document.getElementById("micBig").click(); });
    await p.waitForFunction(() => { const c = document.getElementById("nuCard"); return c && !c.hidden; }, { timeout: 5000 });
    const nu = await p.evaluate(() => ({ txt: document.getElementById("nuCard").textContent, confirm: !document.getElementById("confirmCard").hidden, spoken: window.__spoken.map((x) => x.text).join("|") }));
    assert(/புரியல, மீண்டும் சொல்லுங்க/.test(nu.txt) && /Didn't get it, say again/.test(nu.txt), "v19.4 p6: the big 'didn't get it' message: " + nu.txt);
    assert(!nu.confirm, "v19.4 p6: no editable confirm sheet for an un-understood voice");
    assert(/புரியல/.test(nu.spoken), "v19.4 p6: the message is also spoken: " + nu.spoken);
    await jsClick(p, "#nuRetry");
    await sleep(200);
    assert(await p.evaluate(() => document.getElementById("nuCard").hidden), "v19.4 p6: retry closes the card and starts the mic again");
    await p.close();
  }
  assert(errs.length === 0, "v19.3: no page errors: " + errs.slice(0, 3).join(" | "));
  console.log("v19.3 browser checks passed");
};
