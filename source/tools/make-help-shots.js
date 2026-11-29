"use strict";
/* Builds help-img-<lang>.js: one annotated 390x844 WebP screenshot per manual section per language,
   taken from the practice shop (index.html?demo=1). Usage: node tools/make-help-shots.js [ta,en,hi,mr] [--png-dir=DIR] [--q=50]
   Needs puppeteer-core + Chrome (paths below match the box). Run `node build.js` afterwards (the build hash includes the bundles). */
const http = require("http");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const puppeteer = require("/workspace/tools/pupt/node_modules/puppeteer-core");
const H = require(path.join(root, "help-core.js"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2);
const langs = (args.find((a) => /^[a-z,]+$/.test(a) && !a.startsWith("--")) || "ta,en,hi,mr").split(",");
const Q = +((args.find((a) => a.startsWith("--q=")) || "--q=50").slice(4));
const pngDir = (args.find((a) => a.startsWith("--png-dir=")) || "").slice(10);

const MOCK = {
  ta: ["⋮ தட்டுங்கள்", "ஆப்பை நிறுவு", "புதிய தாவல்", "வரலாறு", "பதிவிறக்கங்கள்", "அமைப்புகள்"],
  en: ["Tap ⋮", "Install app", "New tab", "History", "Downloads", "Settings"],
  hi: ["⋮ दबाएँ", "ऐप इंस्टॉल करें", "नया टैब", "इतिहास", "डाउनलोड", "सेटिंग"],
  mr: ["⋮ दाबा", "ॲप इन्स्टॉल करा", "नवीन टॅब", "इतिहास", "डाउनलोड", "सेटिंग्ज"]
};
function mockHtml(lang) {
  const m = MOCK[lang];
  return '<!doctype html><meta name=viewport content="width=device-width"><body style="margin:0;font-family:sans-serif;background:#f4efe6">' +
    '<div style="height:56px;background:#fff;border-bottom:1px solid #ddd;display:flex;align-items:center;padding:0 12px;gap:8px"><div style="flex:1;background:#eee;border-radius:20px;padding:10px 14px;font-size:14px">🔒 rajasudalai81-ai.github.io</div>' +
    '<div style="font-size:30px;border:4px solid #E11D48;border-radius:12px;padding:0 10px;position:relative">⋮<i style="position:absolute;left:-12px;top:-16px;background:#E11D48;color:#fff;font:700 15px sans-serif;border-radius:50%;width:24px;height:24px;display:grid;place-items:center">1</i></div></div>' +
    '<div style="margin:24px 16px;font-size:22px;font-weight:700">' + m[0] + ' ↗</div>' +
    '<div style="position:absolute;right:10px;top:64px;width:260px;background:#fff;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.3);padding:6px 0;font-size:17px">' +
    '<div style="padding:12px 16px">' + m[2] + '</div>' +
    '<div style="padding:12px 16px;border:4px solid #E11D48;border-radius:10px;margin:2px 6px;position:relative;font-weight:700">' + m[1] + '<i style="position:absolute;left:-12px;top:-14px;background:#E11D48;color:#fff;font:700 15px sans-serif;border-radius:50%;width:24px;height:24px;display:grid;place-items:center">3</i></div>' +
    '<div style="padding:12px 16px">' + m[3] + '</div><div style="padding:12px 16px">' + m[4] + '</div><div style="padding:12px 16px">' + m[5] + '</div></div>' +
    '<div style="position:absolute;left:0;right:0;bottom:60px;text-align:center;font-size:70px">📲</div></body>';
}

(async () => {
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end("nf"); }
    r.setHeader("Content-Type", { ".html": "text/html;charset=utf-8", ".js": "text/javascript;charset=utf-8" }[path.extname(f)] || "application/octet-stream");
    r.end(fs.readFileSync(f));
  });
  await new Promise((r) => srv.listen(0, r));
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] });
  let total = 0, problems = 0;
  if (pngDir) fs.mkdirSync(pngDir, { recursive: true });
  for (const lang of langs) {
    const bag = {};
    for (const sec of H.SECTIONS) {
      const p = await b.newPage();
      await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      let missing = [];
      if (sec.shot.custom === "install") {
        await p.setContent(mockHtml(lang));
      } else {
        await p.goto(base + "index.html?demo=1&lang=" + lang, { waitUntil: "networkidle0" });
        await p.addStyleTag({ content: "body.demo::after{display:none!important}#toast{display:none!important}" });
        if (sec.shot.custom === "faq") {
          await p.evaluate(() => { document.body.classList.remove("demo"); document.getElementById("btnSettings").click(); });
          await sleep(300);
          const r = await p.evaluate(() => { const e = document.getElementById("btnHelpSet"); e.scrollIntoView({ block: "center" }); return KadaiHelp.annotate(window, [{ sel: "#btnHelpSet", n: 1 }]); });
          if (!r[0].found) missing.push("btnHelpSet");
        } else {
          for (let i = 0; i < sec.shot.at; i++) {
            await p.evaluate((id, i, lang) => { const s = KadaiHelp.byId(id).steps[i]; if (s["do"]) KadaiHelp.runDo(window, s["do"], lang); }, sec.id, i, lang);
            await sleep(170);
          }
          const st = sec.steps[sec.shot.at];
          const marks = sec.shot.marks.map((i) => ({ sel: sec.steps[i].sel, n: i + 1 })).filter((m) => m.sel);
          let found = null;
          for (const block of ["center", "start"]) {
            found = await p.evaluate((sel, scroll, marks, block) => {
              document.querySelectorAll(".__kha").forEach((e) => e.remove());
              const first = document.querySelector(scroll || sel); if (first) first.scrollIntoView({ block });
              return KadaiHelp.annotate(window, marks);
            }, st.sel, sec.shot.scroll || null, marks, block);
            if (found.every((f) => f.found)) break;
          }
          found.forEach((f) => { if (!f.found) missing.push("mark" + f.n); });
        }
        await sleep(200);
      }
      const buf = await p.screenshot({ type: "webp", quality: Q });
      if (pngDir) fs.writeFileSync(path.join(pngDir, "help-" + lang + "-" + sec.id + ".webp"), buf);
      bag[sec.id] = "data:image/webp;base64," + buf.toString("base64");
      if (missing.length) { problems++; console.log("  !", lang, sec.id, "missing", missing.join(",")); }
      await p.close();
    }
    const js = "/* generated by tools/make-help-shots.js — do not edit */\n(window.KadaiHelpImg=window.KadaiHelpImg||{}).\"" + lang + "\"=" + JSON.stringify(bag) + ";\n";
    const out = js.replace('.\"' + lang + '\"=', "." + lang + "=");
    fs.writeFileSync(path.join(root, "help-img-" + lang + ".js"), out);
    total += out.length;
    console.log(lang, "help-img-" + lang + ".js", out.length, "bytes");
  }
  console.log("total", total, "problems", problems);
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
