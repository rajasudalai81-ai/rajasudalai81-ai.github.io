"use strict";
/* v15 browser checks: one person in many scripts / spellings (kadan, people list, staff, wages), the hand "merge these two people" tool
   (PIN-gated, non-destructive, unmerge), and the unknown-item Varavu / Selavu prompt (remembered, podu / kazhi authoritative,
   known items never blocked).  Called from ui-smoke.js:  await require("./ui-v15").run(ctx) */
const path = require("path");
const fs = require("fs");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const newCtx = () => (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  const errs = [];
  async function newPage(bctx) {
    const page = await bctx.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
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
  const hideToast = (page) => page.evaluate(() => document.getElementById("toast").classList.remove("show"));
  async function quickAdd(page, t) {
    await hideToast(page);
    await page.evaluate((t) => { const q = document.getElementById("quickEntry"); q.value = t; q.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); }, t);
    await sleep(250);
    await hideToast(page);
  }
  const entries = (page) => page.evaluate(() => { const d = JSON.parse(localStorage.getItem("kadai-tracker-v3") || "[]"); return (Array.isArray(d) ? d : d.entries || []).filter((e) => !e.deleted); });
  const settings = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("kadai-tracker-settings-v3") || "{}"));
  const visible = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getClientRects().length > 0; }, sel);
  const tab = (page, name) => page.evaluate((n) => { const b = [...document.querySelectorAll(".tabbar button")].find((x) => (x.dataset.tab || x.id || "").toLowerCase().indexOf(n) !== -1); if (!b) throw new Error("no tab " + n); b.click(); }, name);
  const cards = (page) => page.$$eval("#kadanList [data-paid]", (a) => a.map((b) => b.getAttribute("data-paid")));

  /* ================= 1. one person, many spellings ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    // old data written in different scripts (as it would be on an existing phone)
    await p.evaluate(() => {
      const day = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      const mk = (i, name, item, amt) => ({ id: "s" + i, type: "income", date: day, item, qty: null, unit: "", unitPrice: null, amount: amt, vehicleNo: "", note: "", payMode: "credit", customerName: name, createdAt: "2026-02-0" + i + "T10:00:00.000Z" });
      localStorage.setItem("kadai-tracker-v3", JSON.stringify([mk(1, "Ravi", "டீ", 100), mk(2, "ரவி", "இட்லி", 50), mk(3, "रवि", "வடை", 30), mk(4, "ravii", "டீ", 20), mk(5, "Murugan", "டீ", 40)]));
    });
    await p.goto(url, { waitUntil: "networkidle0" });
    let es = await entries(p);
    assert(es.filter((e) => e.payMode === "credit").length === 5, "v15: five credit entries saved (" + es.length + ")");
    await tab(p, "kadan");
    await sleep(200);
    let names = await cards(p);
    assert(names.length === 2, "v15: Ravi / ரவி / रवि / ravii are ONE person in the credit book (cards: " + names.join(" | ") + ")");
    assert(names.indexOf("Ravi") !== -1, "v15: the first-used spelling is the display name");
    const sumRavi = es.filter((e) => /^(Ravi|ரவி|रवि|ravii)$/.test(e.customerName)).reduce((a, e) => a + Number(e.amount), 0);
    const shown = await p.$$eval("#kadanList .card .amt", (a) => a.map((x) => x.textContent));
    assert(shown.some((t) => t.replace(/[^0-9]/g, "") === String(sumRavi)), "v15: Ravi's card adds all four spellings: ₹" + sumRavi + " in " + shown.join(","));
    assert(await p.evaluate(() => /Same person/.test(document.getElementById("kadanList").textContent)), "v15: the card says which other spellings were joined");
    // receiving payment under another spelling lands on the same person
    await p.evaluate(() => { document.querySelector('#kadanList [data-paid="Ravi"]').click(); });
    await p.waitForSelector("#payAmt");
    await p.evaluate(() => { document.getElementById("payAmt").value = "10"; });
    await p.evaluate(() => { const b = [...document.querySelectorAll("#dlgActions button")].find((x) => x.classList.contains("ok")); b.click(); });
    await sleep(250);
    const st1 = await settings(p);
    assert((st1.kadanPay || []).length === 1 && st1.kadanPay[0].name === "Ravi", "v15: payment is kept under the display name");
    // Today: by-person card shows one Ravi row
    await tab(p, "today");
    await sleep(200);
    const prow = await p.$$eval("#personCard .person-row .pn", (a) => a.map((x) => x.textContent));
    assert(prow.filter((t) => /Ravi/.test(t)).length === 1, "v15: Today's by-person list has one Ravi row (" + prow.join(" | ") + ")");
    // tapping the row filters ALL spellings
    await p.evaluate(() => document.querySelector("#personCard .person-row").click());
    await sleep(200);
    assert((await p.$$eval("#entryList .row, #entryList article", (a) => a.length)) === 4 || (await p.$$eval("#entryList > *", (a) => a.length)) >= 4, "v15: tapping the person shows entries written in every spelling");
    await p.evaluate(() => { const c = document.getElementById("clearFilter"); if (c) c.click(); });

    // a new typed spelling is saved under the known name
    await quickAdd(p, "10 tea kadan RAVEE");
    es = await entries(p);
    assert(es.length === 6 && es[5].customerName === "Ravi" && es.filter((e) => /^ravee$/i.test(e.customerName)).length === 0, "v15: 'RAVEE' typed → saved as the known 'Ravi': " + es.map((e) => e.customerName).join(","));

    // staff: same person not added twice, and a voice payment in another script goes to the same staff account
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.evaluate(() => document.getElementById("closeSettings").click());
    await tab(p, "shop");
    await sleep(150);
    await p.evaluate(() => { const b = [...document.querySelectorAll("#shopTabs button, .shop-tabs button, [data-shopsec]")].find((x) => /staff/i.test(x.getAttribute("data-shopsec") || x.textContent)); if (b) b.click(); });
    await sleep(200);
    await click(p, "#btnAddStaff");
    await p.evaluate(() => { document.getElementById("staffName").value = "Suresh"; document.getElementById("staffDaily").value = "500"; document.getElementById("staffForm").requestSubmit(); });
    await sleep(250);
    await click(p, "#btnAddStaff");
    await p.evaluate(() => { document.getElementById("staffName").value = "சுரேஷ்"; document.getElementById("staffForm").requestSubmit(); });
    await sleep(250);
    assert(/already/i.test(await p.$eval("#staffFormError", (e) => e.textContent)), "v15: the same person (Suresh / சுரேஷ்) can't be added twice as staff");
    assert((await settings(p)).staff.length === 1, "v15: one staff card");
    await p.evaluate(() => { document.getElementById("staffFormCancel").click(); });
    await tab(p, "today");
    await quickAdd(p, "சுரேஷ்க்கு 300 கொடுத்தேன்");
    const st2 = await settings(p);
    assert((st2.wages || []).length === 1 && st2.wages[0].staffId === st2.staff[0].id, "v15: wage given to 'சுரேஷ்' lands on the staff member 'Suresh'");
    assert(st2.staff.length === 1, "v15: still one staff card after the voice payment");

    // the pure logic agrees with the screen
    const L = await p.evaluate(() => { const K = window.KadaiLogic; return ["Ravi", "ரவி", "रवि", "Ravii", "RAVEE"].map((n) => K.nameKey(n)); });
    assert(new Set(L).size === 1, "v15: nameKey joins five spellings: " + L.join(","));
    await p.close();
    await bctx.close();
  }

  /* ================= 2. hand merge tool (Settings → People), unmerge, suggestion ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "ta");
    await quickAdd(p, "50 tea kadan Priya");
    await quickAdd(p, "30 tea kadan பிரியா");
    await quickAdd(p, "60 tea kadan Kumar");
    await tab(p, "kadan");
    await sleep(200);
    assert((await cards(p)).length === 3, "v15: Priya / பிரியா are not joined automatically (Tamil adds a vowel) — 3 cards: " + (await cards(p)).join("|"));
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.waitForSelector("#settings:not([hidden])");
    await p.evaluate(() => document.getElementById("peopleSet").scrollIntoView({ block: "start" }));
    await sleep(150);
    const sug = await p.$$eval("#peopleSuggest .sug-row", (a) => a.map((x) => x.textContent));
    assert(sug.length === 1 && /Priya/.test(sug[0]) && /பிரியா/.test(sug[0]), "v15: Settings suggests Priya = பிரியா (" + sug.join("|") + ")");
    assert((await p.$$eval("#mergeKeep option", (a) => a.length)) === 4, "v15: the two pickers list every person");
    await p.screenshot({ path: path.join(root, "shot-v15-people-merge.png") });
    // choose by hand with the pickers (same effect as the suggestion)
    await p.evaluate(() => {
      const keys = [...document.querySelectorAll("#mergeKeep option")].map((o) => [o.value, o.textContent]);
      const a = keys.find((k) => /Priya/.test(k[1])), b = keys.find((k) => /பிரியா/.test(k[1]));
      document.getElementById("mergeKeep").value = a[0]; document.getElementById("mergeInto").value = b[0];
    });
    await click(p, "#btnMergePeople");
    await p.waitForSelector("#dlg:not([hidden])");
    assert(/Nothing is deleted|அழியாது/.test(await p.$eval("#dlgBody", (e) => e.textContent)), "v15: the merge dialog says nothing is deleted");
    await p.screenshot({ path: path.join(root, "shot-v15-people-merge-dialog.png") });
    await p.evaluate(() => { [...document.querySelectorAll("#dlgActions button")].find((b) => b.classList.contains("ok")).click(); });
    await sleep(300);
    let st = await settings(p);
    assert(st.peopleMerges.length === 1 && st.peopleMerges[0].intoName === "Priya" && st.peopleMerges[0].fromName === "பிரியா", "v15: the merge is stored as a record (not by rewriting names)");
    let es = await entries(p);
    assert(es.filter((e) => e.customerName === "பிரியா").length === 1 && es.filter((e) => e.customerName === "Priya").length === 1, "v15: entries still carry the names as typed (non-destructive)");
    assert((await p.$$eval("#mergeList [data-unmerge]", (a) => a.length)) === 1 && (await p.$$eval("#peopleSuggest .sug-row", (a) => a.length)) === 0, "v15: merged list shows an Unmerge button; the suggestion is gone");
    await p.evaluate(() => document.getElementById("mergeList").scrollIntoView({ block: "center" }));
    await p.screenshot({ path: path.join(root, "shot-v15-people-merged.png") });
    await p.evaluate(() => document.getElementById("closeSettings").click());
    await tab(p, "kadan");
    await sleep(200);
    const after = await cards(p);
    assert(after.length === 2 && after.indexOf("Priya") !== -1, "v15: after the merge the credit book has 2 people: " + after.join("|"));
    assert(await p.evaluate(() => /80/.test(document.querySelector('#kadanList [data-paid="Priya"]').closest(".card").querySelector(".amt").textContent)), "v15: Priya owes 50+30 = ₹80 together");
    // audit log records it
    st = await settings(p);
    assert((st.auditLog || []).some((r) => r.action === "merge-people"), "v15: the merge is in the edit log");
    // unmerge
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.evaluate(() => document.querySelector("[data-unmerge]").click());
    await sleep(300);
    await p.evaluate(() => document.getElementById("closeSettings").click());
    await tab(p, "kadan");
    await sleep(200);
    assert((await cards(p)).length === 3, "v15: Unmerge brings the two people back (3 cards)");
    st = await settings(p);
    assert(st.peopleMerges.length === 0 && (st.auditLog || []).some((r) => r.action === "unmerge-people"), "v15: unmerge removes the record and is logged");
    // 'not the same' is remembered
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.evaluate(() => document.querySelector("[data-sugno]").click());
    await sleep(200);
    assert((await p.$$eval("#peopleSuggest .sug-row", (a) => a.length)) === 0 && (await settings(p)).peopleNotSame.length === 1, "v15: 'Not same' hides the suggestion for good");
    // PIN: with a PIN set and no session the merge asks for it
    const need = await p.evaluate(() => { const K = window.KadaiLogic; return [K.pinRequiredFor({ pin: null }, "merge-people", {}), K.pinRequiredFor({ pin: { salt: "x", hash: "y" } }, "merge-people", {})]; });
    assert(need[0] === false && need[1] === true, "v15: merge/unmerge need the PIN when a PIN is set: " + need.join());
    await p.close();
    await bctx.close();
  }

  /* ================= 3. unknown item → Varavu / Selavu ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "ta");
    await quickAdd(p, "banana 50");
    assert(await visible(p, "#kindCard"), "v15: 'banana 50' (not on the menu, no podu / kazhi) asks Varavu / Selavu");
    assert((await entries(p)).length === 0, "v15: ...and is NOT silently saved as income");
    const rowTxt = await p.$eval("#kindRows", (e) => e.textContent);
    assert(/banana/.test(rowTxt) && /Varavu/.test(rowTxt) && /Selavu/.test(rowTxt), "v15: the prompt shows the item and both choices: " + rowTxt.replace(/\s+/g, " "));
    const sz = await p.$$eval("#kindRows [data-kind]", (a) => a.map((b) => Math.round(b.getBoundingClientRect().height)));
    assert(sz.length === 2 && sz.every((h) => h >= 52), "v15: the two choice buttons are big (" + sz.join(",") + "px)");
    await p.evaluate(() => document.getElementById("kindCard").scrollIntoView({ block: "center" }));
    await p.screenshot({ path: path.join(root, "shot-v15-unknown-item.png") });
    await click(p, '#kindRows [data-kind="expense"]');
    await sleep(250);
    let es = await entries(p);
    assert(es.length === 1 && es[0].type === "expense" && es[0].amount === 50 && /banana/i.test(es[0].item), "v15: Selavu → saved as an expense of ₹50");
    assert(!(await visible(p, "#kindCard")), "v15: the prompt closes after the answer");
    let st = await settings(p);
    assert(st.itemKinds && st.itemKinds.banana && st.itemKinds.banana.kind === "expense", "v15: the answer is remembered for 'banana'");
    await hideToast(p);
    await quickAdd(p, "banana 30");
    es = await entries(p);
    assert(!(await visible(p, "#kindCard")) && es.length === 2 && es.every((e) => e.type === "expense"), "v15: next time 'banana 30' is saved as an expense without asking");
    // podu / kazhi are authoritative
    await quickAdd(p, "apple 40 podu");
    await quickAdd(p, "apple 20 kazhi");
    es = await entries(p);
    assert(!(await visible(p, "#kindCard")) && es.length === 4, "v15: 'podu' / 'kazhi' present → no prompt");
    assert(es.some((e) => /apple/i.test(e.item) && e.type === "income" && e.amount === 40) && es.some((e) => /apple/i.test(e.item) && e.type === "expense" && e.amount === 20), "v15: podu = income, kazhi = expense");
    assert(!(await settings(p)).itemKinds.apple, "v15: an explicit word does not write to the memory");
    // memory never overrides an explicit word
    await quickAdd(p, "banana 15 podu");
    es = await entries(p);
    assert(es.some((e) => /banana/i.test(e.item) && e.amount === 15 && e.type === "income"), "v15: remembered Selavu does not beat an explicit 'podu'");
    // known items never prompt
    await quickAdd(p, "3 tea");
    await quickAdd(p, "tomato 40");
    assert(!(await visible(p, "#kindCard")), "v15: menu / known expense words never prompt");
    // multi-entry: known ones are saved at once, each unknown asked separately
    const before = (await entries(p)).length;
    await quickAdd(p, "5 idli, mango 50, guava 30");
    es = await entries(p);
    assert(es.length === before + 1 && /இட்லி|idli/i.test(es[es.length - 1].item), "v15: the known idli is saved immediately");
    const rows = await p.$$eval("#kindRows .kind-row", (a) => a.map((x) => x.querySelector(".kind-it").textContent.replace(/\s+/g, " ").trim()));
    assert(rows.length === 2 && /mango/.test(rows[0]) && /guava/.test(rows[1]), "v15: one row per unknown item, not blocking the idli: " + rows.join(" | "));
    await p.evaluate(() => document.getElementById("kindCard").scrollIntoView({ block: "center" }));
    await p.screenshot({ path: path.join(root, "shot-v15-unknown-multi.png") });
    await click(p, '#kindRows [data-kind="income"]'); // mango → income (remembered)
    await sleep(250);
    es = await entries(p);
    assert(es.length === before + 2 && es.some((e) => /mango/i.test(e.item) && e.type === "income"), "v15: answering the first row saves only mango");
    assert((await p.$$eval("#kindRows .kind-row", (a) => a.length)) === 1 && await visible(p, "#kindCard"), "v15: guava is still waiting");
    await p.evaluate(() => { document.getElementById("kindRemember").checked = false; });
    await click(p, '#kindRows [data-kind="expense"]');
    await sleep(250);
    st = await settings(p);
    assert(es.length + 1 === (await entries(p)).length && !st.itemKinds.guava && st.itemKinds.mango.kind === "income", "v15: 'remember' unticked → guava saved but not remembered");
    await hideToast(p);
    await p.evaluate(() => { document.getElementById("kindRemember").checked = true; });
    await quickAdd(p, "guava 20");
    assert(await visible(p, "#kindCard"), "v15: guava asks again");
    // skip
    const n0 = (await entries(p)).length;
    await click(p, "#kindRows [data-kskip]");
    await sleep(150);
    assert(!(await visible(p, "#kindCard")) && (await entries(p)).length === n0, "v15: ✕ skips without saving");
    // two unknown rows of the same word are answered together
    await quickAdd(p, "papaya 10, papaya 20");
    assert((await p.$$eval("#kindRows .kind-row", (a) => a.length)) === 2, "v15: two papaya rows");
    await click(p, '#kindRows [data-kind="income"]');
    await sleep(250);
    assert(!(await visible(p, "#kindCard")) && (await entries(p)).length === n0 + 2, "v15: remembered answer settles every pending row of the same word");
    // forget in Settings
    await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
    await p.evaluate(() => document.getElementById("kindMemList").scrollIntoView({ block: "center" }));
    const mem = await p.$$eval("#kindMemList .kmem", (a) => a.length);
    assert(mem >= 3, "v15: Settings lists the remembered items (" + mem + ")");
    await p.evaluate(() => [...document.querySelectorAll("#kindMemList [data-kforget]")].find((b) => /papaya/.test(b.closest(".kmem").textContent)).click());
    await sleep(150);
    assert(!(await settings(p)).itemKinds.papaya, "v15: Forget removes the memory");
    await p.evaluate(() => document.getElementById("closeSettings").click());
    await quickAdd(p, "papaya 5");
    assert(await visible(p, "#kindCard"), "v15: a forgotten item asks again");
    // credit is always income: no prompt
    await p.evaluate(() => document.getElementById("kindClose").click());
    await quickAdd(p, "30 samosa kadan Anand");
    assert(!(await visible(p, "#kindCard")), "v15: a credit (kadan) sale is income — no prompt");
    // English UI + Hindi UI render the prompt without Tamil
    for (const lang of ["hi", "mr"]) {
      await p.evaluate((l) => { const s = JSON.parse(localStorage.getItem("kadai-tracker-settings-v3")); s.lang = l; localStorage.setItem("kadai-tracker-settings-v3", JSON.stringify(s)); }, lang);
      await p.goto(url, { waitUntil: "networkidle0" });
      await quickAdd(p, "chikoo 25");
      const tx = await p.$eval("#kindCard", (e) => e.textContent);
      assert(/chikoo/.test(tx) && !/[\u0B80-\u0BFF]/.test(tx.replace(/Varavu|Selavu/g, "")) && /[\u0900-\u097F]/.test(tx), "v15: prompt in " + lang + " has no Tamil: " + tx.replace(/\s+/g, " "));
      await p.evaluate(() => document.getElementById("kindClose").click());
    }
    await p.close();
    await bctx.close();
  }

  /* ================= 4. old data untouched; backups carry merges and memories ================= */
  {
    const bctx = await newCtx();
    const p = await newPage(bctx);
    await fresh(p, "en");
    await p.evaluate(() => {
      const e = [{ id: "a1", type: "income", date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), item: "டீ", qty: null, unit: "", unitPrice: null, amount: 100, vehicleNo: "", note: "", payMode: "credit", customerName: "ரவி", createdAt: "2026-01-01T00:00:00.000Z" }];
      localStorage.setItem("kadai-tracker-v3", JSON.stringify({ entries: e }));
    });
    await p.goto(url, { waitUntil: "networkidle0" });
    const es = await entries(p);
    assert(es.length === 1 && es[0].customerName === "ரவி", "v15: existing data is untouched by the upgrade");
    const st = await settings(p);
    assert(Array.isArray(st.peopleMerges) && st.peopleMerges.length === 0 && st.itemKinds && typeof st.itemKinds === "object", "v15: settings are migrated with empty merges / memories");
    await p.close();
    await bctx.close();
  }

  /* ================= 5. contrast: the prompt, the People tool and the merge dialog in dark / colour themes, all 4 languages ================= */
  {
    const scanFn = fs.readFileSync(path.join(__dirname, "contrast-fn.js"), "utf8");
    const scan = (page, root_, min) => page.evaluate(scanFn + "(" + JSON.stringify(root_ || "body") + "," + (min || 4.5) + ")");
    for (const [mode, accent, lang, min] of [["dark", "brown", "ta", 4.5], ["dark", "blue", "en", 4.5], ["dark", "maroon", "hi", 4.5], ["dark", "green", "mr", 4.5], ["light", "maroon", "en", 2.7], ["light", "brown", "ta", 2.7]]) {
      const bctx = await newCtx();
      const p = await newPage(bctx);
      await fresh(p, lang);
      await p.evaluate((m, a) => {
        localStorage.setItem("kadai-theme-v1", JSON.stringify({ mode: m, accent: a, mig: 1 }));
        const day = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const mk = (i, name, amt) => ({ id: "c" + i, type: "income", date: day, item: "டீ", qty: null, unit: "", unitPrice: null, amount: amt, vehicleNo: "", note: "", payMode: "credit", customerName: name, createdAt: "2026-02-0" + i + "T10:00:00.000Z" });
        localStorage.setItem("kadai-tracker-v3", JSON.stringify([mk(1, "Priya", 50), mk(2, "பிரியா", 30), mk(3, "Ravi", 20), mk(4, "रवि", 20)]));
      }, mode, accent);
      await p.goto(url, { waitUntil: "networkidle0" });
      await quickAdd(p, "chikoo 25, mango 40");
      let bad = await scan(p, "#kindCard", min);
      assert(bad.length === 0, "v15 contrast " + mode + "." + accent + "/" + lang + " prompt (≥" + min + "): " + JSON.stringify(bad.slice(0, 3)));
      if (mode === "dark" && accent === "brown" && lang === "ta") {
        await p.evaluate(() => document.getElementById("kindCard").scrollIntoView({ block: "center" }));
        await p.screenshot({ path: path.join(root, "shot-v15-unknown-item-dark.png") });
      }
      await click(p, "#btnSettings"); await p.evaluate(() => document.querySelectorAll("details.set-group").forEach((d) => { d.open = true; }));
      await p.evaluate(() => document.getElementById("peopleSet").scrollIntoView({ block: "start" }));
      await sleep(150);
      bad = await scan(p, "#settings", min);
      assert(bad.length === 0, "v15 contrast " + mode + "." + accent + "/" + lang + " People tool (≥" + min + "): " + JSON.stringify(bad.slice(0, 3)));
      await p.evaluate(() => document.querySelector("#peopleSuggest [data-sugmerge]").click());
      await p.waitForSelector("#dlg:not([hidden])");
      bad = await scan(p, "#dlg", min);
      assert(bad.length === 0, "v15 contrast " + mode + "." + accent + "/" + lang + " merge dialog (≥" + min + "): " + JSON.stringify(bad.slice(0, 3)));
      if (mode === "dark" && accent === "blue") await p.screenshot({ path: path.join(root, "shot-v15-people-merge-dialog-dark.png") });
      await p.close();
      await bctx.close();
    }
  }
  assert(errs.length === 0, "v15: no page errors: " + errs.join(" | "));
  console.log("v15 UI checks passed");
};
