"use strict";
/* v14 browser checks: light / dark / auto + colour themes (default unchanged, no flash, remembered, contrast on every screen),
   food pictures in lists / forms, the help manual + Watch demo + help.html in dark.  Called from ui-smoke.js:  await require("./ui-v14").run(ctx) */
const path = require("path");
const fs = require("fs");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root } = ctx;
  const KEY = "kadai-theme-v1";
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const newCtx = () => (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  const errs = [];
  const base = url.replace(/index\.html.*$/, "");
  const scanFn = fs.readFileSync(path.join(__dirname, "contrast-fn.js"), "utf8");
  async function newPage(bctx) {
    const page = await bctx.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    await page.evaluateOnNewDocument(() => {
      window.__spoken = [];
      class U { constructor(t) { this.text = t; this.lang = ""; } }
      window.SpeechSynthesisUtterance = U;
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [], cancel: () => {}, speak: (u) => { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 60); } } });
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
  const attrs = (page) => page.evaluate(() => { const d = document.documentElement; return d.getAttribute("data-theme") + "/" + d.getAttribute("data-theme-mode") + "/" + d.getAttribute("data-accent"); });
  const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), KEY);
  const css = (page, sel, prop) => page.evaluate((s, p) => getComputedStyle(document.querySelector(s))[p], sel, prop);
  const hideToast = (page) => page.evaluate(() => document.getElementById("toast").classList.remove("show"));
  async function quickAdd(page, t) {
    await hideToast(page);
    await page.evaluate((t) => { const q = document.getElementById("quickEntry"); q.value = t; q.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); }, t);
    await page.waitForFunction(() => document.getElementById("toast").classList.contains("show"));
    await hideToast(page);
  }
  const scan = (page, root_, min) => page.evaluate(scanFn + "(" + JSON.stringify(root_ || "body") + "," + (min || 4.5) + ")");

  /* ================= 1. default look unchanged, toggle, remembered, no flash ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "ta");
    assert((await attrs(p)) === "light/light/green", "v14: a new / existing user starts in Light + Brown (v19.4: the new green look): " + (await attrs(p)));
    assert((await saved(p)) === null, "v14: nothing is saved until you choose");
    assert((await css(p, "header.top", "backgroundImage"))=== "none" && (await css(p, "body", "backgroundColor")) === "rgb(234, 244, 238)", "v14: default colours are the new ones (flat header, soft green page)");
    assert((await p.$eval('meta[name="theme-color"]', (m) => m.content)) === "#126B4A", "v14: browser bar colour = the green header colour");
    assert(await visible(p, "#btnTheme") && (await p.$eval("#btnTheme", (b) => b.textContent)) === "🌙", "v14: a 🌙 button is on the Today header");
    assert(await p.evaluate(() => { const a = [...document.querySelectorAll(".head-btns button")].map((b) => b.id); return a.indexOf("btnTheme") === a.indexOf("btnHelp") + 1; }), "v14: 🌙 sits right next to the ? help button");
    assert(await p.evaluate(() => { const r = document.querySelector("header.top h1").getBoundingClientRect(); return r.width > 90; }), "v14: the shop name still has room next to the header buttons");
    assert(await p.evaluate(() => [...document.querySelectorAll(".head-btns button")].filter((b) => b.getClientRects().length).every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth - 4; })), "v14: every header button is fully on screen");
    await p.evaluate(() => { const l = document.getElementById("btnLock"); l.hidden = false; });
    assert(await p.evaluate(() => [...document.querySelectorAll(".head-btns button")].filter((b) => b.getClientRects().length).every((b) => b.getBoundingClientRect().right <= window.innerWidth - 4)), "v14: still fits with the 🔒 lock button too (5 buttons)");
    await p.evaluate(() => { document.getElementById("btnLock").hidden = true; });
    await click(p, "#btnTheme");
    assert((await attrs(p)) === "dark/dark/green", "v14: one tap = dark: " + (await attrs(p)));
    assert((await p.$eval("#btnTheme", (b) => b.textContent)) === "☀️", "v14: the button turns into ☀️");
    assert((await css(p, "body", "backgroundColor")) === "rgb(7, 19, 14)", "v14: dark page colour applied");
    assert((await p.$eval('meta[name="theme-color"]', (m) => m.content)) === "#14704F", "v14: browser bar colour follows dark");
    const s1 = await saved(p);
    assert(s1 && s1.mode === "dark" && s1.accent === "green", "v14: the choice is saved");
    assert(await p.evaluate(() => !localStorage.getItem("kadai-tracker-settings-v3") || !/dark/.test(localStorage.getItem("kadai-tracker-settings-v3"))), "v14: theme is not inside settings / backups");
    // reload: still dark, and the page was dark before the body existed (no white flash)
    const bctx2 = bctx;
    const p2 = await newPage(bctx2);
    await p2.evaluateOnNewDocument(() => {
      window.__seq = [];
      const rec = () => { const v = document.documentElement.getAttribute("data-theme"); if (v && window.__seq[window.__seq.length - 1] !== v) window.__seq.push(v); if (v && window.__bodyAtFirst === undefined) window.__bodyAtFirst = !!document.body; };
      new MutationObserver(rec).observe(document, { attributes: true, subtree: true, childList: true });
    });
    await p2.goto(url, { waitUntil: "networkidle0" });
    assert((await attrs(p2)) === "dark/dark/green", "v14: dark is still on after a reload");
    const seq = await p2.evaluate(() => ({ seq: window.__seq, body: window.__bodyAtFirst }));
    assert(seq.seq.join() === "dark" && seq.body === false, "v14: no flash — dark was set in <head> before the page body: " + JSON.stringify(seq));
    await p2.close();
    await click(p, "#btnTheme");
    assert((await attrs(p)) === "light/light/green" && (await saved(p)).mode === "light", "v14: tap again = light");
    await p.close();
    await bctx.close();
  }

  /* ================= 2. Settings row: modes, Auto follows the phone, colours ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    assert((await p.$$eval("#themeModes button", (a) => a.length)) === 3 && (await p.$$eval("#themeSwatches button", (a) => a.length)) === 5, "v14: Settings has 3 modes and 5 colour swatches");
    assert((await p.$eval('[data-theme-mode="light"]', (b) => b.classList.contains("on"))) && (await p.$eval('.swatch[data-accent="green"]', (b) => b.classList.contains("on"))), "v14: Light + Green are marked as the current choice");
    const swSize = await p.$eval('.swatch[data-accent="green"]', (b) => { const r = b.getBoundingClientRect(); const i = b.querySelector("i").getBoundingClientRect(); return [r.width, r.height, i.width]; });
    assert(swSize[1] >= 80 && swSize[2] >= 44, "v14: swatches are big (" + swSize.map(Math.round).join("x") + ")");
    await click(p, '[data-theme-mode="dark"]');
    assert((await attrs(p)) === "dark/dark/green", "v14: Dark button");
    await click(p, '.swatch[data-accent="green"]');
    assert((await attrs(p)) === "dark/dark/green" && (await saved(p)).accent === "green", "v14: colour is independent of light/dark (dark + green)");
    await click(p, '[data-theme-mode="light"]');
    assert((await attrs(p)) === "light/light/green", "v14: back to light keeps green");
    assert((await p.$eval('meta[name="theme-color"]', (m) => m.content)) === "#126B4A", "v14: green browser-bar colour in light");
    assert(/rgb\(234, 244, 238\)/.test(await css(p, "body", "backgroundColor")), "v14: the page takes a soft green tint in light");
    await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
    await click(p, '[data-theme-mode="auto"]');
    await sleep(100);
    assert((await attrs(p)) === "dark/auto/green", "v14: Auto + dark phone = dark: " + (await attrs(p)));
    assert((await p.$eval("#btnTheme", (b) => b.textContent)) === "☀️", "v14: header button shows ☀️ while Auto is dark");
    await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
    await sleep(250);
    assert((await attrs(p)) === "light/auto/green", "v14: Auto follows the phone changing to light live: " + (await attrs(p)));
    await click(p, "#btnTheme");
    assert((await attrs(p)) === "dark/dark/green", "v14: tapping 🌙 while Auto is light picks dark explicitly");
    await p.screenshot({ path: path.join(root, "shot-v14-dark-settings.png") });
    await click(p, '[data-theme-mode="light"]');
    await click(p, '.swatch[data-accent="blue"]');
    assert((await p.$eval('.swatch[data-accent="blue"]', (b) => b.getAttribute("aria-pressed"))) === "true", "v14: swatch is marked pressed for screen readers");
    await p.evaluate(() => document.getElementById("themeBox").scrollIntoView({ block: "start" }));
    await sleep(150);
    await p.screenshot({ path: path.join(root, "shot-v14-colour-picker.png") });
    await p.reload({ waitUntil: "networkidle0" });
    assert((await attrs(p)) === "light/light/blue", "v14: colour + mode survive a reload");
    await p.close();
    await bctx.close();
  }

  /* ================= 3. Hindi / Marathi labels, no Tamil ================= */
  for (const lang of ["hi", "mr"]) {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, lang);
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    const txt = await p.$eval("#themeBox", (e) => e.innerText);
    assert(!/[\u0B80-\u0BFF]/.test(txt), "v14 " + lang + ": Theme row has no Tamil: " + txt.replace(/\s+/g, " ").slice(0, 120));
    assert((lang === "hi" ? /थीम/ : /थीम/).test(txt) && (lang === "hi" ? /गहरा/ : /गडद/).test(txt) && (lang === "hi" ? /हरा/ : /हिरवा/).test(txt), "v14 " + lang + ": labels are in " + lang);
    assert(/Light/.test(txt) && /Maroon/.test(txt), "v14 " + lang + ": small English stays under");
    assert((await p.$eval("#btnTheme", (b) => b.getAttribute("aria-label"))).indexOf("थीम") >= 0 || (await p.$eval("#btnTheme", (b) => b.getAttribute("aria-label"))).indexOf("थीमवर") >= 0, "v14 " + lang + ": the 🌙 button has a " + lang + " label");
    await p.close();
    await bctx.close();
  }

  /* ================= 4. contrast on every screen (practice shop = real app code + sample data) ================= */
  {
    const bctx = await newCtx();
    const screens = [
      ["Today", []], ["entries", ["document.getElementById('entryList').scrollIntoView()"]],
      ["Credit", ["document.getElementById('navKadan').click()"]], ["Shop/stock", ["document.getElementById('navShop').click()"]],
      ["Recipes", ["document.getElementById('navShop').click()", "document.querySelector('[data-shop=recipes]').click()"]],
      ["Suppliers", ["document.getElementById('navShop').click()", "document.querySelector('[data-shop=suppliers]').click()"]],
      ["Summary", ["document.getElementById('navSummary').click()"]], ["Settings", ["document.getElementById('btnSettings').click()"]],
      ["entry form", ["document.getElementById('btnAdd').click()", "document.getElementById('btnIncome').click()"]],
      ["PIN pad", ["document.getElementById('btnSettings').click()", "document.getElementById('btnPinSet').click()"]],
      ["payment dialog", ["document.getElementById('navKadan').click()", "document.querySelector('[data-paid]').click()"]],
      ["Help menu", ["document.body.classList.remove('demo');document.getElementById('btnHelp').click()"]],
      ["Help section", ["document.body.classList.remove('demo');document.getElementById('btnHelp').click()", "document.querySelector('[data-read=undo]').click()"]],
      ["saved toast", ["(()=>{const q=document.getElementById('quickEntry');q.value='parotta 2 30, tomato 3 kg 90 minus';q.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('quickBtn').click();})()"]]
    ];
    for (const [theme, lang, min] of [["dark.brown", "ta", 4.5], ["dark.green", "en", 4.5], ["dark.blue", "hi", 4.5], ["dark.maroon", "mr", 4.5], ["light.green", "ta", 2.7], ["light.blue", "en", 2.7], ["light.maroon", "hi", 2.7]]) {
      for (const [name, steps] of screens) {
        const p = await newPage(bctx);
        await p.goto(base + "index.html?demo=1&lang=" + lang + "&theme=" + theme, { waitUntil: "networkidle0" });
        for (const s of steps) { await p.evaluate(s); await sleep(200); }
        const bad = await scan(p, "body", min);
        assert(bad.length === 0, "v14 contrast " + theme + "/" + lang + " " + name + " (≥" + min + "): " + JSON.stringify(bad.slice(0, 4)));
        await p.close();
      }
    }
    await bctx.close();
  }

  /* ================= 5. food pictures ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "ta");
    const svgOf = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerHTML : ""; }, sel);
    assert((await p.$$eval("#menuGrid .menu-ico svg", (a) => a.length)) === 6, "v14 food: the 6 menu buttons have pictures");
    await quickAdd(p, "parotta 2 30");
    await quickAdd(p, "பூரி 2 25");
    await quickAdd(p, "ஆப்பம் 3 12");
    await quickAdd(p, "tomato 3 kg 90 minus");
    await quickAdd(p, "idli 3 10");
    await quickAdd(p, "தோசை 1 40");
    await quickAdd(p, "pongal 1 40");
    await quickAdd(p, "vada 2 15");
    await quickAdd(p, "டீ 1 10");
    await quickAdd(p, "coffee 1 15");
    await quickAdd(p, "spare parts 50 minus");
    const rows = await p.evaluate(() => [...document.querySelectorAll("#entryList .row")].map((r) => ({ t: r.querySelector(".it-txt").textContent, svg: r.querySelector(".it-ico svg") ? r.querySelector(".it-ico svg").outerHTML.length : 0, h: r.querySelector(".it-ico svg") ? r.querySelector(".it-ico svg").innerHTML : "", cls: r.className })));
    assert(rows.length === 11 && rows.every((r) => r.svg > 100), "v14 food: every entry row has a picture (" + rows.length + ")");
    const distinct = new Set(rows.map((r) => r.h));
    assert(distinct.size >= 10, "v14 food: different dishes get different pictures (" + distinct.size + " kinds in 11 rows)");
    const basket = rows.find((r) => /tomato|தக்காளி|Tomato/i.test(r.t));
    const spare = rows.find((r) => /spare/i.test(r.t));
    assert(basket && spare && basket.h === spare.h, "v14 food: items without a picture share one neutral icon");
    assert(await p.evaluate(() => [...document.querySelectorAll("#entryList .it-ico")].every((e) => e.getBoundingClientRect().width >= 30 && e.getBoundingClientRect().width <= 40)), "v14 food: pictures are small (34px)");
    await p.evaluate(() => document.getElementById("entryList").scrollIntoView({ block: "start" }));
    await sleep(200);
    await p.screenshot({ path: path.join(root, "shot-v14-food-list.png") });
    // entry form: the picture follows what you type
    await click(p, "#btnAdd");
    await click(p, "#btnIncome");
    await p.waitForSelector("#sheet:not([hidden])");
    const empty = await svgOf("#fldItemIco");
    await p.evaluate(() => { const i = document.getElementById("fldItem"); i.value = "Parotta"; i.dispatchEvent(new Event("input", { bubbles: true })); });
    const par = await svgOf("#fldItemIco");
    await p.evaluate(() => { const i = document.getElementById("fldItem"); i.value = "அப்பம்"; i.dispatchEvent(new Event("input", { bubbles: true })); });
    const app = await svgOf("#fldItemIco");
    assert(empty && par && app && par !== empty && app !== par, "v14 food: the entry form shows the dish picture as you type");
    await p.screenshot({ path: path.join(root, "shot-v14-food-form.png") });
    await p.keyboard.press("Escape").catch(() => {});
    await p.evaluate(() => { const x = document.getElementById("closeSheet") || document.querySelector("#sheet .x"); if (x) x.click(); });
    // menu / price list editor
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    assert((await p.$$eval("#menuEditor .me-ico svg", (a) => a.length)) === 6, "v14 food: the menu & price list shows a picture per item");
    await p.evaluate(() => { for (const [k, v] of [["nameTa", "பூரி"], ["nameEn", "Poori"]]) { const i = document.querySelector('#menuEditor .menu-edit [data-k="' + k + '"]'); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); } });
    const mi = await svgOf("#menuEditor .me-ico");
    assert(mi && mi.indexOf("#E9A23E") >= 0, "v14 food: the menu editor picture updates when you rename an item to Poori");
    await p.evaluate(() => document.getElementById("menuEditor").scrollIntoView({ block: "start" }));
    await sleep(150);
    await p.screenshot({ path: path.join(root, "shot-v14-food-menu.png") });
    await p.close();
    await bctx.close();
  }

  /* ================= 6. help manual, Watch demo and help.html in dark ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "ta");
    await click(p, "#btnTheme");
    await click(p, "#btnHelp");
    await p.waitForSelector("#help:not([hidden]) .kh-card");
    assert((await css(p, "#help .kh", "backgroundColor")) === "rgb(23, 17, 13)", "v14 help: the manual is dark in dark mode");
    assert((await css(p, "#help .kh-top", "backgroundColor")) === "rgb(20, 112, 79)", "v14 help: manual header takes the theme colour (dark green)");
    assert((await scan(p, "#help", 4.5)).length === 0, "v14 help: menu text contrast (dark): " + JSON.stringify((await scan(p, "#help", 4.5)).slice(0, 3)));
    await p.screenshot({ path: path.join(root, "shot-v14-dark-help.png") });
    await click(p, '[data-read="setup"]');
    await p.waitForSelector("#help .kh-sec");
    const steps = await p.$$eval("#help .kh-steps li", (a) => a.map((x) => x.textContent));
    assert(steps.length === 11 && steps.some((x) => /🌙/.test(x) && /Dark|Brown|Maroon/.test(x)), "v14 help: first-setup section has the Theme step (" + steps.length + " steps)");
    assert(/(படங்கள்|Pictures)/.test(await p.$eval("#help .kh-tip", (e) => e.parentElement.innerText)), "v14 help: the pictures tip is there");
    await click(p, '#help [data-act="home"]');
    await click(p, '[data-read="faq"]');
    await p.waitForSelector("#help .kh-qa");
    const faq = await p.$eval("#help", (e) => e.innerText);
    assert(/dark mode or another colour/.test(faq) && /My item has no picture/.test(faq), "v14 help: FAQ explains theme and pictures");
    await click(p, '#help [data-act="home"]');
    await click(p, '[data-watch="setup"]');
    await p.waitForSelector(".kh-pl iframe");
    await p.waitForFunction(() => { const f = document.querySelector(".kh-pl iframe"); return f && f.contentWindow.__kadaiDemoApi && f.contentWindow.__kadaiDemoApi.ready; }, { timeout: 12000 });
    assert(await p.evaluate(() => document.querySelector(".kh-pl iframe").contentDocument.documentElement.getAttribute("data-theme") === "dark"), "v14 watch: the practice shop opens in the same theme (dark)");
    // play to the Theme step: the demo switches the practice shop to dark/light itself and never saves it
    await p.waitForFunction(() => /5 \/ 11/.test((document.querySelector(".kh-pl .kh-cnt") || {}).textContent || ""), { timeout: 40000 });
    assert(await p.evaluate(() => !!document.querySelector(".kh-pl iframe").contentDocument.getElementById("__khhl")), "v14 watch: the Theme step is highlighted");
    await p.screenshot({ path: path.join(root, "shot-v14-watch-theme.png") });
    assert((await saved(p)).mode === "dark", "v14 watch: the demo did not change your saved theme");
    await p.evaluate(() => { document.querySelector('.kh-pl [data-pl="close"]').click(); });
    await p.close();
    // help.html follows the saved theme (same browser storage)
    const p3 = await newPage(bctx);
    await p3.goto(base + "help.html?lang=hi", { waitUntil: "networkidle0" });
    await p3.evaluate((k) => localStorage.setItem(k, JSON.stringify({ mode: "dark", accent: "maroon" })), KEY);
    await p3.goto(base + "help.html?lang=hi", { waitUntil: "networkidle0" });
    assert((await p3.evaluate(() => document.documentElement.getAttribute("data-theme") + "/" + document.documentElement.getAttribute("data-accent"))) === "dark/maroon", "v14 help.html: follows the saved theme");
    assert((await css(p3, ".kh", "backgroundColor")) === "rgb(23, 17, 13)" && (await css(p3, ".kh-top", "backgroundColor")) === "rgb(140, 47, 62)", "v14 help.html: dark page, maroon header");
    assert((await scan(p3, ".kh", 4.5)).length === 0, "v14 help.html: contrast (dark): " + JSON.stringify((await scan(p3, ".kh", 4.5)).slice(0, 3)));
    assert(await p3.evaluate(() => /थीम/.test(document.getElementById("kh-s-setup").innerText) && /गहरा/.test(document.getElementById("kh-s-setup").innerText)), "v14 help.html: Hindi Theme step is there");
    assert(!(await p3.evaluate(() => /[\u0B80-\u0BFF]/.test(document.getElementById("kh-s-setup").innerText.replace(/தமிழ்/g, "")))), "v14 help.html: Hindi manual shows no Tamil");
    await p3.screenshot({ path: path.join(root, "shot-v14-help-page-dark.png") });
    await p3.evaluate((k) => localStorage.removeItem(k), KEY);
    await p3.close();
    await bctx.close();
  }

  /* ================= 7. dark screenshots of the real app ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "ta");
    await quickAdd(p, "idli 10 10");
    await quickAdd(p, "dosa 4 40");
    await quickAdd(p, "parotta 3 25");
    await quickAdd(p, "tea 8 10 ");
    await quickAdd(p, "300 minus milk");
    await click(p, "#btnTheme");
    await p.evaluate(() => window.scrollTo(0, 0));
    await sleep(250);
    await p.screenshot({ path: path.join(root, "shot-v14-dark-today.png") });
    await p.evaluate(() => document.getElementById("entryList").scrollIntoView({ block: "start" }));
    await sleep(200);
    await p.screenshot({ path: path.join(root, "shot-v14-dark-list.png") });
    await p.close();
    await bctx.close();
  }

  assert(errs.length === 0, "v14: no JS errors: " + errs.join(" | "));
  console.log("v14 UI checks passed");
};
