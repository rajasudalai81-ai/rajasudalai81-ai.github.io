// v19.2: rights-reserved notice in the ☰ More footer and in Help (in-app + help.html), not on Today.
module.exports.run = async function (c) {
  const browser = c.browser, url = c.url;
  const assert = require("assert");
  const path = require("path");
  const root = url.replace(/index\.html.*$/, "").replace(/\/?$/, "/");
  const EN = "© 2026 Raja Labs · All rights reserved";
  const WANT = { ta: "© 2026 Raja Labs · அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை", en: EN, hi: "© 2026 Raja Labs · सर्वाधिकार सुरक्षित", mr: "© 2026 Raja Labs · सर्व हक्क राखीव" };
  const ok = (c, m) => { if (!c) throw new Error("v19.2: " + m); console.log("  ok  " + m); };
  const norm = (s) => String(s).replace(/\s+/g, " ").trim();
  for (const lang of ["ta", "en", "hi", "mr"]) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.goto(root + "index.html", { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "networkidle0" });
    await page.evaluate((l) => {
      const s = JSON.parse(localStorage.getItem("kadai-tracker-settings-v3") || "{}");
      s.lang = l; localStorage.setItem("kadai-tracker-settings-v3", JSON.stringify(s));
    }, lang);
    await page.reload({ waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 600));
    // not on Today
    const onToday = await page.evaluate(() => { const f = document.getElementById("moreRights"); return /Raja Labs/.test(document.body.innerText) && (!f || f.offsetParent !== null); });
    ok(!onToday, lang + ": Today screen shows no rights line");
    // open More
    const opened = await page.evaluate(() => {
      const b = document.getElementById("navMore");
      if (!b) return false; b.click(); return true;
    });
    ok(opened, lang + ": More button found");
    await new Promise((r) => setTimeout(r, 500));
    const r = await page.evaluate(() => {
      const sh = document.getElementById("moreSheet"), f = document.getElementById("moreRights");
      return { hidden: sh.hidden, vis: !!f && f.offsetParent !== null, text: f ? f.innerText : "", fs: f ? getComputedStyle(f).fontSize : "", after: !!f && !!(document.getElementById("moreList").compareDocumentPosition(f) & 4) };
    });
    ok(!r.hidden && r.vis && r.after, lang + ": More menu footer is visible below the list");
    ok(norm(r.text).includes(WANT[lang]), lang + ": More footer text = " + JSON.stringify(norm(r.text)));
    if (lang === "ta") {
      await page.evaluate(() => document.getElementById("moreRights").scrollIntoView({ block: "end" }));
      await page.screenshot({ path: path.join(__dirname, "..", "shot-v192-more-rights.png") });
    }
    // in-app Help
    await page.evaluate(() => document.querySelector('[data-more="help"]').click());
    await page.waitForSelector("#khRights", { timeout: 15000 });
    const h = await page.evaluate(() => document.getElementById("khRights").innerText);
    ok(norm(h).includes(WANT[lang]), lang + ": in-app Help shows rights line = " + JSON.stringify(norm(h)));
    // help.html
    await page.goto(root + "help.html?lang=" + lang, { waitUntil: "networkidle0" });
    await page.waitForSelector("#khRights", { timeout: 15000 });
    const h2 = await page.evaluate(() => document.getElementById("khRights").innerText);
    ok(norm(h2).includes(WANT[lang]), lang + ": help.html shows rights line");
    await ctx.close();
  }
  console.log("v19.2 browser checks passed");
};
