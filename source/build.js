#!/usr/bin/env node
"use strict";
/**
 * Assemble index.html from the single source files.
 * Do not edit the inlined scripts in index.html — change logic.js / app.js / index.src.html
 * and run: node build.js
 */
const fs = require("fs");
const path = require("path");

const root = __dirname;
const srcPath = path.join(root, "index.src.html");
const logicPath = path.join(root, "logic.js");
const appPath = path.join(root, "app.js");
const i18nPath = path.join(root, "i18n.js");
const outPath = path.join(root, "index.html");

const src = fs.readFileSync(srcPath, "utf8");
const logic = fs.readFileSync(logicPath, "utf8");
const app = fs.readFileSync(appPath, "utf8");
const i18n = fs.readFileSync(i18nPath, "utf8");
const syncPath = path.join(root, "sync.js");
const sync = fs.readFileSync(syncPath, "utf8"); // v18: cloud sync scaffold (OFF while FIREBASE_CONFIG is null)

if (!src.includes("<!--LOGIC-->") || !src.includes("<!--APP-->") || !src.includes("<!--I18N-->") || !src.includes("<!--SYNC-->")) {
  console.error("index.src.html is missing <!--I18N-->, <!--SYNC-->, <!--LOGIC--> or <!--APP--> placeholders");
  process.exit(1);
}
if (/<\/script>/i.test(logic) || /<\/script>/i.test(app) || /<\/script>/i.test(i18n) || /<\/script>/i.test(sync)) {
  console.error("logic.js, i18n.js or app.js contains </script>, which would break the inlined page");
  process.exit(1);
}

const banner = "/* built by node build.js — edit i18n.js / logic.js / app.js, not this file */\n";
function inject(hay, token, code) {
  const i = hay.indexOf(token);
  if (i < 0) {
    console.error("missing placeholder " + token);
    process.exit(1);
  }
  // Use slice, not String.replace, so "$&" inside logic.js is left intact.
  return hay.slice(0, i) + code + hay.slice(i + token.length);
}

// ---- v10: PWA files -------------------------------------------------------
const crypto = require("crypto");
const swSrcPath = path.join(root, "sw.src.js");
const manifestSrcPath = path.join(root, "manifest.src.json");
const swSrc = fs.readFileSync(swSrcPath, "utf8");
const manifestSrc = fs.readFileSync(manifestSrcPath, "utf8");
function iconUri(name) {
  const f = path.join(root, "icons", name);
  if (!fs.existsSync(f)) {
    console.error("missing " + f + " — run: python3 tools/make-icons.py");
    process.exit(1);
  }
  return "data:image/png;base64," + fs.readFileSync(f).toString("base64");
}
const icon192 = iconUri("icon-192.png");
const icon512 = iconUri("icon-512.png");
const iconMask = iconUri("icon-maskable-512.png");
// One build id for the page and the service worker: hash of everything that ships (so any change bumps the cache name).
// v13: the help files are cached by the service worker too, so they are part of the build id
const helpFiles = ["help.html", "help-core.js", "help-img-ta.js", "help-img-en.js", "help-img-hi.js", "help-img-mr.js"];
const helpBlob = helpFiles.map((f) => { const p = path.join(root, f); return f + "\n" + (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""); }).join("\n--\n");
const build = crypto.createHash("sha256")
  .update(src).update(sync).update(logic).update(app).update(i18n).update(swSrc).update(manifestSrc)
  .update(icon192).update(icon512).update(iconMask).update(helpBlob)
  .digest("hex").slice(0, 8);
function fill(text) {
  return text.split("__BUILD__").join(build).split("__ICON192__").join(icon192).split("__ICON512__").join(icon512).split("__ICONMASK__").join(iconMask);
}

const out = fill(inject(
  inject(
    inject(inject(src, "<!--I18N-->", "<script>\n" + banner + i18n + "\n</script>"), "<!--SYNC-->", "<script>\n" + banner + sync + "\n</script>"),
    "<!--LOGIC-->", "<script>\n" + banner + logic + "\n</script>"),
  "<!--APP-->",
  "<script>\n" + banner + app + "\n</script>"
));

fs.writeFileSync(outPath, out);
const swOut = "/* built by node build.js from sw.src.js — do not edit */\n" + fill(swSrc);
fs.writeFileSync(path.join(root, "sw.js"), swOut);
const manifestOut = JSON.stringify(JSON.parse(fill(manifestSrc)), null, 1) + "\n";
fs.writeFileSync(path.join(root, "manifest.webmanifest"), manifestOut);
// v19.2: rights reserved — LICENSE at the repo root
fs.writeFileSync(path.join(root, "LICENSE"), "Copyright (c) 2026 Raja Sudalai / Raja Labs. All rights reserved. No permission is granted to copy, modify, redistribute or host this software or its derivatives without written permission.\n");
// v19.1: custom domain — GitHub Pages reads the domain from this file (exactly the host name, no newline, no scheme)
fs.writeFileSync(path.join(root, "CNAME"), "galla.rajalabs.in");
const bytes = Buffer.byteLength(out);
console.log("Wrote index.html (" + bytes + " bytes), sw.js (" + Buffer.byteLength(swOut) + "), manifest.webmanifest (" + Buffer.byteLength(manifestOut) + ") — build " + build);
