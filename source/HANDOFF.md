# Kadai Tracker – Project Handoff (Dec 15, 2026) — v19.4.1 English lines everywhere on v19.4 calm redesign (released) on v19.3 review fixes on v19.1 custom domain galla.rajalabs.in on v19 (simple screen, shake to speak, icon shortcuts, voice payment confirm) on v18.2 (clean GPay-style UI polish) on v18.1 (natural local language & Mumbai stall slang) on v18 (fixes, tombstones, Cash/UPI switch, worker view, shop wizard, cloud-sync scaffold) on v17 (people ledger, 2-way kadan, reminders, spoken-verb fixes) on v16.1 (narrow-phone header fix) on v16 (Tamil voice amounts fixed, several amounts per sentence, voice review screen, ₹50,000 check; builds on v15 people matching + unknown items, v14 themes, v13 manual)

## What this is
A Tamil-first (bilingual Tamil + English) sales and expense tracker web app for a family roadside idli/dosa/tea stall in the Mumbai area. Users are family members and workers who are not tech-savvy, on Android phones. Main problem it solves: at end of day nobody knows the clear total sales.

Typed input is the primary, most reliable path. Voice is a secondary extra and typing never depends on it.

## Files
- `logic.js`, `app.js`, `index.src.html`, `i18n.js` — **single source**. Change these, then run `node build.js`.
- `i18n.js` (v7) — Hindi + Marathi UI text, keyed by the English string used in `app.js` (`P/H/S/TL` helpers) and in the static `.en` spans of `index.src.html`. A unit test fails if any English key lacks `hi` or `mr`.
- `build.js` — inlines `i18n.js`, `logic.js` and `app.js` into `index.src.html` and writes `index.html`; **v10:** also writes `sw.js` (from `sw.src.js`) and `manifest.webmanifest` (from `manifest.src.json`), stamps one 8-hex build id into all of them and inlines the icons as `data:` URIs. Uses string slice (not `String.replace`) so `$&` inside `logic.js` is not corrupted.
- `index.html` — the full app in ONE file. Open it in Chrome; nothing else needed. Do not edit the inlined scripts by hand.
- `tests/` — unit tests (`node tests/run.js`) and a headless Chrome UI smoke test (`node tests/ui-smoke.js`, which also runs `tests/ui-v10.js` and `tests/ui-v11.js`; `node tests/ui-smoke.js --only-v11` runs just the v11 checks).
- `tests/run.js` (unit), `tests/ui-smoke.js` + `ui-v10.js`, `ui-v11.js`, `ui-v12.js`, `ui-v13.js`, `ui-v14.js`, `ui-v15.js`, `ui-v16.js`, `ui-v17.js` + `contrast-fn.js` (browser; need `puppeteer-core` and Chrome). `node tests/ui-smoke.js --only-v13` runs just the manual checks (`--only-v14`, `--only-v15`, `--only-v16`, `--only-v17` likewise).
- **v13 manual:** `help-core.js` (all manual text in ta/en/hi/mr, the Read renderer, the Watch player, the practice-shop seed data — one source for read view, captions, narration and screenshot numbering), `help.html` (stand-alone printable/shareable manual), `help-img-ta.js / -en.js / -hi.js / -mr.js` (generated: one annotated WebP screenshot per section as a base64 text file, lazy-loaded), `tools/make-help-shots.js` (regenerates those bundles from the practice shop with headless Chrome; run `node build.js` after).
- `sync.js` (v18) — cloud-sync scaffold, inlined at `<!--SYNC-->`; `FIREBASE_CONFIG = null` = OFF, zero network. `firestore.rules` — production rules to paste into Firebase later. `tests/ui-v18.js` — v18 browser checks.
- `sw.src.js`, `manifest.src.json`, `icons/*.png`, `tools/make-icons.py` — v10 PWA sources (`python3 tools/make-icons.py` regenerates the PNG icons; needs Pillow).
- `kadai-tracker-full.zip` — project zip (Python `zipfile`; the `zip` CLI is not available). Does not include `DEPLOY.json` (claim tokens) or `shot-*.png` (sample-data screenshots only, not shipped).
- Data stays compatible with localStorage key `kadai-tracker-v3` (settings: `kadai-tracker-settings-v3`). Older entries without `payMode` still load as cash. Shop data (stock, staff, wages, stock moves, menu `costPrice`) is stored inside settings. If this phone already ran Raja’s Phase 2 HTML, stock/staff are migrated from `kadai-tracker-stock-v2` / `kadai-tracker-staff-v2`.

## v19.4.1 (Dec 15, 2026) — a small English line under every Tamil / Hindi / Marathi word
Raja: "i told you to add english small version why you didn't put it?". See README "v19.4.1".
- Cause 1: CSS from previews 4–6 hid `.en` on the simple-screen toast, its buttons, the slim backup link and row labels — removed.
- Cause 2: single-language `P()` text on the Credit tab / person page / timeline / voice review / guide pictures — now `H()` / `TL()` / new `HN(ta, en, pre, suf)` (same count / ₹ on both lines), `txKindHtml`, `balWordHtml`, `itemHtml`, `unitHtml`, `vrSumHtml`; help-core `btx()` for manual buttons; `PLACEHOLDERS` carry English.
- Cause 3 (old phones): v19 – v19.3 loaded `simpleEnSub: !!(parsed.simpleEnSub === true)` (default OFF) and saved it, so every phone had `simpleEnSub:false`. v19.4 kept "a saved OFF". v19.4.1: settings loader turns `simpleEnSub` and `showEnSub` ON once when `enSubV1941` is missing, then saves `enSubV1941: true`; later OFF choices stay.
- Names / typed words are marked `data-user` (avatars, people, own items, mic transcript); the audit (`tests/en-audit-fn.js`) skips them, plus numbers / ₹ / dates.
- Tests: `tests/ui-v1941.js` (in the full ui-smoke run; `--only-v1941`), new unit checks in `tests/run.js` ("v19.4.1 …"). ui-smoke now leaves each page (about:blank) before closing it: Chrome 157 otherwise stops opening tabs after ~10 closed service-worker pages.
- `window.KADAI_VERSION = "19.4.1"`, More footer `v19.4.1`.

## v19.4 (Dec 14, 2026) — calm redesign, released as v19.4 (build 91bbd828) after Raja approved

See README "v19.4". Where things are:
- `index.src.html`: `window.KADAI_VERSION = "19.4"`, More footer `#appVer`; preview CSS blocks are appended per preview (the last one, "preview 7", sits just before `</style>`); overlays `#guide` and `#whatsNew`; Credit tab `#kMicBlock` (`#micCredit`, `#kQuickRow`/`#kEntry`/`#kQuickBtn`, `#btnKTypeToggle`); `#voiceSlotToday` / `#voiceSlotKadan` hold the shared `#voiceZone`.
- `app.js`: `GUIDE` / `openGuide` / `closeGuide` / `guideNext` / `maybeIntro` / `closeWhatsNew`; `placeVoiceZone`, `setKTyping`; `spokenEntry` + `feedback` + `markSaved` (ding, speak-back, count-up); `renderTwoWay` (simple default = People view); pledger buttons relabelled in simple mode; `renderBanners` (3-day backup strip with English line).
- Settings keys added: `guidePending`, `guideSeen`, `introV194`, `sound`, `speakBack`, `defaultPay`, `showEnSub`. Theme key `kadai-theme-v1` gets `mig:1` (one-time brown → green move for old installs; picking brown later is kept).
- Tests: `tests/ui-v194.js` (new), the old suites were updated for the intentional changes (green default, 5 colours, UPI default, 3-day backup strip, friendly "didn't get it" card instead of the red no-speech error / confirm sheet, collapsed rows, flat header). `ui-smoke.js` now runs v19 – v19.4 in the full run; `simpleBrowser` = simple screen with the guide suppressed, `rawBrowser` = untouched (guide / what's-new visible).
- Fixed on the way: People link clipped at 320 px; "English sub-labels OFF" left the Sales / Expense stat labels visible; 5th theme swatch wrapped / overflowed at 320 px; small English lines under 4.5:1 in dark mode; a `state.mv` race in `openMove`.

## v19.3 (Dec 14, 2026) — review fixes, build ff4349d9

Review claims were verified in the code first; see README "v19.3". Summary of what changed in app.js / index.src.html / i18n.js:
- `openSettings`, `openSettingsAt`, `moreAction("classic")`, `setTab("Summary"|"Shop")` are PIN-gated (`gated("settings"|"profit")`); `render()` forces Today in worker view; `applyWorkerMode()` hides 💾 and the owner-only More tiles (plus CSS).
- `commitParsed`: received-from lines settle `kadanGroup(name)` with `L.addKadanPayment` first; leftover = income entry; `undoAction.payIds`.
- `#simpleStatus` (renderSimpleStatus / statusAction), Cash/UPI pill always on, install banner not CSS-hidden; `renderDueStrip` now refreshes the ☰ dot and the status line after the strip (they used to read it one render late).
- One `anyLayerOpen`, `OVERLAYS`, `closeTopOverlay`, `hideBackdropIfFree` used by every closer.
- ☰ More 2-column grid; Summary: `#btnCloseDay`, `#gallaCard`, `#btnWhatsApp`, `#eodCard`, then `<details id="sumMore">` (collapsed) with roll / week / month / by person / top / CSV.
- Tests: `tests/ui-v193.js`; v10 (Shop / Summary now ask for the PIN before they open), main smoke (opens `#sumMore` first), v19 (clutter threshold 30 % → 20 % because the Cash/UPI pill is always shown).
- Not done on purpose: Credit tab "People + History only" (would lose the itemised Credit book).

## v19.1 (Dec 14, 2026) — custom domain https://galla.rajalabs.in
- **Hosting:** same GitHub Pages repo (user site `rajasudalai81-ai/rajasudalai81-ai.github.io`, branch `main`, root). Root file `CNAME` = `galla.rajalabs.in` (17 bytes, no newline); `node build.js` rewrites it. DNS: CNAME `galla.rajalabs.in` → `rajasudalai81-ai.github.io.` (Hostinger DNS, not touched by the app). With a custom domain on a user site, `https://rajasudalai81-ai.github.io/…` answers 301 → `galla.rajalabs.in`.
- **Data lives per origin:** `kadai-tracker-v3` / settings / theme keys are NOT shared between the github.io address and galla.rajalabs.in. Move a phone with 💾 backup on the old link → on the new link ⚙ → Backup, Log & Storage → Restore (JSON). An old home-screen icon (installed from github.io) is a different app: remove it and install again from the new link.
- **Changed text only:** help-core.js install step, README, sync.js comment. manifest `start_url` / `scope` / `shortcuts` and `sw.js` registration are relative (`./`, `sw.js`) and need nothing.
- **Enforce HTTPS** (Settings → Pages) must be ticked by the repo owner once GitHub has issued the certificate; the box has no GitHub Pages API access.

## v19 (Dec 14, 2026) — simple screen, shake to speak, icon shortcuts, voice payment confirm
- **Where:** `index.src.html` (header `#btnLangQuick` / `#btnBackupQuick`, tab `#navMore`, sheets `#moreSheet` / `#langSheet`, Settings `#setSimpleUI` / `#setShake` in #setGrpLang, the v19 CSS block at the end of `<style>`: everything is `body.simple …`), `app.js` (`simpleOn`, `enSubOn`, `renderSimple`, `openMore` / `moreAction`, shake `SHAKE` / `onMotion` / `syncShake`, `openVoiceEntry`, `routeShortcut`, `bindV19`; voice confirm `VR_KINDS`, `vrKindsHtml`, `vrSumText`, kind chips in `bindV16`, `L.voiceNeedsConfirm` in `runCommand`), `logic.js` (`normalizePayWords` / `V19_PAY_FORMS`, `payKindOf`, `applyPayKind`, `voiceNeedsConfirm`, `createShakeDetector`, `shortcutRoute`), `manifest.src.json` (`shortcuts`), `sw.src.js` (comment only), `help-core.js` (one FAQ), `i18n.js` (hi / mr).
- **Settings keys:** `simpleUI` (default true), `simpleEnSub` (default false), `shakeVoice` (default false). `window.__KADAI_CLASSIC__` or the guided demo force the full screen.
- **Limits:** see README v19 (control count −32 %, Chrome may need a tap to start the mic from a shake / shortcut, no per-language shortcut names, help screenshots and the guided demo still show the full screen, hi / mr wording needs a native speaker).

## v18.2 (Dec 12, 2026) — clean GPay-style UI polish
- **Where:** `index.src.html` (Settings split into `details.set-group` #setGrpLang / #setGrpShop / #setGrpPin / #setGrpBackup; v18.2 CSS block at the end of `<style>`), `app.js` (`renderList` row markup, `toggleRow`, `showEnSub`, `buzz()`, `enforceOneBanner` / `watchBanners`, `renderPersons` collapsed card, `renderDueStrip` slim, `openSetGroupFor`), `i18n.js` (6 hi / mr entries).
- **Setting:** `showEnSub` (default true) → `body.no-en-sub`. **Tests:** `tests/ui-v182.js` (`--only-v182`), older ui-v10..v18 modules open all Settings groups after opening Settings; ui-v18 worker-mode taps a row before checking the delete button (intentional layout change).
- **Plan corrections:** the tile-tap "+1 item" Undo toast already existed; By person (per-day totals + filter) and the 👥 People button (→ Credit → People) are not duplicates of Credit → People, so they were collapsed / kept; Settings had ~16–18 `h3` sections; the key is `showEnSub`, not `hideEnSub`; nav tab not renamed (does not fit at 320px).

## v18.1 (Dec 12, 2026) — natural local language & Mumbai stall slang
- **Where:** `logic.js` — `SPOKEN_COMPOUNDS` (தந்த-/-ஆச்சு verbs), `OWE_FORMS` (लेना / देना forms), `normalizeSlangNumbers` (halves / quarters / साडे / पावणे / सव्वा), `MR_LAM` (Marathi -लं verbs), `flipTharanum` (தரணும் direction per clause), `EXPENSE_ITEMS` strict rows (dal, besan, electricity bill, cups / covers, pav / bread, auto, ginger), tea aliases in `menuAliases` (cutting / kadak), `findAlias` + `findAllItemHits` (strict rows = whole word; Devanagari = word or word + case suffix; optional `not` regex), `NAME_BLOCK` stall words, `LEFTOVER_STOP` parcel, `FUZZY_SKIP`. Everything runs inside `normalizeSpokenVerbs` BEFORE the old parser, so all v15–v18 voice behaviour is untouched ("milk 60" still asks nothing).
- **Wording:** `i18n.js` (hi / mr DICT values only, English keys unchanged), Tamil in `app.js` / `index.src.html` / `help-core.js`; one FAQ entry added (4 languages, en/hi/mr Tamil-free).
- **Plan corrections:** the pasted plan's constant names (`GIVE_OUT_WORDS`, `CMD_EXPENSE_WORDS`, `WORD_SPECS`, `menuAliases`, `EXPENSE_ITEMS`) exist, but there is no `extractName`; many "missing" items already worked (-ஆச்சு with a person-க்கு, `milk 60`, `parcel`, `भाड़ा`, `भाजीचे`, வியாபாரம்/கல்லா/गल्ला/धंदा as income). `தரணும்` is not always "I owe": it flips only for the தர- forms. `आलं` and `पाव` are ambiguous (ginger / verb; bread / quarter) and are handled by context. Adding "kadak" as a Tamil-script tea word broke `கடன்` through the fuzzy matcher, so Tamil `கடக்` is NOT an alias and `FUZZY_SKIP` protects the Latin / Devanagari ones.
- **Tests:** `tests/run.js` (v18.1 block) and `tests/ui-v181.js` (`--only-v181`).
- **Known limits:** see the README v18.1 section (ठेवलं, verb-in-the-middle split, vada pav / samosa / bhajiya, hi / mr wording needs a native speaker).

## v18 (Dec 12, 2026) — what changed and where to look
- **Pure logic (`logic.js`):** `mergeEntryLists / purgeTombstones / splitTombstones` and the tombstone ledger (`createLedger().rawAll()` = live + tombstones, `.all()` / `.entries` = live only); `personMoveKind` → `owe-exp`; `settles` flag; `shopTemplateList / shopTemplate / shopWizardNeeded / applyShopTemplate / migrateV18`; `countNotes`; `isWorkerMode`; `closeDayPlan`. The parser's payments branch is guarded with `segs.some(parsePaymentsTouches)` (this fixed an infinite recursion that existed since v8).
- **App (`app.js`):** `state.tombs` (tombstones, kept out of `state.entries`), `rawEntries()` (what is saved / backed up / merged), `state.menuPay` (Cash/UPI switch), `applyWorkerMode()` / `unlockOwner()`, `showWizard()` / `finishWizard()`, `notesUpdate()`, `openCloseDay()`, `renderCloudStatus()`, and the queue hook at the end of `saveStore()` (only when `KadaiSync.enabled()`).
- **Settings keys added:** `shopSub`, `wizardDone`, `shopTemplate` (copied explicitly in `applySettingsObject`). Entries may now carry `deleted`, `deletedAt`, `updatedAt`, `settles`.
- **Cloud sync:** see `sync.js` header and `kadai-tracker-cloud-plan.md`. To switch it on later: create the Firebase project (Raja), paste the web config into `FIREBASE_CONFIG`, publish `firestore.rules`, then finish and test the scaffolded `init / signInOwner / joinAsWorker / flush` (they have never run against a real project) and wire the pull side (merge with `KadaiSync.mergeLists`).
- **Plan corrections:** the other AI's plan said topSelling counted deleted entries (it already skipped them), that `sw.src.js` needed a cross-origin guard (it was already same-origin only), and that tombstone purging belonged in `compactSettings` (that function has no entries). A repayment of a credit purchase would have double-counted the expense; `settles` prevents that in `computeTotals`.
- **Known limits:** category summaries may still list a repayment marked `settles`; worker mode is a convenience view (CSS + PIN gates), not security — the data is in the phone's storage; the Cash/UPI switch applies to menu tiles and combos (typed / voice entries keep their own words "UPI/gpay").

## Live link (permanent, v17)
**https://galla.rajalabs.in/** — GitHub Pages, repo `rajasudalai81-ai/rajasudalai81-ai.github.io`, branch `main`, root files `index.html`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `README.md` + `source/`. **v17 (people ledger, 2-way kadan, reminders, voice-verb fixes) pushed 1 Dec 2026 (IST)**, v16.1 the same day, v16 (voice amounts + review screen) 30 Nov 2026, v15 (people matching + unknown-item prompt) 29 Nov 2026, v14 (themes + food pictures) the same day, v13 (user manual) the same day, v12 the same day, v11 (28 Nov) and v10 before it — live files byte-identical to the local build (`cmp`), smoke test passed against the live URL (see the GitHub commit list for SHAs). To update: `node build.js`, then push `index.html`, `sw.js`, `manifest.webmanifest` (and `source/` copies) with the GitHub connector `push_files`; the build id changes automatically so phones get the update banner. **v9 (voice fix) pushed 23 Nov 2026, 9:48 AM IST (commit `4ccdc99`)**; live file byte-identical to the local build (`cmp`), UI smoke test passed against the live URL. v8 pushed 19 Nov 2026 (commit `4bbe488`)**; the live file was byte-identical to the local build (`cmp`) and the UI smoke test passed against the live URL. v7 was pushed 18 Nov 2026 (commit `e94768e`); the live file was byte-identical to the local build (`cmp`) and the UI smoke test passed against the live URL. To update: `node build.js`, then push `index.html` to that repo (GitHub connector `push_files`).

## Older live links (ship.page, temporary hosting)
- v1: https://utopian-house-l98o3.ship.place/ (claimed on Raja's ship.page account, older version). Updating this same slug needs a ship.page API key (`sp_...`); without it, POST `/deploy/utopian-house-l98o3` returns HTTP 401 `auth_required`.
- v2: https://sweet-success-u43kz.ship.place/ (bilingual + stall features).
- v3: https://royal-tomato-01z2y.ship.place/ (Phase 1 voice/qty/build-script fixes). Expires 21 Nov 2026, 5:26 PM IST (Asia/Calcutta) unless claimed.
- v4: https://grave-plain-7b4f8.ship.place/ (Phase 2 shop management on top of v3). Deployed 14 Nov 2026, 5:38 PM IST. Expires 21 Nov 2026, 5:38 PM IST (Asia/Calcutta) unless claimed.
- v5 first drop (UI redesign; Tamil rendered as heavy blobs on some systems because weight 800/900 fell through to the Oi display font): https://mutual-citizen-72u76.ship.place/ — deployed 18 Nov 2026, 12:01 PM IST. Expires 25 Nov 2026, 12:01 PM IST (Asia/Calcutta) unless claimed.
- v5 font-fix drop: https://cotton-option-jyemt.ship.place/ — deployed 18 Nov 2026, 12:05 PM IST. Expires 25 Nov 2026, 12:05 PM IST (Asia/Calcutta) unless claimed.
- **v6 (latest — paired spend/earn phrases, minimized Today UI, inline SVG tiles):** https://lacy-taurus-haq94.ship.place/ — deployed 18 Nov 2026, 12:29 PM IST (Asia/Calcutta). Expires **25 Nov 2026, 12:29 PM IST (Asia/Calcutta)** unless claimed. New anonymous drop because no ship.page API key was available (same-slug update of the claimed v1 still returns 401).

Claim URL (Raja only — anyone with this link can claim the page):
https://ship.page/claim?slug=lacy-taurus-haq94&token=spc_REDACTED&via=api

## Screenshots (v6, 390×844, sample data only — not in the zip)
Taken 18 Nov 2026, 12:29 PM IST (Asia/Calcutta). Sample entries and stock quantities were seeded only in the headless browser; they are not shipped in `index.html`. Tamil is clean and readable (weights ≤ 700, no Oi blobs). Menu and tab icons are inline SVGs, not emoji.
- Today, **from the top of the page** so the totals card is visible, plus the giant பேசு mic, the type box, the + Add control, and SVG menu tiles (இட்லி / தோசை / வடை): `/workspace/kadai-tracker/shot-today.png`
- Voice confirmation for a paired deal `30 kazhi 50 varudhu`, showing செலவு ₹30, வரவு ₹50, **லாபம் ₹20**, and the big green ✓ சேமி button: `/workspace/kadai-tracker/shot-voice-confirm.png`
- Shop tab (Stock / Margins / Staff, stock list with மாவு 12 and பால் 6): `/workspace/kadai-tracker/shot-shop.png`


## v17 (Dec 1, 2026) — real-phone voice bugs + GPay-style people ledger, 2-way kadan, reminders
Asked by Raja after testing on his phone. Existing data is **never rewritten**; everything new is computed on read.

### Part 1 — root causes (reproduced against the v16.1 build first)
- "ரவிக்கு 100 கொடுத்து இருக்கேன் வேற ரமேஷ்க்கு 2000 கொடுத்து இருக்கேன் வேற சுரேஷ்க்கு 50 கொடுத்து இருக்கேன்": v16 knew `கொடுத்தேன்/கொடுத்தது` but not the two-word spoken `கொடுத்து இருக்கேன்`, and `வேற` was not a separator, so the whole sentence was ONE piece. The "item N amount" quantity pattern then read 100 as the **quantity** and 2000 as the price (`× 100 ₹2,000`), and the sentence became the item name (offered as "Remember this item"). Fix: `normalizeSpokenVerbs` (a pre-pass in `parseCommand`) rewrites the two-word verbs to their one-word forms (கொடுத்து இருக்கேன்→கொடுத்தேன், வந்து இருக்கு/இருக்காங்க→வந்தது, வாங்கி இருக்கேன்→வாங்கினேன், போட்டு இருக்கேன், கட்டி இருக்கேன்…, plus Tanglish `koduthu irukken`), `வேற/வேறே/vera` are in `SEPARATOR_WORDS`, and money given to a named person never gets a quantity.
- "இன்னைக்கு சம்பளம் வந்து இருக்காங்க காசு வந்து இருக்கு 100": the verb was unknown, so the item became the entire sentence and the kind was asked. Now `வந்து இருக்கு` = money came = income; the item is `சம்பளம்`; no question.
- Sentence 1 (names, no amounts) cannot be saved — the app shows the "amount not found" confirm sheet and saves nothing.
- Never remember a sentence: `isSentenceItem` (> 3 words, > 25 chars, or a sentence verb) → entry is `longItem`; the item shown is short (`வரவு` / `செலவு`), the text goes into the note (≤ 80), the unknown-item card hides and unchecks "Remember this item", `setItemKind` refuses it, and `migrateV17` drops already-remembered sentences from `settings.itemKinds`.
- Toast: `clipText` (≈40 chars + "…"), `.t-line` clamped to 2 lines, `#toastMsg` max-height 9.5em.

### Part 2 — what was built
- **Data (all additive):** `settings.owes` (payables, "I owe X"), `settings.reminders` ({id,name,due,note,doneAt}), `settings.peoplePhones` ({nameKey: digits}). `migrateV17` adds them; `mergeBackups` unions them (a reminder done on the other phone stays done).
- **Ledger maths (`logic.js`):** `personTimeline` (credit sales, `paid-to`, `received-from`, kadan payments, owes), `personBalances` (signed, positive = they owe me; spellings of one person merge via the v15 name keys), `twoWayTotals`, `filterPeople`, `personLedger`. Reminders: `addReminder`/`markReminderDone`/`removeReminder`/`dueReminders` (due today or overdue, most overdue first; settled people are hidden)/`resolveDue`. WhatsApp: `reminderMessage` (4 languages) and `whatsappUrl` (`https://wa.me/<91+digits>?text=…`, no number → contact picker).
- **UI (`app.js` + `index.src.html`):** Credit tab: two tiles + pills + Book / People / Timeline; person ledger layer `#pledger` (back button closes it); Gave / Got / I owe dialog (`mv*`), Reminder dialog (`rem*`), phone dialog; Today strip `#dueStrip` above the date bar (hidden on other tabs; ✕ hides it for the session; ✓ Done is undoable).
- **Semantics:** "Gave" = an expense entry `paid-to` (cash/UPI); "Got" = first a kadan payment against what they owe, the rest an income entry `received-from`; "I owe" lives only in `settings.owes` (no cash moves). Bare `ரவி 2000 கடன்` stays a credit sale (they owe me); payables need கொடுக்கணும் / தரணும் / கடன் வாங்கினேன் / "I owe". "Done" on a reminder only closes the reminder; the balance is settled through the ledger.
- Tamil-first with English subtitles; ~50 hi/mr strings in `i18n.js`; 4 new FAQ entries in `help-core.js` (ta/en/hi/mr).

### Tests (v17)
- `tests/run.js` v17 block: Raja's three sentences, every compound verb, all separators, qty regression, long-sentence guard, payables, due hints, 2-way balances, timeline, ledger, reminders (due/overdue/done/settled), WhatsApp text/link, phones, migration, merge-restore, wiring, i18n, FAQ (4 languages).
- `tests/ui-v17.js` (also in `ui-smoke.js`; `--only-v17`): voice sentences (review of 3 lines, direct save of the income sentence, no-amount sentence), compact toast, long-sentence card, 2-way tiles/pills, GPay timeline (rows, +/− colours, badges), person ledger (net text, Gave/Got/UPI/note, wa.me href with Tamil text, saved number), reminders, Today strip (Done, WhatsApp, ✕, Undo), voice date hints, 360px / 320px no overflow, contrast scans (dark ×4 colours, light) in ta/en/hi/mr.

### Screenshots (360px)
`shot-v17-gpay-history.png`, `shot-v17-person-ledger.png`, `shot-v17-reminders.png` (+ `-dark` variants of the first and last).

### v17 limits (honest)
- Bare "ரவி 2000 கடன்" always means THEY owe me; say கொடுக்கணும்/தரணும் for what I owe.
- A sentence with only names (no amounts) still opens the confirm sheet.
- The Credit tab opens on the old book view (tiles are always on top); People / Timeline are one tap away.
- "Gave" entries count as money out in Today's expense; "Got" beyond the credit owed becomes income.
- WhatsApp goes straight to a contact only after the number is saved (📱); otherwise WhatsApp's contact picker opens. The message is a link to WhatsApp — the app cannot send it for you.
- A reminder disappears from the strip once the person's balance is settled.
- "100 ₹2000 something" still takes the first number as the amount (older quirk).

## v16.1 (Dec 1, 2026) — header fits on 360px phones with the 🔒 button
Known issue: with the PIN 🔒 button visible the shop name was cut ("இட்லி தோ…") on narrow phones, and the page was ~29px wider than a 360px screen (the quick-entry box had no `min-width: 0`, so the Save button and the bottom tabs were pushed off).
- `index.src.html` only (CSS) + `shopName.title` in `app.js`: `.quick input { min-width: 0 }` (no sideways scroll); at ≤420px the header is tighter (padding, button gap), the shop name may use **two lines** (clamped at 2, full name in the tooltip/`title`), at ≤380px buttons are 38px wide (44px tall) and the name 16px, at ≤340px 34px wide and 15px. Wider screens are unchanged except the small ≤420px tweaks. Header stays ≈60px tall (light and dark).
- Test: `tests/ui-v16.js` section 5 — at 360px (ta/en/hi/mr, light + dark, with and without 🔒), 320px and 390px: the shop name is not clipped (`scrollWidth ≤ clientWidth`, `scrollHeight ≤ clientHeight`), header buttons stay inside, page not wider than the screen, header ≤72px, buttons ≥44px tall. Screenshots: `shot-header-fix.png`, `shot-header-fix-dark.png` (360px, 🔒 shown).
- Limit: a very long shop name (about 30+ characters) still ends with "…" after two lines; the tooltip has the full name. Buttons are 38px wide on ≤380px screens (still 44px tall).

## v16 (Nov 30, 2026) — Tamil voice amounts, several amounts per sentence, review screen, ₹50,000 check
Bug from Raja (voice, Tamil): "பத்தாயிரம்" came out as 1,00,000; "இரண்டாயிரம்/ரெண்டாயிரம்/ஐயாயிரம்" unreliable; a long sentence with several amounts was not split ("கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன், ரெண்டாயிரம் இவனுக்கு கொடுத்தேன், நூறு ரூவா எனக்கு profit" gave 2 wrong entries and lost the 5000).

### Root cause (what the code did, reproduced with tests)
- The number parser itself already read "பத்தாயிரம்" = 10,000 (and 10,000 / 10000 / 10 ஆயிரம்). **We could not reproduce 1,00,000 from any text the parser is given; the most likely source is the phone's speech engine writing a different number** (e.g. "1,00,000" / "ஒரு லட்சம்" for what was said). Our side now (a) prefers the ₹10,000 reading when the phone's alternatives differ only by size (`pickBestAlternative`: −4 score per entry above ₹50,000) and (b) asks "₹1,00,000 சரியா?" before saving any single voice amount above ₹50,000.
- Real parser bugs found and fixed: "10 000" (space as separator) read as 0; "10000 ஆயிரம்" ×1000; Tanglish "paththaayiram" = 1000, "randaayiram" = 1000, "onbathu aayiram" = 1000; "naarpathu" = 10 (not 40), "pathinaindhu" = 5 (not 15), "aranooru" = 100; Tamil tens+ones ("இருபத்திரண்டு" = 20, "எண்பத்தொன்பது" = 19); "இருதாயிரம்", "அஞ்சாயிரம்", "ஒராயிரம்", "மூணாயிரம்" gave nothing; "இருபத்து ஐந்தாயிரம்" = 5020; a name before a Tamil amount ("கர்ணன் பத்தாயிரம் கடன்") was swallowed by the number.
- Sentence bugs: several persons with the amount in different positions ("X-க்கு 5000 கொடுத்தேன், 2000 Y-க்கு கொடுத்தேன்") dropped / merged entries (one even summed 5000+2000+100=7100); "profit" was not an income word; "Karnan ku 5000" (separate "ku") lost the person.

### What changed (`logic.js`)
- `groupDigits`, `expandThousandForms`, `expandTamilCompounds`, `laNumCanon` (all inside `stripNoise` / `tokenize`): Tamil "N + ாயிரம்" sandhi stems (ஒரா, இரண்டா, ரெண்டா, மூவா, மூணா, நாலா, நான்கா, ஐயா, அஞ்சா, ஆறா, ஏழா, எட்டா, ஒன்பதா, பத்தா, பதினைந்தா, இருபதா … எண்பதா, இருபத்தைந்தா …) → digits + ஆயிரம்; Tamil tens+ones compounds (21–99); Tanglish number words matched by sound ("pathinaindhu" = "pathinainthu"); "10 000" / "1 00 000"; a digit amount already ≥ the scale is not multiplied again (10000 ஆயிரம் = 10000; 1,00,000 லட்சம் = 1,00,000); "இருபத்து ஐந்தாயிரம்" = 25,000. லட்சம்/கோடி only count when said.
- `extractNumbersInOrder`: a non-number word never starts a number phrase.
- `splitByVerbs` (called from `parseCommand`): sentences are cut at commas, அப்புறம் / அதுக்கு அப்புறம் / மற்றும் / பிறகு / and … and after each verb (கொடுத்தேன், கொடுத்தான், வாங்கினேன், வந்தது, போடு, கழி, profit …) when more amounts follow. **Only when every piece that has an amount also has its own verb** are the pieces parsed one by one (result has `voiceSplit: true`); otherwise the older single-verb logic runs unchanged (so "ரவிக்கு 2000, முருகனுக்கு 350 கொடுத்தேன்", spoken math "200 plus 300 podu" and spend/earn pairs "30 கழி 50 வருது" behave as before).
- "profit" / "லாபம்" = income word (item லாபம்); "எனக்கு", "ஆனது/ஆச்சு" are filler. "இவனுக்கு / அவனுக்கு / இவர் …" (`UNCLEAR_PERSON`) = no name: the amount is saved, `customerName` empty, `note` = the word, flagged `person-unclear` (the review line asks "Who?"). "Karnan ku" (separate "ku") joins like "Karnanukku".
- `VOICE_CONFIRM_ABOVE = 50000`.

### What changed (app)
- `runCommand`: for **voice** input, if the sentence has ≥ 2 ready entries or any amount > ₹50,000 it does NOT save; `openVoiceReview` shows the **கேட்டதைச் சரிபாருங்கள் / Check what was heard** card: the heard text on top, one line per entry (big Income/Expense toggle, amount box, name/item box, ✕), one **அனைத்தையும் சேமி / Save all (n)** button, **Cancel**. Lines above ₹50,000 show "⚠ ₹1,00,000 சரியா? [ஆம், சரி]" and Save all stays disabled until confirmed or edited. Unknown items still go to the v15 Varavu/Selavu prompt and do not block the review. Saving goes through `commitParsed` (same code as before: Undo toast, staff wages, name matching). Typed lines are unchanged (saved at once).
- `bindV16`, `renderVoiceReview`, `saveVoiceReview`; 8 new hi/mr strings; Help: voice tip + a new FAQ entry (ta/en/hi/mr).

### Tests (v16)
- `tests/run.js` v16 block (~230 asserts): ~130 number forms (Tamil, Tanglish, Hindi, Marathi, digits, grouping, Tamil digits), command-level amounts, Raja's sentence in 4 phrasings, splitting cases, older behaviour kept, alternatives, wiring, i18n, FAQ in 4 languages.
- `tests/ui-v16.js` (also run by `ui-smoke.js`; `--only-v16`): the long sentence → review with heard text, 3 lines, nothing saved yet, edit/remove/flip/cancel, Save all; ₹1,00,000 guard (disabled → edit → confirm); normal Tamil amounts saved straight away; typed multi-entry unchanged; Tanglish two-person sentence; contrast scans (dark ×4 colours, light) in ta/en/hi/mr.
- NOTE: until v16 the full `ui-smoke.js` did not call `ui-v15.js` (the call had landed inside the `--only-v14` block). Fixed: the full smoke now runs v10 … v16.

### Screenshots (v16, 390×844)
`shot-v16-voice-review.png`, `shot-v16-voice-review-dark.png`.

### v16 limits (honest)
- What Chrome's speech engine writes (digits vs words, "1,00,000" for "பத்தாயிரம்") is outside our control; the ₹50,000 check and the editable review are the safety net. Unusual spellings the table does not know (e.g. a very rare sandhi) fall back to the old reading — type or edit the amount.
- Sentences where a verb is shared ("ரவிக்கு 2000, முருகனுக்கு 350 கொடுத்தேன்") use the older logic; a verb-less piece in a multi-verb sentence also falls back to it.
- "இவன்" style pronouns are saved with no name (the person must be typed in the review or the entry edited later).
- Review is for voice only; typed text never shows it.

## v15 (Nov 29, 2026) — one person in many spellings, hand merge, unknown items ask Varavu / Selavu
Asked by Raja ("do all of it"). Existing data is **never rewritten**: every match is computed when reading.

### 1. People: Ravi = ரவி = रवि = ravi = Ravii
- **Match key** (`logic.js`: `phoneticKey`, `nameKey`): Tamil, Devanagari (Hindi / Marathi) and Latin names are turned into one phonetic form: Tamil/Devanagari letters → Latin sounds (inherent “a”, virama/pulli, vowel signs, final schwa dropped in Devanagari), then folded: aspirates (kh gh th dh bh ph) → plain, voiced/unvoiced pairs (b/p, d/t, g/k), sibilants + affricates (s, sh, ch, j, z) → s, v/w, f/p, zh/l/ள/ழ, ee→i, oo→u, doubled letters collapsed, spaces/case/punctuation ignored. Examples that join: Ravi · ரவி · रवि · Ravii · RAVEE; Murugan · முருகன் · मुरुगन; Suresh · சுரேஷ் · सुरेश; Kumar · குமார் · कुमार; Karthik · கார்த்திக் · कार्तिक; "Ravi Kumar" · "ரவி குமார்". Names with no letters (e.g. an emoji, "—") fall back to the plain text.
- **Used everywhere a person is keyed:** kadan (credit) book and balances, kadan payments (`addKadanPayment`, paid flags, `markKadanPaid`), by-person totals (Today / Summary), the person filter, archive keep-rules, staff (voice wage "சுரேஷ்க்கு 300 கொடுத்தேன்" lands on staff "Suresh"; adding the same person twice is refused; two old duplicate staff cards show as ONE account with summed wages), `matchKnownName` (voice/typing resolves to the known name), and the entry form (a customer typed in another spelling is saved under the known name). **Not** used for suppliers or item names (they keep the old spelling-only key `plainKey`, so nothing is dropped or merged by sound).
- **Display name = the first one used** (earliest entry date/time; staff name wins for staff). Cards that joined several spellings list them in small text ("Same person: ரவி · रवि").
- **Hand merge** (⚙ Settings → **👥 People — merge the same person**; PIN needed when a PIN is set — new action `merge-people`): shows *suggestions* (names one letter apart or with the same consonants, e.g. Priya = பிரியா, which the key cannot join because Tamil adds a vowel), two pickers ("Keep this name" / "Same person — merge into it"), a confirm dialog that says nothing is deleted, and the list of merges with **Unmerge**. "Not same" hides a suggestion for good. Stored as records in `settings.peopleMerges` `[{id, from, into, fromName, intoName, at}]` (+ `peopleNotSame`); chains work link by link (unmerge one link and what was merged into it goes with it); loops cannot hang. Merge / unmerge are written to the edit & delete log.
- **Migration:** `migrateV15` adds empty `peopleMerges`, `peopleNotSame`, `itemKinds`; nothing else changes. Backup **merge-restore** unions merges (by id), not-same pairs, and remembered item answers (this phone's answer wins). Backups made by v15 open in v14 (unknown fields are ignored; people then simply show split again).

### 2. Unknown items: ask, don't guess income
- **Rule** (`needsKindChoice`): the parser had to *guess* the type (no podu/kazhi/minus/varavu/selavu word, not inherited from an explicit word earlier in the sentence) **and** the item is not in the menu or the known purchase words, and it is not a credit sale, payment to/from a person, wage or adjustment. Then it is **not saved**; a card appears under the entry box: item, amount, two big buttons **வரவு · Income · Varavu** / **செலவு · Expense · Selavu**, ✕ (don't save), and a tick **Remember this item** (on by default). Tamil / English / Hindi / Marathi labels.
- **Known words stay authoritative:** `podu` / `kazhi` (and போடு / கழி, minus, varavu, selavu …) → no prompt, and a remembered answer never overrides them. Menu items, the dishes the stall sells that have a picture (idli, dosa, vada, parotta, pongal, appam, poori, tea, coffee — also when they are not on the menu), known expense words (gas, milk, tomato, muttai …), credit (kadan) sales, "Ravi ku 200 koduthen" payments, wages: no prompt.
- **Multi-entry:** "5 idli, mango 50, guava 30" saves the idli at once (toast with Undo) and asks mango and guava separately; answering one never blocks the others; with Remember on, every waiting row with the same word is settled together.
- **Remembered per item word** in `settings.itemKinds` (`{ "banana": {kind, word, at} }`, key = lower-cased text): next time it is saved without asking. ⚙ Settings → **🧠 Remembered items** lists them with **Forget**.
- Limits: the pending prompt lives in memory (leave the app before answering and it is gone — nothing was saved); two unknown items in one piece without a comma/"and" ("banana 50 apple 30") are not split by the parser; "2 tea banana 50" still reads the 50 as tea's price (old parser behaviour).

### Manual (Help)
- The FAQ has three new answers in all four languages: *same person in two spellings → automatic + Settings → People → merge/unmerge (PIN)*, *why does it ask Income or Expense for "banana 50"* (podu/kazhi never ask, remember, Forget). Help screenshots were not regenerated (no screen they show changed).

### Tests (v15)
- `node tests/run.js` → all pass. Adds: 40+ spelling pairs that join, 7 that must stay apart; kadan/payments/people/staff/archive/backup behaviour with merged names; merge, chain, unmerge, loop safety, suggestions, not-same; staff duplicates; suppliers/items unaffected; ~45 unknown-item cases (asks, never asks, multi-entry, memory, explicit wins, applyKind); FAQ in 4 languages; i18n hi/mr for every new string.
- `tests/ui-v15.js` (also run by `ui-smoke.js`; `--only-v15`): old data in three scripts shows one credit card with the summed amount; payment under another script; by-person list + filter; staff duplicate refused + voice wage lands on the same staff; hand merge via suggestion + pickers, dialog, record, unmerge, "Not same", PIN rule; the prompt for "banana 50" (not saved, big buttons, remembered, podu/kazhi/known/credit never ask, multi-entry, skip, Forget, same-word rows settled together, Hindi/Marathi without Tamil); old data untouched; contrast scans (dark ×4 colours, light) of the prompt, People tool and merge dialog in ta/en/hi/mr.

### Screenshots (v15, 390×844, sample data — not in the zip)
`shot-v15-unknown-item.png` (prompt), `shot-v15-unknown-multi.png` (two unknown rows after a known idli), `shot-v15-unknown-item-dark.png`, `shot-v15-people-merge.png` (Settings → People with a suggestion), `shot-v15-people-merge-dialog.png`, `shot-v15-people-merge-dialog-dark.png`, `shot-v15-people-merged.png`.

### v15 limits (honest)
- The key is a *sound* match, not a dictionary: Tamil writes extra vowels (Priya ≈ பிரியா) and uses one letter for several sounds, so some real variants will not join by themselves (→ suggestions + hand merge), and two different names can collide (e.g. Raja / Rasa, Anand / Ananth). Hindi/Marathi/Tamil spellings were checked on ~25 common names only.
- Entries keep the name as typed (non-destructive); lists of single entries show it that way. Totals, cards and filters use the one person. New entries typed in another spelling are saved under the known name.
- Merges are per phone; merge-restore unions them, so a merge that was undone on one phone can come back from the other phone's backup.
- The unknown-item rule only covers typed / voice one-line entries (the entry form always asks the type).

## v14 (Nov 29, 2026) — themes (light / dark / auto + colour) and food pictures
Asked by Raja on a call. Nothing changes for existing users: the default is **Light + Brown**, exactly the old colours.

### Theme
- **Controls:** a small **🌙 / ☀️** button on the Today header right after the **?** help button (one tap = dark ↔ light), and a **🎨 Theme / தீம்** row in Settings under Language: **Light · Dark · Auto (phone setting)** and four big colour swatches **Brown (the old look) · Green · Blue · Maroon**. Mode and colour are independent. Labels ta/en/hi/mr, small English under; every swatch/button has an `aria-label`/`aria-pressed`.
- **Stored per phone** in its own key `kadai-theme-v1` = `{"mode":"light|dark|auto","accent":"brown|green|blue|maroon"}` — deliberately **not** in `kadai-tracker-settings-v3`, so backups / merge-restore never flip the look on another phone. Missing, corrupt or unknown values fall back to Light + Brown (no migration needed; v13 data is untouched).
- **No flash:** an inline script in `<head>` (before the stylesheet) reads the key and sets `data-theme` / `data-theme-mode` / `data-accent` on `<html>` before the first paint, plus the accent colours as inline custom properties, and updates `<meta name="theme-color">` (browser bar = header colour of the chosen theme). Auto uses `prefers-color-scheme` and follows the phone live. The same script is inlined in `help.html` (a unit test checks the two copies are identical), so the manual follows the app's theme (same origin storage).
- **How dark works:** the stylesheet was converted mechanically: every hard-coded tint/ink colour became a variable (`--b-<hex>` for backgrounds/borders, `--t-<hex>` for text, `--surface`, `--*-t` text variants of income/expense/danger/profit/saffron/coffee). In light the variables hold the **old hex values exactly** (unit test), `html[data-theme="dark"]` swaps them. Buttons that are white-on-colour keep their colour. Accent colours (header, tab bar, selected chips) come from the script. Inline `style="color:#9B1C1C"` in HTML/app.js now use the variables. SVG menu pictures are unchanged.
- **Demo / Watch:** the practice shop (`?demo=1`) takes `&theme=mode.accent` from the URL (the player passes the app's current theme) and never saves it; the Theme step in the manual switches the practice shop to dark by itself.
- **Contrast:** dark text pairs are unit-tested to WCAG ≥ 4.5 (ink/muted on page, card, tint; green/red/blue/amber text on their tints; white on every accent header/button); `tests/ui-v14.js` also scans the rendered text of 14 screens (Today, list, Credit, Shop, Recipes, Suppliers, Summary, Settings, entry form, PIN pad, payment dialog, Help menu + section, toast) in dark for all four colours and 3 languages (≥ 4.5) and in light Green/Blue/Maroon (≥ 2.7: a few tiny 11 px English sub-labels such as the "Credit" badge are that low in the old Light look too — left as it was).
- Header: 4 buttons now fit (icon buttons 44 px, shop name truncates with “…”); with the 🔒 lock button (PIN set) a long shop name is cut shorter. Tested to stay on screen.

### Food pictures
- Hand-made inline SVG in `app.js` (`ICONS`): idli, dosa, vada, pongal, tea, coffee (existing) plus **parotta, appam, poori** (new), a neutral **dish** (unknown sale) and **basket** (unknown expense). No files, no network → works offline; ≈ 3 KB added.
- `logic.js` `foodKey(name…)` matches Tamil / English / Hindi / Marathi / Tanglish names (`idly`, `vadai`, `porotta`, `puri`, `पराठा`, `ஆப்பம்` …); the menu button uses the item id first, then the name.
- Shown (34 px) in the **entry list** (every row), the **entry form** (beside the item field, changes as you type), the **menu / price list editor** (40 px, changes when you rename) and the Today menu tiles. Pictures only appear for those 9 dishes by name; other items get the neutral icon. Default menu is unchanged (still 6 items) — a user adds Parotta/Appam/Poori in Settings → menu.

### Manual (Help)
- First setup has a new step 5 “Theme” (highlights the Theme row; Watch switches the practice shop to dark), a tip about the pictures, and the FAQ has “How do I change to dark mode or another colour?” and “My item has no picture.” — all four languages. The manual itself (Read, Watch player, `help.html`) is themed (dark + accent). Screenshots were regenerated (the Settings screen and header changed; setup picture now marks Language + Theme).

### Tests (v14)
- `node tests/run.js` → all pass (adds: pre-paint script behaviour in a sandbox — defaults, corrupt values, saved dark/green, Auto light/dark, persistence, never touches entries/settings, demo URL theme, identical copy in help.html and before the stylesheet; every variable defined for light (= old hex) and dark; contrast maths; the 4 accents; button placement; food-key matching in 4 languages and neutral fallbacks; SVG per food; no external images).
- `tests/ui-v14.js` (also run by `ui-smoke.js`; `--only-v14`): default look unchanged, 🌙/☀️ toggle, saved + reload, **no flash** (theme attribute set before `<body>` exists), Settings modes/swatches (big), Auto with emulated phone setting changing live, Hindi/Marathi labels without Tamil, header buttons on screen, dark/light contrast scans, food pictures in list/form/menu editor, help manual + Watch demo + help.html in dark, Watch never saves the theme.

### Screenshots (v14, 390×844, sample data — not in the zip)
`shot-v14-dark-today.png`, `shot-v14-dark-settings.png`, `shot-v14-colour-picker.png` (Light + Blue), `shot-v14-food-list.png`, `shot-v14-food-form.png`, `shot-v14-food-menu.png`, `shot-v14-dark-help.png`, `shot-v14-watch-theme.png`, `shot-v14-dark-list.png`, `shot-v14-help-page-dark.png`. Written by `tests/ui-v14.js`.

### v14 limits (honest)
- The installed-app (PWA) splash / manifest `theme_color` stay brown (static manifest); only the in-page browser bar colour follows the theme.
- A few old tiny English sub-labels have lowish contrast in Light (unchanged from before); dark and the new accents were checked by script, not by an accessibility audit on a phone. Only Chrome (headless) was used.
- Food pictures are simple cartoons for 9 dishes; other items get a neutral icon. No photos, no upload of pictures.
- Theme is per phone (not in backups) on purpose.
- Marathi / Hindi theme wording was written by the builder — worth a native read-through.

## v13 (Nov 29, 2026) — user manual inside the app: Read + Watch + printable help.html
For non-tech family and workers. Everything works in **Tamil / English / Hindi / Marathi** (big text, the chosen language with small English under it; English mode shows English only).

### What it is
- **Help button:** a small **?** on the Today header (before the lock button) and **📖 Help — user manual (Read / Watch)** at the top of Settings open a full-screen manual (`#help` overlay, `KadaiHelp.mount(..., {mode:"app"})`). The manual follows the app language; the language chips on its first screen change only the manual.
- **12 sections:** first setup (language, PIN, business-day end, menu prices, recipes, minimum stock, combos), adding a sale/expense by typing, voice (podu/kazhi, many entries in one sentence, names, kg, maths, how to allow the mic), undo/edit/delete, kadan with part payments, suppliers, stock & wastage, galla (cash box) check, summaries & WhatsApp, backup/restore (merge), installing the app, FAQ/troubleshooting (8 questions). Each has short numbered steps, tips and ONE annotated screenshot whose red numbers match the step numbers.
- **Read:** the section list → a section (screenshot, steps, tips). The Android Back button goes section → list → closes Help (`closeTopLayer` asks `KadaiHelp.back()` first).
- **Watch (the "video"):** 10 sections have a green **Watch** button. It opens a player with a **practice shop** (the real app, in an iframe, `index.html?demo=1&lang=xx`) that plays the steps by itself: a yellow spotlight 👆 on the button/field, a big caption (small English under it), the demo taps and types the example sentences, a progress bar, **⏮ previous · ⏸/▶ pause · ⏭ next · 🔊 sound on/off**, and optional spoken narration with the browser's `speechSynthesis` (voice codes ta-IN, en-IN, hi-IN, mr-IN; if the phone has no voice for the language the sound button shows a note and the captions carry the lesson). Install and FAQ are read-only sections (no demo).
- **Practice shop never touches real data:** in demo mode (`?demo=1`) an inline script in `<head>` replaces `localStorage`/`sessionStorage` with an in-memory copy seeded from `KadaiHelp.demoSeed(lang)` (sample idli/dosa/tea sales, a credit customer, a supplier, low stock), the service worker, install prompt and Back-button handling are switched off, a "DEMO" ribbon shows, the help buttons are hidden, and the toast stays visible. Closing the player drops everything. The parent page only reads and clicks inside the iframe.
- **help.html** (https://galla.rajalabs.in/help.html, `?lang=ta|en|hi|mr`, `#kh-s-<section>` deep links): the same manual as a normal web page for sharing on WhatsApp: **Print / Save PDF** (the browser's print dialog; the print stylesheet hides buttons) and **Share link** buttons, contents list, all pictures. No Watch inside help.html (it needs the app); each section links to the app.
- **Offline:** the service worker (cache `kadai-<build>`) now also caches `help.html`, `help-core.js` (network-first like the app) and `help-img-<lang>.js` (cache-first, they only change with a build). Precaching the help files is best-effort — a failed fetch never blocks installing the app. The Watch practice shop is the cached app page itself, so it also works offline.
- **Page weight:** index.html grew by only ~5 KB (buttons, overlay, demo bootstrap). `help-core.js` is fetched only when Help is opened; pictures only for the language in use (≈ 280–375 KB per language, WebP q50, 390×844).

### Why not a real MP4/WebM
The GitHub connector's `push_files` cannot upload binary files and there is no other free permanent host that needs no new account, so a recorded video could not be shipped. The live tour is the substitute; it is always in the user's language and always matches the current version of the app (unlike a stale recording). Regenerate screenshots after UI changes: `node tools/make-help-shots.js` then `node build.js`.

### Tests (v13)
- `node tests/run.js` → all pass (adds: 12 sections × 4 languages × every title/lead/step/tip/Q&A non-empty, Hindi/Marathi/English never contain Tamil, Tamil text does, every typed example parses to the entries the manual promises — count, total, income/expense, name, credit, every selector the demo uses exists in the app, demo seeds are valid, built files and SW list the help files, one WebP per section per language, size budget, no tokens).
- `tests/ui-v13.js` (also run by `ui-smoke.js`): ? and Settings entry, 12 cards, Read a section with its picture, Back layers, Hindi/Marathi/English: no Tamil in the menu, all 12 sections, the Watch captions, narration voice code and the practice shop; Watch play / pause (counter holds) / next / previous / sound toggle / finish, narration spoken (stubbed engine), highlight present, **real entries byte-identical after the demo**, the practice shop has its own storage; a fast walk of all 10 demo sections in all 4 languages (every highlighted item exists and is on screen); help.html in 4 languages (12 sections, pictures, no Tamil in hi/mr, no sideways scroll, deep link); offline manual + practice shop through the service worker.

### Screenshots (v13, 390×844, practice data — not in the zip)
`shot-v13-help-menu.png` (Help menu, Tamil), `shot-v13-read.png` / `shot-v13-read-top.png` (a Read section: picture + steps), `shot-v13-watch.png` (Watch player mid-demo with the yellow spotlight), `shot-v13-help-page.png` (help.html). Written by `tests/ui-v13.js`.

### v13 limits (honest)
- **No real video file** (see above) — the "video" is a live guided demo + captions + optional narration.
- Spoken narration depends on the phone: Tamil/Marathi voices are often not installed; then the captions (and a small note) are all there is. Not tested with real phone voices — only with a stubbed engine in headless Chrome.
- The demo shows voice by typing the example sentence (a recorded mic session cannot be replayed); the real mic needs Chrome + internet as before.
- Screenshots are static per build — rerun `tools/make-help-shots.js` after any UI change (the unit test only checks that one picture per section per language exists). Hindi/Marathi example sentences in the demo are parser-tested; the Marathi/Hindi wording of the manual was written by the builder and is worth a native read-through.
- The practice shop needs the app page itself (cached once or online). help.html alone has no Watch.
- Back-button layering (player → section → list → Help) is only tested in headless Chrome, not on a physical Android phone.

## v12 (Nov 29, 2026) — galla vs old dues, partial payments, Back button, storage guard, business-day cutoff, merge restore
Raja's six daily-use problems. For each: what v11 already did, then what v12 changed. All new strings are ta/en with Hindi + Marathi in `i18n.js`; Today stays as before (only a thin "after midnight" hint line appears between 12 and the cutoff hour, and a banner when storage is ≥ 75 % full or a save failed).

### 1. Galla vs old customer kadan / supplier dues
- **v11 already** added "credit repaid in cash today" to the galla (via a `creditPaidAt`/`creditPaidVia` flag on the sale) and subtracted supplier cash payments, with UPI excluded and the optional "also log as expense" link not double counted.
- **v12:** that logic now runs on real payment records (`settings.kadanPay[]`, see 2), so it also works for part payments and a payment dated Today or Yesterday. A payment made today for an OLD credit sale adds its **cash** part to today's *Expected cash* ("+ Credit repaid in cash"); it is **not** today's sales / Varavu (Income stays ₹500 for a ₹500 credit sale made earlier, whatever day it is repaid). A supplier payment paid in **cash** subtracts from the galla ("− Supplier paid in cash"); if it was logged "also as expense" it is counted once, as the expense. UPI (customer or supplier) never touches the galla. `gallaFigures(entries, settings, date, { kadanPay })`.
- Exact numbers (unit tests): opening ₹1000, cash sales ₹300, a cash expense ₹60, old kadan received today ₹500 in cash (+₹150 by UPI) → expected = 1000 + 300 + 500 − 60 = **₹1740**, today's sales stay ₹500 (300 cash + 120 UPI + 80 credit). Then an old supplier due paid ₹1000 in cash (₹700 by UPI) → expected **₹740**; if ₹200 of that is logged "also as expense" it is counted once (expense ₹260 in total) → expected **₹540**. Browser test: opening 1000, supplier ₹400 (linked expense) + ₹100 (unlinked) cash → **₹500**; a ₹500 credit repaid ₹200 cash + ₹300 UPI → galla **+₹200**, Income unchanged.

### 2. Partial payments (customer kadan and supplier)
- **v11 already:** supplier payments were already partial (bills and payments with a running balance). Customer kadan was all-or-nothing ("paid" flag).
- **v12 customer kadan:** Credit tab → *Receive payment* opens a small dialog: amount (defaults to the full balance), **Cash / UPI**, Today / Yesterday, optional note, live "₹300 left after this" / "this clears the whole credit". Over-paying is refused. Payments are `kadanPay[] = {id,name,key,amount,method,date,note,at}`; payments are applied **oldest credit first** per customer (`kadanBalances`), the balance shows as "Paid ₹200 / ₹500", the last payments are listed under the customer ("Recent payments received", 🗑️ to delete, PIN-gated like mark-paid), and at ₹0 the customer leaves the book. The older `creditPaid / creditPaidAt / creditPaidVia` fields on the sale are **derived** from the payments (`syncCreditFlags`, idempotent, run on every save), so lists, "By person" and summaries keep working. Undo on the toast removes the payment. Audit log has "paid" (with remaining) and "unpaid".
- **Supplier:** unchanged model, plus a *Pay full balance* button and the book shows "Settled" at ₹0.
- **Migration** (`migrateKadanPay`, runs on load and on restore/merge): every v11 sale with `creditPaid: true` becomes one full payment record with its old date and Cash/UPI; nothing re-opens. Old backups (flags only) merge correctly (unit-tested).

### 3. Android Back button
`history.pushState` guard (`setupBackButton`): the page holds a "base" entry and a "top" entry; Back (popstate) closes **one layer at a time** — dialog → PIN pad → confirm card → entry modal → entry form → Settings → quantity picker / add menu → voice listening → calculator → inline Shop forms → supplier detail → Shop sub-section → person filter → tab → Today. Only at the **Today root** with nothing open: first Back shows "Press Back again to exit"; a second Back within 2.5 s leaves the app natively (pops the base entry). After 2.5 s the guard is re-armed, so a stray Back never closes the app. Any tap re-arms it too. Does not touch the service worker (it only uses `history`) or the speech code (Back while listening just stops it). Works in the installed PWA (standalone window uses the same history stack). Browser tests drive `history.back()` in Chrome; real-phone behaviour can differ slightly by Android version/launcher — see limits.

### 4. Storage (localStorage ≈ 5 MB)
- **Meter:** `storageUsage` counts all keys of this app at 2 bytes/char against 5 MB (a conservative, early estimate). Settings → *Phone storage* shows a bar, % and MB, entry / edit-log / stock-move counts. ≥ 75 % amber, ≥ 90 % red; a gentle banner on Today ("Phone storage is getting full: 84 %" with Back up now / Free space / Later; *Later* hides it 24 h).
- **Save failures:** `saveStore` catches `QuotaExceededError`: first it compacts (edit log to the newest 100 lines, manual stock moves older than 180 days) and retries; if it still fails the entry **stays in memory and on screen**, a red banner says it could not be saved with a **Back up now** button, and the next successful save clears it. (If the app is closed before that, the unsaved entry is lost — hence the loud banner.)
- **Caps / compaction:** audit log was already capped (500); *Free some space* trims the log and old manual stock moves; `compactSettings` is unit-tested.
- **Archive months older than N** (3 / 6 / 12 / 24): Settings → Phone storage. PIN-gated; dialog shows the cut-off date and how many entries; step 1 **saves the archive file**, step 2 (locked until step 1) **removes them from the phone**. Customers who still owe (and anything linked to their unpaid credit) are never archived; stock counts are preserved; payments of archived credits go with them. The file is a normal backup — Restore → Merge brings the months back.

### 5. Post-midnight closing (business day)
- Settings → *Business day ends at*: 12 AM (old behaviour) … 6 AM, **default 3 AM** (`dayCutoffHour`). `todayISO()` is now the **business day**: before the cutoff hour, "Today" is still yesterday's date. This drives Today, the galla, summaries, WhatsApp text, new-entry dates and the Today button; the date auto-rolls at the cutoff (also on resume). Between 12 and the cutoff a small 🌙 "After midnight — still counting for the date above" hint appears under the date; it disappears when you move to another date.
- **Yesterday tag:** the entry form has a Today / Yesterday chip row (the label shows the date), the galla card has Today / Yesterday chips, and the payment dialog has the same. Yesterday on the form respects the existing PIN rule for past entries.
- `calendarDay()` is the plain calendar date; the cutoff is clamped to 0–6.
- **Heads-up:** existing users get the 3 AM default, so entries between 12 and 3 AM now land on the previous day (that is the point). Set 12 AM to go back. The UI tests run at any hour (they use a fake clock for the after-midnight cases) but run `ui-smoke` between 00:00 and 03:00 IST only if you accept date-sensitive timing.

### 6. Restore: Merge vs Replace
- Settings → *Restore or merge a backup* → choose the file → dialog with counts: entries in the file / on this phone, "+N new · M updated · K already here → T total". **Merge (recommended, first button)** dedupes by entry id and the **newer `updatedAt` wins**; nothing on this phone is lost; payments, suppliers, stock moves, combos, galla days and audit log are merged by id (galla: the other phone's day fills only missing fields). **Replace everything… (danger)** needs the PIN (if set) plus a second confirmation; this phone's PIN is kept.
- **Safety copy:** before any Merge, Replace or Undo, a `kadai-tracker-before-restore-….json` file is downloaded and a snapshot is kept inside the app (`kadai-tracker-prerestore-v1`); Settings shows **Undo last restore** (PIN-gated) while a snapshot exists.
- Two phones: export on each, then Merge each file into the other (or into one phone). Merging the same file twice adds nothing.

### Tests (v12)
- `node tests/run.js` → **2357 passed, 0 failed** (v11's 2138 kept — two v11 tests were made date-independent because they hard-coded a date / stamped "now" — plus the v12 block: business-day cutoff, exact-number galla vs old dues, partial payments, migration, storage, compaction, archive, merge incl. v11-format backups, i18n).
- `node tests/ui-smoke.js` → passes; new `tests/ui-v12.js` covers Back layers + exit warning, partial kadan cash/UPI + galla, supplier part payments + galla, fake-clock business day (hint, Yesterday tag, setting), storage banner + `QuotaExceededError` simulation, archive (PIN, two steps), merge of two phones' backups via the file input (dedupe, newer wins, safety copy, undo, Replace confirm), Hindi/Marathi no-Tamil on all new screens, v11 → v12 migration. `node tests/ui-smoke.js --only-v12` runs just that file. The v10/v11 UI tests were adapted to the new payment dialog.
- Dev bug the browser test caught: the new dialogs opened *behind* Settings (z-index) — fixed (`#dlg` z-index 30) and now asserted with `elementFromPoint`.

### Screenshots (v12, 390×844, test data only — not in the zip)
`shot-v12-partial.png` (partial payment dialog), `shot-v12-merge.png` (restore merge dialog over Settings), `shot-v12-bizday.png` (business-day setting), `shot-v12-bizday-today.png` (after-midnight hint on Today, fake clock 1:30 AM), `shot-v12-storage.png` (Settings meter at 84 %), `shot-v12-storage-banner.png` (Today banner). Written to `/workspace/kadai-tracker/` by `tests/ui-v12.js`.

### v12 limits (honest)
- **Merge** cannot know about deletions: an entry deleted on one phone comes back if the other file still has it. Stock is recomputed from the merged entries plus manual stock moves; if both phones recounted stock the counts can differ — re-count once after merging. Settings other than the lists above (menu prices, shop name, PIN) stay as on this phone.
- The 5 MB figure is an estimate (real quota varies by Android browser; it can be more or less). The app measures its own keys only plus other keys of the same origin. If the browser itself refuses writes sooner than 100 %, the red banner is the safety net. An entry that could not be saved is lost if the app is closed before a backup is taken.
- Archive keeps every customer who still owes, and anything from the same customer's credit chain, so it can archive less than expected. Galla history of archived days is lost (only the file keeps it).
- Partly paid credit: `personTotals` / "unpaid credit" in some summaries still treat a partly paid sale as wholly unpaid (the Credit tab and galla use the exact remaining balance).
- Back button: tested in desktop Chrome with `history.back()`; real Android (especially older WebView/PWA launchers) should be checked once by hand. Android's own gesture-back animation is not customised. Pressing Back while an installed PWA has nothing left to close exits as the OS decides after the second Back.
- Default cutoff 3 AM changes rollover for existing users; shops open after midnight can set 12 AM.
- The owner attachment `2da29c85….txt` (AI prompt) was private and unreadable for the builder; v12 follows the six issues as restated in the brief. Firebase / online sync is still **not** part of the app.

## v11 (Nov 28, 2026) — undo + audit log, galla check, supplier due, min-stock + wastage, 7/30-day summary, combos
Everything new lives in Shop / Summary / Settings. Today only gains one thin row of combo buttons, and only if you set some up. Data is additive: a new `migrateV11` adds the fields below to old settings and never wipes anything.
New settings fields: `auditLog[]` (newest first, max 500), `deviceName`, `galla{ "YYYY-MM-DD": {opening, actual} }` (pruned to 120 days), `suppliers[]`, `supplierTx[]`, `combos[]` (max 3). Stock items keep `minAlert`; wastage is a stock move with `reason`.

1. **Undo (5 s) + audit log.** The Undo toast now lasts exactly **5 s** (`UNDO_MS = 5000`, was 8 s) with a thin countdown bar. One tap on Undo reverses the whole save: multi-line voice / quick entries (`removeMany`), quick menu taps, and combos (`multi`). Stock follows automatically because stock sync is a reconcile (`syncAutoStock`): edit, delete and undo all roll the recipe stock back (verified by tests). **Audit log** — Settings → "Edit & delete log" (Settings already needs the PIN when one is set), read only: edit (changed fields old → new), delete, restore (undo of a delete), mark-paid; each with date, time (IST) and the **device / person name** (Settings → "This phone / person name"; empty = no name). Scope decision: form edits, deletes, mark-paid and restore are logged; the qty +/- stepper is logged only for entries from past dates (today's quick fixes are free and would flood the log); creating entries is not logged.
2. **Galla (cash box) check** — Summary tab. Opening cash is entered once per day (yesterday's actual is offered with one tap). **Expected = Opening + cash sales + credit repaid in cash that day − cash expenses − supplier payments paid in cash.** Choices: only `payMode = cash` counts; UPI and credit sales/expenses never count; **kadan repayments** count when marked paid as *Cash* (the mark-paid dialog now asks Cash / UPI; old data and "UPI" are handled — `creditPaidVia`, default cash, on the local IST day of `creditPaidAt`); **staff wages / advances and stock purchases** are normal cash expenses so they come out of the box; **wastage** is a non-cash cost so it does not. Enter the actual cash to see **Short ₹x / Extra ₹x / matches**. The WhatsApp daily summary gets a "Cash box" block (opening, expected, actual, short/extra) in the chosen language when anything was entered.
3. **Supplier due book** — Shop → Suppliers; completely separate from customer kadan. Suppliers (name, phone), **bills** (what you owe) and **payments** (cash / UPI / bank), balance per supplier and total due; a negative balance shows as advance. Deleting a supplier or a transaction needs the PIN (same gate as stock). **No double counting:** bills are memo only and never become expenses. A payment is *not* an expense by default (you may have logged the purchase already; an unlinked cash payment is simply cash out in the galla). Tick "Also log as an expense" to create one expense entry linked to the payment (`source: "supplier"`, cash/UPI) — profit counts it once, the galla counts it once (via the entry), and deleting the payment removes the linked expense. Linked payments are never counted again as supplier cash.
4. **Min stock + wastage** — Shop → Stock. Each item has an "Alert when stock is at or below" level (✏️ Change, PIN-gated like other stock edits). Low items get a red **LOW** badge there, the existing yellow low-stock banner, and a small red dot on the Shop tab only (nothing added to Today). **Wastage**: "Wastage" button → item, quantity, reason (spoiled / leftover / spilled / other), optional loss ₹ (pre-filled from the last purchase price of that item). Stock goes down (may go negative: the count may just be behind). **Profit treatment (decision):** a loss amount creates one expense entry flagged `nonCash` (`source: "waste"`), so it **reduces profit** but is **not cash out of the galla**, and no stock move is created from it (so it is not deducted twice). Leave the loss empty when you already logged the purchase as an expense — the wasted stock was then already paid for. Recent wastage is listed with a delete button (PIN) that restores the stock and removes the cost entry.
5. **7 / 30-day summary** — Summary tab, "Last 7 / 30 days": total sales, total expenses, net profit (masked like the rest when the PIN hides profit), a small per-day sales bar chart and the top-selling items; ending on the date being viewed. Credit sales count as sales on their sale date (same as the rest of the app).
6. **Combo tiles** — Settings → "Combo buttons": up to 3 combos, each a name (optional; empty = "2 Idli + Tea") plus lines of menu item × count. On Today they show as one compact row of buttons (hidden when none) with the menu-price total; one tap logs every line as a cash sale at the current menu prices (merging into today's matching line, like the menu tiles), deducts recipe stock, and shows the 5 s Undo that reverses the whole combo. No separate combo price (decision: keep prices in the menu only). Lines whose menu item was deleted are dropped.

Languages: every new string has Tamil + English and Hindi + Marathi entries in `i18n.js` (the completeness unit test covers them); Hindi/Marathi screens show no Tamil in the smoke test.

### Tests (v11)
- `node tests/run.js` → **2138 passed, 0 failed** (v10's 1907 untouched + v11: audit diff/records, galla figures incl. kadan and supplier cash, rolling summary, suppliers, min-stock, wastage, combos, migration, built-file checks, i18n).
- `node tests/ui-smoke.js` → passes locally; new `tests/ui-v11.js` covers: 5 s undo (still undoable at 4 s, gone by ~5.8 s), one-tap undo of a two-line quick entry, combo editor (max 3), combo tap + recipe stock + undo (whole combo, only last tap), audit edit/delete/restore/mark-paid with device name and read-only view, galla (expected 740, Short/Extra, WhatsApp text, Cash/UPI mark-paid, yesterday's carry-over), 7/30-day totals and top list, min-stock LOW badge + Shop dot, wastage (stock, cost prefill, nonCash entry), supplier bill/payment/balance, linked payment = exactly one expense, delete restores, v10→v11 settings migration, Hindi without Tamil on the new screens.

### Screenshots (v11, 390×844, test data only — not in the zip)
`shot-v11-galla.png`, `shot-v11-supplier.png`, `shot-v11-weekly.png`, `shot-v11-combos.png`, plus `shot-v11-settings.png` (combo editor), `shot-v11-audit.png`, `shot-v11-stock.png` (LOW badge, wastage list). Written to `/workspace/kadai-tracker/` by local smoke runs.

### v11 limits (honest)
- The audit log is local to this phone like all data (shared with the backup JSON); anyone who knows the PIN can read it, and it cannot prove who held the phone — "who" is just the device/person name typed in Settings. Older edits (before v11) are not in it.
- The galla check is as good as the entries: cash sales logged as UPI, forgotten expenses or cash taken out without an entry show up as Short. Opening cash is typed, not carried automatically (only offered).
- Supplier book has no due dates, reminders or per-bill matching; a payment lowers the total balance only.
- Wastage with an empty loss only reduces stock (no profit effect); with a loss it is a profit cost but not cash.
- Combos use menu prices; they only log cash sales (tap-and-edit afterwards for UPI/credit).
- Firebase / online sync is **not** part of v11 (data is still only on the phone — backup reminder from v10 applies).

## v10 (Nov 28, 2026) — owner PIN, offline app, automatic stock, backup reminder
Built from the two AI audits Raja approved (no PIN, no PWA, stock not auto-deducted, manual backup). All v9 features unchanged; Tamil-first UI with English under everything, Hindi + Marathi for every new string.

**1. Owner PIN (Settings → Owner PIN).** Optional 4-digit PIN. When on, these ask for it: Settings, backup restore, changing stock (add / use / new item), editing recipes, seeing profit (Today profit tile and Summary show `₹ ••••` and tap-to-unlock), Shop → Margins and Staff/wages (replaced by a lock card), sharing the day summary to WhatsApp (it contains profit), marking credit paid, **editing/deleting past entries** and **adding entries to a past date**. Not needed: today's own new entries (dated today *and* created today) — add, edit, delete, undo, quantity +/−, voice and typing all stay free. Unlock lasts 3 minutes of use (sliding), the 🔒 header button locks at once, and the app locks again if it was in the background for more than a minute.
- Storage: `settings.pin` = `{salt, hash, iter, q, qSalt, qHash, failCount, lockUntil, resetAt}`; salted, iterated (2000×) SHA-256 in pure JS (verified against Node `crypto` in tests; works on plain http too). The PIN and the recovery answer are never stored in plain text.
- Wrong tries: 5 free, then the pad locks for 30 s, doubling each round up to 15 min.
- **Forgot PIN (no data is ever lost):** (a) answer the recovery question chosen when the PIN was set (4 questions, 4 languages) → choose a new PIN; (b) no answer → "Start the 24-hour wait" (warning screen says entries/stock/settings are kept); after 24 h the PIN can be removed. A correct PIN cancels a pending reset. Restoring a backup keeps this phone's own PIN.
- The language buttons are on the PIN screen shown for Settings, so a worker can still change language while locked.
- **Honest limit:** it is a deterrent for family/workers, not bank security. Everything lives in `localStorage` on the phone; someone with Chrome devtools / a rooted phone can read or edit it, and "clear site data" wipes the app *and* the PIN (that is why the backup reminder exists).

**2. Installable offline app (PWA).** `manifest.webmanifest` (standalone, `start_url`/`scope` `./` so it works under the GitHub Pages root), icons 192, 512 and maskable 512, `sw.js`.
- Service worker is **network-first**: only same-origin GETs of the app page (folder URL / `index.html`) and `manifest.webmanifest` are handled; every request is revalidated (`cache: "no-cache"`), 4 s timeout, then the saved copy is used (offline). Everything else — Google speech, other origins, `sw.js` itself — is never touched, so voice cannot be broken by the worker (unit test runs the worker in a sandbox and checks this).
- Never stale forever: cache name is `kadai-<build>` where the build id is a hash of everything that ships; old `kadai-*` caches are deleted on activate; no `skipWaiting` on install. When a new version is installed behind a running page (or the page's own build-id check sees a different build) a green banner says **"புதிய பதிப்பு தயார் — தட்டி புதுப்பிக்கவும் / Update available — tap to refresh"**; tapping sends `SKIP_WAITING` and reloads once. Page checks for updates on open, when the app returns to the foreground and every 30 min.
- Install banner from Chrome's `beforeinstallprompt` (dismiss remembered 7 days; hidden while the backup banner is showing so the screen stays free).
- Icons are also **inlined as `data:` URIs** in the manifest and `<link rel=icon>` because the GitHub push tool cannot upload binary files; the real PNGs are in `icons/` in the zip/local folder (`python3 tools/make-icons.py`).
- Root files on the site: `index.html`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `README.md`, `source/`.

**3. Stock auto-deduct (Shop → செய்முறை / Recipes).** Per menu item: ingredient + quantity per one item sold (kg items can be entered in gram, litre in ml). Stored in `settings.recipes = {menuId: {since, lines:[{stockId, qty}]}}` (qty in the stock item's base unit).
- Selling deducts; the Today row shows "🥣 மாவு −0.05 கிலோ". `L.syncAutoStock` **reconciles** all managed stock moves (those with `entryId` + `auto:true`) against the entries after every save, so add, edit, quantity +/−, delete, **undo**, restore and unit changes all stay consistent and a reload never double-counts. Manual "Use stock" moves are never touched.
- Purchases: voice/typed expenses naming a stock item with a compatible unit (kg↔gram, dozen→count; aliases such as maavu/flour/atta, milk, sugar, tea powder, oil, gas) add stock; deleting/editing the expense reverses/adjusts. Expenses created from the stock screen are linked to their stock move (`entry.stockMoveId`), so deleting that expense also removes the stock-in.
- **Migration:** `L.migrateV10` on load adds `recipes:{}`, `autoStockSince` (= day of first v10 launch), `lastBackup`, `backupSnoozeUntil`, `pin:null`. Old sales are never deducted retroactively: a recipe counts only sales dated on/after its `since` (the day it was first saved; editing keeps it), purchases only on/after `autoStockSince`. Existing stock counts are not rewritten.
- Stock can go negative (shown red with "add your real stock") — sales never get blocked.

**4. Backup safety.** Daily banner (not backed up *today*, there is data; "Later" snoozes 4 h) → **one tap** builds the backup JSON and uses the Web Share API with a file (WhatsApp / Drive / Gmail on Chrome Android); if sharing is unavailable it downloads. Closing the share sheet does not count as a backup. `settings.lastBackup` (ISO) is shown in Settings ("கடைசி காப்பு / Last backup", Asia/Kolkata) with buttons "Share or save backup" and the old "Download backup". Backup file version is 5 (includes recipes/last backup; the PIN hash is part of settings in the file).

**Tests (v10).** `node tests/run.js` → 1907 checks (1636 old + v10 logic, i18n completeness for every new string, SW/manifest consistency, SW sandbox). `node tests/ui-smoke.js` → old flows + `tests/ui-v10.js`: PIN (set, mismatch, wrong/right PIN, gating of settings/stock/recipes/restore/margins/wages/past entries, language on PIN screen, recovery answer, lockout, 24 h reset, turn off), recipes (deduct, qty edit, delete, undo, purchase, reload idempotence, migration), backup (banner, share file, AbortError, download fallback, last-backup line), PWA (manifest + PNG icons, SW registered, cache named by build, offline reload + offline entry, install banner, update banner with a bumped build served by the test server, tap → new build + old cache deleted, network-first on reload; against the live URL it checks `sw.js`/manifest instead), Hindi screens free of Tamil.

**Known limits (v10).** 4-digit PIN = deterrent only (see above). SW needs https (GitHub Pages is) and a first online visit; iPhone Safari has no install banner (Share → Add to Home Screen) and no file Web Share on old iOS. Web Share with a file works on Chrome Android only. Auto-in only for expenses whose item name matches a stock item. A recipe needs a stock item with a known unit; units must be of the same family. No cloud sync yet — the backup file is the only copy off the phone.

## v9 voice fix (Nov 23, 2026)
Raja: “VOICE WORK AGA MATUKU” — voice stopped working on his Android Chrome after v8.

### Root cause
v8 opened a **second microphone stream** (`getUserMedia` with echoCancellation / noiseSuppression / autoGainControl, plus an `AudioContext` level meter) at the same moment as `SpeechRecognition.start()`, and the setting was **ON by default**. On Android Chrome only one capture can own the mic: recognition then gets `audio-capture`, or silence and ends with no result. On first use, two permission requests (getUserMedia + speech) also raced. The v8 “retry without the meter” only ran if the meter stream had already been created, so the common case (the error arrives before getUserMedia resolves) just stopped with “could not capture audio”. In addition, the no-speech countdown (5.5 s) started at the tap, so a first-use permission prompt could time out before the mic even opened, and the v8 hold-mode quick tap stopped after ~450 ms.

### What changed
- Voice is the v7 path again: **SpeechRecognition only. `app.js` contains no `getUserMedia` or `AudioContext` call** (unit test checks the source and the built `index.html`; the smoke test mocks `getUserMedia` and asserts it is never called).
- The noise filter / real meter is removed. The optional **sound pulse** (Settings → Voice, **default OFF**, key `micPulse`) is a CSS animation driven only by the recognition’s own `onaudiostart / onsoundstart / onspeechstart / onspeechend` events.
- **One-time migration** (`voiceFixV9` flag): every phone that saved v8 settings gets the meter off (`noiseFilter` dropped, `micPulse:false`) and **tap mode**; later choices (e.g. Hold) are kept.
- **Tap mode is the default.** Hold mode no longer breaks tapping: a press shorter than 600 ms behaves like a normal tap (keeps listening, stops on silence; tap again to stop); a long press stops on release.
- Visible state line above the transcript: “மைக் திறக்கிறது… Chrome அனுமதி கேட்டால் Allow / Opening the mic… tap Allow” → “🔴 கேட்கிறேன்… / Listening… speak now” → “🔴 கேட்கிறது / Hearing you…”, with a pulsing ring on the mic. Interim words show live; after stop the box shows “கேட்டது / Heard: …”.
- **Bilingual error for every onerror code** (Tamil/Hindi/Marathi + English line): `not-allowed` (steps: 🔒 in the address bar → Permissions → Microphone → Allow, or Chrome ⋮ → Settings → Site settings → Microphone → this site → Allow, then reload), `service-not-allowed` (update Chrome / Google voice typing / not Incognito), `audio-capture` (another app such as a call or WhatsApp voice is using the mic), `network`, `no-speech`, `language-not-supported`, plus `no-start` (mic never opened in 20 s). `aborted` (our own stop) is silent. A read-only `navigator.permissions.query({name:"microphone"})` shows the allow-steps at once if the site is blocked (it never opens the mic).
- Permission-safe timers: the 5.5 s no-speech countdown starts when the mic actually opens (`onstart/onaudiostart`), not at the tap; a first-use permission prompt gets up to 20 s.
- `new SpeechRecognition()`, its setup and `start()` are in try/catch (an exception shows the error and resets the button); any old recognition is aborted before a new one; `onresult` is guarded.
- Language: `rec.lang` is `ta-IN / en-IN / hi-IN / mr-IN` for the Tamil / English / Hindi / Marathi modes (or the voice-language chip), checked in the smoke test.
- `maxAlternatives = 5` and the best-alternative pick are kept (they don’t touch the mic).

### Tests (v9)
- Unit: **1636 passed, 0 failed** (+ v9: no getUserMedia/AudioContext in app.js or index.html, start() in try/catch, every error code in 4 languages with the allow-steps, error-code mapping, permission-safe timeout logic incl. hold, speech language per mode).
- UI smoke (local + live): **passed**. New mocked-SpeechRecognition page: migration of v8 settings (meter off, tap), default tap path saves “tea 20 glass 10 rupees” = ₹200 picking the best of two alternatives, listening/hearing states and interim + heard text, `getUserMedia` and `AudioContext` called **0** times, `maxAlternatives` 5, `continuous`, `rec.lang` per mode, each error (not-allowed, service-not-allowed, audio-capture, network, no-speech) shows its bilingual message, a throwing `start()` is handled, a 6.5 s first-use permission prompt does not fail, hold-mode quick tap and press-and-hold both save, no JS errors.
- Screenshots: `/workspace/kadai-tracker/shot-v9-listening.png`, `/workspace/kadai-tracker/shot-v9-mic-error.png` (mock data, not in the zip).

### Limits
- A headless mock cannot prove real Android audio; it proves the app no longer opens a second mic stream and handles every event/error path. Raja should reload the page once (or close and reopen the installed app) so the new version loads.
- If Chrome previously got a “Block” for the mic on this site, voice stays blocked until it is allowed in site settings — the new message gives the steps.

## v8 (Nov 19, 2026)
Raja tested v7 on Android (Tamil voice note): the header showed the Hindi shop name in Tamil mode and the date was cut off; he wants the language buttons to say Tamil/English plainly, kg quantities (“20 கிலோ தக்காளி ஆயிரம் ரூபா” = ₹1000, not 20×1000), add/subtract/multiply/divide in Tamil, Hindi and Marathi slang, better hearing in a noisy shop, and money given to people (a worker, a named person) to show in the list at once.

### Bug fix: shop name / date line
- Root cause: Settings pre-fills the shop name in the current language. Opening Settings in Hindi, switching to Tamil, then Save stored the Hindi default as if typed. Now **any of the four default names** (ta/en/hi/mr) counts as “default”, so the header always follows the language; only a name the user really typed is kept as typed. Phones that already stored the Hindi default are fixed automatically on load (no data change needed). Switching language with Settings open refreshes the field.
- The date line wraps instead of being cut with “…”.

### Settings
- Language buttons: `தமிழ் / Tamil`, `English`, `हिंदी / Hindi`, `मराठी / Marathi`. Every Settings item has the small English line under it in Tamil/Hindi/Marathi (menu editor fields included).
- New Voice section: **Tap to talk** (default) or **Hold to talk**, and **Noise filter + sound level meter** (on by default), with the tip “hold the phone close to your mouth”.

### Units and quantity
- Entries have qty + unit (kg, gram, litre, packet, dozen, piece, glass), recognised in Tamil, Tanglish, Hindi, Marathi and English (`கிலோ/kilo/किलो`, `கிராம்/gram/ग्राम/ग्रॅम`, `லிட்டர்/litre/लीटर`, `பாக்கெட்/packet/पैकेट/पाकीट`, `டஜன்/dozen/दर्जन/डझन`, `பீஸ்/pcs/नग`…).
- `qty + unit + amount` → the amount is the **total** (“20 கிலோ தக்காளி ஆயிரம் ரூபா” = expense ₹1000, qty 20 kg, ₹50/kg). A per-unit rate multiplies: “கிலோ 50 ரூபா”, “50 rupay kilo”, “₹50 per kg”, “kilo ka 40” (even in the next comma part).
- Purchases (tomato, onion, potato, milk, sugar, tea powder, eggs…) default to expense; menu items (tea, idli…) keep the old sale/price logic (`tea 20 glass 10 rupees` = ₹200).
- “ஒரு கிலோ தக்காளி” (no price) opens the form with the qty and kg already chosen; the form has unit chips (கிலோ kg, கிராம் gram, லிட்டர் litre, பொட்டலம் packet, டஜன் dozen, எண்ணம் piece, கிளாஸ் glass).
- The list shows “20 கிலோ (kg) × ₹50”; CSV has `QtyUnit`, `Category`, `Calc` columns; the WhatsApp summary lists purchases with kg.

### Spoken arithmetic (4 languages + slang)
- × : `into, times, x, ×, பெருக்கு, பெருக்கல், guna, गुणा, गुणिले, पट`; ÷ : `divide, வகு, வகுத்தல், bhaag, भाग, भागिले`; + : `plus, கூட்டு, சேர்த்து, jod, जोड, बेरीज, अधिक`; − : `minus, கழி (between numbers), ghata, घटा, वजा, उणे`.
- “50 into 3 tea” = ₹150 sale (qty 3 × ₹50); “200 plus 300 podu” = income ₹500; “500 கழி 120 selavu” = expense ₹380. The toast and the list row show the calculation (“🧮 50 × 3 = ₹150”).
- A sentence with only math (“1000 வகு 4”) shows a **calculator card** (1000 ÷ 4 = ₹250) with Save as income / Save as expense; nothing is saved until a button is tapped.

**Operator precedence (decided, documented):**
1. A spend/earn pair phrase (“30 kazhi 50 varudhu”) is checked first in each part and stays a pair (v6 behaviour).
2. Separators split first (comma, and/um/aur/ani…), so “add 20000 and minus 500” = two entries (+20000, −500).
3. An operator word **directly between two numbers** is arithmetic; × and ÷ before + and − (“100 plus 50 into 2” = 200). So “add 20000 minus 500” = one income of ₹19,500, and “500 கழி 120” alone = calculator card (380).
4. Add/subtract verbs that are not math words (`podu, போடு, add` at the start, `selavu`) are never operators, so “20000 podu 5000 kazhi” stays two entries.
5. For menu sale items the old price-closeness logic still decides price vs qty; for other items a number before a unit word is the qty and the other number is the total.
6. Payments to people are detected after math.
7. A name alone is not credit and not a payment.

### Money to / from people
- Paid out → expense with the person’s name, category “கொடுத்தது / Paid to”, visible at once in Today: “ஒருத்தனுக்கு பத்தாயிரம் கொடுத்தேன்”, “முருகனுக்கு 350 கொடுத்தேன்”, “muruganukku / murugan ukku 350 kuduthen”, “Ravi ko 400 diye”, “रवीला 400 दिले”, “paid Ravi 400”.
- Worker / wage / advance words (வேலைக்காரன், worker, naukar, कर्मचारी, கூலி, पगार, advance…) → category wage (கூலி / முன்பணம்).
- If the name matches a staff member in Shop → Staff (fuzzy, e.g. “murugen” → Murugan), or a wage word is used and there is only one staff member, the payment is **also recorded in that staff member’s wage book**. Undo removes both.
- Received: “ரவி எனக்கு 500 கொடுத்தான்”, “Ravi ne 300 diya”, “got 300 from Ravi”, “रवीने 300 दिले” → income “பெற்றது / Received from”.
- Several in one sentence (with or without commas) → one row each.
- **By person** card on Today and Summary: given / received / credit per name; tap a name to filter Today’s list to that person (“✕ Show all” clears). Names typed before are matched fuzzily so spellings stay consistent.

### Noisy shop (voice)
- `maxAlternatives = 5`: the app keeps Chrome’s alternative transcripts and picks the one that parses into the most sensible entries (amount, known item, unit), not just the first.
- Hold to talk: press and hold the mic, release to stop; no silence auto-stop while held.
- ~~A separate mic stream with noise constraints drove a live level meter.~~ **Removed in v9 — it broke voice on Android (see v9).**
- Misheard item words are fixed to the nearest known item (“tomatto” → tomato) by edit distance.

### v8 limits (honest)
- Chrome’s speech recognition on Android uses its **own** microphone capture; the noise-suppression constraints apply to the meter stream and may not change what Google hears. The real gains in a crowd are: phone close to the mouth, Hold to talk, and picking the best of 5 alternatives.
- Marathi speech recognition is weaker than Tamil/Hindi; iPhone still has no voice (typing works).
- Fuzzy fixing only covers known item and person names; an unknown item said wrongly is saved as heard (Edit/Undo).
- Tamil dative names (“-க்கு”) are found by suffix rules plus a block list of non-person words (பில், கரண்ட், வீடு…); a new non-person word may be read as a name once.
- The same person in two scripts (“Ravi” and “ரவி”) shows as two rows in By person.
- Arithmetic follows the precedence above; a phrase like “add 20000 minus 500” is one entry of 19,500 (say “and” to get two entries).

### Screenshots (v8, 390×844, headless test data only — not in the zip)
- Settings in Tamil (bilingual language buttons, Voice section): `/workspace/kadai-tracker/shot-v8-settings-ta.png`
- 20 கிலோ தக்காளி ₹1,000 row with “20 கிலோ (kg) × ₹50”: `/workspace/kadai-tracker/shot-v8-kg.png`
- Calculator card for “1000 வகு 4”: `/workspace/kadai-tracker/shot-v8-math.png`
- Payments: filtered to one person + By person card: `/workspace/kadai-tracker/shot-v8-people.png`

## v7 (Nov 18, 2026)
Raja’s Tamil voice note: voice asked for options twice; “20000 போடு” should add, “கழி” should subtract, a name said with an entry should be saved with it, several items in one sentence should work, and he wants Hindi, Marathi and English modes with small English text under everything in the non-English modes.

### Direct save — no confirm step
- Voice and the type box now **save immediately**. A toast lists what was saved (`+₹100 டீ ×10 · 👤 ரவி`, `−₹30 செலவு`, margin for pairs) with **Undo** (8 s, removes everything from that sentence) and **Edit** (one entry → opens the edit form; several → highlights the rows to tap ✏️).
- The editable sheet appears **only when no amount can be read** (e.g. `somethingweird`).
- New parser `parseCommand(text, {menu})` in `logic.js` (old `parseUtterance(s)` / `parsePairDeal` are unchanged and still tested):
  - Add words: போடு / podu / add / varavu / வரவு / डालो / जोड़ो / जमा / टाका / घाला / आया …
  - Minus words: கழி / kazhi / minus / selavu / செலவு / खर्च / घटाओ / दिया / वजा / काढा …; `minus 50 discount` keeps the old negative adjustment.
  - Names: `ரவி பேருக்கு`, `Ravi peruku`, `Ravi ke naam`, `Ravi ka/ko`, `रवीच्या नावावर`, `रवीचे / रवीला`. The name is saved in `customerName` and shown in the list (👤), edit form, CSV and the WhatsApp summary (“By name” section). A name alone stays **cash**; it becomes **credit (kadan book)** only with a credit word (கடன் / kadan / udhaar / उधार / उधारी / likh do / எழுது).
  - Multi-entry: splits on commas and on and / um / அப்புறம் / aur / और / ani / आणि, and also on repeated name markers or item+amount groups when people speak without pauses (the owner’s exact two-name sentence saves 2 rows).
  - Numbers: Tamil compound/colloquial words (இருபதாயிரம், அம்பது, நூத்தம்பது, லெட்சம்), Hindi (सौ, हजार, बीस, पचास, डेढ़, ढाई, “दो सौ”), Marathi (शंभर, दोनशे, दीडशे, पन्नास, वीस), romanized Hindi/Marathi (sau, hazaar, pachas, shambhar), Devanagari digits, `20 हजार`, `20k`.
  - Paired phrases (`30 ரூவா கழி 50 ரூவா வருது`) still save both sides and show லாபம் ₹20.

### Language mode (Tamil / English / Hindi / Marathi)
- First-run picker (big 4-button overlay) and a Language section in Settings ⚙. Stored as `settings.lang`; existing users simply see the picker once — no data change or migration needed (old settings without `lang` load fine).
- Switches every label, button, tile, caption, toast, error, form, modal, Shop/Credit/Summary text, date format, placeholders, and the WhatsApp summary text (`daySummaryTextLang`).
- Sets speech recognition to `ta-IN` / `en-IN` / `hi-IN` / `mr-IN` (the mic language toggle also has हिंदी and मराठी).
- Tamil, Hindi and Marathi show a **small English subtitle** under every label; English mode shows English only. Item names are stored in Tamil (unchanged data) and translated only for display (`itemLabel`).
- Devanagari-safe font stack (Noto Sans Devanagari, Mukta, Hind, then system), weights still capped at 700.

### Screenshots (v7, 390×844, headless test data only — not in the zip)
- Today in Tamil: `/workspace/kadai-tracker/shot-v7-today-ta.png`
- Today in Hindi (Devanagari labels + English subtitles): `/workspace/kadai-tracker/shot-v7-today-hi.png`
- Toast after the owner’s two-name sentence (Saved ✓ (2), +₹100 டீ · 👤 ரவி, +₹50 வடை · 👤 குமார், Edit / Undo): `/workspace/kadai-tracker/shot-v7-multi-toast.png`

### v7 limits
- **Marathi speech (`mr-IN`)** in Chrome is noticeably weaker than Tamil/Hindi; Marathi speakers may get better results with हिंदी recognition or typing. Typed Marathi parses fine.
- Still the browser Web Speech API; iPhone/Safari voice is unsupported (type instead).
- A single small number with a menu item is read as a quantity (≤ 20, e.g. `5 idli`) and a bigger one as the amount (`100 tea` = ₹100). Say “rupees/ரூபா/रुपये” to force an amount.
- “one hundred and fifty tea” (English words with “and”) reads as 100 × 50; use digits or “150”.
- Stored item names stay Tamil; the menu editor’s first field is still the Tamil/local name.

## v6 (Nov 18, 2026)
Raja’s review of v5: features and voice are good; next he wants natural stall talk like “30 ரூவா கழி 50 ரூவா வருது” saved as both a spend and a sale in one step, a slimmer Today screen (speak once, tap once to save), and clearer pictures instead of emoji.

### Paired spend/earn phrases
One spoken or typed sentence can become **two ledger entries saved together**: an expense (what went out) and a sale (what came in), with the margin shown as **லாபம் ₹N**.

Examples that parse this way:
- `30 ரூவா கழி 50 ரூவா வருது`
- `30 ரூபாய் போச்சு 50 வந்துச்சு`
- `30 pochu 50 vandhuchu`
- `thakkali 30 ku vaangi 50 ku vithen`

Tamil and Tanglish verb forms: கழி, கழிச்சு, போச்சு, போனது, வாங்கினேன், வாங்கி, kazhi, pochu, vaangi; வருது, வந்துச்சு, வித்தேன், varudhu, vandhuchu, vithen. Currency words include ரூவா / ரூபாய் / ruva. `கழிவு` (discount) is **not** treated as a pair. `5 idli 3 tea` and `தக்காளி 3 கிலோ 90` stay as they were. If no item is named, the two rows are labelled செலவு / வரவு; if an item is named (தக்காளி, onion, …) both rows use that item. Data keys are unchanged (`kadai-tracker-v3`); these are ordinary income and expense rows.

### Minimized Today UI (first principles)
Daily work is “speak once, tap once to save.”
- Today = totals card + **one giant centered mic (பேசு)** + a single type box + picture menu tiles.
- Sale / Expense manual forms sit behind a small **+ / மேலும்** control. All previous features stay reachable (tabs, gear, forms, Shop).
- **Voice = 2 taps:** mic, then the confirm card’s big green **✓ சேமி** (auto-focused). Edit and Cancel are small secondary actions.
- **Menu tile sale = 1 tap** (adds qty 1) with a 5-second Undo toast. Long-press a tile to reveal 1/2/5/10 chips, then tap a chip to add that many.
- IDs used by tests (`#btnIncome`, `#btnExpense`, `#micBig`, `#qtyPick`, `#confirmSave`, …) are kept.

### Inline SVG illustrations
Emoji tiles were replaced with self-contained inline SVGs (no network): இட்லி, தோசை, வடை, பொங்கல், டீ, காபி, plus icons for income, expense, Today, Credit, Shop/stock, and Summary. Flat style, readable at small size, drawn for the light/warm theme. Tamil-safe font stack and weight cap at 700 are unchanged.

## v5 UI redesign (Nov 18, 2026)
Raja tested v4: it works, but the UI needed to be much nicer and easier for non-tech shop people. v5 is a visual/UX redesign only. **No features were removed. Data keys and entry shape are unchanged** (`kadai-tracker-v3` / `kadai-tracker-settings-v3`).

- Warm stall theme (cream paper `#F3E6D0` / `#FFFBF4`, dark ink `#1C120C`), high contrast for sunlight, rounded cards, subtle shadows, consistent spacing. Tuned for 360–412px wide phones.
- **Tamil-safe font stack** (no webfont network request): `"Noto Sans Tamil", "Noto Sans Tamil UI", "Hind Madurai", "Catamaran", "Mukta Malar"`, then known system Tamil UI fonts (`Nirmala UI`, `Latha`, `Tamil MN`, `Tamil Sangam MN`), then `system-ui, sans-serif`. Generic families (`ui-sans-serif`, a bare `sans-serif`) are never placed ahead of a real Tamil UI font — on some systems that picked a display face like **Oi** for Tamil at heavy weights, which rendered as unreadable blobs. All `font-weight: 800` / `900` in `index.src.html` and `app.js` are capped at **700**.
- Bilingual labels kept: Tamil large, English small underneath.
- **Today screen:** one totals card at the top (வரவு green / செலவு red / லாபம் blue when positive, red when negative) with large numbers; payment split line; compact low-stock alert; three huge primary buttons — **+ வரவு (Sale)**, **− செலவு (Expense)**, **🎤 பேசு (Speak)**; one-line parse box; picture-style quick-menu tiles (இட்லி 🍘, தோசை 🥞, வடை 🧆, பொங்கல் 🥣, டீ 🍵, காபி ☕) with price on each; qty 1/2/5/10 as big chips plus − / +; today’s entries as simple cards (item, tags, qty, large amount, ✏️ / 🗑️).
- **Bottom navigation** with 4 large icon+label tabs: இன்று Today, கடன் Credit, கடை Shop, சுருக்கம் Summary. Settings is a gear icon in the header (not a fifth tab). Tab *ids* and JS hooks are unchanged; only visual order/layout changed.
- **Forms open as bottom sheets.** Inputs are at least 18px with 56px touch targets. Number fields use `inputmode="decimal"` (not `type=number`) so Tamil number words still work. Advanced fields (bulk rate, vehicle, adjustment/note) are collapsed under **மேலும் / More**, which sits in the sticky sheet footer with payment chips and Save so it is never covered. More auto-expands when bulk, vehicle, note, or a negative amount is already set, and when the சரிகட்டு chip is used.
- **Toast:** after save, `சேமிக்கப்பட்டது ✓`. After a confirmed delete, `அழிக்கப்பட்டது / Deleted` with an **Undo** action for 5 seconds (re-adds the same entry id). The bilingual delete confirm dialog is still required first.
- CSS must hide author `display:flex` panels when the `hidden` attribute is set: `.sheet[hidden], .confirm[hidden], … { display: none !important; }`. Without this, an invisible sale sheet intercepts taps.

## Features
All v3 and v4 features are kept.

### v3 (still here)
- Bilingual labels everywhere: Tamil on top, small English under.
- Sales (வரவு) and expenses (செலவு); qty, unit (kg / kilo / gram / litre / glass / plate / packet…), unit price, bulk-rate calculator, vehicle number, required note on minus amounts.
- Tamil and Tanglish number words, including v3.1 aliases adopted in v4: padhimoonu, padhinaalu, padhinanju, embadhu, naappadhu, iruvathu, ombadhu.
- Wider stall vocabulary (idli/itli/iddly, dosai/thosai, vadai, chaya, kaapi, paal, maavu, tomato/thakkali, vengayam, gas/diesel/petrol, vithadhu, vaangunadhu, selavu, kuduthen, varavu, …).
- Edit/delete with Tamil confirm; daily totals always recomputed; week (Mon–Sun) and month; top-selling; one-line and voice entry with confirmation (never auto-saves); editable transcript; uncertainty markers; voice initial ~5.5 s timeout, restart cap 3, bilingual errors including iPhone/Safari “please type”.
- Quick menu qty 1 / 2 / 5 / 10 and +/−; multi-item lines like `5 idli 3 tea` in one confirmation card.
- Payment cash / UPI / credit (கடன்) and kadan book; WhatsApp eod summary; CSV; JSON backup/restore.

### Phase 2 shop management (from v4, still here)
Kept on a **கடை / Shop** tab so the Today screen stays simple. Three sections inside: Stock, Margins, Staff.

- **Stock:** default items மாவு, பால், வாயு சிலிண்டர், சக்கரை, டீ தூள், எண்ணெய் (qty, unit, low-stock threshold). Add stock (purchase) can optionally also log an expense; Use/reduce stock does not. Custom items can be added. Low-stock alerts (qty ≤ threshold) for items that have actually been tracked; a compact banner also appears on the main totals area (tap it to open Stock).
- **Item margins:** each menu item has a making/ingredient cost per unit (defaults from the Phase 2 file: idli ₹3.5, dosa ₹12, vada ₹5, pongal ₹12, tea ₹4, coffee ₹6; legacy menus without a cost get these by item id). Shows unit profit and %; and today’s profit from sales after ingredient cost (qty × cost vs sale amount). Costs are editable on this tab and in Settings.
- **Staff wages:** staff list with daily and weekly rates. Record daily wage, weekly wage, or advance. Paid wages and advances are ledger expenses and therefore included in செலவு / profit. Unpaid wage entries increase பாக்கி (balance owed to staff) until paid. Advances reduce the balance (negative means the staff member still has advance outstanding).

## What was taken from Raja’s two HTML files (v4, still applies)
### v3.1 file (similar to our v3, likely ChatGPT/Gemini from our code)
Compared against our v3. Our v3 was already more complete (multi-item parse, uncertainty markers, restart cap, bilingual error box, +/− qty, build script). Adopted only genuine extras:
- Extra Tanglish number-word aliases: `padhimoonu` (13), `padhinaalu` (14), `padhinanju` (15), `embadhu` (80), `naappadhu` (40), `iruvathu` (20), `ombadhu` (9).
- Confirmation hint wording: “edit if misheard”.
Not adopted from v3.1 (would have been a step backwards): the simplified parser, toast-only voice errors, no restart cap, no multi-item “5 idli 3 tea”, no uncertainty highlighting, no +/− qty, no dedicated voice-error panel.

### Phase 2 file (stock / margins / wages, but it had dropped voice and other v3 features)
Took the *ideas* and default data, then implemented them properly on top of our v3 (voice, confirmation, kadan, summary, build script all kept):
- Default stock commodities and low-stock thresholds (extended with sugar and tea powder as requested).
- Default making costs on menu items.
- Staff wage rates, and the rule that paying a wage is a செலவு.
- Low-stock alert copy and a dedicated stock/margins/staff area (placed under one Shop tab so Today / Credit / Summary stay).
Not adopted as-is: the Phase 2 file’s unbound “add stock” button, static demo stock with no add/use, margins that could not be edited, no per-day sales profit, no advances or balance owed, demo staff preloaded, a parser that auto-saved without confirmation, missing voice/kadan/summary, and separate storage-only keys (we still *read* those keys to migrate).

## Tests (v8)
Run from `/workspace/kadai-tracker`:

    node tests/run.js
    node tests/ui-smoke.js

Results on 19 Nov 2026 (IST, Asia/Calcutta), after v8:
- Unit tests: **1588 passed, 0 failed** (the 1271 v7 tests unchanged + v8: kg/gram/litre/packet/dozen in 4 languages, total-vs-rate, qty-only → form, spoken × ÷ + − in Tamil/Tanglish/Hindi/Marathi/English, math-only card, precedence rules, payments given/received/wage/advance/3-in-one, person totals, CSV QtyUnit, summary kg lines, fuzzy items/names, best-alternative pick, Devanagari word-start rule, i18n completeness for all new strings).
- Headless Chrome UI smoke: **passed** locally and against https://rajasudalai81-ai.github.io/. v8 adds: Hindi→Tamil Settings save keeps the Tamil header, stored Hindi default shows Tamil, typed name kept, date line not truncated, bilingual Settings, Hold-to-talk setting, the 20 kg ₹1000 entry, per-kg rate, “ஒரு கிலோ தக்காளி” form with kg chip, “50 into 3 tea” toast calc, `500 கழி 120 selavu`, `200 plus 300 podu`, calculator card + save, `25 गुणा 4 चाय`, the 3-person payment sentence, staff wage linking + undo, By person card + filter, Summary By person. Note: puppeteer-core now lives in `/workspace/tools/pupt` (the old `/tmp/pupt` was wiped).

Earlier (v7, 18 Nov 2026):
- Unit tests: **1271 passed, 0 failed** (the 630 earlier tests unchanged + v7: add/minus words in 4 languages, names, multi-entry, Hindi/Marathi/romanized number words, Devanagari digits, paired phrases, credit linking, labels, WhatsApp summary in 4 languages with names, CSV name, and an i18n completeness check that every English UI string has Hindi + Marathi).
- Headless Chrome UI smoke: **passed** locally and against https://rajasudalai81-ai.github.io/ (`node tests/ui-smoke.js https://rajasudalai81-ai.github.io/`). Covers the first-run picker, direct typed save with Undo/Edit, `20000 போடு` / `500 கழி`, the owner’s two-name sentence, `5 idli 3 tea`, the no-amount fallback sheet, the pair phrase, switching to Hindi (no Tamil UI text visible, hi-IN speech), Marathi (mr-IN), English (English only), plus the older menu, long-press, delete, kadan, Shop, staff and legacy-data flows. Local runs also write the `shot-v7-*.png` screenshots.

Earlier (v6):
- Unit tests: **630 passed, 0 failed** (previous 536 + v6 pair-phrase cases: the four example sentences, Tamil/Tanglish verb and number-word forms, item names, negative margin, ledger totals லாபம் ₹20, and non-pairs such as `5 idli 3 tea`, `selavu diesel 500`, `minus 50 discount`, `கழிவு 50`).
- Headless Chrome UI smoke: **passed** (viewport 390×844). Covers the giant mic / + form path, 1-tap menu add, long-press qty 5, paired `30 kazhi 50 varudhu` confirm with auto-focused Save, plus existing sale/expense, confirm, Shop, and kadan flows.

Smoke notes for the next agent: Tamil combining marks are dropped by Puppeteer’s `page.type` — use the `fill()` helper (input events). Fixed tab bar can cover buttons at 390×844 — use `scrollIntoView` + `evaluate` clicks. `#btnIncome` label is “Sale” (assert `/Sale|Income/i`). Form title is still “New income”. `.sheet { display: flex }` overrides UA `[hidden]` unless the `!important` rule above is present.

## Known limits (Raja’s review)
These are the main problems Raja is seeing. Items **1, 2 and 4** are still the most important to fix next (a free Firebase-style online database would address 1 and 2 together, and a permanent host would address 4). v5 is a UI redesign and does **not** fix these.

1. **Multi-phone sync இல்லை (biggest problem).** All data lives in that one phone’s browser (`localStorage`).
2. **Browser cache / phone change loses data.** Manual JSON backup is the only safety net today.
3. **Voice is weak.** Browser Web Speech API (`ta-IN` / `en-IN` / `hi-IN` / `mr-IN`; Marathi weakest), not ChatGPT-level recognition. Weak in stall noise; **iPhone / iOS Safari** is unreliable — the app tells people to type instead.
4. **Hosting** — fixed in v7: permanent GitHub Pages link https://galla.rajalabs.in/ (older ship.page drops expire).
5. **No password.** Anyone with the link can open the app on the stall phone and add or delete entries there.
6. **Not yet tested on a real Android phone.** Computer tests pass. Button size, mic permission, and noisy-stall voice still need a check on Raja’s Android phone.
7. **Stock does not auto-deduct from recipes.** Sales of idli do not automatically reduce மாவு; use the Use button (or a later ingredient-recipe feature). Deleting a purchase expense later also does not auto-reverse the stock move.

## Phase plan
- **Phase 1:** voice timeout + cap + bilingual errors, editable transcript, wider Tanglish vocabulary, uncertainty markers, single-source build script, quick-menu qty, multi-item confirmation. Done (v3).
- **Phase 2 – Shop management:** stock, low-stock alerts, item-level making cost and daily item profit, staff wages / advances / balance. Done (v4).
- **v5:** UI redesign for non-tech shop people, plus a same-day Tamil font-stack / weight-700 cap so bold Tamil stays readable.
- **v6:** paired spend/earn phrases, minimized Today (2-tap voice, 1-tap menu), inline SVG tiles. Not a cloud/sync phase.
- **v7:** direct save with Undo/Edit, names on entries, multi-entry sentences, Tamil/English/Hindi/Marathi modes with English subtitles, permanent GitHub Pages link.
- **Phase 3 – Advanced features (still to do):**
  - Multiple phones with separate staff accounts
  - Owner and employee permissions
  - Cloud synchronisation (Firebase / Supabase / similar)
  - AI-powered voice entry (not just the browser STT)
  - Automatic weekly and monthly reports
  - Deeper item-level profit using full ingredient recipes (auto stock deduct)

## Phone install steps
Open the link in Chrome > tap ⋮ (top right) > Add to Home screen > Add. Use the icon from the home screen. Export a JSON backup before changing phones or clearing browser data.
