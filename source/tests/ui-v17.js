"use strict";
/* v17 browser checks: Raja's real-phone sentences (voice + typed), compact toast, long-sentence guard, 2-way kadan,
   GPay-style timeline, person ledger (Gave / Got / I owe / Reminder / WhatsApp), Today due strip, 360px layout, contrast.
   Called from ui-smoke.js:  await require("./ui-v17").run(ctx) */
const path = require("path");
const fs = require("fs");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root, SHOTS } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const SENT1 = "அதுல ரவிக்கு கொடுத்து இருக்கேன் வேற ரமேஷ்க்கு கொடுத்து இருக்கேன் வேற சுரேஷ்க்கு கொடுத்து இருக்கேன்";
  const SENT2 = "ரவிக்கு 100 கொடுத்து இருக்கேன் வேற ரமேஷ்க்கு 2000 கொடுத்து இருக்கேன் வேற சுரேஷ்க்கு 50 கொடுத்து இருக்கேன்";
  const SENT3 = "இன்னைக்கு சம்பளம் வந்து இருக்காங்க காசு வந்து இருக்கு 100";

  async function newPage(lang, width) {
    const page = await browser.newPage();
    await page.setViewport({ width: width || 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errs.push(e.message));
    await page.evaluateOnNewDocument(() => {
      window.__phrase = "";
      class FakeSR {
        constructor() { this.lang = ""; this.maxAlternatives = 1; }
        start() {
          const self = this;
          setTimeout(() => {
            self.onstart && self.onstart();
            self.onaudiostart && self.onaudiostart();
            setTimeout(() => {
              self.onsoundstart && self.onsoundstart();
              self.onspeechstart && self.onspeechstart();
              const fin = [{ transcript: window.__phrase, confidence: 0.9 }];
              fin.isFinal = true;
              self.onresult && self.onresult({ resultIndex: 0, results: [fin] });
            }, 100);
          }, 50);
        }
        stop() { setTimeout(() => this.onend && this.onend(), 10); }
        abort() { this.stop(); }
      }
      window.SpeechRecognition = FakeSR;
      window.webkitSpeechRecognition = FakeSR;
    });
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.evaluate(() => localStorage.clear());
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.waitForSelector("#langFirst:not([hidden])");
    await page.evaluate((l) => document.querySelector('[data-firstlang="' + l + '"]').click(), lang || "ta");
    await page.waitForFunction(() => document.getElementById("langFirst").hidden);
    await page.evaluate(() => { const w = document.getElementById("shopFirst"); if (w && !w.hidden) document.getElementById("wizSkip").click(); }); // v18: skip the shop wizard
    return page;
  }
  const entries = (page) => page.evaluate(() => { const d = JSON.parse(localStorage.getItem("kadai-tracker-v3") || "[]"); return (Array.isArray(d) ? d : d.entries || []).filter((e) => !e.deleted); });
  const settings = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("kadai-tracker-settings-v3") || "{}"));
  const hideToast = (page) => page.evaluate(() => { document.getElementById("toast").classList.remove("show"); document.getElementById("toastMsg").innerHTML = ""; });
  const speak = async (page, phrase) => {
    await hideToast(page);
    await page.evaluate((p) => { window.__phrase = p; document.getElementById("micBig").click(); }, phrase);
  };
  const typed = async (page, text) => {
    await hideToast(page);
    await page.evaluate((t) => { const q = document.getElementById("quickEntry"); q.value = t; q.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); }, text);
    await sleep(350);
  };
  const click = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error("missing " + s); e.click(); }, sel);
  const noOverflow = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  const reviewShown = (page) => page.evaluate(() => { const c = document.getElementById("voiceReview"); return !!c && !c.hidden; });
  const goKadan = async (page, view) => {
    await click(page, "#navKadan");
    await sleep(150);
    if (view) await click(page, '[data-kview="' + view + '"]');
    await sleep(200);
  };
  const openPerson = async (page, name) => {
    await page.evaluate((n) => { const b = [...document.querySelectorAll("[data-person]")].find((x) => x.dataset.person === n && x.getClientRects().length); if (!b) throw new Error("no person " + n); b.click(); }, name);
    await sleep(250);
  };
  const dlgFill = (page, id, v) => page.evaluate((i, v) => { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); }, id, v);
  const scanFn = fs.readFileSync(path.join(__dirname, "contrast-fn.js"), "utf8");

  /* ===== 1. Raja's exact sentences by voice ===== */
  {
    const p = await newPage("ta");
    await speak(p, SENT2);
    await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; });
    const rs = await p.$$eval("#vrRows .vr-row", (a) => a.map((r) => ({ amt: r.querySelector(".vr-amt").value, name: r.querySelector(".vr-name").value, inc: r.querySelector(".vr-type").classList.contains("inc") })));
    assert(rs.length === 3, "v17 voice: three lines for 'வேற'-separated sentence: " + JSON.stringify(rs));
    assert(rs.map((r) => r.amt).join() === "100,2000,50" && rs.map((r) => r.name).join() === "ரவி,ரமேஷ்,சுரேஷ்" && rs.every((r) => !r.inc), "v17 voice: ரவி 100 / ரமேஷ் 2000 / சுரேஷ் 50, all given out: " + JSON.stringify(rs));
    await click(p, "#vrSaveAll");
    await sleep(400);
    const es = await entries(p);
    assert(es.length === 3 && es.every((e) => e.type === "expense" && (e.qty == null || e.qty === "")), "v17 voice: 3 entries saved, none with a quantity (no '× 100 ₹2,000')");
    const toast = await p.$eval("#toastMsg", (e) => e.innerText);
    assert(!/×\s*100/.test(toast), "v17 voice: the toast has no '× 100': " + toast);
    await hideToast(p);

    // sentence 3 → one clean income ₹100
    await speak(p, SENT3);
    await p.waitForFunction(() => { try { const d = JSON.parse(localStorage.getItem("kadai-tracker-v3") || "[]"); return (Array.isArray(d) ? d : d.entries || []).filter((e) => e.type === "income").length > 0; } catch (e) { return false; } }, { timeout: 12000 });
    await sleep(300);
    assert(!(await reviewShown(p)) && !(await p.$eval("#kindCard", (c) => !c.hidden).catch(() => false)), "v17 voice: 'காசு வந்து இருக்கு 100' needs no question or review");
    const es3 = await entries(p);
    const inc = es3.filter((e) => e.type === "income");
    assert(inc.length === 1 && Number(inc[0].amount) === 100 && !inc[0].qty, "v17 voice: ₹100 income saved (qty empty): " + JSON.stringify(inc.map((e) => [e.item, e.amount, e.qty])));
    assert(inc[0].item === "சம்பளம்", "v17 voice: item is 'சம்பளம்', not the sentence: " + inc[0].item);
    const m3 = (await settings(p)).itemKinds || {};
    assert(Object.keys(m3).every((k) => k.split(" ").length <= 3), "v17 voice: no sentence was remembered as an item");
    // toast stays compact
    const th = await p.evaluate(() => { const t = document.getElementById("toast"); return Math.round(t.getBoundingClientRect().height); });
    assert(th > 0 && th <= 140, "v17 toast: compact (" + th + "px tall)");
    await p.close();
  }
  {
    // sentence 1 (no amounts): nothing is saved blindly
    const p = await newPage("ta");
    await speak(p, SENT1);
    await sleep(6500);
    const es = await entries(p);
    assert(es.length === 0, "v17 voice: names without amounts → nothing saved blindly");
    assert((await settings(p)).itemKinds === undefined || Object.keys((await settings(p)).itemKinds || {}).length === 0, "v17 voice: nothing remembered from the sentence");
    const sheetText = await p.evaluate(() => { const e = [...document.querySelectorAll(".sheet, .modal, [role=dialog], #nuCard")].filter((x) => x.getClientRects().length); return e.map((x) => x.innerText).join(" "); });
    assert(/No amount found|தொகை புரியவில்லை|Didn't get it|புரியல/.test(sheetText), "v17 voice: (v19.4: the friendly 'didn't get it, say again' card replaces the confirm sheet) no amount was found: " + sheetText.slice(0, 120));
    const bad = await noOverflow(p);
    assert(bad.sw <= bad.cw, "v17 voice: no sideways overflow at 360px (" + bad.sw + ">" + bad.cw + ")");
    await p.close();
  }

  /* ===== 2. a long sentence is never remembered as an item; the toast stays compact ===== */
  {
    const p = await newPage("ta");
    await typed(p, "இன்னைக்கு நல்ல வியாபாரம் ஆச்சு ரொம்ப சந்தோஷம் 100");
    await sleep(300);
    const card = await p.evaluate(() => {
      const c = document.getElementById("kindCard");
      if (!c || c.hidden) return null;
      const r = document.getElementById("kindRemember");
      const lab = r && r.closest("label");
      return { remVisible: !!(lab && lab.getClientRects().length), remChecked: !!(r && r.checked), text: c.innerText.slice(0, 200) };
    });
    const es = await entries(p);
    if (card) {
      assert(!card.remVisible && !card.remChecked, "v17 long sentence: 'Remember this item' is hidden and unchecked: " + JSON.stringify(card));
      assert(card.text.length < 260, "v17 long sentence: the card does not echo the whole sentence");
    } else assert(es.length === 1 && es[0].item.length <= 25, "v17 long sentence: saved with a short item name");
    assert((await settings(p)).itemKinds === undefined || Object.keys((await settings(p)).itemKinds || {}).length === 0, "v17 long sentence: nothing remembered");
    // long text in the toast
    await p.evaluate(() => document.querySelector("#kindCard [data-kind='income'], #kindCard .kc-inc") && document.querySelector("#kindCard [data-kind='income'], #kindCard .kc-inc").click());
    await sleep(200);
    await typed(p, "ரவிசந்திரன் வெங்கடேசன் ஸ்டோர்ஸ் ரொம்ப நீளமான ஒரு பெயர் கொண்ட வாடிக்கையாளர் 2500 கடன்");
    await sleep(300);
    const th = await p.evaluate(() => { const t = document.getElementById("toast"); return { h: Math.round(t.getBoundingClientRect().height), n: document.getElementById("toastMsg").innerText.length }; });
    assert(th.h <= 150, "v17 toast: a long name does not cover the screen (" + th.h + "px)");
    await p.close();
  }

  /* ===== 3. 2-way kadan, timeline, person ledger, reminders (360px) ===== */
  const p = await newPage("ta");
  await typed(p, "ரவி 2000 கடன்");
  await typed(p, "சுரேஷுக்கு 500 கொடுக்கணும்");
  await typed(p, "கர்ணனுக்கு 5000 கொடுத்தேன்");
  await typed(p, "மணி எனக்கு 300 கொடுத்தார்");
  {
    const s = await settings(p);
    assert((s.owes || []).length === 1 && s.owes[0].name === "சுரேஷ்" && Number(s.owes[0].amount) === 500, "v17 voice/typed: 'சுரேஷுக்கு 500 கொடுக்கணும்' is a payable, not an expense: " + JSON.stringify(s.owes));
    const es = await entries(p);
    assert(!es.some((e) => Number(e.amount) === 500), "v17 payable adds no cash movement today");
    await goKadan(p);
    const tiles = await p.evaluate(() => ({ rec: document.getElementById("twRec") && document.getElementById("twRec").innerText, pay: document.getElementById("twPay") && document.getElementById("twPay").innerText }));
    assert(/7,000/.test(tiles.rec), "v17 2-way: 'அவர்கள் தரணும்' total shows: " + tiles.rec);
    assert(/800/.test(tiles.pay), "v17 2-way: 'நான் கொடுக்கணும்' total shows: " + tiles.pay);
    const both = await p.evaluate(() => { const a = document.getElementById("twRecTile").getBoundingClientRect(), b = document.getElementById("twPayTile").getBoundingClientRect(); return { aw: a.width, bw: b.width, ah: a.height, top: a.top }; });
    assert(both.aw >= 120 && both.bw >= 120 && both.ah >= 56, "v17 2-way: two big tiles side by side at 360px");
    assert(/Credit book|கடன் புத்தகம்/.test(await p.$eval("#twViews", (e) => e.innerText)) && /People|மக்கள்/.test(await p.$eval("#twViews", (e) => e.innerText)) && /Timeline|பரிவர்த்தனை/.test(await p.$eval("#twViews", (e) => e.innerText)), "v17 2-way: Book / People / Timeline switch");
    const kv = await p.evaluate(() => document.getElementById("kadanBookWrap") && !document.getElementById("kadanBookWrap").hidden);
    assert(kv, "v17 2-way: the old credit book is still the default view");

    // ---- timeline
    await click(p, '[data-kview="timeline"]');
    await sleep(250);
    const rows = await p.$$eval("#timelineView .tl-row", (a) => a.map((r) => ({ name: r.querySelector("strong").innerText, amt: r.querySelector(".tl-amt").innerText, cls: r.querySelector(".tl-amt").className, col: getComputedStyle(r.querySelector(".tl-amt")).color, av: !!r.querySelector(".av"), badge: r.querySelector(".tl-main span") ? r.querySelector(".tl-main span").innerText : "", sub: r.querySelector("small").innerText })));
    assert(rows.length === 4, "v17 timeline: 4 rows (" + rows.length + ")");
    assert(rows.every((r) => r.av && /\d\d:\d\d/.test(r.sub)), "v17 timeline: each row has an avatar and a time");
    assert((await p.$$eval("#timelineView .tl-day", (a) => a.length)) >= 1, "v17 timeline: a date header");
    const mani = rows.find((r) => r.name === "மணி");
    assert(mani && /^\+/.test(mani.amt.trim()) && /got/.test(mani.cls) && !/gave/.test(mani.cls), "v17 timeline: money received is '+₹' (green): " + JSON.stringify(mani));
    const kar = rows.find((r) => r.name === "கர்ணன்");
    assert(kar && /^[-−–]/.test(kar.amt.trim()) && /gave/.test(kar.cls), "v17 timeline: money given is '-₹' (red): " + JSON.stringify(kar));
    const rgb = (c) => c.match(/\d+/g).map(Number);
    const gc = rgb(mani.col), rc = rgb(kar.col);
    assert(gc[1] > gc[0] && gc[1] > gc[2], "v17 timeline: received amount is green: " + mani.col);
    assert(rc[0] > rc[1] && rc[0] > rc[2], "v17 timeline: given amount is red: " + kar.col);
    assert(/Cash|UPI|ரொக்கம்|கடன்|Credit/i.test(rows.map((r) => r.badge).join(" ")), "v17 timeline: Cash / UPI / Credit badge on rows");
    const ov = await noOverflow(p);
    assert(ov.sw <= ov.cw, "v17 timeline: no overflow at 360px");
    if (SHOTS) {
      await hideToast(p);
      await p.evaluate(() => { document.getElementById("sysBanners").style.display = "none"; document.getElementById("twoWay").scrollIntoView({ block: "start" }); window.scrollBy(0, -70); });
      await sleep(300);
      await p.screenshot({ path: path.join(root, "shot-v17-gpay-history.png") });
      await p.evaluate(() => { document.getElementById("sysBanners").style.display = ""; });
    }
    // ---- filter pills
    await click(p, '#twPills [data-kfilter="i-owe"]');
    await sleep(200);
    const n1 = await p.$$eval("#timelineView .tl-row", (a) => a.map((r) => r.querySelector("strong").innerText));
    assert(n1.length >= 1 && n1.every((n) => ["சுரேஷ்", "மணி"].indexOf(n) !== -1), "v17 filter 'I owe them': only people I owe: " + n1);
    await click(p, '#twPills [data-kfilter="owe-me"]');
    await sleep(200);
    const n2 = await p.$$eval("#timelineView .tl-row", (a) => a.map((r) => r.querySelector("strong").innerText));
    assert(n2.length >= 1 && n2.every((n) => ["ரவி", "கர்ணன்"].indexOf(n) !== -1), "v17 filter 'They owe me': " + n2);
    await click(p, '#twPills [data-kfilter="all"]');
    await sleep(150);

    // ---- people view and a person's ledger
    await click(p, '[data-kview="people"]');
    await sleep(250);
    const pp = await p.$$eval("#peopleView .pp-row", (a) => a.map((r) => r.innerText.replace(/\s+/g, " ")));
    assert(pp.length === 4, "v17 people: 4 people listed (" + pp.length + ")");
    await openPerson(p, "ரவி");
    const led = await p.evaluate(() => ({ shown: !document.getElementById("pledger").hidden, bal: document.getElementById("plBal").innerText, list: document.getElementById("plList").innerText, wa: document.getElementById("plWa") && document.getElementById("plWa").getAttribute("href"), name: document.getElementById("plName").innerText }));
    assert(led.shown && /ரவி/.test(led.name), "v17 ledger: opens for the person: " + led.name);
    assert(/அவர்கள் தர வேண்டும்/.test(led.bal) && /2,000/.test(led.bal), "v17 ledger: net balance 'அவர்கள் தர வேண்டும் ₹2,000': " + led.bal);
    assert(/2,000/.test(led.list), "v17 ledger: the transaction is listed");
    assert(led.wa && led.wa.indexOf("https://wa.me/") === 0 && /text=/.test(led.wa) && decodeURIComponent(led.wa).indexOf("ரவி") !== -1 && /2,000/.test(decodeURIComponent(led.wa)), "v17 ledger: WhatsApp link is a wa.me link with a prefilled Tamil message: " + led.wa);
    const btns = await p.$$eval("#pledger [data-plact], #plRemind, #plWa, #plGave, #plGot", (a) => a.filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height)));
    assert(btns.length >= 5 && btns.every((h) => h >= 44), "v17 ledger: big tap targets (" + btns.join(",") + ")");
    const ov2 = await noOverflow(p);
    assert(ov2.sw <= ov2.cw, "v17 ledger: no overflow at 360px");

    // Got (UPI) ₹500 → balance 1,500
    await click(p, "#plGot");
    await sleep(250);
    await dlgFill(p, "mvAmt", "500");
    await click(p, '[data-mvvia="upi"]');
    await dlgFill(p, "mvNote", "அரிசி");
    await click(p, "#mvSave");
    await sleep(350);
    const led2 = await p.evaluate(() => ({ bal: document.getElementById("plBal").innerText, list: document.getElementById("plList").innerText }));
    assert(/1,500/.test(led2.bal), "v17 ledger: after 'வந்தது' ₹500 the balance is ₹1,500: " + led2.bal);
    assert(/\+₹?\s?500|\+\s?₹500/.test(led2.list.replace(/\s/g, "")) || /500/.test(led2.list), "v17 ledger: the new row shows +₹500 with UPI: " + led2.list.replace(/\n/g, " | "));
    assert(/UPI/i.test(led2.list) && /அரிசி/.test(led2.list), "v17 ledger: UPI badge and the note");
    // Gave ₹300 → balance 1,800
    await click(p, "#plGave");
    await sleep(250);
    await dlgFill(p, "mvAmt", "300");
    await click(p, "#mvSave");
    await sleep(350);
    assert(/1,800/.test(await p.$eval("#plBal", (e) => e.innerText)), "v17 ledger: after 'கொடுத்தேன்' ₹300 the balance is ₹1,800");
    const es2 = await entries(p);
    assert(es2.some((e) => e.category === "paid-to" && Number(e.amount) === 300 && e.customerName === "ரவி"), "v17 ledger: 'Gave' is saved as money paid to the person");
    // I owe → flips direction for a payable person
    await click(p, "#plBack");
    await sleep(250);
    await openPerson(p, "சுரேஷ்");
    const sb = await p.$eval("#plBal", (e) => e.innerText);
    assert(/நான் கொடுக்க வேண்டும்/.test(sb) && /500/.test(sb), "v17 ledger: payable person shows 'நான் கொடுக்க வேண்டும் ₹500': " + sb);
    assert(!(await p.$eval("#plWa", (a) => a.getAttribute("href"))).includes("2,000"), "v17 ledger: WhatsApp text matches the direction");

    // ---- reminder: pick Today with a note, strip appears on Today
    await click(p, "#plBack");
    await sleep(250);
    await openPerson(p, "ரவி");
    await click(p, "#plRemind");
    await sleep(250);
    assert(await p.evaluate(() => !!document.querySelector('[data-remspec="today"]') && !!document.querySelector('[data-remspec="tomorrow"]') && !!document.getElementById("remDate") && !!document.getElementById("remNote")), "v17 reminder dialog: Today / Tomorrow / pick a date + note");
    await dlgFill(p, "remNote", "கடை வாடகை");
    await click(p, '[data-remspec="today"]');
    await click(p, "#remSave");
    await sleep(350);
    const s2 = await settings(p);
    assert((s2.reminders || []).length === 1 && s2.reminders[0].name === "ரவி" && s2.reminders[0].due === (await p.evaluate(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10))), "v17 reminder: saved for today: " + JSON.stringify(s2.reminders));
    assert(/⏰/.test(await p.$eval("#plRem", (e) => e.innerText)), "v17 ledger: the reminder is shown on the person");
    if (SHOTS) {
      await hideToast(p);
      await p.evaluate(() => document.getElementById("pledger").scrollTo && document.getElementById("pledger").scrollTo(0, 0));
      await sleep(250);
      await p.screenshot({ path: path.join(root, "shot-v17-person-ledger.png") });
    }
    // phone number → direct WhatsApp link
    await click(p, "#plPhone");
    await sleep(250);
    await dlgFill(p, "phoneIn", "98765 43210");
    await click(p, "#phoneSave");
    await sleep(300);
    assert((await p.$eval("#plWa", (a) => a.getAttribute("href"))).indexOf("https://wa.me/919876543210?text=") === 0, "v17 ledger: with a saved number the WhatsApp link goes straight to the contact");
    await click(p, "#plBack");
    await sleep(250);

    // ---- Today: Due Reminders strip
    await click(p, "#navToday");
    await sleep(300);
    await p.evaluate(() => window.scrollTo(0, 0));
    const strip = await p.evaluate(() => { const d = document.getElementById("dueStrip"); const r = d.getBoundingClientRect(); return { hidden: d.hidden, text: d.innerText, top: Math.round(r.top), h: Math.round(r.height), wa: d.querySelector(".ds-wa") && d.querySelector(".ds-wa").getAttribute("href"), done: !!d.querySelector(".ds-done"), x: !!d.querySelector(".ds-x") }; });
    assert(!strip.hidden && /ரவி/.test(strip.text) && /2,|1,|₹/.test(strip.text) && strip.done && strip.x, "v17 strip: Today shows ⏰ Due reminders with Done and ✕: " + strip.text.replace(/\n/g, " | "));
    assert(strip.top < 400 && strip.h < 200, "v17 strip: compact and near the top (" + strip.top + "px, " + strip.h + "px tall)");
    assert(strip.wa && strip.wa.indexOf("https://wa.me/919876543210") === 0, "v17 strip: 💬 WhatsApp is a 1-tap link");
    const ov3 = await noOverflow(p);
    assert(ov3.sw <= ov3.cw, "v17 strip: no overflow at 360px");
    if (SHOTS) {
      await hideToast(p);
      await p.evaluate(() => { document.getElementById("sysBanners").style.display = "none"; window.scrollTo(0, 0); });
      await sleep(250);
      await p.screenshot({ path: path.join(root, "shot-v17-reminders.png") });
      await p.evaluate(() => { document.getElementById("sysBanners").style.display = ""; });
    }
    // dismiss → hidden; reload → still hidden today? (hidden for the session) ; Done removes it
    await click(p, "[data-dsx]");
    await sleep(200);
    assert(await p.$eval("#dueStrip", (e) => e.hidden), "v17 strip: ✕ hides it");
    await p.reload({ waitUntil: "networkidle0" });
    await sleep(300);
    assert(!(await p.$eval("#dueStrip", (e) => e.hidden)), "v17 strip: comes back next time (still due)");
    await click(p, "[data-dsdone]");
    await sleep(300);
    assert(await p.$eval("#dueStrip", (e) => e.hidden), "v17 strip: ✓ Done clears it");
    const s3 = await settings(p);
    assert(s3.reminders[0].doneAt, "v17 strip: the reminder is marked done");
    // undo restores
    await click(p, "#toastUndo");
    await sleep(300);
    assert(!(await p.$eval("#dueStrip", (e) => e.hidden)), "v17 strip: Undo brings the reminder back");

    // ---- voice date hint: tomorrow → a reminder dated tomorrow (not due today)
    await hideToast(p);
    await typed(p, "குமாருக்கு 700 நாளைக்கு கொடுக்கணும்");
    const s4 = await settings(p);
    const kum = (s4.reminders || []).find((r) => r.name === "குமார்");
    const tom = await p.evaluate(() => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000 + 86400000); return d.toISOString().slice(0, 10); });
    assert(kum && kum.due === tom, "v17 voice date hint: 'நாளைக்கு' sets the reminder to tomorrow: " + JSON.stringify(kum));
    await typed(p, "Selvam 400 kadan tomorrow");
    const s5 = await settings(p);
    assert((s5.reminders || []).some((r) => r.name === "Selvam" && r.due === tom), "v17 voice date hint: 'tomorrow' (English) works too");
  }
  assert(errs.length === 0, "v17: no page errors: " + errs.join("; "));
  await p.close();

  /* ===== 4. Tamil / English / Hindi / Marathi labels, dark / light contrast, 360px overflow ===== */
  for (const [mode, accent, lang, min] of [["dark", "brown", "ta", 4.5], ["dark", "blue", "en", 4.5], ["dark", "maroon", "hi", 4.5], ["dark", "green", "mr", 4.5], ["light", "maroon", "en", 2.7], ["light", "brown", "ta", 2.7]]) {
    const q = await newPage(lang);
    await q.evaluate((m, a) => localStorage.setItem("kadai-theme-v1", JSON.stringify({ mode: m, accent: a, mig: 1 })), mode, accent);
    await q.goto(url, { waitUntil: "networkidle0" });
    await typed(q, "ரவி 2000 கடன்");
    await typed(q, "சுரேஷுக்கு 500 கொடுக்கணும்");
    await typed(q, "கர்ணனுக்கு 5000 கொடுத்தேன்");
    await q.evaluate(() => { document.getElementById("toast").classList.remove("show"); });
    // make a due reminder
    await goKadan(q, "people");
    await openPerson(q, "ரவி");
    await click(q, "#plRemind");
    await sleep(200);
    await click(q, '[data-remspec="today"]');
    await click(q, "#remSave");
    await sleep(300);
    await hideToast(q);
    const tag = mode + "." + accent + "/" + lang;
    let bad = await q.evaluate(scanFn + "(" + JSON.stringify("#pledger") + "," + min + ")");
    assert(bad.length === 0, "v17 contrast " + tag + " person ledger (≥" + min + "): " + JSON.stringify(bad.slice(0, 3)));
    let ov = await noOverflow(q);
    assert(ov.sw <= ov.cw, "v17 360px " + tag + " ledger: no overflow");
    await click(q, "#plBack");
    await sleep(200);
    bad = await q.evaluate(scanFn + "(" + JSON.stringify("#peopleView") + "," + min + ")");
    assert(bad.length === 0, "v17 contrast " + tag + " people list: " + JSON.stringify(bad.slice(0, 3)));
    bad = await q.evaluate(scanFn + "(" + JSON.stringify("#twoWay") + "," + min + ")");
    assert(bad.length === 0, "v17 contrast " + tag + " 2-way tiles: " + JSON.stringify(bad.slice(0, 3)));
    await click(q, '[data-kview="timeline"]');
    await sleep(200);
    bad = await q.evaluate(scanFn + "(" + JSON.stringify("#timelineView") + "," + min + ")");
    assert(bad.length === 0, "v17 contrast " + tag + " timeline: " + JSON.stringify(bad.slice(0, 3)));
    ov = await noOverflow(q);
    assert(ov.sw <= ov.cw, "v17 360px " + tag + " timeline: no overflow");
    if (SHOTS && mode === "dark" && accent === "brown") {
      await hideToast(q);
      await q.evaluate(() => { document.getElementById("sysBanners").style.display = "none"; document.getElementById("twoWay").scrollIntoView({ block: "start" }); window.scrollBy(0, -70); });
      await sleep(250);
      await q.screenshot({ path: path.join(root, "shot-v17-gpay-history-dark.png") });
    }
    await click(q, "#navToday");
    await sleep(300);
    bad = await q.evaluate(scanFn + "(" + JSON.stringify("#dueStrip") + "," + min + ")");
    assert(bad.length === 0, "v17 contrast " + tag + " due strip: " + JSON.stringify(bad.slice(0, 3)));
    ov = await noOverflow(q);
    assert(ov.sw <= ov.cw, "v17 360px " + tag + " Today with strip: no overflow");
    if (SHOTS && mode === "dark" && accent === "brown") {
      await hideToast(q);
      await q.evaluate(() => { document.getElementById("sysBanners").style.display = "none"; window.scrollTo(0, 0); });
      await sleep(250);
      await q.screenshot({ path: path.join(root, "shot-v17-reminders-dark.png") });
    }
    await q.close();
  }
  // narrower phone: 320px
  {
    const q = await newPage("ta", 320);
    await typed(q, "ரவி 2000 கடன்");
    await typed(q, "சுரேஷுக்கு 500 கொடுக்கணும்");
    await goKadan(q, "timeline");
    let ov = await noOverflow(q);
    assert(ov.sw <= ov.cw, "v17 320px: timeline has no overflow");
    await openPerson(q, "ரவி");
    ov = await noOverflow(q);
    assert(ov.sw <= ov.cw, "v17 320px: ledger has no overflow");
    await q.close();
  }
  assert(errs.length === 0, "v17: no page errors at all: " + errs.join("; "));
  console.log("  v17 UI checks done");
};
