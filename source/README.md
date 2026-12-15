# கடை கணக்கு — Kadai Tracker

Tamil / English / Hindi / Marathi sales and expense tracker for a Mumbai-area idli / dosa / tea stall.

Live: https://galla.rajalabs.in/
User manual (printable, any language): https://galla.rajalabs.in/help.html

Open `index.html` on a phone (or the public link). Data stays in that phone's browser (`kadai-tracker-v3`). Older entries still load.

## Build

`logic.js`, `app.js`, `i18n.js` (Hindi/Marathi UI text) and `index.src.html` are the single source of truth. Do not edit the inlined scripts inside `index.html`. After changing `logic.js`, `app.js`, or `index.src.html`, assemble the one-file app with:

    node build.js

That writes `index.html` once, with each source file inlined a single time.

## Main path
- Typing is the most reliable way to enter values.
- Tamil, English and Tanglish number words work (நூறு, nooru, ஐம்பது, aimbadhu, நூற்றி ஐம்பது, pathu, aayiram, rendaayiram, nootti aimbadhu).
- One-line box: type a whole sentence (e.g. `தக்காளி 3 கிலோ 90 ரூபாய்`, `tea 20 glass 10 rupees`, `5 idli 3 tea`) and it saves at once; the toast has Undo and Edit. Multi-item lines save several rows together.

## Voice (optional)
- One big mic button. Speak a full sentence; it is saved straight away (v7) with Undo / Edit on the toast. Only a sentence with no amount opens the editable sheet.
- Uses the browser's Web Speech API (not a cloud AI model). Needs Chrome or a Chromium browser, HTTPS, and mic permission.
- Recognition language follows the app language: ta-IN, en-IN, hi-IN or mr-IN (also switchable on the mic toggle). Tanglish / Hinglish / mixed sentences use the same parser.
- If you press the mic and nothing is heard within ~5–6 seconds, listening stops cleanly. After speech, it stops after ~2 seconds of silence. Restarts are capped (never loops forever).
- Recognized text is shown in an editable box; editing re-parses live before you save.
- If the parser had to guess (unknown item, missing or menu-default price, unstated sale/expense, ambiguous number, low speech confidence), those fields are marked **சரிபாருங்கள் / Please check** (also: check pannunga).
- Clear bilingual errors for no speech, mic permission denied, no network, unsupported browser (iPhone/Safari: type instead), and audio capture failure.
- If voice fails, type the same sentence in the box.

## Other features
- Quick menu buttons (idli, dosa, vada, pongal, tea, coffee) with editable prices. Pick qty 1 / 2 / 5 / 10 (or +/-) then tap an item to add that many.
- Payment: cash / UPI / credit (கடன்) and a credit book with Mark paid.
- End-of-day summary + WhatsApp share, weekly/monthly totals, top-selling items, CSV for Excel.
- Bulk rate (10 kg = ₹100 → 3 kg = ₹30), vehicle number on expenses, required note for minus amounts, Tamil+English delete confirm.
- Totals (வரவு / Income, செலவு / Expense, லாபம் / Profit) are fully recomputed after every add, edit or delete.
- Shop tab (கடை): stock (மாவு, பால், gas, சக்கரை, டீ தூள், எண்ணெய்) with add/use, low-stock alerts on the main screen; per-item making cost and today's item profit; staff list with daily/weekly wages, advances, and balance owed. Paid wages and advances count as expenses.


## v5 UI
Tamil-safe font stack (Noto Sans Tamil, Hind Madurai, Catamaran, Mukta Malar, then system Tamil UI fonts; weights capped at 700 so Tamil never falls through to a display face). Warm stall theme, large Tamil-first labels, a bottom tab bar (Today / Credit / Shop / Summary), forms as bottom sheets, picture-style quick-menu tiles, and a save toast plus 5-second undo after delete. All v4 features and the `kadai-tracker-v3` data key are unchanged. Rebuild with `node build.js` after editing `index.src.html`, `app.js`, or `logic.js`.


## v6
One sentence can record both a spend and a sale (for example "30 ruva kazhi 50 varudhu" becomes expense 30, income 50, profit 20). The Today screen is totals + one giant mic + a type box + SVG menu tiles: speak then tap Save (2 taps), or tap a tile once to add 1 (with undo). Long-press a tile for qty 2/5/10. Sale/Expense forms are behind the small + button. Icons are inline SVGs (no network). Data key kadai-tracker-v3 is unchanged.

## v7
- Voice and typed lines save directly (Undo 8 s + Edit). `20000 போடு / podu / add / डालो / टाका` adds income; `கழி / kazhi / minus / selavu / खर्च / वजा` adds an expense.
- Names (`ரவி பேருக்கு`, `Ravi peruku`, `Ravi ke naam`, `रवीच्या नावावर`) are saved on the entry and shown in the list, edit form, CSV and WhatsApp text. With a credit word (கடன் / kadan / udhaar / उधार) the entry goes to the credit book.
- Several entries in one sentence (commas, and / um / அப்புறம் / aur / और / ani / आणि, or just two name/item groups).
- Language mode: தமிழ் / English / हिंदी / मराठी (first-run picker + Settings). Tamil, Hindi and Marathi show a small English line under each label; English mode is English only.

## v8
- Header shop name always follows the language (any default name is treated as default); date line no longer cut off.
- Settings: `தமிழ் / Tamil`, `English`, `हिंदी / Hindi`, `मराठी / Marathi`, English line under every item; Voice: Tap / Hold to talk, noise filter + level meter.
- Units: “20 கிலோ தக்காளி ஆயிரம் ரூபா” = expense ₹1000, 20 kg; “கிலோ 50 ரூபா” / “50 rupay kilo” / “₹50 per kg” multiply; unit chips in the form; kg in list, CSV and summary.
- Spoken math (into/times/பெருக்கு/गुणा, divide/வகு/भाग, plus/கூட்டு, minus/கழி/वजा): “50 into 3 tea” = ₹150; math-only → calculator card. Precedence is in HANDOFF.md.
- Money to/from people: “முருகனுக்கு 350 கொடுத்தேன்”, “Ravi ko 400 diye”, “Ravi ne 300 diya”; wage words / staff names also go to the staff wage book; By person card with tap-to-filter.
- Voice: picks the best of 5 alternatives, hold-to-talk, live level meter, fuzzy item/name fixes.

## v9 (voice fix)
- Voice is SpeechRecognition only again (v8's extra getUserMedia meter stream took the mic on Android). Meter removed; optional sound pulse (off by default) uses recognition events only; old settings migrated once to meter off + tap mode.
- Visible listening / hearing state, “Heard:” text, bilingual message with fix steps for every mic error, permission-safe timers, try/catch around start.

## v10 (28 Nov 2026)
- **Owner PIN** (Settings → Owner PIN): optional 4-digit PIN (salted hash, never plain text). Needed for past-entry edit/delete, stock changes, recipes, profit / margins / wages, Settings and backup restore; today's own new entries stay free. Forgot PIN → recovery question, or a 24-hour wait that keeps all data.
- **Offline installable app**: `manifest.webmanifest`, icons, `sw.js` (network-first, never touches voice, cache named per build). New versions show "Update available — tap to refresh".
- **Automatic stock**: Shop → Recipes sets ingredient per item sold; sales deduct, edits/deletes/undo reverse; migration keeps old data.
- **Backup safety**: daily reminder, one-tap share (WhatsApp / Drive) or download, last backup date in Settings.
- Build: `python3 tools/make-icons.py` (once, needs Pillow) then `node build.js` → `index.html`, `sw.js`, `manifest.webmanifest`.

## v11 (28 Nov 2026)
- **Undo 5 s** after any save (one tap undoes every line of a multi-entry voice/quick save or a combo; stock rolls back). **Edit & delete log** in Settings (read only; who/when/old → new; device name optional).
- **Galla check** (Summary): opening + cash sales (+ credit repaid in cash) − cash expenses = expected; enter actual → Short / Extra; included in the WhatsApp summary.
- **Supplier due book** (Shop → Suppliers): bills, payments, balances; optional link of a payment to an expense (no double counting).
- **Min-stock** level per item (red LOW badge, dot on Shop tab) and **Wastage** (reduces stock; optional loss counts in profit but not as cash).
- **Last 7 / 30 days** summary (sales, expenses, profit, top items).
- **Combo buttons** (Settings → up to 3) on Today: one tap logs several items and deducts recipe stock.

## v12 (29 Nov 2026)
- **Galla vs old dues:** an old kadan repaid in cash today adds to today's expected cash (not to today's sales); cash paid to a supplier subtracts (not counted twice if also logged as an expense); UPI stays out of the cash box.
- **Partial payments** for customer kadan (amount + Cash/UPI, history, closes at ₹0; old "paid" flags are migrated) and supplier dues (+ Pay full).
- **Android Back button:** closes dialogs, forms, Settings and sub-tabs one layer at a time; on the Today root it asks "Press Back again to exit".
- **Storage:** usage meter (Settings → Phone storage), banner at 75 %, failed saves stay in memory with a backup prompt, "Free some space", PIN-gated "Archive months older than N" (saves a file, then removes).
- **Business day:** Settings → "Business day ends at" (default 3 AM); entries after midnight count for the previous day; Today / Yesterday chips on the entry form, the galla and the payment dialog.
- **Restore:** Merge (default; dedupe by id, newer edit wins) or Replace (danger: PIN + confirm); automatic safety backup and "Undo last restore". Two phones' backups can be merged.
- Tests: `node tests/run.js` (2357) and `node tests/ui-smoke.js` (adds `tests/ui-v12.js`). Details and limits: `source/HANDOFF.md`.

## Tests

    node tests/run.js
    node tests/ui-smoke.js                                   # local, also writes shot-v7-*.png and shot-v8-*.png
    node tests/ui-smoke.js https://galla.rajalabs.in/  # against the live site

## User manual (v13)
- **In the app:** the small **?** on the Today header, or **📖 Help** at the top of Settings. Pick a section and tap **Read** (steps + an annotated screenshot) or **Watch** (a practice shop that plays the steps by itself, with captions and optional spoken narration; play / pause / next / previous). The practice shop uses sample data in memory only — your real entries are never touched.
- **Outside the app:** `help.html` (`?lang=ta|en|hi|mr`) is the same manual as a plain page — share the link on WhatsApp or use Print / Save PDF.
- **Files:** `help-core.js` (all manual text + player), `help.html`, `help-img-<lang>.js` (generated screenshots). Regenerate pictures: `node tools/make-help-shots.js` then `node build.js`. Tests: `node tests/ui-smoke.js --only-v13`.
- Not included: a recorded MP4/WebM (the GitHub connector cannot upload binaries); the live guided demo replaces it.

## Themes and food pictures (v14)
- **Dark mode / colours:** tap **🌙** (☀️) on the Today header, or ⚙ Settings → **Theme**: Light · Dark · Auto (follows the phone) and a colour: Green (default since v19.4), Blue, Purple, Brown (the old look), Maroon. Remembered on that phone only (key `kadai-theme-v1`, not in backups). The page never flashes the wrong theme on load.
- **Food pictures:** idli, dosa, vada, parotta, pongal, appam, poori, tea and coffee get a small inline-SVG picture in the entry list, the entry form and the menu / price list (matched by name in Tamil / English / Hindi / Marathi); other items show a neutral icon. Works offline.
- The user manual (in the app and `help.html`) explains both, and follows the theme. Tests: `node tests/ui-smoke.js --only-v14`.

## v19.4.1 — a small English line under every word

Every Tamil / Hindi / Marathi label, button, title, toast, card, dialog and placeholder now shows a small English line (or "… / English" in a hint). Missing before: "4 பேர்" on the They-owe-me card (now "4 people" under it), the saved toast and its UPI → Cash / Undo buttons, the slim "Back up" link, the language button (now "அ" + "Lang"), the person page (credit / cash badges, "18:40 · கடன் விற்பனை", "தரணும் ₹200", "எண் இல்லை"), the Credit timeline rows, the voice review line, the summary's top-items list, stock units, the first-run guide pictures, the manual's Close / Share / Print buttons and the typing hints (quick box, Credit box, Sale / Expense form, staff name, stock).
- **Old phones:** v19 – v19.3 switched the English lines OFF on the simple screen by default and saved that, so every phone that used them had them off. v19.4.1 turns them back ON once (`enSubV1941`); switching them off after the update is kept. English screen: no second line.
- **Allowed without English:** numbers, ₹ amounts, dates and names the owner typed (people, own items, the shop name, the words the mic heard) — marked `data-user`.
- **Tests:** `tests/en-audit-fn.js` (the rule), `tests/ui-v1941.js` (36 screens / states × ta, hi, mr + migration + self-check), `node tests/ui-smoke.js --only-v1941`.

## v19.4 — calm redesign (previews 1–7, released)

Minimal, voice-first, big numbers, few words, Tamil first with a small grey English line (Settings → "English sub-labels"), 5 colours (Green default, Blue, Purple, Brown, Maroon) × day / night, tactile press, a ding + spoken confirmation after every save.

- **Today:** one big profit card, a giant mic, a small ⌨ Type, "Cash / UPI" with **UPI the default for sales** (change to Cash in the toast chip or Settings → Default payment; **expenses stay Cash**). Item buttons moved to Settings.
- **Credit (கடன்) tab (preview 7):** one big "நமக்கு வர வேண்டியது / They owe me" card, a big mic (`#micCredit`: say "முருகன் 50 கடன்" or "முருகன் 50 கொடுத்தார்") + small ⌨ Type (`#kEntry`, `#kQuickBtn`), people as simple rows (initial avatar, name, amount, last date), tap → person screen with two big buttons **கடன் கொடு / வாங்கு** (Give / Received) and clean history. Same ding + speak-back as Today. All old ids and credit logic are unchanged (`#twRecTile`, `#peopleView`, `#kadanBookWrap`, `L.kadanBook`, `L.personBalances` …).
- **☰ More / Summary (preview 7):** More = 2-column borderless tiles (icon + 1–2 words, fits one screen, new **Guide** tile). Summary = 🌙 கணக்கு முடி (Close day) first, then today's profit / income / expense as big numbers; cash box, WhatsApp and all reports are inside one collapsed "மேலும் / More".
- **First-run guide (preview 7):** a brand-new install (language just chosen, no earlier data) sees 3 full-screen steps once — mic "இட்லி 5", Undo, "கணக்கு முடி" — each read aloud when speak-back is on; Skip / Next. Re-open: ☰ More → Guide. Flags `guidePending` / `guideSeen` in settings.
- **What's new (preview 7):** people who already had the app see one card once (big mic + sound · UPI by default, change to Cash · item buttons are in Settings) with an OK button (`introV194`). Never shown on a fresh install.
- Backup reminder strip: shown from 3 days without a backup, now with the English line too.
- Test hooks: `window.__KADAI_NO_INTRO__ = true` hides the guide / what's-new (the old suites set it), `window.__KADAI_CLASSIC__` keeps the pre-v19 screen for the old suites.
- Tests: `node tests/run.js` (unit) and `node tests/ui-smoke.js` (all browser suites incl. `--only-v194` = guide, what's-new, Credit tab, More, Summary). Screenshots `p3-*` … `p7-*.png` in this folder.

## v19.3 — review fixes (build ff4349d9)

An outside review of v19.2 was checked claim by claim against the code before anything was changed.

- **PIN on the simple screen (real):** `openSettings()` / `openSettingsAt()` now ask for the owner PIN themselves (so 💾, ☰ More → Settings / Backup, the storage banner and ⚙️ all go through one gate); `setTab("Summary"|"Shop")` asks for the PIN in worker view; ☰ More → Full screen needs the PIN; `render()` returns to Today when worker view starts while Summary / Shop is open. In worker view 💾 and the Settings / Backup / Reports / Shop / Full-screen tiles are also hidden. (Turning the PIN *off* or changing it already asked for the PIN — that part of the claim was overstated.)
- **"Ravi kitta 500 vaanginen" (real):** `commitParsed()` now settles Ravi's Credit-book balance first with `L.addKadanPayment` (same rule as Person ledger → Got); only the leftover is a new `received-from` income entry. Undo (`removeMany` with `payIds`) reverses both.
- **Simple Today (partly real):** the Cash / UPI pill is always shown; `#installBanner` is no longer forced hidden (still one banner at a time via `enforceOneBanner`); one slim `#simpleStatus` line shows only what needs attention — 🌙 business date after midnight, ⏰ reminders due, ⚠️ low stock — each part tappable. It stays hidden when there is nothing to say.
- **Backdrop (real):** one `anyLayerOpen()`; one `OVERLAYS` list; tapping the dim backdrop closes only the top-most layer (a dialog over Settings closes the dialog first).
- **UI:** ☰ More is a 2-column tile grid (all `data-more` selectors kept); Summary starts with 🌙 Close Day and the cash-box check, the heavy reports (7/30 days, week, month, by person, top items, CSV) are in a collapsible `#sumMore` block. The Credit tab was **not** changed: People + History alone would lose the itemised Credit book (credit sales by date, *Receive payment* with cash/UPI/day/note, part-payments and payment history).
- Tests: `node tests/ui-smoke.js --only-v193`. Screenshots: `shot-v193-*.png`.

## v19.1 — custom domain
- The app now lives at **https://galla.rajalabs.in/** (CNAME file at the repo root, written by `node build.js`; the old github.io address redirects there). Browser data is kept per address, so each phone must **restore its backup once** on the new link: open the link → 💾 → Restore. An old home-screen icon from github.io should be removed and the app installed again from the new link.

## v19 — simple screen (first principles), shake to speak, icon shortcuts, voice payment confirm
- **Simple screen (default ON):** Today keeps only what a stall worker needs every day — 🎤 Speak, the type box + Save, **＋ Sale** and **− Expense** buttons, today's Sale / Expense / Profit, the menu tiles (tap = 1 × price, long-press = qty), today's entries (tap a row → ✏️ / 🗑️), and the tabs **Today · Credit · ☰ More**. The header has only the shop name, a **language** button (அ / A / अ / म) and **💾 Backup & restore**. The backup reminder banner, update and storage-full banners still appear (one at a time).
- **Moved under ☰ More:** Reports (old Summary tab), Shop (stock, suppliers, staff — old Shop tab), People ledger, Reminders (the due strip; an orange dot on ☰ when something is due), Another day (date picker; the date bar also shows by itself when you are on another day), Backup & restore, Settings, Help, Dark / light, Install as an app, **Full screen — all buttons** (the whole v18.2 Today screen).
- **Hidden on the simple screen only:** Help / Theme / Settings header icons, the Shop and Summary tabs, the Cash · UPI · Credit line, low-stock line, business-day hint, 👥 People pill, the "+ Add" pop-up (its two buttons are now on screen), the voice-language chips (voice follows the app language), the "Quick menu" heading, the By person card, the footer note, and the small English lines (their own switch on the simple screen, default OFF; the full screen keeps its v18.2 switch). The **Cash / UPI switch** shows only for shops that used UPI in the last 30 days. Nothing was deleted: data keys (`kadai-tracker-v3`, `kadai-tracker-settings-v3`, `kadai-theme-v1`), backups and restore are unchanged; Settings → Language, Voice & Theme → **Simple screen** turns the full screen back on.
- **Measured (tests/ui-v19.js, 390 px, Tamil):** visible Today controls 22 → 15 (−32 %), visible text 539 → 150 letters (−72 %). The control count cannot fall to −60 % without dropping items on the must-have list.
- **Shake to speak (default OFF):** Settings → Language, Voice & Theme → "📳 போனை குலுக்கினால் குரல் பதிவு". Two strong shakes within 1.5 s (jolts closer than 0.3 s count once, 3 s rest after a trigger, ignored while a dialog is open) start the mic on Today. Only while the app is open on screen; the toggle is hidden where `DeviceMotionEvent` does not exist, and a note appears if the phone never reports motion. iPhone asks for motion permission first.
- **Long-press icon shortcuts:** manifest `shortcuts` → `./?go=voice`, `./?go=sale`, `./?go=expense` (Tamil-first names with English; the manifest has no per-language shortcut names). The app opens that screen once and removes `?go=` from the address; the service worker already ignores the query, so they work offline. Chrome may still want one tap on the mic when voice is opened from a shortcut or a shake.
- **Voice payment confirm:** "Murugan-ku 500 kuduthen", "Murugan kitta 300 vaanginen", "முருகன்கிட்ட 300 வாங்கினேன்", "paal 200 selavu" etc. always open the check card ("Murugan · ₹500 · கடன் கொடுத்தேன்") with editable amount / name and kind chips **செலவு / கடன் கொடுத்தேன் / வாங்கினேன் / வரவு** (plus "கடனில் விற்றது" for a credit sale). Nothing is saved until Save. A plain menu sale by voice ("இட்லி 2") still saves at once with Undo. Kinds map to the existing ledger: கடன் கொடுத்தேன் = paid-to (they owe me more), வாங்கினேன் = received-from (they owe me less / I owe them), செலவு = plain expense.
- **Tests:** `tests/run.js` (v19 block), `tests/ui-v19.js` (`--only-v19`). The older UI modules run on the full screen (`window.__KADAI_CLASSIC__`, set by ui-smoke.js for them). New split flags: `--only-main`, `--only-v10`.

## v18.2 — clean GPay-style UI polish (nothing removed)
- **Settings = 4 collapsible cards** (all start closed, ~52px headers, Tamil-first, hi / mr translated): 🗣️ Language, Voice & Theme · 🏪 Shop & Menu · 🔒 PIN & People · 💾 Backup, Log & Storage (+ Cloud Sync status). Every old control and ID is still there, only moved into a card; `openSettingsAt(id)` opens the right card automatically, and buttons inside a closed card still work when called.
- **"Show small English text under labels"** (Settings → Language, Voice & Theme; key `showEnSub` in `kadai-tracker-settings-v3`, default ON = the old look). OFF adds `body.no-en-sub`: the English lines (`.en`, `.en-sub`, `.lg-e`) disappear everywhere and the main text is a little bigger.
- **Today entries like GPay:** icon + name, one small grey line (pay · qty × price), a big green **+₹** / red **−₹** on the right. Tap a row to show − + ✏️ 🗑️ (tap another row or the same row to close; Enter / Space also work). IDs / classes (`.row`, `.btn-edit`, `.btn-del`, `data-act`) are unchanged.
- **Less clutter:** only one system banner at a time (update > storage full > backup reminder > install; the others wait), the reminder strip shows the first reminder with a small "+N ▾" button, and the **By person** card is a collapsed `<details>` (it is *not* a duplicate of Credit → People: it shows per-day totals and a filter, so it was collapsed, not removed; the 👥 button still opens Credit → People).
- **Haptics:** `navigator.vibrate(20)` on a successful save (menu tile, quick entry, voice save, combos); ignored where unsupported. The tile tap already showed "+1 item" with Undo (v18) — unchanged.
- **Not done:** the bottom-nav tab label is not renamed (a longer label does not fit at 320px). hi / mr wording of the 6 new strings needs a native speaker.
- **Tests:** `tests/ui-v182.js` (`--only-v182`): accordion, toggle persists, row tap, one banner, overflow at 360 / 320 px in light + dark for ta / hi / mr; and a v18.2 block in `tests/run.js`.

## v18.1 — natural local language & Mumbai stall slang
- **Labels in plain words (hi / mr / ta), English keys unchanged:** hi — कमाई, कितना / नग, माप, छूट/कम-ज़्यादा, खराब / वेस्ट, "गल्ले में कितना होना चाहिए" / "गल्ले में अभी कितना नक़द है", स्टाफ / पगार (रोज़ का / हफ़्ते का), माल वाले / सप्लायर, "PIN भूलने पर सवाल", "हिसाब में क्या बदला", मिलाएँ, "पुराने महीने अलग हटाएँ". mr — किती, माप, एकाचा भाव, सूट/कमी-जास्त, खराब / वाया, "गल्ल्यात किती पैसे हवेत" / "गल्ल्यात आत्ता किती रोख आहे", स्टाफ / पगार, माल देणारे, "PIN विसरल्यास प्रश्न", एकत्र करा, "जुने महिने वेगळे काढा". ta — அளவு வகை, ஒன்றின் விலை, "சப்ளையருக்குக் கொடுத்தது", "திரும்பப் பெறு" (Undo keeps its English sub-label). The manual (`help-core.js`) uses the same words. **The hi / mr wording still needs a native speaker's review.**
- **Voice (logic.js, small early normalisations in `normalizeSpokenVerbs`):** Tamil `தந்தாச்சு / தந்தேன் / தந்தான் / குடுத்தாச்சு / வாங்கியாச்சு / விற்றாச்சு / போட்டாச்சு`; **`தரணும்` direction** (`ரவி 500 தரணும்` = he owes ME → credit; `ரவிக்கு 500 தரணும்` / `நான் ரவிக்கு 500 தரணும்` = I owe; each clause of a longer sentence is decided alone; `கொடுக்கணும்` is unchanged); Tamil halves `மூணரை … பத்தரை, ஒன்றரை, ரெண்டரை`; Marathi `-लं` verbs (`दिलं घेतलं भरलं केलं विकलं …`, and `500 आलं` only when a number is right before it — `आलं` is also ginger); Hindi / Marathi `लेना है / लेने बाकी / घ्यायचे आहेत` (they owe me) and `देना है / देना बाकी / द्यायचे आहेत` (I owe); fractions `आधा / अर्धा / पाव (before a unit) / पौना / पाऊण / सव्वा / साडे X / पावणे X / सव्वाशे / साडे तीन सौ`.
- **Mumbai stall items:** `cutting chai / kadak chai / कटिंग चाय / कडक चहा` (tea), expense words dal, besan, electricity / bijli / वीज बिल, paper cup / plate, panni / थैली, pav / bread, auto / rickshaw / tempo, ginger; `parcel` is dropped silently. These are *strict* catalogue rows (whole-word match) so they cannot hide inside other words; Devanagari ones match as a word or word + case suffix, so `पावचे` is bread but `पावभाजी` is not. Stall words never become a person name (`पावचे 30` has no person).
- Tests: `node tests/run.js` and `node tests/ui-smoke.js --only-v181` (labels fit at 360 / 320 px in ta / hi / mr).
- **Not done / limits:** `ठेवलं` is not mapped (could be either direction); a verb in the middle of a sentence (`இட்லி 2 வித்தாச்சு 20`) still splits like `வித்தேன்`; vada pav, samosa, bhajiya are not menu items; `चढ़ा दो / लिख लो / छुट्टा` are not handled; Tamil halves written in English letters (`moonarai`) are not understood.

## v18 — fixes, worker view, shop templates, cloud-sync scaffold
- **Bug fixes:** the top-sellers list no longer counts "received from / paid to" person money; deleted entries are skipped everywhere. A **named expense on credit** (`தக்காளி 500 ரமேஷ் கடன்`, or the expense form + Credit) is money I owe: it shows under **நான் கொடுக்கணும்** in the person ledger and the 2-way totals (new move kind `owe-exp`; paying it back sets `settles` so the purchase is not counted twice). The expense form no longer offers a Credit chip for new entries (it guides to Credit → "I owe" or Shop → Suppliers); old credit expenses still edit safely. Fixed a parser crash (`Maximum call stack size exceeded`) on "… வாங்கினேன் ரமேஷ் கடன்". Hindi / Marathi wording: backup name, Income/Expense labels, supplier text, the "vera" FAQ sentence.
- **Cash / UPI switch** above the quick menu tiles: tap UPI, then a tile (or a combo) and the sale is saved as UPI (the toast says UPI). Cash and UPI rows of the same item stay separate. The app always starts on Cash. The galla (cash box) check counts only cash.
- **Soft delete (tombstones):** deleting marks `deleted:true` + `deletedAt` + `updatedAt` instead of removing. Totals / lists / stock skip them; undo with the same id restores; backup **merge** uses `updatedAt`, so a newer delete beats an older live copy from another phone (tie → the delete wins). Tombstones older than 60 days are purged on save. Backups and the storage meter include them.
- **Today fits one 360×740 screen:** totals, compact mic + type box, People pill, Cash/UPI switch and the quick menu tiles (with the one-time install banner dismissed).
- **Worker mode:** when an owner PIN is set and not unlocked, the app shows only the quick menu (Cash/UPI), mic / type, today's entries and Credit (add payment). Profit, margins, wages, Settings, Shop and Summary tabs, backup banners and deleting / editing past entries are hidden. **🔓** at the top + PIN = owner view again. (CSS + the existing PIN gates; nothing is deleted.)
- **Shop wizard** (first launch only, after the language step; skippable): Tea & Tiffin (today's menu), Kirana, Snacks / Chaat / Juice, Blank. `settings.shopSub` (sub title) is editable in Settings and replaces the hard-coded line. Existing shops never see it and their menu is never touched (`migrateV18`).
- **Galla notes counter** (500 / 200 / 100 / 50 / 20 / 10 + coins) fills the actual cash field; **🌙 Close day** on Summary shows today's galla check, opens a WhatsApp share of the day summary and offers a JSON backup.
- **Cloud sync scaffold — OFF:** `sync.js` (inlined by `build.js` at `<!--SYNC-->`) has `var FIREBASE_CONFIG = null;`. While it is null there is no SDK load and no network request; Settings shows "☁️ Cloud Sync: not set up yet (phone storage + backup)". The pure merge / queue (`kadai-sync-queue-v1`) / tombstone / role logic is unit-tested; the Firebase calls are an **untested scaffold** (no Firebase project exists yet). `firestore.rules` (members-only; owner-only settings; entries older than 24 h owner-only; no hard delete) is in `source/`. `sw.src.js` never touches cross-origin requests. Design: `kadai-tracker-cloud-plan.md`.
- Tests: `node tests/run.js` (unit) and `node tests/ui-smoke.js --only-v18`.

## People ledger, 2-way kadan and reminders (v17)
- **Voice fixes (real phone):** the spoken two-word verbs `கொடுத்து இருக்கேன் / கொடுத்திருக்கேன்`, `வந்து இருக்கு / வந்திருக்கு / வந்து இருக்காங்க`, `வாங்கி இருக்கேன் / வாங்கிருக்கேன்`, `போட்டு இருக்கேன்`, `கட்டி இருக்கேன்` are understood; `வேற / வேறே` splits a sentence like a comma; "காசு/பணம்/சம்பளம் வந்து இருக்கு 100" is plain income; a bare ₹ amount is never a quantity (no more "× 100 ₹2,000"); a whole sentence is never remembered as an item name.
- **Credit tab → 2-way kadan:** two big tiles — **அவர்கள் தரணும்** (they owe me) and **நான் கொடுக்கணும்** (I owe them) — with totals, filter pills (All / They owe me / I owe them) and three views: 📒 Credit book (the old list, still the default), 👥 People, 🕒 Timeline (GPay-style: avatar, name, time, date header, green `+₹` / red `-₹`, Cash / UPI / Credit badge, note). Today also has a 👥 button.
- **Person ledger:** tap anyone → net balance on top ("அவர்கள் தர வேண்டும் ₹X" / "நான் கொடுக்க வேண்டும் ₹X"), the full list oldest→newest with a running balance, and buttons ＋ கொடுத்தேன் (Gave), ＋ வந்தது (Got), ＋ I owe, ⏰ Reminder, 💬 WhatsApp reminder (one tap, polite Tamil / English / Hindi / Marathi message; add the number once with 📱 to go straight to the contact).
- **Reminders:** optional due date (Today / Tomorrow / in 3 days / in a week / pick a date) + note. Voice and typing understand "நாளைக்கு", "நாளை மறுநாள்", "tomorrow". Today shows a compact, dismissible **⏰ Due reminders** strip at the top for reminders due today or overdue (1-tap ✓ Done and 💬 WhatsApp).
- **Voice / quick entry both ways:** `சுரேஷுக்கு 500 கொடுக்கணும்` (I owe), `ரவி 2000 கடன்` (they owe me), `கர்ணனுக்கு 5000 கொடுத்தேன்` (I gave).
- Existing data is never rewritten: balances are computed from credit sales, "paid to / received from" entries and kadan payments; only `settings.owes`, `settings.reminders` and `settings.peoplePhones` are new. Tests: `node tests/ui-smoke.js --only-v17`.

## Header on narrow phones (v16.1)
- On 360px-wide phones the shop name now has room next to the ? / theme / 🔒 / ⚙ buttons (two lines if needed; full name on long-press), and the page no longer scrolls sideways. Test: `node tests/ui-smoke.js --only-v16`.

## Voice amounts and the review screen (v16)
- **Tamil amounts** — பத்தாயிரம், ரெண்டாயிரம், ஐயாயிரம், அஞ்சாயிரம், இருபத்தைந்தாயிரம், நூறு/இருநூறு/ஐநூறு …, Tanglish ("pathu aayiram"), Hindi/Marathi, digits ("10,000", "10 000", "1,00,000") all read correctly; லட்சம் only when you say it.
- **Several amounts in one sentence** ("கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன், ரெண்டாயிரம் இவனுக்கு கொடுத்தேன், நூறு ரூவா எனக்கு profit") become one entry each.
- **Voice review:** several spoken entries (or one amount above ₹50,000) are not saved at once; a **Check what was heard** screen shows the heard text and one editable line per entry with **Save all**. Above ₹50,000 it asks "₹1,00,000 சரியா?". Typed lines save immediately as before.
- Tests: `node tests/ui-smoke.js --only-v16`.

## People and unknown items (v15)
- **One person, many spellings:** Ravi / ரவி / रवि / Ravii count as one person in the credit book, payments, by-person lists, staff wages and summaries (first-used name is shown). Nothing stored is rewritten. If two names did not join, ⚙ Settings → **👥 People** → pick the two → **Merge** (PIN when set); **Unmerge** undoes it.
- **Unknown items:** typing or saying an item that is not on the menu / known expense words and has no *podu* / *kazhi* (e.g. "banana 50") asks **Varavu / Selavu** instead of guessing income, and remembers the answer (⚙ Settings → 🧠 Remembered items → Forget). In a multi-item line the known items are saved at once.
- Tests: `node tests/ui-smoke.js --only-v15`.

## License

© 2026 Raja Sudalai / Raja Labs. All rights reserved — see [LICENSE](LICENSE).

## v19.5 (preview, not deployed) — Raja's colours, glowing night, Install app, shop profile

- **Colours:** three dots 🟢🟣🔵 on the Today header switch Green (#1A7F4B) / Purple (#6D3FD6) / Blue (#1F5FD6) at once (ring = current); **+** opens a sheet with all 5 colours (adds Brown, Maroon) and Day / Night / Auto. Same setting as Settings → Theme.
- **Night:** near-black page in the colour's own tint; cards get a thin glow border in the theme colour. Round coloured icons on the number card. Meaning colours never follow the theme: sales green, expense red, credit orange, UPI blue.
- **Install:** "📲 App-ஆ போடு / Install app" strip on Today (Android → the browser's own prompt; iPhone Safari → Share → Add to Home Screen steps). Hidden inside the installed app, after install, or for 7 days after ✕; More → Install app tile meanwhile. Manifest short_name "Galla".
- **Shop profile:** shop name, owner name, place (free text, not an address), photo (camera / gallery, shrunk to a 256px JPEG on the phone, in backups). Header: round photo or first letter, shop name, 📍 place, "வணக்கம் <owner> 🙏". Edit: tap the header, or More → Shop → Shop profile. First-run guide step 4 asks the names; existing users get a one-time "Add your shop name" card.
- Tests: `node tests/run.js`, `node tests/ui-smoke.js --only-v195` (or the whole suite; `--from=ui-v19` re-runs from a module).
