"use strict";
/* v19.1 browser checks (custom domain galla.rajalabs.in): the data is per origin, so a phone that moves to the new link must be able to
   restore a backup JSON on a brand-new (empty) origin — Merge and Replace — and the page must not mention the old github.io address.
   Optional: KADAI_REAL_BACKUP=/path/to/backup.json also restores that real file (headless browser only, nothing is saved anywhere).
   Writes shot-v191-domain.png (390 px) when run against a custom-domain URL.
   Called from ui-smoke.js:  await require("./ui-v191").run(ctx) */
const path = require("path");
const fs = require("fs");
const os = require("os");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const ENTRIES = "kadai-tracker-v3";
  const SETTINGS = "kadai-tracker-settings-v3";

  async function newPage() {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(10000);
    page.on("pageerror", (e) => errs.push(e.message));
    return page;
  }
  async function fresh(page) {
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.waitForSelector("#langFirst:not([hidden])");
    await page.evaluate(() => document.querySelector('[data-firstlang="ta"]').click());
    await page.waitForFunction(() => document.getElementById("langFirst").hidden);
    await page.evaluate(() => { const w = document.getElementById("shopFirst"); if (w && !w.hidden) document.getElementById("wizSkip").click(); });
  }
  const openBackupGroup = async (p) => {
    await p.evaluate(() => document.getElementById("btnBackupQuick") ? document.getElementById("btnBackupQuick").click() : document.getElementById("btnSettings").click());
    await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
  };
  const dlgAct = (p, i) => p.evaluate((i) => { const b = document.querySelector('#dlgActions [data-dlgact="' + i + '"]'); b.click(); }, i);
  const store = (p) => p.evaluate((E, S) => ({ entries: JSON.parse(localStorage.getItem(E) || "[]"), settings: JSON.parse(localStorage.getItem(S) || "{}") }), ENTRIES, SETTINGS);
  const live = (d) => (Array.isArray(d) ? d : d.entries || []).filter((e) => !e.deleted);

  /* ===== 1. no hard-coded old address in the page the user sees ===== */
  {
    const p = await newPage();
    await p.goto(url, { waitUntil: "networkidle0" });
    const html = await p.content();
    assert(!/rajasudalai81-ai\.github\.io/.test(html), "v19.1: the app page has no hard-coded github.io address");
    const man = await p.evaluate(async () => (await fetch("manifest.webmanifest")).text());
    assert(!/github\.io/.test(man), "v19.1: manifest has no absolute address (start_url / scope / shortcuts are relative)");
    await p.close();
  }

  /* ===== 2. restore on a brand-new origin: Merge ===== */
  const files = [];
  {
    const payload = { app: "kadai-tracker", version: 5, exportedAt: new Date().toISOString(), settings: { shopName: "Raja கடை", lang: "ta", voiceLang: "ta-IN", menu: [{ id: "idli", nameTa: "இட்லி", nameEn: "Idli", price: 12 }], shopSub: "டெஸ்ட்" }, entries: [
      { id: "b1", type: "income", date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), item: "இட்லி", qty: 2, unit: "", unitPrice: 12, amount: 24, vehicleNo: "", note: "", payMode: "cash", customerName: "", createdAt: new Date().toISOString() },
      { id: "b2", type: "income", date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), item: "டீ", qty: 1, unit: "", unitPrice: 10, amount: 10, vehicleNo: "", note: "", payMode: "credit", customerName: "Ravi", createdAt: new Date().toISOString() }
    ] };
    const f = path.join(os.tmpdir(), "kadai-v191-synthetic.json");
    fs.writeFileSync(f, JSON.stringify(payload));
    files.push({ name: "synthetic", file: f, entries: 2, shop: "Raja கடை", menu: 1 });
  }
  if (process.env.KADAI_REAL_BACKUP && fs.existsSync(process.env.KADAI_REAL_BACKUP)) {
    const d = JSON.parse(fs.readFileSync(process.env.KADAI_REAL_BACKUP, "utf8"));
    files.push({ name: "real", file: process.env.KADAI_REAL_BACKUP, entries: (d.entries || []).length, shop: (d.settings || {}).shopName, menu: ((d.settings || {}).menu || []).length, pin: !!(d.settings || {}).pin });
  }
  for (const f of files) {
    for (const mode of ["merge", "replace"]) {
      const p = await newPage();
      await fresh(p);
      assert((await store(p)).entries.length === 0 || live((await store(p)).entries).length === 0, "v19.1 " + f.name + "/" + mode + ": the new origin starts empty");
      await openBackupGroup(p);
      assert(await p.evaluate(() => !!document.getElementById("importFile") && !!document.getElementById("lblImport")), "v19.1: Restore control is there");
      const h = await p.$("#importFile");
      await h.uploadFile(f.file);
      await p.waitForSelector("#dlg:not([hidden])");
      const dt = await p.$eval("#dlgBody", (e) => e.innerText);
      assert(new RegExp(String(f.entries)).test(dt), "v19.1 " + f.name + ": the dialog shows the file's entry count (" + f.entries + "): " + dt.slice(0, 120));
      const hintSeen = await p.$eval("#dlgBody", (e) => e.innerText);
      if (mode === "merge") await dlgAct(p, 0);
      else {
        await dlgAct(p, 1);
        await p.waitForFunction(() => { const d = document.getElementById("dlg"); return d && !d.hidden && /(மாற்று|Yes, replace)/.test(d.innerText); });
        await p.evaluate(() => { const b = [...document.querySelectorAll("#dlgActions button")].find((x) => x.classList.contains("danger")); b.click(); });
      }
      await sleep(500);
      // a PIN in the backup would lock the phone; the real backup may carry one — unlock is not part of this check
      const st = await store(p);
      assert(live(st.entries).length === f.entries, "v19.1 " + f.name + "/" + mode + ": entries restored (" + live(st.entries).length + " of " + f.entries + ")");
      if (mode === "replace") {
        // "Replace everything" on the new, empty origin brings back the whole shop: name, menu, PIN, staff …
        assert(st.settings.shopName === f.shop, "v19.1 " + f.name + "/replace: shop name restored: " + st.settings.shopName);
        assert((st.settings.menu || []).length === f.menu, "v19.1 " + f.name + "/replace: menu restored (" + (st.settings.menu || []).length + ")");
        if (f.pin) assert(!!st.settings.pin, "v19.1 " + f.name + "/replace: PIN restored");
      } else {
        // Merge is "this phone first": entries come in, the new phone keeps its own (default) shop settings — the dialog says to use Replace on an empty phone
        assert(/Replace everything|எல்லாவற்றையும் மாற்று/.test(hintSeen), "v19.1 " + f.name + "/merge: the dialog tells an empty phone to choose Replace: " + hintSeen.slice(0, 80));
      }
      if (f.name === "synthetic") {
        const shown = await p.evaluate(() => document.getElementById("totIncome").textContent);
        assert(/34/.test(shown), "v19.1 synthetic/" + mode + ": today's totals show the restored sales: " + shown);
        await p.reload({ waitUntil: "networkidle0" });
        assert(live((await store(p)).entries).length === 2, "v19.1 synthetic/" + mode + ": still there after a reload");
      }
      assert(await p.evaluate(() => document.getElementById("shopName").textContent.trim().length > 0), "v19.1: the page shows a shop name after restore");
      await p.close();
    }
  }

  /* ===== 3. screenshot of the app at the current address ===== */
  {
    const p = await newPage();
    await fresh(p);
    await p.evaluate(() => { for (const id of ["installBanner", "backupBanner", "storageBanner", "updateBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
    await p.evaluate(() => document.querySelector('#menuGrid [data-menu="idli"]').click());
    await sleep(300);
    await p.evaluate(() => { const t = document.getElementById("toast"); if (t) t.classList.remove("show"); window.scrollTo(0, 0); });
    await p.screenshot({ path: path.join(root, "shot-v191-domain.png") });
    ctx.v191Origin = await p.evaluate(() => location.origin);
    await p.close();
  }
  assert(errs.length === 0, "v19.1: no page errors: " + errs.slice(0, 3).join(" | "));
  console.log("v19.1 browser checks passed (origin " + ctx.v191Origin + ")");
};
