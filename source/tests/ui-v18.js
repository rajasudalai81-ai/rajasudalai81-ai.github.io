"use strict";
/* v18 browser checks: Cash/UPI menu switch, Today fits one 360x740 screen, worker mode, shop wizard (first launch only),
   note counter, Close Day, delete + merge tombstone, and NO network request to Firebase / gstatic while the cloud config is null.
   Called from ui-smoke.js:  await require("./ui-v18").run(ctx) */
const path = require("path");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root, SHOTS } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const requests = [];
  const SETTINGS = "kadai-tracker-settings-v3";
  const ENTRIES = "kadai-tracker-v3";
  const origin = new URL(url).origin;

  async function newPage(width, height) {
    const page = await browser.newPage();
    await page.setViewport({ width: width || 360, height: height || 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    page.on("request", (r) => requests.push(r.url()));
    return page;
  }
  async function fresh(page, lang, opts) {
    opts = opts || {};
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.waitForSelector("#langFirst:not([hidden])");
    await page.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang || "ta");
    await page.waitForFunction(() => document.getElementById("langFirst").hidden);
    if (opts.keepWizard) return;
    await page.waitForSelector("#shopFirst:not([hidden])");
    await page.evaluate(() => document.getElementById("wizSkip").click());
    await page.waitForFunction(() => document.getElementById("shopFirst").hidden);
  }
  const entries = (page) => page.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k) || "[]"); return (Array.isArray(d) ? d : d.entries || []); }, ENTRIES);
  const live = async (page) => (await entries(page)).filter((e) => !e.deleted);
  const settings = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), SETTINGS);
  const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); b.scrollIntoView({ block: "center" }); b.click(); }, sel);
  const visible = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; }, sel);
  const hideToast = (page) => page.evaluate(() => { document.getElementById("toast").classList.remove("show"); });
  const dismissBanners = (page) => page.evaluate(() => { for (const id of ["installBanner", "backupBanner", "storageBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
  const tile = (page, id) => page.evaluate((i) => document.querySelector('#menuGrid [data-menu="' + i + '"]').click(), id);
  const fillIn = (page, id, text) => page.evaluate((id, text) => { const el = document.getElementById(id); el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); }, id, text);
  async function pinType(page, digits) {
    for (const d of digits) await page.evaluate((k) => document.querySelector('#pinPad [data-pk="' + k + '"]').click(), d);
    await sleep(380);
  }
  async function setPin(page) {
    await click(page, "#btnSettings"); await page.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await page.waitForSelector("#btnPinSet", { visible: true });
    await click(page, "#btnPinSet");
    await page.waitForSelector("#pinModal:not([hidden])");
    await pinType(page, "1234");
    await pinType(page, "1234");
    await page.waitForSelector("#pinViewSetup:not([hidden])");
    await page.select("#pinQSel", "mother");
    await fillIn(page, "pinASet", "Lakshmi");
    await click(page, "#pinSetupSave");
    await page.waitForFunction(() => document.getElementById("pinModal").hidden);
    await click(page, "#closeSettings");
    await page.evaluate(() => document.getElementById("btnLock").click()); // lock now (owner PIN session ends)
  }

  /* ===== 1. Cash / UPI switch above the quick menu ===== */
  {
    const p = await newPage(360, 740);
    await fresh(p, "en");
    await dismissBanners(p);
    assert(await visible(p, "#menuPaySeg"), "v18 toggle: Cash/UPI switch is visible");
    const order = await p.evaluate(() => { const a = document.getElementById("menuPaySeg"), b = document.getElementById("menuGrid"); return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? "above" : "below"; });
    assertEq(order, "above", "v18 toggle sits above the menu tiles");
    assert(await p.evaluate(() => document.querySelector('#menuPaySeg [data-mpay="upi"]').classList.contains("on")), "v18 toggle: default is UPI on load (v19.4: UPI by default, changeable to Cash in Settings)");
    await tile(p, "idli");
    await hideToast(p);
    await click(p, '#menuPaySeg [data-mpay="cash"]');
    await tile(p, "idli");
    await p.waitForFunction(() => document.getElementById("toast").classList.contains("show"));
    const toastTxt = await p.$eval("#toastMsg", (e) => e.textContent);
    assert(!/UPI/.test(toastTxt), "v18 toggle: after switching to Cash the toast no longer says UPI (" + toastTxt.slice(0, 60) + ")");
    await tile(p, "idli");
    await click(p, '#menuPaySeg [data-mpay="upi"]');
    await tile(p, "idli");
    const es = await live(p);
    const upi = es.filter((e) => e.payMode === "upi");
    const cash = es.filter((e) => e.payMode !== "upi");
    assert(upi.length === 1 && cash.length === 1, "v18 toggle: cash and UPI rows of the same item stay separate (cash " + cash.length + ", upi " + upi.length + ")");
    assertEq(upi[0].qty, 2, "v18 toggle: two UPI taps = qty 2 on the UPI row");
    assertEq(cash[0].qty, 2, "v18 toggle: two cash taps = qty 2 on the cash row");
    // a combo / the galla check: UPI money is not in the cash box
    await click(p, 'nav button[data-tab="Summary"], .tabbar button[data-tab="Summary"]');
    await p.waitForSelector("#gallaCard", { visible: true });
    const exp = await p.evaluate(() => document.getElementById("gallaBreakdown").textContent);
    assert(/20/.test(exp) && !/40/.test(exp.split("=")[0] || ""), "v18 galla: only the cash sales (₹20) count towards the cash box: " + exp.replace(/\s+/g, " ").slice(0, 120));
    await p.reload({ waitUntil: "networkidle0" });
    assert(await p.evaluate(() => document.querySelector('#menuPaySeg [data-mpay="upi"]').classList.contains("on")), "v18 toggle: back to the default (UPI) after reload");
    await p.close();
  }

  /* ===== 2. Today fits on one 360x740 screen; no horizontal overflow at 360 / 320 ===== */
  for (const w of [360, 320]) {
    const p = await newPage(w, 740);
    await fresh(p, "ta");
    await dismissBanners(p);
    const m = await p.evaluate(() => {
      const r = (sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; };
      const tiles = [...document.querySelectorAll("#menuGrid > *")].map((e) => e.getBoundingClientRect().bottom);
      return { tabTop: r(".tabbar").top, micB: r("#micBig").bottom, micH: r("#micBig").height, segTop: r("#menuPaySeg").top, segBottom: r("#menuPaySeg").bottom, tilesBottom: Math.max(...tiles), totalsTop: r(".totals").top, input: r("#quickEntry").top, sw: document.documentElement.scrollWidth, iw: window.innerWidth, people: r("#btnPeople").height };
    });
    assert(m.sw <= m.iw, "v18 " + w + "px: no horizontal overflow (scrollWidth " + m.sw + " ≤ " + m.iw + ")");
    if (w === 360) {
      assert(m.micH <= 100 && m.micH >= 80, "v18 fold: compact mic (" + m.micH + "px)");
      assert(m.totalsTop > 0 && m.input > 0 && m.micB <= m.tabTop && m.input <= m.tabTop, "v18 fold 360x740 (classic layout, v19.4: the big profit card pushes the item tiles below the fold; the everyday simple screen has no tiles): totals, mic and input fit without scrolling: " + JSON.stringify(m));
      for (const id of ["micBig", "quickEntry", "quickBtn", "btnPeople", "menuGrid", "totIncome", "totExpense", "totProfit", "btnAdd"]) assert(await p.$("#" + id), "v18 id kept: #" + id);
      await p.screenshot({ path: path.join(root, "shot-v18-today.png") });
    }
    await p.close();
  }

  /* ===== 3. Shop wizard: first launch only, skippable ===== */
  {
    const p = await newPage(360, 740);
    await fresh(p, "en", { keepWizard: true });
    await p.waitForSelector("#shopFirst:not([hidden])");
    assert(await visible(p, "#shopFirst"), "v18 wizard: shown right after the language step on first launch");
    assertEq(await p.$$eval("#wizGrid [data-tpl]", (a) => a.map((x) => x.getAttribute("data-tpl")).join(",")), "tea,kirana,snacks,blank", "v18 wizard: four templates");
    await click(p, '#wizGrid [data-tpl="kirana"]');
    await fillIn(p, "wizName", "Sri Murugan Stores");
    await fillIn(p, "wizSub", "Since 1999");
    await p.screenshot({ path: path.join(root, "shot-v18-wizard.png") });
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    assert(sw <= 360, "v18 wizard: no overflow at 360px");
    await click(p, "#wizStart");
    await p.waitForFunction(() => document.getElementById("shopFirst").hidden);
    const s = await settings(p);
    assert(s.shopTemplate === "kirana" && s.shopName === "Sri Murugan Stores" && s.shopSub === "Since 1999" && s.wizardDone === true, "v18 wizard: template, name and sub title saved");
    assert(Array.isArray(s.menu) && s.menu.length >= 6 && !s.menu.some((m) => m.id === "idli"), "v18 wizard: kirana menu replaces the tea menu (" + (s.menu || []).length + " items)");
    assert(/Sri Murugan Stores/.test(await p.$eval("header.top", (e) => e.textContent)) && /Since 1999/.test(await p.$eval("header.top .sub", (e) => e.textContent)), "v18 wizard: header shows the shop name and sub title");
    // Settings can edit the sub title
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#setShopSub", { visible: true });
    assertEq(await p.$eval("#setShopSub", (e) => e.value), "Since 1999", "v18 settings: sub title field shows the saved value");
    await fillIn(p, "setShopSub", "Fresh & cheap");
    await click(p, "#saveSettings");
    await sleep(300);
    assertEq((await settings(p)).shopSub, "Fresh & cheap", "v18 settings: sub title saved");
    assert(/Cloud Sync: not set up yet/.test(await p.$eval("#cloudStatus", (e) => e.textContent)), "v18 settings: ☁️ Cloud Sync row says not set up yet");
    await p.reload({ waitUntil: "networkidle0" });
    assert(!(await visible(p, "#shopFirst")) && !(await visible(p, "#langFirst")), "v18 wizard: not shown again after the first launch");
    await p.close();

    // Skip keeps the tea menu
    const q = await newPage(360, 740);
    await fresh(q, "ta"); // clicks Skip
    const s2 = await settings(q);
    assert(s2.wizardDone === true && (s2.menu || []).some((m) => m.id === "idli"), "v18 wizard: Skip keeps today's tea menu");
    assert(/இட்லி • தோசை • டீ/.test(await q.$eval("header.top .sub", (e) => e.textContent)), "v18 wizard: skipped → the classic sub title");
    await q.close();

    // an existing shop (v17 data, language already chosen) never sees the wizard and keeps its menu
    const o = await newPage(360, 740);
    await o.goto(url, { waitUntil: "networkidle0" });
    await o.evaluate((E, S) => {
      localStorage.clear();
      localStorage.setItem(E, JSON.stringify([{ id: "old1", type: "income", date: new Date().toISOString().slice(0, 10), item: "இட்லி", qty: 1, unitPrice: 10, amount: 10, payMode: "cash", createdAt: new Date().toISOString() }]));
      localStorage.setItem(S, JSON.stringify({ lang: "ta", shopName: "என் கடை", menu: [{ id: "x1", nameTa: "ஒன்று", nameEn: "One", price: 5, unit: "எண்ணிக்கை", costPrice: 0 }] }));
    }, ENTRIES, SETTINGS);
    await o.reload({ waitUntil: "networkidle0" });
    await sleep(300);
    assert(!(await visible(o, "#shopFirst")) && !(await visible(o, "#langFirst")), "v18 wizard: an existing v17 shop never sees it");
    const s3 = await settings(o);
    assert(s3.menu.length === 1 && s3.menu[0].id === "x1" && s3.shopName === "என் கடை", "v18 wizard: existing menu / name untouched");
    assert(/இட்லி • தோசை • டீ/.test(await o.$eval("header.top .sub", (e) => e.textContent)), "v18: existing shop keeps the classic sub title");
    await o.close();
  }

  /* ===== 4. Worker mode (PIN set, not unlocked) ===== */
  {
    const p = await newPage(360, 740);
    await fresh(p, "en");
    await dismissBanners(p);
    await tile(p, "idli");
    // yesterday's entry so a "past" row exists
    await p.evaluate((E) => {
      const d = JSON.parse(localStorage.getItem(E)); const y = new Date(Date.now() - 86400000);
      const iso = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
      d.push({ id: "past1", type: "income", date: iso, item: "இட்லி", qty: 1, unitPrice: 10, amount: 10, payMode: "cash", createdAt: new Date().toISOString() });
      localStorage.setItem(E, JSON.stringify(d));
    }, ENTRIES);
    await p.reload({ waitUntil: "networkidle0" });
    await dismissBanners(p);
    assert(await visible(p, "#navShop") && await visible(p, "#navSummary") && await visible(p, "#btnSettings"), "v18 owner view (no PIN): everything visible");
    assert(!(await visible(p, "#workerRibbon")), "v18 no PIN: no worker ribbon");
    await setPin(p);
    await p.waitForFunction(() => document.body.classList.contains("worker-mode"));
    await dismissBanners(p);
    assert(await visible(p, "#workerRibbon"), "v18 worker: ribbon shown");
    for (const sel of ["#navShop", "#navSummary", "#btnSettings", "#backupBanner"]) assert(!(await visible(p, sel)), "v18 worker: " + sel + " hidden");
    assert(await visible(p, "#menuPaySeg") && await visible(p, "#menuGrid") && await visible(p, "#micBig") && await visible(p, "#quickEntry"), "v18 worker: quick menu, Cash/UPI, mic and type box visible");
    assert(await visible(p, "#navKadan, .tabbar button[data-tab=\"Kadan\"]"), "v18 worker: Credit tab (add payment) still visible");
    assert(/•/.test(await p.$eval("#totProfit", (e) => e.textContent)), "v18 worker: profit masked");
    // today's rows keep delete; past rows have none
    await p.evaluate(() => { const r = document.querySelector(".row:not(.past)"); if (r) r.click(); }); // v18.2: the action strip opens when the row is tapped
    const delToday = await p.evaluate(() => { const b = document.querySelector(".row:not(.past) .btn-del"); return !!b && b.getClientRects().length > 0; });
    assert(delToday, "v18 worker: today's own entries can still be deleted");
    await p.evaluate(() => { const d = document.getElementById("dateInput"); d.value = d.value; });
    await p.screenshot({ path: path.join(root, "shot-v18-worker.png") });
    // owner unlock
    await click(p, "#btnLock");
    await p.waitForSelector("#pinModal:not([hidden])");
    await pinType(p, "1234");
    await p.waitForFunction(() => !document.body.classList.contains("worker-mode"));
    assert(await visible(p, "#navShop") && await visible(p, "#navSummary") && await visible(p, "#btnSettings") && !(await visible(p, "#workerRibbon")), "v18 owner unlock restores everything");
    await p.close();
  }

  /* ===== 5. Galla note counter + Close Day ===== */
  {
    const p = await newPage(360, 740);
    await fresh(p, "en");
    await dismissBanners(p);
    await tile(p, "idli"); await tile(p, "idli"); await tile(p, "idli"); // ₹30 cash
    await click(p, '.tabbar button[data-tab="Summary"]');
    await p.waitForSelector("#gallaCard", { visible: true });
    assert(!(await visible(p, "#notesBox")), "v18 notes: counter is collapsed by default");
    await click(p, "#notesToggle");
    assert(await visible(p, "#notesBox"), "v18 notes: expands");
    await fillIn(p, "gallaOpening", "100");
    await click(p, "#gallaOpeningSave");
    await p.evaluate(() => { const set = (k, v) => { const i = document.querySelector('[data-note="' + k + '"]'); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); }; set("100", "1"); set("20", "1"); set("10", "1"); set("coins", "0"); });
    assertEq(await p.$eval("#gallaActual", (e) => e.value), "130", "v18 notes: counted total fills the actual cash field");
    assert(/130/.test(await p.$eval("#notesTotal", (e) => e.textContent)), "v18 notes: total shown");
    await click(p, "#notesUse");
    await sleep(300);
    const g = (await settings(p)).galla;
    assert(JSON.stringify(g).includes("130"), "v18 notes: 'Use this total' saves the actual cash (" + JSON.stringify(g) + ")");
    await p.screenshot({ path: path.join(root, "shot-v18-galla-notes.png") });
    // Close Day
    let waUrl = "";
    await p.evaluate(() => { window.__wa = ""; window.open = (u) => { window.__wa = u; return null; }; });
    await click(p, "#btnCloseDay");
    await p.waitForSelector("#dlg:not([hidden])");
    const dlg = await p.$eval("#dlgBody", (e) => e.textContent);
    assert(/Close day/.test(dlg) && /Expected cash/.test(dlg) && /130|Extra|Short|matches/.test(dlg), "v18 close day: dialog shows the galla check (" + dlg.replace(/\s+/g, " ").slice(0, 100) + ")");
    assert(/matches|Short|Extra|Count/.test(dlg), "v18 close day: result line");
    assert(/Backup|backup/.test(dlg), "v18 close day: backup reminder line");
    await click(p, "#cdWhatsApp");
    await sleep(200);
    waUrl = await p.evaluate(() => window.__wa);
    assert(/^https:\/\/wa\.me\/\?text=/.test(waUrl), "v18 close day: opens a WhatsApp share of the day summary");
    assert(/Idli|idli|இட்லி/.test(decodeURIComponent(waUrl)), "v18 close day: summary text has the day's sales");
    assert(await visible(p, "#cdBackup"), "v18 close day: backup offered");
    await p.evaluate(() => { window.__dl = 0; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dl += 1; else oc.call(this); }; navigator.share = undefined; });
    await click(p, "#cdBackup");
    await sleep(500);
    assert((await p.evaluate(() => window.__dl)) >= 1 || (await settings(p)).lastBackup, "v18 close day: JSON backup taken");
    await click(p, "#cdDone");
    await p.close();
  }

  /* ===== 6. Delete + merge tombstone, restore ===== */
  {
    const p = await newPage(360, 740);
    await fresh(p, "en");
    await dismissBanners(p);
    await tile(p, "tea");
    const id = (await live(p))[0].id;
    await p.evaluate(() => document.querySelector(".row .btn-del").click());
    await p.waitForFunction(() => !document.getElementById("confirmDelete").closest("[hidden]") || true);
    await p.evaluate(() => { const c = document.getElementById("confirmDelete"); if (c && c.getClientRects().length) c.click(); });
    await sleep(300);
    let all = await entries(p);
    assert(all.length === 1 && all[0].deleted === true && all[0].deletedAt && all[0].updatedAt, "v18 delete: stored as a tombstone (deleted:true + deletedAt + updatedAt)");
    assertEq((await live(p)).length, 0, "v18 delete: no live entry");
    assertEq(await p.$eval("#totIncome", (e) => e.textContent.replace(/\D/g, "")), "0", "v18 delete: totals ignore the tombstone");
    // undo restores the same id
    const hasUndo = await p.evaluate(() => { const u = document.getElementById("toastUndo") || document.querySelector("#toast [data-undo], #toast button"); return !!u; });
    if (hasUndo) {
      await p.evaluate(() => (document.getElementById("toastUndo") || document.querySelector("#toast [data-undo], #toast button")).click());
      await sleep(300);
      all = await entries(p);
      assert(all.length === 1 && !all[0].deleted && all[0].id === id, "v18 undo: same id is live again, no duplicate");
    }
    // merge: another phone has an OLDER live copy; the newer delete must win
    await p.evaluate((E) => {
      const d = JSON.parse(localStorage.getItem(E));
      d[0].deleted = true; d[0].deletedAt = new Date().toISOString(); d[0].updatedAt = d[0].deletedAt;
      localStorage.setItem(E, JSON.stringify(d));
    }, ENTRIES);
    await p.reload({ waitUntil: "networkidle0" });
    const r = await p.evaluate((E) => {
      const KL = window.KadaiLogic;
      const raw = JSON.parse(localStorage.getItem(E));
      const older = Object.assign({}, raw[0], { deleted: false, deletedAt: null, updatedAt: "2020-01-01T00:00:00.000Z" });
      delete older.deleted; delete older.deletedAt;
      const m = KL.mergeBackups({ entries: raw, settings: {} }, { entries: [older], settings: {} });
      return m.entries.map((e) => ({ id: e.id, deleted: !!e.deleted }));
    }, ENTRIES);
    assert(r.length === 1 && r[0].deleted === true, "v18 merge: a newer delete beats the older live copy from another phone");
    // storage meter + archive paths still run with tombstones present
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#storageInfo, #storageMeter, #setShopName", { visible: true });
    assert(errs.length === 0, "v18: no page errors so far: " + errs.join(" | "));
    await p.close();
  }

  /* ===== 7. Cloud sync is OFF: zero requests to Firebase / gstatic / identitytoolkit ===== */
  {
    const bad = requests.filter((u) => /firebase|firestore|gstatic|googleapis|identitytoolkit|securetoken/i.test(u));
    assertEq(bad.length, 0, "v18 cloud: no network request to Firebase / gstatic while FIREBASE_CONFIG is null (" + bad.slice(0, 3).join(", ") + ")");
    const ext = requests.filter((u) => /^https?:/.test(u) && new URL(u).origin !== origin);
    assertEq(ext.length, 0, "v18 cloud: the app made no cross-origin request at all (" + ext.slice(0, 3).join(", ") + ")");
    const p = await newPage(360, 740);
    await fresh(p, "en");
    const st = await p.evaluate(() => window.KadaiSync && window.KadaiSync.status());
    assert(st && st.state === "off" && st.configured === false, "v18 cloud: KadaiSync status is off");
    await p.close();
  }
  assertEq(errs.length, 0, "v18: no page errors (" + errs.slice(0, 2).join(" | ") + ")");
  console.log("v18 browser checks: passed");

  function assertEq(a, b, m) { assert(a === b, m + " — expected " + JSON.stringify(b) + ", got " + JSON.stringify(a)); }
};
