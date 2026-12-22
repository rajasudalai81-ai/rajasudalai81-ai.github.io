"use strict";
/* v19.5 preview browser checks:
   1. Colour dots on Today (green / purple / blue + "+"): fit at 320px, switch instantly, ring on the current one, same setting as Settings → Theme, kept after reload.
   2. "+" sheet: 5 colours + Day / Night / Auto.
   3. Fixed meaning colours in every colour × day / night: sales green, UPI blue, expense red, credit orange. Night cards glow.
   4. Install strip: Android prompt on tap, gone after appinstalled / ✕ (7 days) / inside the installed app; iPhone Safari shows the steps sheet; More tile; manifest "Galla".
   5. Shop profile: header opens it, name / owner / place / photo saved (photo shrunk to a 256px JPEG), header shows photo or letter, place and greeting.
      Backup file carries the photo and a restore (merge) brings it back. First-run guide step 4 saves the names; the one-time card for existing users.
   6. English line under every ta / hi / mr word on the new screens. */
const fs = require("fs");
const os = require("os");
const path = require("path");
module.exports.run = async function run(ctx) {
  const { browser, rawBrowser, assert } = ctx;
  const url = ctx.url;
  const FN = fs.readFileSync(path.join(__dirname, "en-audit-fn.js"), "utf8");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const SETTINGS = "kadai-tracker-settings-v3";
  const ENTRIES = "kadai-tracker-v3";
  const IOS_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
  const bizToday = () => new Date(Date.now() - 3 * 3600000).toLocaleDateString("en-CA", { timeZone: "Asia/Calcutta" });
  const C = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  const vis = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.closest("[hidden]") && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden"; }, sel);
  const audit = (p) => p.evaluate(FN + '("body")');
  const fakeBip = (p) => p.evaluate(() => { const e = new Event("beforeinstallprompt"); e.__fake = true; e.prompt = () => { window.__prompted = (window.__prompted || 0) + 1; return Promise.resolve(); }; e.userChoice = Promise.resolve({ outcome: "dismissed" }); window.dispatchEvent(e); });

  async function newPage(b, opts) {
    opts = opts || {};
    const page = await (b || browser).newPage();
    if (opts.ios) await page.setUserAgent(IOS_UA);
    await page.setViewport({ width: opts.w || 360, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    await page.evaluateOnNewDocument((o) => {
      window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { speak() {}, cancel() {}, getVoices() { return []; } } });
      // headless Chrome may send its own install prompt for localhost: only the test's events count
      window.addEventListener("beforeinstallprompt", (e) => { if (!e.__fake) e.stopImmediatePropagation(); }, true);
      if (o.ios) { try { Object.defineProperty(navigator, "maxTouchPoints", { get: () => 5 }); } catch (e) { /* ignore */ } }
      if (o.standalone) { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q)); }
    }, { ios: !!opts.ios, standalone: !!opts.standalone });
    return page;
  }
  async function shop(p, lang, opts) {
    opts = opts || {};
    await p.goto(url, { waitUntil: "networkidle0" });
    await p.evaluate((S, E, lang, day, opts) => {
      localStorage.clear();
      if (opts.theme) localStorage.setItem("kadai-theme-v1", JSON.stringify(opts.theme));
      const s = Object.assign({ lang, guideSeen: true, introV194: true, lastBackup: new Date().toISOString(), enSubV1941: true, profileAsked: true }, opts.settings || {});
      if (opts.guide) { delete s.guideSeen; s.guidePending = true; delete s.profileAsked; }
      localStorage.setItem(S, JSON.stringify(s));
      const at = (h) => new Date(Date.parse(day + "T" + h + ":00+05:30")).toISOString();
      const mk = (id, type, item, amount, payMode, name, h) => ({ id, type, date: day, item, qty: null, unit: "", unitPrice: null, amount, vehicleNo: "", note: "", payMode, customerName: name || "", createdAt: at(h) });
      localStorage.setItem(E, JSON.stringify(opts.empty ? [] : [mk("s1", "income", "இட்லி", 20, "cash", "", "07:40"), mk("s2", "income", "டீ", 20, "upi", "", "08:05"), mk("s3", "income", "இட்லி", 30, "credit", "ரவி", "09:10"), mk("s4", "expense", "பால்", 60, "cash", "", "09:30")]));
    }, SETTINGS, ENTRIES, lang, bizToday(), opts);
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(500);
  }
  const theme = (p) => p.evaluate(() => ({ accent: document.documentElement.getAttribute("data-accent"), mode: document.documentElement.getAttribute("data-theme"), saved: JSON.parse(localStorage.getItem("kadai-theme-v1") || "null") }));
  const rgb = (s) => (String(s).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
  const hue = (s) => { const [r, g, b] = rgb(s); if (g > r && g > b) return "green"; if (b > r && b > g) return "blue"; if (r > g && r > b) return g > b + 30 ? "orange" : "red"; return "?"; };

  /* ---------- 1. dots ---------- */
  {
    const p = await newPage(browser, { w: 320 });
    await shop(p, "ta");
    assert(await vis(p, "#colorDots"), "v19.5 dots: visible on Today");
    const g = await p.evaluate(() => {
      const dots = [...document.querySelectorAll("#colorDots .cdot")].map((d) => { const r = d.getBoundingClientRect(); return { a: d.getAttribute("data-accent") || "+", l: r.left, r: r.right, w: r.width, h: r.height }; });
      return { dots, sw: document.documentElement.scrollWidth, vw: innerWidth, name: document.getElementById("shopName").getBoundingClientRect().right };
    });
    assert(g.dots.map((d) => d.a).join(",") === "mono,green,purple,blue,+", "v19.8 dots: mono, green, purple, blue and +: " + g.dots.map((d) => d.a));
    assert(g.sw <= 320 && g.dots.every((d) => d.l >= 0 && d.r <= 320), "v19.5 dots fit at 320px: " + JSON.stringify(g));
    assert(g.dots.every((d) => d.w >= 30 && d.h >= 30), "v19.5 dots: tap targets ≥ 30px: " + JSON.stringify(g.dots));
    assert((await theme(p)).accent === "mono", "v19.8: default colour is mono (B&W)");
    assert(await p.evaluate(() => document.querySelector('#colorDots [data-accent="mono"]').classList.contains("on")), "v19.8 dots: ring on the current colour");
    await C(p, '#colorDots [data-accent="purple"]');
    await sleep(60);
    let t = await theme(p);
    assert(t.accent === "purple" && t.saved && t.saved.accent === "purple", "v19.5 dots: purple applied at once and saved: " + JSON.stringify(t));
    assert(await p.evaluate(() => document.querySelector('#colorDots [data-accent="purple"]').classList.contains("on") && !document.querySelector('#colorDots [data-accent="mono"]').classList.contains("on")), "v19.5 dots: ring moves to purple");
    assert(await p.evaluate(() => [...document.querySelectorAll('[data-accent="purple"]')].filter((e) => e !== document.documentElement && !e.closest("#colorDots")).some((e) => e.classList.contains("on"))), "v19.5 dots: Settings → Theme shows the same colour");
    await p.reload({ waitUntil: "networkidle0" }); await sleep(300);
    assert((await theme(p)).accent === "purple", "v19.5 dots: colour kept after reload");
    /* ---------- 2. "+" sheet ---------- */
    await C(p, "#colorMore"); await sleep(300);
    assert(await vis(p, "#colorSheet"), "v19.5 + opens the colour sheet");
    const cs = await p.evaluate(() => ({ sw: [...document.querySelectorAll("#colorSheet .cs-sw")].map((b) => b.getAttribute("data-accent")), modes: [...document.querySelectorAll("#colorSheet [data-cs-mode]")].map((b) => b.getAttribute("data-cs-mode")) }));
    assert(cs.sw.join(",") === "mono,green,purple,blue,brown,maroon" && cs.modes.join(",") === "light,dark,auto", "v19.8 colour sheet: 6 colours (incl. B&W) + Day/Night/Auto: " + JSON.stringify(cs));
    let miss = [...new Set((await audit(p)).map((m) => m.t))];
    assert(miss.length === 0, "v19.5 English lines on the colour sheet: " + miss.join(" | "));
    await C(p, '#colorSheet [data-accent="maroon"]'); await sleep(60);
    await C(p, '#colorSheet [data-cs-mode="dark"]'); await sleep(60);
    t = await theme(p);
    assert(t.accent === "maroon" && t.mode === "dark", "v19.5 colour sheet: maroon + night applied: " + JSON.stringify(t));
    assert(await p.evaluate(() => document.querySelector('#colorSheet [data-accent="maroon"]').classList.contains("on") && document.querySelector('#colorSheet [data-cs-mode="dark"]').classList.contains("on")), "v19.5 colour sheet marks the current choice");
    await C(p, "#closeColorSheet"); await sleep(200);
    assert(!(await vis(p, "#colorSheet")), "v19.5 colour sheet closes");
    await p.close();
  }
  /* ---------- 3. fixed meaning colours + night glow ---------- */
  {
    const p = await newPage();
    for (const accent of ["green", "purple", "blue", "brown", "maroon"]) for (const mode of ["light", "dark"]) {
      await shop(p, "ta", { theme: { mode, accent, mig: 1 } });
      const c = await p.evaluate(() => ({ inc: getComputedStyle(document.getElementById("totIncome")).color, upi: getComputedStyle(document.getElementById("totUpi")).color, exp: getComputedStyle(document.getElementById("totExpense")).color,
        iUpi: getComputedStyle(document.querySelector(".totals.p6 .stat.upi .k"), "::before").backgroundColor, iExp: getComputedStyle(document.querySelector(".totals.p6 .stat.expense .k"), "::before").backgroundColor, iInc: getComputedStyle(document.querySelector(".totals.p6 .stat.income .k"), "::before").backgroundColor,
        glow: getComputedStyle(document.getElementById("entryList")).boxShadow }));
      const k = accent + "/" + mode;
      assert(hue(c.inc) === "green" && hue(c.iInc) === "green", "v19.5 " + k + ": sales green: " + c.inc + " " + c.iInc);
      assert(hue(c.upi) === "blue" && hue(c.iUpi) === "blue", "v19.5 " + k + ": UPI blue: " + c.upi + " " + c.iUpi);
      assert(hue(c.exp) === "red" && hue(c.iExp) === "red", "v19.5 " + k + ": expense red: " + c.exp + " " + c.iExp);
      if (mode === "dark") assert(/18px/.test(c.glow) && (c.glow.match(/rgb/g) || []).length >= 2, "v19.5 " + k + ": night cards glow: " + c.glow);
      await C(p, '.tabbar [data-tab="Kadan"]'); await sleep(300);
      const cr = await p.evaluate(() => { const l = document.querySelector("#twRecTile .tw-lab"); return l ? getComputedStyle(l, "::before").backgroundColor : null; });
      assert(cr && hue(cr) === "orange", "v19.5 " + k + ": credit icon orange: " + cr);
    }
    await p.close();
  }
  /* ---------- 4. install strip ---------- */
  {
    const p = await newPage(rawBrowser);
    await shop(p, "ta");
    assert(!(await vis(p, "#installBanner")), "v19.5 install: no strip before the browser offers it");
    await fakeBip(p); await sleep(200);
    assert(await vis(p, "#installBanner"), "v19.5 install: strip shows when Android offers install");
    assert(/App-ஆ போடு/.test(await p.$eval("#installBtn", (b) => b.textContent)) && /Install app/.test(await p.$eval("#installBtn", (b) => b.textContent)), "v19.5 install strip text");
    let miss = [...new Set((await audit(p)).map((m) => m.t))];
    assert(miss.length === 0, "v19.5 English lines with the install strip: " + miss.join(" | "));
    await C(p, '.tabbar [data-tab="Kadan"]'); await sleep(300);
    assert(!(await vis(p, "#installBanner")), "v19.5 install strip only on Today");
    await C(p, '.tabbar [data-tab="Today"]'); await sleep(300);
    assert(await vis(p, "#installBanner"), "v19.5 install strip back on Today");
    await C(p, "#installBtn"); await sleep(200);
    assert((await p.evaluate(() => window.__prompted)) === 1, "v19.5 install: tap calls the browser's prompt()");
    assert(!(await vis(p, "#installBanner")), "v19.5 install: strip hides after the prompt");
    // appinstalled
    await fakeBip(p); await sleep(150);
    await p.evaluate(() => window.dispatchEvent(new Event("appinstalled"))); await sleep(200);
    assert(!(await vis(p, "#installBanner")), "v19.5 install: hidden after appinstalled");
    await p.reload({ waitUntil: "networkidle0" }); await sleep(300); await fakeBip(p); await sleep(200);
    assert(!(await vis(p, "#installBanner")), "v19.5 install: stays hidden once installed");
    // ✕ = 7 days
    await p.evaluate(() => localStorage.removeItem("kadai-installed"));
    await p.reload({ waitUntil: "networkidle0" }); await sleep(300); await fakeBip(p); await sleep(200);
    assert(await vis(p, "#installBanner"), "v19.5 install: offered again (not installed)");
    await C(p, "#installClose"); await sleep(150);
    assert(!(await vis(p, "#installBanner")), "v19.5 install: ✕ hides it");
    await p.reload({ waitUntil: "networkidle0" }); await sleep(300); await fakeBip(p); await sleep(200);
    assert(!(await vis(p, "#installBanner")), "v19.5 install: ✕ is remembered after reload");
    await C(p, "#navMore"); await sleep(300);
    assert(await vis(p, '[data-more="install"]'), "v19.5 install: More → Install app tile while the strip is hidden");
    await C(p, '[data-more="install"]'); await sleep(200);
    assert((await p.evaluate(() => window.__prompted)) === 1, "v19.5 install: the More tile calls prompt()");
    await p.evaluate(() => localStorage.setItem("kadai-install-dismissed", String(Date.now() - 8 * 86400000)));
    await p.reload({ waitUntil: "networkidle0" }); await sleep(300); await fakeBip(p); await sleep(200);
    assert(await vis(p, "#installBanner"), "v19.5 install: comes back after 7 days");
    // manifest
    const man = await p.evaluate(async () => { const l = document.querySelector('link[rel="manifest"]'); const r = await fetch(l.href); return r.json(); });
    assert(man.short_name === "Galla" && man.display === "standalone" && man.icons.length >= 2, "v19.5 manifest: Galla, standalone, icons: " + JSON.stringify({ s: man.short_name, d: man.display }));
    await p.close();
  }
  {
    const p = await newPage(rawBrowser, { standalone: true });
    await shop(p, "ta");
    await fakeBip(p); await sleep(200);
    assert(!(await vis(p, "#installBanner")), "v19.5 install: never inside the installed app");
    await C(p, "#navMore"); await sleep(300);
    assert(!(await vis(p, '[data-more="install"]')), "v19.5 install: no More tile inside the installed app");
    await p.close();
  }
  for (const lang of ["ta", "hi", "mr"]) {
    const p = await newPage(rawBrowser, { ios: true });
    await shop(p, lang);
    assert(await vis(p, "#installBanner"), "v19.5 iPhone Safari: strip shows without a prompt (" + lang + ")");
    await C(p, "#installBtn"); await sleep(300);
    assert(await vis(p, "#iosSheet"), "v19.5 iPhone: tap opens the Share → Add to Home Screen steps");
    const tx = await p.$eval("#iosSheet", (e) => e.innerText);
    assert(/Add to Home Screen/.test(tx) && /Share/.test(tx), "v19.5 iPhone steps text: " + tx.slice(0, 200));
    const miss = [...new Set((await audit(p)).map((m) => m.t))];
    assert(miss.length === 0, "v19.5 English lines on the iPhone sheet (" + lang + "): " + miss.join(" | "));
    await C(p, "#iosSheetOk"); await sleep(200);
    assert(!(await vis(p, "#iosSheet")), "v19.5 iPhone sheet closes");
    await p.close();
  }
  /* ---------- 5. shop profile ---------- */
  const big = path.join(os.tmpdir(), "v195-test-stall.png");
  {
    const p = await newPage();
    await shop(p, "ta");
    // a big test photo (800×600 PNG)
    const b64 = await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 800; c.height = 600; const x = c.getContext("2d"); const g = x.createLinearGradient(0, 0, 800, 600); g.addColorStop(0, "#c58b3a"); g.addColorStop(1, "#2f6d3a"); x.fillStyle = g; x.fillRect(0, 0, 800, 600); for (let i = 0; i < 400; i++) { x.fillStyle = "hsl(" + (i * 37 % 360) + ",60%,50%)"; x.fillRect((i * 53) % 800, (i * 97) % 600, 18, 18); } return c.toDataURL("image/png").split(",")[1]; });
    fs.writeFileSync(big, Buffer.from(b64, "base64"));
    assert(await p.evaluate(() => /^இ/.test(document.getElementById("shopAvLetter").textContent) && document.getElementById("shopAvImg").hidden), "v19.5 header: letter avatar before a photo");
    await C(p, "#headId"); await sleep(300);
    assert(await vis(p, "#profileSheet"), "v19.5 profile: tapping the header opens it");
    let miss = [...new Set((await audit(p)).map((m) => m.t))];
    assert(miss.length === 0, "v19.5 English lines on the profile sheet: " + miss.join(" | "));
    assert(await p.$eval("#pfPhotoInput", (i) => i.type === "file" && i.accept === "image/*" && i.hasAttribute("capture")), "v19.5 profile: camera / gallery photo input");
    await (await p.$("#pfPhotoInput")).uploadFile(big);
    await p.waitForFunction(() => { const i = document.getElementById("pfAvImg"); return !i.hidden && /^data:image\/jpeg/.test(i.src); }, { timeout: 8000 });
    await p.evaluate(() => { const s = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); }; s("pfShop", "முருகன் டீ கடை"); s("pfOwner", "முருகன்"); s("pfPlace", "பஸ் ஸ்டாண்ட் அருகில்"); });
    await C(p, "#pfSave"); await sleep(400);
    assert(!(await vis(p, "#profileSheet")), "v19.5 profile: Save closes the sheet");
    const st = await p.evaluate((S) => JSON.parse(localStorage.getItem(S)), SETTINGS);
    assert(st.shopName === "முருகன் டீ கடை" && st.ownerName === "முருகன்" && st.shopPlace === "பஸ் ஸ்டாண்ட் அருகில்", "v19.5 profile saved: " + JSON.stringify({ a: st.shopName, b: st.ownerName, c: st.shopPlace }));
    assert(/^data:image\/jpeg;base64,/.test(st.shopPhoto) && st.shopPhoto.length <= 40000, "v19.5 photo stored as a small JPEG: " + (st.shopPhoto || "").length + " chars");
    const dim = await p.evaluate((src) => new Promise((res) => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.src = src; }), st.shopPhoto);
    assert(dim[0] === 256 && dim[1] === 256, "v19.5 photo shrunk to 256×256: " + dim);
    const h = await p.evaluate(() => ({ img: !document.getElementById("shopAvImg").hidden && /^data:image\/jpeg/.test(document.getElementById("shopAvImg").src), name: document.getElementById("shopName").textContent, place: document.getElementById("shopPlaceLine").textContent, placeShown: !document.getElementById("shopPlaceLine").hidden, greet: document.getElementById("greetLine").innerText, user: !!document.querySelector("#greetLine [data-user]") }));
    assert(h.img && /முருகன் டீ கடை/.test(h.name) && h.placeShown && /பஸ் ஸ்டாண்ட் அருகில்/.test(h.place) && /வணக்கம் முருகன்/.test(h.greet) && /Hello/.test(h.greet) && h.user, "v19.5 header: photo, name, place, greeting: " + JSON.stringify(h));
    miss = [...new Set((await audit(p)).map((m) => m.t))];
    assert(miss.length === 0, "v19.5 English lines on the Today header: " + miss.join(" | "));
    await p.reload({ waitUntil: "networkidle0" }); await sleep(300);
    assert(await p.evaluate(() => !document.getElementById("shopAvImg").hidden), "v19.5 header photo kept after reload");
    // backup file carries the photo; a merge restore on a fresh phone brings it back
    const backup = await p.evaluate((S, E) => JSON.stringify(window.KadaiLogic.buildBackupPayload(JSON.parse(localStorage.getItem(S)), JSON.parse(localStorage.getItem(E)), Date.now())), SETTINGS, ENTRIES);
    assert(JSON.parse(backup).settings.shopPhoto === st.shopPhoto, "v19.5 backup includes the shop photo");
    const bf = path.join(os.tmpdir(), "v195-backup.json"); fs.writeFileSync(bf, backup);
    // More → Shop profile, remove photo → letter
    await C(p, "#navMore"); await sleep(300);
    await C(p, '[data-more="shop"]'); await sleep(400);
    assert(await vis(p, "#shopProfileBtn"), "v19.5 More → Shop shows the Shop profile button");
    miss = [...new Set((await audit(p)).map((m) => m.t))];
    assert(miss.length === 0, "v19.5 English lines on More → Shop: " + miss.join(" | "));
    await C(p, "#shopProfileBtn"); await sleep(300);
    assert(await vis(p, "#profileSheet"), "v19.5 More → Shop → Shop profile opens the sheet");
    await C(p, "#pfPhotoDel"); await sleep(100); await C(p, "#pfSave"); await sleep(300);
    assert(await p.evaluate(() => document.getElementById("shopAvImg").hidden && /மு/.test(document.getElementById("shopAvLetter").textContent)), "v19.5 header: letter after removing the photo");
    await p.close();
    const q = await newPage();
    await shop(q, "ta", { empty: 1, settings: { profileAsked: true } });
    await q.evaluate(() => { window.__dl = []; const oc = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__dl.push(this.download); return; } return oc.call(this); }; });
    await (await q.$("#importFile")).uploadFile(bf);
    await q.waitForSelector("#dlg:not([hidden])");
    await C(q, '#dlgActions [data-dlgact="0"]'); await sleep(600);
    const st2 = await q.evaluate((S) => JSON.parse(localStorage.getItem(S)), SETTINGS);
    assert(st2.shopPhoto === st.shopPhoto && st2.ownerName === "முருகன்" && st2.shopPlace === "பஸ் ஸ்டாண்ட் அருகில்", "v19.5 restore (merge) brings back photo, owner and place");
    await q.close();
  }
  // first-run guide step 4 (ta / hi / mr) + one-time card
  for (const lang of ["ta", "hi", "mr"]) {
    const p = await newPage(rawBrowser);
    await shop(p, lang, { guide: 1, empty: 1 });
    await p.waitForSelector("#guide:not([hidden])", { timeout: 6000 });
    for (let i = 0; i < 3; i++) { await C(p, "#guideNext"); await sleep(250); }
    assert(await vis(p, "#gShop") && await vis(p, "#gOwner"), "v19.5 guide step 4 asks shop + owner name (" + lang + ")");
    assert(await vis(p, "#guideSkip") || await vis(p, "#guide [data-guide-skip]") || await p.evaluate(() => [...document.querySelectorAll("#guide button")].some((b) => /Skip/.test(b.textContent) && b.getClientRects().length)), "v19.5 guide step 4 can be skipped");
    const miss = [...new Set((await audit(p)).map((m) => m.t))];
    assert(miss.length === 0, "v19.5 English lines on guide step 4 (" + lang + "): " + miss.join(" | "));
    await p.evaluate(() => { document.getElementById("gShop").value = "Raja Tea Stall"; document.getElementById("gOwner").value = "Raja"; });
    await C(p, "#guideNext"); await sleep(400);
    const st = await p.evaluate((S) => JSON.parse(localStorage.getItem(S)), SETTINGS);
    assert(st.shopName === "Raja Tea Stall" && st.ownerName === "Raja" && st.profileAsked === true, "v19.5 guide step 4 saves the names: " + JSON.stringify({ a: st.shopName, b: st.ownerName, c: st.profileAsked }));
    assert(!(await vis(p, "#profileNudge")), "v19.5: a new user does not also get the shop-name card");
    await p.close();
  }
  for (const lang of ["ta", "hi", "mr"]) {
    const p = await newPage(rawBrowser);
    await shop(p, lang, { settings: { profileAsked: false, introV194: true } });
    await sleep(300);
    assert(await vis(p, "#profileNudge"), "v19.5: an existing user gets the one-time shop-name card (" + lang + ")");
    const miss = [...new Set((await audit(p)).map((m) => m.t))];
    assert(miss.length === 0, "v19.5 English lines with the shop-name card (" + lang + "): " + miss.join(" | "));
    if (lang === "ta") {
      await C(p, "#profileNudgeGo"); await sleep(300);
      assert(await vis(p, "#profileSheet"), "v19.5 card opens the profile sheet");
      await C(p, "#pfSave"); await sleep(300);
    } else { await C(p, "#profileNudgeX"); await sleep(200); }
    await p.reload({ waitUntil: "networkidle0" }); await sleep(400);
    assert(!(await vis(p, "#profileNudge")), "v19.5: the shop-name card shows only once (" + lang + ")");
    await p.close();
  }
  assert(errs.length === 0, "v19.5: no JS errors: " + errs.join(" | "));
  console.log("v19.5 preview UI checks passed");
};
