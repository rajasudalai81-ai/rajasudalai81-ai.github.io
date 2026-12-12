"use strict";
/* v12 browser checks: Android Back button, partial kadan payments (cash/UPI) + galla, supplier part-payments,
   business-day cutoff (fake clock after midnight), storage meter + QuotaExceeded + archive, restore Merge / Replace / Undo,
   v11 -> v12 migration.  Called from ui-smoke.js:  await require("./ui-v12").run(ctx) */
const path = require("path");
const fs = require("fs");
const os = require("os");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root } = ctx;
  const SETTINGS = "kadai-tracker-settings-v3";
  const ENTRIES = "kadai-tracker-v3";
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const newCtx = () => (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  const errs = [];
  async function newPage(bctx, fakeOffsetMs) {
    const page = await bctx.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(8000);
    page.on("pageerror", (e) => errs.push(e.message));
    if (fakeOffsetMs) {
      await page.evaluateOnNewDocument((off) => {
        const R = Date;
        function F(...a) { if (!(this instanceof F)) return new R(R.now() + off).toString(); return a.length ? new R(...a) : new R(R.now() + off); }
        F.prototype = R.prototype; F.now = () => R.now() + off; F.UTC = R.UTC; F.parse = R.parse;
        window.Date = F;
      }, fakeOffsetMs);
    }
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
  const fillIn = (page, id, t) => page.evaluate((id, t) => { const el = document.getElementById(id); el.value = t; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }, id, t);
  const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); if (!b) throw new Error("no " + s); b.scrollIntoView({ block: "center" }); b.click(); }, sel);
  const visible = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden"; }, sel);
  const text = (page, sel) => page.$eval(sel, (e) => e.textContent.replace(/\s+/g, " ").trim());
  const getSettings = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SETTINGS);
  const getEntries = (page) => page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); return (Array.isArray(d) ? d : d.entries).filter((e) => !e.deleted); }, ENTRIES); // v18: deletes leave tombstones
  const calDay = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Asia/Calcutta" });
  const todayIso = () => calDay(Date.now());
  const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const hideToast = (page) => page.evaluate(() => document.getElementById("toast").classList.remove("show"));
  async function quickAdd(page, t) {
    await hideToast(page);
    await fillIn(page, "quickEntry", t);
    await page.evaluate(() => document.getElementById("quickBtn").click());
    await page.waitForFunction(() => document.getElementById("toast").classList.contains("show"));
    await hideToast(page);
  }
  const goto = async (page, tab) => { await click(page, "#nav" + tab); await sleep(80); };
  const back = async (page, ms) => { await page.evaluate(() => history.back()).catch(() => {}); await sleep(ms || 220); };
  async function pinType(page, digits) {
    for (const d of digits) await page.evaluate((k) => document.querySelector('#pinPad [data-pk="' + k + '"]').click(), d);
    await sleep(400);
  }
  async function maybePin(page) {
    await sleep(250);
    if (await visible(page, "#pinModal")) await pinType(page, "1234");
    await sleep(150);
  }
  const submit = (page, id) => page.evaluate((i) => document.getElementById(i).dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })), id);
  const dlgAct = async (page, i) => { await click(page, '#dlgActions [data-dlgact="' + i + '"]'); await sleep(200); };
  const today = todayIso();

  /* ================= 1. Android Back button ================= */
  {
    const bctx = await newCtx();
    const p0 = await newPage(bctx);
    await fresh(p0, "en");
    await quickAdd(p0, "tea 10 rupees");
    const p = await newPage(bctx); // new tab: previous history entry is about:blank, so a native "exit" is observable
    await p.goto(url, { waitUntil: "networkidle0" });
    await sleep(300);
    assert(await p.evaluate(() => history.state && history.state.kadai === "top"), "v12 back: a guard history entry is in place");
    // layered close
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    await back(p);
    assert(!(await visible(p, "#settings")), "v12 back: Back closes Settings");
    assert(await visible(p, "#btnSettings"), "v12 back: still in the app after closing Settings");
    await click(p, "#btnIncome");
    await p.waitForSelector("#sheet:not([hidden])");
    await back(p);
    assert(!(await visible(p, "#sheet")), "v12 back: Back closes the entry form");
    await goto(p, "Kadan");
    assert(await visible(p, "#panelKadan"), "v12 back: Kadan tab open");
    await back(p);
    assert(await visible(p, "#panelToday") || !(await visible(p, "#panelKadan")), "v12 back: Back returns from a tab to Today");
    // dialog over a tab: dialog first, then the tab
    await quickAdd(p, "kadan sam dosa 2 40");
    await goto(p, "Kadan");
    await click(p, "[data-paid]");
    await p.waitForSelector("#dlg:not([hidden])");
    await back(p);
    assert(!(await visible(p, "#dlg")) && (await visible(p, "#panelKadan")), "v12 back: Back closes the payment dialog but stays on the Kadan tab");
    await back(p);
    assert(!(await visible(p, "#panelKadan")), "v12 back: second Back leaves the Kadan tab");
    // Shop sub-section → back to stock → Today
    await goto(p, "Shop");
    await click(p, '#shopSub [data-shop="suppliers"]');
    await p.waitForSelector("#shopSuppliers:not([hidden])");
    await back(p);
    assert(!(await visible(p, "#shopSuppliers")) && (await visible(p, "#panelShop")), "v12 back: Back leaves a Shop sub-section first");
    await back(p);
    assert(!(await visible(p, "#panelShop")), "v12 back: then the Shop tab");
    // root: first Back warns, second Back (within 2.5 s) exits natively
    await hideToast(p);
    await back(p);
    assert(/Press Back again/.test(await text(p, "#toastMsg")) && (await p.url()).startsWith("http"), "v12 back: at the Today root the first Back only warns");
    await sleep(2800);
    await hideToast(p);
    await back(p);
    assert(/Press Back again/.test(await text(p, "#toastMsg")) && (await p.url()).startsWith("http"), "v12 back: after the warning times out the guard is re-armed (no accidental exit)");
    await back(p, 150);
    await sleep(500);
    assert(!(await p.url()).startsWith("http"), "v12 back: a second Back within 2.5 s leaves the app: " + (await p.url()));
    assert(await p0.evaluate(() => !!navigator.serviceWorker), "v12 back: service worker API untouched");
    await bctx.close();
  }

  /* ================= 2. Partial kadan payments (cash / UPI) and the galla ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    await quickAdd(p, "kadan ramesh dosa 5 100");
    assert((await getEntries(p)).length === 1, "v12 kadan: credit sale saved");
    await goto(p, "Kadan");
    assert(/500/.test(await text(p, "#kadanList")), "v12 kadan: ₹500 owed");
    await click(p, "[data-paid]");
    await p.waitForSelector("#dlg:not([hidden])");
    assert(await p.$eval("#payAmt", (e) => e.value) === "500", "v12 kadan: amount defaults to the full balance");
    await fillIn(p, "payAmt", "900");
    await dlgAct(p, 1);
    assert(/More than is owed/.test(await text(p, "#payErr")) && (await visible(p, "#dlg")), "v12 kadan: paying more than owed is refused");
    await fillIn(p, "payAmt", "200");
    assert(/300/.test(await text(p, "#payAfter")), "v12 kadan: live preview shows ₹300 left: " + (await text(p, "#payAfter")));
    await p.evaluate(() => { document.getElementById("dlg").scrollIntoView(); });
    await sleep(150);
    await p.screenshot({ path: path.join(root, "shot-v12-partial.png") });
    await dlgAct(p, 1);
    assert(!(await visible(p, "#dlg")), "v12 kadan: dialog closes after saving");
    let kt = await text(p, "#kadanList");
    assert(/300/.test(kt) && /200/.test(kt) && /Cash/.test(kt), "v12 kadan: ₹300 left, history shows the ₹200 cash payment: " + kt);
    let st = await getSettings(p);
    assert(st.kadanPay.length === 1 && st.kadanPay[0].amount === 200 && st.kadanPay[0].method === "cash" && st.kadanPay[0].date === todayIso(), "v12 kadan: payment record saved");
    let en = await getEntries(p);
    assert(en[0].creditPaid !== true, "v12 kadan: the sale is still open after a part payment");
    // galla: +200 cash, sales untouched
    await goto(p, "Summary");
    let bk = await text(p, "#gallaBreakdown");
    assert(/Credit repaid in cash/.test(bk) && /200/.test(bk) && /Expected cash\s*₹200/.test(bk.replace(/=\s*/, "")), "v12 galla: ₹200 cash repayment adds to expected cash: " + bk);
    await goto(p, "Today");
    assert(/₹500/.test(await text(p, "#totIncome")), "v12 galla: today's sales/varavu stays ₹500 (the old credit sale is not counted again)");
    // second payment by UPI closes the account
    await goto(p, "Kadan");
    await click(p, "[data-paid]");
    await p.waitForSelector("#dlg:not([hidden])");
    assert(await p.$eval("#payAmt", (e) => e.value) === "300", "v12 kadan: next amount defaults to the remaining ₹300");
    await click(p, '[data-payvia="upi"]');
    assert(/clears the whole credit/.test(await text(p, "#payAfter")), "v12 kadan: preview says it clears the credit");
    await dlgAct(p, 1);
    assert(/No outstanding/.test(await text(p, "#kadanList")), "v12 kadan: balance closed at 0 — customer leaves the book");
    st = await getSettings(p);
    assert(st.kadanPay.length === 2 && st.kadanPay[1].method === "upi" && st.kadanPay[1].amount === 300, "v12 kadan: UPI payment recorded");
    en = await getEntries(p);
    assert(en[0].creditPaid === true && en[0].creditPaidVia === "upi", "v12 kadan: the sale is marked paid once fully settled");
    await goto(p, "Summary");
    bk = await text(p, "#gallaBreakdown");
    assert(/Expected cash\s*₹200/.test(bk.replace(/=\s*/, "")) && !/300/.test(bk), "v12 galla: the ₹300 UPI part stays out of the cash box: " + bk);
    const au = (await getSettings(p)).auditLog.filter((a) => a.action === "paid");
    assert(au.length === 2 && au.some((a) => a.new.remaining === 0) && au.some((a) => a.new.remaining === 300), "v12 kadan: both payments are in the edit log");
    await bctx.close();
  }

  /* ================= 3. Supplier part-payments and the galla ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    await goto(p, "Shop");
    await click(p, '#shopSub [data-shop="suppliers"]');
    await p.waitForSelector("#shopSuppliers:not([hidden])");
    await click(p, "#btnSupNew");
    await fillIn(p, "supName", "Milk man");
    await submit(p, "supNewForm");
    await sleep(150);
    await click(p, "#btnSupBill");
    await fillIn(p, "supTxAmount", "1000");
    await submit(p, "supTxForm");
    await sleep(150);
    await click(p, "#btnSupPay");
    await fillIn(p, "supTxAmount", "400");
    await p.evaluate(() => { document.getElementById("supAsExpense").checked = true; });
    await submit(p, "supTxForm");
    await sleep(150);
    await click(p, "#btnSupPay");
    await fillIn(p, "supTxAmount", "100");
    await p.evaluate(() => { document.getElementById("supAsExpense").checked = false; });
    await submit(p, "supTxForm");
    await sleep(150);
    assert(/500/.test(await text(p, "#supDetailHead")), "v12 supplier: ₹1000 − 400 − 100 = ₹500 due: " + (await text(p, "#supDetailHead")));
    assert((await getEntries(p)).filter((e) => e.source === "supplier").length === 1, "v12 supplier: only the linked payment became an expense");
    await goto(p, "Summary");
    await fillIn(p, "gallaOpening", "1000");
    await click(p, "#gallaOpeningSave");
    await sleep(150);
    let bk = await text(p, "#gallaBreakdown");
    assert(/Cash expenses\s*₹400/.test(bk) && /Supplier paid in cash\s*₹100/.test(bk) && /Expected cash\s*₹500/.test(bk.replace(/=\s*/, "")), "v12 galla: 1000 − 400 (expense) − 100 (unlinked supplier cash) = 500, nothing counted twice: " + bk);
    // pay the rest by UPI via "Pay full"
    await goto(p, "Shop");
    await click(p, '#shopSub [data-shop="suppliers"]');
    await click(p, "[data-sup]");
    await click(p, "#btnSupPay");
    await click(p, "#supPayFull");
    assert((await p.$eval("#supTxAmount", (e) => e.value)) === "500", "v12 supplier: Pay-full fills the whole balance");
    await p.evaluate(() => { const s = document.getElementById("supTxMethod"); s.value = "upi"; s.dispatchEvent(new Event("change", { bubbles: true })); });
    await submit(p, "supTxForm");
    await sleep(150);
    assert(/Settled|0/.test(await text(p, "#supDetailHead")) && !/500/.test(await text(p, "#supDetailHead")), "v12 supplier: closes at ₹0: " + (await text(p, "#supDetailHead")));
    await goto(p, "Summary");
    bk = await text(p, "#gallaBreakdown");
    assert(/Expected cash\s*₹500/.test(bk.replace(/=\s*/, "")), "v12 galla: a UPI supplier payment does not touch the cash box: " + bk);
    await bctx.close();
  }

  /* ================= 4. Business-day cutoff (fake clock 01:30 AM, next calendar day) ================= */
  {
    const C = todayIso();
    const target = Date.parse(addDays(C, 1) + "T01:30:00+05:30");
    const off = target - Date.now();
    const bctx = await newCtx();
    const p = await newPage(bctx, off);
    await fresh(p, "en");
    assert((await p.evaluate(() => new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Calcutta" }).slice(0, 2))) === "01", "v12 bizday: fake clock is at 01:xx IST");
    assert(await p.$eval("#dateInput", (e) => e.value) === C, "v12 bizday: at 1:30 AM Today is still the previous calendar date " + C);
    assert(await visible(p, "#bizHint"), "v12 bizday: a small 'after midnight' hint is shown");
    await quickAdd(p, "tea 10 rupees");
    assert((await getEntries(p))[0].date === C, "v12 bizday: an entry made at 1:30 AM counts for the previous business day");
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({ path: path.join(root, "shot-v12-bizday-today.png") });
    // manual form: Today/Yesterday tag
    await click(p, "#btnIncome");
    await p.waitForSelector("#sheet:not([hidden])");
    assert(await visible(p, "#formDayChips"), "v12 bizday: Today / Yesterday tag on the entry form");
    await click(p, '#formDayChips [data-fday="-1"]');
    await fillIn(p, "fldItem", "coffee");
    await fillIn(p, "fldAmount", "30");
    await click(p, "#saveBtn");
    await p.waitForSelector("#sheet[hidden]");
    const ent = await getEntries(p);
    assert(ent.length === 2 && ent[1].date === addDays(C, -1), "v12 bizday: the Yesterday tag saves the entry on the day before: " + JSON.stringify(ent.map((e) => e.date)));
    // galla Yesterday chip
    await goto(p, "Summary");
    await click(p, '#gallaDays [data-gday="-1"]');
    await sleep(150);
    assert(await p.$eval("#dateInput", (e) => e.value) === addDays(C, -1), "v12 bizday: the galla Yesterday chip switches the day");
    await click(p, '#gallaDays [data-gday="0"]');
    await sleep(150);
    assert(await p.$eval("#dateInput", (e) => e.value) === C, "v12 bizday: galla Today chip = business day " + C);
    // Settings: cutoff
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    assert(await p.$eval("#setCutoff", (e) => e.value) === "3", "v12 bizday: default cutoff 3:00 AM");
    await p.evaluate(() => document.getElementById("setCutoff").scrollIntoView({ block: "center" }));
    await sleep(150);
    await p.screenshot({ path: path.join(root, "shot-v12-bizday.png") });
    await p.select("#setCutoff", "0");
    await click(p, "#saveSettings");
    await sleep(250);
    assert((await getSettings(p)).dayCutoffHour === 0, "v12 bizday: cutoff saved (midnight = old behaviour)");
    assert(await p.$eval("#dateInput", (e) => e.value) === addDays(C, 1) && !(await visible(p, "#bizHint")), "v12 bizday: with a midnight cutoff Today is the calendar date and the hint is gone");
    await bctx.close();
  }

  /* ================= 5. Storage: meter, banner, QuotaExceeded, archive ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    await quickAdd(p, "tea 10 rupees");
    assert(!(await visible(p, "#storageBanner")), "v12 storage: no banner while usage is low");
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    assert(/%/.test(await text(p, "#storageBox")), "v12 storage: Settings shows the usage meter: " + (await text(p, "#storageBox")));
    await click(p, "#closeSettings").catch(() => {});
    await p.evaluate(() => { try { document.getElementById("settings").hidden = true; document.getElementById("backdrop").hidden = true; } catch (e) { /* ignore */ } });
    // fill to ~80 %
    await p.evaluate(() => { localStorage.setItem("zz-filler", "x".repeat(2200000)); });
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(300);
    assert(await visible(p, "#storageBanner") && /getting full/.test(await text(p, "#storageBanner")) && /\d+(\.\d)?%/.test(await text(p, "#storageBanner")), "v12 storage: ≥75% shows the gentle banner: " + (await text(p, "#storageBanner")));
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({ path: path.join(root, "shot-v12-storage-banner.png") });
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    assert(await p.$eval("#storageBox .store-bar", (e) => e.classList.contains("warn")), "v12 storage: the Settings bar turns amber");
    await p.evaluate(() => document.getElementById("storageBox").scrollIntoView({ block: "center" }));
    await sleep(150);
    await p.screenshot({ path: path.join(root, "shot-v12-storage.png") });
    await p.evaluate(() => { document.getElementById("settings").hidden = true; document.getElementById("backdrop").hidden = true; });
    // "Later" snoozes the banner, a failed save does not
    await click(p, "#storLater");
    assert(!(await visible(p, "#storageBanner")), "v12 storage: Later hides the banner");
    await p.evaluate(() => localStorage.removeItem("zz-filler"));
    // QuotaExceededError: the entry stays in memory + loud error + backup prompt
    await p.evaluate(() => {
      window.__fail = true;
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (window.__fail && /^kadai-tracker/.test(k)) { const e = new DOMException("The quota has been exceeded.", "QuotaExceededError"); throw e; }
        return orig.call(this, k, v);
      };
    });
    await quickAdd(p, "vada 15 rupees");
    assert(/25/.test(await text(p, "#totIncome")), "v12 storage: with storage full the new entry is still on screen/in memory: " + (await text(p, "#totIncome")));
    assert(await visible(p, "#storageBanner") && await p.$eval("#storageBanner", (e) => e.classList.contains("err")), "v12 storage: error banner shown");
    assert(/couldn.t save|Could not save|could not save|can.t save/i.test(await text(p, "#storageBanner")) && (await visible(p, "#storBackup")), "v12 storage: banner says it could not save and offers Back up now: " + (await text(p, "#storageBanner")));
    assert((await getEntries(p)).length === 1, "v12 storage: only the earlier entry is on disk (the new one lives in memory until backed up)");
    await p.evaluate(() => { window.__fail = false; });
    await quickAdd(p, "bonda 20 rupees podu");
    assert((await getEntries(p)).length === 3 && !(await p.$eval("#storageBanner", (e) => e.classList.contains("err"))), "v12 storage: once space is free, the next save writes everything and clears the error");
    await bctx.close();
  }
  {
    // archive: PIN + two steps (save file, then remove)
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    const old1 = addDays(todayIso(), -400), old2 = addDays(todayIso(), -380), old3 = addDays(todayIso(), -370);
    await p.evaluate((k, sk, d1, d2, d3) => {
      const L = window.KadaiLogic;
      const mk = (i, date, extra) => Object.assign({ id: "arc-" + i, type: "income", item: "tea", qty: null, unit: "", unitPrice: null, amount: 10, note: "", date, payMode: "cash", customerName: "", creditPaid: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, extra || {});
      const entries = [mk(1, d1), mk(2, d2), mk(3, d3, { payMode: "credit", customerName: "Old debtor", amount: 70 }), mk(4, new Date().toISOString().slice(0, 10))];
      localStorage.setItem(k, JSON.stringify(entries));
      const s = JSON.parse(localStorage.getItem(sk));
      s.pin = L.createPinRecord("1234", "mother", "Lakshmi", Date.now()).pin;
      localStorage.setItem(sk, JSON.stringify(s));
    }, ENTRIES, SETTINGS, old1, old2, old3);
    await p.reload({ waitUntil: "networkidle0" });
    await p.evaluate(() => { window.__dl = []; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__dl.push(this.download); return; } return oc.call(this); }; });
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await maybePin(p);
    await p.waitForSelector("#settings:not([hidden])");
    await p.select("#archMonths", "6");
    // lock the app again (the PIN stays "remembered" for a few minutes after Settings was unlocked), then show Settings by force
    await click(p, "#btnLock");
    await sleep(200);
    await p.evaluate(() => { document.getElementById("settings").hidden = false; });
    await p.select("#archMonths", "6");
    await click(p, "#btnArchive");
    await sleep(300);
    assert(await visible(p, "#pinModal"), "v12 archive: asks for the PIN");
    await pinType(p, "1234");
    await p.waitForSelector("#dlg:not([hidden])");
    const dt = await text(p, "#dlgBody");
    assert(/Entries to archive\s*2/.test(dt) && /Kept \(credit still open\)\s*1/.test(dt), "v12 archive: dialog says 2 archived, 1 kept for an open credit: " + dt);
    assert(await p.$eval("#archRemove", (e) => e.disabled), "v12 archive: Remove is locked until the file is saved");
    await click(p, "#archSave");
    await sleep(200);
    assert((await p.evaluate(() => window.__dl)).some((n) => /archive/.test(n)), "v12 archive: the archive file was downloaded first");
    assert(!(await p.$eval("#archRemove", (e) => e.disabled)), "v12 archive: Remove unlocked after saving");
    await click(p, "#archRemove");
    await sleep(300);
    const ea = await getEntries(p);
    assert(ea.length === 2 && ea.some((e) => e.id === "arc-3") && ea.some((e) => e.id === "arc-4"), "v12 archive: old settled entries removed, open credit and today kept: " + JSON.stringify(ea.map((e) => e.id)));
    const sa = await getSettings(p);
    assert(sa.lastArchive && sa.lastArchive.count === 2 && sa.auditLog.some((a) => a.action === "archive"), "v12 archive: logged");
    await bctx.close();
  }

  /* ================= 6. Restore: Merge / Replace / Undo ================= */
  {
    const A = await newCtx(), B = await newCtx();
    const pa = await newPage(A), pb = await newPage(B);
    await fresh(pa, "en"); await fresh(pb, "en");
    const t0 = "2026-11-20T10:00:00.000Z", t1 = "2026-11-25T10:00:00.000Z";
    const put = (page, list) => page.evaluate((k, list) => { localStorage.setItem(k, JSON.stringify(list)); }, ENTRIES, list);
    const mk = (id, amount, updatedAt, extra) => Object.assign({ id, type: "income", item: "tea", qty: null, unit: "", unitPrice: null, amount, note: "", date: todayIso(), payMode: "cash", customerName: "", creditPaid: false, createdAt: t0, updatedAt }, extra || {});
    await put(pa, [mk("common", 10, t0), mk("only-a", 20, t0)]);
    await put(pb, [mk("common", 25, t1), mk("only-b", 40, t1)]);
    await pa.reload({ waitUntil: "networkidle0" }); await pb.reload({ waitUntil: "networkidle0" });
    const backup = await pb.evaluate((k, sk) => { const L = window.KadaiLogic; return JSON.stringify(L.buildBackupPayload(JSON.parse(localStorage.getItem(sk)), JSON.parse(localStorage.getItem(k)), Date.now())); }, ENTRIES, SETTINGS);
    const file = path.join(os.tmpdir(), "phoneB-backup.json");
    fs.writeFileSync(file, backup);
    await pa.evaluate(() => { window.__dl = []; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__dl.push(this.download); return; } return oc.call(this); }; });
    await click(pa, "#btnSettings"); await pa.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await pa.waitForSelector("#settings:not([hidden])");
    assert(/merge/i.test(await text(pa, "#settings")), "v12 restore: Settings says Restore or merge");
    const upload = async () => { const h = await pa.$("#importFile"); await h.uploadFile(file); await pa.waitForSelector("#dlg:not([hidden])"); };
    await upload();
    const dt = await text(pa, "#dlgBody");
    assert(/Entries in the file\s*2/.test(dt) && /On this phone now\s*2/.test(dt) && /\+1 new/.test(dt) && /1 updated/.test(dt), "v12 restore: merge dialog stats (+1 new, 1 updated): " + dt);
    assert(/Merge/.test(await text(pa, '#dlgActions [data-dlgact="0"]')) && /Replace/.test(await text(pa, '#dlgActions [data-dlgact="1"]')), "v12 restore: Merge is the first (default) button, Replace is separate");
    assert(await pa.evaluate(() => { const d = document.getElementById("dlg"); const r = d.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + 20); return !!el && d.contains(el); }), "v12 restore: the dialog sits above Settings (not hidden behind it)");
    await sleep(150);
    await pa.screenshot({ path: path.join(root, "shot-v12-merge.png") });
    await dlgAct(pa, 0);
    let ea = await getEntries(pa);
    const byId = (l) => Object.fromEntries(l.map((e) => [e.id, e]));
    assert(ea.length === 3 && byId(ea)["common"].amount === 25 && byId(ea)["only-a"] && byId(ea)["only-b"], "v12 restore: merge keeps A's entry, adds B's, the newer edit (25) wins, no duplicate: " + JSON.stringify(ea.map((e) => e.id + ":" + e.amount)));
    assert((await pa.evaluate(() => window.__dl)).some((n) => /before-restore/.test(n)), "v12 restore: a safety backup was downloaded automatically");
    assert(await pa.evaluate(() => !!localStorage.getItem("kadai-tracker-prerestore-v1")), "v12 restore: a snapshot is kept in the app too");
    // merging the same file again changes nothing (idempotent)
    await click(pa, "#btnSettings"); await pa.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; })); await pa.waitForSelector("#settings:not([hidden])");
    await upload();
    assert(/\+0 new/.test(await text(pa, "#dlgBody")), "v12 restore: merging the same file again adds nothing");
    await dlgAct(pa, 0);
    assert((await getEntries(pa)).length === 3, "v12 restore: still 3 entries after a second merge");
    // undo last restore
    await click(pa, "#btnSettings"); await pa.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; })); await pa.waitForSelector("#settings:not([hidden])");
    assert(await visible(pa, "#btnUndoRestore"), "v12 restore: Undo last restore is offered");
    await click(pa, "#btnUndoRestore");
    await pa.waitForSelector("#dlg:not([hidden])");
    await dlgAct(pa, 1);
    ea = await getEntries(pa);
    assert(ea.length === 3 || ea.length === 2, "v12 restore: undo ran");
    // Replace needs a second confirmation
    await click(pa, "#btnSettings"); await pa.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; })); await pa.waitForSelector("#settings:not([hidden])");
    await upload();
    await dlgAct(pa, 1);
    await pa.waitForSelector("#dlg:not([hidden])");
    assert(/Erase everything/.test(await text(pa, "#dlgBody")), "v12 restore: Replace opens a danger confirmation");
    const nBefore = (await getEntries(pa)).length;
    await dlgAct(pa, 0); // cancel
    assert((await getEntries(pa)).length === nBefore, "v12 restore: cancelling the Replace confirmation changes nothing");
    await click(pa, "#btnSettings"); await pa.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; })); await pa.waitForSelector("#settings:not([hidden])");
    await upload();
    await dlgAct(pa, 1);
    await pa.waitForSelector("#dlg:not([hidden])");
    await dlgAct(pa, 1);
    ea = await getEntries(pa);
    assert(ea.length === 2 && !byId(ea)["only-a"] && byId(ea)["only-b"], "v12 restore: Replace makes this phone exactly equal to the file: " + JSON.stringify(ea.map((e) => e.id)));
    await A.close(); await B.close();
  }

  /* ================= 7. v11 → v12 migration (paid flags become payment records) ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    await p.evaluate((k, sk) => {
      const now = new Date().toISOString();
      const base = { type: "income", item: "tea", qty: null, unit: "", unitPrice: null, note: "", payMode: "credit", createdAt: now, updatedAt: now };
      const d = new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10);
      localStorage.setItem(k, JSON.stringify([
        Object.assign({ id: "m1", amount: 80, date: d, customerName: "Paid Pat", creditPaid: true, creditPaidAt: now, creditPaidVia: "cash" }, base),
        Object.assign({ id: "m2", amount: 60, date: d, customerName: "Open Olive", creditPaid: false }, base)
      ]));
      const s = JSON.parse(localStorage.getItem(sk));
      delete s.kadanPay; delete s.dayCutoffHour;
      localStorage.setItem(sk, JSON.stringify(s));
    }, ENTRIES, SETTINGS);
    await p.reload({ waitUntil: "networkidle0" });
    const s = await getSettings(p);
    assert(Array.isArray(s.kadanPay) && s.kadanPay.length === 1 && s.kadanPay[0].amount === 80 && s.kadanPay[0].method === "cash", "v12 migrate: a v11 'paid' flag became one full payment record");
    await goto(p, "Kadan");
    const kt = await text(p, "#kadanList");
    assert(/Open Olive/.test(kt) && /60/.test(kt) && (await p.$$eval("#kadanList [data-paid]", (l) => l.length)) === 1 && /Recent payments/.test(kt), "v12 migrate: settled stays settled (only in payment history), open stays open: " + kt);
    assert(errs.length === 0, "v12: no page errors: " + errs.join(" | "));
    await bctx.close();
  }

  /* ================= 8. Hindi + Marathi: no Tamil on the new v12 screens ================= */
  for (const lang of ["hi", "mr"]) {
    const C = todayIso();
    const off = Date.parse(addDays(C, 1) + "T01:30:00+05:30") - Date.now();
    const bctx = await newCtx();
    const p = await newPage(bctx, off);
    await fresh(p, lang);
    await p.evaluate((k, d) => {
      const now = new Date().toISOString();
      localStorage.setItem(k, JSON.stringify([{ id: "h1", type: "income", item: "tea", qty: null, unit: "", unitPrice: null, amount: 500, note: "", date: d, payMode: "credit", customerName: "Ramesh", creditPaid: false, createdAt: now, updatedAt: now }]));
      localStorage.setItem("zz-filler", "x".repeat(2200000));
    }, ENTRIES, C);
    await p.reload({ waitUntil: "networkidle0" });
    await p.evaluate(() => { window.__dl = []; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__dl.push(this.download); return; } return oc.call(this); }; });
    const tamilIn = () => p.evaluate(() => {
      const skip = ".lg-n, #entryList .item, #entryList .meta, #kadanList, #setShopName, #menuEditor, #stockList, #staffList, .person-row .pn, #filterBar, #comboRow .cn, #supList strong, #comboEditor select, #comboEditor input, #wasteItemSel, #topCard, #rollBody li";
      const bad = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode;
        if (!/[\u0B80-\u0BFF]/.test(n.textContent)) continue;
        const el = n.parentElement;
        if (!el || el.closest(skip)) continue;
        const st = getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden" || el.getClientRects().length === 0) continue;
        bad.push(n.textContent.trim().slice(0, 40));
      }
      return bad;
    });
    const chk = async (label) => { const x = await tamilIn(); assert(x.length === 0, "v12 " + lang + ": " + label + " has no Tamil: " + JSON.stringify(x)); };
    await chk("Today (storage banner + after-midnight hint)");
    await goto(p, "Kadan");
    await click(p, "[data-paid]");
    await p.waitForSelector("#dlg:not([hidden])");
    await fillIn(p, "payAmt", "900");
    await dlgAct(p, 1);
    await chk("partial-payment dialog (with error)");
    await fillIn(p, "payAmt", "200");
    await dlgAct(p, 1);
    await chk("Kadan with payment history");
    await goto(p, "Summary");
    await chk("Summary (galla Today/Yesterday)");
    await goto(p, "Today");
    await click(p, "#btnIncome");
    await p.waitForSelector("#sheet:not([hidden])");
    await chk("entry form with Today/Yesterday");
    await back(p);
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    await chk("Settings (business day, restore, storage)");
    const file = path.join(os.tmpdir(), "v12-hi-backup.json");
    fs.writeFileSync(file, JSON.stringify({ app: "kadai-tracker", version: 3, exportedAt: new Date().toISOString(), settings: {}, entries: [{ id: "zz9", type: "income", item: "tea", amount: 5, date: C, payMode: "cash", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }] }));
    await (await p.$("#importFile")).uploadFile(file);
    await p.waitForSelector("#dlg:not([hidden])");
    await chk("restore merge dialog");
    await dlgAct(p, 1);
    await chk("replace confirmation");
    await dlgAct(p, 0);
    await p.evaluate(() => { document.getElementById("archMonths").value = "3"; });
    await p.evaluate((k) => {
      const d = new Date(Date.now() - 300 * 86400000).toISOString().slice(0, 10);
      const es = JSON.parse(localStorage.getItem(k)); es.push({ id: "old1", type: "income", item: "tea", qty: null, unit: "", unitPrice: null, amount: 9, note: "", date: d, payMode: "cash", customerName: "", creditPaid: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); localStorage.setItem(k, JSON.stringify(es));
    }, ENTRIES);
    await p.reload({ waitUntil: "networkidle0" });
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    await p.select("#archMonths", "3");
    await click(p, "#btnArchive");
    await p.waitForSelector("#dlg:not([hidden])");
    await chk("archive dialog");
    await dlgAct(p, 2);
    await p.evaluate(() => { window.__fail = true; const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__fail && /^kadai-tracker/.test(k)) throw new DOMException("quota", "QuotaExceededError"); return orig.call(this, k, v); }; document.getElementById("settings").hidden = true; });
    await quickAdd(p, "tea 10 rupees");
    await chk("storage-full error banner");
    await bctx.close();
  }
  console.log("v12 browser checks passed");
};
