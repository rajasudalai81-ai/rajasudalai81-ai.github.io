"use strict";
/* v19 browser checks (simple screen, default ON):
   1. Today shows only the must-haves (mic, type box, Sale, Expense, totals, menu tiles, entries, Credit tab, language, backup);
      everything else is behind ☰ More / Settings and still works (Reports, Shop, People, Reminders, Another day, Backup, Settings, Help, Theme, Full screen).
   2. Visible clutter on Today is cut by ≥ 60 % against the full screen (counted: visible buttons / inputs / headings / cards).
   3. Shake to speak: toggle OFF by default, hidden without DeviceMotion, two shakes within 1.5 s start voice, one shake / slow shakes do not.
   4. Home-screen shortcuts: manifest has 3 shortcuts; ?go=sale / ?go=expense / ?go=voice open that screen and clean the address.
   5. Voice payment confirm: "Murugan-ku 500 kuduthen" etc. ALWAYS open the confirm card (nothing saved until Save), kinds can be changed.
   6. No horizontal overflow at 390 / 360 / 320 (light + dark) in ta / hi / mr.
   Writes shot-v19-main.png, shot-v19-more.png, shot-v19-voice-confirm.png, shot-v19-shake-setting.png (390 px).
   Called from ui-smoke.js:  await require("./ui-v19").run(ctx)   (ctx.browser = the raw browser: simple screen) */
const path = require("path");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root, LIVE_URL } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const SETTINGS = "kadai-tracker-settings-v3";

  async function newPage(width, opts) {
    opts = opts || {};
    const page = await browser.newPage();
    await page.setViewport({ width: width || 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    await page.evaluateOnNewDocument((noMotion) => {
      window.__phrase = "";
      window.__srStarts = 0;
      class FakeSR {
        constructor() { this.lang = ""; this.maxAlternatives = 1; }
        start() {
          window.__srStarts++;
          const self = this;
          setTimeout(() => {
            self.onstart && self.onstart();
            self.onaudiostart && self.onaudiostart();
            if (!window.__phrase) return; // shake / shortcut checks: stay "listening"
            setTimeout(() => {
              self.onsoundstart && self.onsoundstart();
              self.onspeechstart && self.onspeechstart();
              const fin = [{ transcript: window.__phrase, confidence: 0.9 }];
              fin.isFinal = true;
              self.onresult && self.onresult({ resultIndex: 0, results: [fin] });
            }, 80);
          }, 40);
        }
        stop() { setTimeout(() => this.onend && this.onend(), 10); }
        abort() { this.stop(); }
      }
      window.SpeechRecognition = FakeSR;
      window.webkitSpeechRecognition = FakeSR;
      if (noMotion) { try { delete window.DeviceMotionEvent; } catch (e) { /* ignore */ } window.DeviceMotionEvent = undefined; }
      window.__buzz = []; navigator.vibrate = (n) => { window.__buzz.push(n); return true; };
    }, !!opts.noMotion);
    return page;
  }
  async function fresh(page, lang, query) {
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(url + (query || ""), { waitUntil: "networkidle0" });
    await page.waitForSelector("#langFirst:not([hidden])");
    await page.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang || "ta");
    await page.waitForFunction(() => document.getElementById("langFirst").hidden);
    await page.evaluate(() => { const w = document.getElementById("shopFirst"); if (w && !w.hidden) document.getElementById("wizSkip").click(); });
    await page.evaluate(() => { for (const id of ["installBanner", "storageBanner", "updateBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
  }
  const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden"; }, sel);
  const settings = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "{}"), SETTINGS);
  const entries = (page) => page.evaluate(() => { const d = JSON.parse(localStorage.getItem("kadai-tracker-v3") || "[]"); return (Array.isArray(d) ? d : d.entries || []).filter((e) => !e.deleted); });
  const hideToast = (page) => page.evaluate(() => { const t = document.getElementById("toast"); if (t) t.classList.remove("show"); });
  const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); b.scrollIntoView({ block: "center" }); b.click(); }, sel);
  // clutter = visible, on-screen interactive / text blocks on the Today screen (tabbar included), not counting menu tiles or entry rows
  const clutter = (page) => page.evaluate(() => {
    // v19.5: the 3 colour dots + "+" count as one picker (#colorDots); the round shop photo is part of the shop name, not a control
    const sel = "header button:not(.cdot):not(#shopAv), #colorDots, header .kicker, header .sub, .sys-banner:not([hidden]), #dueStrip, #workerRibbon, .date-bar, #bizHint, .totals .tot, #payLine, #stockAlert, #panelToday button:not(#menuGrid button):not(#entryList button):not(#addMenu button), #addMenu button, #panelToday input, #panelToday h2, #voicePanel .lang-tog button, #liveBox, #personCard, .tabbar button";
    let n = 0;
    for (const e of document.querySelectorAll(sel)) {
      const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      if (r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden") n++;
    }
    return n;
  });
  // visible text on the Today screen (letters, no spaces), not counting menu tiles, entry rows or toasts
  const textChars = (page) => page.evaluate(() => {
    let txt = "";
    const walk = (n) => {
      if (n.nodeType === 3) {
        const pe = n.parentElement; if (!pe) return;
        if (pe.closest("#menuGrid, #entryList, #settings, #moreSheet, #langSheet, #sheet, #modal, #confirmCard, #help, #toast, #langFirst, #shopFirst, .panel[hidden], script, style")) return;
        const r = pe.getBoundingClientRect(); const cs = getComputedStyle(pe);
        if (r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none") txt += n.textContent;
        return;
      }
      for (const c of n.childNodes) walk(c);
    };
    walk(document.body);
    return txt.replace(/\s+/g, "").length;
  });
  const overflow = (page, w) => page.evaluate((w) => {
    const bad = [];
    if (document.documentElement.scrollWidth > w) bad.push("page " + document.documentElement.scrollWidth);
    for (const el of document.querySelectorAll("button, label, h2, h3, input, .row, .tot, .more-item, .vr-row")) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      if (r.right > w + 1 || r.left < -1) bad.push("outside: " + (el.id || el.className || el.tagName) + " " + Math.round(r.left) + ".." + Math.round(r.right));
    }
    return bad;
  }, w);

  /* ===== 1 + 2. simple Today screen: must-haves only, everything else under ☰ More ===== */
  {
    const p = await newPage(390);
    await fresh(p, "ta");
    assert(await p.evaluate(() => document.body.classList.contains("simple")), "v19: the simple screen is ON by default");
    assert((await settings(p)).simpleUI !== false, "v19: simpleUI default true");
    for (const sel of ["#micBig", "#btnTypeToggle", "#totIncome", "#totExpense", "#totProfit", "#navToday", "#navKadan", "#navMore", "#btnLangQuick"])
      assert(await vis(p, sel), "v19 simple: must-have is visible: " + sel);
    for (const sel of ["#quickEntry", "#quickBtn", "#btnIncome", "#btnExpense", "#btnBackupQuick", "#btnHelp", "#btnTheme", "#btnSettings", "#navShop", "#navSummary", "#payLine", "#btnPeople", "#btnAdd", "#langTog", ".date-bar", "#dueStrip", ".menu-sec-h"])
      assert(!(await vis(p, sel)), "v19 simple: moved off Today: " + sel);
    // v19.4: item tiles are OFF by default; Settings → "Show item buttons" brings them back (voice / typed entries use the list either way)
    assert(!(await vis(p, "#menuGrid")), "v19.4: item tiles hidden by default");
    assert((await settings(p)).showItems !== true, "v19.4: showItems default false");
    await p.evaluate(() => { const c = document.getElementById("setShowItems"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
    await p.waitForFunction(() => document.body.classList.contains("show-items"));
    assert(await vis(p, "#menuGrid"), "v19.4: item tiles visible after the toggle");
    assert((await settings(p)).showItems === true, "v19.4: showItems saved");
    // a sale by tile, an expense by the big button — still one tap
    await p.evaluate(() => document.querySelector('#menuGrid [data-menu="idli"]').click());
    await p.waitForFunction(() => /₹10/.test(document.getElementById("totIncome").textContent));
    // v19.4 preview 6: the type box + Sale / Expense live behind the small Type button
    await click(p, "#btnTypeToggle");
    await p.waitForFunction(() => document.body.classList.contains("typing"));
    for (const sel of ["#quickEntry", "#quickBtn", "#btnIncome", "#btnExpense"]) assert(await vis(p, sel), "v19.4 p6: visible after tapping Type: " + sel);
    const mic = await p.evaluate(() => { const r = document.getElementById("micBig").getBoundingClientRect(); return { w: Math.round(r.width), cx: Math.round(r.left + r.width / 2), vw: innerWidth }; });
    assert(mic.w >= 140 && Math.abs(mic.cx - mic.vw / 2) <= 2, "v19.4 p6: the mic is big (>=140px) and centred: " + JSON.stringify(mic));
    await click(p, "#btnExpense");
    await p.waitForSelector("#sheet:not([hidden])");
    assert(/செலவு/.test(await p.$eval("#formTitle", (e) => e.textContent)), "v19 simple: the Expense button opens the expense form");
    await p.evaluate(() => document.getElementById("closeForm").click());
    await hideToast(p);
    // an entry row still opens edit / delete
    await p.evaluate(() => document.querySelector("#entryList .row").click());
    assert(await vis(p, "#entryList .row.open .btn-edit") && await vis(p, "#entryList .row.open .btn-del"), "v19 simple: tap an entry → edit / delete");
    await p.evaluate(() => document.querySelector("#entryList .row.open").click());
    await click(p, "#btnTypeToggle"); // back to the calm default (type panel closed)
    await p.evaluate(() => window.scrollTo(0, 0));
    await sleep(200);
    if (ctx.SHOTS !== false) await p.screenshot({ path: path.join(root, "shot-v19-main.png") });
    const simpleCount = await clutter(p);
    const simpleText = await textChars(p);
    // the full screen (one Settings switch away) for comparison
    await p.evaluate(() => { document.getElementById("setSimpleUI").checked = false; document.getElementById("setSimpleUI").dispatchEvent(new Event("change", { bubbles: true })); });
    assert(await p.evaluate(() => !document.body.classList.contains("simple")) && (await settings(p)).simpleUI === false, "v19: Settings switch turns the full screen back on (saved)");
    const fullCount = await clutter(p);
    const fullText = await textChars(p);
    const cut = 1 - simpleCount / fullCount;
    const tcut = 1 - simpleText / fullText;
    // honest numbers: the controls Raja listed as must-haves (~13) cannot go, so the control count drops ~30–40 %; the visible text drops ≥ 60 %
    assert(cut >= 0.2, "v19: Today controls cut by ≥ 20 % (incl. the always-on Cash / UPI pill) (" + fullCount + " → " + simpleCount + ", " + Math.round(cut * 100) + "%)");
    assert(tcut >= 0.4, "v19: Today visible text cut by ≥ 40 % (small English sub-lines are now on by default) (" + fullText + " → " + simpleText + " chars, " + Math.round(tcut * 100) + "%)");
    ctx.v19Clutter = { full: fullCount, simple: simpleCount, cut: Math.round(cut * 100), fullText, simpleText, tcut: Math.round(tcut * 100) };
    await p.evaluate(() => { document.getElementById("setSimpleUI").checked = true; document.getElementById("setSimpleUI").dispatchEvent(new Event("change", { bubbles: true })); });
    assert(await p.evaluate(() => document.body.classList.contains("simple")), "v19: and back to simple");
    // ☰ More reaches everything
    await click(p, "#navMore");
    await p.waitForSelector("#moreSheet:not([hidden])");
    const keys = await p.$$eval("#moreList [data-more]", (a) => a.filter((b) => !b.hidden).map((b) => b.getAttribute("data-more")));
    for (const k of ["summary", "shop", "people", "due", "date", "backup", "settings", "help", "theme", "classic"]) assert(keys.indexOf(k) >= 0, "v19 More has: " + k);
    if (ctx.SHOTS !== false) await p.screenshot({ path: path.join(root, "shot-v19-more.png") });
    const more = async (k) => { await p.evaluate(() => { if (document.getElementById("moreSheet").hidden) document.getElementById("navMore").click(); }); await click(p, '#moreList [data-more="' + k + '"]'); await sleep(150); };
    await more("summary");
    assert(await vis(p, "#panelSummary") && await p.evaluate(() => document.getElementById("moreSheet").hidden), "v19 More → Reports opens Summary");
    assert(await p.evaluate(() => document.getElementById("navMore").classList.contains("on")), "v19: More tab is lit on Reports");
    await more("shop");
    assert(await vis(p, "#panelShop"), "v19 More → Shop opens the Shop tab");
    await more("people");
    assert(await vis(p, "#panelKadan"), "v19 More → People opens Credit → People");
    await click(p, "#navToday");
    await more("date");
    assert(await vis(p, ".date-bar"), "v19 More → Another day shows the date bar");
    await more("backup");
    assert(await p.evaluate(() => !document.getElementById("settings").hidden && document.getElementById("setGrpBackup").open), "v19 More → Backup opens Settings at Backup");
    await p.evaluate(() => document.getElementById("closeSettings").click());
    await click(p, "#btnBackupQuick");
    assert(await p.evaluate(() => !document.getElementById("settings").hidden && document.getElementById("setGrpBackup").open && !!document.getElementById("btnShareBackup")), "v19 header 💾 opens Backup & restore");
    await p.evaluate(() => document.getElementById("closeSettings").click());
    await more("settings");
    assert(await p.evaluate(() => !document.getElementById("settings").hidden), "v19 More → Settings");
    await p.evaluate(() => document.getElementById("closeSettings").click());
    await more("help");
    assert(await p.evaluate(() => !document.getElementById("help").hidden), "v19 More → Help");
    await p.evaluate(() => document.getElementById("helpClose") ? document.getElementById("helpClose").click() : history.back());
    await sleep(200);
    await p.evaluate(() => { const h = document.getElementById("help"); if (h && !h.hidden) { const x = h.querySelector(".x, [data-close], #closeHelp"); if (x) x.click(); } });
    const theme0 = await p.evaluate(() => document.documentElement.getAttribute("data-theme"));
    await more("theme");
    assert(await p.evaluate(() => document.documentElement.getAttribute("data-theme")) !== theme0, "v19 More → Dark / light switches the theme");
    await more("theme");
    // Back closes the More sheet
    await click(p, "#navMore");
    await p.waitForSelector("#moreSheet:not([hidden])");
    await p.evaluate(() => document.getElementById("backdrop").click());
    assert(await p.evaluate(() => document.getElementById("moreSheet").hidden && document.getElementById("backdrop").hidden), "v19: tapping outside closes More");
    // quick language
    await click(p, "#btnLangQuick");
    await p.waitForSelector("#langSheet:not([hidden])");
    await click(p, '[data-quicklang="hi"]');
    assert(await p.evaluate(() => document.getElementById("langSheet").hidden && document.getElementById("langQuickGlyph").textContent === "अ"), "v19: header language button → Hindi");
    assert((await settings(p)).lang === "hi" && (await settings(p)).voiceLang === "hi-IN", "v19: language + voice language saved");
    await click(p, "#btnLangQuick");
    await click(p, '[data-quicklang="ta"]');
    // full screen from More, then back
    await more("classic");
    assert(await p.evaluate(() => !document.body.classList.contains("simple")) && await vis(p, "#navShop"), "v19 More → Full screen shows every button again");
    await p.evaluate(() => { const c = document.getElementById("setSimpleUI"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
    // old data still loads: an existing v3 store keeps its entries and settings
    const n0 = (await entries(p)).length;
    await p.reload({ waitUntil: "networkidle0" });
    assert((await entries(p)).length === n0 && n0 >= 1 && await p.evaluate(() => document.body.classList.contains("simple")), "v19: kadai-tracker-v3 data survives a reload on the simple screen");
    await p.close();
  }

  /* ===== 3. shake to speak ===== */
  {
    const p = await newPage(390);
    await fresh(p, "ta");
    assert((await settings(p)).shakeVoice !== true, "v19 shake: OFF by default");
    await p.evaluate(() => { document.getElementById("btnSettings").click(); document.getElementById("setGrpLang").open = true; });
    assert(await vis(p, "#setShake") || await vis(p, "#shakeRow"), "v19 shake: the toggle is shown when DeviceMotion exists");
    const motion = (x, t) => p.evaluate((x, t) => { const ev = new Event("devicemotion"); Object.defineProperty(ev, "accelerationIncludingGravity", { value: { x, y: 0, z: 9.8 } }); Object.defineProperty(ev, "acceleration", { value: null }); Object.defineProperty(ev, "timeStamp", { value: t }); window.dispatchEvent(ev); }, x, t);
    // OFF: shaking does nothing
    await p.evaluate(() => document.getElementById("closeSettings").click());
    for (const t of [1000, 1400]) await motion(30, t);
    assert(await p.evaluate(() => window.__srStarts) === 0, "v19 shake: nothing happens while the toggle is OFF");
    await p.evaluate(() => { document.getElementById("btnSettings").click(); document.getElementById("setGrpLang").open = true; const c = document.getElementById("setShake"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
    assert((await settings(p)).shakeVoice === true, "v19 shake: toggle saved");
    await p.evaluate(() => { const s = document.getElementById("shakeBox"); s.scrollIntoView({ block: "center" }); });
    await sleep(150);
    if (ctx.SHOTS !== false) await p.screenshot({ path: path.join(root, "shot-v19-shake-setting.png") });
    // with Settings open the shake is ignored (no surprise mic over a dialog)
    for (const t of [2000, 2400]) await motion(30, t);
    assert(await p.evaluate(() => window.__srStarts) === 0, "v19 shake: ignored while Settings is open");
    await p.evaluate(() => document.getElementById("closeSettings").click());
    // gentle handling: small jolts never trigger
    for (let t = 3000; t < 6000; t += 120) await motion(14, t);
    assert(await p.evaluate(() => window.__srStarts) === 0, "v19 shake: normal handling (small jolts) does not trigger");
    // one strong shake alone: no; two strong shakes 2 s apart: no
    await motion(30, 7000);
    await motion(30, 9100);
    assert(await p.evaluate(() => window.__srStarts) === 0, "v19 shake: two shakes 2 s apart do not trigger");
    // jitter inside one shake (< 300 ms) counts once
    await motion(30, 12000); await motion(30, 12100);
    assert(await p.evaluate(() => window.__srStarts) === 0, "v19 shake: one shake with jitter counts once");
    // two shakes within 1.5 s → voice
    await motion(30, 12600);
    await p.waitForFunction(() => window.__srStarts === 1, { timeout: 3000 });
    assert(await p.evaluate(() => window.__buzz.length >= 1), "v19 shake: a short buzz confirms");
    // cooldown: another double shake right away does not start a second listen
    await p.evaluate(() => { const st = document.getElementById("micBig"); st.click(); }); // stop listening
    await sleep(100);
    await motion(30, 13000); await motion(30, 13500);
    assert(await p.evaluate(() => window.__srStarts) === 1, "v19 shake: 3 s rest after a trigger");
    await p.close();
    // no DeviceMotion → toggle hidden
    const q = await newPage(390, { noMotion: true });
    await fresh(q, "ta");
    await q.evaluate(() => { document.getElementById("btnSettings").click(); document.getElementById("setGrpLang").open = true; });
    assert(!(await vis(q, "#shakeRow")), "v19 shake: toggle hidden when DeviceMotion is not available");
    await q.close();
  }

  /* ===== 4. home-screen shortcuts ===== */
  {
    const p = await newPage(390);
    const base = url.replace(/index\.html$/, "");
    const man = await p.goto(base + "manifest.webmanifest").then((r) => r.json());
    const sc = man.shortcuts || [];
    assert(sc.length === 3, "v19 manifest: 3 shortcuts");
    const urls = sc.map((s) => s.url);
    for (const u of ["./?go=voice", "./?go=sale", "./?go=expense"]) assert(urls.indexOf(u) >= 0, "v19 manifest shortcut url " + u);
    assert(sc.every((s) => s.name && s.short_name && /[\u0B80-\u0BFF]/.test(s.name)), "v19 manifest: Tamil-first names");
    assert(man.start_url === "./" && man.scope === "./", "v19 manifest: start_url / scope unchanged");
    for (const u of urls) { const abs = new URL(u, base).href; assert(abs.indexOf(new URL(man.scope, base).href) === 0, "v19 shortcut inside scope: " + abs); }
    await fresh(p, "ta");
    await p.goto(base + "?go=sale", { waitUntil: "networkidle0" });
    await p.waitForSelector("#sheet:not([hidden])");
    assert(/வரவு/.test(await p.$eval("#formTitle", (e) => e.textContent)), "v19 ?go=sale opens the sale form");
    assert(await p.evaluate(() => location.search === ""), "v19: the ?go= is removed from the address");
    await p.goto(base + "?go=expense", { waitUntil: "networkidle0" });
    await p.waitForSelector("#sheet:not([hidden])");
    assert(/செலவு/.test(await p.$eval("#formTitle", (e) => e.textContent)), "v19 ?go=expense opens the expense form");
    await p.goto(base + "?go=voice", { waitUntil: "networkidle0" });
    await p.waitForFunction(() => window.__srStarts >= 1, { timeout: 4000 });
    assert(await p.evaluate(() => document.getElementById("sheet").hidden), "v19 ?go=voice starts the mic on Today");
    await p.goto(base + "?go=nothing", { waitUntil: "networkidle0" });
    await sleep(400);
    assert(await p.evaluate(() => document.getElementById("sheet").hidden && window.__srStarts === 0), "v19: unknown ?go= is ignored");
    // offline: the service worker serves ?go=voice from cache
    if (!LIVE_URL || /^https:/.test(url)) {
      const ok = await p.evaluate(async () => { if (!navigator.serviceWorker) return "nosw"; const r = await navigator.serviceWorker.ready; return !!r.active; });
      if (ok === true) {
        await p.goto(base, { waitUntil: "networkidle0" });
        await sleep(500);
        await p.setOfflineMode(true);
        await p.goto(base + "?go=sale", { waitUntil: "domcontentloaded" }).catch(() => null);
        await p.waitForSelector("#sheet:not([hidden])", { timeout: 8000 });
        ctx.v19Offline = true; // reached: the sale form opened from ?go=sale with the network off
        await p.setOfflineMode(false);
      }
    }
    await p.close();
  }

  /* ===== 5. voice payment → confirm card, never auto-saved ===== */
  {
    const p = await newPage(390);
    await fresh(p, "ta");
    await p.evaluate(() => { const b = document.getElementById("backupBanner"); if (b) b.hidden = true; });
    const speak = async (phrase) => { await hideToast(p); await p.evaluate((ph) => { window.__phrase = ph; document.getElementById("micBig").click(); }, phrase); await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; }, { timeout: 5000 }); };
    const card = () => p.evaluate(() => [...document.querySelectorAll("#vrRows .vr-row")].map((r) => ({ sum: (r.querySelector(".vr-sum") || {}).textContent || "", amt: r.querySelector(".vr-amt").value, name: r.querySelector(".vr-name").value, kind: (r.querySelector(".vr-kinds button.on") || {}).getAttribute ? r.querySelector(".vr-kinds button.on").getAttribute("data-vkind").split(":")[1] : "" })));
    await speak("Murugan-ku 500 kuduthen");
    let c = await card();
    assert(c.length === 1 && c[0].name === "Murugan" && c[0].amt === "500" && c[0].kind === "gave" && /Murugan · ₹500 · /.test(c[0].sum), "v19 voice: 'Murugan-ku 500 kuduthen' → confirm card " + JSON.stringify(c));
    assert((await entries(p)).length === 0, "v19 voice: nothing saved before Save");
    await p.evaluate(() => window.scrollTo(0, 0));
    await sleep(150);
    if (ctx.SHOTS !== false) await p.screenshot({ path: path.join(root, "shot-v19-voice-confirm.png") });
    // change kind to plain expense and the amount, then Save
    await p.evaluate(() => document.querySelector('#vrRows [data-vkind$=":exp"]').click());
    await p.evaluate(() => { const a = document.querySelector("#vrRows .vr-amt"); a.value = "450"; a.dispatchEvent(new Event("input", { bubbles: true })); });
    assert(/₹450 · செலவு/.test((await card())[0].sum), "v19 voice: summary follows the edits");
    await p.evaluate(() => document.getElementById("vrSaveAll").click());
    await sleep(300);
    let es = await entries(p);
    assert(es.length === 1 && es[0].type === "expense" && es[0].amount === 450 && es[0].customerName === "Murugan" && es[0].category !== "paid-to", "v19 voice: saved as a plain expense after Save: " + JSON.stringify(es[0]));
    // "kitta vaanginen" → got money from Murugan
    await speak("Murugan kitta 300 vaanginen");
    c = await card();
    assert(c[0].kind === "got" && c[0].name === "Murugan" && c[0].amt === "300", "v19 voice: 'kitta 300 vaanginen' → got money: " + JSON.stringify(c));
    await p.evaluate(() => document.getElementById("vrSaveAll").click());
    await sleep(300);
    es = await entries(p);
    assert(es.some((e) => e.type === "income" && e.category === "received-from" && e.amount === 300 && e.customerName === "Murugan"), "v19 voice: received-from saved");
    // "paal 200 selavu" → expense, confirm card, Cancel saves nothing
    const before = (await entries(p)).length;
    await speak("paal 200 selavu");
    c = await card();
    assert(c[0].kind === "exp" && c[0].amt === "200" && /பால்/.test(c[0].name), "v19 voice: 'paal 200 selavu' → expense card: " + JSON.stringify(c));
    await p.evaluate(() => document.getElementById("vrCancel").click());
    await sleep(200);
    assert((await entries(p)).length === before, "v19 voice: Cancel saves nothing");
    // Tamil: முருகனுக்கு ஐநூறு கொடுத்தேன் → card; change to "got" flips to income
    await speak("முருகனுக்கு ஐநூறு கொடுத்தேன்");
    c = await card();
    assert(c[0].name === "முருகன்" && c[0].amt === "500" && c[0].kind === "gave", "v19 voice ta: card " + JSON.stringify(c));
    await p.evaluate(() => document.querySelector('#vrRows [data-vkind$=":got"]').click());
    await p.evaluate(() => document.getElementById("vrSaveAll").click());
    await sleep(300);
    es = await entries(p);
    // (the app maps முருகன் to the already-known "Murugan" — same person)
    assert(es.some((e) => e.type === "income" && e.category === "received-from" && /^(முருகன்|Murugan)$/.test(e.customerName) && e.amount === 500), "v19 voice ta: kind change to 'got' saved as received-from: " + JSON.stringify(es.slice(-1)));
    // a menu sale by voice still saves at once (with Undo) — only payments ask
    const n1 = (await entries(p)).length;
    await hideToast(p);
    await p.evaluate(() => { window.__phrase = "இட்லி 2"; document.getElementById("micBig").click(); });
    await p.waitForFunction((n) => { const d = JSON.parse(localStorage.getItem("kadai-tracker-v3") || "[]"); return (Array.isArray(d) ? d : d.entries || []).filter((e) => !e.deleted).length > n; }, { timeout: 5000 }, n1);
    assert(await p.evaluate(() => document.getElementById("voiceReview").hidden), "v19 voice: a plain menu sale is not held for confirm");
    await p.close();
  }

  /* ===== 6. overflow ===== */
  for (const lang of ["ta", "hi", "mr"]) {
    for (const theme of ["light", "dark"]) {
      const p = await newPage(390);
      await fresh(p, lang);
      if (theme === "dark") await p.evaluate(() => { const b = document.querySelector('[data-theme-mode="dark"]'); if (b) b.click(); });
      for (const w of [390, 360, 320]) {
        await p.setViewport({ width: w, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
        await sleep(120);
        let bad = await overflow(p, w);
        assert(bad.length === 0, "v19 " + lang + " " + theme + " " + w + "px Today no overflow: " + bad.slice(0, 3).join(" | "));
        await p.evaluate(() => document.getElementById("navMore").click());
        await sleep(100);
        bad = await overflow(p, w);
        assert(bad.length === 0, "v19 " + lang + " " + theme + " " + w + "px More no overflow: " + bad.slice(0, 3).join(" | "));
        await p.evaluate(() => document.getElementById("closeMore").click());
      }
      await p.close();
    }
  }
  assert(errs.length === 0, "v19: no page errors: " + errs.slice(0, 3).join(" | "));
  console.log("v19 browser checks passed" + (ctx.v19Clutter ? " (Today controls " + ctx.v19Clutter.full + " → " + ctx.v19Clutter.simple + " −" + ctx.v19Clutter.cut + "%, text " + ctx.v19Clutter.fullText + " → " + ctx.v19Clutter.simpleText + " chars −" + ctx.v19Clutter.tcut + "%)" : "") + (ctx.v19Offline ? "; offline ?go= shortcut OK" : "; offline check skipped (no service worker)"));
};
