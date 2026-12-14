"use strict";
/* v18.2 browser checks: Settings accordion (4 cards), "Show small English text" toggle, GPay-style entry rows (tap = actions),
   at most one banner, slim reminder strip, collapsed "By person", haptic buzz on save, no horizontal overflow at 360 / 320 (light + dark).
   Also writes shot-v182-today.png, shot-v182-settings.png, shot-v182-row-open.png, shot-v182-no-en.png.
   Called from ui-smoke.js:  await require("./ui-v182").run(ctx) */
const path = require("path");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const SETTINGS = "kadai-tracker-settings-v3";

  async function newPage(width) {
    const page = await browser.newPage();
    await page.setViewport({ width: width || 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    await page.evaluateOnNewDocument(() => { window.__buzz = []; navigator.vibrate = (n) => { window.__buzz.push(n); return true; }; });
    return page;
  }
  async function fresh(page, lang) {
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.waitForSelector("#langFirst:not([hidden])");
    await page.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang || "ta");
    await page.waitForFunction(() => document.getElementById("langFirst").hidden);
    await page.waitForSelector("#shopFirst:not([hidden])");
    await page.evaluate(() => document.getElementById("wizSkip").click());
    await page.waitForFunction(() => document.getElementById("shopFirst").hidden);
    await page.evaluate(() => { for (const id of ["installBanner", "backupBanner", "storageBanner", "updateBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
  }
  const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); b.scrollIntoView({ block: "center" }); b.click(); }, sel);
  const fillIn = (page, id, text) => page.evaluate((id, text) => { const el = document.getElementById(id); el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); }, id, text);
  const settings = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), SETTINGS);
  const tile = (page, id) => page.evaluate((i) => document.querySelector('#menuGrid [data-menu="' + i + '"]').click(), id);
  const hideToast = (page) => page.evaluate(() => { document.getElementById("toast").classList.remove("show"); });
  const overflow = (page, width) => page.evaluate((w) => {
    const bad = [];
    if (document.documentElement.scrollWidth > w) bad.push("page " + document.documentElement.scrollWidth);
    for (const el of document.querySelectorAll("button, label, h2, h3, summary, .row, .row-sub, .amt, .item, .set-group, .tot")) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      if (r.right > w + 1 || r.left < -1) bad.push("outside: " + (el.id || el.className || el.tagName) + " " + Math.round(r.left) + ".." + Math.round(r.right));
    }
    return bad;
  }, width);

  /* ===== 1. Settings accordion ===== */
  {
    const p = await newPage(360);
    await fresh(p, "ta");
    await click(p, "#btnSettings");
    await p.waitForSelector("#settings:not([hidden])");
    const gs = await p.$$eval("details.set-group", (a) => a.map((d) => ({ id: d.id, open: d.open, h: d.querySelector("summary").getBoundingClientRect().height, text: d.querySelector("summary").textContent.replace(/\s+/g, " ").trim() })));
    assert(gs.length === 4 && gs.map((g) => g.id).join() === "setGrpLang,setGrpShop,setGrpPin,setGrpBackup", "v18.2 settings: 4 groups in order: " + JSON.stringify(gs.map((g) => g.id)));
    assert(gs.every((g) => g.h >= 52), "v18.2 settings: big summaries (≥ 52px): " + gs.map((g) => Math.round(g.h)).join(","));
    assert(gs.every((g) => !g.open), "v18.2 settings: all four groups start closed");
    assert(/🗣/.test(gs[0].text) && /🏪/.test(gs[1].text) && /🔒/.test(gs[2].text) && /💾/.test(gs[3].text), "v18.2 settings: icons " + gs.map((g) => g.text).join(" | "));
    // every old control still lives in the right group
    const where = await p.evaluate(() => {
      const g = (id) => { const e = document.getElementById(id) || document.querySelector(id); const d = e && e.closest("details.set-group"); return d ? d.id : null; };
      return {
        lang: g('[data-setlang="hi"]'), theme: g('[data-theme-mode="dark"]'), voice: g('[data-voicemode="hold"]'), sub: g("setShowEnSub"),
        shop: g("setShopName"), shopSub: g("setShopSub"), menu: g("menuEditor"), combos: g("comboEditor"), cutoff: g("setCutoff"), device: g("setDevice"), save: g("saveSettings"),
        pin: g("btnPinSet"), merge: g("btnMergePeople"), kinds: g("kindMemList"),
        audit: g("btnAudit"), share: g("btnShareBackup"), exp: g("btnExport"), imp: g("importFile"), archive: g("btnArchive"), storage: g("storageBox"), cloud: g("cloudStatus")
      };
    });
    const exp = { lang: "setGrpLang", theme: "setGrpLang", voice: "setGrpLang", sub: "setGrpLang", shop: "setGrpShop", shopSub: "setGrpShop", menu: "setGrpShop", combos: "setGrpShop", cutoff: "setGrpShop", device: "setGrpShop", save: "setGrpShop", pin: "setGrpPin", merge: "setGrpPin", kinds: "setGrpPin", audit: "setGrpBackup", share: "setGrpBackup", exp: "setGrpBackup", imp: "setGrpBackup", archive: "setGrpBackup", storage: "setGrpBackup", cloud: "setGrpBackup" };
    assert(JSON.stringify(where) === JSON.stringify(exp), "v18.2 settings: nothing removed, every control sits in its group: " + JSON.stringify(where));
    // a button inside a CLOSED group still works when called
    await p.evaluate(() => document.getElementById("btnAudit").click());
    assert(await p.evaluate(() => !document.getElementById("auditList").hidden), "v18.2 settings: a button in a closed group still works when called");
    // tapping a summary opens it, tapping another keeps both usable
    await click(p, "#setGrpPin > summary");
    assert(await p.evaluate(() => document.getElementById("setGrpPin").open), "v18.2 settings: tap opens the group");
    await p.waitForSelector("#btnPinSet", { visible: true });
    await click(p, "#setGrpPin > summary");
    assert(await p.evaluate(() => !document.getElementById("setGrpPin").open), "v18.2 settings: tap again closes it");
    await p.evaluate(() => { document.querySelectorAll("details.set-group").forEach((d) => { d.open = false; }); });
    await p.evaluate(() => document.getElementById("settings").scrollTo(0, 0));
    await sleep(200);
    await p.screenshot({ path: path.join(root, "shot-v182-settings.png") });
    await p.evaluate(() => { document.querySelectorAll("details.set-group").forEach((d) => { d.open = d.id === "setGrpLang"; }); });
    await sleep(200);
    await p.screenshot({ path: path.join(root, "shot-v182-settings-open.png") });
    // overflow with everything open
    await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    const bad = await overflow(p, 360);
    assert(bad.length === 0, "v18.2 settings (all open) @360 no overflow: " + bad.slice(0, 3).join(" | "));
    await p.close();
  }

  /* ===== 2. "Show small English text" ===== */
  {
    const p = await newPage(360);
    await fresh(p, "ta");
    await tile(p, "tea");
    await hideToast(p);
    const enList = () => p.evaluate(() => [...document.querySelectorAll(".bi .en, .tl .en, .en-sub")].filter((e) => { if (e.closest("[hidden]")) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).display !== "none"; }).map((e) => (e.parentElement.id || e.parentElement.className || "") + ">" + e.textContent.slice(0, 20)));
    const enVisible = async () => (await enList()).length;
    assert((await enVisible()) > 10, "v18.2 subtitles: ON by default → English lines are visible");
    assert((await settings(p)).showEnSub !== false && await p.evaluate(() => !document.body.classList.contains("no-en-sub")), "v18.2 subtitles: default ON, body class absent");
    await click(p, "#btnSettings");
    await p.evaluate(() => { document.getElementById("setGrpLang").open = true; });
    await p.waitForSelector("#setShowEnSub", { visible: true });
    await click(p, "#setShowEnSub");
    await sleep(150);
    assert(await p.evaluate(() => document.body.classList.contains("no-en-sub")), "v18.2 subtitles: OFF adds body.no-en-sub");
    assert((await settings(p)).showEnSub === false, "v18.2 subtitles: saved in the settings (showEnSub=false)");
    await click(p, "#closeSettings");
    await sleep(200);
    assert((await enVisible()) === 0, "v18.2 subtitles: OFF hides every English sub-line (" + JSON.stringify(await enList()) + " left)");
    await hideToast(p);
    await p.evaluate(() => window.scrollTo(0, 0));
    await sleep(200);
    await p.screenshot({ path: path.join(root, "shot-v182-no-en.png") });
    const bad = await overflow(p, 360);
    assert(bad.length === 0, "v18.2 subtitles OFF @360 no overflow: " + bad.slice(0, 3).join(" | "));
    await p.reload({ waitUntil: "networkidle0" });
    assert(await p.evaluate(() => document.body.classList.contains("no-en-sub")) && (await enVisible()) === 0, "v18.2 subtitles: still OFF after a reload");
    // other languages too
    for (const l of ["hi", "mr"]) {
      await p.evaluate((x) => { document.querySelector('[data-setlang="' + x + '"]').click(); }, l);
      await sleep(200);
      assert((await enVisible()) === 0, "v18.2 subtitles OFF (" + l + ") hides English lines");
    }
    // ON again
    await click(p, "#btnSettings");
    await p.evaluate(() => { document.getElementById("setGrpLang").open = true; });
    await click(p, "#setShowEnSub");
    await sleep(150);
    assert(await p.evaluate(() => !document.body.classList.contains("no-en-sub")) && (await settings(p)).showEnSub !== false, "v18.2 subtitles: switching back ON restores the lines");
    await p.close();
  }

  /* ===== 3. GPay-style rows ===== */
  {
    const p = await newPage(360);
    await fresh(p, "ta");
    await tile(p, "tea"); await tile(p, "idli");
    await p.evaluate(() => { const e = document.getElementById("quickEntry"); e.value = "தக்காளி 80"; e.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); });
    await sleep(300);
    await hideToast(p);
    const info = await p.evaluate(() => [...document.querySelectorAll("#entryList .row")].map((r) => {
      const a = r.querySelector(".amt");
      return { cls: r.className, actions: getComputedStyle(r.querySelector(".row-actions")).display, sign: getComputedStyle(a, "::before").content, amt: a.textContent.trim(), hasEdit: !!r.querySelector('[data-act="edit"]'), hasDel: !!r.querySelector('[data-act="delete"]'), kindClip: getComputedStyle(r.querySelector(".kind")).position };
    }));
    assert(info.length === 3, "v18.2 rows: three entries");
    assert(info.every((i) => i.actions === "none"), "v18.2 rows: − + ✏️ 🗑️ are hidden until the row is tapped");
    assert(info.filter((i) => /\+/.test(i.sign)).length === 2 && info.filter((i) => /−|\u2212/.test(i.sign)).length === 1, "v18.2 rows: +₹ for income, −₹ for expense: " + JSON.stringify(info.map((i) => i.sign)));
    assert(info.every((i) => i.hasEdit && i.hasDel), "v18.2 rows: edit / delete buttons still exist with their data-act");
    const sub = await p.evaluate(() => { const r = document.querySelector("#entryList .row:last-child"); const s = r.querySelector(".row-sub"); const it = r.querySelector(".item").getBoundingClientRect(); return { txt: s.innerText.replace(/\s+/g, " ").trim(), h: r.getBoundingClientRect().height, subTop: s.getBoundingClientRect().top - it.bottom }; });
    assert(sub.h <= 92, "v18.2 rows: a collapsed row is compact (" + Math.round(sub.h) + "px)");
    assert(/ரொக்கம்|UPI|கடன்/.test(sub.txt) && /\d:\d\d/.test(sub.txt) && !/Cash/.test(sub.txt), "v18.2 rows (v19.4: the collapsed row keeps it clean — kind · pay · time; qty × price shows when the row is opened): " + sub.txt);
    await p.evaluate(() => document.querySelector("#entryList .row").click());
    assert(await p.evaluate(() => { const r = document.querySelector("#entryList .row"); return r.classList.contains("open") && getComputedStyle(r.querySelector(".row-actions")).display !== "none" && r.getAttribute("aria-expanded") === "true"; }), "v18.2 rows: tapping a row reveals its action strip");
    await sleep(150);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.evaluate(() => { const l = document.getElementById("entryList"); l.scrollIntoView({ block: "start" }); });
    await sleep(200);
    await p.screenshot({ path: path.join(root, "shot-v182-row-open.png") });
    await p.evaluate(() => document.querySelectorAll("#entryList .row")[1].click());
    const st = await p.evaluate(() => [...document.querySelectorAll("#entryList .row")].map((r) => r.classList.contains("open")));
    assert(JSON.stringify(st) === "[false,true,false]", "v18.2 rows: tapping another row collapses the first: " + JSON.stringify(st));
    // the buttons inside still work (qty step on the open row, delete asks)
    const q0 = await p.evaluate(() => document.querySelectorAll("#entryList .row")[1].querySelector(".item").textContent);
    await p.evaluate(() => document.querySelectorAll("#entryList .row")[1].querySelector('[data-act="delete"]').click());
    await p.waitForSelector("#confirmDelete", { visible: true });
    await p.evaluate(() => { const c = document.getElementById("confirmDelete"); if (c) c.click(); });
    await sleep(250);
    assert((await p.$$eval("#entryList .row", (a) => a.length)) === 2, "v18.2 rows: delete from the strip works (" + q0.trim().slice(0, 12) + ")");
    await p.evaluate(() => document.querySelector("#entryList .row").click());
    await p.evaluate(() => document.querySelector("#entryList .row.open").click());
    assert(await p.evaluate(() => !document.querySelector("#entryList .row.open")), "v18.2 rows: tapping the open row collapses it");
    await p.close();
  }

  /* ===== 4. one banner, slim reminders, collapsed By person, haptics ===== */
  {
    const p = await newPage(360);
    await fresh(p, "ta");
    const vis = () => p.evaluate(() => ["updateBanner", "storageBanner", "backupBanner", "installBanner"].filter((id) => { const e = document.getElementById(id); return e && !e.hidden && getComputedStyle(e).display !== "none"; }));
    await p.evaluate(() => { for (const id of ["installBanner", "backupBanner", "storageBanner", "updateBanner"]) { const e = document.getElementById(id); if (id === "backupBanner") e.innerHTML = "<div>test</div>"; e.hidden = false; } });
    await sleep(120);
    assert(JSON.stringify(await vis()) === '["updateBanner"]', "v18.2 banners: all four wanted → only the update banner shows: " + JSON.stringify(await vis()));
    await p.evaluate(() => { document.getElementById("updateBanner").hidden = true; });
    await sleep(120);
    assert(JSON.stringify(await vis()) === '["storageBanner"]', "v18.2 banners: update gone → storage warning shows alone: " + JSON.stringify(await vis()));
    await p.evaluate(() => { document.getElementById("storageBanner").hidden = true; });
    await sleep(120);
    assert(JSON.stringify(await vis()) === '["backupBanner"]', "v18.2 banners: then the backup reminder alone: " + JSON.stringify(await vis()));
    await p.evaluate(() => { document.getElementById("backupBanner").hidden = true; });
    await sleep(120);
    assert(JSON.stringify(await vis()) === '["installBanner"]', "v18.2 banners: then the install offer alone: " + JSON.stringify(await vis()));
    await p.evaluate(() => { document.getElementById("installBanner").hidden = true; });
    // haptics
    await p.evaluate(() => { window.__buzz.length = 0; });
    await tile(p, "tea");
    assert(await p.evaluate(() => window.__buzz.includes(20)), "v18.2 haptics: menu tile save → vibrate(20)");
    await p.evaluate(() => { window.__buzz.length = 0; });
    await p.evaluate(() => { const e = document.getElementById("quickEntry"); e.value = "இட்லி 20"; e.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); });
    await sleep(300);
    assert(await p.evaluate(() => window.__buzz.includes(20)), "v18.2 haptics: quick entry save → vibrate(20)");
    // the tile toast already offers Undo
    await tile(p, "tea");
    assert(await p.evaluate(() => { const u = document.getElementById("toastUndo"); return !u.hidden && u.getClientRects().length > 0; }), "v18.2 tile tap toast keeps Undo");
    await hideToast(p);
    // By person: collapsed card with a count; filter still works
    await p.evaluate(() => { const e = document.getElementById("quickEntry"); e.value = "ravi 500 kadan"; e.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); });
    await sleep(400);
    await hideToast(p);
    const pc = await p.evaluate(() => { const c = document.getElementById("personCard"); const d = c.querySelector("details.pc-det"); return { shown: !c.hidden, det: !!d, open: d && d.open, h: c.getBoundingClientRect().height, rows: c.querySelectorAll(".person-row").length, sum: d && d.querySelector("summary").textContent.replace(/\s+/g, " ").trim() }; });
    assert(pc.shown && pc.det && !pc.open && pc.h <= 64 && pc.rows >= 1, "v18.2 By person: one slim collapsed line, rows still there: " + JSON.stringify(pc));
    await p.evaluate(() => document.querySelector("#personCard summary").click());
    assert(await p.evaluate(() => document.querySelector("#personCard details").open), "v18.2 By person: opens on tap");
    await p.evaluate(() => document.querySelector("#personCard .person-row").click());
    await sleep(250);
    assert(await p.evaluate(() => !!document.getElementById("clearFilter")), "v18.2 By person: tapping a name still filters Today");
    await p.evaluate(() => document.getElementById("clearFilter").click());
    assert(await p.evaluate(() => !!document.getElementById("btnPeople")) && (await p.evaluate(() => document.getElementById("btnPeople").getBoundingClientRect().height)) <= 52, "v18.2 People button still there and slim");
    // slim reminder strip: two due reminders → one row + 'more'
    await p.evaluate(() => { const e = document.getElementById("quickEntry"); e.value = "mani 300 kadan"; e.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); });
    await sleep(400);
    await p.evaluate((k) => {
      const s = JSON.parse(localStorage.getItem(k) || "{}");
      const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      s.reminders = [{ id: "r1", name: "Ravi", due: d, note: "" }, { id: "r2", name: "Mani", due: d, note: "" }];
      localStorage.setItem(k, JSON.stringify(s));
    }, SETTINGS);
    await p.reload({ waitUntil: "networkidle0" });
    await p.evaluate(() => { for (const id of ["installBanner", "backupBanner", "storageBanner", "updateBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
    const ds = await p.evaluate(() => { const s = document.getElementById("dueStrip"); return { hidden: s.hidden, rows: s.querySelectorAll(".ds-row").length, more: !!s.querySelector(".ds-more"), h: s.getBoundingClientRect().height }; });
    assert(!ds.hidden && ds.rows === 1 && ds.more && ds.h <= 135, "v18.2 reminders: slim strip shows one row + 'show more': " + JSON.stringify(ds));
    await p.evaluate(() => document.querySelector("#dueStrip .ds-more").click());
    assert((await p.$$eval("#dueStrip .ds-row", (a) => a.length)) === 2, "v18.2 reminders: 'show more' reveals the rest");
    await p.close();
  }

  /* ===== 5. Today screenshot + no overflow at 360 / 320, light + dark, ta / hi / mr ===== */
  for (const [lang, width, theme] of [["ta", 360, "light"], ["ta", 360, "dark"], ["ta", 320, "light"], ["ta", 320, "dark"], ["hi", 360, "light"], ["hi", 320, "dark"], ["mr", 320, "light"], ["mr", 360, "dark"]]) {
    const p = await newPage(width);
    await fresh(p, lang);
    await tile(p, "tea"); await tile(p, "idli"); await tile(p, "dosa");
    await p.evaluate(() => { const e = document.getElementById("quickEntry"); e.value = "ravi 500 kadan"; e.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); });
    await sleep(350);
    if (theme === "dark") await p.evaluate(() => document.querySelector('[data-theme-mode="dark"]').click());
    await hideToast(p);
    await p.evaluate(() => document.querySelector("#entryList .row").click());
    for (const [name, sel] of [["today", '.tabbar button[data-tab="Today"]'], ["credit", '.tabbar button[data-tab="Kadan"]'], ["shop", '.tabbar button[data-tab="Shop"]'], ["summary", '.tabbar button[data-tab="Summary"]']]) {
      await click(p, sel);
      await sleep(200);
      await hideToast(p);
      const bad = await overflow(p, width);
      assert(bad.length === 0, "v18.2 " + lang + " " + width + "px " + theme + " " + name + ": no horizontal overflow: " + bad.slice(0, 3).join(" | "));
    }
    await click(p, "#btnSettings");
    for (const g of ["setGrpLang", "setGrpShop", "setGrpPin", "setGrpBackup"]) {
      await p.evaluate((id) => { document.querySelectorAll("details.set-group").forEach((d) => { d.open = d.id === id; }); }, g);
      await sleep(80);
      const bad = await overflow(p, width);
      assert(bad.length === 0, "v18.2 " + lang + " " + width + "px " + theme + " settings/" + g + ": no overflow: " + bad.slice(0, 3).join(" | "));
    }
    await click(p, "#closeSettings");
    if (lang === "ta" && width === 360 && theme === "light") {
      await click(p, '.tabbar button[data-tab="Today"]');
      await p.evaluate(() => { document.querySelectorAll("#entryList .row.open").forEach((r) => r.click()); window.scrollTo(0, 0); });
      await hideToast(p);
      await sleep(250);
      await p.screenshot({ path: path.join(root, "shot-v182-today.png") });
    }
    await p.close();
  }
  assert(errs.length === 0, "v18.2 no page errors: " + errs.slice(0, 2).join(" | "));
};
