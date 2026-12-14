"use strict";
/* v16 browser checks: Tamil voice amounts (பத்தாயிரம் etc.), a long sentence with several amounts → review list (heard text,
   editable / removable lines, Save All), the ">₹50,000 சரியா?" guard, typed lines unchanged.
   Called from ui-smoke.js:  await require("./ui-v16").run(ctx) */
const path = require("path");
const fs = require("fs");

module.exports.run = async function run(ctx) {
  const { browser, url, assert, root, SHOTS } = ctx;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const errs = [];
  const SENT = "கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன், ரெண்டாயிரம் இவனுக்கு கொடுத்தேன், நூறு ரூவா எனக்கு profit";

  async function newPage(lang) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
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
  const hideToast = (page) => page.evaluate(() => { document.getElementById("toast").classList.remove("show"); document.getElementById("toastMsg").innerHTML = ""; });
  const speak = async (page, phrase) => {
    await hideToast(page);
    await page.evaluate((p) => { window.__phrase = p; document.getElementById("micBig").click(); }, phrase);
  };
  const reviewShown = (page) => page.evaluate(() => { const c = document.getElementById("voiceReview"); return !!c && !c.hidden; });
  const rows = (page) => page.$$eval("#vrRows .vr-row", (a) => a.map((r) => ({
    type: r.querySelector(".vr-type").classList.contains("inc") ? "income" : "expense",
    amt: r.querySelector(".vr-amt").value,
    name: r.querySelector(".vr-name").value,
    big: r.classList.contains("big")
  })));
  const setVal = (page, sel, v) => page.evaluate((s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); }, sel, v);

  /* ===== 1. the long Tamil sentence → three lines in a review list, nothing saved until Save All ===== */
  {
    const p = await newPage("ta");
    await speak(p, SENT);
    await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; });
    assert((await entries(p)).length === 0, "v16: nothing is saved before Save All");
    const heard = await p.$eval("#vrHeard", (e) => e.textContent);
    assert(heard.indexOf("கர்ணனுக்கு ஐயாயிரம்") !== -1 && heard.indexOf("profit") !== -1, "v16: the heard text is shown above the review: " + heard);
    let rs = await rows(p);
    assert(rs.length === 3, "v16: three lines (" + JSON.stringify(rs) + ")");
    assert(rs[0].amt === "5000" && rs[0].name === "கர்ணன்" && rs[0].type === "expense", "v16: 5000 given to Karnan: " + JSON.stringify(rs[0]));
    assert(rs[1].amt === "2000" && rs[1].name === "" && rs[1].type === "expense", "v16: 2000 to 'ivan' — name left empty to ask: " + JSON.stringify(rs[1]));
    assert(rs[2].amt === "100" && rs[2].type === "income", "v16: 100 profit is income: " + JSON.stringify(rs[2]));
    assert(await p.evaluate(() => document.querySelector("#vrRows .vr-row.unclear .vr-note") && getComputedStyle(document.querySelector("#vrRows .vr-row.unclear .vr-note")).display !== "none"), "v16: the unclear person line says so");
    assert(await p.evaluate(() => { const b = document.getElementById("vrSaveAll"); return !b.disabled && /\(3\)/.test(b.textContent); }), "v16: one Save all (3) button");
    const sizes = await p.evaluate(() => [...document.querySelectorAll("#voiceReview button:not(.x), #voiceReview input")].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height)));
    assert(sizes.every((h) => h >= 44), "v16: big touch targets (min " + Math.min.apply(null, sizes) + "px)");
    if (SHOTS) {
      await p.evaluate(() => document.getElementById("voiceReview").scrollIntoView({ block: "start" }));
      await sleep(300);
      await p.screenshot({ path: path.join(root, "shot-v16-voice-review.png") });
    }
    // edit: name the unclear person, change the profit amount, then save
    await setVal(p, '#vrRows .vr-row:nth-child(2) .vr-name', "Murugan");
    await setVal(p, '#vrRows .vr-row:nth-child(3) .vr-amt', "150");
    await p.evaluate(() => document.getElementById("vrSaveAll").click());
    await sleep(400);
    assert(!(await reviewShown(p)), "v16: review closes after Save All");
    const es = await entries(p);
    assert(es.length === 3, "v16: three entries saved (" + es.length + ")");
    const byAmt = (a) => es.find((e) => Number(e.amount) === a);
    assert(byAmt(5000) && byAmt(5000).type === "expense" && byAmt(5000).customerName === "கர்ணன்", "v16: 5000 saved as given to கர்ணன்");
    assert(byAmt(2000) && byAmt(2000).customerName === "Murugan" && byAmt(2000).type === "expense", "v16: edited name kept on the 2000 line");
    assert(byAmt(150) && byAmt(150).type === "income", "v16: edited amount 150 saved as income");
    assert(!es.some((e) => Number(e.amount) === 7100 || Number(e.amount) === 100000), "v16: no summed / 10x amounts");
    // Undo removes all three at once
    await p.evaluate(() => document.getElementById("toastUndo") && document.getElementById("toastUndo").click());
    await sleep(300);
    // remove a line, flip a type, cancel
    await speak(p, SENT);
    await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; });
    await p.evaluate(() => document.querySelector("#vrRows .vr-row:nth-child(1) [data-vdel]").click());
    rs = await rows(p);
    assert(rs.length === 2 && rs[0].amt === "2000", "v16: a line can be removed: " + JSON.stringify(rs));
    await p.evaluate(() => document.querySelector("#vrRows .vr-row:nth-child(2) [data-vtype]").click());
    rs = await rows(p);
    assert(rs[1].type === "expense", "v16: income/expense can be switched on a line: " + JSON.stringify(rs));
    const before = (await entries(p)).length;
    await p.evaluate(() => document.getElementById("vrCancel").click());
    await sleep(200);
    assert(!(await reviewShown(p)) && (await entries(p)).length === before, "v16: Cancel saves nothing");
    await p.close();
  }

  /* ===== 2. one voice amount over ₹50,000 asks "சரியா?" first; normal Tamil amounts save straight away ===== */
  {
    const p = await newPage("ta");
    await speak(p, "ஒரு லட்சம் போடு");
    await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; });
    let rs = await rows(p);
    assert(rs.length === 1 && rs[0].amt === "100000" && rs[0].big, "v16: ₹1,00,000 is flagged: " + JSON.stringify(rs));
    assert(/₹1,00,000/.test(await p.$eval(".vr-bigmsg:not([hidden])", (e) => e.textContent)) && /சரியா/.test(await p.$eval(".vr-bigmsg:not([hidden])", (e) => e.textContent)), "v16: asks ₹1,00,000 சரியா?");
    assert(await p.$eval("#vrSaveAll", (b) => b.disabled), "v16: Save is disabled until the big amount is confirmed");
    assert((await entries(p)).length === 0, "v16: nothing saved yet");
    // correct it to 10,000 → warning goes, Save enabled
    await setVal(p, "#vrRows .vr-amt", "10000");
    assert(await p.$eval("#vrSaveAll", (b) => !b.disabled), "v16: editing to ₹10,000 clears the guard");
    await setVal(p, "#vrRows .vr-amt", "100000");
    assert(await p.$eval("#vrSaveAll", (b) => b.disabled), "v16: back to 1 lakh → guarded again");
    await p.evaluate(() => document.querySelector("[data-vbigok]").click());
    assert(await p.$eval("#vrSaveAll", (b) => !b.disabled), "v16: 'Yes, correct' enables Save");
    await p.evaluate(() => document.getElementById("vrSaveAll").click());
    await sleep(300);
    const es = await entries(p);
    assert(es.length === 1 && Number(es[0].amount) === 100000, "v16: confirmed ₹1,00,000 saved");
    await hideToast(p);
    // normal amounts: straight to the list
    for (const [phrase, amt] of [["பத்தாயிரம் போடு", 10000], ["இரண்டாயிரம் கழி", 2000], ["ஐயாயிரம் போடு", 5000], ["ரெண்டாயிரம் செலவு", 2000]]) {
      const n0 = (await entries(p)).length;
      await speak(p, phrase);
      // v19: a spoken EXPENSE always waits on the check card (Raja: never auto-save a payment); a plain income still saves at once
      if (/கழி|செலவு/.test(phrase)) {
        await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; });
        assert((await entries(p)).length === n0, "v19: spoken expense not saved before Save: " + phrase);
        await p.evaluate(() => document.getElementById("vrSaveAll").click());
      }
      await p.waitForFunction((n) => { try { const d = JSON.parse(localStorage.getItem("kadai-tracker-v3") || "[]"); return (Array.isArray(d) ? d : d.entries || []).length > n; } catch (e) { return false; } }, {}, n0);
      const e2 = await entries(p);
      assert(Number(e2[e2.length - 1].amount) === amt, "v16: voice '" + phrase + "' saved ₹" + amt + " (got " + e2[e2.length - 1].amount + ")");
      assert(!(await reviewShown(p)), "v16: single normal voice amount needs no review (expense: closed after Save)");
    }
    await p.close();
  }

  /* ===== 3. typed lines are unchanged (no review), several voice entries each get a line ===== */
  {
    const p = await newPage("en");
    await p.evaluate(() => { const q = document.getElementById("quickEntry"); q.value = "100 tea podu, 50 vada podu"; q.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("quickBtn").click(); });
    await sleep(400);
    assert(!(await reviewShown(p)) && (await entries(p)).length === 2, "v16: typed multi-entry saves at once, no review");
    await hideToast(p);
    await speak(p, "Karnan ku 5000 koduthen, Murugan ku 2000 koduthen");
    await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; });
    const rs = await rows(p);
    assert(rs.length === 2 && rs[0].amt === "5000" && /Karnan/.test(rs[0].name) && rs[1].amt === "2000" && /Murugan/.test(rs[1].name), "v16: Tanglish two-person sentence → two lines: " + JSON.stringify(rs));
    assert(/Check what was heard/.test(await p.$eval("#voiceReview", (e) => e.innerText)), "v16: English UI text");
    await p.close();
  }

  /* ===== 4. contrast of the review card in dark / light and the 4 languages ===== */
  {
    const scanFn = fs.readFileSync(path.join(__dirname, "contrast-fn.js"), "utf8");
    for (const [mode, accent, lang, min] of [["dark", "brown", "ta", 4.5], ["dark", "blue", "en", 4.5], ["dark", "maroon", "hi", 4.5], ["dark", "green", "mr", 4.5], ["light", "maroon", "en", 2.7], ["light", "brown", "ta", 2.7]]) {
      const p = await newPage(lang);
      await p.evaluate((m, a) => localStorage.setItem("kadai-theme-v1", JSON.stringify({ mode: m, accent: a, mig: 1 })), mode, accent);
      await p.goto(url, { waitUntil: "networkidle0" });
      await speak(p, "Karnan ku 5000 koduthen, 2000 ivanukku koduthen, 1,00,000 kazhi");
      await p.waitForFunction(() => { const c = document.getElementById("voiceReview"); return c && !c.hidden; });
      const bad = await p.evaluate(scanFn + "(" + JSON.stringify("#voiceReview") + "," + min + ")");
      assert(bad.length === 0, "v16 contrast " + mode + "." + accent + "/" + lang + " review card (≥" + min + "): " + JSON.stringify(bad.slice(0, 3)));
      if (SHOTS && mode === "dark" && accent === "brown" && lang === "ta") {
        await p.evaluate(() => document.getElementById("voiceReview").scrollIntoView({ block: "start" }));
        await sleep(300);
        await p.screenshot({ path: path.join(root, "shot-v16-voice-review-dark.png") });
      }
      await p.close();
    }
  }

  /* ===== 5. v16.1: 360px header — shop name not clipped with the 🔒 button visible, buttons stay inside, page not wider than the screen ===== */
  {
    const NAMES = { ta: "இட்லி தோசை டீ கடை", en: "Sri Murugan Tiffin", hi: "श्री गणेश चहा दुकान", mr: "श्री गणेश चहा दुकान" };
    for (const [w, langs] of [[360, ["ta", "en", "hi", "mr"]], [320, ["ta"]], [390, ["ta"]]]) {
      for (const lang of langs) {
        for (const mode of ["light", "dark"]) {
          const p = await newPage(lang);
          await p.setViewport({ width: w, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
          await p.evaluate((n, m) => {
            const st = JSON.parse(localStorage.getItem("kadai-tracker-settings-v3") || "{}");
            st.shopName = n;
            localStorage.setItem("kadai-tracker-settings-v3", JSON.stringify(st));
            localStorage.setItem("kadai-theme-v1", JSON.stringify({ mode: m, accent: "brown", mig: 1 }));
          }, NAMES[lang], mode);
          await p.goto(url, { waitUntil: "networkidle0" });
          for (const lock of [false, true]) {
            const r = await p.evaluate((lock) => {
              document.getElementById("btnLock").hidden = !lock;
              const h = document.getElementById("shopName");
              const hd = document.querySelector("header.top").getBoundingClientRect();
              const bs = [...document.querySelectorAll(".head-btns .icon-btn")].filter((x) => x.getClientRects().length);
              return { txt: h.textContent, clipW: h.scrollWidth > h.clientWidth + 1, clipH: h.scrollHeight > h.clientHeight + 1, over: Math.max.apply(null, bs.map((x) => x.getBoundingClientRect().right)) > window.innerWidth - 4, doc: document.documentElement.scrollWidth, vw: window.innerWidth, hh: hd.height, n: bs.length, minH: Math.min.apply(null, bs.map((x) => x.getBoundingClientRect().height)) };
            }, lock);
            const tag = "v16.1 header " + w + "px " + lang + "/" + mode + (lock ? " +🔒" : "") + ": " + JSON.stringify(r);
            assert(r.txt === NAMES[lang] && !r.clipW && !r.clipH, "shop name fully visible, not clipped — " + tag);
            assert(!r.over, "header buttons stay inside the screen (v19.4: the flat header lets them reach the page edge) — " + tag);
            assert(r.doc <= r.vw, "page not wider than the screen — " + tag);
            assert(r.hh <= 72 && r.minH >= 44, "header stays slim, buttons ≥44px tall — " + tag);
            assert(r.n === (lock ? 4 : 3), "button count — " + tag);
            if (SHOTS && w === 360 && lang === "ta" && mode === "light" && lock) {
              await p.screenshot({ path: path.join(root, "shot-header-fix.png"), clip: { x: 0, y: 0, width: 360, height: 150 } });
            }
            if (SHOTS && w === 360 && lang === "ta" && mode === "dark" && lock) {
              await p.screenshot({ path: path.join(root, "shot-header-fix-dark.png"), clip: { x: 0, y: 0, width: 360, height: 150 } });
            }
          }
          await p.close();
        }
      }
    }
  }
  assert(errs.length === 0, "v16: no page errors: " + errs.join(" | "));
  console.log("v16 UI checks passed");
};
