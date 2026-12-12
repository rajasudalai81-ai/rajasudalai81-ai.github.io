"use strict";
/* v18.1 browser checks: the new plain-language labels (ta / hi / mr) fit at 360 and 320 px — toast Undo button, entry-edit form,
   galla card, Shop tabs. Also writes shot-v181-hi-galla.png and shot-v181-ta-toast.png.
   Called from ui-smoke.js:  await require("./ui-v181").run(ctx) */
const path = require("path");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];

  async function newPage(width) {
    const page = await browser.newPage();
    await page.setViewport({ width: width || 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    return page;
  }
  async function fresh(page, lang) {
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.waitForSelector("#langFirst:not([hidden])");
    await page.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang);
    await page.waitForFunction(() => document.getElementById("langFirst").hidden);
    await page.waitForSelector("#shopFirst:not([hidden])");
    await page.evaluate(() => document.getElementById("wizSkip").click());
    await page.waitForFunction(() => document.getElementById("shopFirst").hidden);
    await page.evaluate(() => { for (const id of ["installBanner", "backupBanner", "storageBanner"]) { const b = document.getElementById(id); if (b) b.hidden = true; } });
  }
  const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); b.scrollIntoView({ block: "center" }); b.click(); }, sel);
  const fillIn = (page, id, text) => page.evaluate((id, text) => { const el = document.getElementById(id); el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); }, id, text);
  // every visible text-bearing control must stay inside the viewport and must not clip its own text
  async function audit(page, label, width) {
    const bad = await page.evaluate((w) => {
      const out = [];
      if (document.documentElement.scrollWidth > w) out.push("page scrollWidth " + document.documentElement.scrollWidth);
      const sel = "button, label, h2, h3, .lab, .galla-line, .toast, .tot .k, select";
      for (const el of document.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || el.closest("[hidden]")) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none") continue;
        if (r.right > w + 1 || r.left < -1) out.push("outside viewport: " + (el.id || el.className || el.tagName) + " " + Math.round(r.left) + ".." + Math.round(r.right));
        if (el.tagName !== "SELECT" && el.scrollWidth > el.clientWidth + 2 && !/auto|scroll/.test(cs.overflowX)) out.push("clipped: " + (el.id || el.className || el.tagName) + " " + el.scrollWidth + ">" + el.clientWidth + " “" + (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30) + "”");
      }
      return out;
    }, width);
    assert(bad.length === 0, "v18.1 " + label + " @" + width + "px fits: " + bad.slice(0, 4).join(" | "));
  }

  for (const [lang, width] of [["ta", 360], ["hi", 360], ["mr", 360], ["ta", 320], ["hi", 320], ["mr", 320]]) {
    const p = await newPage(width);
    await fresh(p, lang);
    // Today + toast with the Undo button
    await p.evaluate(() => document.querySelector('#menuGrid [data-menu="tea"]').click());
    await p.waitForSelector("#toast.show #toastUndo", { visible: true });
    const undoText = await p.$eval("#toastUndo", (e) => e.textContent.replace(/\s+/g, " ").trim());
    if (lang === "ta") assert(/திரும்பப் பெறு/.test(undoText) && /Undo/.test(undoText), "v18.1 ta Undo button: " + undoText);
    await audit(p, lang + " toast", width);
    const ur = await p.$eval("#toastUndo", (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, h: r.height }; });
    assert(ur.r <= width && ur.l >= 0 && ur.h >= 32, "v18.1 " + lang + " @" + width + " Undo button on screen and tappable: " + JSON.stringify(ur));
    if (lang === "ta" && width === 360) { await sleep(500); await p.screenshot({ path: path.join(root, "shot-v181-ta-toast.png") }); }
    await p.evaluate(() => document.getElementById("toast").classList.remove("show"));
    await audit(p, lang + " today", width);
    // entry edit form (Qty / Unit / Unit price / Bulk rate / Reference qty)
    await p.evaluate(() => document.querySelector(".row .btn-edit").click());
    await p.waitForSelector("#fldUnit", { visible: true });
    await p.evaluate(() => { const d = document.getElementById("bulkToggle"); if (d && !d.checked) d.click(); const m = document.querySelector("#moreToggle, .more-toggle, details.more"); });
    await audit(p, lang + " entry form", width);
    await p.keyboard.press("Escape");
    await p.reload({ waitUntil: "networkidle0" });
    // Summary: galla card
    await click(p, '.tabbar button[data-tab="Summary"]');
    await p.waitForSelector("#gallaCard", { visible: true });
    await fillIn(p, "gallaOpening", "100");
    await click(p, "#gallaOpeningSave");
    await sleep(300);
    await p.evaluate(() => { document.getElementById("toast").classList.remove("show"); document.getElementById("gallaCard").scrollIntoView({ block: "start" }); window.scrollBy(0, -8); });
    await audit(p, lang + " galla", width);
    if (lang === "hi" && width === 360) {
      const txt = await p.$eval("#gallaCard", (e) => e.textContent.replace(/\s+/g, " "));
      assert(/गल्ले में/.test(txt), "v18.1 hi galla card uses the new wording: " + txt.slice(0, 120));
      await sleep(700);
      await p.screenshot({ path: path.join(root, "shot-v181-hi-galla.png") });
    }
    if (lang === "mr") assert(/गल्ल्यात/.test(await p.$eval("#gallaCard", (e) => e.textContent)), "v18.1 mr galla card uses the new wording");
    // Shop tab: Suppliers / Staff buttons
    await click(p, '.tabbar button[data-tab="Shop"]');
    await sleep(250);
    await audit(p, lang + " shop", width);
    for (const sub of ["suppliers", "staff", "margins"]) {
      await click(p, '[data-shop="' + sub + '"]');
      await sleep(250);
      await audit(p, lang + " shop/" + sub, width);
    }
    await p.close();
  }
  assert(errs.length === 0, "v18.1 no page errors: " + errs.slice(0, 2).join(" | "));
};
