/* Kadai Tracker UI. Typing is the primary path; one-shot voice is optional. */
(function () {
  "use strict";
  const L = window.KadaiLogic;
  const DEMO = !!window.__KADAI_DEMO; // v13: guided-demo practice shop (in-memory data, see index.src.html)
  const STORE_KEY = "kadai-tracker-v3";
  const SETTINGS_KEY = "kadai-tracker-settings-v3";

  const SALE_CHIPS = ["இட்லி", "தோசை", "மசாலா தோசை", "வடை", "பொங்கல்", "டீ", "காபி", "பால்", "பிற"];
  const EXPENSE_CHIPS = ["அரிசி", "உளுந்து", "எண்ணெய்", "பால்", "சீனி", "காய்கறி", "தக்காளி", "வாயு சிலிண்டர்", "வாடகை", "டீசல்", "சரிகட்டு", "பிற"];
  const MONTHS_TA = ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"];
  const DAYS_TA = ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"];
  const PAY_LABEL = {
    cash: { ta: "ரொக்கம்", en: "Cash" },
    upi: { ta: "UPI", en: "UPI" },
    credit: { ta: "கடன்", en: "Credit" }
  };

  /* ---------- v7 language helpers ----------
   * P(ta, en)  primary text in the chosen language (Hindi/Marathi from i18n.js, keyed by English)
   * H(ta, en)  stacked markup: primary on top, small English underneath (English mode: English only)
   * S(ta, en)  one-line text "primary / English" for toasts, aria-labels and error boxes
   */
  const I18N = window.KadaiI18n || { DICT: {} };
  const PAIRS = new Map();
  const LANGS = ["ta", "en", "hi", "mr", "gu", "raj", "bho", "awa", "mai", "te", "kn", "ml", "bn"];
  function curLang() {
    const l = state && state.settings && state.settings.lang;
    return LANGS.indexOf(l) !== -1 ? l : "ta";
  }
  function P(ta, en) {
    const l = curLang();
    if (l === "ta") return ta;
    if (l === "en") return en;
    const row = I18N.DICT[en];
    return (row && row[l]) || en;
  }
  function H(ta, en) {
    const p = P(ta, en);
    if (curLang() === "en" || p === en) return '<span class="bi" data-dyn="1"><span class="ta">' + p + "</span></span>";
    return '<span class="bi" data-dyn="1"><span class="ta">' + p + '</span><span class="en">' + en + "</span></span>";
  }
  function TL(ta, en) {
    const p = P(ta, en);
    if (curLang() === "en" || p === en) return '<span class="tl"><span class="ta">' + p + "</span></span>";
    return '<span class="tl"><span class="ta">' + p + '</span><span class="en">' + en + "</span></span>";
  }
  /** H() with a suffix inside both lines (keeps "(3)" next to the title instead of wrapping alone). */
  function HS(ta, en, suf, pre) {
    const p = P(ta, en);
    pre = pre || "";
    if (curLang() === "en" || p === en) return '<span class="bi" data-dyn="1"><span class="ta">' + pre + p + suf + "</span></span>";
    return '<span class="bi" data-dyn="1"><span class="ta">' + pre + p + suf + '</span><span class="en">' + en + suf + "</span></span>";
  }
  /** v19.4.1: H() with the same prefix / suffix (counts, ₹ amounts) on both lines: "4 பேர்" + "4 people". pre / suf must be safe HTML. */
  function HN(ta, en, pre, suf) {
    const p = P(ta, en);
    pre = pre || ""; suf = suf || "";
    if (curLang() === "en" || p === en) return '<span class="bi" data-dyn="1"><span class="ta">' + pre + p + suf + "</span></span>";
    return '<span class="bi" data-dyn="1"><span class="ta">' + pre + p + suf + '</span><span class="en">' + pre + en + suf + "</span></span>";
  }
  function S(ta, en) {
    const p = P(ta, en);
    if (curLang() === "en" || p === en) return en;
    const out = p + " / " + en;
    PAIRS.set(out, [p, en]);
    return out;
  }
  function msgHtml(msg) {
    const m = String(msg == null ? "" : msg);
    if (PAIRS.has(m)) {
      const pair = PAIRS.get(m);
      return '<span class="ta">' + escapeHtml(pair[0]) + '</span><span class="en">' + escapeHtml(pair[1]) + "</span>";
    }
    return '<span class="ta">' + escapeHtml(m) + "</span>";
  }
  function setMsg(el, msg) {
    if (!el) return;
    if (!msg) { el.innerHTML = ""; return; }
    el.innerHTML = '<span class="bi" data-dyn="1">' + msgHtml(msg) + "</span>";
  }
  function itemName(item) {
    return L.itemLabel(item, curLang());
  }
  /** English name under a known item, for Tamil / Hindi / Marathi screens. */
  function itemEnSub(item) {
    if (curLang() === "en") return "";
    const en = L.itemLabel(item, "en");
    return en && en !== itemName(item) ? en : "";
  }
  /** v19.4.1: item name for lists — known items get the small English line; the owner's own items are their own names. */
  function itemHtml(item) {
    const sub = itemEnSub(item);
    return sub ? '<strong class="tl"><span class="ta">' + escapeHtml(itemName(item)) + '</span><span class="en">' + escapeHtml(sub) + "</span></strong>" : "<strong data-user>" + escapeHtml(itemName(item)) + "</strong>";
  }
  /** v19.4.1: unit with its English line (லிட்டர் / litre). */
  function unitHtml(u) {
    const t = unitName(u), en = L.unitLabel(u, "en");
    return curLang() !== "en" && en && en !== t ? '<span class="tl"><span class="ta">' + escapeHtml(t) + '</span><span class="en">' + escapeHtml(en) + "</span></span>" : escapeHtml(t);
  }
  function unitName(u) {
    return L.unitLabel(u, curLang());
  }
  function payLabel(pm) {
    const row = PAY_LABEL[pm] || PAY_LABEL.cash;
    return P(row.ta, row.en);
  }
  const DEFAULT_SHOP_TA = "இட்லி தோசை டீ கடை";
  /* v19.6: a fresh install no longer assumes an idli / dosa / tea stall (no default shop name, empty item list).
     Older test suites set window.__KADAI_LEGACY_DEFAULTS__ = true to keep the old fixture (default name + 6 items). */
  const LEGACY_DEFAULTS = typeof window !== "undefined" && window.__KADAI_LEGACY_DEFAULTS__ === true;

  const ICONS = {
    idli: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="50" rx="26" ry="9" fill="#5B8C3A"/><ellipse cx="32" cy="47" rx="24" ry="8" fill="#7CB35A"/><ellipse cx="20" cy="40" rx="11" ry="7" fill="#E8DCC8"/><ellipse cx="20" cy="38" rx="11" ry="7" fill="#FFFDF8"/><ellipse cx="44" cy="40" rx="11" ry="7" fill="#E8DCC8"/><ellipse cx="44" cy="38" rx="11" ry="7" fill="#FFFDF8"/><ellipse cx="32" cy="34" rx="11" ry="7" fill="#E8DCC8"/><ellipse cx="32" cy="32" rx="11" ry="7" fill="#FFFDF8"/><path d="M26 24c0-4 3-7 6-8" stroke="#C5B8A4" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M32 22c0-4 2-6 5-7" stroke="#C5B8A4" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    dosa: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="52" rx="24" ry="8" fill="#D9C4A0"/><ellipse cx="32" cy="50" rx="22" ry="7" fill="#F3E6D0"/><path d="M12 42c2-14 14-24 28-22 8 1 14 8 16 16-8 2-18 3-28 0-6-2-12-4-16 6z" fill="#C4842A"/><path d="M14 40c2-10 10-18 22-17 10 1 16 8 18 15-10 1-20 0-28-3-5-2-9-1-12 5z" fill="#F2C56D"/><path d="M20 38c4-2 14-3 24 0" stroke="#C4842A" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>',
    vada: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="52" rx="22" ry="7" fill="#E5D3B3"/><ellipse cx="32" cy="38" rx="18" ry="16" fill="#B86A12"/><ellipse cx="32" cy="36" rx="18" ry="16" fill="#E8A02A"/><ellipse cx="24" cy="32" rx="2" ry="1.6" fill="#C47A1A"/><ellipse cx="42" cy="40" rx="1.8" ry="1.4" fill="#C47A1A"/><ellipse cx="32" cy="36" rx="6" ry="5.5" fill="#F3E6D0"/></svg>',
    pongal: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="54" rx="20" ry="6" fill="#C4B49A"/><path d="M12 36c0 12 9 20 20 20s20-8 20-20" fill="#8A9AA8"/><path d="M14 36c0 10 8 17 18 17s18-7 18-17" fill="#C5D0D8"/><ellipse cx="32" cy="36" rx="20" ry="7" fill="#9AA8B4"/><ellipse cx="32" cy="34" rx="18" ry="6" fill="#F6E3A8"/><ellipse cx="32" cy="32" rx="16" ry="5" fill="#FFE9B0"/><ellipse cx="24" cy="32" rx="3" ry="2" fill="#E8B84A"/><ellipse cx="38" cy="33" rx="3" ry="2" fill="#E8B84A"/><circle cx="30" cy="30" r="1.2" fill="#3A2416"/><circle cx="36" cy="31" r="1" fill="#3A2416"/></svg>',
    tea: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="56" rx="14" ry="4" fill="#C4B49A"/><ellipse cx="32" cy="54" rx="12" ry="3" fill="#E8DCC8"/><path d="M22 18h20l-3 32c0 4-6 6-7 6s-7-2-7-6z" fill="#D7E8EE"/><path d="M24 26h16l-2.2 24c0 3-5 4.5-5.8 4.5s-5.5-1.5-5.5-4.5z" fill="#8B4A1E"/><path d="M25 26h14l-1 7H26z" fill="#C47A3A"/><path d="M24 18h16" stroke="#A89880" stroke-width="2" stroke-linecap="round"/><path d="M28 10c0-4 8-4 8 2" stroke="#C5B8A4" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>',
    coffee: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="56" rx="20" ry="5" fill="#C4B49A"/><path d="M14 42c0 8 8 14 18 14s18-6 18-14" fill="#C5D0D8"/><ellipse cx="32" cy="42" rx="18" ry="6" fill="#AEB8C0"/><ellipse cx="32" cy="42" rx="16" ry="5" fill="#4A2A14"/><rect x="24" y="16" width="16" height="24" rx="3" fill="#C5D0D8"/><rect x="26" y="20" width="12" height="16" rx="2" fill="#4A2A14"/><path d="M26 20h12l-1 4H27z" fill="#7A4A28"/></svg>',
    dish: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="48" rx="24" ry="10" fill="#E5D3B3"/><ellipse cx="32" cy="44" rx="20" ry="8" fill="#F7F1E4"/><ellipse cx="32" cy="30" rx="14" ry="12" fill="#E8A64A"/><ellipse cx="32" cy="28" rx="12" ry="9" fill="#F2C56D"/></svg>',
    parotta: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="53" rx="24" ry="7" fill="#E5D3B3"/><ellipse cx="32" cy="43" rx="22" ry="10" fill="#B8742A"/><ellipse cx="32" cy="38" rx="21" ry="10" fill="#D99A43"/><ellipse cx="32" cy="33" rx="18" ry="9" fill="#EDB75C"/><path d="M17 33c7-6 23-6 30 0M20 39c7 5 17 5 24 0M24 28c5-3 11-3 16 0" stroke="#A8651B" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    appam: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="53" rx="24" ry="7" fill="#E5D3B3"/><ellipse cx="32" cy="42" rx="25" ry="12" fill="#C98E45"/><ellipse cx="32" cy="40" rx="22" ry="10" fill="#FFF3DC"/><ellipse cx="32" cy="38" rx="11" ry="5.5" fill="#fff"/><path d="M11 40c2-6 9-9 21-9s19 3 21 9" stroke="#D9A860" stroke-width="2" fill="none" stroke-dasharray="2.5 3" stroke-linecap="round"/></svg>',
    poori: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="55" rx="22" ry="6" fill="#E5D3B3"/><path d="M9 38c0-13 10-23 23-23s23 10 23 23c0 9-10 15-23 15S9 47 9 38z" fill="#C97A22"/><path d="M13 37c0-11 8-19 19-19s19 8 19 19c0 7-8 12-19 12S13 44 13 37z" fill="#E9A23E"/><path d="M21 29c4-5 13-6 20-2" stroke="#FFD58A" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M19 41c5 4 21 4 26 0" stroke="#B8691A" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    bag: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M11 25h42l-5 25a4 4 0 0 1-4 3H20a4 4 0 0 1-4-3z" fill="#C9A878"/><path d="M21 25c0-9 4-15 11-15s11 6 11 15" stroke="#8A6A3E" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M19 33h26M21 41h22" stroke="#A98756" stroke-width="2.2" stroke-linecap="round"/></svg>',
    income: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#0A6B3C"/><path d="M12 6v12M6 12h12" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',
    expense: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#B91C1C"/><path d="M6 12h12" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',
    mic: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="24" y="8" width="16" height="28" rx="8" fill="#fff"/><path d="M18 30a14 14 0 0 0 28 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 44v10M22 54h20" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',
    today: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 21v-7h6v7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    credit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    stock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9l9-5 9 5-9 5-9-5z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 9v6l9 5 9-5V9M12 14v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    summary: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V10h3v9H5zm5 0V5h3v14h-3zm5 0v-7h3v7h-3z" fill="currentColor"/></svg>'
  };

  function iconSvg(name) {
    return ICONS[name] || ICONS.dish;
  }
  /* v14: small food pictures. Matches the item's Tamil / English / Hindi / Marathi / Tanglish name (the picture is inline SVG: offline, no download).
     No match → a neutral dish (sales) or basket (expenses). */
  function foodIcon(nameA, nameB, kind, id) {
    const k = (id && ICONS[id] && L.FOOD_KEYS.indexOf(id) >= 0) ? id : L.foodKey(nameA, nameB);
    return k ? ICONS[k] : (kind === "expense" ? ICONS.bag : ICONS.dish);
  }

  function paintChromeIcons() {
    const mic = document.getElementById("micIcon");
    if (mic) mic.innerHTML = iconSvg("mic");
    const mic2 = document.getElementById("micCreditIcon");
    if (mic2) mic2.innerHTML = iconSvg("mic");
    const add = document.getElementById("addIcon");
    if (add) add.innerHTML = iconSvg("plus");
    const inc = document.getElementById("icoIncome");
    if (inc) inc.innerHTML = iconSvg("income");
    const exp = document.getElementById("icoExpense");
    if (exp) exp.innerHTML = iconSvg("expense");
    document.querySelectorAll("[data-ico]").forEach((el) => {
      el.innerHTML = iconSvg(el.getAttribute("data-ico"));
    });
  }

  const state = {
    date: L.todayISO(),
    entries: [],
    settings: { shopName: "இட்லி தோசை டீ கடை", menu: L.defaultMenu(), voiceLang: "ta-IN", lang: null, stock: L.defaultStockItems(), staff: [], wages: [], stockMoves: [], voiceMode: "tap", micPulse: false, showEnSub: true, simpleUI: true, simpleEnSub: true, shakeVoice: false, voiceFixV9: true, recipes: {}, autoStockSince: null, lastBackup: null, backupSnoozeUntil: null, pin: null, auditLog: [], deviceName: "", galla: {}, suppliers: [], supplierTx: [], combos: [], dayCutoffHour: 3, kadanPay: null, lastArchive: null },
    pinUnlockedAt: 0,
    personFilter: "", openRow: "",
    pendingCalc: null,
    pendingKinds: [],
    voiceReview: null,
    finalAlts: [],
    holding: false,
    audio: null,
    form: null,
    amountManual: false,
    formPay: "cash",
    tab: "Today",
    pendingParse: null,
    listening: false,
    recognition: null,
    silenceTimer: null,
    lastResultAt: 0,
    gotSpeech: false,
    finalText: "",
    interimText: "",
    pendingDeleteId: null,
    pendingPaidName: null,
    menuQty: 1,
    restartCount: 0,
    startedAt: 0,
    stopRequested: false,
    speechConfidence: null,
    shopSection: "stock",
    undoEntry: null,
    tombs: [],
    menuPay: null, // v19.4 preview 5: null = follow settings.defaultPay (UPI unless the owner changed it)
    undoAction: null,
    lastSavedIds: [],
    qtyForMenuId: null,
    suppressMenuClick: false
  };

  function loadLegacyShop() {
    let stockV2 = null;
    let staffV2 = null;
    try {
      const r = localStorage.getItem("kadai-tracker-stock-v2");
      if (r) stockV2 = JSON.parse(r);
    } catch (e) { stockV2 = null; }
    try {
      const r = localStorage.getItem("kadai-tracker-staff-v2");
      if (r) staffV2 = JSON.parse(r);
    } catch (e) { staffV2 = null; }
    return { stockV2, staffV2 };
  }

  function applySettingsObject(parsed) {
    const shop = L.loadShopExtras(parsed || {}, loadLegacyShop());
    state.settings = {
      shopName: parsed && parsed.newDefaultsV196 ? String(parsed.shopName || "") : ((parsed && parsed.shopName) || state.settings.shopName || "இட்லி தோசை டீ கடை"),
      menu: parsed && parsed.newDefaultsV196 && Array.isArray(parsed.menu) && !parsed.menu.length ? [] : L.normalizeMenu(parsed && parsed.menu),
      newDefaultsV196: !!(parsed && parsed.newDefaultsV196), // v19.6: started on the "no assumed shop" defaults (empty item list stays empty)
      voiceLang: normalizeVoiceLang(parsed && parsed.voiceLang, parsed && parsed.lang),
      lang: parsed && LANGS.indexOf(parsed.lang) !== -1 ? parsed.lang : null,
      stock: shop.stock,
      staff: shop.staff,
      wages: shop.wages,
      stockMoves: shop.stockMoves,
      // v9: one-time reset — v8's mic meter (getUserMedia) broke voice on Android; meter off, tap mode.
      voiceMode: parsed && parsed.voiceFixV9 && parsed.voiceMode === "hold" ? "hold" : "tap",
      micPulse: !!(parsed && parsed.voiceFixV9 && parsed.micPulse === true),
      // v19.4.1: v19 – v19.3 saved simpleEnSub:false for EVERY phone (that was the default, users could not tell), so a one-time move turns
      // the English lines back on for everyone who updates; after that (enSubV1941 saved) a deliberate OFF choice is kept.
      showEnSub: parsed && !parsed.enSubV1941 ? true : !(parsed && parsed.showEnSub === false), // v18.2: small English lines under labels (default ON)
      simpleUI: !(parsed && parsed.simpleUI === false), // v19: simple Today screen (default ON); OFF = the full v18 screen
      enSubV1941: true,
      simpleEnSub: parsed && !parsed.enSubV1941 ? true : !(parsed && parsed.simpleEnSub === false), // v19.4 preview 2: small English lines on the simple screen default ON (ta / hi / mr); a saved OFF choice is kept
      defaultPay: parsed && parsed.defaultPay === "cash" ? "cash" : "upi", // v19.4 preview 5: new sales default to UPI (a saved "cash" choice is kept)
      guidePending: !!(parsed && parsed.guidePending === true), // v19.4 preview 7: first-run guide waiting to be shown
      guideSeen: !!(parsed && parsed.guideSeen === true),
      introV194: !!(parsed && parsed.introV194 === true), // v19.4 preview 7: the one-time "What's new" card has been handled (fresh installs get the guide instead)
      sound: !(parsed && parsed.sound === false), // v19.4 preview 6: soft ding after a save (default ON)
      speakBack: !(parsed && parsed.speakBack === false), // v19.4 preview 6: the app says the entry back (default ON)
      haptics: !(parsed && parsed.haptics === false), // v19.4 preview 5: tiny vibration on taps (default ON)
      showItems: !!(parsed && parsed.showItems === true), // v19.4 preview 4: item (idli / dosa) tiles on Today — default OFF (voice / typed entries still use the item list)
      shakeVoice: !!(parsed && parsed.shakeVoice === true), // v19: shake the phone twice → voice entry (default OFF)
      voiceFixV9: true,
      recipes: parsed && parsed.recipes,
      autoStockSince: parsed && parsed.autoStockSince,
      lastBackup: parsed && parsed.lastBackup,
      lastBackupDate: parsed && typeof parsed.lastBackupDate === "string" ? parsed.lastBackupDate : null,
      backupRemindTime: parsed && /^\d{2}:\d{2}$/.test(String(parsed.backupRemindTime || "")) ? String(parsed.backupRemindTime) : "",
      backupRemindDismissedDate: parsed && typeof parsed.backupRemindDismissedDate === "string" ? parsed.backupRemindDismissedDate : null,
      backupSnoozeUntil: parsed && parsed.backupSnoozeUntil,
      pin: parsed && parsed.pin,
      auditLog: parsed && parsed.auditLog,
      deviceName: parsed && parsed.deviceName,
      galla: parsed && parsed.galla,
      upiChecks: parsed && parsed.upiChecks && typeof parsed.upiChecks === "object" ? parsed.upiChecks : {},
      micSize: parsed && /^(sm|md|lg)$/.test(parsed.micSize) ? parsed.micSize : "md",
      entryLayout: parsed && parsed.entryLayout === "dock" ? "dock" : "mic",
      textSize: parsed && parsed.textSize === "big" ? "big" : "normal",
      vividMode: !!(parsed && parsed.vividMode === true),
      wordFixes: L.normalizeWordFixes(parsed && parsed.wordFixes),
      staffAttendance: L.normalizeAttendance(parsed && parsed.staffAttendance),
      upiDailyTotals: parsed && parsed.upiDailyTotals && typeof parsed.upiDailyTotals === "object" ? parsed.upiDailyTotals : {},
      suppliers: parsed && parsed.suppliers,
      supplierTx: parsed && parsed.supplierTx,
      combos: parsed && parsed.combos,
      dayCutoffHour: parsed && parsed.dayCutoffHour,
      kadanPay: parsed && parsed.kadanPay,
      lastArchive: parsed && parsed.lastArchive,
      peopleMerges: parsed && parsed.peopleMerges,
      peopleNotSame: parsed && parsed.peopleNotSame,
      itemKinds: parsed && parsed.itemKinds,
      owes: parsed && parsed.owes,
      reminders: parsed && parsed.reminders,
      peoplePhones: parsed && parsed.peoplePhones,
      shopSub: parsed && parsed.shopSub,
      // v19.5: shop profile (owner, place, small photo) + one-time "add your shop name" card
      ownerName: L.cleanProfileText(parsed && parsed.ownerName, 40),
      shopPlace: L.cleanProfileText(parsed && parsed.shopPlace, 60),
      shopPhoto: L.cleanShopPhoto(parsed && parsed.shopPhoto),
      profileAsked: !!(parsed && parsed.profileAsked === true),
      wizardDone: parsed && parsed.wizardDone,
      shopTemplate: parsed && parsed.shopTemplate,
      shopUpiId: parsed && typeof parsed.shopUpiId === "string" ? parsed.shopUpiId.trim().slice(0, 80) : "",
      shopQrImg: L.cleanShopPhoto(parsed && parsed.shopQrImg),
      dailyTarget: (() => { const n = Number(parsed && parsed.dailyTarget); return Number.isFinite(n) && n > 0 ? Math.min(10000000, L.roundMoney(n)) : 0; })()
    };
    if (!parsed || parsed.kadanPay == null || parsed.dayCutoffHour == null) state.settingsMigrated = true;
    if (!parsed || !parsed.galla || !parsed.suppliers) state.settingsMigrated = true;
    if (parsed && !parsed.voiceFixV9) state.settingsMigrated = true;
    // v10: fill in recipes / auto-stock start day / backup fields / PIN (never touches entries)
    if (!parsed || !parsed.autoStockSince || !parsed.recipes) state.settingsMigrated = true;
    state.settings = L.migrateV18(L.migrateV17(L.migrateV15(L.migrateV12(L.migrateV11(L.migrateV10(state.settings, state.entries, L.todayISO())), state.entries))), state.entries);
    L.setPersonMerges(state.settings.peopleMerges);
    L.setDayCutoff(state.settings.dayCutoffHour);
  }

  function normalizeVoiceLang(v, lang) {
    if (v === "tanglish") return "en-IN";
    if (["ta-IN", "en-IN", "hi-IN", "mr-IN", "gu-IN", "te-IN", "kn-IN", "ml-IN", "bn-IN"].indexOf(v) !== -1) return v;
    return L.speechLangFor(lang || "ta");
  }

  function loadStore() {
    let fresh = false;
    try { fresh = !LEGACY_DEFAULTS && !localStorage.getItem(STORE_KEY) && !localStorage.getItem(SETTINGS_KEY); } catch (e) { fresh = false; }
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        const all = Array.isArray(data) ? data : Array.isArray(data.entries) ? data.entries : [];
        const sp = L.splitTombstones(all); // v18: deleted entries stay as tombstones (never shown, never counted)
        const keepIds = new Set();
        for (const e of sp.live) { if (e && e.isUpiRollup && Array.isArray(e.covers)) e.covers.forEach((id) => keepIds.add(id)); }
        state.entries = sp.live;
        state.tombs = L.purgeTombstones(sp.tombs, undefined, undefined, keepIds).entries;
      }
    } catch (e) {
      try { const bad = localStorage.getItem(STORE_KEY); if (bad) localStorage.setItem(STORE_KEY + "-corrupt-" + Date.now(), bad); } catch (e2) { /* ignore */ }
      state.entries = [];
    }
    try {
      const s = localStorage.getItem(SETTINGS_KEY);
      applySettingsObject(s ? JSON.parse(s) : null);
    } catch (e) {
      try { const bad = localStorage.getItem(SETTINGS_KEY); if (bad) localStorage.setItem(SETTINGS_KEY + "-corrupt-" + Date.now(), bad); } catch (e2) { /* ignore */ }
    }
    if (fresh) { // v19.6: genuinely new phone — no shop name, no items until the owner adds them
      state.settings.shopName = "";
      state.settings.menu = [];
      state.settings.newDefaultsV196 = true;
      state.settingsMigrated = true;
    }
  }

  /** Reconcile the automatic stock moves with the current entries (idempotent). */
  function syncStock() {
    try {
      const r = L.syncAutoStock(state.entries, state.settings);
      if (r.changed) { state.settings.stock = r.stock; state.settings.stockMoves = r.stockMoves; }
    } catch (e) { /* never block saving an entry because of stock maths */ }
  }

  function saveStore(opts) {
    L.setPersonMerges(state.settings.peopleMerges);
    syncStock();
    syncCredit();
    const keepIds = new Set();
    for (const e of state.entries || []) { if (e && !e.deleted && e.isUpiRollup && Array.isArray(e.covers)) e.covers.forEach((id) => keepIds.add(id)); }
    state.tombs = L.purgeTombstones(state.tombs, undefined, undefined, keepIds).entries; // keep archived UPI tombstones forever; drop other tombstones >60 days
    let es = JSON.stringify(rawEntries());
    let ss = JSON.stringify(state.settings);
    try {
      persistAll(es, ss);
      state.saveFailed = false;
    } catch (err) {
      // v12: storage full. Never lose the entry silently: try trimming the edit log / old manual stock history once,
      // otherwise keep everything in memory, say so loudly and offer a backup.
      let ok = false;
      try {
        state.settings = L.compactSettings(state.settings, { auditKeep: 100, keepDays: 180 }).settings;
        ss = JSON.stringify(state.settings);
        persistAll(es, ss);
        ok = true;
      } catch (err2) { ok = false; }
      state.saveFailed = !ok;
      if (!ok) { try { toast(S("⚠️ சேமிக்க முடியவில்லை — நினைவு நிரம்பியது! காப்பு எடுங்கள்", "⚠️ Could not save — storage full! Back up now"), { ms: 6000 }); } catch (e3) { /* ignore */ } }
    }
    updateStorageInfo(es, ss);
    try { idbMirrorSave(es, ss); } catch (e) { /* optional mirror */ }
    if (typeof renderBanners === "function") { try { renderBanners(); } catch (e) { /* ignore */ } }
    // v18+: cloud queue & auto-flush when Firebase is configured
    try {
      const SY = window.KadaiSync;
      if (SY && SY.enabled()) {
        const now = rawEntries();
        if (!(opts && opts.fromCloud)) {
          const ops = SY.diffOps("entries", state.syncPrev || [], now);
          if (ops.length) {
            let q = SY.queueLoad(localStorage);
            ops.forEach((o) => { q = SY.queueAdd(q, o); });
            SY.queueSave(localStorage, q);
          }
          if (SY.status().state === "ready") {
            if (ops.length) SY.flush(localStorage).catch(() => {});
            if (SY.status().role === "owner" && state.lastCloudSettings !== ss) {
              state.lastCloudSettings = ss;
              SY.pushSettings(state.settings).catch(() => {});
            }
          }
        }
        state.syncPrev = now.map((e) => Object.assign({}, e));
      }
    } catch (e) { /* the cloud must never break local saving */ }
  }
  function applyRemoteCloud(payload) {
    if (!payload) return;
    let changed = false;
    try {
      const SY = window.KadaiSync;
      if (Array.isArray(payload.entries) && SY) {
        const merged = SY.mergeLists(rawEntries(), payload.entries);
        const nextLive = [];
        const nextTombs = [];
        merged.forEach((r) => { if (r && r.deleted) nextTombs.push(r); else if (r) nextLive.push(r); });
        if (JSON.stringify(merged) !== JSON.stringify(rawEntries())) {
          state.entries = nextLive;
          state.tombs = nextTombs;
          changed = true;
        }
      }
      if (payload.settings && typeof payload.settings === "object") {
        const curShop = state.settings.shopName;
        const remote = Object.assign({}, payload.settings);
        delete remote.updatedBy;
        delete remote.updatedAt;
        if (!curShop && remote.shopName) { state.settings.shopName = remote.shopName; changed = true; }
        if (Array.isArray(remote.menu) && remote.menu.length && (!state.settings.menu || !state.settings.menu.length)) {
          state.settings.menu = remote.menu; changed = true;
        }
      }
      if (changed) {
        saveStore({ fromCloud: true });
        render();
      }
    } catch (e) { /* never break UI on remote merge */ }
  }
  function renderCloudStatus() {
    const el = document.getElementById("cloudStatus");
    if (!el) return;
    let info = { state: "off", role: null, inviteCode: null, email: null, error: null };
    try { if (window.KadaiSync) info = window.KadaiSync.status(); } catch (e) { /* ignore */ }
    const st = info.state || "off";
    if (st === "off") el.textContent = "☁️ " + S("கிளவுட் ஒத்திசைவு: இன்னும் அமைக்கப்படவில்லை (போன் நினைவகம் + காப்பு)", "Cloud Sync: not set up yet (phone storage + backup)");
    else if (st === "ready") {
      const who = info.role === "owner" ? (info.email || S("உரிமையாளர்", "Owner")) : S("பணியாளர்", "Worker");
      if (info.error) el.textContent = "⚠️ " + who + " — " + info.error;
      else el.textContent = "☁️ " + S("இணைக்கப்பட்டது (" + who + ") — எல்லா போன்களுக்கும் ஒத்திசைக்கப்படுகிறது", "Connected (" + who + ") — synced across phones");
    } else if (st === "loading") el.textContent = "☁️ " + S("கிளவுட் இணைகிறது…", "Cloud connecting…");
    else if (st === "signedout") el.textContent = "☁️ " + (info.error ? ("⚠️ " + info.error) : S("கிளவுட் தயார் — Google அல்லது கடை குறியீடு மூலம் இணையுங்கள்", "Cloud ready — sign in with Google or join with a shop code"));
    else el.textContent = "☁️ " + S("இணையத்திற்காகக் காத்திருக்கிறது — போனில் சேமிக்கப்படுகிறது", "Waiting for internet — saved on this phone");

    const outBox = document.getElementById("cloudSignedOut");
    const inBox = document.getElementById("cloudSignedIn");
    const invBox = document.getElementById("cloudInviteBox");
    const invCode = document.getElementById("cloudInviteCode");
    if (outBox) outBox.hidden = !(st === "signedout" || st === "offline" || st === "error");
    if (inBox) inBox.hidden = st !== "ready";
    if (invBox) invBox.hidden = !(st === "ready" && info.role === "owner");
    if (invCode) invCode.textContent = info.inviteCode || "—";
  }
  function bindCloud() {
    const SY = window.KadaiSync;
    if (!SY) return;
    const ownerBtn = document.getElementById("btnCloudOwner");
    const joinBtn = document.getElementById("btnCloudJoin");
    const codeIn = document.getElementById("cloudCodeIn");
    const invBtn = document.getElementById("btnCloudInvite");
    const copyBtn = document.getElementById("btnCloudCopy");
    const syncBtn = document.getElementById("btnCloudSyncNow");
    const outBtn = document.getElementById("btnCloudSignOut");
    if (ownerBtn) ownerBtn.addEventListener("click", () => { SY.signInOwner().then(renderCloudStatus); });
    if (joinBtn) joinBtn.addEventListener("click", () => {
      const code = codeIn ? codeIn.value : "";
      if (!SY.validShopCode(code)) { toast(S("சரியான 8 எழுத்து கடை குறியீட்டை உள்ளிடவும்", "Enter a valid 8-character shop code")); return; }
      SY.joinAsWorker(code).then(renderCloudStatus);
    });
    if (invBtn) invBtn.addEventListener("click", () => {
      SY.createInvite().then((c) => {
        renderCloudStatus();
        if (c) toast(S("புதிய கடை குறியீடு: " + c, "New shop code: " + c));
      });
    });
    if (copyBtn) copyBtn.addEventListener("click", () => {
      const c = SY.status().inviteCode;
      if (!c) { SY.createInvite().then((nc) => { if (nc && navigator.clipboard) navigator.clipboard.writeText(nc).catch(() => {}); renderCloudStatus(); toast(S("குறியீடு நகலெடுக்கப்பட்டது: " + nc, "Code copied: " + nc)); }); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(c).catch(() => {});
      toast(S("குறியீடு நகலெடுக்கப்பட்டது: " + c, "Code copied: " + c));
    });
    if (syncBtn) syncBtn.addEventListener("click", () => {
      SY.syncNow(localStorage).then(() => { renderCloudStatus(); toast(S("✓ கிளவுட் ஒத்திசைவு முடிந்தது", "✓ Cloud synced")); });
    });
    if (outBtn) outBtn.addEventListener("click", () => {
      SY.signOut().then(() => { renderCloudStatus(); toast(S("கிளவுட்டிலிருந்து வெளியேறியது (போன் தரவு பாதுகாப்பானது)", "Signed out (phone data kept safe)")); });
    });
  }

  /** Live entries + tombstones: what is saved, backed up and merged (state.entries is live only). */
  function rawEntries() {
    return state.entries.concat(state.tombs || []);
  }
  /** v18: the ledger works on live + tombstones; every add / edit / remove keeps state.tombs in step. */
  function ledger() {
    const led = L.createLedger(rawEntries());
    const wrap = Object.assign({}, led);
    for (const k of ["add", "edit", "remove"]) {
      wrap[k] = function () {
        const r = led[k].apply(led, arguments);
        state.tombs = led.tombstones();
        return r;
      };
    }
    return wrap;
  }

  function formatMoney(n) {
    if (n == null || Number.isNaN(Number(n))) return "₹0";
    const num = L.roundMoney(Number(n));
    const abs = Math.abs(num);
    const formatted = abs.toLocaleString("en-IN", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2
    });
    return (num < 0 ? "-₹" : "₹") + formatted;
  }

  function formatDateTa(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const l = curLang();
    if (l === "ta") return `${d} ${MONTHS_TA[m - 1]}, ${DAYS_TA[dt.getDay()]}`;
    try {
      return new Intl.DateTimeFormat(l + "-IN", { day: "numeric", month: "long", weekday: "long" }).format(dt);
    } catch (e) {
      return iso;
    }
  }

  function isToday(iso) {
    return iso === L.todayISO();
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const UNDO_MS = 5000; // v11: undo window after a voice / quick save

  /** v18.2: a short buzz when something is saved (menu tile, quick entry, voice, combos) — silently ignored where unsupported. */
  /** v19.4 preview 5: current Cash / UPI choice for new sales (follows Settings → default payment until the person picks one) */
  function curPay() { return state.menuPay ? (state.menuPay === "upi" ? "upi" : "cash") : (state.settings && state.settings.defaultPay === "cash" ? "cash" : "upi"); }
  /** default for a NEW entry of this type: sales follow the default (UPI); expenses stay Cash */
  function defaultPayFor(type) { return type === "income" ? curPay() : "cash"; }
  function buzz() {
    try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) { /* ignore */ }
  }
  /** Skip the save buzz when the entry came from voice and micBuzz() just fired. */
  function saveBuzz(fromVoice) {
    if (fromVoice && micBuzz._last && Date.now() - micBuzz._last < 300) return;
    buzz();
  }
  /** Short 15 ms vibration when the mic starts or stops; deduped so one tap never vibrates twice. */
  function micBuzz() {
    if (state.settings && state.settings.haptics === false) return;
    const now = Date.now();
    if (micBuzz._last && now - micBuzz._last < 250) return;
    micBuzz._last = now;
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) { /* ignore */ }
  }



  /* ---------- v19.4 preview 7: first-run guide (3 steps) + one-time "What's new" for people who update ---------- */
  const GUIDE = [
    { art: "mic", ta: "மைக்கை தொடுங்க, 'இட்லி 5' சொல்லுங்க", en: "Tap the mic, say 'Idli 5'" },
    { art: "undo", ta: "தப்பா போனா 'திரும்பப் பெறு'", en: "Mistake? Tap Undo" },
    { art: "moon", ta: "இரவு 'கணக்கு முடி'", en: "At night, Close Day" },
    { art: "shop", ta: "உங்க கடை பேர், உங்க பேர் சொல்லுங்க", en: "Say your shop name and your name" }
  ];
  function guideArt(i) {
    if (i === 3) {
      const shop = isDefaultShopName(state.settings.shopName) ? "" : state.settings.shopName;
      return '<div class="g-form" id="gForm">' +
        '<label class="lab" for="gShop">' + H("கடை பேர்", "Shop name") + '</label><div class="pf-field"><input class="full" id="gShop" maxlength="60" autocomplete="off" placeholder="' + escapeHtml(S("வடா பாவ், மெடிக்கல், டீ கடை…", "Vada pav, Medical, Tea stall…")) + '" value="' + escapeHtml(shop) + '"><button type="button" class="pf-mic" data-dictate="gShop" aria-label="' + escapeHtml(S("பேசி போடு", "Say it")) + '">🎤</button></div>' +
        '<div class="g-ex">' + H("எ.கா: வடா பாவ், மெடிக்கல், டீ கடை, சைனீஸ்", "e.g. Vada pav, Medical, Tea stall, Chinese") + '</div>' +
        '<label class="lab" for="gOwner">' + H("உங்க பேர்", "Owner name") + '</label><div class="pf-field"><input class="full" id="gOwner" maxlength="40" autocomplete="off" value="' + escapeHtml(state.settings.ownerName || "") + '"><button type="button" class="pf-mic" data-dictate="gOwner" aria-label="' + escapeHtml(S("பேசி போடு", "Say it")) + '">🎤</button></div>' +
        '<div class="g-form-note">' + H("பிறகும் மாற்றலாம் — மேலே கடை பேரைத் தொடுங்க", "You can change it later — tap the shop name at the top") + "</div></div>";
    }
    if (i === 0) return '<div class="g-mic">' + iconSvg("mic") + '</div><div class="g-bubble">' + HN("இட்லி 5", "Idli 5", "“", "”") + '</div><div class="g-ok">✓ ₹50</div>';
    if (i === 1) return '<div class="g-toast"><span class="g-t1">' + HN("சேமிச்சாச்சு", "Saved", "", " ✓") + '</span><span class="g-undo">' + HN("திரும்பப் பெறு", "Undo", "↩ ") + '</span></div><div class="g-arrow" aria-hidden="true">👆</div>';
    return '<div class="g-moon" aria-hidden="true">🌙</div><div class="g-card"><span>₹</span><b>' + H("கணக்கு முடி", "Close day") + '</b></div>';
  }
  function paintGuide() {
    const i = state.guideStep || 0;
    const g = GUIDE[i];
    document.getElementById("guideArt").innerHTML = guideArt(i);
    document.getElementById("guideTa").textContent = P(g.ta, g.en);
    const en = document.getElementById("guideEn");
    en.textContent = g.en;
    en.hidden = curLang() === "en";
    document.querySelectorAll("#guideDots i").forEach((d, k) => d.classList.toggle("on", k === i));
    const last = i === GUIDE.length - 1;
    document.getElementById("guideNextTa").textContent = last ? P("ஆரம்பிக்கலாம்", "Let's start") : P("அடுத்து", "Next");
    const ne = document.getElementById("guideNextEn");
    ne.textContent = last ? "Let's start" : "Next";
    ne.hidden = curLang() === "en";
    document.getElementById("guideSkip").hidden = false; // v19.5: the last step (shop name) can be skipped too
    document.getElementById("guide").setAttribute("data-step", String(i + 1));
    speak(P(g.ta, g.en));
  }
  function openGuide() {
    state.guideStep = 0;
    document.getElementById("guide").hidden = false;
    document.body.classList.add("guide-open");
    paintGuide();
  }
  function closeGuide() {
    document.getElementById("guide").hidden = true;
    document.body.classList.remove("guide-open");
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    if (state.settings.guidePending || !state.settings.guideSeen || !state.settings.profileAsked) { state.settings.guidePending = false; state.settings.guideSeen = true; state.settings.profileAsked = true; saveStore(); }
    render();
  }
  /** v19.5: the guide's last step — save what was typed or said (empty = keep as it is) */
  function saveGuideShop() {
    const sh = document.getElementById("gShop"), ow = document.getElementById("gOwner");
    const shop = L.cleanProfileText(sh && sh.value, 60), owner = L.cleanProfileText(ow && ow.value, 40);
    if (shop) state.settings.shopName = shop;
    if (owner) state.settings.ownerName = owner;
    state.settings.profileAsked = true;
  }
  function guideNext() {
    if ((state.guideStep || 0) >= GUIDE.length - 1) { saveGuideShop(); closeGuide(); return; }
    state.guideStep = (state.guideStep || 0) + 1;
    paintGuide();
  }
  function closeWhatsNew() {
    document.getElementById("whatsNew").hidden = true;
    document.body.classList.remove("guide-open");
    state.settings.introV194 = true;
    saveStore();
  }
  /** brand-new installs get the guide once; people who already had data get the "What's new" card once */
  function maybeIntro() {
    if (window.__KADAI_NO_INTRO__ || window.__KADAI_CLASSIC__ || DEMO) return;
    if (!state.settings.lang) return;
    const wiz = document.getElementById("shopFirst");
    if (wiz && !wiz.hidden) return;
    if (!document.getElementById("guide").hidden || !document.getElementById("whatsNew").hidden) return;
    if (state.settings.guidePending) { openGuide(); return; }
    if (!state.settings.introV194) {
      document.getElementById("whatsNew").hidden = false;
      document.body.classList.add("guide-open");
    }
  }

  /* ---------- v19.4 preview 7: voice cards follow the active tab (Today / Credit) ---------- */
  function placeVoiceZone() {
    const z = document.getElementById("voiceZone");
    if (!z) return;
    const slot = document.getElementById(state.tab === "Kadan" ? "voiceSlotKadan" : "voiceSlotToday");
    if (slot && z.parentNode !== slot) slot.appendChild(z);
  }
  function setKTyping(on) {
    const row = document.getElementById("kQuickRow");
    if (row) row.hidden = !on;
    document.body.classList.toggle("k-typing", !!on);
    const b = document.getElementById("btnKTypeToggle");
    if (b) b.setAttribute("aria-expanded", on ? "true" : "false");
    if (on) setTimeout(() => { const q = document.getElementById("kEntry"); if (q && q.focus) q.focus(); }, 60);
  }

  /* ---------- v19.4 preview 6: instant reward — ding, count-up, green check, speak-back ---------- */
  function reducedMotion() { try { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }
  let _audioCtx = null;
  /** soft two-note "ding" made with WebAudio (no sound files); silent if switched off or unsupported */
  function ding() {
    state.lastDing = Date.now();
    if (state.settings && state.settings.sound === false) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!_audioCtx) _audioCtx = new AC();
      if (_audioCtx.state === "suspended" && _audioCtx.resume) _audioCtx.resume();
      const t = _audioCtx.currentTime;
      [[880, 0], [1318.5, 0.09]].forEach((n) => {
        const o = _audioCtx.createOscillator();
        const g = _audioCtx.createGain();
        o.type = "sine";
        o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t + n[1]);
        g.gain.exponentialRampToValueAtTime(0.16, t + n[1] + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + 0.3);
        o.connect(g); g.connect(_audioCtx.destination);
        o.start(t + n[1]); o.stop(t + n[1] + 0.32);
      });
    } catch (e) { /* ignore */ }
  }
  const TTS_LANG = { ta: "ta-IN", hi: "hi-IN", mr: "mr-IN", gu: "gu-IN", raj: "hi-IN", bho: "hi-IN", awa: "hi-IN", mai: "hi-IN", te: "te-IN", kn: "kn-IN", ml: "ml-IN", bn: "bn-IN", en: "en-IN" };
  /** say a short line in the current language; skipped silently when the phone has no speech / no voice for it */
  function speak(text) {
    state.lastSpoken = text;
    if (!text || (state.settings && state.settings.speakBack === false)) return;
    try {
      const ss = window.speechSynthesis;
      if (!ss || typeof SpeechSynthesisUtterance === "undefined") return;
      const lang = TTS_LANG[curLang()] || "en-IN";
      const voices = (ss.getVoices && ss.getVoices()) || [];
      const pre = lang.slice(0, 2);
      if (voices.length && !voices.some((v) => String(v.lang || "").toLowerCase().replace("_", "-").indexOf(pre) === 0)) return;
      ss.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.95;
      ss.speak(u);
    } catch (e) { /* ignore */ }
  }
  /** "இட்லி 5, 50 ரூபாய்" / "Expense milk, 40 rupees" */
  function spokenEntry(e) {
    const l = curLang();
    const item = itemName(e.item) || "";
    const q = e.qty != null && e.unitPrice != null && Number(e.qty) > 0 ? " " + e.qty : "";
    const amt = L.roundMoney(Math.abs(Number(e.amount) || 0));
    const rs = { ta: "ரூபாய்", hi: "रुपये", mr: "रुपये", gu: "રૂપિયા", raj: "रुपया", te: "రూపాయలు", kn: "ರೂಪಾಯಿ", ml: "രൂപ", bn: "টাকা", bho: "रुपया", awa: "रुपया", mai: "रुपया", en: "rupees" }[l] || "rupees";
    const ex = { ta: "செலவு", hi: "खर्च", mr: "खर्च", gu: "ખર્ચ", raj: "खर्चो", te: "ఖర్చు", kn: "ಖರ್ಚು", ml: "ചെലവ്", bn: "খরচ", bho: "खर्च", awa: "खर्च", mai: "खर्च", en: "Expense" }[l] || "Expense";
    const who = String(e.customerName || "").trim();
    if (who && e.category === "received-from") {
      const got = { ta: "வந்தது", hi: "मिला", mr: "मिळाले", gu: "મળ્યા", raj: "मिल्या", te: "వచ్చింది", kn: "ಬಂದಿದೆ", ml: "ലഭിച്ചു", bn: "পেয়েছি", bho: "मिलल", awa: "मिला", mai: "भेटल", en: "received" }[l] || "received";
      return who + ", " + amt + " " + rs + " " + got;
    }
    if (who && (L.payModeOf(e) === "credit" || e.category === "paid-to")) {
      const cr = e.category === "paid-to"
        ? ({ ta: "கொடுத்தது", hi: "दिया", mr: "दिले", gu: "આપ્યા", raj: "दिया", te: "ఇచ్చాను", kn: "ಕೊಟ್ಟೆ", ml: "കൊടുത്തു", bn: "দিলাম", bho: "देलीं", awa: "दीन्ह", mai: "देलहुँ", en: "paid" }[l] || "paid")
        : ({ ta: "கடன்", hi: "उधार", mr: "उधार", gu: "ઉધાર", raj: "उधार", te: "అప్పు", kn: "ಸಾಲ", ml: "കടം", bn: "ধার", bho: "उधार", awa: "उधार", mai: "उधार", en: "credit" }[l] || "credit");
      return who + ", " + amt + " " + rs + " " + cr;
    }
    const base = (item + q).trim() + (item || q ? ", " : "") + amt + " " + rs;
    return e.type === "expense" ? ex + " " + base : base;
  }
  /** sounds + words after a save; the green check and the count-up are drawn by render() */
  function feedback(entries) {
    const list = (entries || []).filter(Boolean);
    if (!list.length) return;
    ding();
    speak(list.slice(0, 3).map(spokenEntry).join(". "));
  }
  /** call BEFORE render(): the new rows get a green check and the totals count up */
  function markSaved(ids) {
    state.justSaved = new Set(ids || []);
    state.animTotals = true;
    state.animCredit = true;
    clearTimeout(markSaved._t);
    markSaved._t = setTimeout(() => { state.justSaved = null; }, 2400);
  }
  let _countRaf = 0;
  /** totals tick up from the old number to the new one (~400 ms); skipped for reduced motion / automation */
  function countUpTotals(vals) {
    const prev = state.lastTotals;
    state.lastTotals = vals;
    if (!state.animTotals) return;
    state.animTotals = false;
    if (!prev || prev.date !== vals.date || reducedMotion() || navigator.webdriver) return;
    const keys = Object.keys(vals.n).filter((k) => prev.n[k] != null && prev.n[k] !== vals.n[k] && !vals.skip[k]);
    if (!keys.length) return;
    cancelAnimationFrame(_countRaf);
    const t0 = performance.now(), DUR = 420;
    const step = (now) => {
      const f = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - f, 3);
      keys.forEach((k) => {
        const el = document.getElementById(k);
        if (!el) return;
        el.textContent = formatMoney(f >= 1 ? vals.n[k] : prev.n[k] + (vals.n[k] - prev.n[k]) * e);
      });
      if (f < 1) _countRaf = requestAnimationFrame(step);
    };
    _countRaf = requestAnimationFrame(step);
    keys.forEach((k) => { const el = document.getElementById(k); if (el) { el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick"); } });
  }
  /** big friendly "didn't get it" card with a retry mic (no technical text) */
  function showNotUnderstood() {
    const c = document.getElementById("nuCard");
    if (!c) { toast(S("புரியல, மீண்டும் சொல்லுங்க", "Didn't get it, say again")); return; }
    c.hidden = false;
    state.nuShown = true;
    speak(P("புரியல, மீண்டும் சொல்லுங்க", "Didn't get it, say again"));
    if (!micBuzz._last || Date.now() - micBuzz._last > 300) buzz();
  }
  function hideNotUnderstood() {
    const c = document.getElementById("nuCard");
    if (c) c.hidden = true;
    state.nuShown = false;
  }
  function setTyping(on) {
    document.body.classList.toggle("typing", !!on);
    const b = document.getElementById("btnTypeToggle");
    if (b) b.setAttribute("aria-expanded", on ? "true" : "false");
    if (on) setTimeout(() => { const q = document.getElementById("quickEntry"); if (q && q.focus) q.focus({ preventScroll: false }); }, 60);
  }
  /** v19.4 preview 5: tactile taps — a 10 ms buzz (if supported and not switched off) + a quick ripple; the press-down scale is pure CSS */
  const TAP_SEL = "button, [role=button], .row, .tw-tile, .more-item, .swatch, .menu-btn, label.check-row, label.pf-btn";
  function bindTactile() {
    document.addEventListener("pointerdown", (ev) => {
      const t = ev.target && ev.target.closest ? ev.target.closest(TAP_SEL) : null;
      if (!t || t.disabled) return;
      const isMic = !!(t.closest && t.closest("#micBig, #micCredit, #nuRetry"));
      if (!isMic && (!state.settings || state.settings.haptics !== false)) { try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) { /* ignore */ } }
      if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      try {
        const r = t.getBoundingClientRect();
        const d = Math.max(r.width, r.height) * 1.6;
        const sp = document.createElement("span");
        sp.className = "ripple";
        sp.style.cssText = "width:" + d + "px;height:" + d + "px;left:" + (ev.clientX - r.left - d / 2) + "px;top:" + (ev.clientY - r.top - d / 2) + "px";
        t.classList.add("rip-host");
        t.appendChild(sp);
        setTimeout(() => { sp.remove(); if (!t.querySelector(".ripple")) t.classList.remove("rip-host"); }, 480);
      } catch (e) { /* ignore */ }
    }, { passive: true });
  }

  function toast(msg, opts) {
    opts = opts || {};
    const el = document.getElementById("toast");
    const msgEl = document.getElementById("toastMsg") || el;
    const undoBtn = document.getElementById("toastUndo");
    const editBtn = document.getElementById("toastEdit");
    msgEl.innerHTML = opts.html ? msg : msgHtml(msg);
    const pcb0 = document.getElementById("toastPay");
    if (pcb0) pcb0.hidden = true;
    if (undoBtn) undoBtn.hidden = !(opts.undo && (state.undoAction || state.undoEntry));
    if (editBtn) editBtn.hidden = !(opts.edit && state.lastSavedIds && state.lastSavedIds.length);
    el.classList.add("show");
    clearTimeout(toast._t);
    el.classList.remove("undo-timer");
    if (opts.undo) { void el.offsetWidth; el.classList.add("undo-timer"); } // thin countdown bar under the toast
    const ms = DEMO ? 600000 : (opts.ms || (opts.undo ? UNDO_MS : 2800));
    toast._t = setTimeout(() => {
      el.classList.remove("show");
      el.classList.remove("undo-timer");
      if (opts.undo) {
        state.undoEntry = null;
        state.undoAction = null;
        if (undoBtn) undoBtn.hidden = true;
      }
      if (editBtn) editBtn.hidden = true;
      const pcb = document.getElementById("toastPay");
      if (pcb) pcb.hidden = true;
    }, ms);
  }

  function hideToast() {
    clearTimeout(toast._t);
    const el = document.getElementById("toast");
    if (el) { el.classList.remove("show"); el.classList.remove("undo-timer"); }
    const u = document.getElementById("toastUndo");
    if (u) u.hidden = true;
    const e = document.getElementById("toastEdit");
    if (e) e.hidden = true;
    const pcb = document.getElementById("toastPay");
    if (pcb) pcb.hidden = true;
  }

  function undoLast() {
    const action = state.undoAction || (state.undoEntry ? { kind: "restore", entry: state.undoEntry } : null);
    state.undoEntry = null;
    state.undoAction = null;
    clearTimeout(toast._t);
    hideToast();
    state.lastSavedIds = [];
    if (!action) return;
    let result;
    if (action.kind === "removeMany") {
      const led = ledger();
      for (const id of action.ids) {
        result = led.remove(id);
        if (!result.ok) break;
      }
      if (action.wageIds && action.wageIds.length) {
        state.settings.wages = (state.settings.wages || []).filter((w) => action.wageIds.indexOf(w.id) === -1);
      }
      if (action.before) { state.settings.owes = action.before.owes; state.settings.reminders = action.before.reminders; if (!result) result = { ok: true, entries: state.entries }; }
      if (action.payIds && action.payIds.length) {
        state.settings.kadanPay = L.normalizeKadanPay(state.settings.kadanPay).filter((p) => action.payIds.indexOf(p.id) === -1);
        if (!result) result = { ok: true, entries: state.entries };
      }
    } else if (action.kind === "settings") {
      Object.keys(action.prev || {}).forEach((k) => { state.settings[k] = action.prev[k]; });
      result = { ok: true, entries: state.entries };
    } else if (action.kind === "multi") {
      const led = ledger();
      result = { ok: true };
      for (const a of action.actions.slice().reverse()) {
        const r = a.kind === "remove" ? led.remove(a.id) : led.edit(a.id, a.prev);
        if (!r.ok) { result = r; break; }
        result = r;
      }
    } else if (action.kind === "unpay") {
      const rp = L.removeKadanPayment(state.settings.kadanPay, action.id);
      if (rp.ok) {
        state.settings.kadanPay = rp.payments;
        audit("unpaid", null, null, { name: rp.rec.name, amount: rp.rec.amount, via: rp.rec.method, date: rp.rec.date });
        result = { ok: true, entries: state.entries };
      }
    } else if (action.kind === "remove") {
      result = ledger().remove(action.id);
    } else if (action.kind === "revert") {
      result = ledger().edit(action.id, action.prev);
    } else if (action.kind === "restore") {
      result = ledger().add(action.entry);
      if (result.ok) audit("restore", null, action.entry);
    }
    if (!result || !result.ok) {
      toast(S("மீட்க முடியவில்லை", "Could not undo"));
      return;
    }
    applyLedger(result, S("திரும்பப் பெற்றாச்சு ✓", "Undone ✓"));
  }
  function undoDelete() { undoLast(); }

  function speechSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function parsedHint(inputEl, hintEl) {
    const raw = inputEl.value.trim();
    if (!raw) {
      hintEl.textContent = "";
      hintEl.className = "hint";
      return null;
    }
    const n = L.parseTamilNumber(raw);
    if (n == null) {
      hintEl.textContent = S("எண்ணைப் புரிந்துகொள்ளவில்லை", "Could not read this number");
      hintEl.className = "hint bad";
      return null;
    }
    const moneyish = hintEl.id !== "hintQty" && hintEl.id !== "hintRefQty";
    hintEl.textContent = "→ " + (moneyish ? formatMoney(n) : String(n));
    hintEl.className = "hint ok";
    return n;
  }

  function fieldNumber(id) {
    const el = document.getElementById(id);
    const raw = el.value.trim();
    if (!raw) return { empty: true, value: null };
    return { empty: false, value: L.parseTamilNumber(raw), raw };
  }

  const DEFAULT_SHOP = { ta: DEFAULT_SHOP_TA, en: "Idli Dosa Tea Stall", hi: "इडली डोसा चाय दुकान", mr: "इडली डोसा चहा दुकान", gu: "ઇડલી ઢોસા ચા દુકાન", raj: "इडली डोसा चाय दुकान", te: "ఇడ్లీ దోశ టీ దుకాణం", kn: "ಇಡ್ಲಿ ದೋಸೆ ಚಹಾ ಅಂಗಡಿ", ml: "ഇഡ്ഡലി ദോശ ചായ കട", bn: "ইডলি ডোসা চা দোকান", bho: "इडली डोसा चाय दुकान", awa: "इडली डोसा चाय दुकान", mai: "इडली डोसा चाह दोकान" };
  /** Any language's default name counts as "not typed by the user" (v8 fix: Hindi name stuck in Tamil mode). */
  function isDefaultShopName(n) {
    const t = String(n || "").trim();
    return !t || Object.keys(DEFAULT_SHOP).some((k) => DEFAULT_SHOP[k] === t);
  }
  function shopTitle() {
    const n = state.settings.shopName;
    // v19.6: the old built-in "Idli Dosa Tea Stall" name (never typed by the owner) now counts as "no name yet"
    return isDefaultShopName(n) ? (LEGACY_DEFAULTS ? DEFAULT_SHOP[curLang()] : "") : n;
  }

  function render() {
    // v19.3: Summary / Shop never stay open in worker view (the PIN session ran out, or 🔒 was pressed)
    if ((state.tab === "Summary" || state.tab === "Shop") && L.isWorkerMode(state.settings, pinSessionOk())) state.tab = "Today";
    L.setPersonMerges(state.settings.peopleMerges);
    applyStaticLang();
    {
      const sn = document.getElementById("shopName"), t = shopTitle();
      sn.classList.toggle("shop-ph", !t);
      if (t) { sn.textContent = t; sn.title = t; }
      else { sn.innerHTML = '<span class="bi">' + '<span class="ta">' + escapeHtml(P("உங்க கடை பெயர் போடுங்க", "Add your shop name")) + "</span>" + (curLang() === "en" ? "" : '<span class="en">Add your shop name</span>') + "</span>"; sn.title = S("உங்க கடை பெயர் போடுங்க", "Add your shop name"); }
    }
    renderShopHead();
    document.getElementById("dateLabel").textContent = formatDateTa(state.date);
    document.getElementById("dateInput").value = state.date;
    document.getElementById("todayBtn").hidden = isToday(state.date);

    const t = L.computeTotals(state.entries, state.date);
    document.getElementById("totIncome").textContent = formatMoney(t.income);
    document.getElementById("totExpense").textContent = formatMoney(t.expense);
    const profitEl = document.getElementById("totProfit");
    profitEl.textContent = profitText(t.profit);
    const card = profitEl.closest(".tot");
    card.classList.toggle("neg", !profitHidden() && t.profit < 0);
    card.classList.toggle("masked", profitHidden());

    const pay = L.paymentBreakdown(state.entries, state.date);
    // v19.4 preview 3: Credit due (everything still owed to us in the credit book) + today's UPI sales
    let creditDue = 0;
    try { creditDue = (L.kadanBook(state.entries, state.settings.kadanPay) || []).reduce((a, g) => a + (Number(g.owed) || 0), 0); } catch (err) { creditDue = 0; }
    const cEl = document.getElementById("totCredit");
    if (cEl) cEl.textContent = formatMoney(L.roundMoney ? L.roundMoney(creditDue) : creditDue);
    const uEl = document.getElementById("totUpi");
    if (uEl) uEl.textContent = formatMoney(pay.upi);
    const scVal = document.getElementById("splitCashVal");
    if (scVal) scVal.textContent = formatMoney(pay.cash);
    const suVal = document.getElementById("splitUpiVal");
    if (suVal) suVal.textContent = formatMoney(pay.upi);
    const saVal = document.getElementById("splitAllVal");
    const kpToday = (Array.isArray(state.settings && state.settings.kadanPay) ? state.settings.kadanPay : []).filter((p) => p && p.date === state.date && (p.method === "cash" || p.method === "upi")).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const recvTotal = (Number(pay.cash) || 0) + (Number(pay.upi) || 0) + kpToday;
    if (saVal) saVal.textContent = formatMoney(L.roundMoney ? L.roundMoney(recvTotal) : recvTotal);
    const streakEl = document.getElementById("streakChip");
    if (streakEl && L.dailyStreak) {
      const sk = L.dailyStreak(state.entries, L.todayISO());
      streakEl.hidden = sk < 2;
      if (sk >= 2) { streakEl.textContent = "🔥 " + sk; streakEl.title = S("தொடர் நாட்கள்", "Daily streak"); }
    }
    const tw = document.getElementById("targetBarWrap");
    if (tw) {
      const tgt = Number(state.settings && state.settings.dailyTarget) || 0;
      tw.hidden = !(tgt > 0);
      if (tgt > 0) {
        const pct = Math.min(100, Math.round((t.income / tgt) * 100));
        const tl = document.getElementById("targetLbl"); if (tl) tl.innerHTML = TL("இலக்கு", "Target") + " " + escapeHtml(formatMoney(tgt));
        const tp = document.getElementById("targetPct"); if (tp) tp.textContent = pct + "%";
        const tf = document.getElementById("targetFill"); if (tf) tf.style.width = pct + "%";
      }
    }
    const pfMode = state.payFilter || "all";
    document.querySelectorAll("#paySplitBar .ps-btn").forEach((b) => {
      const on = b.getAttribute("data-pfilter") === pfMode;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    countUpTotals({ date: state.date, n: { totIncome: t.income, totExpense: t.expense, totUpi: pay.upi, totProfit: t.profit }, skip: { totProfit: profitHidden() } });
    document.getElementById("payLine").innerHTML =
      `<span>${TL("ரொக்கம்", "Cash")} ${formatMoney(pay.cash)}</span>` +
      `<span>UPI ${formatMoney(pay.upi)}</span>` +
      `<span>${TL("கடன்", "Credit")} ${formatMoney(pay.credit)}</span>`;

    document.getElementById("panelToday").hidden = state.tab !== "Today";
    document.getElementById("panelKadan").hidden = state.tab !== "Kadan";
    placeVoiceZone();
    document.getElementById("panelSummary").hidden = state.tab !== "Summary";
    document.getElementById("panelShop").hidden = state.tab !== "Shop";
    renderBizHint();
    if (state.tab === "Kadan") renderKadan();
    renderStockAlert();
    updateShopDot();
    renderComboRow();
    if (state.tab === "Summary") { renderGalla(); renderRoll(); }
    if (state.tab === "Shop") renderShop();
    applyCustomPrefs();
    document.querySelectorAll(".tabbar button").forEach((b) => {
      b.classList.toggle("on", b.getAttribute("data-tab") === state.tab);
    });
    document.querySelectorAll("#langTog button").forEach((b) => {
      b.classList.toggle("on", b.getAttribute("data-lang") === state.settings.voiceLang);
    });

    document.querySelectorAll("[data-setlang]").forEach((b) => {
      b.classList.toggle("on", b.getAttribute("data-setlang") === curLang());
    });
    document.querySelectorAll("[data-voicemode]").forEach((b) => {
      b.classList.toggle("on", b.getAttribute("data-voicemode") === (state.settings.voiceMode || "tap"));
    });
    const nf = document.getElementById("setMicPulse");
    if (nf) nf.checked = state.settings.micPulse === true;
    const sf = document.getElementById("setShowEnSub");
    if (sf) sf.checked = enSubOn();
    document.body.classList.toggle("no-en-sub", !enSubOn());
    renderSimple();
    syncMicLabel();
    renderPersons();
    renderKindCard();

    renderMenu();
    renderList();
    renderKadan();
    renderDueStrip();
    applyWorkerMode();
    renderPledger();
    renderSummary();
    renderBanners();
    renderBackupSettings();
    renderPinSettings();
  }

  function renderMenu() {
    const box = document.getElementById("menuGrid");
    box.innerHTML = (state.settings.menu || []).map((m) => {
      const l = curLang();
      let main = m.nameTa || m.nameEn;
      if (l === "en") main = m.nameEn || m.nameTa;
      else if (l !== "ta") {
        const tr = L.itemLabel(m.nameTa, l);
        main = tr !== m.nameTa ? tr : (m.nameEn || m.nameTa);
      }
      const label = escapeHtml(main);
      const en = l !== "en" && m.nameEn && m.nameEn !== main ? `<span class="en">${escapeHtml(m.nameEn)}</span>` : "";
      const icon = foodIcon(m.nameTa, m.nameEn, "income", m.id);
      const on = state.qtyForMenuId === m.id ? " on-qty" : "";
      return `<button type="button" class="menu-btn${on}" data-menu="${escapeHtml(m.id)}">
        <span class="menu-ico" aria-hidden="true">${icon}</span>
        <span class="nm bi" style="align-items:center"><span class="ta">${label}</span>${en}</span>
        <div class="pr">${formatMoney(m.price)}</div>
      </button>`;
    }).join("");
  }

  /** v19.4 preview 3: "10:12 AM" for the GPay-style row sub line (from createdAt) */
  function rowTime(e) {
    try {
      const d = new Date(e.createdAt);
      if (!e.createdAt || Number.isNaN(d.getTime())) return "";
      const t = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).replace(/\s?(am|pm)/i, (m) => " " + m.trim().toUpperCase());
      return `<span class="tm">${escapeHtml(t)}</span>`;
    } catch (err) { return ""; }
  }
  function renderList() {
    const pf = String(state.personFilter || "").trim().toLowerCase();
    const pfk = L.nameKey(state.personFilter);
    const pmode = state.payFilter || "all";
    const bar = document.getElementById("filterBar");
    if (bar) {
      bar.hidden = !pf && pmode === "all";
      const chips = [];
      if (pf) chips.push('<button type="button" id="clearFilter">✕ 👤 ' + escapeHtml(state.personFilter) + " — " + TL("எல்லாம் காட்டு", "Show all") + "</button>");
      if (pmode !== "all") {
        const pmLab = pmode === "upi" ? TL("UPI மட்டும்", "UPI only") : TL("ரொக்கம் மட்டும்", "Cash only");
        chips.push('<button type="button" id="clearPayFilter">✕ ' + (pmode === "upi" ? "📱 " : "💵 ") + pmLab + " — " + TL("எல்லாம் காட்டு", "Show all") + "</button>");
      }
      bar.innerHTML = chips.join(" ");
    }
    const list = state.entries
      .filter((e) => e.date === state.date)
      .filter((e) => !pf || L.nameKey(String(e.customerName || "").trim()) === pfk)
      .filter((e) => pmode === "all" || (e.type === "income" && L.payModeOf(e) === pmode))
      .slice()
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")) || String(b.id).localeCompare(String(a.id)));
    const box = document.getElementById("entryList");
    if (!list.length) {
      box.innerHTML = pmode !== "all"
        ? '<div class="empty">' + H("இந்தத் தேர்வில் இன்று பதிவுகள் இல்லை.", "No entries for this filter today.") + "</div>"
        : '<div class="empty">' + H("இன்று இன்னும் பதிவே இல்லை. மேலே பேசவும், தட்டச்சு செய்யவும், அல்லது மெனுவைத் தட்டவும்.", "No entries yet today. Speak, type, or tap a menu picture above.") + "</div>";
      return;
    }
    const fxMap = L.stockEffectsByEntry(state.settings.stockMoves);
    const justId = state.lastSavedEntryId || "";
    state.lastSavedEntryId = "";
    box.innerHTML = list.map((e) => {
      const signClass = e.type === "income" ? "in" : "ex";
      const fx = (fxMap.get(e.id) || []).map((m) => {
        const si = (state.settings.stock || []).find((x) => x.id === m.itemId);
        return si ? `<span class="meta stock-fx">🥣 ${escapeHtml(stockName(si))} ${m.type === "out" ? "−" : "+"}${escapeHtml(String(m.qty))} ${escapeHtml(unitName(si.unit))}</span>` : "";
      }).join("");
      const kind = e.type === "income" ? TL("வரவு", "In") : TL("செலவு", "Ex");
      const pm = L.payModeOf(e);
      const pay = `<span class="pay ${pm}">${TL(PAY_LABEL[pm].ta, PAY_LABEL[pm].en)}</span>`;
      const quLocal = L.qtyUnitLabel(e, curLang());
      const quEn = L.qtyUnitLabel(e);
      const qtyBit = e.qty != null && !Number.isNaN(Number(e.qty))
        ? `<span class="meta">${escapeHtml(quLocal)}${curLang() !== "en" && quEn !== quLocal && enSubOn() ? " (" + escapeHtml(quEn) + ")" : ""}${e.unitPrice != null ? " × " + formatMoney(e.unitPrice) : ""}</span>`
        : "";
      const calcBit = e.calc ? `<span class="meta calc">🧮 ${escapeHtml(e.calc)}</span>` : "";
      const veh = e.type === "expense" && e.vehicleNo ? `<span class="meta">${escapeHtml(S("வாகனம்", "Vehicle"))}: ${escapeHtml(e.vehicleNo)}</span>` : "";
      const cust = e.customerName
        ? (pm === "credit"
          ? `<span class="meta who">👤 ${escapeHtml(S("கடன்", "Credit"))}: ${escapeHtml(e.customerName)}${e.creditPaid ? " (" + escapeHtml(S("செலுத்தியது", "paid")) + ")" : ""}</span>`
          : `<span class="meta who">👤 ${escapeHtml(e.customerName)}</span>`)
        : "";
      const note = e.note ? `<span class="note">${escapeHtml(S("குறிப்பு", "Note"))}: ${escapeHtml(e.note)}</span>` : "";
      const adj = Number(e.amount) < 0 ? `<span class="adj-tag">${TL("சரிகட்டு", "Adj")}</span>` : "";
      const sub = itemEnSub(e.item);
      const canStep = e.type === "income" && e.unitPrice != null && Number(e.amount) >= 0;
      const stepper = canStep
        ? `<button type="button" class="qty-btn" data-act="qty" data-delta="-1" data-id="${escapeHtml(e.id)}">−</button><button type="button" class="qty-btn" data-act="qty" data-delta="1" data-id="${escapeHtml(e.id)}">+</button>`
        : "";
      const isOpen = state.openRow === e.id;
      return `<article class="row ${signClass}${Number(e.amount) < 0 ? " neg" : ""}${e.date !== L.todayISO() ? " past" : ""}${isOpen ? " open" : ""}${(state.justSaved && state.justSaved.has(e.id)) || e.id === justId ? " saved-ok just-saved" : ""}" data-id="${escapeHtml(e.id)}" tabindex="0" aria-expanded="${isOpen ? "true" : "false"}">
        <div class="row-main">
          <div class="item has-ico"><span class="it-ico" aria-hidden="true">${foodIcon(e.item, e.itemEn, e.type)}</span><span class="it-txt"${sub ? "" : " data-user"}>${escapeHtml(itemName(e.item) || "—")}${sub ? `<span class="en-sub">${escapeHtml(sub)}</span>` : ""}</span></div>
          <div class="row-sub">
            <span class="row-top"><span class="kind">${kind}</span>${pay}${rowTime(e)}${adj}</span>
            <span class="row-meta">${qtyBit}${calcBit}${veh}${cust}${note}${fx}</span>
          </div>
        </div>
        <div class="amt">${formatMoney(e.amount)}</div>
        <div class="row-actions">
          ${stepper}
          <button type="button" class="btn-edit" data-act="edit" data-id="${escapeHtml(e.id)}" aria-label="${escapeHtml(S("திருத்து", "Edit"))}">✏️</button>
          <button type="button" class="btn-del" data-act="delete" data-id="${escapeHtml(e.id)}" aria-label="${escapeHtml(S("நீக்கு", "Delete"))}">🗑️</button>
        </div>
      </article>`;
    }).join("");
  }

  /* ---------- v8: By person (given / received) ---------- */
  function alsoHtml(r) {
    const more = (r.names || []).filter((n) => n !== r.name);
    return more.length ? '<span class="also">' + escapeHtml(S("இதே நபர்", "Same person") + ": " + more.join(" · ")) + "</span>" : "";
  }
  function personRowsHtml(rows) {
    const pf = L.nameKey(state.personFilter);
    return rows.map((r) => {
      const bits = [];
      if (r.given) bits.push(`<span class="give">${escapeHtml(S("கொடுத்தது", "Given"))} ${formatMoney(r.given)}</span>`);
      if (r.received) bits.push(`<span class="get">${escapeHtml(S("பெற்றது", "Received"))} ${formatMoney(r.received)}</span>`);
      if (r.credit) bits.push(`<span class="give">${escapeHtml(S("கடன்", "Credit"))} ${formatMoney(r.credit)}</span>`);
      return `<button type="button" class="person-row${L.nameKey(r.name) === pf ? " on" : ""}" data-person="${escapeHtml(r.name)}">
        <span class="pn">👤 <span data-user>${escapeHtml(r.name)}</span>${alsoHtml(r)}</span>
        <span class="pv">${bits.join("<br>")}</span>
      </button>`;
    }).join("");
  }
  function renderPersons() {
    const rows = L.personTotals(state.entries, state.date);
    const head = `<h3>${H("பெயர் வாரியாக", "By person")}</h3><div class="help">${H("தட்டினால் அந்த நபரின் பதிவுகள் மட்டும்", "Tap a name to see only their entries")}</div>`;
    const card = document.getElementById("personCard");
    if (card) {
      card.hidden = !rows.length;
      // v18.2: collapsed to one slim line ("👤 By person (3)"); opens on tap, stays open while a person filter is on
      const open = state.personOpen || !!state.personFilter;
      const hd = `<h3>${H("பெயர் வாரியாக", "By person")} <span class="pc-n">(${rows.length})</span></h3>`;
      card.innerHTML = rows.length
        ? `<details class="pc-det"${open ? " open" : ""}><summary><span aria-hidden="true">👤</span>${hd}</summary><div class="help">${H("தட்டினால் அந்த நபரின் பதிவுகள் மட்டும்", "Tap a name to see only their entries")}</div>${personRowsHtml(rows)}</details>`
        : "";
    }
    const sum = document.getElementById("personSumCard");
    if (sum) {
      sum.innerHTML = head + (rows.length ? personRowsHtml(rows) : "<p class='help'>" + H("இன்று பெயருடன் பதிவு இல்லை.", "No entries with a name today.") + "</p>");
    }
  }
  function setPersonFilter(name) {
    const cur = L.nameKey(state.personFilter);
    state.personFilter = cur && cur === L.nameKey(name) ? "" : String(name || "");
    state.tab = "Today";
    render();
    const list = document.getElementById("entryList");
    if (list && state.personFilter && list.scrollIntoView) list.scrollIntoView({ block: "start" });
  }


  function rangeCard(titleTa, titleEn, from, to) {
    const t = L.computeTotalsRange(state.entries, from, to);
    const top = L.topSelling(state.entries, from, to, 5);
    return `${H(titleTa, titleEn)}<div class="help">${from} – ${to}</div>
      <div class="pay-line" style="margin-top:10px">
        <span>${TL("வரவு", "In")} ${formatMoney(t.income)}</span>
        <span>${TL("செலவு", "Ex")} ${formatMoney(t.expense)}</span>
        <span>${TL("லாபம்", "Profit")} ${profitText(t.profit)}</span>
      </div>`;
  }

  function renderSummary() {
    const d = state.date;
    const t = L.computeTotals(state.entries, d);
    const pay = L.paymentBreakdown(state.entries, d);
    document.getElementById("eodCard").innerHTML =
      `<div class="eod-k"><span>${TL("இன்றைய லாபம்", "Today's profit")}</span><span class="eod-date">${escapeHtml(formatDateTa(d))}</span></div>
       <div class="eod-v${!profitHidden() && t.profit < 0 ? " neg" : ""}">${profitText(t.profit)}</div>
       <div class="eod-stats"><div class="in"><span class="k">${TL("வரவு", "Income")}</span><b>${formatMoney(t.income)}</b></div><div class="ex"><span class="k">${TL("செலவு", "Expense")}</span><b>${formatMoney(t.expense)}</b></div></div>
       <div class="pay-line">
         <span>${TL("ரொக்கம்", "Cash")} ${formatMoney(pay.cash)}</span>
         <span>UPI ${formatMoney(pay.upi)}</span>
         <span>${TL("கடன்", "Credit")} ${formatMoney(pay.credit)}</span>
       </div>
       <div class="eod-un">${TL("நிலுவைக் கடன்", "Unpaid credit")}: ${formatMoney(pay.unpaidCredit)}</div>`;
    document.getElementById("weekCard").innerHTML = rangeCard("இந்த வாரம்", "This week", L.startOfWeek(d), L.endOfWeek(d));
    document.getElementById("monthCard").innerHTML = rangeCard("இந்த மாதம்", "This month", L.startOfMonth(d), L.endOfMonth(d));
    const top = L.topSelling(state.entries, L.startOfMonth(d), L.endOfMonth(d), 8);
    document.getElementById("topCard").innerHTML =
      H("இந்த மாதம் அதிகம் விற்றவை", "Top-selling items this month") +
      (top.length
        ? "<ol style='margin:10px 0 0;padding-left:20px'>" + top.map((x) => `<li>${itemHtml(x.item)} — ${formatMoney(x.amount)}${x.qty ? " (" + x.qty + ")" : ""}</li>`).join("") + "</ol>"
        : "<p class='help'>" + H("இந்த மாதம் வரவுப் பதிவு இல்லை.", "No sales this month.") + "</p>");
  }

  function setTab(tab) {
    // v19.3: Summary and Shop are owner-only in worker view (the buttons are hidden too, but the rule lives here)
    if ((tab === "Summary" || tab === "Shop") && gated("profit", {}, () => setTab(tab), "profit")) return;
    state.tab = tab;
    render();
  }

  function celebrateSave(amount, payMode, entryId) {
    if (entryId) state.lastSavedEntryId = entryId;
    const hero = document.getElementById("heroCard");
    if (hero) {
      hero.classList.remove("bump");
      void hero.offsetWidth;
      hero.classList.add("bump");
      setTimeout(() => hero.classList.remove("bump"), 300);
    }
    if (amount > 0 && typeof document !== "undefined" && document.body) {
      const pop = document.createElement("div");
      pop.className = "float-pop" + (payMode === "upi" ? " upi" : "");
      pop.textContent = "+" + formatMoney(amount) + " ✓";
      document.body.appendChild(pop);
      setTimeout(() => pop.remove(), 800);
    }
    const today = L.todayISO();
    if (state.date === today) {
      const tot = L.computeTotals(state.entries, today).income;
      let hit = 0;
      try { if (localStorage.getItem("kadai-ms-date") === today) hit = Number(localStorage.getItem("kadai-ms-tier") || 0); } catch {}
      const tier = tot >= 10000 ? 10000 : tot >= 5000 ? 5000 : tot >= 1000 ? 1000 : 0;
      if (tier > hit) {
        try { localStorage.setItem("kadai-ms-date", today); localStorage.setItem("kadai-ms-tier", String(tier)); } catch {}
        const cols = ["#22C55E", "#3B82F6", "#F59E0B", "#EC4899"];
        for (let i = 0; i < 14; i++) {
          const d = document.createElement("div");
          d.className = "confetti-dot";
          d.style.left = (15 + Math.random() * 70) + "%";
          d.style.top = "140px";
          d.style.background = cols[i % cols.length];
          d.style.animationDelay = (Math.random() * 0.2) + "s";
          document.body.appendChild(d);
          setTimeout(() => d.remove(), 1200);
        }
      }
    }
  }

  function applyLedger(result, okMsg, opts) {
    if (!result.ok) return false;
    state.entries = result.entries;
    if (result.entry && result.entry.type === "income" && !(opts && opts.skipCelebrate)) celebrateSave(result.entry.amount, L.payModeOf(result.entry), result.entry.id);
    saveStore();
    render();
    if (okMsg && !(opts && opts.skipToast)) toast(okMsg);
    return true;
  }

  function savedToast(detail) {
    buzz();
    const head = S("சேமிச்சாச்சு ✓", "Saved ✓");
    if (!detail) return head;
    const pair = PAIRS.get(head);
    if (pair) {
      const out = pair[0] + "  " + detail + " / " + pair[1] + "  " + detail;
      PAIRS.set(out, [pair[0] + "  " + detail, pair[1] + "  " + detail]);
      return out;
    }
    return head + "  " + detail;
  }

  function addMenuSale(menuId, qtyOverride) {
    if (gated("add-entry", { date: state.date }, () => addMenuSale(menuId, qtyOverride), "addPast")) return;
    const m = (state.settings.menu || []).find((x) => x.id === menuId);
    if (!m) return;
    const price = Number(m.price);
    if (!price) {
      toast(S("முதலில் விலையை அமைப்புகளில் போடவும்", "Set a price in Settings first"));
      return;
    }
    const name = m.nameTa || m.nameEn;
    const shown = curLang() === "en" ? (m.nameEn || name) : (curLang() === "ta" ? name : (L.itemLabel(m.nameTa, curLang()) !== m.nameTa ? L.itemLabel(m.nameTa, curLang()) : (m.nameEn || name)));
    const addQty = Math.max(1, Number(qtyOverride != null ? qtyOverride : 1) || 1);
    const pm = curPay(); // v18: the Cash / UPI switch above the menu tiles
    const pmTag = pm === "upi" ? " · UPI" : "";
    const existing = state.entries.find((e) =>
      e.date === state.date &&
      e.type === "income" &&
      e.item === name &&
      e.unitPrice === price &&
      L.payModeOf(e) === pm &&
      !e.creditPaid &&
      Number(e.amount) >= 0
    );
    const led = ledger();
    if (existing) {
      const prev = { qty: existing.qty, amount: existing.amount, unitPrice: existing.unitPrice, unit: existing.unit };
      const qty = (existing.qty || 1) + addQty;
      const result = led.edit(existing.id, { qty, amount: L.roundMoney(qty * price), unitPrice: price, unit: m.unit });
      state.undoAction = { kind: "revert", id: existing.id, prev };
      state.lastSavedIds = [existing.id];
      markSaved([existing.id]);
      applyLedger(result, null, { skipToast: true });
      toast(savedToast(shown + " × " + qty + pmTag), { undo: true, edit: true });
      feedback([{ type: "income", item: name, qty: addQty, unitPrice: price, amount: addQty * price }]);
      return;
    }
    const result = led.add({
      type: "income",
      date: state.date,
      item: name,
      qty: addQty,
      unit: m.unit || "எண்ணிக்கை",
      unitPrice: price,
      amount: L.roundMoney(addQty * price),
      payMode: pm
    });
    if (result.ok && result.entry) {
      state.undoAction = { kind: "remove", id: result.entry.id };
      state.lastSavedIds = [result.entry.id];
      markSaved([result.entry.id]);
    }
    applyLedger(result, null, { skipToast: true });
    toast(savedToast(shown + " × " + addQty + pmTag), { undo: true, edit: true });
    if (result.ok && result.entry) feedback([result.entry]);
  }

  function setMenuQty(n) {
    const q = Math.max(1, Math.min(99, Math.round(Number(n) || 1)));
    state.menuQty = q;
    const val = document.getElementById("qtyVal");
    if (val) val.textContent = String(q);
    document.querySelectorAll("#qtyPick [data-setqty]").forEach((b) => {
      b.classList.toggle("on", Number(b.getAttribute("data-setqty")) === q);
    });
  }

  function hideQtyPick() {
    state.qtyForMenuId = null;
    const pick = document.getElementById("qtyPick");
    if (pick) pick.hidden = true;
    document.querySelectorAll(".menu-btn.on-qty").forEach((b) => b.classList.remove("on-qty"));
  }

  function showQtyPick(menuId) {
    state.qtyForMenuId = menuId;
    const pick = document.getElementById("qtyPick");
    if (pick) pick.hidden = false;
    setMenuQty(1);
    document.querySelectorAll(".menu-btn").forEach((b) => {
      b.classList.toggle("on-qty", b.getAttribute("data-menu") === menuId);
    });
  }

  function setAddMenuOpen(open) {
    const menu = document.getElementById("addMenu");
    const btn = document.getElementById("btnAdd");
    if (!menu) return;
    menu.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function changeQty(id, delta) {
    const entry = state.entries.find((e) => e.id === id);
    if (!entry || entry.unitPrice == null) return;
    if (gated("edit-entry", { entry }, () => changeQty(id, delta), "edit")) return;
    const qty = (entry.qty == null ? 1 : Number(entry.qty)) + delta;
    if (qty <= 0) {
      askDelete(id);
      return;
    }
    const res = ledger().edit(id, { qty, amount: L.roundMoney(qty * Number(entry.unitPrice)) });
    if (res.ok && entry.date !== L.todayISO()) audit("edit", entry, res.entry);
    applyLedger(res, null, { skipCelebrate: true });
  }

  /* ---------- Voice (one-shot) ---------- */
  function recLang() {
    return normalizeVoiceLang(state.settings.voiceLang, curLang());
  }

  function syncVoicePanel() {
    const panel = document.getElementById("voicePanel");
    if (!panel) return;
    const err = document.getElementById("voiceError");
    const note = document.getElementById("voiceNote");
    const open = !!(state.listening || (err && !err.hidden) || (note && !note.hidden));
    panel.classList.toggle("open", open);
  }

  function hideVoiceError() {
    const box = document.getElementById("voiceError");
    if (box) box.hidden = true;
    syncVoicePanel();
  }

  function showVoiceError(code) {
    if (code === "no-speech" || code === "aborted") { showNotUnderstood(); return; }
    const msg = L.voiceErrorMessage(code);
    const l = curLang();
    const primary = msg[l] || msg.en;
    const box = document.getElementById("voiceError");
    const line = l === "en" ? msg.en : primary + " / " + msg.en;
    if (l !== "en") PAIRS.set(line, [primary, msg.en]);
    if (!box) {
      toast(line);
      return;
    }
    document.getElementById("voiceErrorTa").textContent = primary;
    document.getElementById("voiceErrorEn").textContent = l === "en" ? "" : msg.en;
    box.hidden = false;
    syncVoicePanel();
    toast(line);
  }

  function syncMicLabel() {
    const ta = document.getElementById("micLabel");
    const en = document.getElementById("micLabelEn");
    if (!ta) return;
    let pair = ["பேசு", "Speak"];
    if (state.listening) pair = ["சொல்லுங்க…", "Tap when done"];
    else if ((state.settings.voiceMode || "tap") === "hold") pair = ["பிடித்து பேசு", "Hold & speak"];
    ta.textContent = P(pair[0], pair[1]);
    if (en) {
      en.textContent = pair[1];
      en.hidden = curLang() === "en" || P(pair[0], pair[1]) === pair[1];
    }
    const c1 = document.getElementById("micCredit");
    if (c1) c1.classList.toggle("listening", !!state.listening);
    const c2 = document.getElementById("micCreditLabel");
    if (c2) { c2.textContent = P(pair[0], pair[1]); const c3 = document.getElementById("micCreditLabelEn"); if (c3) { c3.textContent = pair[1]; c3.hidden = curLang() === "en" || P(pair[0], pair[1]) === pair[1]; } }
  }

  /* ---------- v9: listening state (SpeechRecognition events only — no second mic stream) ---------- */
  const PHASES = {
    starting: ["மைக் திறக்கிறது… Chrome அனுமதி கேட்டால் Allow அழுத்துங்கள்", "Opening the mic… if Chrome asks, tap Allow"],
    listening: ["🔴 கேட்கிறேன்… இப்போது பேசுங்கள்", "🔴 Listening… speak now"],
    hearing: ["🔴 கேட்கிறது…", "🔴 Hearing you…"]
  };
  function setListenPhase(phase) {
    state.listenPhase = phase || "";
    const box = document.getElementById("listenState");
    const mic = document.getElementById("micBig");
    if (mic) mic.classList.toggle("hearing", phase === "hearing");
    const mic2 = document.getElementById("micCredit");
    if (mic2) mic2.classList.toggle("hearing", phase === "hearing");
    const wrap = document.getElementById("levelWrap");
    if (wrap) wrap.hidden = !phase;
    const meter = document.getElementById("levelMeter");
    if (meter) {
      meter.hidden = state.settings.micPulse !== true;
      meter.classList.toggle("pulse", phase === "hearing");
    }
    if (!box) return;
    if (!phase) { box.hidden = true; box.innerHTML = ""; return; }
    const pair = PHASES[phase] || PHASES.listening;
    box.hidden = false;
    box.className = "listen-state " + phase;
    box.innerHTML = H(pair[0], pair[1]);
  }
  /** Of the recogniser's alternatives, keep the one that parses into the most sensible entries. */
  function bestHeardText() {
    try {
      const segs = state.finalAlts || [];
      const tail = state.interimText.trim();
      if (!segs.length || !segs.some((s) => s.length > 1)) return null;
      const maxK = Math.max.apply(null, segs.map((s) => s.length));
      const cands = [];
      for (let k = 0; k < maxK; k++) {
        const parts = segs.map((s) => (s[Math.min(k, s.length - 1)] || {}).transcript || "");
        const confs = segs.map((s) => (s[Math.min(k, s.length - 1)] || {}).confidence || 0);
        cands.push({ transcript: (parts.join(" ") + " " + tail).replace(/\s+/g, " ").trim(), confidence: confs.reduce((x, y) => x + y, 0) / confs.length });
      }
      const idx = L.pickBestAlternative(cands, { menu: state.settings.menu });
      return cands[idx] ? cands[idx].transcript : null;
    } catch (e) {
      return null;
    }
  }

  function showLive() {
    const box = document.getElementById("liveBox");
    const fin = escapeHtml(state.finalText.trim());
    const inter = escapeHtml(state.interimText.trim());
    box.classList.toggle("has-text", !!(fin || inter || state.listening));
    if (!fin && !inter) {
      box.innerHTML = state.listening
        ? H("கேட்கிறேன்… ஒரே வாக்கியத்தில் சொல்லுங்கள்", "Listening… say it in one sentence")
        : H("பேசுங்கள் அல்லது ஒரு வரியில் எழுதுங்கள்", "Speak or type one line");
      return;
    }
    const label = state.listening ? "" : '<span class="heard-lab">' + TL("கேட்டது", "Heard") + ":</span> ";
    box.innerHTML = label + (fin ? fin + " " : "") + (inter ? '<span class="interim">' + inter + "</span>" : "");
  }

  function clearSilence() {
    if (state.silenceTimer) {
      clearInterval(state.silenceTimer);
      state.silenceTimer = null;
    }
  }

  function stopListen(reason) {
    const was = state.listening;
    state.stopRequested = true;
    state.listening = false;
    state.holding = false;
    clearSilence();
    if (state.recognition) {
      const rec = state.recognition;
      state.recognition = null;
      try { rec.onend = null; rec.onerror = null; rec.onresult = null; rec.stop(); } catch (e) { /* ignore */ }
    }
    document.getElementById("micBig").classList.remove("listening");
    setListenPhase("");
    syncMicLabel();
    syncVoicePanel();
    const best = bestHeardText();
    const text = best || (state.finalText + " " + state.interimText).replace(/\s+/g, " ").trim();
    if (best && best !== state.finalText.trim()) state.finalText = best;
    if (text) { state.finalText = text; state.interimText = ""; }
    showLive();
    if (!was) return;
    micBuzz();
    if (text) runCommand(text, { source: "voice", speechConfidence: state.speechConfidence });
    else if (reason) showVoiceError(reason === true || reason === "user" ? "no-speech" : reason);
  }

  /**
   * v9: the same simple path as v7 — SpeechRecognition only. No getUserMedia stream is ever opened,
   * so nothing competes with Chrome for the microphone (that was the v8 Android failure).
   */
  function startListen() {
    hideVoiceError();
    hideNotUnderstood();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const unsup = L.unsupportedVoiceCode(navigator.userAgent || "", !!SR);
    if (unsup) {
      showVoiceError(unsup);
      document.getElementById("quickEntry").focus();
      return;
    }
    if (!SR) {
      showVoiceError("unsupported");
      document.getElementById("quickEntry").focus();
      return;
    }
    if (state.listening) {
      stopListen("user");
      return;
    }
    if (state.recognition) {
      try { state.recognition.onend = null; state.recognition.onerror = null; state.recognition.abort(); } catch (e) { /* ignore */ }
      state.recognition = null;
    }
    state.finalText = "";
    state.interimText = "";
    state.finalAlts = [];
    state.gotSpeech = false;
    state.audioStarted = false;
    state.tappedAt = Date.now();
    state.lastResultAt = Date.now();
    state.startedAt = Date.now();
    state.restartCount = 0;
    state.stopRequested = false;
    state.speechConfidence = null;
    state.listening = true;
    micBuzz();
    document.getElementById("micBig").classList.add("listening");
    syncMicLabel();
    setListenPhase("starting");
    syncVoicePanel();
    showLive();

    // Mic blocked for this site? Say how to allow it (read-only check, never opens the mic).
    try {
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: "microphone" }).then((p) => {
          if (p && p.state === "denied" && state.listening && !state.audioStarted) stopListen("not-allowed");
        }).catch(() => { /* not supported */ });
      }
    } catch (e) { /* ignore */ }

    const markAudio = () => {
      if (!state.audioStarted) {
        state.audioStarted = true;
        state.startedAt = Date.now(); // no-speech countdown starts only when the mic is really open
      }
      if (state.listenPhase === "starting") setListenPhase("listening");
    };

    const startRec = () => {
      if (!state.listening || state.stopRequested) return;
      let rec;
      try {
        rec = new SR();
        rec.lang = recLang();
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 5;
      } catch (e) {
        stopListen("failed");
        return;
      }
      rec.onstart = markAudio;
      rec.onaudiostart = markAudio;
      rec.onsoundstart = () => { markAudio(); setListenPhase("hearing"); };
      rec.onspeechstart = () => { markAudio(); setListenPhase("hearing"); };
      rec.onspeechend = () => { if (state.listening) setListenPhase("listening"); };
      rec.onresult = function (ev) {
        try {
          markAudio();
          state.lastResultAt = Date.now();
          state.gotSpeech = true;
          let interim = "";
          const confs = [];
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            const res = ev.results[i];
            const alt = res && res[0];
            const t = (alt && alt.transcript) || "";
            if (alt && typeof alt.confidence === "number" && alt.confidence > 0) confs.push(alt.confidence);
            if (res && res.isFinal) {
              state.finalText = (state.finalText + " " + t).replace(/\s+/g, " ").trim();
              const alts = [];
              for (let k = 0; k < (res.length || 0); k++) {
                const a = res[k];
                if (a && a.transcript) alts.push({ transcript: a.transcript, confidence: typeof a.confidence === "number" ? a.confidence : 0 });
              }
              state.finalAlts.push(alts.length ? alts : [{ transcript: t, confidence: 0 }]);
            } else interim += t;
          }
          if (confs.length) {
            const minC = Math.min.apply(null, confs);
            state.speechConfidence = state.speechConfidence == null ? minC : Math.min(state.speechConfidence, minC);
          }
          state.interimText = interim;
          showLive();
        } catch (e) { /* keep listening */ }
      };
      rec.onerror = function (ev) {
        const err = ev && ev.error;
        if (err === "no-speech" && (state.gotSpeech || state.holding)) return; // late no-speech after we heard something
        const code = L.voiceErrorCode(err);
        if (!code) return; // aborted (our own stop)
        if (code === "no-speech") {
          // Chrome gave up waiting; finish now with the clear message unless the timer already did.
          stopListen("no-speech");
          return;
        }
        stopListen(code);
      };
      rec.onend = function () {
        if (!state.listening || state.stopRequested) return;
        if (state.holding && state.restartCount < 30) {
          state.restartCount += 1;
          startRec();
          return;
        }
        if (L.shouldRestartRecognition({
          listening: state.listening,
          gotSpeech: state.gotSpeech,
          stopRequested: state.stopRequested,
          restartCount: state.restartCount
        })) {
          state.restartCount += 1;
          startRec();
          return;
        }
        if (state.gotSpeech) stopListen("user");
        else if (state.audioStarted) {
          // Some Android builds end a session early even in continuous mode: retry quietly within the window.
          if (Date.now() - state.startedAt < L.VOICE.INITIAL_TIMEOUT_MS && state.restartCount < L.VOICE.MAX_RESTARTS) {
            state.restartCount += 1;
            startRec();
            return;
          }
          stopListen("no-speech");
        }
        // If the mic never opened (permission prompt still showing), the start timer decides.
      };
      state.recognition = rec;
      try {
        rec.start();
      } catch (e) {
        state.recognition = null;
        const name = e && e.name;
        stopListen(name === "NotAllowedError" ? "not-allowed" : "failed");
      }
    };
    startRec();

    clearSilence();
    state.silenceTimer = setInterval(() => {
      const code = L.voiceTimeoutCode({
        listening: state.listening,
        holding: state.holding,
        audioStarted: state.audioStarted,
        gotSpeech: state.gotSpeech,
        tappedAt: state.tappedAt,
        startedAt: state.startedAt,
        lastResultAt: state.lastResultAt
      }, Date.now());
      if (!code) return;
      stopListen(code === "done" ? "user" : code);
    }, 200);
  }

  /* ---------- v7: one command → save directly, toast with Undo + Edit ---------- */
  function entryLine(e) {
    const sign = e.type === "income" ? "+" : "−";
    const amt = formatMoney(Math.abs(Number(e.amount)));
    let label = L.clipText(itemName(e.item) || "", 28); // v17: a long item / sentence never fills the toast
    if (e.qty != null && e.unit && e.unit !== "எண்ணிக்கை" && e.unit !== "கிளாஸ்" && e.item) label = label + " " + L.qtyUnitLabel(e, curLang());
    else if (e.qty != null && e.unitPrice != null && e.item) label = label + " ×" + e.qty;
    const who = e.customerName ? " · 👤 " + L.clipText(e.customerName, 18) : "";
    const pm = L.payModeOf(e);
    const pay = pm !== "cash" ? " · " + payLabel(pm) : "";
    return sign + amt + " " + label + who + pay;
  }

  /**
   * Parse a spoken / typed sentence and save every entry in it at once.
   * Only when no amount can be read at all do we open the editable sheet.
   */
  function knownNames() {
    const set = new Map();
    const put = (n) => { const k = L.nameKey(n); if (k && !set.has(k)) set.set(k, n); };
    (state.settings.staff || []).forEach((m) => { if (m && m.name) put(m.name); });
    (state.entries || []).slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || String(a.createdAt || "").localeCompare(String(b.createdAt || ""))).forEach((e) => put(String(e.customerName || "").trim()));
    L.normalizeKadanPay(state.settings.kadanPay).forEach((p) => put(p.name));
    L.normalizeOwes(state.settings.owes).forEach((o) => put(o.name));
    return Array.from(set.values());
  }
  /** Same person already in use (any script / spelling) → that name; else what was typed. */
  function canonCustomer(name) {
    const n = String(name || "").trim();
    return n ? (L.canonicalPersonName(n, knownNames()) || n) : "";
  }

  /** Staff member this payment belongs to: a matching name, or the only staff for "வேலைக்காரன்" / wage words. */
  function staffFor(parsed) {
    if (!parsed || parsed.type !== "expense") return null;
    const staff = state.settings.staff || [];
    if (!staff.length) return null;
    const name = String(parsed.customerName || "").trim();
    const hit = name ? L.matchKnownName(name, staff.map((m) => m.name)) : "";
    if (hit) return staff.find((m) => m.name === hit) || null;
    if ((parsed.category === "wage" || parsed.staffHint) && staff.length === 1) return staff[0];
    return null;
  }

  /**
   * Parse a spoken / typed sentence and save every entry in it at once.
   * Only when no amount can be read at all do we open the editable sheet.
   */
  function runCommand(text, opts) {
    opts = opts || {};
    const raw = String(text || "").trim();
    if (!raw) return false;
    if (gated("add-entry", { date: state.date }, () => runCommand(text, opts), "addPast")) return false;
    const result = L.parseCommand(L.applyWordFixes(raw, state.settings.wordFixes), { menu: state.settings.menu, speechConfidence: opts.speechConfidence });
    const q = document.getElementById("quickEntry");
    if (result.mathOnly && result.math) {
      if (q && opts.source !== "voice") q.value = "";
      showCalc(result.math);
      return false;
    }
    if (!result.ok || !result.entries.length) {
      const f = result.first || (result.failed || [])[0];
      if (f && f.qty != null && f.amount == null && f.unit) {
        // "ஒரு கிலோ தக்காளி": quantity + unit known — open the form with the unit chosen, ask the amount
        openForm({ mode: "add", type: f.type === "income" ? "income" : "expense", seed: Object.assign({}, f, { amount: null, unitPrice: null }) });
        setTimeout(() => { const a = document.getElementById("fldUnitPrice"); if (a) a.focus(); }, 120);
        toast(S("விலையைப் போடவும் (கிலோ விலை அல்லது மொத்தம்)", "Enter the price (per unit or total)"));
        return false;
      }
      if (opts.source === "voice") showNotUnderstood(); else openConfirmation(raw);
      return false;
    }
    // v15: an item that is not in the menu / known words and has no podu / kazhi: ask, don't guess income
    const split = L.splitUnknownItems(result.entries, state.settings.itemKinds);
    // v16: a spoken sentence with several amounts, or one huge amount: show what was heard and let the person check first
    // v19: a spoken payment (a person, an expense, credit or "I owe") ALWAYS shows the confirm card — never auto-saved
    if (opts.source === "voice" && !opts.reviewed && split.ready.length && (split.ready.length >= 2 || L.voiceNeedsConfirm(split.ready) || split.ready.some((p) => Math.abs(Number(p.amount) || 0) > L.VOICE_CONFIRM_ABOVE))) {
      hideCalc();
      openVoiceReview(split.ready, split.pending, result, raw, opts);
      return true;
    }
    return commitParsed(split.ready, split.pending, result, raw, opts);
  }

  /** Save parsed entries (from a typed line, a one-entry voice line, or the voice review list). */
  function commitParsed(ready, pending, result, raw, opts) {
    opts = opts || {};
    const q = document.getElementById("quickEntry");
    const led = ledger();
    const ids = [];
    const wageIds = [];
    const saved = [];
    const staffLines = [];
    const payIds = [];
    const payLines = [];
    const skipped = (result.failed || []).map((f) => f.raw).filter(Boolean);
    const known = knownNames();
    const split = { ready, pending: pending || [] };
    let last = null;
    // v17: "I have to give" (payables) and due-date words are not ledger entries: they go to settings.owes / settings.reminders
    const before = { owes: state.settings.owes, reminders: state.settings.reminders };
    const oweLines = [];
    const remLines = [];
    let oweCount = 0;
    for (const parsed of split.ready) {
      if (parsed.customerName) {
        const canon = L.matchKnownName(parsed.customerName, known);
        if (canon) parsed.customerName = canon;
      }
      if (parsed.ledgerKind === "owe") {
        const ro = L.addOwe(state.settings.owes, { name: parsed.customerName, amount: parsed.amount, date: state.date, note: parsed.note || "" });
        if (ro.ok) {
          state.settings.owes = ro.owes;
          oweCount += 1;
          oweLines.push("📝 " + L.clipText(ro.rec.name, 18) + " — " + S("நான் கொடுக்கணும்", "I owe") + " " + formatMoney(ro.rec.amount));
          if (parsed.dueHint) {
            const rr = L.addReminder(state.settings.reminders, { name: ro.rec.name, due: parsed.dueHint, today: L.todayISO() });
            if (rr.ok) { state.settings.reminders = rr.reminders; remLines.push("⏰ " + L.clipText(rr.rec.name, 18) + " — " + fmtDMY(rr.rec.due)); }
          }
        } else skipped.push(parsed.raw || parsed.item || "");
        continue;
      }
      let data = L.parsedToEntry(parsed, state.date);
      // v19.4 preview 5: a sale with no payment word is UPI by default; "cash" / "ரொக்கம்" said or typed keeps it Cash (credit / UPI words are untouched)
      if (data.type === "income" && data.payMode === "cash" && curPay() === "upi" && !L.saysCash(raw)) data = Object.assign({}, data, { payMode: "upi" });
      const member = staffFor(parsed);
      if (member) {
        const wr = L.recordWage(state.settings.wages, state.settings.staff, {
          staffId: member.id,
          kind: parsed.wageKind === "advance" ? "advance" : "daily",
          amount: parsed.amount,
          date: state.date,
          note: raw,
          paid: true
        });
        if (wr.ok && wr.expense) {
          state.settings.wages = wr.wages;
          wageIds.push(wr.record.id);
          data = Object.assign({}, wr.expense, { customerName: member.name, calc: parsed.calc || "", note: wr.expense.note });
          staffLines.push("👷 " + member.name + " — " + S("பணியாளர் கணக்கில் சேர்ந்தது", "added to staff account"));
        }
      }
      // v19.3: "Ravi gave me 500" first clears what Ravi owes in the Credit book (same rule as Person ledger → Got); only the rest is a new "received from" income
      if (!member && data.category === "received-from" && data.type === "income" && String(data.customerName || "").trim()) {
        const g = kadanGroup(data.customerName);
        const part = g ? Math.min(Number(data.amount) || 0, g.owed) : 0;
        if (part > 0) {
          const via = data.payMode === "upi" ? "upi" : "cash";
          const rp = L.addKadanPayment(state.entries, state.settings.kadanPay, { name: g.name, amount: part, method: via, date: state.date, note: data.note || "" });
          if (rp.ok) {
            state.settings.kadanPay = rp.payments;
            payIds.push(rp.rec.id);
            audit("paid", null, null, { name: g.name, amount: part, via, date: rp.rec.date, remaining: rp.remaining });
            payLines.push("✓ " + L.clipText(g.name, 18) + " — " + formatMoney(part) + " " + S("கடனில் கழிந்தது", "cleared from credit") + (rp.remaining > 0 ? " · " + formatMoney(rp.remaining) + " " + S("பாக்கி", "left") : ""));
            const rest = L.roundMoney((Number(data.amount) || 0) - part);
            if (rest <= 0) continue;
            data = Object.assign({}, data, { amount: rest });
          }
        }
      }
      const res = led.add(data);
      if (res.ok) {
        ids.push(res.entry.id);
        saved.push(res.entry);
        last = res;
        if (parsed.dueHint && res.entry.customerName) {
          const rr = L.addReminder(state.settings.reminders, { name: res.entry.customerName, due: parsed.dueHint, today: L.todayISO() });
          if (rr.ok) { state.settings.reminders = rr.reminders; remLines.push("⏰ " + L.clipText(rr.rec.name, 18) + " — " + fmtDMY(rr.rec.due)); }
        }
      } else {
        skipped.push(parsed.raw || parsed.item || "");
      }
    }
    if (!ids.length && !oweCount && !payIds.length && split.pending.length) {
      queueKinds(split.pending, state.date, raw);
      if (q && opts.source !== "voice") q.value = "";
      hideCalc();
      return true;
    }
    if (!ids.length && !oweCount && !payIds.length) {
      if (opts.source === "voice") showNotUnderstood(); else openConfirmation(raw);
      return false;
    }
    state.undoEntry = null;
    state.undoAction = { kind: "removeMany", ids: ids.slice(), wageIds, payIds: payIds.slice(), before: (oweCount || remLines.length) ? before : null };
    state.lastSavedIds = ids.slice();
    if (last) state.entries = last.entries;
    saveStore();
    markSaved(ids.concat(payIds));
    render();
    if (q && opts.source !== "voice") q.value = "";
    if (opts.source !== "voice") setTyping(false);
    hideCalc();
    const nSaved = saved.length + oweCount + payIds.length;
    if (nSaved) saveBuzz(opts.source === "voice");
    if (saved.length) feedback(saved);
    else if (payIds.length) {
      const pr = L.normalizeKadanPay(state.settings.kadanPay).filter((x) => payIds.indexOf(x.id) >= 0);
      feedback(pr.map((x) => ({ type: "income", item: "", customerName: x.name, category: "received-from", amount: x.amount })));
    }
    const head = H("சேமிச்சாச்சு ✓", "Saved ✓").replace(/✓/g, nSaved > 1 ? "✓ (" + nSaved + ")" : "✓");
    let html = head;
    // v17: at most 3 detail lines (each clipped); the rest is summarised so the toast never covers the screen
    const lines = saved.map((e) => '<span class="t-line">' + escapeHtml(entryLine(e)) + "</span>" + (e.calc ? '<span class="t-line">🧮 ' + escapeHtml(L.clipText(e.calc, 40)) + "</span>" : ""));
    oweLines.forEach((l) => lines.push('<span class="t-line">' + escapeHtml(l) + "</span>"));
    payLines.forEach((l) => lines.push('<span class="t-line">' + escapeHtml(l) + "</span>"));
    remLines.forEach((l) => lines.push('<span class="t-line">' + escapeHtml(l) + "</span>"));
    html += lines.slice(0, 3).join("");
    if (lines.length > 3) html += '<span class="t-line">' + escapeHtml("+" + (lines.length - 3) + " " + S("மேலும்", "more")) + "</span>";
    staffLines.forEach((l) => { html += '<span class="t-line">' + escapeHtml(L.clipText(l, 50)) + "</span>"; });
    if (split.pending.length) {
      queueKinds(split.pending, state.date, raw);
      html += '<span class="t-warn">' + escapeHtml("❓ " + split.pending.map((p) => L.clipText(itemName(p.item), 18) + " " + formatMoney(p.amount)).join(" · ") + " — " + S("வரவா, செலவா? கீழே தேர்வு செய்யவும்", "income or expense? choose below")) + "</span>";
    }
    if (result.paired && result.margin != null) {
      html += '<span class="t-line">' + escapeHtml(S(Number(result.margin) < 0 ? "நஷ்டம்" : "லாபம்", Number(result.margin) < 0 ? "Loss" : "Profit")) + " " + formatMoney(result.margin) + "</span>";
    }
    if (skipped.length) {
      html += '<span class="t-warn">' + escapeHtml(S("புரியவில்லை, சேமிக்கவில்லை", "Not understood, not saved")) + ": " + escapeHtml(L.clipText(skipped.join(" · "), 50)) + "</span>";
    }
    toast(html, { html: true, undo: true, edit: true, ms: UNDO_MS });
    showPayChip(saved);
    return true;
  }

  /** v19.4 preview 5: after a voice / typed save, a small chip in the toast: "UPI ✓ · change to Cash" (one tap flips those entries; the toast's own 5 s Undo stays) */
  function showPayChip(saved) {
    const chip = document.getElementById("toastPay");
    if (!chip) return;
    const rows = (saved || []).filter((e) => e && (e.type === "income" || e.type === "expense") && (L.payModeOf(e) === "upi" || L.payModeOf(e) === "cash"));
    const modes = new Set(rows.map((e) => L.payModeOf(e)));
    if (!rows.length || modes.size !== 1 || rows.length !== (saved || []).length) { chip.hidden = true; state.payChip = null; return; }
    state.payChip = { ids: rows.map((e) => e.id), mode: [...modes][0] };
    paintPayChip();
  }
  function paintPayChip() {
    const chip = document.getElementById("toastPay");
    const pc = state.payChip;
    if (!chip || !pc) return;
    const now = pc.mode === "upi" ? "UPI" : S("ரொக்கம்", "Cash");
    const other = pc.mode === "upi" ? H("→ ரொக்கம்", "→ Cash") : H("→ UPI", "→ UPI");
    chip.innerHTML = '<span class="pc-now">' + escapeHtml(now) + ' ✓</span><span class="pc-sw">' + other + "</span>";
    chip.hidden = false;
  }
  function flipPayChip() {
    const pc = state.payChip;
    if (!pc) return;
    const to = pc.mode === "upi" ? "cash" : "upi";
    let entries = state.entries;
    for (const id of pc.ids) {
      const r = ledger().edit(id, { payMode: to });
      if (r.ok) { entries = r.entries; state.entries = r.entries; }
    }
    pc.mode = to;
    saveStore();
    render();
    paintPayChip();
    // keep the toast (and its Undo) up for another full window
    const msg = document.getElementById("toastMsg");
    toast(msg ? msg.innerHTML : "", { html: true, undo: true, edit: true, ms: UNDO_MS });
    paintPayChip();
  }

  /* ---------- v8: calculator card (math with no add / expense word) ---------- */
  function showCalc(math) {
    state.pendingCalc = math;
    document.getElementById("calcExpr").textContent = math.expr + " =";
    document.getElementById("calcRes").textContent = formatMoney(math.result);
    document.getElementById("calcCard").hidden = false;
  }
  function hideCalc() {
    state.pendingCalc = null;
    const c = document.getElementById("calcCard");
    if (c) c.hidden = true;
  }
  function saveCalc(type) {
    const m = state.pendingCalc;
    if (!m) return;
    if (gated("add-entry", { date: state.date }, () => saveCalc(type), "addPast")) return;
    const amount = Math.abs(Number(m.result));
    const res = ledger().add({ type, date: state.date, item: type === "income" ? "வரவு" : "செலவு", amount, calc: m.text, payMode: defaultPayFor(type) });
    if (!res.ok) { toast(S("பதிவைச் சேமிக்க முடியவில்லை.", "Could not save this entry.")); return; }
    state.entries = res.entries;
    state.undoEntry = null;
    state.undoAction = { kind: "removeMany", ids: [res.entry.id] };
    state.lastSavedIds = [res.entry.id];
    saveStore();
    hideCalc();
    render();
    buzz();
    toast(H("சேமிச்சாச்சு ✓", "Saved ✓") + '<span class="t-line">' + escapeHtml(entryLine(res.entry)) + '</span><span class="t-line">🧮 ' + escapeHtml(m.text) + "</span>", { html: true, undo: true, edit: true, ms: UNDO_MS });
  }

  function editLastSaved() {
    const ids = (state.lastSavedIds || []).filter((id) => state.entries.some((e) => e.id === id));
    hideToast();
    if (!ids.length) return;
    if (ids.length === 1) {
      const entry = state.entries.find((e) => e.id === ids[0]);
      state.undoAction = null;
      openForm({ mode: "edit", type: entry.type, id: entry.id });
      return;
    }
    // Several saved at once: show them in the list and let the person tap ✏️ on the one to fix.
    state.tab = "Today";
    render();
    let first = null;
    ids.forEach((id) => {
      const row = document.querySelector('#entryList .row[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
      if (row) {
        row.classList.remove("flash");
        void row.offsetWidth;
        row.classList.add("flash");
        if (!first) first = row;
      }
    });
    if (first && first.scrollIntoView) first.scrollIntoView({ behavior: "smooth", block: "center" });
    toast(S("✏️ தட்டி திருத்துங்கள்", "Tap ✏️ on a row to edit it"));
  }

  /* ---------- Fallback sheet (only when no amount could be read) ---------- */
  function renderConfirmParsed(text) {
    const result = L.parseCommand(L.applyWordFixes(text, state.settings.wordFixes), { menu: state.settings.menu });
    state.pendingParse = result;
    const err = document.getElementById("confirmError");
    if (err) err.textContent = "";
    const body = document.getElementById("confirmBody");
    const entries = (result && result.entries) || [];
    if (!result || !result.ok || !entries.length) {
      body.innerHTML = '<p class="help">' + H("தொகை புரியவில்லை. மேலே உள்ள வாக்கியத்தைத் திருத்துங்கள் (எ.கா. 100 டீ), அல்லது படிவத்தில் நிரப்புங்கள்.", "No amount found. Fix the sentence above (e.g. 100 tea), or fill the form.") + "</p>";
      return result;
    }
    body.innerHTML = '<div class="confirm-lines">' + entries.map((e) => '<div class="confirm-line">' + escapeHtml(entryLine(e)) + "</div>").join("") + "</div>";
    return result;
  }

  function openConfirmation(text) {
    const start = String(text || "").trim();
    const ta = document.getElementById("confirmTranscript");
    if (ta) ta.value = start;
    renderConfirmParsed(start);
    document.getElementById("confirmCard").hidden = false;
    document.getElementById("backdrop").hidden = false;
    setTimeout(() => {
      const t = document.getElementById("confirmTranscript");
      if (t && t.focus) t.focus({ preventScroll: true });
    }, 80);
  }

  function closeConfirm() {
    document.getElementById("confirmCard").hidden = true;
    state.pendingParse = null;
    hideBackdropIfFree();
  }

  function saveParsed() {
    const ta = document.getElementById("confirmTranscript");
    const text = ta ? ta.value : "";
    const result = L.parseCommand(L.applyWordFixes(text, state.settings.wordFixes), { menu: state.settings.menu });
    const err = document.getElementById("confirmError");
    setMsg(err, "");
    if (!result.ok) {
      setMsg(err, S("முதலில் வாக்கியத்தில் தொகையைச் சேர்க்கவும் அல்லது படிவத்தில் நிரப்பவும்", "Add an amount to the sentence first, or fill the form"));
      return;
    }
    closeConfirm();
    runCommand(text, { source: "sheet" });
  }

  function editParsed() {
    const parsed = state.pendingParse;
    const first = parsed && parsed.first;
    const raw = (document.getElementById("confirmTranscript") || {}).value || (parsed && parsed.raw) || "";
    closeConfirm();
    const type = first && first.type === "expense" ? "expense" : "income";
    const seed = first ? Object.assign({}, first, { amount: first.amount }) : { item: "", note: raw };
    if (!first || !first.item || first.item === "வரவு" || first.item === "செலவு") seed.note = raw;
    openForm({ mode: "add", type, seed });
  }

  /* ---------- Form ---------- */
  function ent0(opts) { return opts && opts.id ? state.entries.find((x) => x.id === opts.id) : null; }
  function openForm(opts) {
    if (opts.mode === "edit") {
      const ent = state.entries.find((x) => x.id === opts.id);
      if (ent && gated("edit-entry", { entry: ent }, () => openForm(opts), "edit")) return;
    } else if (gated("add-entry", { date: state.date }, () => openForm(opts), "addPast")) return;
    stopListen(false);
    state.form = opts;
    state.formDate = opts.mode === "edit" && ent0(opts) ? ent0(opts).date : state.date;
    state.amountManual = false;
    const sheet = document.getElementById("sheet");
    const type = opts.type;
    const seed = opts.seed || (opts.id ? state.entries.find((e) => e.id === opts.id) : null);
    document.getElementById("formTitle").innerHTML = opts.mode === "edit"
      ? (type === "income" ? H("வரவைத் திருத்து", "Edit income") : H("செலவைத் திருத்து", "Edit expense"))
      : type === "income" ? H("புதிய வரவு", "New income") : H("புதிய செலவு", "New expense");
    sheet.classList.toggle("expense", type === "expense");
    sheet.classList.toggle("income", type === "income");
    fillChips(type, seed && seed.item);
    document.getElementById("fldItem").value = seed ? seed.item || "" : "";
    paintItemIco();
    document.getElementById("fldQty").value = seed && seed.qty != null ? String(seed.qty) : "";
    document.getElementById("fldUnit").value = seed && seed.unit ? seed.unit : (type === "income" ? "எண்ணிக்கை" : "கிலோ");
    renderUnitChips();
    document.getElementById("fldUnitPrice").value = seed && seed.unitPrice != null ? String(seed.unitPrice) : "";
    document.getElementById("fldRefQty").value = seed && seed.refQty != null ? String(seed.refQty) : "";
    document.getElementById("fldRefAmount").value = seed && seed.refAmount != null ? String(seed.refAmount) : "";
    document.getElementById("fldAmount").value = seed && seed.amount != null ? String(seed.amount) : "";
    document.getElementById("fldVehicle").value = seed && seed.vehicleNo ? seed.vehicleNo : "";
    document.getElementById("fldNote").value = seed && seed.note ? seed.note : "";
    document.getElementById("fldCustomer").value = seed && seed.customerName ? seed.customerName : "";
    const useBulk = !!(seed && seed.refQty && seed.refAmount);
    document.getElementById("bulkToggle").checked = useBulk;
    document.getElementById("bulkBox").hidden = !useBulk;
    document.getElementById("vehicleWrap").hidden = type !== "expense";
    state.formPay = seed ? L.payModeOf(seed) : defaultPayFor(type);
    syncPayChips();
    document.getElementById("formError").textContent = "";
    updateHints();
    updateCalcPreview();
    updateNoteRequirement();
    const needMore = !!(useBulk || (type === "expense" && seed && seed.vehicleNo) || (seed && seed.note) || (seed && Number(seed.amount) < 0));
    setMoreOpen(needMore);
    renderFormDay();
    sheet.hidden = false;
    document.getElementById("backdrop").hidden = false;
    setTimeout(() => document.getElementById("fldItem").focus(), 50);
  }

  const UNIT_CHIPS = ["கிலோ", "கிராம்", "லிட்டர்", "பொட்டலம்", "டஜன்", "எண்ணிக்கை", "கிளாஸ்"];
  function renderUnitChips() {
    const box = document.getElementById("unitChips");
    if (!box) return;
    const cur = document.getElementById("fldUnit").value;
    box.innerHTML = UNIT_CHIPS.map((u) => {
      const main = curLang() === "ta" ? (u === "எண்ணிக்கை" ? "எண்ணம்" : u) : unitName(u);
      const en = L.unitLabel(u, "en");
      const sub = curLang() !== "en" && en !== main ? `<span class="en">${escapeHtml(en)}</span>` : "";
      return `<button type="button" data-unit="${escapeHtml(u)}" class="${u === cur ? "on" : ""}"><span class="bi" style="align-items:center"><span class="ta">${escapeHtml(main)}</span>${sub}</span></button>`;
    }).join("");
  }

  function closeForm() {
    document.getElementById("sheet").hidden = true;
    hideBackdropIfFree();
    state.form = null;
  }

  function fillChips(type, selected) {
    const items = type === "income" ? SALE_CHIPS : EXPENSE_CHIPS;
    document.getElementById("chips").innerHTML = items
      .map((c) => {
        const main = itemName(c);
        const en = itemEnSub(c);
        return `<button type="button" class="chip${c === selected ? " on" : ""}" data-chip="${escapeHtml(c)}"><span class="tl"><span class="ta">${escapeHtml(main)}</span>${en ? `<span class="en">${escapeHtml(en)}</span>` : ""}</span></button>`;
      })
      .join("");
  }

  function syncPayChips() {
    // v18: a NEW expense cannot be put on "Credit" here (it would vanish from the debt screens) — Credit → "I owe" or Shop → Suppliers do that.
    // An old credit expense being edited (or one the voice sentence already named) keeps its chip.
    const expForm = !!(state.form && state.form.type === "expense");
    if (expForm && state.formPay === "credit" && !(state.form && (state.form.mode === "edit" || state.form.seed))) state.formPay = "cash";
    const hideCredit = expForm && state.formPay !== "credit";
    document.querySelectorAll("#payChips .pay-chip").forEach((b) => {
      b.classList.toggle("on", b.getAttribute("data-pay") === state.formPay);
      if (b.getAttribute("data-pay") === "credit") b.hidden = hideCredit;
    });
    const hint = document.getElementById("expPayHint");
    if (hint) hint.hidden = !hideCredit;
    const lab = document.getElementById("customerLabel");
    if (lab) lab.innerHTML = state.formPay === "credit" && expForm ? H("யாருக்குக் கொடுக்கணும்? (பெயர்)", "Owed to whom? (name)") : state.formPay === "credit" ? H("யாருக்குக் கடன்? (பெயர்)", "Who owes? (name)") : H("பெயர் (விருப்பம்)", "Name (optional)");
  }

  function updateHints() {
    parsedHint(document.getElementById("fldQty"), document.getElementById("hintQty"));
    parsedHint(document.getElementById("fldUnitPrice"), document.getElementById("hintUnitPrice"));
    parsedHint(document.getElementById("fldRefQty"), document.getElementById("hintRefQty"));
    parsedHint(document.getElementById("fldRefAmount"), document.getElementById("hintRefAmount"));
    parsedHint(document.getElementById("fldAmount"), document.getElementById("hintAmount"));
  }

  function updateCalcPreview() {
    const qty = fieldNumber("fldQty");
    const unitPrice = fieldNumber("fldUnitPrice");
    const refQty = fieldNumber("fldRefQty");
    const refAmount = fieldNumber("fldRefAmount");
    const useBulk = document.getElementById("bulkToggle").checked;
    const preview = document.getElementById("calcPreview");
    const calc = L.computeAmount({
      qty: qty.value,
      unitPrice: unitPrice.value,
      refQty: useBulk ? refQty.value : null,
      refAmount: useBulk ? refAmount.value : null
    });
    if (calc.amount != null) {
      preview.classList.remove("is-empty");
      preview.innerHTML = calc.source === "bulk"
        ? `<strong>${formatMoney(calc.amount)}</strong> — ${qty.value} ÷ ${refQty.value} × ${formatMoney(refAmount.value)}`
        : `<strong>${formatMoney(calc.amount)}</strong> — ${qty.value} × ${formatMoney(unitPrice.value)}`;
      if (!state.amountManual) {
        document.getElementById("fldAmount").value = String(calc.amount);
        parsedHint(document.getElementById("fldAmount"), document.getElementById("hintAmount"));
      }
    } else {
      preview.classList.add("is-empty");
      preview.textContent = "";
    }
    updateNoteRequirement();
  }

  function setMoreOpen(open) {
    const box = document.getElementById("moreFields");
    const btn = document.getElementById("moreToggle");
    if (!box || !btn) return;
    box.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function updateNoteRequirement() {
    const amt = fieldNumber("fldAmount");
    const need = !amt.empty && amt.value != null && amt.value < 0;
    document.getElementById("noteLabel").classList.toggle("required", need);
    document.getElementById("noteReqMsg").hidden = !need;
    if (need) setMoreOpen(true);
  }

  function readForm() {
    const type = state.form.type;
    const item = document.getElementById("fldItem").value.trim();
    const qtyF = fieldNumber("fldQty");
    const unitPriceF = fieldNumber("fldUnitPrice");
    const refQtyF = fieldNumber("fldRefQty");
    const refAmountF = fieldNumber("fldRefAmount");
    const amountF = fieldNumber("fldAmount");
    const useBulk = document.getElementById("bulkToggle").checked;
    if (!qtyF.empty && qtyF.value == null) return { ok: false, error: S("அளவு எண்ணைப் புரிந்துகொள்ளவில்லை", "Could not read quantity.") };
    if (!unitPriceF.empty && unitPriceF.value == null) return { ok: false, error: S("விலையைப் புரிந்துகொள்ளவில்லை", "Could not read unit price.") };
    if (useBulk && !refQtyF.empty && refQtyF.value == null) return { ok: false, error: S("குறிப்பு அளவைப் புரிந்துகொள்ளவில்லை", "Could not read reference qty.") };
    if (useBulk && !refAmountF.empty && refAmountF.value == null) return { ok: false, error: S("குறிப்பு விலையைப் புரிந்துகொள்ளவில்லை", "Could not read reference price.") };
    if (!amountF.empty && amountF.value == null) return { ok: false, error: S("தொகையைப் புரிந்துகொள்ளவில்லை (எ.கா. 150)", "Could not read the amount (try 150).") };
    let amount = amountF.value;
    let unitPrice = unitPriceF.value;
    const calc = L.computeAmount({
      qty: qtyF.value,
      unitPrice: unitPriceF.value,
      refQty: useBulk ? refQtyF.value : null,
      refAmount: useBulk ? refAmountF.value : null
    });
    if (amount == null && calc.amount != null) amount = calc.amount;
    if (unitPrice == null && calc.unitPrice != null) unitPrice = calc.unitPrice;
    return {
      ok: true,
      data: {
        type,
        date: state.formDate || state.date,
        item,
        qty: qtyF.empty ? "" : qtyF.value,
        unit: document.getElementById("fldUnit").value,
        unitPrice: unitPrice == null ? "" : unitPrice,
        refQty: useBulk && !refQtyF.empty ? refQtyF.value : "",
        refAmount: useBulk && !refAmountF.empty ? refAmountF.value : "",
        amount,
        vehicleNo: document.getElementById("fldVehicle").value.trim().toUpperCase(),
        note: document.getElementById("fldNote").value.trim(),
        payMode: state.formPay,
        customerName: canonCustomer(document.getElementById("fldCustomer").value)
      }
    };
  }

  function saveForm(ev) {
    if (ev) ev.preventDefault();
    const errBox = document.getElementById("formError");
    errBox.textContent = "";
    const isEdit = state.form && state.form.mode === "edit";
    const id = state.form && state.form.id;
    const read = readForm();
    if (!read.ok) { setMsg(errBox, read.error); return; }
    if (!isEdit && read.data.type === "expense" && read.data.payMode === "credit" && !read.data.customerName) {
      setMsg(errBox, S("கடனுக்கு யாருக்குக் கொடுக்கணும் என்று பெயர் தேவை.", "Say who you owe (name)."));
      document.getElementById("fldCustomer").focus();
      return;
    }
    const result = isEdit ? ledger().edit(id, read.data) : ledger().add(read.data);
    if (!result.ok) {
      if (result.errors.indexOf("note-required-for-negative") !== -1) {
        setMsg(errBox, S("கழிவு / மைனஸ் தொகைக்குக் காரணக் குறிப்பு அவசியம்.", "A note is required for minus amounts."));
        document.getElementById("fldNote").focus();
        return;
      }
      if (result.errors.indexOf("customer-required-for-credit") !== -1) {
        setMsg(errBox, S("கடனுக்கு வாடிக்கையாளர் பெயர் தேவை.", "Credit needs the customer's name."));
        document.getElementById("fldCustomer").focus();
        return;
      }
      if (result.errors.indexOf("amount") !== -1) {
        setMsg(errBox, S("தொகையை எழுதவும்.", "Please enter an amount."));
        document.getElementById("fldAmount").focus();
        return;
      }
      setMsg(errBox, S("பதிவைச் சேமிக்க முடியவில்லை.", "Could not save this entry."));
      return;
    }
    if (isEdit) audit("edit", state.entries.find((e) => e.id === id), result.entry);
    if (!isEdit && result.entry) markSaved([result.entry.id]);
    applyLedger(result, savedToast());
    if (!isEdit && result.entry) feedback([result.entry]);
    closeForm();
  }

  function askDelete(id) {
    const entry = state.entries.find((e) => e.id === id);
    if (!entry) return;
    if (gated("delete-entry", { entry }, () => askDelete(id), "delete")) return;
    state.pendingDeleteId = id;
    const kind = entry.type === "income" ? S("வரவு", "Income") : S("செலவு", "Expense");
    document.getElementById("modalBody").innerHTML =
      `<div class="modal-q">${H("இந்தப் பதிவை நீக்க வேண்டுமா?", "Delete this entry?")}</div>` +
      `<p class="modal-d"><strong>${escapeHtml(kind)} · ${escapeHtml(itemName(entry.item) || "—")}</strong><br>${formatMoney(entry.amount)}` +
      (entry.customerName ? `<br>👤 ${escapeHtml(entry.customerName)}` : "") +
      (entry.note ? `<br>${escapeHtml(S("குறிப்பு", "Note"))}: ${escapeHtml(entry.note)}` : "") +
      `</p><div class="modal-warn">${H("நீக்கிய பின் இன்றைய வரவு, செலவு, லாபம் மீண்டும் கணக்கிடப்படும்.", "Income, expense and profit will be recalculated.")}</div>`;
    document.getElementById("modal").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }

  function confirmDelete() {
    if (!state.pendingDeleteId) return;
    const removed = state.entries.find((e) => e.id === state.pendingDeleteId);
    const result = ledger().remove(state.pendingDeleteId);
    closeModal();
    if (!result.ok) { toast(S("பதிவை நீக்க முடியவில்லை", "Could not delete")); return; }
    if (removed) audit("delete", removed, null);
    const copy = removed ? { ...removed } : (result.removed ? { ...result.removed } : null);
    state.undoEntry = copy;
    state.undoAction = copy ? { kind: "restore", entry: copy } : null;
    state.lastSavedIds = [];
    applyLedger(result, null);
    toast(S("அழிக்கப்பட்டது", "Deleted"), { undo: true });
  }

  function closeModal() {
    document.getElementById("modal").hidden = true;
    state.pendingDeleteId = null;
    state.pendingPaidName = null;
    hideBackdropIfFree();
  }


  function resetDeleteButtons() {
    const yes = document.getElementById("confirmDelete");
    yes.classList.add("danger");
    yes.classList.remove("ok");
    yes.innerHTML = H("ஆம், நீக்கு", "Yes, delete");
  }

  function openSettings() {
    // v19.3: every way into Settings (☰ More, 💾, storage banner, ⚙️) needs the owner PIN in worker view
    if (gated("settings", {}, openSettings, "settings")) return;
    renderPinSettings();
    renderBackupSettings();
    document.getElementById("setShopName").value = shopTitle();
    document.getElementById("setShopSub").value = state.settings.shopSub || "";
    renderCloudStatus();
    renderMenuEditor();
    document.getElementById("setDevice").value = state.settings.deviceName || "";
    fillCutoffSelect();
    renderStorage();
    state.comboDraft = L.normalizeCombos(state.settings.combos, state.settings.menu).map((c) => ({ id: c.id, name: c.name || "", discount: c.discount || 0, lines: c.lines.map((l) => ({ menuId: l.menuId, qty: l.qty })) }));
    renderComboEditor();
    renderPeopleSettings();
    document.getElementById("auditList").hidden = true;
    document.getElementById("settings").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }


  function renderStockAlert() {
    const box = document.getElementById("stockAlert");
    if (!box) return;
    const low = L.lowStockItems(state.settings.stock, state.settings.stockMoves);
    if (!low.length) {
      box.hidden = true;
      return;
    }
    const names = low.map((s) => stockName(s) + " (" + s.qty + " " + unitName(s.unit) + ")").join(", ");
    document.getElementById("stockAlertTa").textContent = P("குறைந்த இருப்பு", "Low stock") + ": " + names;
    document.getElementById("stockAlertEn").textContent = curLang() === "en" ? "" : "Low stock — please check";
    document.getElementById("stockAlertEn").hidden = curLang() === "en";
    box.hidden = false;
    box.onclick = () => {
      state.tab = "Shop";
      state.shopSection = "stock";
      render();
    };
  }

  function stockName(s) {
    const l = curLang();
    if (l === "en") return s.nameEn || s.nameTa;
    if (l === "ta") return s.nameTa || s.nameEn;
    const tr = L.itemLabel(s.nameTa, l);
    return tr !== s.nameTa ? tr : (s.nameEn || s.nameTa);
  }

  function menuName(m) {
    const l = curLang();
    if (l === "en") return m.nameEn || m.nameTa;
    if (l === "ta") return m.nameTa || m.nameEn;
    const tr = L.itemLabel(m.nameTa, l);
    return tr !== m.nameTa ? tr : (m.nameEn || m.nameTa);
  }

  function renderShop() {
    const section = state.shopSection || "stock";
    document.querySelectorAll("#shopSub [data-shop]").forEach((b) => {
      b.classList.toggle("on", b.getAttribute("data-shop") === section);
    });
    const locked = (section === "margins" || section === "staff") && L.pinRequiredFor(state.settings, section === "staff" ? "wages" : "margins", {}) && !pinSessionOk();
    document.getElementById("shopLock").hidden = !locked;
    document.getElementById("shopStock").hidden = section !== "stock";
    document.getElementById("shopRecipes").hidden = section !== "recipes";
    document.getElementById("shopSuppliers").hidden = section !== "suppliers";
    document.getElementById("shopMargins").hidden = locked || section !== "margins";
    document.getElementById("shopStaff").hidden = locked || section !== "staff";
    if (section === "stock") renderStock();
    if (section === "recipes") renderRecipes();
    if (section === "suppliers") renderSuppliers();
    if (section === "margins" && !locked) renderMargins();
    if (section === "staff" && !locked) renderStaff();
  }

  function renderStock() {
    const low = L.lowStockItems(state.settings.stock, state.settings.stockMoves);
    const box = document.getElementById("stockList");
    const items = state.settings.stock || [];
    if (!items.length) {
      box.innerHTML = "<p class='help'>" + H("இருப்புப் பொருள் இல்லை.", "No stock items yet.") + "</p>";
    } else {
      box.innerHTML = items.map((s) => {
        const tracked = Number(s.qty) !== 0 || (state.settings.stockMoves || []).some((m) => m.itemId === s.id);
        const isLow = tracked && Number(s.qty) <= Number(s.minAlert || 0);
        return `<div class="stock-item">
          <div>
            <strong>${escapeHtml(stockName(s))}</strong>
            ${curLang() !== "en" && s.nameEn && s.nameEn !== stockName(s) ? '<div class="en">' + escapeHtml(s.nameEn) + "</div>" : ""}
            <div class="help">${escapeHtml(S("குறைந்தபட்சம்", "Alert at"))} ${escapeHtml(String(s.minAlert))} ${escapeHtml(unitName(s.unit))} <button type="button" class="linkish" data-minedit="${escapeHtml(s.id)}">✏️ ${escapeHtml(S("மாற்று", "Change"))}</button></div>
            ${Number(s.qty) < 0 ? `<div class="help" style="color:var(--t-9B1C1C);font-weight:700">${escapeHtml(S("இருப்பு குறைவாகப் பதிவானது — புதிய இருப்பைச் சேர்க்கவும்", "Sales used more than the counted stock — add your real stock"))}</div>` : ""}
          </div>
          <div style="text-align:right;align-self:center;white-space:nowrap">
            ${isLow && Number(s.qty) >= 0 ? `<span class="badge low">${escapeHtml(S("குறைவு", "LOW"))}</span> ` : ""}<span class="badge ${Number(s.qty) < 0 ? "neg" : isLow ? "warn" : "ok"}">${escapeHtml(String(s.qty))} ${unitHtml(s.unit)}</span>
          </div>
        </div>`;
      }).join("");
    }
    renderWasteList();
    const alertBox = document.getElementById("stockAlertBox");
    if (low.length) {
      alertBox.innerHTML = escapeHtml(low.map((s) => stockName(s) + " " + s.qty + " " + unitName(s.unit)).join(", ")) + " — " + H("சரிபாருங்கள்", "Please check");
    } else {
      alertBox.innerHTML = H("அனைத்து பொருட்களும் போதிய அளவில் உள்ளன.", "All tracked items are above the alert level.");
    }
    const sel = document.getElementById("stockItemSel");
    if (sel) {
      const prev = sel.value;
      sel.innerHTML = items.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(stockName(s))}</option>`).join("");
      if (prev && items.some((s) => s.id === prev)) sel.value = prev;
    }
  }

  function openStockMove(kind) {
    document.getElementById("stockNewForm").hidden = true;
    document.getElementById("wasteForm").hidden = true;
    document.getElementById("stockMinForm").hidden = true;
    const form = document.getElementById("stockMoveForm");
    form.hidden = false;
    document.getElementById("stockMoveKind").value = kind;
    document.getElementById("stockMoveError").textContent = "";
    document.getElementById("stockQty").value = "";
    document.getElementById("stockAmount").value = "";
    document.getElementById("stockNote").value = "";
    document.getElementById("stockLogExpense").checked = kind === "in";
    document.getElementById("stockAmtWrap").hidden = kind !== "in";
    document.getElementById("stockLogWrap").hidden = kind !== "in";
    renderStock();
    document.getElementById("stockQty").focus();
  }

  function submitStockMove() {
    const kind = document.getElementById("stockMoveKind").value;
    const itemId = document.getElementById("stockItemSel").value;
    const qty = L.parseTamilNumber(document.getElementById("stockQty").value);
    const err = document.getElementById("stockMoveError");
    err.textContent = "";
    if (!(qty > 0)) {
      setMsg(err, S("அளவைப் போடவும்", "Enter a quantity"));
      return;
    }
    if (kind === "out") {
      const res = L.useStock(state.settings.stock, state.settings.stockMoves, {
        itemId, qty, date: state.date, note: document.getElementById("stockNote").value
      });
      if (!res.ok) {
        setMsg(err, res.errors && res.errors[0] === "insufficient-stock"
          ? S("போதிய இருப்பு இல்லை", "Not enough stock")
          : S("பயன்படுத்த முடியவில்லை", "Could not use stock"));
        return;
      }
      state.settings.stock = res.stock;
      state.settings.stockMoves = res.stockMoves;
      saveStore();
      document.getElementById("stockMoveForm").hidden = true;
      render();
      toast(savedToast());
      return;
    }
    const amtRaw = document.getElementById("stockAmount").value.trim();
    const amount = amtRaw ? L.parseTamilNumber(amtRaw) : null;
    const logExpense = document.getElementById("stockLogExpense").checked;
    if (logExpense && !(amount > 0)) {
      setMsg(err, S("செலவுக்குத் தொகை தேவை", "Enter an amount to log the expense"));
      return;
    }
    const res = L.addStock(state.settings.stock, state.settings.stockMoves, {
      itemId, qty, date: state.date, note: document.getElementById("stockNote").value,
      amount: amount, logExpense: logExpense
    });
    if (!res.ok) {
      setMsg(err, S("சேர்க்க முடியவில்லை", "Could not add stock"));
      return;
    }
    state.settings.stock = res.stock;
    state.settings.stockMoves = res.stockMoves;
    if (res.expense) {
      const led = ledger().add(res.expense);
      if (!led.ok) {
        setMsg(err, S("செலவு சேரவில்லை", "Could not log expense"));
        saveStore();
        render();
        return;
      }
      state.entries = led.entries;
    }
    saveStore();
    document.getElementById("stockMoveForm").hidden = true;
    render();
    toast(savedToast());
  }

  function submitNewStock() {
    const res = L.upsertStockItem(state.settings.stock, {
      nameTa: document.getElementById("newStockTa").value,
      nameEn: document.getElementById("newStockEn").value,
      unit: document.getElementById("newStockUnit").value || "கிலோ",
      qty: 0,
      minAlert: L.parseTamilNumber(document.getElementById("newStockMin").value) || 0
    });
    if (!res.ok) {
      toast(S("பெயரைப் போடவும்", "Enter a name"));
      return;
    }
    state.settings.stock = res.stock;
    saveStore();
    document.getElementById("stockNewForm").hidden = true;
    document.getElementById("newStockTa").value = "";
    document.getElementById("newStockEn").value = "";
    render();
    toast(savedToast());
  }

  function renderMargins() {
    const day = L.dayItemProfits(state.entries, state.date, state.settings.menu);
    const dayBox = document.getElementById("dayMarginBox");
    if (!day.withSales.length) {
      dayBox.innerHTML = "<p class='help'>" + H("இன்று மெனு விற்பனை இல்லை.", "No menu sales today.") + "</p>";
    } else {
      const rows = day.withSales.map((r) => {
        const profit = r.profitTotal == null ? "—" : formatMoney(r.profitTotal);
        return `<div class="margin-item"><div><strong>${escapeHtml(menuName(r))}</strong><div class="help">${r.qtySold} × ${formatMoney(r.price)} − ${r.costPrice == null ? escapeHtml(S("செலவு இல்லை", "no cost set")) : formatMoney(r.costPrice)}</div></div><div style="text-align:right"><strong>${profit}</strong></div></div>`;
      }).join("");
      dayBox.innerHTML = rows + `<p style="margin:10px 0 0;font-weight:700">${TL("இன்று பொருள் லாபம்", "Today's item profit")}: ${formatMoney(day.totalProfit)}</p>`;
    }
    const list = document.getElementById("marginList");
    list.innerHTML = L.itemMargins(state.settings.menu).map((m, i) => {
      const profit = m.costMissing ? "—" : formatMoney(m.unitProfit);
      const pct = m.marginPct == null ? "" : ` (${m.marginPct}%)`;
      return `<div class="margin-item" data-idx="${i}">
        <div><strong>${escapeHtml(menuName(m))}</strong><div class="help">${escapeHtml(S("விலை", "Price"))} ${formatMoney(m.price)}</div></div>
        <div style="text-align:right">
          <label class="lab" style="margin:0;font-size:12px">${escapeHtml(S("செலவு", "Cost"))}</label>
          <input class="cost-in" data-cost="${escapeHtml(m.id)}" inputmode="decimal" value="${m.costMissing ? "" : escapeHtml(String(m.costPrice))}">
          <div style="font-weight:700;color:var(--income-t);margin-top:4px">${profit}${pct}</div>
        </div>
      </div>`;
    }).join("");
  }

  function saveMargins() {
    const menu = (state.settings.menu || []).map((m) => ({ ...m }));
    document.querySelectorAll("#marginList [data-cost]").forEach((el) => {
      const id = el.getAttribute("data-cost");
      const row = menu.find((m) => m.id === id);
      if (!row) return;
      const raw = el.value.trim();
      if (!raw) row.costPrice = null;
      else {
        const n = L.parseTamilNumber(raw);
        row.costPrice = n == null ? null : n;
      }
    });
    state.settings.menu = menu;
    saveStore();
    render();
    toast(savedToast());
  }

  function renderStaff() {
    const box = document.getElementById("staffList");
    const sums = L.staffSummaries(state.settings.staff, state.settings.wages);
    if (!sums.length) {
      box.innerHTML = "<p class='help'>" + H("பணியாளர் இல்லை.", "No staff added yet.") + "</p>";
      return;
    }
    box.innerHTML = sums.map((w) => {
      const bal = w.balanceOwed;
      const balLabel = bal > 0
        ? S("பாக்கி", "Owed to staff") + " " + formatMoney(bal)
        : bal < 0
          ? S("முன்பணம் மீதி", "Staff owes") + " " + formatMoney(-bal)
          : S("பாக்கி இல்லை", "Settled");
      const unpaidBtns = (state.settings.wages || []).filter((r) => (w.ids || [w.id]).indexOf(r.staffId) !== -1 && !r.paid && r.kind !== "advance").map((r) =>
        `<button type="button" data-payunpaid="${escapeHtml(r.id)}">${H("பாக்கி செலுத்து", "Pay due")} ${formatMoney(r.amount)}</button>`
      ).join("");
      const bioParts = [];
      if (w.phone) bioParts.push("📞 " + escapeHtml(w.phone));
      if (w.idLast4) bioParts.push("ID ••••" + escapeHtml(w.idLast4));
      if (w.address) bioParts.push("📍 " + escapeHtml(w.address));
      if (w.emergency) bioParts.push("🆘 " + escapeHtml(w.emergency));
      const ym = String(state.date || L.todayISO()).slice(0, 7);
      const att = L.attendanceMonthStats(state.settings.staffAttendance, w.id, ym, w.dailyWage);
      const attLine = att.payableDays > 0 ? `<div class="staff-bio">${escapeHtml(S("இந்த மாதம்", "This month"))}: <b>${att.payableDays}</b> ${escapeHtml(S("நாட்கள்", "days"))} (${att.present}✓ · ${att.half}½ · ${att.absent}✗)${w.dailyWage ? " · " + formatMoney(att.payableAmount) : ""}</div>` : "";
      return `<div class="staff-item">
        <div style="flex:1">
          <strong>${escapeHtml(w.name)}</strong>
          ${bioParts.length ? `<div class="staff-bio">${bioParts.join(" · ")}</div>` : ""}
          <div class="help">${escapeHtml(S("தினம்", "Daily"))} ${formatMoney(w.dailyWage)} · ${escapeHtml(S("வாரம்", "Weekly"))} ${formatMoney(w.weeklyWage || 0)}</div>
          ${attLine}
          <div class="help">${escapeHtml(S("செலுத்திய கூலி", "Wages paid"))} ${formatMoney(w.wagesPaid)} · ${escapeHtml(S("முன்பணம்", "Advance"))} ${formatMoney(w.advances)}</div>
          <div style="font-weight:700;margin-top:4px">${escapeHtml(balLabel)}</div>
          <div class="shop-actions">
            <button type="button" data-staff-att="${escapeHtml(w.id)}">${H("📅 வருகை", "Attendance")}</button>
            <button type="button" data-staff-edit="${escapeHtml(w.id)}">${H("✏️ விவரம்", "Edit info")}</button>
            <button type="button" data-wage="daily" data-staff="${escapeHtml(w.id)}">${H("இன்றைய கூலி", "Daily wage")}</button>
            <button type="button" data-wage="weekly" data-staff="${escapeHtml(w.id)}">${H("வாரக் கூலி", "Weekly wage")}</button>
            <button type="button" data-wage="advance" data-staff="${escapeHtml(w.id)}">${H("முன்பணம்", "Advance")}</button>
            ${unpaidBtns}
          </div>
        </div>
      </div>`;
    }).join("");
  }

  function openWageForm(staffId, kind) {
    const member = (state.settings.staff || []).find((s) => s.id === staffId);
    if (!member) return;
    document.getElementById("staffForm").hidden = true;
    const form = document.getElementById("wageForm");
    form.hidden = false;
    document.getElementById("wageStaffId").value = staffId;
    document.getElementById("wageKind").value = kind;
    document.getElementById("wageFormError").textContent = "";
    document.getElementById("wageNote").value = "";
    const paidWrap = document.getElementById("wagePaidWrap");
    const paid = document.getElementById("wagePaid");
    if (kind === "advance") {
      document.getElementById("wageFormTitle").textContent = member.name + " — " + S("முன்பணம்", "Advance");
      document.getElementById("wageAmount").value = "";
      paid.checked = true;
      paidWrap.hidden = true;
    } else if (kind === "weekly") {
      document.getElementById("wageFormTitle").textContent = member.name + " — " + S("வாரக் கூலி", "Weekly wage");
      document.getElementById("wageAmount").value = member.weeklyWage ? String(member.weeklyWage) : "";
      paid.checked = true;
      paidWrap.hidden = false;
    } else {
      document.getElementById("wageFormTitle").textContent = member.name + " — " + S("தினக்கூலி", "Daily wage");
      document.getElementById("wageAmount").value = member.dailyWage ? String(member.dailyWage) : "";
      paid.checked = true;
      paidWrap.hidden = false;
    }
    document.getElementById("wageAmount").focus();
  }

  function submitWage() {
    const err = document.getElementById("wageFormError");
    err.textContent = "";
    const res = L.recordWage(state.settings.wages, state.settings.staff, {
      staffId: document.getElementById("wageStaffId").value,
      kind: document.getElementById("wageKind").value,
      amount: L.parseTamilNumber(document.getElementById("wageAmount").value),
      date: state.date,
      note: document.getElementById("wageNote").value,
      paid: document.getElementById("wageKind").value === "advance" ? true : document.getElementById("wagePaid").checked
    });
    if (!res.ok) {
      setMsg(err, S("தொகையைப் போடவும்", "Enter an amount"));
      return;
    }
    state.settings.wages = res.wages;
    if (res.expense) {
      const led = ledger().add(res.expense);
      if (!led.ok) {
        setMsg(err, S("செலவு சேரவில்லை", "Could not add expense"));
        saveStore();
        return;
      }
      state.entries = led.entries;
    }
    saveStore();
    document.getElementById("wageForm").hidden = true;
    render();
    toast(savedToast());
  }

  function payUnpaidWage(recordId) {
    const res = L.payWageRecord(state.settings.wages, state.settings.staff, recordId);
    if (!res.ok || !res.expense) {
      toast(S("செலுத்த முடியவில்லை", "Could not pay"));
      return;
    }
    const led = ledger().add(res.expense);
    if (!led.ok) {
      toast(S("செலவு சேரவில்லை", "Could not add expense"));
      return;
    }
    state.settings.wages = res.wages;
    state.entries = led.entries;
    saveStore();
    render();
    toast(savedToast());
  }

  function submitStaffForm() {
    const err = document.getElementById("staffFormError");
    err.textContent = "";
    const editId = String((document.getElementById("staffEditId") && document.getElementById("staffEditId").value) || "").trim();
    const payload = {
      name: document.getElementById("staffName").value,
      dailyWage: L.parseTamilNumber(document.getElementById("staffDaily").value) || 0,
      weeklyWage: L.parseTamilNumber(document.getElementById("staffWeekly").value) || 0,
      phone: (document.getElementById("staffPhone") || {}).value || "",
      idLast4: (document.getElementById("staffIdLast4") || {}).value || "",
      address: (document.getElementById("staffAddress") || {}).value || "",
      emergency: (document.getElementById("staffEmergency") || {}).value || ""
    };
    const res = editId ? L.editStaff(state.settings.staff, editId, payload) : L.addStaff(state.settings.staff, payload);
    if (!res.ok) {
      setMsg(err, res.errors && res.errors[0] === "dupe" ? S("இந்த நபர் ஏற்கெனவே பட்டியலில் உள்ளார்", "This person is already in the staff list") + ": " + res.existing.name : S("பெயரைப் போடவும்", "Enter a name"));
      return;
    }
    state.settings.staff = res.staff;
    saveStore();
    document.getElementById("staffForm").hidden = true;
    for (const id of ["staffEditId", "staffName", "staffDaily", "staffWeekly", "staffPhone", "staffIdLast4", "staffAddress", "staffEmergency"]) {
      const el = document.getElementById(id); if (el) el.value = "";
    }
    render();
    toast(savedToast());
  }

  function closeSettings() {
    document.getElementById("settings").hidden = true;
    hideBackdropIfFree();
  }

  function renderMenuEditor() {
    const box = document.getElementById("menuEditor");
    box.innerHTML = (state.settings.menu || []).map((m, i) => `
      <div class="menu-edit" data-idx="${i}">
        <div class="me-ico it-ico" aria-hidden="true">${foodIcon(m.nameTa, m.nameEn, "income", m.id)}</div>
        <div class="lab mini-lab">${H("தமிழ் பெயர்", "Local name")}</div>
        <input data-k="nameTa" value="${escapeHtml(m.nameTa || "")}" placeholder="${escapeHtml(S("தமிழ் பெயர்", "Local name"))}">
        <div class="lab mini-lab">${H("ஆங்கிலப் பெயர்", "English name")}</div>
        <input data-k="nameEn" value="${escapeHtml(m.nameEn || "")}" placeholder="English name">
        <div class="lab mini-lab">${H("விலை", "Price")}</div>
        <input data-k="price" inputmode="decimal" value="${escapeHtml(String(m.price != null ? m.price : ""))}" placeholder="${escapeHtml(S("விலை", "Price"))}">
        <div class="lab mini-lab">${H("செய் செலவு", "Making cost")}</div>
        <input data-k="costPrice" inputmode="decimal" value="${escapeHtml(m.costPrice == null || m.costPrice === "" ? "" : String(m.costPrice))}" placeholder="${escapeHtml(S("செய் செலவு", "Making cost"))}">
        <button type="button" class="btn-del" data-remove="${i}">${H("நீக்கு", "Remove")}</button>
      </div>`).join("");
  }

  function readMenuEditor() {
    const rows = [...document.querySelectorAll("#menuEditor .menu-edit")];
    return rows.map((row, i) => {
      const prev = state.settings.menu[i] || {};
      const get = (k) => {
        const el = row.querySelector('[data-k="' + k + '"]');
        return el ? el.value.trim() : "";
      };
      return {
        id: prev.id || "item-" + Date.now() + "-" + i,
        nameTa: get("nameTa"),
        nameEn: get("nameEn"),
        price: L.parseTamilNumber(get("price")) || Number(get("price")) || 0,
        unit: prev.unit || "எண்ணிக்கை",
        costPrice: get("costPrice") === "" ? (prev.costPrice != null ? prev.costPrice : null) : (L.parseTamilNumber(get("costPrice")) || Number(get("costPrice")) || 0)
      };
    }).filter((m) => m.nameTa || m.nameEn);
  }

  function exportBackup() {
    backupNow("download");
  }


  function downloadCsv() {
    const csv = L.toCSV(state.entries);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "kadai-tracker-" + L.todayISO() + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(S("CSV பதிவிறக்கம் ஆனது", "CSV downloaded"));
  }

  function shareWhatsApp() {
    if (gated("share-summary", {}, shareWhatsApp, "share")) return;
    const text = L.daySummaryTextLang(state.entries, state.date, shopTitle(), curLang(), { galla: gallaInfo(state.date) });
    const url = "https://wa.me/?text=" + encodeURIComponent(text);
    window.open(url, "_blank");
  }

  /* =====================================================================
   * v10: owner PIN, recipes + automatic stock, backup reminder, PWA update / install
   * ===================================================================== */
  const PIN_REASONS = {
    settings: ["அமைப்புகளைத் திறக்க", "open Settings"],
    owner: ["உரிமையாளர் பார்வைக்கு மாற", "switch to the owner view"],
    restore: ["காப்பை மீட்டெடுக்க", "restore a backup"],
    stock: ["இருப்பை மாற்ற", "change stock"],
    supplier: ["சப்ளையர் பதிவை நீக்க", "delete a supplier record"],
    archive: ["பழைய பதிவுகளைக் காப்பகப்படுத்த", "archive old entries"],
    recipe: ["செய்முறையை மாற்ற", "change a recipe"],
    profit: ["லாபம், கூலி பார்க்க", "see profit and wages"],
    edit: ["பழைய பதிவைத் திருத்த", "edit a past entry"],
    "delete": ["பழைய பதிவை நீக்க", "delete a past entry"],
    addPast: ["பழைய தேதியில் பதிவு சேர்க்க", "add an entry to a past date"],
    share: ["சுருக்கத்தைப் பகிர (லாபம் உள்ளது)", "share the summary (it shows profit)"],
    paid: ["கடன் செலுத்தியதாகக் குறிக்க", "mark credit as paid"],
    "merge-people": ["இருவரை ஒரே நபராக இணைக்க / பிரிக்க", "merge or unmerge people"],
    pinchange: ["PIN-ஐ மாற்ற", "change the PIN"],
    pinoff: ["PIN-ஐ நிறுத்த", "turn off the PIN"]
  };
  const MASK = "₹ ••••";

  function pinOn() { return L.pinEnabled(state.settings); }
  function pinSessionOk() { return L.pinSessionValid(state.pinUnlockedAt); }
  function touchPinSession() {
    state.pinUnlockedAt = Date.now();
    clearTimeout(state.pinTimer);
    state.pinTimer = setTimeout(function relock() {
      if (L.pinSessionValid(state.pinUnlockedAt)) { state.pinTimer = setTimeout(relock, 5000); return; }
      state.pinUnlockedAt = 0;
      render();
    }, L.PIN_SESSION_MS + 300);
  }
  function lockNow() {
    state.pinUnlockedAt = 0;
    clearTimeout(state.pinTimer);
    const st = document.getElementById("settings");
    if (st && !st.hidden) closeSettings();
    render();
    toast(S("பூட்டப்பட்டது 🔒", "Locked 🔒"));
  }
  function profitHidden() {
    return L.pinRequiredFor(state.settings, "profit", {}) && !pinSessionOk();
  }
  function profitText(n) {
    return profitHidden() ? MASK : formatMoney(n);
  }
  /** true when the action must wait for the PIN (the PIN pad is opened and `retry` runs after it). */
  function gated(action, ctx, retry, reasonKey) {
    if (!L.pinRequiredFor(state.settings, action, ctx || {})) return false;
    if (pinSessionOk()) { touchPinSession(); return false; }
    openPin({ kind: "verify", cb: retry, reason: reasonKey || action });
    return true;
  }
  function withPin(action, ctx, fn, reasonKey) {
    if (!gated(action, ctx, fn, reasonKey)) fn();
  }

  let pinUi = null;
  function pinEl(id) { return document.getElementById(id); }
  function openPin(opts) {
    pinUi = Object.assign({ kind: "verify", step: "enter", buf: "", first: "", cb: null, reason: "settings", view: "pad" }, opts);
    if (pinUi.kind === "create" || pinUi.kind === "change" || pinUi.kind === "recover") pinUi.step = "new1";
    pinEl("pinModal").hidden = false;
    pinEl("backdrop").hidden = false;
    pinEl("pinAnswer").value = "";
    renderPin();
  }
  function closePin() {
    pinEl("pinModal").hidden = true;
    pinUi = null;
    hideBackdropIfFree();
  }
  function fmtWait(ms) {
    const s = Math.ceil(ms / 1000);
    if (s < 90) return s + " " + S("விநாடி", "sec");
    const m = Math.ceil(s / 60);
    if (m < 120) return m + " " + S("நிமிடம்", "min");
    const h = Math.floor(m / 60);
    return h + " " + S("மணி", "h") + " " + (m % 60) + " " + S("நிமிடம்", "min");
  }
  function renderPin() {
    if (!pinUi) return;
    const u = pinUi;
    const titles = {
      enter: H("PIN போடுங்கள்", "Enter PIN"),
      new1: u.kind === "recover" ? H("புதிய PIN தேர்ந்தெடுங்கள்", "Choose a new PIN") : H("4 இலக்க PIN தேர்ந்தெடுங்கள்", "Choose a 4-digit PIN"),
      new2: H("PIN-ஐ மீண்டும் போடுங்கள்", "Enter the PIN again")
    };
    pinEl("pinTitle").innerHTML = u.view === "forgot" ? H("PIN மீட்பு", "Recover PIN")
      : u.view === "reset" ? H("PIN நீக்கம்", "Remove PIN")
      : u.view === "setup" ? H("மீட்புக் கேள்வி", "Recovery question")
      : titles[u.step];
    const rk = PIN_REASONS[u.reason];
    pinEl("pinReason").innerHTML = rk && u.kind === "verify" && u.view === "pad" ? TL("இதற்கு PIN தேவை", "PIN needed to") + ": <strong>" + TL(rk[0], rk[1]) + "</strong>" : "";
    pinEl("pinViewPad").hidden = u.view !== "pad";
    pinEl("pinViewForgot").hidden = u.view !== "forgot";
    pinEl("pinViewReset").hidden = u.view !== "reset";
    pinEl("pinViewSetup").hidden = u.view !== "setup";
    pinEl("pinForgot").hidden = !(u.kind === "verify" && u.view === "pad");
    pinEl("pinLangRow").hidden = !(u.reason === "settings" && u.kind === "verify" && u.view === "pad");
    document.querySelectorAll("#pinLangRow [data-pinlang]").forEach((b) => b.classList.toggle("on", b.getAttribute("data-pinlang") === curLang()));
    document.querySelectorAll("#pinDots i").forEach((d, i) => d.classList.toggle("on", i < u.buf.length));
    if (u.view === "forgot") {
      const q = L.PIN_QUESTIONS.find((x) => x.id === (state.settings.pin && state.settings.pin.q)) || L.PIN_QUESTIONS[0];
      pinEl("pinQuestion").textContent = (q[curLang()] || q.en) + (curLang() === "en" ? "" : "  /  " + q.en);
    }
    if (u.view === "reset") renderPinReset();
    if (u.view === "setup") {
      const sel = pinEl("pinQSel");
      const keep = sel.value;
      sel.innerHTML = L.PIN_QUESTIONS.map((q) => `<option value="${q.id}">${escapeHtml((q[curLang()] || q.en) + (curLang() === "en" ? "" : "  /  " + q.en))}</option>`).join("");
      if (keep) sel.value = keep;
    }
  }
  function pinMsg(html) { pinEl("pinMsg").innerHTML = html || ""; }
  function pinPress(k) {
    if (!pinUi || pinUi.view !== "pad") return;
    if (k === "clear") pinUi.buf = "";
    else if (k === "back") pinUi.buf = pinUi.buf.slice(0, -1);
    else if (pinUi.buf.length < 4) pinUi.buf += k;
    pinMsg("");
    renderPin();
    if (pinUi.buf.length === 4) setTimeout(pinSubmit, 140);
  }
  function lockedMsg(ms) {
    return H("மிகவும் தவறான முயற்சிகள். காத்திருக்கவும்", "Too many wrong tries. Please wait") + ": " + fmtWait(ms);
  }
  function pinSubmit() {
    const u = pinUi;
    if (!u || u.buf.length !== 4) return;
    const code = u.buf;
    u.buf = "";
    if (u.step === "enter") {
      const res = L.verifyPin(state.settings.pin, code, Date.now());
      if (res.rec) { state.settings.pin = res.rec; try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings)); } catch (e) { /* ignore */ } }
      if (res.ok) {
        touchPinSession();
        const cb = u.cb;
        closePin();
        render();
        if (cb) cb();
        return;
      }
      pinMsg(res.locked ? lockedMsg(res.waitMs) : H("தவறான PIN", "Wrong PIN") + (res.triesLeft != null ? " — " + res.triesLeft + " " + S("முயற்சி மீதம்", "tries left") : ""));
      renderPin();
      return;
    }
    if (u.step === "new1") {
      u.first = code;
      u.step = "new2";
      pinMsg("");
      renderPin();
      return;
    }
    if (u.step === "new2") {
      if (code !== u.first) {
        u.step = "new1";
        u.first = "";
        pinMsg(H("இரண்டும் ஒன்றாக இல்லை — மீண்டும் தொடங்குங்கள்", "The two PINs did not match — start again"));
        renderPin();
        return;
      }
      if (u.kind === "create") {
        u.view = "setup";
        pinEl("pinASet").value = "";
        pinEl("pinSetupMsg").innerHTML = "";
        renderPin();
        setTimeout(() => pinEl("pinASet").focus(), 60);
        return;
      }
      const rp = L.replacePin(state.settings.pin, u.first);
      if (!rp.ok) { pinMsg(H("PIN சேமிக்க முடியவில்லை", "Could not save the PIN")); return; }
      state.settings.pin = rp.pin;
      saveStore();
      touchPinSession();
      closePin();
      render();
      renderPinSettings();
      toast(S("புதிய PIN சேமிக்கப்பட்டது ✓ — பதிவுகள் அப்படியே உள்ளன", "New PIN saved ✓ — your entries are untouched"));
    }
  }
  function pinSetupSave() {
    const u = pinUi;
    if (!u || u.kind !== "create") return;
    const res = L.createPinRecord(u.first, pinEl("pinQSel").value, pinEl("pinASet").value, Date.now());
    if (!res.ok) {
      pinEl("pinSetupMsg").innerHTML = H("பதில் குறைந்தது 2 எழுத்து வேண்டும்", "The answer needs at least 2 letters");
      return;
    }
    state.settings.pin = res.pin;
    saveStore();
    touchPinSession();
    closePin();
    render();
    renderPinSettings();
    toast(S("PIN அமைக்கப்பட்டது ✓", "PIN is on ✓"));
  }
  function renderPinReset() {
    const st = L.pinResetStatus(state.settings.pin, Date.now());
    pinEl("pinResetWarn").innerHTML = H("எச்சரிக்கை: PIN நீக்கினால் பூட்டு இல்லாமல் போகும். உங்கள் பதிவுகள், இருப்பு, அமைப்புகள் அழியாது. யாரும் உடனே நீக்கிவிடாமல் இருக்க 24 மணி நேரம் காத்திருக்க வேண்டும்.", "Warning: removing the PIN switches the lock off. Your entries, stock and settings are NOT deleted. To stop anyone doing it in a hurry, you must wait 24 hours first.");
    const go = pinEl("pinResetGo");
    if (!st.started) {
      pinEl("pinResetMsg").innerHTML = "";
      go.innerHTML = H("24 மணி நேரக் காத்திருப்பைத் தொடங்கு", "Start the 24-hour wait");
      go.disabled = false;
    } else if (!st.ready) {
      pinEl("pinResetMsg").innerHTML = H("மீதம்", "Time left") + ": <strong>" + escapeHtml(fmtWait(st.remainingMs)) + "</strong>";
      go.innerHTML = H("இன்னும் காத்திருக்கவும்", "Still waiting");
      go.disabled = true;
    } else {
      pinEl("pinResetMsg").innerHTML = H("காத்திருப்பு முடிந்தது.", "The wait is over.");
      go.innerHTML = H("PIN-ஐ இப்போது நீக்கு (பதிவுகள் இருக்கும்)", "Remove the PIN now (entries are kept)");
      go.disabled = false;
    }
  }
  function pinResetGo() {
    const st = L.pinResetStatus(state.settings.pin, Date.now());
    if (!st.started) {
      const r = L.startPinReset(state.settings.pin, Date.now());
      if (r.ok) { state.settings.pin = r.rec; saveStore(); }
      renderPinReset();
      return;
    }
    if (!st.ready) return;
    state.settings.pin = null;
    state.pinUnlockedAt = 0;
    saveStore();
    closePin();
    render();
    renderPinSettings();
    toast(S("PIN நீக்கப்பட்டது — பதிவுகள் பாதுகாப்பாக உள்ளன", "PIN removed — all your entries are safe"));
  }
  function bindPin() {
    pinEl("pinPad").addEventListener("click", (e) => {
      const b = e.target.closest("[data-pk]");
      if (b) pinPress(b.getAttribute("data-pk"));
    });
    pinEl("pinClose").addEventListener("click", closePin);
    pinEl("pinForgot").addEventListener("click", () => {
      if (!pinUi) return;
      pinUi.view = "forgot";
      pinEl("pinForgotMsg").innerHTML = "";
      renderPin();
    });
    pinEl("pinAnswerOk").addEventListener("click", () => {
      if (!pinUi) return;
      const res = L.verifyAnswer(state.settings.pin, pinEl("pinAnswer").value, Date.now());
      if (res.rec) { state.settings.pin = res.rec; try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings)); } catch (e) { /* ignore */ } }
      if (res.ok) {
        const cb = pinUi.cb;
        pinUi = Object.assign(pinUi, { kind: "recover", step: "new1", view: "pad", buf: "", first: "", cb });
        renderPin();
        return;
      }
      pinEl("pinForgotMsg").innerHTML = res.locked ? lockedMsg(res.waitMs) : H("பதில் தவறு", "That answer is not right");
    });
    pinEl("pinNoAnswer").addEventListener("click", () => { if (pinUi) { pinUi.view = "reset"; renderPin(); } });
    pinEl("pinResetGo").addEventListener("click", pinResetGo);
    pinEl("pinSetupSave").addEventListener("click", pinSetupSave);
    document.querySelectorAll("#pinLangRow [data-pinlang]").forEach((b) => {
      b.addEventListener("click", () => { setLanguage(b.getAttribute("data-pinlang")); renderPin(); });
    });
    pinEl("btnLock").addEventListener("click", () => { if (L.isWorkerMode(state.settings, pinSessionOk())) unlockOwner(); else lockNow(); });
    pinEl("shopUnlock").addEventListener("click", () => withPin("profit", {}, () => render(), "profit"));
    pinEl("btnPinSet").addEventListener("click", () => openPin({ kind: "create", reason: "settings" }));
    pinEl("btnPinChange").addEventListener("click", () => openPin({ kind: "verify", reason: "pinchange", cb: () => openPin({ kind: "change", reason: "pinchange" }) }));
    pinEl("btnPinOff").addEventListener("click", () => openPin({
      kind: "verify", reason: "pinoff",
      cb: () => { state.settings.pin = null; state.pinUnlockedAt = 0; saveStore(); render(); renderPinSettings(); toast(S("PIN நிறுத்தப்பட்டது", "PIN turned off")); }
    }));
    const heroEl = document.querySelector(".tot.profit");
    const heroGo = () => {
      if (profitHidden()) withPin("profit", {}, () => render(), "profit");
      else setTab("Summary"); // v19.4 preview 5: tapping the hero opens the report (Summary asks for the PIN in worker mode)
    };
    heroEl.addEventListener("click", heroGo);
    heroEl.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); heroGo(); } });
    // v19.4 preview 3: hero "Report ›" opens Summary (setTab asks for the profit PIN in worker mode); the Credit card opens the Credit tab
    const credCard = document.getElementById("totCreditCard");
    if (credCard) credCard.addEventListener("click", () => setTab("Kadan"));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { state.hiddenAt = Date.now(); return; }
      // away for more than a minute (phone locked, other app): lock again
      if (pinOn() && state.hiddenAt && Date.now() - state.hiddenAt > 60000) {
        state.pinUnlockedAt = 0;
        const st = document.getElementById("settings");
        if (st && !st.hidden) closeSettings();
      }
      render();
    });
  }
  function renderPinSettings() {
    const on = pinOn();
    pinEl("pinStatus").innerHTML = on
      ? "🔒 " + H("PIN இயக்கத்தில் உள்ளது", "PIN is ON")
      : "🔓 " + H("PIN இல்லை — யார் வேண்டுமானாலும் அமைப்புகளையும் பழைய பதிவுகளையும் மாற்றலாம்", "No PIN — anyone can change settings and past entries");
    pinEl("btnPinSet").hidden = on;
    pinEl("btnPinChange").hidden = !on;
    pinEl("btnPinOff").hidden = !on;
    pinEl("btnLock").hidden = !on;
    applyWorkerMode();
  }
  /* ---------- v18: worker view (PIN set, owner not unlocked) ---------- */
  function applyWorkerMode() {
    const w = L.isWorkerMode(state.settings, pinSessionOk());
    document.body.classList.toggle("worker-mode", w);
    // v19.3: owner-only controls of the simple screen are removed in worker view (the JS gates in openSettings / setTab are the real lock)
    const bq = document.getElementById("btnBackupQuick");
    if (bq) bq.hidden = w;
    document.querySelectorAll("#moreList [data-more]").forEach((b) => {
      const k = b.getAttribute("data-more");
      if (k === "summary" || k === "shop" || k === "settings" || k === "backup" || k === "classic") b.hidden = w;
    });
    const rib = document.getElementById("workerRibbon");
    if (rib) rib.hidden = !w;
    const lock = document.getElementById("btnLock");
    if (lock) {
      lock.hidden = !pinOn();
      lock.textContent = w ? "🔓" : "🔒";
      lock.setAttribute("aria-label", w ? S("உரிமையாளர் திற", "Owner unlock") : S("பூட்டு", "Lock"));
    }
    return w;
  }
  function unlockOwner() {
    openPin({ kind: "verify", reason: "owner", cb: () => { touchPinSession(); render(); toast(S("உரிமையாளர் பார்வை ✓", "Owner view ✓")); } });
  }

  /* ---------- v10: recipes ---------- */
  const SMALL_UNIT = { "கிலோ": { name: "கிராம்", f: 1000 }, "லிட்டர்": { name: "மிலி", f: 1000 } };
  function recipeQtyText(line) {
    const s = (state.settings.stock || []).find((x) => x.id === line.stockId);
    if (!s) return "";
    const small = SMALL_UNIT[s.unit];
    const q = Number(line.qty);
    const amt = small && q < 1 ? L.roundMoney(q * small.f) + " " + unitName(small.name) : q + " " + unitName(s.unit);
    return stockName(s) + " " + amt;
  }
  function renderRecipes() {
    const rec = L.normalizeRecipes(state.settings.recipes);
    const box = document.getElementById("recipeList");
    box.innerHTML = (state.settings.menu || []).map((m) => {
      const r = rec[m.id];
      const lines = r ? r.lines.map(recipeQtyText).filter(Boolean).join(" · ") : "";
      const sub = curLang() !== "en" && m.nameEn && m.nameEn !== menuName(m) ? `<div class="en">${escapeHtml(m.nameEn)}</div>` : "";
      return `<div class="stock-item">
        <div><strong>${escapeHtml(menuName(m))}</strong>${sub}
          <div class="help">${lines ? escapeHtml(lines) : escapeHtml(S("செய்முறை இல்லை", "No recipe yet"))}</div>
          ${r && r.since ? `<div class="help">${escapeHtml(S("கணக்கிடத் தொடங்கிய நாள்", "Counting sales since"))} ${escapeHtml(r.since)}</div>` : ""}
        </div>
        <button type="button" class="ghost" data-recipe="${escapeHtml(m.id)}" style="min-height:52px">${H("திருத்து", "Edit")}</button>
      </div>`;
    }).join("");
  }
  function recipeRowHtml(line, i) {
    const stock = state.settings.stock || [];
    const s = stock.find((x) => x.id === line.stockId) || stock[0];
    const small = s && SMALL_UNIT[s.unit];
    const units = s ? [s.unit].concat(small ? [small.name] : []) : [];
    return `<div class="rc-row" data-i="${i}">
      <select data-k="stock" aria-label="${escapeHtml(S("சரக்கு", "Ingredient"))}">${stock.map((x) => `<option value="${escapeHtml(x.id)}"${s && x.id === s.id ? " selected" : ""}>${escapeHtml(stockName(x))}</option>`).join("")}</select>
      <input data-k="qty" inputmode="decimal" value="${escapeHtml(line.qtyText == null ? "" : String(line.qtyText))}" placeholder="${escapeHtml(S("அளவு", "Qty"))}">
      <select data-k="unit">${units.map((u) => `<option value="${escapeHtml(u)}"${u === line.unit ? " selected" : ""}>${escapeHtml(unitName(u))}</option>`).join("")}</select>
      <button type="button" class="btn-del" data-rm="${i}" aria-label="${escapeHtml(S("நீக்கு", "Remove"))}">🗑️</button>
    </div>`;
  }
  function editorFromRecipe(menuId) {
    const r = L.normalizeRecipes(state.settings.recipes)[menuId];
    const stock = state.settings.stock || [];
    const lines = (r ? r.lines : []).map((l) => {
      const s = stock.find((x) => x.id === l.stockId);
      const small = s && SMALL_UNIT[s.unit];
      if (small && l.qty < 1) return { stockId: l.stockId, qtyText: String(L.roundMoney(l.qty * small.f)), unit: small.name };
      return { stockId: l.stockId, qtyText: String(l.qty), unit: s ? s.unit : "" };
    });
    if (!lines.length && stock.length) lines.push({ stockId: stock[0].id, qtyText: "", unit: stock[0].unit });
    return { menuId, lines };
  }
  function openRecipeEditor(menuId) {
    const m = (state.settings.menu || []).find((x) => x.id === menuId);
    if (!m) return;
    state.recipeEdit = editorFromRecipe(menuId);
    document.getElementById("recipeEditTitle").innerHTML = "🥣 " + escapeHtml(menuName(m)) + "<div>" + H("செய்முறை", "Recipe") + "</div>";
    document.getElementById("recipeError").textContent = "";
    document.getElementById("recipeEditCard").hidden = false;
    renderRecipeLines();
    document.getElementById("recipeEditCard").scrollIntoView({ block: "start" });
  }
  function renderRecipeLines() {
    const ed = state.recipeEdit;
    document.getElementById("recipeLines").innerHTML = ed ? ed.lines.map(recipeRowHtml).join("") : "";
  }
  function readRecipeRows() {
    const ed = state.recipeEdit;
    if (!ed) return [];
    const rows = [...document.querySelectorAll("#recipeLines .rc-row")];
    return rows.map((row, i) => {
      const prev = ed.lines[i] || {};
      const stockId = row.querySelector('[data-k="stock"]').value;
      const unit = row.querySelector('[data-k="unit"]').value;
      return { stockId, qtyText: row.querySelector('[data-k="qty"]').value.trim(), unit, prev };
    });
  }
  function syncRecipeEditorFromDom() {
    if (!state.recipeEdit) return;
    state.recipeEdit.lines = readRecipeRows().map((r) => ({ stockId: r.stockId, qtyText: r.qtyText, unit: r.unit }));
  }
  function saveRecipe() {
    const ed = state.recipeEdit;
    if (!ed) return;
    const stock = state.settings.stock || [];
    const lines = [];
    for (const r of readRecipeRows()) {
      if (!r.qtyText) continue;
      let q = L.parseTamilNumber(r.qtyText);
      if (!(q > 0)) q = Number(String(r.qtyText).replace(",", "."));
      if (!(q > 0)) { document.getElementById("recipeError").textContent = S("அளவு சரியாக இல்லை", "That quantity is not valid"); return; }
      const s = stock.find((x) => x.id === r.stockId);
      const small = s && SMALL_UNIT[s.unit];
      if (small && r.unit === small.name) q = q / small.f;
      lines.push({ stockId: r.stockId, qty: q });
    }
    withPin("recipe", {}, () => {
      state.settings.recipes = L.setRecipe(state.settings.recipes, ed.menuId, lines, L.todayISO());
      saveStore();
      document.getElementById("recipeEditCard").hidden = true;
      state.recipeEdit = null;
      render();
      toast(lines.length ? S("செய்முறை சேமிக்கப்பட்டது ✓ — இனி விற்பனை இருப்பைக் குறைக்கும்", "Recipe saved ✓ — sales now reduce the stock") : S("செய்முறை நீக்கப்பட்டது", "Recipe removed"));
    }, "recipe");
  }
  function bindRecipes() {
    document.getElementById("recipeList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-recipe]");
      if (b) withPin("recipe", {}, () => openRecipeEditor(b.getAttribute("data-recipe")), "recipe");
    });
    const lines = document.getElementById("recipeLines");
    lines.addEventListener("change", (e) => {
      if (e.target.matches('[data-k="stock"]')) {
        syncRecipeEditorFromDom();
        const row = e.target.closest(".rc-row");
        const i = Number(row.getAttribute("data-i"));
        const s = (state.settings.stock || []).find((x) => x.id === e.target.value);
        if (state.recipeEdit && state.recipeEdit.lines[i] && s) state.recipeEdit.lines[i].unit = s.unit;
        renderRecipeLines();
      }
    });
    lines.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-rm]");
      if (!rm || !state.recipeEdit) return;
      syncRecipeEditorFromDom();
      state.recipeEdit.lines.splice(Number(rm.getAttribute("data-rm")), 1);
      renderRecipeLines();
    });
    document.getElementById("recipeAddLine").addEventListener("click", () => {
      if (!state.recipeEdit) return;
      syncRecipeEditorFromDom();
      const s = (state.settings.stock || [])[0];
      if (s) state.recipeEdit.lines.push({ stockId: s.id, qtyText: "", unit: s.unit });
      renderRecipeLines();
    });
    document.getElementById("recipeSave").addEventListener("click", saveRecipe);
    document.getElementById("recipeCancel").addEventListener("click", () => { document.getElementById("recipeEditCard").hidden = true; state.recipeEdit = null; });
    document.getElementById("recipeClear").addEventListener("click", () => {
      if (!state.recipeEdit) return;
      document.querySelectorAll("#recipeLines .rc-row [data-k='qty']").forEach((i) => { i.value = ""; });
      saveRecipe();
    });
  }

  /* ---------- v10: backup reminder + one-tap share ---------- */
  function fmtDateTime(iso) {
    try {
      const loc = { ta: "ta-IN", en: "en-IN", hi: "hi-IN", mr: "mr-IN", gu: "gu-IN", raj: "hi-IN", te: "te-IN", kn: "kn-IN", ml: "ml-IN", bn: "bn-IN", bho: "hi-IN", awa: "hi-IN", mai: "hi-IN" }[curLang()] || "en-IN";
      return new Date(iso).toLocaleString(loc, { timeZone: "Asia/Calcutta", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
    } catch (e) { return String(iso); }
  }
  function markBackup() {
    state.settings.lastBackup = new Date().toISOString();
    state.settings.lastBackupDate = L.todayISO();
    state.settings.backupSnoozeUntil = null;
    state.settings.backupRemindDismissedDate = null;
    saveStore();
    render();
    renderBackupSettings();
  }
  /** Pick a shareable backup File BEFORE calling navigator.share (never retry share after failure, so user gesture stays intact). */
  function pickShareBackupFile(text, name) {
    if (typeof File === "undefined") return null;
    const jsonFile = new File([text], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [jsonFile] })) return jsonFile;
    const txtName = name.replace(/\.json$/i, "") + ".txt";
    const txtFile = new File([text], txtName, { type: "text/plain" });
    if (navigator.canShare && navigator.canShare({ files: [txtFile] })) return txtFile;
    return null;
  }
  async function backupNow(mode) {
    const payload = L.buildBackupPayload(state.settings, rawEntries(), Date.now());
    const text = JSON.stringify(payload, null, 2);
    const name = L.backupFileName(L.todayISO());
    if (mode !== "download") {
      const file = pickShareBackupFile(text, name);
      if (file && navigator.share) {
        try {
          await navigator.share({ files: [file], title: file.name, text: P("கடை கணக்கு காப்பு", "Kadai Tracker backup") });
          markBackup();
          toast(S("காப்பு பகிரப்பட்டது ✓", "Backup shared ✓"));
          return;
        } catch (e) {
          if (e && e.name === "AbortError") return; // user closed the share sheet: not a backup
          /* any other share problem → fall back to local download (do NOT mark as sent) */
        }
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    // Fallback download stays only on this phone — do NOT set lastBackupDate so the daily reminder remains active.
    state.settings.lastBackup = new Date().toISOString();
    saveStore();
    render();
    renderBackupSettings();
    toast(S("இந்த போனின் Downloads-ல் மட்டும் சேமிக்கப்பட்டது — வேறு இடத்தில் பகிரவும்", "Saved only in this phone's Downloads — share it elsewhere"));
  }
  function renderBackupSettings() {
    const el = document.getElementById("lastBackupLine");
    if (!el) return;
    const last = state.settings.lastBackup;
    el.innerHTML = '<span class="last-bk-inline"><span>' + H("கடைசி காப்பு", "Last backup") + ':</span> <strong>' + (last ? escapeHtml(fmtDateTime(last)) : escapeHtml(S("இன்னும் இல்லை", "never"))) + "</strong></span>";
  }
  /** v18.2: never more than one system banner on screen. Priority: app update > storage full > backup reminder > install offer. */
  function enforceOneBanner() {
    let shown = false;
    ["updateBanner", "storageBanner", "backupBanner", "installBanner"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const on = !el.hidden;
      el.classList.toggle("banner-yield", on && shown);
      if (on) shown = true;
    });
  }
  function watchBanners() {
    if (typeof MutationObserver === "undefined") return;
    const mo = new MutationObserver(enforceOneBanner);
    ["updateBanner", "storageBanner", "backupBanner", "installBanner"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) mo.observe(el, { attributes: true, attributeFilter: ["hidden"] });
    });
    enforceOneBanner();
  }

  /** v19.4 preview: never backed up → remind only once the oldest entry is 3+ days old. */
  function neverBackedUpOld() {
    const ds = (state.entries || []).filter((e) => e && !e.deleted && e.date).map((e) => String(e.date)).sort();
    if (!ds.length) return false;
    const a = Date.parse(ds[0] + "T00:00:00Z"), b = Date.parse(L.todayISO() + "T00:00:00Z");
    return Math.round((b - a) / 86400000) >= 3;
  }
  /** v20.1: true when the user enabled a daily closing-time backup reminder, IST shop-day time >= set time, and today has no shared backup/dismiss yet. */
  function dailyBackupRemindDue() {
    return L.isDailyBackupRemindDue(state.settings, state.entries ? state.entries.length : 0, Date.now());
  }
  function renderBanners() {
    const b = document.getElementById("backupBanner");
    if (!b) return;
    const storageShown = renderStorageBanner();
    const dailyDue = !storageShown && dailyBackupRemindDue();
    // v19.4 preview: only every few days (3+ days since the last backup; never backed up = after 3 days with entries), one slim line
    const bkDays = L.daysSinceBackup(state.settings);
    const due = !storageShown && !dailyDue && L.backupReminderDue(state.settings, state.entries.length) && (bkDays == null ? neverBackedUpOld() : bkDays >= 3);
    // one nudge at a time (storage warning > daily closing-time / overdue backup reminder > install offer)
    document.getElementById("installBanner").hidden = !installable() || !state.installOffer || dailyDue || due || storageShown;
    if (!dailyDue && !due) { b.hidden = true; b.removeAttribute("data-remind"); b.innerHTML = ""; return; }
    b.classList.add("slim");
    if (dailyDue) {
      b.setAttribute("data-remind", "daily");
      const tm = String(state.settings.backupRemindTime || "").trim();
      const taTxt = P("காப்பு நேரம்", "Backup time") + " · " + tm;
      const enTxt = "Share backup file";
      b.innerHTML = `<div class="bk-text"><span class="bi" style="align-items:flex-start"><span class="ta">${escapeHtml(taTxt)}</span>${curLang() === "en" ? "" : `<span class="en">${escapeHtml(enTxt)}</span>`}</span></div>
        <div class="sys-btns">
          <button type="button" class="ok" id="backupNow">${H("காப்பு எடு", "Back up")}</button>
          <button type="button" class="ghost" id="backupLater" aria-label="${escapeHtml(S("மூடு", "Dismiss"))}">✕</button>
        </div>`;
      b.hidden = false;
      return;
    }
    b.removeAttribute("data-remind");
    const bkTa = bkDays == null ? P("இன்னும் காப்பு இல்லை", "No backup yet") : bkDays + " " + P("நாளா காப்பு இல்லை", "days without backup");
    const bkEn = bkDays == null ? "No backup yet" : bkDays + " days without backup";
    b.innerHTML = `<div class="bk-text"><span class="bi" style="align-items:flex-start"><span class="ta">${escapeHtml(bkTa)}</span>${curLang() === "en" ? "" : `<span class="en">${escapeHtml(bkEn)}</span>`}</span></div>
      <div class="sys-btns">
        <button type="button" class="ok" id="backupNow">${H("காப்பு எடு", "Back up")}</button>
        <button type="button" class="ghost" id="backupLater" aria-label="${escapeHtml(S("மூடு", "Dismiss"))}">✕</button>
      </div>`;
    b.hidden = false;
  }

  /* ---------- v10: installable app + update banner ---------- */
  function showUpdateBanner(worker) {
    state.updateWorker = worker || state.updateWorker || null;
    const el = document.getElementById("updateBanner");
    if (el) el.hidden = false;
  }
  function applyUpdate() {
    state.updating = true;
    const w = state.updateWorker;
    if (w && w.postMessage) {
      try { w.postMessage({ type: "SKIP_WAITING" }); } catch (e) { /* ignore */ }
      setTimeout(() => location.reload(), 1500); // fallback if controllerchange never fires
    } else {
      location.reload();
    }
  }
  function checkBuildNow() {
    if (!/^https?:$/.test(location.protocol) || !window.fetch) return;
    fetch(location.pathname + "?b=" + Date.now(), { cache: "no-store" }).then((r) => (r.ok ? r.text() : "")).then((t) => {
      const m = /window\.KADAI_BUILD\s*=\s*"([0-9a-f]{8})"/.exec(t || "");
      if (m && window.KADAI_BUILD && /^[0-9a-f]{8}$/.test(window.KADAI_BUILD) && m[1] !== window.KADAI_BUILD) showUpdateBanner(state.updateWorker);
    }).catch(() => { /* offline: nothing to check */ });
  }
  /* v19.5: "📲 App-ஆ போடு / Install app" — Android: the browser's own prompt; iPhone Safari: Share → Add to Home Screen steps.
     Never inside the installed app, gone after appinstalled, ✕ hides it for 7 days. */
  function isStandalone() {
    try { if (window.matchMedia && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || matchMedia("(display-mode: minimal-ui)").matches)) return true; } catch (e) { /* ignore */ }
    return navigator.standalone === true;
  }
  function installDone() { try { return localStorage.getItem("kadai-installed") === "1"; } catch (e) { return false; } }
  function installable() { return !DEMO && !isStandalone() && !installDone() && !!(state.installEvt || state.iosInstall); }
  function refreshInstallOffer() {
    let dismissed = 0;
    try { dismissed = Number(localStorage.getItem("kadai-install-dismissed") || 0); } catch (err) { /* ignore */ }
    state.installOffer = L.installOfferDue(dismissed, Date.now(), isStandalone());
  }
  function installAction() {
    const ev = state.installEvt;
    if (ev && ev.prompt) {
      try {
        const r = ev.prompt();
        if (r && r.then) r.catch(() => {});
        if (ev.userChoice && ev.userChoice.then) ev.userChoice.then((c) => { if (c && c.outcome === "accepted") { try { localStorage.setItem("kadai-installed", "1"); } catch (e) { /* ignore */ } } renderBanners(); renderSimple(); }).catch(() => {});
      } catch (e) { /* ignore */ }
      state.installEvt = null; // a prompt can only be used once; Chrome sends a new one later
      state.installPrompted = true;
      document.getElementById("installBanner").hidden = true;
      return;
    }
    if (state.iosInstall) openIosSheet();
  }
  function openIosSheet() { document.getElementById("iosSheet").hidden = false; document.getElementById("backdrop").hidden = false; }
  function closeIosSheet() { document.getElementById("iosSheet").hidden = true; hideBackdropIfFree(); }
  function setupPwa() {
    if (DEMO) return;
    state.iosInstall = L.isIosSafari(navigator.userAgent, navigator.maxTouchPoints);
    refreshInstallOffer();
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      state.installEvt = e;
      refreshInstallOffer();
      renderBanners();
      renderSimple();
    });
    window.addEventListener("appinstalled", () => {
      document.getElementById("installBanner").hidden = true;
      state.installEvt = null;
      try { localStorage.setItem("kadai-installed", "1"); } catch (e) { /* ignore */ }
      renderSimple();
    });
    document.getElementById("installBtn").addEventListener("click", installAction);
    document.getElementById("installClose").addEventListener("click", () => {
      state.installOffer = false;
      document.getElementById("installBanner").hidden = true;
      try { localStorage.setItem("kadai-install-dismissed", String(Date.now())); } catch (e) { /* ignore */ }
    });
    document.getElementById("closeIosSheet").addEventListener("click", closeIosSheet);
    document.getElementById("iosSheetOk").addEventListener("click", closeIosSheet);
    if (state.iosInstall) renderBanners();
    document.getElementById("updateBtn").addEventListener("click", applyUpdate);
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (state.updating) location.reload(); // only after the user tapped the banner
    });
    navigator.serviceWorker.register("sw.js").then((reg) => {
      state.swReg = reg;
      if (reg.waiting && navigator.serviceWorker.controller) showUpdateBanner(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener("statechange", () => {
          if (w.state === "installed" && navigator.serviceWorker.controller) showUpdateBanner(w);
        });
      });
      const check = () => { try { reg.update().catch(() => { /* offline */ }); } catch (e) { /* ignore */ } checkBuildNow(); };
      document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
      window.addEventListener("online", () => { check(); syncInstallOrWebPill(); });
      window.addEventListener("offline", () => { syncInstallOrWebPill(); });
      setInterval(check, 30 * 60 * 1000);
      setTimeout(checkBuildNow, 4000);
    }).catch(() => { /* the app works without it */ });
  }

  /* =====================================================================
   * v11: audit log, galla check, supplier due book, wastage + min stock, 7/30-day summary, combo tiles
   * ===================================================================== */
  function audit(action, oldE, newE, extra) {
    try {
      const rec = L.makeAuditRecord(action, oldE, newE, Object.assign({ device: state.settings.deviceName }, extra || {}));
      if (rec) state.settings.auditLog = L.addAudit(state.settings.auditLog, rec);
    } catch (e) { /* the log must never block saving */ }
  }
  const AUDIT_FIELD_LABEL = {
    type: ["வகை", "Type"], date: ["தேதி", "Date"], item: ["பொருள்", "Item"], qty: ["அளவு", "Qty"], unit: ["அளவு வகை", "Unit"],
    unitPrice: ["ஒரு விலை", "Unit price"], amount: ["தொகை", "Amount"], payMode: ["பணம் முறை", "Payment"], customerName: ["பெயர்", "Name"], note: ["குறிப்பு", "Note"]
  };
  function auditVal(k, v) {
    if (v === "" || v == null) return "—";
    if (k === "amount" || k === "unitPrice") return formatMoney(v);
    if (k === "type") return v === "income" ? P("வரவு", "In") : P("செலவு", "Ex");
    if (k === "payMode") return (PAY_LABEL[v] ? P(PAY_LABEL[v].ta, PAY_LABEL[v].en) : String(v));
    if (k === "item") return itemName(v);
    if (k === "unit") return unitName(v);
    return String(v);
  }
  function renderAudit() {
    const box = document.getElementById("auditList");
    const log = state.settings.auditLog || [];
    if (!log.length) {
      box.innerHTML = "<p class='help'>" + H("இன்னும் திருத்தம் / நீக்கம் இல்லை.", "No edits or deletes yet.") + "</p>";
      return;
    }
    box.innerHTML = log.slice(0, 100).map((r) => {
      const what = r.action === "delete" ? `<span class="audit-del">🗑 ${H("நீக்கப்பட்டது", "Deleted")}</span>`
        : r.action === "restore" ? `<span class="audit-edit">↩ ${H("மீட்கப்பட்டது", "Restored")}</span>`
        : r.action === "paid" ? `<span class="audit-edit">✔ ${H("கடன் பணம் பெறப்பட்டது", "Credit payment received")}</span>`
        : r.action === "unpaid" ? `<span class="audit-del">↩ ${H("பணம் பெற்ற பதிவு நீக்கப்பட்டது", "Payment record removed")}</span>`
        : r.action === "archive" ? `<span class="audit-edit">🗄 ${H("காப்பகப்படுத்தப்பட்டது", "Archived")}</span>`
        : r.action === "merge-people" ? `<span class="audit-edit">🔗 ${H("இருவர் இணைக்கப்பட்டனர்", "People merged")}</span>`
        : r.action === "unmerge-people" ? `<span class="audit-del">✂️ ${H("இணைப்பு பிரிக்கப்பட்டது", "People unmerged")}</span>`
        : r.action === "restore-merge" ? `<span class="audit-edit">🔀 ${H("காப்பு இணைக்கப்பட்டது", "Backup merged")}</span>`
        : r.action === "restore-replace" ? `<span class="audit-del">⚠ ${H("காப்பு மாற்றப்பட்டது", "Backup replaced everything")}</span>`
        : `<span class="audit-edit">✏️ ${H("திருத்தப்பட்டது", "Edited")}</span>`;
      let detail = "";
      if (r.action === "edit") {
        detail = (r.changed || []).map((k) => `${escapeHtml(S(AUDIT_FIELD_LABEL[k][0], AUDIT_FIELD_LABEL[k][1]))}: ${escapeHtml(auditVal(k, r.old[k]))} → <strong>${escapeHtml(auditVal(k, r.new[k]))}</strong>`).join("<br>");
      } else if (r.action === "delete" || r.action === "restore") {
        const o = r.action === "delete" ? r.old : r.new;
        detail = escapeHtml([o.amount != null ? formatMoney(o.amount) : "", o.qty != null ? o.qty + " " + unitName(o.unit || "") : "", o.customerName ? "👤 " + o.customerName : ""].filter(Boolean).join(" · "));
      } else if (r.action === "unpaid") {
        detail = escapeHtml((r.old && r.old.amount != null ? formatMoney(r.old.amount) : "") + (r.old && r.old.via ? " · " + r.old.via : ""));
      } else if (r.action === "archive" || r.action === "restore-merge" || r.action === "restore-replace" || r.action === "merge-people" || r.action === "unmerge-people") {
        detail = escapeHtml(((r.new && r.new.count != null) ? r.new.count + " " + S("பதிவுகள்", "entries") : "") + (r.new && r.new.note ? " · " + r.new.note : ""));
      } else if (r.action === "paid") {
        detail = escapeHtml((r.old && r.old.amount != null ? formatMoney(r.old.amount) : "") + (r.new && r.new.via ? " · " + r.new.via : "") + (r.new && r.new.remaining != null ? " · " + S("பாக்கி", "left") + " " + formatMoney(r.new.remaining) : ""));
      }
      return `<div class="audit-row">${what} <strong>${escapeHtml(r.action === "paid" || r.action === "unpaid" ? r.item : (itemName(r.item) || "—"))}</strong> <span class="who">${escapeHtml(r.date || "")}</span>
        <div>${detail}</div>
        <div class="who">🕒 ${escapeHtml(fmtDateTime(r.at))}${r.by ? " · 📱 " + escapeHtml(r.by) : ""}</div></div>`;
    }).join("");
  }

  /* ---------- Galla (cash box) ---------- */
  function gallaInfo(date) {
    const rec = L.gallaGet(state.settings.galla, date);
    const fig = L.gallaFigures(state.entries, date, { opening: rec.opening, supplierTx: state.settings.supplierTx, kadanPay: state.settings.kadanPay });
    return Object.assign({}, fig, { opening: rec.opening, actual: rec.actual });
  }
  function setIfIdle(id, val) {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = val == null ? "" : String(val);
  }
  function renderGalla() {
    const d = state.date;
    const g = gallaInfo(d);
    document.getElementById("gallaDate").textContent = formatDateTa(d);
    const gc = dayChoice(d);
    document.querySelectorAll("#gallaDays [data-gday]").forEach((b) => b.classList.toggle("on", Number(b.getAttribute("data-gday")) === gc));
    setIfIdle("gallaOpening", g.opening);
    setIfIdle("gallaActual", g.actual);
    const carry = document.getElementById("gallaCarry");
    const prev = L.gallaGet(state.settings.galla, L.addDaysISO ? L.addDaysISO(d, -1) : d);
    if (g.opening == null && prev.actual != null) {
      carry.hidden = false;
      carry.innerHTML = `${H("நேற்றைய இறுதிப் பணம்", "Yesterday's closing cash")}: <strong>${escapeHtml(formatMoney(prev.actual))}</strong> <button type="button" class="linkish" id="gallaUsePrev" data-v="${escapeHtml(String(prev.actual))}">${H("இதையே பயன்படுத்து", "Use it")}</button>`;
    } else { carry.hidden = true; carry.innerHTML = ""; }
    const line = (ta, en, val, cls) => `<div class="galla-line ${cls || ""}"><span>${TL(ta, en)}</span><span>${escapeHtml(val)}</span></div>`;
    let html = line("தொடக்கப் பணம்", "Opening", formatMoney(g.opening || 0)) +
      line("+ ரொக்க விற்பனை", "+ Cash sales", formatMoney(g.cashSales)) +
      (g.kadanCash ? line("+ ரொக்கமாகத் திரும்பிய கடன்", "+ Credit repaid in cash", formatMoney(g.kadanCash)) : "") +
      line("− ரொக்கச் செலவு", "− Cash expenses", formatMoney(g.cashExpenses)) +
      (g.supplierCash ? line("− சப்ளையருக்கு ரொக்கமாகக் கொடுத்தது", "− Supplier paid in cash", formatMoney(g.supplierCash)) : "") +
      line("= இருக்க வேண்டிய ரொக்கம்", "= Expected cash", formatMoney(g.expected), "tot");
    document.getElementById("gallaBreakdown").innerHTML = html;
    const df = L.gallaDifference(g.expected, g.actual);
    const res = document.getElementById("gallaResult");
    if (df.status === "none") res.innerHTML = "";
    else if (df.status === "even") res.innerHTML = `<div class="galla-res even">✅ ${H("கல்லா சரியாக உள்ளது", "Cash box matches")}</div>`;
    else res.innerHTML = `<div class="galla-res ${df.status}">${df.status === "short" ? "⚠️ " + H("குறைவு", "Short") : "ℹ️ " + H("கூடுதல்", "Extra")}<span class="big">${escapeHtml(formatMoney(Math.abs(df.diff)))}</span></div>`;
    renderUpiCheck();
  }
  function renderUpiCheck() {
    const expEl = document.getElementById("upiCheckExpected");
    if (!expEl) return;
    const d = state.date;
    const dtEl = document.getElementById("upiCheckDate");
    if (dtEl) dtEl.textContent = formatDateTa(d);
    const pay = L.paymentBreakdown(state.entries, d);
    const kadanUpi = (L.normalizeKadanPay ? L.normalizeKadanPay(state.settings.kadanPay) : []).reduce((s, p) => s + (p && p.method === "upi" && p.date === d ? (Number(p.amount) || 0) : 0), 0);
    const exp = L.roundMoney ? L.roundMoney(pay.upi + kadanUpi) : (pay.upi + kadanUpi);
    expEl.textContent = formatMoney(exp);
    const kLine = document.getElementById("upiCheckKadan");
    if (kLine) {
      if (kadanUpi > 0) {
        kLine.hidden = false;
        kLine.innerHTML = '<span>' + TL("+ கடனாகத் திரும்பிய UPI", "+ Credit repaid via UPI") + '</span><span>' + escapeHtml(formatMoney(kadanUpi)) + '</span>';
      } else {
        kLine.hidden = true;
        kLine.innerHTML = "";
      }
    }
    const saved = (state.settings.upiChecks && state.settings.upiChecks[d] != null) ? state.settings.upiChecks[d] : "";
    setIfIdle("upiCheckActual", saved === "" ? "" : saved);
    const df = L.upiDifference(exp, saved);
    const res = document.getElementById("upiCheckResult");
    if (!res) return;
    if (df.status === "none") res.innerHTML = "";
    else if (df.status === "even") res.innerHTML = `<div class="galla-res even">✅ ${H("UPI சரியா இருக்கு", "UPI matches")}</div>`;
    else res.innerHTML = `<div class="galla-res ${df.status}">${df.status === "short" ? "⚠️ " + H("குறைவு", "Short") : "ℹ️ " + H("கூடுதல்", "Extra")}<span class="big">${escapeHtml(formatMoney(Math.abs(df.diff)))}</span></div>`;
  }
  function saveUpiCheck() {
    const raw = (document.getElementById("upiCheckActual").value || "").trim();
    const parsed = L.parseUpiAmount(raw);
    if (!parsed.ok) {
      toast(S("தொகை சரியாக இல்லை", "That amount is not valid"));
      return;
    }
    if (!state.settings.upiChecks || typeof state.settings.upiChecks !== "object") state.settings.upiChecks = {};
    if (parsed.empty) {
      delete state.settings.upiChecks[state.date];
    } else {
      state.settings.upiChecks[state.date] = parsed.value;
    }
    saveStore();
    renderUpiCheck();
    toast(S("சேமிச்சாச்சு ✓", "Saved ✓"));
  }
  function saveGalla(field) {
    const id = field === "opening" ? "gallaOpening" : "gallaActual";
    const raw = document.getElementById(id).value.trim();
    let v = null;
    if (raw !== "") {
      v = L.parseTamilNumber(raw);
      if (!(v >= 0)) v = Number(raw.replace(",", "."));
      if (!(v >= 0)) { toast(S("தொகை சரியாக இல்லை", "That amount is not valid")); return; }
    }
    withPin("add-entry", { date: state.date }, () => {
      state.settings.galla = L.gallaSet(state.settings.galla, state.date, field === "opening" ? { opening: v } : { actual: v });
      saveStore();
      render();
      toast(S("சேமிக்கப்பட்டது ✓", "Saved ✓"));
    }, "addPast");
  }

  /* ---------- 7 / 30 day summary ---------- */
  function renderRoll() {
    const days = state.rollDays || 7;
    document.querySelectorAll("#rollSeg [data-roll]").forEach((b) => b.classList.toggle("on", Number(b.getAttribute("data-roll")) === days));
    const r = L.rollingSummary(state.entries, state.date, days);
    const maxInc = Math.max(1, ...r.perDay.map((x) => x.income));
    const bars = r.perDay.map((x) => `<i title="${escapeHtml(x.date)}" style="height:${Math.max(2, Math.round(56 * x.income / maxInc))}px"></i>`).join("");
    const top = r.top.length
      ? "<ol style='margin:6px 0 0;padding-left:20px'>" + r.top.map((x) => `<li>${itemHtml(x.item)} — ${formatMoney(x.amount)}${x.qty ? " (" + x.qty + ")" : ""}</li>`).join("") + "</ol>"
      : "<p class='help'>" + H("இந்தக் காலத்தில் வரவுப் பதிவு இல்லை.", "No sales in this period.") + "</p>";
    document.getElementById("rollBody").innerHTML =
      `<div class="help">${escapeHtml(r.from)} – ${escapeHtml(r.to)}</div>
       <div class="roll-stats">
         <div><div class="k">${TL("மொத்த விற்பனை", "Total sales")}</div><div class="v">${formatMoney(r.income)}</div></div>
         <div><div class="k">${TL("மொத்த செலவு", "Total expenses")}</div><div class="v">${formatMoney(r.expense)}</div></div>
         <div><div class="k">${TL("நிகர லாபம்", "Net profit")}</div><div class="v">${profitText(r.profit)}</div></div>
       </div>
       <div class="roll-bars" aria-hidden="true">${bars}</div>
       <div class="help">${TL("தினசரி விற்பனை", "Daily sales")}</div>` +
      (r.wasteCost > 0 && !profitHidden() ? `<div class="help">🗑 ${TL("இதில் வீணான இழப்பு", "of which wastage")}: ${escapeHtml(formatMoney(r.wasteCost))}</div>` : "") +
      `<h3 style="margin:10px 0 0;font-size:16px">${H("அதிகம் விற்றவை", "Top-selling items")}</h3>` + top;
  }

  /* ---------- Combo tiles ---------- */
  function comboName(c) {
    if (c.name) return c.name;
    return c.lines.map((l) => {
      const m = (state.settings.menu || []).find((x) => x.id === l.menuId);
      return (l.qty > 1 ? l.qty + " " : "") + (m ? menuName(m) : "?");
    }).join(" + ");
  }
  function renderComboRow() {
    const box = document.getElementById("comboRow");
    const combos = L.normalizeCombos(state.settings.combos, state.settings.menu);
    if (!combos.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = combos.map((c) => `<button type="button" class="combo-btn" data-combo="${escapeHtml(c.id)}"><span class="cn">${escapeHtml(comboName(c))}</span><span class="cp">${escapeHtml(formatMoney(L.comboTotal(c, state.settings.menu)))}</span></button>`).join("");
  }
  function addCombo(id) {
    const c = L.normalizeCombos(state.settings.combos, state.settings.menu).find((x) => x.id === id);
    if (!c) return;
    if (gated("add-entry", { date: state.date }, () => addCombo(id), "addPast")) return;
    const led = ledger();
    const actions = [];
    const ids = [];
    const pm = curPay();
    let remainingDisc = Math.max(0, Number(c.discount) || 0);
    const lineItems = c.lines.map((line) => {
      const m = (state.settings.menu || []).find((x) => x.id === line.menuId);
      if (!m || !Number(m.price)) return null;
      const price = Number(m.price);
      const gross = L.roundMoney(line.qty * price);
      return { line, m, price, gross };
    }).filter(Boolean);
    if (!lineItems.length) { toast(S("முதலில் விலையை அமைப்புகளில் போடவும்", "Set a price in Settings first")); return; }
    // If combo has a discount, save ONE atomic net-priced entry so saved total always equals comboTotal (zero ₹0 lines, +/− preserves discount!).
    if (remainingDisc > 0) {
      const netTotal = L.comboTotal(c, state.settings.menu);
      if (netTotal <= 0) { toast(S("தள்ளுபடி காம்போ தொகையை விட அதிகம்", "Discount cannot equal or exceed combo total")); return; }
      const res = led.add({
        type: "income",
        date: state.date,
        item: comboName(c),
        qty: 1,
        unit: "எண்ணிக்கை",
        unitPrice: netTotal,
        amount: netTotal,
        payMode: pm,
        comboDiscount: remainingDisc,
        comboLines: lineItems.map((it) => ({ menuId: it.m.id, qty: it.line.qty })),
        note: lineItems.map((it) => (it.line.qty > 1 ? it.line.qty + " " : "") + (it.m.nameTa || it.m.nameEn)).join(" + ") + " (−₹" + remainingDisc + ")"
      });
      if (res.ok) { actions.push({ kind: "remove", id: res.entry.id }); ids.push(res.entry.id); }
    } else {
      for (const { line, m, price, gross } of lineItems) {
        const name = m.nameTa || m.nameEn;
        const existing = led.all().find((e) =>
          e.date === state.date && e.type === "income" && e.item === name && e.unitPrice === price &&
          L.payModeOf(e) === pm && !e.creditPaid && Number(e.amount) >= 0 && !e.note);
        if (existing) {
          const prev = { qty: existing.qty, amount: existing.amount, unitPrice: existing.unitPrice, unit: existing.unit };
          const qty = (existing.qty || 1) + line.qty;
          const res = led.edit(existing.id, { qty, amount: L.roundMoney(qty * price), unitPrice: price, unit: m.unit });
          if (res.ok) { actions.push({ kind: "revert", id: existing.id, prev }); ids.push(existing.id); }
        } else {
          const res = led.add({ type: "income", date: state.date, item: name, qty: line.qty, unit: m.unit || "எண்ணிக்கை", unitPrice: price, amount: gross, payMode: pm });
          if (res.ok) { actions.push({ kind: "remove", id: res.entry.id }); ids.push(res.entry.id); }
        }
      }
    }
    if (!actions.length) { toast(S("முதலில் விலையை அமைப்புகளில் போடவும்", "Set a price in Settings first")); return; }
    state.entries = led.all();
    state.undoEntry = null;
    state.undoAction = { kind: "multi", actions };
    state.lastSavedIds = ids;
    saveStore();
    render();
    toast(savedToast(comboName(c)), { undo: true, edit: true });
  }
  function comboDraftFromDom() {
    const out = [];
    document.querySelectorAll("#comboEditor .combo-edit").forEach((box) => {
      const lines = [];
      box.querySelectorAll(".cl-row").forEach((row) => {
        lines.push({ menuId: row.querySelector('[data-k="menu"]').value, qty: Number(row.querySelector('[data-k="qty"]').value) || 1 });
      });
      const discEl = box.querySelector(".cdisc");
      const discount = discEl ? Math.max(0, Number(discEl.value) || 0) : 0;
      out.push({ id: box.getAttribute("data-id"), name: box.querySelector(".cname").value.trim(), lines, discount });
    });
    return out;
  }
  function renderComboEditor() {
    const menu = state.settings.menu || [];
    const draft = state.comboDraft || [];
    const box = document.getElementById("comboEditor");
    box.innerHTML = draft.map((c, i) => `<div class="combo-edit" data-id="${escapeHtml(c.id)}" data-i="${i}">
      <input class="cname" value="${escapeHtml(c.name || "")}" placeholder="${escapeHtml(S("பெயர் (காலியாக விட்டால் தானாக)", "Name (auto if empty)"))}" aria-label="${escapeHtml(S("காம்போ பெயர்", "Combo name"))}">
      ${c.lines.map((l, j) => `<div class="cl-row" data-j="${j}">
        <select data-k="menu">${menu.map((m) => `<option value="${escapeHtml(m.id)}"${m.id === l.menuId ? " selected" : ""}>${escapeHtml(menuName(m))}</option>`).join("")}</select>
        <input data-k="qty" inputmode="numeric" value="${escapeHtml(String(l.qty || 1))}" aria-label="${escapeHtml(S("எண்ணிக்கை", "Count"))}">
        <button type="button" class="btn-del" data-clrm="${i}:${j}" aria-label="${escapeHtml(S("நீக்கு", "Remove"))}">🗑️</button>
      </div>`).join("")}
      <div class="combo-disc-row"><span>${H("தள்ளுபடி (₹ குறை)", "Discount (₹ off)")}</span><input class="cdisc" inputmode="decimal" value="${escapeHtml(String(c.discount || 0))}" aria-label="${escapeHtml(S("காம்போ தள்ளுபடி", "Combo discount"))}"></div>
      <div class="modal-actions">
        <button type="button" class="ghost" data-cladd="${i}">${H("+ பொருள்", "+ Item")}</button>
        <button type="button" class="ghost" style="color:var(--t-9B1C1C);font-weight:700" data-cldel="${i}">${H("காம்போவை நீக்கு", "Remove combo")}</button>
      </div></div>`).join("");
    document.getElementById("addCombo").hidden = draft.length >= L.COMBO_MAX;
  }
  function bindCombos() {
    document.getElementById("comboRow").addEventListener("click", (e) => {
      const b = e.target.closest("[data-combo]");
      if (b) addCombo(b.getAttribute("data-combo"));
    });
    document.getElementById("addCombo").addEventListener("click", () => {
      state.comboDraft = comboDraftFromDom();
      const first = (state.settings.menu || [])[0];
      if (!first || state.comboDraft.length >= L.COMBO_MAX) return;
      state.comboDraft.push({ id: "combo-" + Date.now(), name: "", lines: [{ menuId: first.id, qty: 1 }] });
      renderComboEditor();
    });
    document.getElementById("comboEditor").addEventListener("click", (e) => {
      const add = e.target.closest("[data-cladd]");
      const del = e.target.closest("[data-cldel]");
      const rm = e.target.closest("[data-clrm]");
      if (!add && !del && !rm) return;
      state.comboDraft = comboDraftFromDom();
      if (add) {
        const i = Number(add.getAttribute("data-cladd"));
        const first = (state.settings.menu || [])[0];
        if (first && state.comboDraft[i]) state.comboDraft[i].lines.push({ menuId: first.id, qty: 1 });
      } else if (del) {
        state.comboDraft.splice(Number(del.getAttribute("data-cldel")), 1);
      } else {
        const [i, j] = rm.getAttribute("data-clrm").split(":").map(Number);
        if (state.comboDraft[i]) { state.comboDraft[i].lines.splice(j, 1); if (!state.comboDraft[i].lines.length) state.comboDraft.splice(i, 1); }
      }
      renderComboEditor();
    });
  }

  /* ---------- Supplier due book ---------- */
  function renderSuppliers() {
    const bal = L.supplierBalances(state.settings.suppliers, state.settings.supplierTx);
    const total = L.supplierTotalDue(state.settings.suppliers, state.settings.supplierTx);
    document.getElementById("supTotal").innerHTML = bal.length
      ? `<div class="galla-line tot"><span>${TL("மொத்தப் பாக்கி", "Total due")}</span><span style="color:var(--t-9B1C1C)">${escapeHtml(formatMoney(total))}</span></div>` : "";
    document.getElementById("supList").innerHTML = bal.length ? bal.map((b) => `<button type="button" class="sup-item" data-sup="${escapeHtml(b.id)}">
        <span><strong>${escapeHtml(b.name)}</strong>${b.phone ? `<span class="help" style="display:block">📞 ${escapeHtml(b.phone)}</span>` : ""}${b.last ? `<span class="help" style="display:block">${escapeHtml(S("கடைசி", "Last"))}: ${escapeHtml(b.last)}</span>` : ""}</span>
        <span class="bal${b.balance <= 0 ? " ok" : ""}">${escapeHtml(formatMoney(b.balance))}${b.balance === 0 && b.paid > 0 ? `<span class="help" style="display:block">✔ ${escapeHtml(S("முடிந்தது", "Settled"))}</span>` : ""}${b.balance < 0 ? `<span class="help" style="display:block">${escapeHtml(S("முன்பணம்", "Advance"))}</span>` : ""}</span></button>`).join("")
      : "<p class='help'>" + H("இன்னும் சப்ளையர் இல்லை.", "No suppliers yet.") + "</p>";
    renderSupDetail();
  }
  function renderSupDetail() {
    const card = document.getElementById("supDetail");
    const sid = state.supSel;
    const sup = (state.settings.suppliers || []).find((s) => s.id === sid);
    if (!sup) { card.hidden = true; return; }
    card.hidden = false;
    const b = L.supplierBalances(state.settings.suppliers, state.settings.supplierTx).find((x) => x.id === sid);
    document.getElementById("supDetailHead").innerHTML = `<h2 class="sec" style="margin-top:0">${escapeHtml(sup.name)}</h2>
      <div class="galla-line"><span>${TL("பில்கள்", "Bills")}</span><span>${escapeHtml(formatMoney(b.bills))}</span></div>
      <div class="galla-line"><span>${TL("கொடுத்தது", "Paid")}</span><span>${escapeHtml(formatMoney(b.paid))}</span></div>
      <div class="galla-line tot"><span>${TL("பாக்கி", "Balance")}</span><span>${escapeHtml(formatMoney(b.balance))}</span></div>`;
    const tx = (state.settings.supplierTx || []).filter((t) => t.supplierId === sid).slice().sort((a, c) => String(c.date).localeCompare(String(a.date)) || String(c.createdAt).localeCompare(String(a.createdAt)));
    document.getElementById("supTxList").innerHTML = tx.length ? tx.map((t) => {
      const linked = t.entryId && state.entries.some((e) => e.id === t.entryId);
      return `<div class="tx-row"><div><span class="${t.type === "bill" ? "tx-bill" : "tx-pay"}">${t.type === "bill" ? "🧾 " + escapeHtml(S("பில்", "Bill")) : "💸 " + escapeHtml(S("கொடுத்தது", "Paid")) + " (" + escapeHtml(t.method) + ")"} ${escapeHtml(formatMoney(t.amount))}</span>
        <div class="help">${escapeHtml(t.date)}${t.note ? " · " + escapeHtml(t.note) : ""}${linked ? " · " + escapeHtml(S("செலவில் சேர்ந்தது", "in expenses")) : ""}</div></div>
        <button type="button" class="btn-del" data-suptxdel="${escapeHtml(t.id)}" aria-label="${escapeHtml(S("நீக்கு", "Delete"))}">🗑️</button></div>`;
    }).join("") : "<p class='help'>" + H("இன்னும் பதிவு இல்லை.", "Nothing recorded yet.") + "</p>";
    const mSel = document.getElementById("supTxMethod");
    const keep = mSel.value;
    mSel.innerHTML = [["cash", P("ரொக்கம்", "Cash")], ["upi", "UPI"], ["bank", P("வங்கி", "Bank")]].map((o) => `<option value="${o[0]}">${escapeHtml(o[1])}</option>`).join("");
    mSel.value = keep || "cash";
  }
  function openSupTx(type) {
    document.getElementById("supTxType").value = type;
    document.getElementById("supTxTitle").innerHTML = type === "bill" ? H("புதிய பில் (நீங்கள் கொடுக்க வேண்டியது)", "New bill (you owe this)") : H("சப்ளையருக்குக் கொடுத்தது", "Payment to supplier");
    document.getElementById("supPayOpts").hidden = type !== "payment";
    document.getElementById("supPayFull").hidden = type !== "payment";
    document.getElementById("supAsExpense").checked = false;
    document.getElementById("supTxAmount").value = "";
    document.getElementById("supTxNote").value = "";
    document.getElementById("supTxDate").value = L.todayISO();
    document.getElementById("supTxError").textContent = "";
    document.getElementById("supTxForm").hidden = false;
    document.getElementById("supTxAmount").focus();
  }
  function submitSupTx() {
    const type = document.getElementById("supTxType").value;
    const raw = document.getElementById("supTxAmount").value.trim();
    let amount = L.parseTamilNumber(raw);
    if (!(amount > 0)) amount = Number(raw.replace(",", "."));
    const err = document.getElementById("supTxError");
    err.textContent = "";
    if (!(amount > 0)) { setMsg(err, S("தொகையைப் போடவும்", "Enter the amount")); return; }
    const sup = (state.settings.suppliers || []).find((s) => s.id === state.supSel);
    if (!sup) return;
    const method = document.getElementById("supTxMethod").value;
    const asExpense = type === "payment" && document.getElementById("supAsExpense").checked;
    const input = { supplierId: sup.id, type, amount, date: L.normalizeDate(document.getElementById("supTxDate").value || L.todayISO()), note: document.getElementById("supTxNote").value, method: type === "payment" ? method : "" };
    if (asExpense) input.entryId = "sx-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
    const res = L.addSupplierTx(state.settings.supplierTx, input);
    if (!res.ok) { setMsg(err, S("சேமிக்க முடியவில்லை", "Could not save")); return; }
    if (asExpense) {
      const led = ledger().add(L.supplierPaymentExpense(sup, res.rec, S("சப்ளையருக்குக் கொடுத்தது", "Supplier payment")));
      if (!led.ok) { setMsg(err, S("செலவு சேரவில்லை", "Could not log expense")); return; }
      state.entries = led.entries;
    }
    state.settings.supplierTx = res.tx;
    saveStore();
    document.getElementById("supTxForm").hidden = true;
    render();
    toast(S("சேமிக்கப்பட்டது ✓", "Saved ✓"));
  }
  function deleteSupTx(id) {
    withPin("stock", {}, () => {
      const r = L.removeSupplierTx(state.settings.supplierTx, id);
      if (!r.ok) return;
      state.settings.supplierTx = r.tx;
      if (r.rec.entryId) {
        const ent = state.entries.find((e) => e.id === r.rec.entryId);
        if (ent) { audit("delete", ent, null); state.entries = ledger().remove(ent.id).entries; }
      }
      saveStore();
      render();
      toast(S("அழிக்கப்பட்டது", "Deleted"));
    }, "supplier");
  }
  function bindSuppliers() {
    document.getElementById("btnSupNew").addEventListener("click", () => {
      document.getElementById("supNewForm").hidden = false;
      document.getElementById("supName").value = "";
      document.getElementById("supPhone").value = "";
      document.getElementById("supNewError").textContent = "";
      document.getElementById("supName").focus();
    });
    document.getElementById("supNewCancel").addEventListener("click", () => { document.getElementById("supNewForm").hidden = true; });
    document.getElementById("supNewForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const res = L.addSupplier(state.settings.suppliers, { name: document.getElementById("supName").value, phone: document.getElementById("supPhone").value });
      if (!res.ok) { setMsg(document.getElementById("supNewError"), S("பெயரைப் போடவும்", "Enter a name")); return; }
      state.settings.suppliers = res.suppliers;
      state.supSel = res.supplier.id;
      saveStore();
      document.getElementById("supNewForm").hidden = true;
      render();
    });
    document.getElementById("supList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-sup]");
      if (!b) return;
      state.supSel = b.getAttribute("data-sup");
      document.getElementById("supTxForm").hidden = true;
      renderSupDetail();
      document.getElementById("supDetail").scrollIntoView({ block: "start" });
    });
    document.getElementById("btnSupBill").addEventListener("click", () => openSupTx("bill"));
    document.getElementById("btnSupPay").addEventListener("click", () => openSupTx("payment"));
    document.getElementById("supTxCancel").addEventListener("click", () => { document.getElementById("supTxForm").hidden = true; });
    document.getElementById("supTxForm").addEventListener("submit", (e) => { e.preventDefault(); submitSupTx(); });
    document.getElementById("supClose").addEventListener("click", () => { state.supSel = null; renderSupDetail(); });
    document.getElementById("supTxList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-suptxdel]");
      if (b) deleteSupTx(b.getAttribute("data-suptxdel"));
    });
    document.getElementById("supRemove").addEventListener("click", () => {
      const id = state.supSel;
      withPin("stock", {}, () => {
        const r = L.removeSupplier(state.settings.suppliers, state.settings.supplierTx, id);
        if (!r.ok) return;
        state.settings.suppliers = r.suppliers;
        state.settings.supplierTx = r.tx;
        state.supSel = null;
        saveStore();
        render();
        toast(S("அழிக்கப்பட்டது", "Deleted"));
      }, "supplier");
    });
  }

  /* ---------- Wastage + min stock ---------- */
  const WASTE_REASONS = { spoiled: ["கெட்டுப்போனது", "Spoiled"], leftover: ["மீதம் / வீசியது", "Leftover"], spilled: ["சிந்தியது", "Spilled"], other: ["மற்றது", "Other"] };
  function wasteReasonLabel(k) { const r = WASTE_REASONS[k] || WASTE_REASONS.other; return P(r[0], r[1]); }
  function openWaste() {
    document.getElementById("stockMoveForm").hidden = true;
    document.getElementById("stockNewForm").hidden = true;
    document.getElementById("stockMinForm").hidden = true;
    document.getElementById("wasteForm").hidden = false;
    const items = state.settings.stock || [];
    document.getElementById("wasteItemSel").innerHTML = items.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(stockName(s))}</option>`).join("");
    document.getElementById("wasteReason").innerHTML = Object.keys(WASTE_REASONS).map((k) => `<option value="${k}">${escapeHtml(wasteReasonLabel(k))}</option>`).join("");
    document.getElementById("wasteQty").value = "";
    document.getElementById("wasteCost").value = "";
    document.getElementById("wasteCost").dataset.touched = "";
    document.getElementById("wasteError").textContent = "";
    document.getElementById("wasteQty").focus();
  }
  function suggestWasteCost() {
    const cost = document.getElementById("wasteCost");
    if (cost.dataset.touched) return;
    const unit = L.estimateUnitCost(state.settings.stockMoves, document.getElementById("wasteItemSel").value);
    const q = L.parseTamilNumber(document.getElementById("wasteQty").value);
    cost.value = unit != null && q > 0 ? String(L.roundMoney(unit * q)) : "";
  }
  function submitWaste() {
    const err = document.getElementById("wasteError");
    err.textContent = "";
    const qty = L.parseTamilNumber(document.getElementById("wasteQty").value);
    if (!(qty > 0)) { setMsg(err, S("அளவைப் போடவும்", "Enter a quantity")); return; }
    const costRaw = document.getElementById("wasteCost").value.trim();
    const cost = costRaw ? (L.parseTamilNumber(costRaw) || Number(costRaw.replace(",", "."))) : 0;
    const res = L.wasteStock(state.settings.stock, state.settings.stockMoves, {
      itemId: document.getElementById("wasteItemSel").value, qty, date: state.date,
      reason: document.getElementById("wasteReason").value, cost, label: P("வீணானது", "Wastage")
    });
    if (!res.ok) { setMsg(err, S("சேமிக்க முடியவில்லை", "Could not save")); return; }
    state.settings.stock = res.stock;
    state.settings.stockMoves = res.stockMoves;
    if (res.expense) {
      const led = ledger().add(res.expense);
      if (!led.ok) { setMsg(err, S("செலவு சேரவில்லை", "Could not log expense")); return; }
      state.entries = led.entries;
    }
    saveStore();
    document.getElementById("wasteForm").hidden = true;
    render();
    toast(S("வீணானது பதிவானது ✓", "Wastage recorded ✓"));
  }
  function renderWasteList() {
    const list = L.wasteMoves(state.settings.stockMoves).slice(0, 5);
    const wrap = document.getElementById("wasteListWrap");
    wrap.hidden = !list.length;
    document.getElementById("wasteList").innerHTML = list.map((m) => {
      const s = (state.settings.stock || []).find((x) => x.id === m.itemId);
      return `<div class="tx-row"><div><strong>${escapeHtml(s ? stockName(s) : "?")}</strong> −${escapeHtml(String(m.qty))} ${escapeHtml(s ? unitName(s.unit) : "")}
        <div class="help">${escapeHtml(m.date)} · ${escapeHtml(wasteReasonLabel(m.reason))}${m.cost ? " · " + escapeHtml(formatMoney(m.cost)) : ""}</div></div>
        <button type="button" class="btn-del" data-wastedel="${escapeHtml(m.id)}" aria-label="${escapeHtml(S("நீக்கு", "Delete"))}">🗑️</button></div>`;
    }).join("");
  }
  function deleteWaste(id) {
    withPin("stock", {}, () => {
      const r = L.removeWasteMove(state.settings.stock, state.settings.stockMoves, id);
      if (!r.ok) return;
      state.settings.stock = r.stock;
      state.settings.stockMoves = r.stockMoves;
      if (r.move.wasteEntryId) {
        const ent = state.entries.find((e) => e.id === r.move.wasteEntryId);
        if (ent) { audit("delete", ent, null); state.entries = ledger().remove(ent.id).entries; }
      }
      saveStore();
      render();
      toast(S("அழிக்கப்பட்டது", "Deleted"));
    }, "stock");
  }
  function openStockMin(id) {
    const s = (state.settings.stock || []).find((x) => x.id === id);
    if (!s) return;
    state.minEditId = id;
    document.getElementById("wasteForm").hidden = true;
    document.getElementById("stockMoveForm").hidden = true;
    document.getElementById("stockNewForm").hidden = true;
    document.getElementById("stockMinTitle").textContent = stockName(s) + " (" + unitName(s.unit) + ")";
    document.getElementById("stockMinVal").value = String(s.minAlert);
    document.getElementById("stockMinForm").hidden = false;
    document.getElementById("stockMinVal").focus();
  }
  function bindStockV11() {
    document.getElementById("btnWaste").addEventListener("click", () => withPin("stock", {}, openWaste, "stock"));
    document.getElementById("wasteCancel").addEventListener("click", () => { document.getElementById("wasteForm").hidden = true; });
    document.getElementById("wasteForm").addEventListener("submit", (e) => { e.preventDefault(); withPin("stock", {}, submitWaste, "stock"); });
    document.getElementById("wasteItemSel").addEventListener("change", () => { document.getElementById("wasteCost").dataset.touched = ""; suggestWasteCost(); });
    document.getElementById("wasteQty").addEventListener("input", suggestWasteCost);
    document.getElementById("wasteCost").addEventListener("input", (e) => { e.target.dataset.touched = "1"; });
    document.getElementById("wasteList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-wastedel]");
      if (b) deleteWaste(b.getAttribute("data-wastedel"));
    });
    document.getElementById("stockList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-minedit]");
      if (b) withPin("stock", {}, () => openStockMin(b.getAttribute("data-minedit")), "stock");
    });
    document.getElementById("stockMinCancel").addEventListener("click", () => { document.getElementById("stockMinForm").hidden = true; });
    document.getElementById("stockMinForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = L.parseTamilNumber(document.getElementById("stockMinVal").value);
      const val = Number.isNaN(v) || v == null ? Number(document.getElementById("stockMinVal").value) : v;
      const r = L.setMinAlert(state.settings.stock, state.minEditId, val);
      if (!r.ok) { toast(S("அளவு சரியாக இல்லை", "That quantity is not valid")); return; }
      state.settings.stock = r.stock;
      saveStore();
      document.getElementById("stockMinForm").hidden = true;
      render();
      toast(S("சேமிக்கப்பட்டது ✓", "Saved ✓"));
    });
  }
  function updateShopDot() {
    const low = L.lowStockItems(state.settings.stock, state.settings.stockMoves);
    const nav = document.getElementById("navShop");
    if (nav) nav.classList.toggle("has-low", low.length > 0);
  }
  function bindV11() {
    bindCombos();
    bindSuppliers();
    bindStockV11();
    document.getElementById("gallaOpeningSave").addEventListener("click", () => saveGalla("opening"));
    document.getElementById("gallaActualSave").addEventListener("click", () => saveGalla("actual"));
    document.getElementById("gallaCard").addEventListener("click", (e) => {
      const b = e.target.closest("#gallaUsePrev");
      if (b) { document.getElementById("gallaOpening").value = b.getAttribute("data-v"); saveGalla("opening"); }
    });
    document.querySelectorAll("#rollSeg [data-roll]").forEach((b) => b.addEventListener("click", () => { state.rollDays = Number(b.getAttribute("data-roll")); renderRoll(); }));
    document.getElementById("btnAudit").addEventListener("click", () => {
      const box = document.getElementById("auditList");
      box.hidden = !box.hidden;
      if (!box.hidden) renderAudit();
    });
  }

  /* =====================================================================
   * v12: Back button, business-day cutoff + "Yesterday", partial kadan payments (cash / UPI),
   *      storage meter + save-failure safety + archive, merge-restore.
   * ===================================================================== */
  function esc(s) { return escapeHtml(s); }
  // ---- generic dialog ----
  let dlgState = null;
  function openDlg(bodyHtml, actions, opts) {
    opts = opts || {};
    document.getElementById("dlgBody").innerHTML = bodyHtml;
    const box = document.getElementById("dlgActions");
    box.className = opts.stack ? "dlg-actions3" : "modal-actions";
    box.innerHTML = actions.map((a, i) => `<button type="button" class="${a.cls || "ghost"}" data-dlgact="${i}"${a.disabled ? " disabled" : ""}${a.id ? ' id="' + a.id + '"' : ""}>${a.html}</button>`).join("");
    dlgState = { actions, onCancel: opts.onCancel || null };
    document.getElementById("dlg").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  function closeDlg(cancelled) {
    const st = dlgState;
    dlgState = null;
    document.getElementById("dlg").hidden = true;
    hideBackdropIfFree();
    if (cancelled && st && st.onCancel) st.onCancel();
  }
  function bindDlg() {
    document.getElementById("dlgActions").addEventListener("click", (e) => {
      const b = e.target.closest("[data-dlgact]");
      if (!b || b.disabled || !dlgState) return;
      const a = dlgState.actions[Number(b.getAttribute("data-dlgact"))];
      if (!a) return;
      const keep = a.fn ? a.fn(b) : undefined;
      if (keep === false) return;
      if (a.cancel) closeDlg(true); else closeDlg(false);
    });
  }

  // ---- Android Back button: Back closes the top-most screen; only Today exits ----
  const NAV = { waiting: false, t: null };
  function closeTopLayer() {
    const open = (id) => { const e = document.getElementById(id); return !!e && !e.hidden; };
    if (open("help")) { if (!(window.KadaiHelp && window.KadaiHelp.back && window.KadaiHelp.back())) closeHelp(); return true; }
    if (open("pinModal")) { closePin(); return true; }
    if (open("dlg")) { closeDlg(true); return true; }
    if (open("confirmCard")) { closeConfirm(); return true; }
    if (open("modal")) { closeModal(); resetDeleteButtons(); return true; }
    if (open("sheet")) { closeForm(); return true; }
    if (open("fastPad")) { closeFastPad(); return true; }
    if (open("searchSheet")) { closeSearch(); return true; }
    if (open("customSheet")) { closeCustom(); return true; }
    if (open("bugReportSheet")) { closeBugReportSheet(); return true; }
    if (open("waRemindSheet")) { closeWaRemindSheet(); return true; }
    if (open("netSheet")) { closeNetSheet(); return true; }
    if (open("staffCalSheet")) { closeStaffCal(); return true; }
    if (open("upiQrSheet")) { const q = document.getElementById("upiQrSheet"); if (q) q.hidden = true; hideBackdropIfFree(); return true; }
    if (open("upiFolderSheet")) { closeUpiFolder(); return true; }
    if (open("settings")) { closeSettings(); return true; }
    if (open("moreSheet")) { closeMore(); return true; }
    if (open("langSheet")) { closeLangSheet(); return true; }
    if (open("colorSheet")) { closeColorSheet(); return true; }
    if (open("iosSheet")) { closeIosSheet(); return true; }
    if (open("profileSheet")) { closeProfile(); return true; }
    if (open("pledger")) { closePledger(); return true; }
    if (open("qtyPick")) { hideQtyPick(); return true; }
    if (open("addMenu")) { setAddMenuOpen(false); return true; }
    if (state.listening) { stopListen("back"); return true; }
    if (open("calcCard")) { hideCalc(); return true; }
    for (const id of ["stockMoveForm", "stockNewForm", "wasteForm", "stockMinForm", "supNewForm", "supTxForm"]) {
      if (open(id)) { document.getElementById(id).hidden = true; return true; }
    }
    if (state.tab === "Shop" && state.supSel) { state.supSel = null; render(); return true; }
    if (state.tab === "Shop" && state.shopSection && state.shopSection !== "stock") { state.shopSection = "stock"; render(); return true; }
    if (state.personFilter) { state.personFilter = ""; render(); return true; }
    if (state.tab !== "Today") { state.tab = "Today"; render(); return true; }
    return false;
  }
  function navPushTop() { try { history.pushState({ kadai: "top" }, ""); } catch (e) { /* ignore */ } }
  function navRearm() {
    if (!NAV.waiting) return;
    NAV.waiting = false;
    clearTimeout(NAV.t);
    navPushTop();
  }
  function onNavPop(e) {
    const st = e.state;
    if (!st || st.kadai !== "base") return; // forward move or somebody else's entry
    if (closeTopLayer()) { navPushTop(); return; }
    // Today screen with nothing open: first Back warns, a second Back (within 2.5 s) leaves the app natively
    NAV.waiting = true;
    toast(S("வெளியேற மீண்டும் Back அழுத்தவும்", "Press Back again to exit"));
    clearTimeout(NAV.t);
    NAV.t = setTimeout(() => { if (NAV.waiting) { NAV.waiting = false; navPushTop(); } }, 2500);
  }
  function setupBackButton() {
    if (DEMO) return;
    if (!window.history || !history.pushState) return;
    try {
      if (!(history.state && history.state.kadai === "top")) {
        history.replaceState({ kadai: "base" }, "");
        history.pushState({ kadai: "top" }, "");
      }
    } catch (e) { return; }
    window.addEventListener("popstate", onNavPop);
    document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && closeTopLayer()) ev.preventDefault(); });
    ["pointerdown", "touchstart", "keydown"].forEach((ev) => document.addEventListener(ev, navRearm, true));
  }

  // ---- business day ----
  function dayChoice(date) {
    const t = L.todayISO();
    return date === t ? 0 : date === L.addDaysISO(t, -1) ? -1 : null;
  }
  function renderBizHint() {
    const el = document.getElementById("bizHint");
    if (!el) return;
    const info = L.businessDayInfo();
    const show = info.shifted && state.date === info.biz;
    el.hidden = !show;
    el.innerHTML = show ? H("🌙 நள்ளிரவுக்குப் பிறகும் மேலுள்ள தேதிக்கே கணக்கு", "🌙 After midnight — still counting for the date above") : "";
  }
  function fillCutoffSelect() {
    const sel = document.getElementById("setCutoff");
    if (!sel) return;
    const cur = String(state.settings.dayCutoffHour == null ? 3 : state.settings.dayCutoffHour);
    sel.innerHTML = [0, 1, 2, 3, 4, 5, 6].map((h) => `<option value="${h}">${esc(h === 0 ? P("12 மணி (நள்ளிரவு)", "12 AM (midnight)") : h + ":00 AM")}</option>`).join("");
    sel.value = cur;
  }
  function tickDay() {
    const t = L.todayISO();
    if (state.lastToday && t !== state.lastToday) {
      if (state.date === state.lastToday) state.date = t;
      state.lastToday = t;
      render();
    }
    state.lastToday = t;
  }
  function renderFormDay() {
    const d = state.formDate || state.date;
    const lbl = document.getElementById("formDayLbl");
    if (lbl) lbl.textContent = formatDateTa(d);
    const c = dayChoice(d);
    document.querySelectorAll("#formDayChips [data-fday]").forEach((b) => b.classList.toggle("on", Number(b.getAttribute("data-fday")) === c));
  }
  function setFormDay(n) {
    const d = L.addDaysISO(L.todayISO(), n);
    if (gated("add-entry", { date: d }, () => setFormDay(n), "addPast")) return;
    state.formDate = d;
    renderFormDay();
  }

  // ---- customer kadan: payments (cash / UPI), partial, history ----
  function kadanGroup(name) {
    return L.kadanBalances(state.entries, state.settings.kadanPay).find((x) => x.key === L.nameKey(name));
  }
  function payRowsHtml(list, withDel) {
    return list.map((p) => `<div class="ph"><span>${esc(p.date)} · ${esc(p.method === "upi" ? "UPI" : S("ரொக்கம்", "Cash"))}${p.name && !withDel ? " · " + esc(p.name) : ""}${p.note ? " · " + esc(p.note) : ""} <strong>${esc(formatMoney(p.amount))}</strong></span>
      <button type="button" class="btn-del" data-paydel="${esc(p.id)}" aria-label="${esc(S("நீக்கு", "Delete"))}">🗑️</button></div>`).join("");
  }
  function renderKadan() {
    renderTwoWay();
    const book = L.kadanBook(state.entries, state.settings.kadanPay);
    const box = document.getElementById("kadanList");
    let html = "";
    if (!book.length) html += '<div class="empty">' + H("நிலுவைக் கடன் இல்லை.", "No outstanding credit.") + "</div>";
    html += book.map((g) => {
      const lines = g.entries.map((e) => `${e.date} · ${esc(itemName(e.item) || "")} · ${formatMoney(e.amount)}`).join("<br>");
      const partial = g.paid > 0 ? `<div class="pay-sub">${esc(S("செலுத்தியது", "Paid"))} ${esc(formatMoney(g.paid))} / ${esc(formatMoney(g.credited))}</div>` : "";
      const hist = g.payments.length ? `<div class="pay-hist">${payRowsHtml(g.payments.slice(0, 3), true)}</div>` : "";
      return `<div class="card">
        <div class="kadan-row">
          <div>
            <div style="font-weight:700;font-size:18px"><span data-user>${esc(g.name)}</span>${alsoHtml(g)}</div>
            <div class="row-meta">${g.count} ${esc(S("பதிவு", "entries"))}<br>${lines}</div>
          </div>
          <div style="text-align:right">
            <div class="amt" style="color:var(--saffron-t)">${formatMoney(g.owed)}</div>
            ${partial}
            <button type="button" class="ok" data-paid="${esc(g.name)}" style="margin-top:8px;padding:8px 12px">${H("பணம் பெற்றது", "Receive payment")}</button>
          </div>
        </div>${hist}
      </div>`;
    }).join("");
    const recent = L.normalizeKadanPay(state.settings.kadanPay).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 8);
    if (recent.length) {
      html += `<div class="card"><strong>${H("சமீபத்தில் வந்த பணம்", "Recent payments received")}</strong><div class="pay-hist">${payRowsHtml(recent, false)}</div></div>`;
    }
    box.innerHTML = html;
  }
  function askMarkPaid(name) {
    if (gated("mark-paid", {}, () => askMarkPaid(name), "paid")) return;
    const g = kadanGroup(name);
    if (!g || g.owed <= 0) return;
    state.payVia = "cash";
    state.payDay = 0;
    state.payName = g.name;
    const body = `<div class="modal-q"><strong data-user>${esc(g.name)}</strong></div>
      <div class="dlg-stat"><span>${TL("மொத்தக் கடன்", "Credit total")}</span><span>${esc(formatMoney(g.credited))}</span></div>
      <div class="dlg-stat"><span>${TL("இதுவரை செலுத்தியது", "Paid so far")}</span><span>${esc(formatMoney(g.paid))}</span></div>
      <div class="dlg-stat" style="font-weight:800"><span>${TL("இன்னும் பாக்கி", "Still owed")}</span><span>${esc(formatMoney(g.owed))}</span></div>
      <div class="dlg-field"><label class="lab" for="payAmt">${H("இப்போது கொடுத்த தொகை (₹)", "Amount received now (₹)")}</label>
        <input id="payAmt" inputmode="decimal" value="${g.owed}"></div>
      <div class="seg" id="payViaSeg"><button type="button" class="on" data-payvia="cash">${H("ரொக்கம்", "Cash")}</button><button type="button" data-payvia="upi"><span class="bi" style="align-items:center"><span class="ta">UPI</span></span></button></div>
      <div class="galla-days" id="payDaySeg"><button type="button" class="on" data-payday="0">${H("இன்று", "Today")}</button><button type="button" data-payday="-1">${H("நேற்று", "Yesterday")}</button></div>
      <div class="dlg-field"><input id="payNote" maxlength="80" placeholder="${esc(S("குறிப்பு (விரும்பினால்)", "Note (optional)"))}"></div>
      <div class="help" id="payAfter"></div><div class="dlg-err" id="payErr"></div>`;
    openDlg(body, [
      { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true },
      { html: H("பணத்தைச் சேமி", "Save payment"), cls: "ok", fn: () => submitKadanPay(g.name) }
    ]);
    updatePayAfter(g.name);
    setTimeout(() => { const a = document.getElementById("payAmt"); if (a) { a.focus(); a.select(); } }, 60);
  }
  function readPayAmt() {
    const raw = document.getElementById("payAmt").value.trim();
    let v = L.parseTamilNumber(raw);
    if (!(v > 0)) v = Number(raw.replace(",", "."));
    return v;
  }
  function updatePayAfter(name) {
    const g = kadanGroup(name);
    const el = document.getElementById("payAfter");
    if (!g || !el) return;
    const v = readPayAmt();
    const pe = document.getElementById("payErr"); if (pe) pe.textContent = "";
    if (!(v > 0)) { el.innerHTML = ""; return; }
    const left = L.roundMoney(g.owed - v);
    el.innerHTML = left < 0 ? "" : left === 0 ? H("✅ இதோடு கடன் முழுவதும் முடியும்", "✅ This clears the whole credit") : escapeHtml(S("பிறகு பாக்கி", "Left after this")) + ": <strong>" + escapeHtml(formatMoney(left)) + "</strong>";
  }
  function submitKadanPay(name) {
    const err = document.getElementById("payErr");
    err.textContent = "";
    const amount = readPayAmt();
    const g = kadanGroup(name);
    if (!g) return false;
    if (!(amount > 0)) { setMsg(err, S("தொகையைப் போடவும்", "Enter the amount")); return false; }
    if (amount > g.owed + 0.004) { setMsg(err, S("பாக்கியை விட அதிகம்", "More than is owed")); return false; }
    const today = L.todayISO();
    const r = L.addKadanPayment(state.entries, state.settings.kadanPay, {
      name: g.name, amount, method: state.payVia === "upi" ? "upi" : "cash",
      date: state.payDay === -1 ? L.addDaysISO(today, -1) : today, note: document.getElementById("payNote").value
    });
    if (!r.ok) { setMsg(err, S("சேமிக்க முடியவில்லை", "Could not save")); return false; }
    state.settings.kadanPay = r.payments;
    audit("paid", null, null, { name: g.name, amount, count: g.count, via: r.rec.method, date: r.rec.date, remaining: r.remaining });
    state.undoEntry = null;
    state.undoAction = { kind: "unpay", id: r.rec.id };
    state.lastSavedIds = [];
    saveStore();
    render();
    toast(savedToast(formatMoney(amount) + " · " + (r.remaining > 0 ? formatMoney(r.remaining) + " " + S("பாக்கி", "left") : S("கடன் முடிந்தது", "cleared"))), { undo: true });
    return true;
  }
  function deleteKadanPay(id) {
    withPin("mark-paid", {}, () => {
      const r = L.removeKadanPayment(state.settings.kadanPay, id);
      if (!r.ok) return;
      state.settings.kadanPay = r.payments;
      audit("unpaid", null, null, { name: r.rec.name, amount: r.rec.amount, via: r.rec.method, date: r.rec.date });
      saveStore();
      render();
      toast(S("அழிக்கப்பட்டது", "Deleted"));
    }, "paid");
  }
  function bindKadanV12() {
    document.getElementById("kadanList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-paydel]");
      if (b) deleteKadanPay(b.getAttribute("data-paydel"));
    });
    document.getElementById("dlgBody").addEventListener("click", (e) => {
      const v = e.target.closest("[data-payvia]");
      if (v) { state.payVia = v.getAttribute("data-payvia"); document.querySelectorAll("#payViaSeg [data-payvia]").forEach((x) => x.classList.toggle("on", x === v)); return; }
      const d = e.target.closest("[data-payday]");
      if (d) { state.payDay = Number(d.getAttribute("data-payday")); document.querySelectorAll("#payDaySeg [data-payday]").forEach((x) => x.classList.toggle("on", x === d)); }
    });
    document.getElementById("dlgBody").addEventListener("input", (e) => {
      if (e.target.id === "payAmt") { const nm = document.querySelector("#kadanList [data-paid]"); updatePayAfter(state.payName || (nm && nm.getAttribute("data-paid"))); }
    });
  }

  // ---- storage ----
  function otherStorageBytes() {
    let b = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k === STORE_KEY || k === SETTINGS_KEY) continue;
        b += (k.length + (localStorage.getItem(k) || "").length) * 2;
      }
    } catch (e) { /* ignore */ }
    return b;
  }
  function updateStorageInfo(es, ss) {
    state.otherBytes = state.otherBytes == null ? otherStorageBytes() : state.otherBytes;
    const bytes = (STORE_KEY.length + es.length + SETTINGS_KEY.length + ss.length) * 2 + state.otherBytes;
    const pct = Math.round((bytes / L.STORAGE_LIMIT_BYTES) * 1000) / 10;
    state.storage = { bytes, limit: L.STORAGE_LIMIT_BYTES, pct, level: L.storageLevel(pct) };
  }
  function measureStorageNow() {
    state.otherBytes = null;
    let es = ""; let ss = "";
    try { es = localStorage.getItem(STORE_KEY) || ""; ss = localStorage.getItem(SETTINGS_KEY) || ""; } catch (e) { /* ignore */ }
    updateStorageInfo(es, ss);
    return state.storage;
  }
  function persistAll(es, ss) {
    let prevEs = null;
    try { prevEs = localStorage.getItem(STORE_KEY); } catch (e) { prevEs = null; }
    localStorage.setItem(STORE_KEY, es);
    try {
      localStorage.setItem(SETTINGS_KEY, ss);
    } catch (err) {
      try { if (prevEs == null) localStorage.removeItem(STORE_KEY); else localStorage.setItem(STORE_KEY, prevEs); } catch (e2) { /* ignore */ }
      throw err;
    }
  }
  function syncCredit() {
    try {
      const r = L.syncCreditFlags(state.entries, state.settings.kadanPay);
      if (r.changed) state.entries = r.entries;
    } catch (e) { /* never block saving */ }
  }
  function renderStorage() {
    const box = document.getElementById("storageBox");
    if (!box) return;
    const st = measureStorageNow();
    const mb = (n) => L.formatBytes(n);
    box.innerHTML = `<div class="store-bar ${st.level === "ok" ? "" : st.level}"><i style="width:${Math.min(100, st.pct)}%"></i></div>
      <div><strong>${esc(String(st.pct))}%</strong> — ${esc(mb(st.bytes))} / ${esc(mb(st.limit))}</div>
      <div class="help">${state.entries.length} ${esc(S("பதிவுகள்", "entries"))} · ${(state.settings.auditLog || []).length} ${esc(S("திருத்த வரலாறு", "edit-log lines"))} · ${(state.settings.stockMoves || []).length} ${esc(S("இருப்பு நகர்வுகள்", "stock moves"))}</div>
      ${st.level !== "ok" ? `<div class="help" style="color:var(--t-9B1C1C)">${H("நினைவு நிரம்பப்போகிறது — காப்பு எடுத்து பழைய மாதங்களை ஒதுக்கி வைங்கள்.", "Storage is getting full — back up, then archive the old months.")}</div>` : ""}
      ${(() => {
        const cap = L.estimateRetentionCapacity ? L.estimateRetentionCapacity(state.entries.length, st.bytes, st.limit, 500) : null;
        if (!cap) return "";
        const idbTxt = state.idbOk ? S("IndexedDB பாதுகாப்பு நகல்: தயார் ✓", "IndexedDB mirror: Ready ✓") : S("IndexedDB: ஆதரவில்லை", "IndexedDB: Not active");
        const qTxt = state.storageQuotaMb ? " · Browser quota ~" + state.storageQuotaMb + " MB" : "";
        return '<div class="help" style="margin-top:4px">' + esc(idbTxt + qTxt) + '</div>'
          + '<div class="help">' + esc(S("90 நாள் இலக்கு: ஒரு நாளைக்கு 500 பதிவுகள் (~45,000). பழைய பதிவுகள் தானாக அழியாது.", "90-day goal: 500 entries/day (~45,000). Old entries are NEVER auto-deleted.")) + (cap.needsIdbOrCloud ? " " + esc(S("localStorage-ல் பாதுகாப்பாக ~" + cap.lsSafeEntries + " பதிவுகள். 90 நாள் முழுக்க cloud backup / archive சிறந்தது.", "localStorage holds ~" + cap.lsSafeEntries + " safely — back up regularly for 90 days.")) : "") + '</div>';
      })()}
      ${state.settings.lastArchive ? `<div class="help">${esc(S("கடைசிக் காப்பகம்", "Last archive"))}: ${esc(fmtDateTime(state.settings.lastArchive.at))} (${esc(String(state.settings.lastArchive.count))} ${esc(S("பதிவுகள்", "entries"))})</div>` : ""}`;
    const sel = document.getElementById("archMonths");
    if (sel && !sel.options.length) {
      sel.innerHTML = [3, 6, 12, 24].map((n) => `<option value="${n}"${n === 6 ? " selected" : ""}>${n} ${esc(S("மாதத்துக்கு மேல்", "months +"))}</option>`).join("");
    }
    const undo = document.getElementById("btnUndoRestore");
    if (undo) { let has = false; try { has = !!localStorage.getItem(SNAP_KEY); } catch (e) { has = false; } undo.hidden = !has; }
  }
  function trimNow() {
    const c = L.compactSettings(state.settings, { auditKeep: 100, keepDays: 180 });
    state.settings = c.settings;
    saveStore();
    renderStorage();
    toast(S("இடம் விடப்பட்டது", "Space freed") + ": " + c.removed.audit + " + " + c.removed.moves);
  }
  function downloadJson(name, payload) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function startArchive() {
    withPin("restore", {}, () => {
      const months = Number((document.getElementById("archMonths") || {}).value) || 6;
      const cutoff = L.archiveCutoff(L.todayISO(), months);
      const r = L.archiveBefore(state.entries, state.settings, cutoff);
      if (!r.archived.length) { toast(S("இந்தக் காலத்தில் காப்பகப்படுத்த எதுவும் இல்லை", "Nothing to archive for that period")); return; }
      const keptDebt = state.entries.filter((e) => String(e.date) < cutoff).length - r.archived.length;
      const body = `<div class="modal-q">${H("பழைய பதிவுகளைக் காப்பகப்படுத்தவா?", "Archive old entries?")}</div>
        <div class="dlg-stat"><span>${TL("தேதி", "Before")}</span><span>${esc(cutoff)}</span></div>
        <div class="dlg-stat"><span>${TL("காப்பகம் ஆகும் பதிவுகள்", "Entries to archive")}</span><span><strong>${r.archived.length}</strong></span></div>
        ${keptDebt > 0 ? `<div class="dlg-stat"><span>${TL("கடன் பாக்கி காரணமாக இருப்பவை", "Kept (credit still open)")}</span><span>${keptDebt}</span></div>` : ""}
        <div class="modal-warn" style="margin-top:8px">${H("1) கோப்பைச் சேமிக்கவும். 2) பிறகு போனிலிருந்து நீக்கவும். கோப்பை பத்திரமாக வைத்திருங்கள் — 'மீட்டெடு / இணை' மூலம் மீண்டும் சேர்க்கலாம்.", "1) Save the file. 2) Then remove them from this phone. Keep the file safe — Restore → Merge brings them back.")}</div>`;
      let saved = false;
      openDlg(body, [
        { html: H("1) கோப்பைச் சேமி", "1) Save archive file"), cls: "ok", id: "archSave", fn: () => {
          downloadJson("kadai-tracker-archive-before-" + cutoff + ".json", Object.assign(L.buildBackupPayload({ kadanPay: r.archivedPays }, r.archived, Date.now()), { archive: { before: cutoff, count: r.archived.length } }));
          saved = true;
          const rm = document.getElementById("archRemove"); if (rm) rm.disabled = false;
          return false;
        } },
        { html: H("2) போனிலிருந்து நீக்கு", "2) Remove from phone"), cls: "danger", id: "archRemove", disabled: true, fn: () => {
          if (!saved) return false;
          state.entries = r.kept;
          state.settings = r.settings;
          state.settings.lastArchive = { at: new Date().toISOString(), before: cutoff, count: r.archived.length };
          audit("archive", null, null, { count: r.archived.length, date: cutoff });
          saveStore();
          measureStorageNow();
          render();
          renderStorage();
          toast(S("காப்பகப்படுத்தப்பட்டது", "Archived") + ": " + r.archived.length);
        } },
        { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true }
      ], { stack: true });
    }, "archive");
  }
  function renderStorageBanner() {
    const b = document.getElementById("storageBanner");
    if (!b) return false;
    const st = state.storage;
    let snoozed = false;
    try { snoozed = Number(localStorage.getItem("kadai-storage-snooze") || 0) > Date.now(); } catch (e) { /* ignore */ }
    const err = !!state.saveFailed;
    const warn = !!(st && st.level !== "ok") && !snoozed;
    if (!err && !warn) { b.hidden = true; b.innerHTML = ""; b.classList.remove("err"); return false; }
    b.classList.toggle("err", err);
    b.innerHTML = `<div class="sys-text" style="display:flex;gap:8px;align-items:flex-start"><span aria-hidden="true">${err ? "⚠️" : "💾"}</span><div>${err
      ? H("போன் நினைவு நிரம்பிவிட்டது — சேமிக்க முடியவில்லை! ஆப்பை மூடாதீர்கள்; உடனே காப்பு எடுங்கள்.", "Phone storage is full — could not save! Do not close the app; back up now.")
      : H("போன் நினைவு நிரம்பி வருகிறது", "Phone storage is getting full") + "<div><strong>" + Math.round(st.pct) + "%</strong> · " + esc(L.formatBytes(st.bytes)) + " / " + esc(L.formatBytes(st.limit)) + "</div>"}</div></div>
      <div class="sys-btns"><button type="button" class="ok" id="storBackup">${H("இப்போது காப்பு", "Back up now")}</button>
      <button type="button" class="ghost" id="storFree">${H("இடம் விடு", "Free space")}</button>${err ? "" : `<button type="button" class="ghost" id="storLater">${H("பிறகு", "Later")}</button>`}</div>`;
    b.hidden = false;
    return true;
  }
  function bindStorage() {
    document.getElementById("storageBanner").addEventListener("click", (e) => {
      if (e.target.closest("#storBackup")) backupNow("share");
      else if (e.target.closest("#storFree")) {
        if (gated("settings", {}, () => document.getElementById("storFree") && openSettingsAt("storageBox"), "settings")) return;
        openSettingsAt("storageBox");
      } else if (e.target.closest("#storLater")) {
        try { localStorage.setItem("kadai-storage-snooze", String(Date.now() + 24 * 3600000)); } catch (err) { /* ignore */ }
        renderBanners();
      }
    });
    document.getElementById("btnTrim").addEventListener("click", trimNow);
    document.getElementById("btnArchive").addEventListener("click", startArchive);
  }
  /** v18.2: open the Settings group (accordion card) that contains the element, so a deep link / focus always lands on something visible. */
  function openSetGroupFor(idOrEl) {
    const el = typeof idOrEl === "string" ? document.getElementById(idOrEl) : idOrEl;
    const g = el && el.closest ? el.closest("details.set-group") : null;
    if (g) g.open = true;
    return !!g;
  }
  function openSettingsAt(id) {
    if (gated("settings", {}, () => openSettingsAt(id), "settings")) return;
    openSettings();
    openSetGroupFor(id);
    setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ block: "start" }); }, 60);
  }

  // ---- restore: merge (default) or replace, always with a safety copy first ----
  const SNAP_KEY = "kadai-tracker-prerestore-v1";
  function takeSafetyCopy() {
    const payload = L.buildBackupPayload(state.settings, rawEntries(), Date.now());
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    try { downloadJson("kadai-tracker-before-restore-" + stamp + ".json", payload); } catch (e) { /* ignore */ }
    try { localStorage.setItem(SNAP_KEY, JSON.stringify({ at: payload.exportedAt, payload })); state.snapshotKept = true; } catch (e) { state.snapshotKept = false; }
  }
  function replaceAllWith(data, keepPin) {
    const spd = L.splitTombstones(data.entries);
    state.entries = spd.live;
    state.tombs = spd.tombs;
    if (data.settings) applySettingsObject(data.settings);
    state.settings.pin = keepPin || null; // the PIN belongs to this phone, not to the backup file
    state.date = L.todayISO();
    saveStore();
    render();
  }
  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = function () {
      const data = L.parseBackupText(String(reader.result || ""));
      if (!data) { toast(S("இந்தக் கோப்பைப் படிக்க முடியவில்லை", "Could not read that file")); return; }
      const mg = L.mergeBackups({ entries: rawEntries(), settings: state.settings }, data);
      const st = mg.stats;
      const body = `<div class="modal-q">${H("இந்தக் காப்பை என்ன செய்வது?", "What should we do with this backup?")}</div>
        <div class="dlg-stat"><span>${TL("கோப்பில் உள்ள பதிவுகள்", "Entries in the file")}</span><span><strong>${st.incoming}</strong></span></div>
        <div class="dlg-stat"><span>${TL("இந்த போனில் உள்ளவை", "On this phone now")}</span><span><strong>${state.entries.length}</strong></span></div>
        <div class="merge-note">${H("இணை: இந்த போனின் பதிவுகள் அழியாது. கோப்பில் உள்ள புதியவை சேரும்; ஒரே பதிவு இருந்தால் புதிய திருத்தம் வெல்லும்.", "Merge: nothing on this phone is lost. New entries from the file are added; if both have the same entry, the newer edit wins.")}
          <div style="margin-top:4px">+${st.added} ${esc(S("புதியவை", "new"))} · ${st.updated} ${esc(S("புதுப்பிக்கப்படும்", "updated"))} · ${st.kept} ${esc(S("ஏற்கெனவே உள்ளவை", "already here"))} → ${st.total} ${esc(S("மொத்தம்", "total"))}</div></div>
        ${state.entries.length === 0 ? `<div class="merge-note">${H("புதிய, காலியான போனில் கடை பெயர், விலைகள், PIN, ஊழியர்கள் உட்பட எல்லாவற்றையும் கொண்டுவர 'எல்லாவற்றையும் மாற்று' தேர்ந்தெடுக்கவும்.", "On a new, empty phone choose ‘Replace everything’ to bring back the shop name, prices, PIN and staff too.")}</div>` : ""}
        <div class="help">${H("மீட்பதற்கு முன் தானாக ஒரு பாதுகாப்புக் காப்பு சேமிக்கப்படும்.", "A safety backup of this phone is saved automatically first.")}</div>`;
      openDlg(body, [
        { html: H("இணை (பரிந்துரை)", "Merge (recommended)"), cls: "ok", fn: () => {
          takeSafetyCopy();
          const spm = L.splitTombstones(mg.entries);
          state.entries = spm.live;
          state.tombs = spm.tombs;
          state.settings = L.migrateV18(L.migrateV17(L.migrateV15(L.migrateV12(L.migrateV11(mg.settings), mg.entries))), mg.entries);
          L.setPersonMerges(state.settings.peopleMerges);
          L.setDayCutoff(state.settings.dayCutoffHour);
          audit("restore-merge", null, null, { count: st.added, note: st.updated + " updated", date: L.todayISO() });
          saveStore();
          render();
          closeSettings();
          toast(S("இணைக்கப்பட்டது", "Merged") + ": +" + st.added + " " + S("புதியவை", "new") + ", " + st.updated + " " + S("புதுப்பிப்பு", "updated"));
        } },
        { html: H("எல்லாவற்றையும் மாற்று… (ஆபத்து)", "Replace everything… (danger)"), cls: "danger", fn: () => {
          closeDlg(false);
          confirmReplace(data);
          return false;
        } },
        { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true }
      ], { stack: true });
    };
    reader.readAsText(file);
  }
  function confirmReplace(data) {
    if (gated("restore", {}, () => confirmReplace(data), "restore")) return;
    const body = `<div class="modal-q">${H("இந்த போனில் உள்ள எல்லாவற்றையும் அழித்து இந்தக் காப்பை மட்டும் வைக்கவா?", "Erase everything on this phone and keep only this backup?")}</div>
      <div class="modal-warn">${H("இது இந்த போனின் தற்போதைய பதிவுகளை முழுவதும் மாற்றும். முதலில் ஒரு பாதுகாப்புக் காப்பு சேமிக்கப்படும்.", "This replaces all current entries. A safety backup is saved first (you can undo from Settings).")}</div>`;
    openDlg(body, [
      { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true },
      { html: H("ஆம், மாற்று", "Yes, replace"), cls: "danger", fn: () => {
        takeSafetyCopy();
        const kept = state.snapshotKept;
        replaceAllWith(data, state.settings.pin);
        audit("restore-replace", null, null, { count: data.entries.length, date: L.todayISO() });
        saveStore();
        closeSettings();
        toast(kept ? S("காப்பு மீட்கப்பட்டது", "Backup restored") : S("மீட்கப்பட்டது (போனில் Undo சேமிக்க இடம் இல்லை — பதிவிறக்கிய கோப்பை வைத்திருக்கவும்)", "Restored (no space for phone Undo copy — keep the downloaded file)"), kept ? undefined : { ms: 6000 });
      } }
    ]);
  }
  function undoRestore() {
    let snap = null;
    try { snap = JSON.parse(localStorage.getItem(SNAP_KEY) || "null"); } catch (e) { snap = null; }
    if (!snap || !snap.payload) { toast(S("திரும்பப் பெற எதுவும் இல்லை", "Nothing to undo")); return; }
    withPin("restore", {}, () => {
      openDlg(`<div class="modal-q">${H("கடைசி மீட்புக்கு முந்தைய நிலைக்குத் திரும்பவா?", "Go back to how the phone was before the last restore?")}</div><div class="help">${esc(fmtDateTime(snap.at))}</div>`, [
        { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true },
        { html: H("ஆம், திரும்பு", "Yes, go back"), cls: "ok", fn: () => {
          replaceAllWith({ entries: snap.payload.entries, settings: snap.payload.settings }, state.settings.pin);
          try { localStorage.removeItem(SNAP_KEY); } catch (e) { /* ignore */ }
          closeSettings();
          toast(S("திரும்பப் பெறப்பட்டது", "Restore undone"));
        } }
      ]);
    }, "restore");
  }
  // ---- v13: Help / user manual (content + guided demo live in help-core.js, loaded only when opened) ----
  function loadHelp(cb) {
    if (window.KadaiHelp) { cb(); return; }
    const sc = document.createElement("script");
    sc.src = "help-core.js?v=" + encodeURIComponent(window.KADAI_BUILD || "");
    sc.onload = cb;
    sc.onerror = () => toast(S("உதவி கோப்பு திறக்கவில்லை — ஒருமுறை இணையம் வேண்டும்", "Help could not open — connect to the internet once"));
    document.head.appendChild(sc);
  }
  function openHelp() {
    loadHelp(() => {
      const h = document.getElementById("help");
      h.hidden = false;
      window.KadaiHelp.mount(h, { lang: curLang(), mode: "app", onClose: closeHelp });
    });
  }
  function closeHelp() {
    const h = document.getElementById("help");
    try { if (window.KadaiHelp) window.KadaiHelp.unmount(h); } catch (e) { /* ignore */ }
    h.hidden = true;
    h.innerHTML = "";
  }
  /* ---------- v14: item pictures in the entry form / menu editor, theme ---------- */
  function paintItemIco() {
    const el = document.getElementById("fldItemIco");
    const inp = document.getElementById("fldItem");
    if (!el || !inp) return;
    const type = state.form && state.form.type;
    el.innerHTML = foodIcon(inp.value, "", type === "expense" ? "expense" : "income");
  }
  const ACCENT_NAMES = {
    mono: ["கருப்பு-வெள்ளை", "Black & White"], saffron: ["குங்குமம்", "Saffron"], green: ["பச்சை", "Green"], blue: ["நீலம்", "Blue"], purple: ["ஊதா", "Purple"], teal: ["மயில் நீலம்", "Teal"]
  };
  function syncTheme() {
    const T = window.KadaiTheme;
    if (!T) return;
    const p = T.read();
    const r = T.resolve(p.mode);
    const bt = document.getElementById("btnTheme");
    if (bt) {
      bt.textContent = r === "dark" ? "☀️" : "🌙";
      const lab = r === "dark" ? S("வெளிச்ச தீமுக்கு மாற்று", "Switch to light theme") : S("இருட்டு தீமுக்கு மாற்று", "Switch to dark theme");
      bt.setAttribute("aria-label", lab);
      bt.title = lab;
    }
    document.querySelectorAll("[data-theme-mode]").forEach((b) => {
      const on = b.getAttribute("data-theme-mode") === p.mode;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("[data-accent]").forEach((b) => {
      const on = b.getAttribute("data-accent") === p.accent;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      const nm = ACCENT_NAMES[b.getAttribute("data-accent")];
      if (nm) b.setAttribute("aria-label", S(nm[0], nm[1]));
    });
  }
  function bindTheme() {
    const T = window.KadaiTheme;
    if (!T) { const b = document.getElementById("btnTheme"); if (b) b.hidden = true; return; }
    document.getElementById("btnTheme").addEventListener("click", () => {
      const p = T.read();
      T.set({ mode: T.resolve(p.mode) === "dark" ? "light" : "dark", accent: p.accent });
      syncTheme();
    });
    document.getElementById("themeModes").addEventListener("click", (e) => {
      const b = e.target.closest("[data-theme-mode]");
      if (!b) return;
      T.set({ mode: b.getAttribute("data-theme-mode"), accent: T.read().accent });
      syncTheme();
    });
    document.getElementById("themeSwatches").addEventListener("click", (e) => {
      const b = e.target.closest("[data-accent]");
      if (!b) return;
      T.set({ mode: T.read().mode, accent: b.getAttribute("data-accent") });
      syncTheme();
    });
    window.addEventListener("kadai-theme", syncTheme);
    const fi = document.getElementById("fldItem");
    if (fi) fi.addEventListener("input", paintItemIco);
    document.getElementById("menuEditor").addEventListener("input", (e) => {
      const row = e.target.closest(".menu-edit");
      if (!row) return;
      const g = (k) => { const i = row.querySelector('[data-k="' + k + '"]'); return i ? i.value : ""; };
      const ic = row.querySelector(".me-ico");
      if (ic) ic.innerHTML = foodIcon(g("nameTa"), g("nameEn"), "income");
    });
    syncTheme();
  }
  function bindHelp() {
    document.getElementById("btnHelp").addEventListener("click", openHelp);
    document.getElementById("btnHelpSet").addEventListener("click", openHelp);
  }
  /* ---------- v15: unknown item → ask Varavu / Selavu (remembered per item word) ---------- */
  let kindSeq = 0;
  function queueKinds(list, date, raw) {
    (list || []).forEach((p) => state.pendingKinds.push({ id: "k" + (++kindSeq), parsed: p, date, raw }));
    renderKindCard();
    const c = document.getElementById("kindCard");
    if (c && !c.hidden && c.scrollIntoView) setTimeout(() => { try { c.scrollIntoView({ block: "nearest" }); } catch (e) { /* ignore */ } }, 50);
  }
  function kindRowHtml(r) {
    const p = r.parsed;
    const qty = p.qty != null && p.qty !== "" ? ` <span class="kind-q">× ${escapeHtml(String(p.qty))}${p.unit && p.unit !== "எண்ணிக்கை" ? " " + escapeHtml(unitName(p.unit)) : ""}</span>` : "";
    const note = p.longItem && p.note ? `<div class="kind-note">${escapeHtml(L.clipText(p.note, 60))}</div>` : "";
    return `<div class="kind-row" data-kid="${escapeHtml(r.id)}">
      <div class="kind-it"><strong>${escapeHtml(L.clipText(p.item, 30))}</strong>${qty} <span class="kind-amt">${formatMoney(p.amount)}</span></div>${note}
      <div class="kind-btns">
        <button type="button" class="ok" data-kind="income" data-kid="${escapeHtml(r.id)}">${H("வரவு", "Income")}</button>
        <button type="button" class="danger" data-kind="expense" data-kid="${escapeHtml(r.id)}">${H("செலவு", "Expense")}</button>
        <button type="button" class="ghost kind-skip" data-kskip="${escapeHtml(r.id)}" aria-label="${escapeHtml(S("சேமிக்காதே", "Do not save"))}">✕</button>
      </div>
    </div>`;
  }
  function renderKindCard() {
    const card = document.getElementById("kindCard");
    if (!card) return;
    const rows = state.pendingKinds || [];
    card.hidden = !rows.length;
    if (!rows.length) { document.getElementById("kindRows").innerHTML = ""; return; }
    document.getElementById("kindRows").innerHTML = rows.map(kindRowHtml).join("");
    // v17: "Remember this item" only for short item names — never for a spoken sentence
    const anyShort = rows.some((r) => !r.parsed.longItem && !L.isSentenceItem(r.parsed.item));
    const lab = document.getElementById("kindRemLabel");
    const cb = document.getElementById("kindRemember");
    if (lab) lab.hidden = !anyShort;
    if (cb) { if (!anyShort) cb.checked = false; else if (state._kindNoRem) cb.checked = true; }
    state._kindNoRem = !anyShort;
  }
  function answerKind(id, kind) {
    const idx = state.pendingKinds.findIndex((r) => r.id === id);
    if (idx < 0) return;
    const row = state.pendingKinds[idx];
    const remember = document.getElementById("kindRemember").checked && !row.parsed.longItem && !L.isSentenceItem(row.parsed.item);
    const word = L.itemWordKey(row.parsed.item);
    let batch = [row];
    if (remember) {
      state.settings.itemKinds = L.setItemKind(state.settings.itemKinds, row.parsed.item, kind);
      batch = state.pendingKinds.filter((r) => r.id === id || L.itemWordKey(r.parsed.item) === word);
    }
    const left = state.pendingKinds.filter((r) => batch.indexOf(r) === -1);
    const led = ledger();
    const ids = [];
    const saved = [];
    let last = null;
    for (const b of batch) {
      const res = led.add(L.parsedToEntry(L.applyKind(b.parsed, kind), b.date));
      if (res.ok) { ids.push(res.entry.id); saved.push(res.entry); last = res; }
    }
    state.pendingKinds = left;
    if (last) {
      state.entries = last.entries;
      state.undoEntry = null;
      state.undoAction = { kind: "removeMany", ids: ids.slice(), wageIds: [] };
      state.lastSavedIds = ids.slice();
    }
    saveStore();
    render();
    if (!saved.length) { toast(S("பதிவைச் சேமிக்க முடியவில்லை.", "Could not save this entry.")); return; }
    buzz();
    let html = H("சேமிச்சாச்சு ✓", "Saved ✓").replace(/✓/g, saved.length > 1 ? "✓ (" + saved.length + ")" : "✓");
    html += saved.map((e) => '<span class="t-line">' + escapeHtml(entryLine(e)) + "</span>").join("");
    if (remember) html += '<span class="t-line">' + escapeHtml("🧠 " + L.clipText(row.parsed.item, 24) + " = " + (kind === "income" ? S("வரவு", "Income") : S("செலவு", "Expense")) + " — " + S("அடுத்த முறை கேட்காது", "will not ask again")) + "</span>";
    toast(html, { html: true, undo: true, edit: true, ms: UNDO_MS });
  }
  function skipKind(id) {
    state.pendingKinds = state.pendingKinds.filter((r) => r.id !== id);
    renderKindCard();
    toast(S("சேமிக்கவில்லை", "Not saved"));
  }
  function renderKindMem() {
    const box = document.getElementById("kindMemList");
    if (!box) return;
    const mem = L.normalizeItemKinds(state.settings.itemKinds);
    const keys = Object.keys(mem).sort();
    if (!keys.length) { box.innerHTML = "<p class='help'>" + H("இன்னும் எதுவும் இல்லை.", "Nothing remembered yet.") + "</p>"; return; }
    box.innerHTML = keys.map((k) => `<div class="kmem"><span><strong>${escapeHtml(mem[k].word)}</strong> → ${escapeHtml(mem[k].kind === "income" ? S("வரவு", "Income") : S("செலவு", "Expense"))}</span>
      <button type="button" class="ghost" data-kforget="${escapeHtml(k)}">${H("மறந்துவிடு", "Forget")}</button></div>`).join("");
  }


  /* ---------- v16: voice review — what was heard, one editable line per entry, one Save All ---------- */
  let vrSeq = 0;
  function openVoiceReview(ready, pending, result, raw, opts) {
    state.voiceReview = {
      raw,
      result,
      opts: Object.assign({}, opts, { reviewed: true }),
      pending: pending || [],
      rows: ready.map((p) => {
        const hasName = !!p.customerName || (p.uncertain && p.uncertain.customer);
        const text0 = hasName ? p.customerName || "" : (p.itemEn && curLang() === "en" ? p.itemEn : itemName(p.item));
        const pay = L.voiceNeedsConfirm([p]);
        return { id: "v" + (++vrSeq), parsed: p, type: p.type === "income" ? "income" : "expense", amount: Math.abs(Number(p.amount) || 0), isName: hasName, text0, text: text0, removed: false, okBig: false, pay, kind: L.payKindOf(p), kind0: L.payKindOf(p) };
      })
    };
    if (state.voiceReview.pending.length) queueKinds(state.voiceReview.pending, state.date, raw);
    renderVoiceReview();
    const c = document.getElementById("voiceReview");
    if (c && c.scrollIntoView) setTimeout(() => { try { c.scrollIntoView({ block: "nearest" }); } catch (e) { /* ignore */ } }, 50);
  }
  function vrIsBig(r) { return !r.removed && r.amount > L.VOICE_CONFIRM_ABOVE && !r.okBig; }
  function vrRowHtml(r) {
    const inc = r.type === "income";
    const amtWarn = r.amount > L.VOICE_CONFIRM_ABOVE;
    const unclear = r.isName && !String(r.text || "").trim();
    const payUi = r.pay && r.kind !== "owe";
    return `<div class="vr-row${amtWarn && !r.okBig ? " big" : ""}${unclear ? " unclear" : ""}${r.pay ? " pay" : ""}" data-vid="${escapeHtml(r.id)}">
      ${r.pay ? `<div class="vr-sum" data-vsum="${escapeHtml(r.id)}">${vrSumHtml(r)}</div>` : ""}
      ${payUi ? vrKindsHtml(r) : ""}
      ${r.parsed && r.parsed.ledgerKind === "owe" ? `<span class="vr-type exp" style="display:grid;place-items:center">${H("நான் கொடுக்கணும்", "I owe")}</span>` : ""}
      <button type="button" ${(r.parsed && r.parsed.ledgerKind === "owe") || payUi ? "hidden " : ""}class="vr-type ${inc ? "inc" : "exp"}" data-vtype="${escapeHtml(r.id)}" aria-label="${escapeHtml(S("வரவு / செலவு மாற்று", "Switch income / expense"))}">${inc ? H("＋ வரவு", "Income") : H("− செலவு", "Expense")}</button>
      <input class="vr-amt" type="number" inputmode="decimal" min="0" step="any" value="${escapeHtml(String(r.amount))}" data-vamt="${escapeHtml(r.id)}" aria-label="${escapeHtml(S("தொகை", "Amount"))}">
      <input class="vr-name" type="text" value="${escapeHtml(r.text)}" data-vname="${escapeHtml(r.id)}" placeholder="${escapeHtml(r.isName ? S("யாருக்கு?", "Who?") : S("பொருள்", "Item"))}" aria-label="${escapeHtml(r.isName ? S("பெயர்", "Name") : S("பொருள்", "Item"))}">
      <button type="button" class="vr-del" data-vdel="${escapeHtml(r.id)}" aria-label="${escapeHtml(S("நீக்கு", "Remove"))}">✕</button>
      <div class="vr-bigmsg" data-vbig="${escapeHtml(r.id)}"${amtWarn && !r.okBig ? "" : " hidden"}><span class="vr-bigq">⚠ ${escapeHtml(formatMoney(r.amount))} ${H("சரியா?", "Correct?")}</span> <button type="button" class="ok" data-vbigok="${escapeHtml(r.id)}">${H("ஆம், சரி", "Yes, correct")}</button></div>
      ${unclear ? `<div class="vr-note">${H("❓ யாருக்கு என்று தெரியவில்லை — பெயரைப் போடலாம் அல்லது அப்படியே விடலாம்", "❓ Not sure who this is — type a name or leave it blank")}</div>` : ""}
    </div>`;
  }
  /* v19: payment confirm — "Murugan · ₹500 · செலவு" plus the kind chips (செலவு / கடன் கொடுத்தேன் / வாங்கினேன் / வரவு) */
  const VR_KINDS = [
    ["exp", "செலவு", "Expense"],
    ["gave", "கடன் கொடுத்தேன்", "Gave credit"],
    ["got", "வாங்கினேன்", "Got money"],
    ["inc", "வரவு", "Income"]
  ];
  function vrKindLabel(k) {
    if (k === "credit") return P("கடனில் விற்றது", "Sold on credit");
    if (k === "owe") return P("நான் கொடுக்கணும்", "I owe");
    const f = VR_KINDS.find((x) => x[0] === k);
    return f ? P(f[1], f[2]) : "";
  }
  /** v19.4.1: the review line on screen — the name as said, ₹, and the kind with its English line. */
  function vrSumHtml(r) {
    const who = String(r.text || "").trim() || (r.isName ? "?" : "");
    const f = r.kind === "credit" ? ["credit", "கடனில் விற்றது", "Sold on credit"] : r.kind === "owe" ? ["owe", "நான் கொடுக்கணும்", "I owe"] : VR_KINDS.find((x) => x[0] === r.kind);
    return [who ? '<span data-user>' + escapeHtml(who) + "</span>" : "", escapeHtml(formatMoney(r.amount)), f ? TL(f[1], f[2]) : ""].filter(Boolean).join(" · ");
  }
  function vrKindsHtml(r) {
    const list = VR_KINDS.slice();
    if (r.kind0 === "credit") list.push(["credit", "கடனில் விற்றது", "Sold on credit"]);
    return `<div class="vr-kinds" role="group" aria-label="${escapeHtml(S("வகை", "Type"))}">` + list.map((k) =>
      `<button type="button" class="${r.kind === k[0] ? "on" : ""}" data-vkind="${escapeHtml(r.id)}:${k[0]}" aria-pressed="${r.kind === k[0] ? "true" : "false"}">${H(k[1], k[2])}</button>`).join("") + "</div>";
  }
  function vrSyncSum(r) { const el = document.querySelector('[data-vsum="' + r.id + '"]'); if (el) el.innerHTML = vrSumHtml(r); }
  function renderVoiceReview() {
    const card = document.getElementById("voiceReview");
    if (!card) return;
    const v = state.voiceReview;
    card.hidden = !v;
    if (!v) { document.getElementById("vrRows").innerHTML = ""; return; }
    document.getElementById("vrHeard").textContent = v.raw;
    document.getElementById("vrRows").innerHTML = v.rows.filter((r) => !r.removed).map(vrRowHtml).join("");
    syncVoiceReviewActions();
  }
  function syncVoiceReviewActions() {
    const v = state.voiceReview;
    if (!v) return;
    const live = v.rows.filter((r) => !r.removed);
    const btn = document.getElementById("vrSaveAll");
    const blocked = live.some(vrIsBig);
    const bad = live.some((r) => !(r.amount > 0));
    const noName = live.some((r) => r.pay && r.kind === "credit" && r.kind !== r.kind0 && !String(r.text || "").trim());
    btn.disabled = !live.length || blocked || bad || noName;
    const hint = document.getElementById("vrHint");
    hint.hidden = !(blocked || bad || noName);
    hint.innerHTML = blocked ? H("பெரிய தொகையை முதலில் உறுதி செய்யுங்கள்", "Confirm the large amount first") : bad ? H("தொகையைச் சரிபாருங்கள்", "Check the amount") : noName ? H("கடனுக்கு பெயர் வேண்டும்", "Credit needs a name") : "";
    const n = live.length;
    document.getElementById("vrSaveLabel").innerHTML = H("அனைத்தையும் சேமி", "Save all") + " (" + n + ")";
  }
  function closeVoiceReview(toastMsg) {
    state.voiceReview = null;
    renderVoiceReview();
    if (toastMsg) toast(toastMsg);
  }
  function saveVoiceReview() {
    const v = state.voiceReview;
    if (!v) return;
    const live = v.rows.filter((r) => !r.removed);
    if (!live.length || live.some(vrIsBig) || live.some((r) => !(r.amount > 0)) || document.getElementById("vrSaveAll").disabled) { syncVoiceReviewActions(); return; }
    const list = live.map((r) => {
      if (r.pay && r.kind !== r.kind0) {
        // v19: the person picked another kind on the confirm card
        const q = L.applyPayKind(r.parsed, r.kind);
        if (Math.abs(Number(q.amount) || 0) !== r.amount) { q.amount = r.amount; if (q.qty != null && Number(q.qty) > 0) q.unitPrice = L.roundMoney(r.amount / Number(q.qty)); q.calc = ""; }
        const t = String(r.text || "").trim();
        if (r.isName || r.kind === "gave" || r.kind === "got" || r.kind === "credit") { q.customerName = t; if (t && q.uncertain && q.uncertain.customer) { q.uncertain = Object.assign({}, q.uncertain); delete q.uncertain.customer; q.uncertaintyReasons = (q.uncertaintyReasons || []).filter((x) => x !== "person-unclear"); q.needsCheck = q.uncertaintyReasons.length > 0; q.note = ""; } }
        else if (t && t !== r.text0) { q.item = t; q.itemEn = ""; }
        return q;
      }
      const p = Object.assign({}, r.parsed);
      const flipped = r.type !== (p.type === "income" ? "income" : "expense");
      p.type = r.type;
      p.direction = r.type;
      if (flipped) {
        if (p.category === "paid-to") p.category = "received-from";
        else if (p.category === "received-from") p.category = "paid-to";
        else if (p.category === "wage") { p.category = ""; p.wageKind = ""; p.staffHint = false; }
        if (p.item === "கொடுத்தது") { p.item = "பெற்றது"; p.itemEn = "Received from"; }
        else if (p.item === "பெற்றது") { p.item = "கொடுத்தது"; p.itemEn = "Paid to"; }
        else if (p.item === "வரவு" || p.item === "செலவு") { p.item = r.type === "income" ? "வரவு" : "செலவு"; p.itemEn = r.type === "income" ? "Income" : "Expense"; }
      }
      if (Math.abs(Number(p.amount) || 0) !== r.amount) {
        p.amount = r.amount;
        if (p.qty != null && Number(p.qty) > 0) p.unitPrice = L.roundMoney(r.amount / Number(p.qty));
        p.calc = "";
      }
      const txt = String(r.text || "").trim();
      if (r.isName) {
        p.customerName = txt;
        if (txt && p.uncertain && p.uncertain.customer) {
          p.uncertain = Object.assign({}, p.uncertain);
          delete p.uncertain.customer;
          p.uncertaintyReasons = (p.uncertaintyReasons || []).filter((x) => x !== "person-unclear");
          p.needsCheck = (p.uncertaintyReasons || []).length > 0;
          p.note = "";
        }
      } else if (txt && txt !== r.text0) {
        p.item = txt;
        p.itemEn = "";
      }
      return p;
    });
    const pending = []; // already queued when the review opened
    const result = v.result;
    const raw = v.raw;
    const opts = v.opts;
    state.voiceReview = null;
    renderVoiceReview();
    commitParsed(list, pending, result, raw, opts);
  }
  function bindV16() {
    const card = document.getElementById("voiceReview");
    if (!card) return;
    card.addEventListener("click", (e) => {
      const v = state.voiceReview;
      if (!v) return;
      const row = (id) => v.rows.find((r) => r.id === id);
      const kb = e.target.closest("[data-vkind]");
      if (kb) {
        const [rid, k] = kb.getAttribute("data-vkind").split(":");
        const r = row(rid);
        if (r) { r.kind = k; r.type = (k === "exp" || k === "gave") ? "expense" : "income"; if ((k === "gave" || k === "got") && !r.isName) { r.isName = true; r.text = r.parsed && r.parsed.customerName ? r.parsed.customerName : ""; } renderVoiceReview(); }
        return;
      }
      const t = e.target.closest("[data-vtype]");
      if (t) { const r = row(t.getAttribute("data-vtype")); if (r) { r.type = r.type === "income" ? "expense" : "income"; renderVoiceReview(); } return; }
      const d = e.target.closest("[data-vdel]");
      if (d) { const r = row(d.getAttribute("data-vdel")); if (r) { r.removed = true; if (!v.rows.some((x) => !x.removed)) closeVoiceReview(S("சேமிக்கவில்லை", "Not saved")); else renderVoiceReview(); } return; }
      const ok = e.target.closest("[data-vbigok]");
      if (ok) { const r = row(ok.getAttribute("data-vbigok")); if (r) { r.okBig = true; renderVoiceReview(); } }
    });
    card.addEventListener("input", (e) => {
      const v = state.voiceReview;
      if (!v) return;
      const row = (id) => v.rows.find((r) => r.id === id);
      const a = e.target.closest("[data-vamt]");
      if (a) {
        const r = row(a.getAttribute("data-vamt"));
        if (!r) return;
        const n = Number(String(a.value).replace(/,/g, ""));
        r.amount = Number.isFinite(n) ? Math.abs(n) : 0;
        r.okBig = false;
        const rowEl = a.closest(".vr-row");
        const big = r.amount > L.VOICE_CONFIRM_ABOVE;
        if (rowEl) {
          rowEl.classList.toggle("big", big);
          const msg = rowEl.querySelector("[data-vbig]");
          if (msg) { msg.hidden = !big; const q = msg.querySelector(".vr-bigq"); if (q) q.innerHTML = "⚠ " + escapeHtml(formatMoney(r.amount)) + " " + H("சரியா?", "Correct?"); }
        }
        vrSyncSum(r);
        syncVoiceReviewActions();
        return;
      }
      const nm = e.target.closest("[data-vname]");
      if (nm) { const r = row(nm.getAttribute("data-vname")); if (r) { r.text = nm.value; const rowEl = nm.closest(".vr-row"); if (rowEl) rowEl.classList.toggle("unclear", r.isName && !String(r.text).trim()); vrSyncSum(r); syncVoiceReviewActions(); } }
    });
    document.getElementById("vrSaveAll").addEventListener("click", saveVoiceReview);
    const cancel = () => closeVoiceReview(S("சேமிக்கவில்லை", "Not saved"));
    document.getElementById("vrCancel").addEventListener("click", cancel);
    document.getElementById("vrClose").addEventListener("click", cancel);
  }

  /* ---------- v15: people — same person in many spellings; merge by hand (PIN), unmerge ---------- */
  function personOptionLabel(p) {
    const also = (p.names || []).filter((n) => n !== p.name);
    return p.name + (also.length ? " (" + also.join(" / ") + ")" : "") + (p.staff ? " 👷" : "") + (p.owed > 0 ? " · " + formatMoney(p.owed) : "");
  }
  function renderPeopleSettings() {
    const people = L.peopleIndex(state.entries, state.settings);
    const opts = people.map((p) => '<option value="' + escapeHtml(p.key) + '">' + escapeHtml(personOptionLabel(p)) + "</option>").join("");
    const ph = '<option value="">' + escapeHtml(S("— தேர்வு செய் —", "— choose —")) + "</option>";
    const a = document.getElementById("mergeKeep");
    const b = document.getElementById("mergeInto");
    if (a && b) {
      const va = a.value, vb = b.value;
      a.innerHTML = ph + opts;
      b.innerHTML = ph + opts;
      if (people.some((p) => p.key === va)) a.value = va;
      if (people.some((p) => p.key === vb)) b.value = vb;
    }
    const byKey = new Map(people.map((p) => [p.key, p]));
    const sug = L.suggestMerges(state.entries, state.settings, 6);
    const sbox = document.getElementById("peopleSuggest");
    if (sbox) {
      sbox.innerHTML = sug.length
        ? "<p class='help'><strong>" + escapeHtml(S("இவர்கள் ஒரே ஆளா?", "Are these the same person?")) + "</strong></p>" + sug.map((x) => `<div class="sug-row"><span>👤 ${escapeHtml(x.a.name)} <b>=</b> ${escapeHtml(x.b.name)}</span>
          <span class="sug-btns"><button type="button" class="ok" data-sugmerge="${escapeHtml(x.id)}" data-ka="${escapeHtml(x.a.key)}" data-kb="${escapeHtml(x.b.key)}">${H("ஆம், இணை", "Yes, merge")}</button><button type="button" class="ghost" data-sugno="${escapeHtml(x.id)}">${H("இல்லை", "Not same")}</button></span></div>`).join("")
        : "";
    }
    const mbox = document.getElementById("mergeList");
    if (mbox) {
      const ms = L.normalizePeopleMerges(state.settings.peopleMerges);
      mbox.innerHTML = ms.length
        ? "<p class='help'><strong>" + escapeHtml(S("இணைக்கப்பட்டவர்கள்", "Merged people")) + "</strong></p>" + ms.map((m) => `<div class="sug-row"><span>🔗 ${escapeHtml(m.intoName)} <b>←</b> ${escapeHtml(m.fromName)}</span>
          <button type="button" class="ghost" data-unmerge="${escapeHtml(m.id)}">${H("பிரி", "Unmerge")}</button></div>`).join("")
        : "<p class='help'>" + H("இன்னும் யாரையும் இணைக்கவில்லை.", "No one merged by hand yet.") + "</p>";
    }
    renderKindMem();
    state._peopleByKey = byKey;
  }
  function personByKey(k) { return (state._peopleByKey && state._peopleByKey.get(k)) || null; }
  function confirmMergePeople(keyKeep, keyGone) {
    const A = personByKey(keyKeep);
    const B = personByKey(keyGone);
    if (!A || !B) { toast(S("இரண்டு பேரைத் தேர்வு செய்யவும்", "Choose two people")); return; }
    if (A.key === B.key) { toast(S("இருவரும் ஏற்கெனவே ஒரே நபர்", "These are already the same person")); return; }
    const body = `<div class="modal-q">${H("இவர்கள் ஒரே நபரா?", "Are these the same person?")}</div>
      <div class="dlg-stat"><span>👤 <strong>${esc(A.name)}</strong></span><span>${A.owed > 0 ? esc(formatMoney(A.owed)) : ""}</span></div>
      <div class="dlg-stat"><span>👤 <strong>${esc(B.name)}</strong></span><span>${B.owed > 0 ? esc(formatMoney(B.owed)) : ""}</span></div>
      <div class="merge-note">${H("இணைத்தால் கடன், கூலி, பதிவுகள் எல்லாம் மேலே உள்ள முதல் பெயரில் ஒன்றாகக் காட்டப்படும். எதுவும் அழியாது — எப்போது வேண்டுமானாலும் பிரிக்கலாம்.", "After merging, credit, wages and entries show together under the first name above. Nothing is deleted — you can unmerge any time.")}</div>`;
    openDlg(body, [
      { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true },
      { html: H("இணை", "Merge"), cls: "ok", fn: () => { doMergePeople(A.name, B.name); } }
    ]);
  }
  function doMergePeople(nameKeep, nameGone) {
    if (gated("merge-people", {}, () => doMergePeople(nameKeep, nameGone), "merge-people")) return;
    const res = L.mergePeople(state.settings.peopleMerges, nameKeep, nameGone);
    if (!res.ok) { toast(S("இணைக்க முடியவில்லை", "Could not merge")); return; }
    state.settings.peopleMerges = res.merges;
    L.setPersonMerges(res.merges);
    audit("merge-people", null, null, { note: nameKeep + " ← " + nameGone, date: L.todayISO() });
    saveStore();
    render();
    renderPeopleSettings();
    toast("🔗 " + nameKeep + " ← " + nameGone + " — " + S("இணைக்கப்பட்டது", "merged"));
  }
  function doUnmerge(id) {
    if (gated("merge-people", {}, () => doUnmerge(id), "merge-people")) return;
    const res = L.unmergePeople(state.settings.peopleMerges, id);
    if (!res.ok) return;
    state.settings.peopleMerges = res.merges;
    L.setPersonMerges(res.merges);
    audit("unmerge-people", null, null, { note: res.merge.intoName + " ↛ " + res.merge.fromName, date: L.todayISO() });
    saveStore();
    render();
    renderPeopleSettings();
    toast(res.merge.fromName + " — " + S("பிரிக்கப்பட்டது", "unmerged"));
  }
  function bindV15() {
    const card = document.getElementById("kindCard");
    card.addEventListener("click", (e) => {
      const k = e.target.closest("[data-kind]");
      if (k) { answerKind(k.getAttribute("data-kid"), k.getAttribute("data-kind")); return; }
      const sk = e.target.closest("[data-kskip]");
      if (sk) skipKind(sk.getAttribute("data-kskip"));
    });
    document.getElementById("kindClose").addEventListener("click", () => {
      if (state.pendingKinds.length) toast(S("சேமிக்கவில்லை", "Not saved"));
      state.pendingKinds = [];
      renderKindCard();
    });
    document.getElementById("btnMergePeople").addEventListener("click", () => confirmMergePeople(document.getElementById("mergeKeep").value, document.getElementById("mergeInto").value));
    document.getElementById("peopleSuggest").addEventListener("click", (e) => {
      const m = e.target.closest("[data-sugmerge]");
      if (m) { confirmMergePeople(m.getAttribute("data-ka"), m.getAttribute("data-kb")); return; }
      const n = e.target.closest("[data-sugno]");
      if (n) {
        const parts = n.getAttribute("data-sugno").split("|");
        state.settings.peopleNotSame = L.markNotSame(state.settings, parts[0], parts[1]);
        saveStore();
        renderPeopleSettings();
      }
    });
    document.getElementById("mergeList").addEventListener("click", (e) => {
      const u = e.target.closest("[data-unmerge]");
      if (u) doUnmerge(u.getAttribute("data-unmerge"));
    });
    document.getElementById("kindMemList").addEventListener("click", (e) => {
      const f = e.target.closest("[data-kforget]");
      if (!f) return;
      state.settings.itemKinds = L.forgetItemKind(state.settings.itemKinds, f.getAttribute("data-kforget"));
      saveStore();
      renderKindMem();
    });
  }

  /* =====================================================================
   * v17: people ledger (GPay style) · 2-way kadan · reminders on Today
   * ===================================================================== */
  const AV_COLORS = ["#5A3822", "#1F4D2E", "#1E3A6B", "#6B1D2A", "#6B4F00", "#4B2C6B", "#0F5A5A", "#8A3A00"];
  function avColor(key) { let h = 0; for (const c of String(key || "")) h = (h * 31 + c.codePointAt(0)) >>> 0; return AV_COLORS[h % AV_COLORS.length]; }
  function avHtml(name, key) { const ch = (Array.from(String(name || "?").trim())[0] || "?").toUpperCase(); return '<span class="av" data-user aria-hidden="true" style="background:' + avColor(key || name) + '">' + escapeHtml(ch) + "</span>"; }
  function fmtDMY(iso) { const p = String(iso || "").split("-"); return p.length === 3 ? p[2] + "-" + p[1] + "-" + p[0] : String(iso || ""); }
  function peopleList() { return L.personBalances(state.entries, state.settings); }
  function dayHeading(iso) {
    const today = L.todayISO();
    if (iso === today) return S("இன்று", "Today");
    if (iso === L.addDaysISO(today, -1)) return S("நேற்று", "Yesterday");
    return formatDateTa(iso);
  }
  function modeBadge(mode) {
    const label = mode === "upi" ? "UPI" : mode === "credit" ? TL("கடன்", "Credit") : mode === "owe" ? TL("கொடுக்கணும்", "To pay") : TL("ரொக்கம்", "Cash");
    return '<span class="mode-badge ' + escapeHtml(mode) + '">' + label + "</span>";
  }
  function txKindLabel(t) {
    if (t.kind === "credit") return P("கடன் விற்பனை", "Credit sale");
    if (t.kind === "paid-to") return P("கொடுத்தது", "Gave");
    if (t.kind === "received-from") return P("வந்தது", "Got");
    if (t.kind === "kadan-pay") return P("கடன் வசூல்", "Payment received");
    if (t.kind === "owe-exp") return P("கடனில் வாங்கியது", "Bought on credit");
    return P("நான் கொடுக்கணும்", "I owe");
  }
  /** v19.4.1: the same words with the small English line (for screens; txKindLabel stays plain text for shares). */
  function txKindHtml(t) {
    if (t.kind === "credit") return TL("கடன் விற்பனை", "Credit sale");
    if (t.kind === "paid-to") return TL("கொடுத்தது", "Gave");
    if (t.kind === "received-from") return TL("வந்தது", "Got");
    if (t.kind === "kadan-pay") return TL("கடன் வசூல்", "Payment received");
    if (t.kind === "owe-exp") return TL("கடனில் வாங்கியது", "Bought on credit");
    return TL("நான் கொடுக்கணும்", "I owe");
  }
  function balWordHtml(p) { return p.owedToMe > 0 ? TL("தரணும்", "owes me") : p.iOwe > 0 ? TL("கொடுக்கணும்", "I owe") : TL("தீர்ந்தது", "settled"); }
  function txAmountText(t) { return (t.dir === "gave" ? "−" : "+") + formatMoney(t.amount); }
  function balWord(p) { return p.owedToMe > 0 ? P("தரணும்", "owes me") : p.iOwe > 0 ? P("கொடுக்கணும்", "I owe") : P("தீர்ந்தது", "settled"); }

  function renderTwoWay() {
    const box = document.getElementById("twoWay");
    if (!box) return;
    const people = peopleList();
    const t = L.twoWayTotals(people);
    const f = state.kfilter || "all";
    const v = state.kview || (simpleOn() ? "people" : "book");
    const pill = (id, label, n) => '<button type="button" data-kfilter="' + id + '" class="' + (f === id ? "on" : "") + '" aria-pressed="' + (f === id) + '">' + label + " (" + n + ")</button>";
    const vbtn = (id, ico, label) => '<button type="button" data-kview="' + id + '" class="' + (v === id ? "on" : "") + '" aria-pressed="' + (v === id) + '"><span aria-hidden="true">' + ico + "</span> " + label + "</button>";
    box.innerHTML =
      '<div class="tw-tiles">' +
      '<button type="button" class="tw-tile rec' + (f === "owe-me" ? " sel" : "") + '" data-kfilter="owe-me" id="twRecTile"><span class="tw-lab">' + (simpleOn() ? H("நமக்கு வர வேண்டியது", "They owe me") : H("அவர்கள் தரணும்", "They owe me")) + '</span><span class="tw-amt" id="twRec">' + escapeHtml(formatMoney(t.receivable)) + '</span><span class="tw-sub">' + HN("பேர்", "people", t.receivableCount + " ") + "</span></button>" +
      '<button type="button" class="tw-tile pay' + (t.payable > 0 ? "" : " zero") + (f === "i-owe" ? " sel" : "") + '" data-kfilter="i-owe" id="twPayTile"><span class="tw-lab">' + H("நான் கொடுக்கணும்", "I owe them") + '</span><span class="tw-amt" id="twPay">' + escapeHtml(formatMoney(t.payable)) + '</span><span class="tw-sub">' + HN("பேர்", "people", t.payableCount + " ") + "</span></button>" +
      "</div>" +
      '<div class="tw-views" id="twViews">' + vbtn("book", "📒", H("கடன் புத்தகம்", "Credit book")) + vbtn("people", "👥", H("மக்கள்", "People")) + vbtn("timeline", "🕒", H("பரிவர்த்தனை", "Timeline")) + "</div>" +
      '<div class="tw-pills" id="twPills"' + (v === "book" ? " hidden" : "") + ">" + pill("all", H("எல்லோரும்", "All"), t.all) + pill("owe-me", H("அவர்கள் தரணும்", "They owe me"), t.receivableCount) + pill("i-owe", H("நான் கொடுக்கணும்", "I owe them"), t.payableCount) + "</div>";
    if (state.animCredit) {
      state.animCredit = false;
      const prevR = state.lastTwRec;
      if (prevR != null && prevR !== t.receivable && !reducedMotion() && !navigator.webdriver) {
        const el = document.getElementById("twRec");
        const t0 = performance.now(), DUR = 420;
        const tick = (now) => { const f = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - f, 3); el.textContent = formatMoney(f >= 1 ? t.receivable : prevR + (t.receivable - prevR) * e); if (f < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
        el.classList.add("tick");
      }
    }
    state.lastTwRec = t.receivable;
    const setH = (id, h) => { const el = document.getElementById(id); if (el) el.hidden = h; };
    setH("kadanBookWrap", v !== "book");
    setH("peopleView", v !== "people");
    setH("timelineView", v !== "timeline");
    if (v === "people") renderPeopleView();
    else if (v === "timeline") renderTimelineView();
  }
  function moveButtonsHtml() {
    return '<div class="tw-add">' +
      '<button type="button" data-mv="gave">＋ ' + H("கொடுத்தேன்", "Gave") + "</button>" +
      '<button type="button" data-mv="got">＋ ' + H("வந்தது", "Got") + "</button>" +
      '<button type="button" data-mv="owe">＋ ' + H("கொடுக்கணும்", "I owe") + "</button></div>";
  }
  function renderPeopleView() {
    const box = document.getElementById("peopleView");
    if (!box) return;
    const list = L.filterPeople(peopleList(), state.kfilter || "all");
    const rem = (key) => { const p = list.find((x) => x.key === key); return p ? L.openReminderFor(state.settings.reminders, p.name) : null; };
    let html = moveButtonsHtml();
    if (!list.length) html += '<div class="empty">' + H("இன்னும் யாரும் இல்லை.", "No one here yet.") + "</div>";
    else {
      html += '<div class="pp-list">' + list.map((p) => {
        const r = rem(p.key);
        const cls = p.owedToMe > 0 ? "rec" : p.iOwe > 0 ? "pay" : "ok";
        const last = p.txs[0];
        return '<button type="button" class="pp-row" data-person="' + escapeHtml(p.name) + '">' + avHtml(p.name, p.key) +
          '<span class="pp-main"><strong data-user>' + escapeHtml(p.name) + '</strong><small>' + (last ? escapeHtml(fmtDMY(last.date)) + (simpleOn() ? "" : " · " + HN("பதிவு", "entries", p.count + " ")) : "") + (r ? " · ⏰ " + escapeHtml(fmtDMY(r.due)) : "") + "</small></span>" +
          '<span class="pp-amt ' + cls + '">' + escapeHtml(formatMoney(Math.abs(p.bal))) + "<small>" + balWordHtml(p) + "</small></span></button>";
      }).join("") + "</div>";
    }
    box.innerHTML = html;
  }
  function renderTimelineView() {
    const box = document.getElementById("timelineView");
    if (!box) return;
    const f = state.kfilter || "all";
    const keep = new Set(L.filterPeople(peopleList(), f).map((p) => p.key));
    const all = L.personTimeline(state.entries, state.settings).filter((t) => f === "all" || keep.has(t.key));
    const limit = state.tlLimit || 60;
    const txs = all.slice(0, limit);
    let html = moveButtonsHtml();
    if (!txs.length) html += '<div class="empty">' + H("இன்னும் பரிவர்த்தனை இல்லை.", "No transactions yet.") + "</div>";
    else {
      let day = "";
      html += '<div class="tl-list" id="tlList">';
      for (const t of txs) {
        if (t.date !== day) { day = t.date; html += '<div class="tl-day">' + escapeHtml(dayHeading(day)) + "</div>"; }
        html += '<button type="button" class="tl-row" data-person="' + escapeHtml(t.name) + '" data-tx="' + escapeHtml(t.id) + '">' + avHtml(t.name, t.key) +
          '<span class="tl-main"><strong data-user>' + escapeHtml(t.name) + "</strong><small>" + escapeHtml(t.time) + " · " + txKindHtml(t) + (t.note ? " · " + escapeHtml(L.clipText(t.note, 30)) : "") + "</small>" +
          "<span>" + modeBadge(t.mode) + "</span></span>" +
          '<span class="tl-amt ' + t.dir + '">' + escapeHtml(txAmountText(t)) + "</span></button>";
      }
      html += "</div>";
      if (all.length > limit) html += '<button type="button" class="tl-more" id="tlMore">' + H("மேலும் காட்டு", "Show more") + " (" + (all.length - limit) + ")</button>";
    }
    box.innerHTML = html;
  }

  // ---- one person's GPay-style ledger ----
  function waHref(name, bal, due) {
    const key = L.nameKey(name);
    const phone = (state.settings.peoplePhones || {})[key] || "";
    const text = L.reminderMessage(curLang(), { name, amount: Math.abs(bal), dir: bal < 0 ? "pay" : "receive", shop: shopTitle(), due: due || "" });
    return L.whatsappUrl(phone, text);
  }
  function openPledger(name) {
    state.ledgerName = String(name || "").trim();
    state.ledgerKey = L.nameKey(state.ledgerName);
    renderPledger(true);
  }
  function closePledger() {
    state.ledgerKey = null;
    state.ledgerName = "";
    const el = document.getElementById("pledger");
    if (el) { el.hidden = true; el.innerHTML = ""; }
  }
  function renderPledger(scrollEnd) {
    const el = document.getElementById("pledger");
    if (!el) return;
    if (!state.ledgerKey) { el.hidden = true; return; }
    const oldBody = document.getElementById("plBody");
    const keepTop = oldBody && !el.hidden ? oldBody.scrollTop : null;
    const p = L.personLedger(state.entries, state.settings, state.ledgerName);
    const name = p.name || state.ledgerName;
    const rem = L.openReminderFor(state.settings.reminders, name);
    const cls = p.owedToMe > 0 ? "rec" : p.iOwe > 0 ? "pay" : "ok";
    const label = p.owedToMe > 0 ? H("அவர்கள் தர வேண்டும்", "They owe me") : p.iOwe > 0 ? H("நான் கொடுக்க வேண்டும்", "I owe them") : H("கணக்கு தீர்ந்தது", "All settled");
    const phone = (state.settings.peoplePhones || {})[p.key] || "";
    const href = waHref(name, p.bal, rem && rem.due);
    // chronological, oldest first, with the running balance after each line
    const asc = p.txs.slice().sort((a, b) => String(a.at).localeCompare(String(b.at)) || String(a.id).localeCompare(String(b.id)));
    let run = 0;
    let day = "";
    let list = "";
    for (const t of asc) {
      run = L.roundMoney(run + t.effect);
      if (t.date !== day) { day = t.date; list += '<div class="pl-day">' + escapeHtml(dayHeading(day)) + "</div>"; }
      const runTxt = run > 0 ? HN("தரணும்", "owes me", "", " " + escapeHtml(formatMoney(run))) : run < 0 ? HN("கொடுக்கணும்", "I owe", "", " " + escapeHtml(formatMoney(-run))) : H("தீர்ந்தது", "settled");
      list += '<div class="pl-tx ' + t.dir + '" data-tx="' + escapeHtml(t.id) + '">' +
        '<div class="amt">' + escapeHtml(txAmountText(t)) + "</div>" +
        '<div class="meta">' + modeBadge(t.mode) + "<span>" + escapeHtml(t.time) + " · " + txKindHtml(t) + "</span></div>" +
        (t.note ? '<div class="note">' + escapeHtml(L.clipText(t.note, 80)) + "</div>" : "") +
        '<div class="run">' + runTxt + "</div>" +
        '<button type="button" class="btn-del" data-pldel="' + escapeHtml(t.id) + '" aria-label="' + escapeHtml(S("நீக்கு", "Delete")) + '">🗑️</button></div>';
    }
    if (!asc.length) list = '<div class="empty">' + H("இன்னும் பரிவர்த்தனை இல்லை.", "No transactions yet.") + "</div>";
    el.innerHTML =
      '<div class="pl-head"><button type="button" class="pl-back" id="plBack" aria-label="' + escapeHtml(S("பின்னால்", "Back")) + '">←</button>' + avHtml(name, p.key) +
      '<div class="pl-who"><strong id="plName" data-user>' + escapeHtml(name) + "</strong><small>" + (phone ? escapeHtml("📱 " + phone) : H("எண் இல்லை", "No number saved")) + "</small></div></div>" +
      '<div class="pl-body" id="plBody">' +
      '<div class="pl-bal ' + cls + '" id="plBal"><span class="pl-lab">' + label + '</span><span class="pl-amt" id="plAmt">' + escapeHtml(formatMoney(Math.abs(p.bal))) + "</span></div>" +
      (rem ? '<div class="pl-rem" id="plRem"><span>⏰ ' + escapeHtml(P("நினைவூட்டல்", "Reminder")) + ": " + escapeHtml(fmtDMY(rem.due)) + (rem.note ? " · " + escapeHtml(L.clipText(rem.note, 30)) : "") + '</span><button type="button" data-plremdel="' + escapeHtml(rem.id) + '" aria-label="' + escapeHtml(S("நீக்கு", "Delete")) + '">✕</button></div>' : "") +
      '<div class="pl-actions">' +
      '<button type="button" class="gave" data-plact="gave" id="plGave">＋ ' + (simpleOn() ? H("கடன் கொடு", "Give") : H("கொடுத்தேன்", "Gave")) + "</button>" +
      '<button type="button" class="got" data-plact="got" id="plGot">＋ ' + (simpleOn() ? H("வாங்கு", "Received") : H("வந்தது", "Got")) + "</button>" +
      '<button type="button" class="pl-sec" data-plact="remind" id="plRemind">⏰ ' + H("நினைவூட்டல்", "Reminder") + "</button>" +
      '<a class="wa pl-sec" id="plWa" href="' + escapeHtml(href) + '" target="_blank" rel="noopener">💬 ' + (simpleOn() ? "WhatsApp" : H("WhatsApp நினைவூட்டல்", "WhatsApp reminder")) + "</a></div>" +
      '<div class="pl-actions2"><button type="button" data-plact="owe" id="plOwe">＋ ' + H("நான் கொடுக்கணும்", "I owe") + '</button><button type="button" data-plact="phone" id="plPhone">📱 ' + H("எண்", "Number") + "</button></div>" +
      '<div id="plList">' + list + "</div></div>";
    el.hidden = false;
    const nb = document.getElementById("plBody");
    if (nb && keepTop != null && !scrollEnd) nb.scrollTop = keepTop;
    if (scrollEnd && nb) setTimeout(() => { nb.scrollTop = nb.scrollHeight; }, 30);
  }

  // ---- Gave / Got / I owe dialog ----
  function parseAmtField(id) {
    const raw = String((document.getElementById(id) || {}).value || "").trim();
    let v = L.parseTamilNumber(raw);
    if (!(v > 0)) v = Number(raw.replace(/,/g, "."));
    return v;
  }
  function openMove(kind, presetName) {
    if (kind === "got" && gated("mark-paid", {}, () => openMove(kind, presetName), "paid")) return;
    state.mv = { kind, via: "cash", name: String(presetName || "").trim() };
    const title = kind === "gave" ? H("நீங்கள் கொடுத்தது", "You gave") : kind === "got" ? H("உங்களுக்கு வந்தது", "You got") : H("நான் கொடுக்க வேண்டியது", "I have to give");
    const who = state.mv.name
      ? '<div class="modal-q"><strong id="mvWho" data-user>' + escapeHtml(state.mv.name) + "</strong></div>"
      : '<div class="dlg-field"><label class="lab" for="mvName">' + H("யார்?", "Who?") + '</label><input id="mvName" list="mvNames" autocomplete="off" maxlength="40"><datalist id="mvNames">' + knownNames().map((n) => '<option value="' + escapeHtml(n) + '"></option>').join("") + "</datalist></div>";
    const body = '<div class="modal-q">' + title + "</div>" + who +
      '<div class="dlg-field"><label class="lab" for="mvAmt">' + H("தொகை (₹)", "Amount (₹)") + '</label><input id="mvAmt" inputmode="decimal" autocomplete="off"></div>' +
      (kind === "owe" ? "" : '<div class="seg" id="mvViaSeg"><button type="button" class="on" data-mvvia="cash">' + H("ரொக்கம்", "Cash") + '</button><button type="button" data-mvvia="upi"><span class="bi" style="align-items:center"><span class="ta">UPI</span></span></button></div>') +
      '<div class="dlg-field"><input id="mvNote" maxlength="80" placeholder="' + escapeHtml(S("குறிப்பு (விரும்பினால்)", "Note (optional)")) + '"></div>' +
      (kind === "owe" ? '<div class="mv-note">' + H("பணம் இன்னும் கொடுக்கவில்லை — நினைவுக்காக மட்டும் எழுதப்படும்.", "No cash moves yet — this only writes it down.") + "</div>" : "") +
      '<div class="dlg-err" id="mvErr"></div>';
    openDlg(body, [
      { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true },
      { html: H("சேமி", "Save"), cls: "ok", id: "mvSave", fn: () => submitMove() }
    ]);
    setTimeout(() => { const a = document.getElementById(state.mv && state.mv.name ? "mvAmt" : "mvName"); if (a) a.focus(); }, 60);
  }
  function submitMove() {
    const mv = state.mv;
    if (!mv) return false;
    const err = document.getElementById("mvErr");
    err.textContent = "";
    const nameEl = document.getElementById("mvName");
    const name = canonCustomer(mv.name || (nameEl ? nameEl.value : ""));
    const amount = parseAmtField("mvAmt");
    if (!name) { setMsg(err, S("பெயரைப் போடவும்", "Enter the name")); return false; }
    if (!(amount > 0)) { setMsg(err, S("தொகையைப் போடவும்", "Enter the amount")); return false; }
    const note = String(document.getElementById("mvNote").value || "").trim();
    const via = mv.via === "upi" ? "upi" : "cash";
    const today = L.todayISO();
    const before = { owes: state.settings.owes, reminders: state.settings.reminders };
    const ids = [];
    const payIds = [];
    let toastTxt = "";
    if (mv.kind === "owe") {
      const r = L.addOwe(state.settings.owes, { name, amount, note, date: today });
      if (!r.ok) { setMsg(err, S("சேமிக்க முடியவில்லை", "Could not save")); return false; }
      state.settings.owes = r.owes;
      toastTxt = "📝 " + L.clipText(name, 18) + " — " + S("நான் கொடுக்கணும்", "I owe") + " " + formatMoney(amount);
    } else if (mv.kind === "gave") {
      // v18: paying back a purchase that was bought on credit is cash out, but not a second expense in the profit
      const pl = L.personLedger(state.entries, state.settings, name);
      const hasExp = pl.txs.some((t) => t.kind === "owe-exp");
      const hasPlain = pl.txs.some((t) => t.kind === "owe");
      const res = ledger().add({ type: "expense", item: "கொடுத்தது", amount, date: today, payMode: via, customerName: name, category: "paid-to", note, settles: hasExp && !hasPlain && pl.bal < 0 && amount <= -pl.bal + 0.004 });
      if (!res.ok) { setMsg(err, S("சேமிக்க முடியவில்லை", "Could not save")); return false; }
      state.entries = res.entries;
      ids.push(res.entry.id);
      audit("add", null, res.entry);
      toastTxt = "−" + formatMoney(amount) + " · 👤 " + L.clipText(name, 18);
    } else {
      const g = kadanGroup(name);
      const owed = g ? g.owed : 0;
      const part = Math.min(amount, owed);
      const rest = L.roundMoney(amount - part);
      if (part > 0) {
        const rp = L.addKadanPayment(state.entries, state.settings.kadanPay, { name: g.name, amount: part, method: via, note });
        if (!rp.ok) { setMsg(err, S("சேமிக்க முடியவில்லை", "Could not save")); return false; }
        state.settings.kadanPay = rp.payments;
        payIds.push(rp.rec.id);
        audit("paid", null, null, { name: g.name, amount: part, via, date: rp.rec.date, remaining: rp.remaining });
      }
      if (rest > 0) {
        const res = ledger().add({ type: "income", item: "பெற்றது", amount: rest, date: today, payMode: via, customerName: name, category: "received-from", note });
        if (!res.ok) { setMsg(err, S("சேமிக்க முடியவில்லை", "Could not save")); return false; }
        state.entries = res.entries;
        ids.push(res.entry.id);
        audit("add", null, res.entry);
      }
      toastTxt = "+" + formatMoney(amount) + " · 👤 " + L.clipText(name, 18);
    }
    state.undoEntry = null;
    state.undoAction = { kind: "removeMany", ids, wageIds: [], payIds, before: mv.kind === "owe" ? before : null };
    state.lastSavedIds = [];
    state.mv = null;
    saveStore();
    markSaved([]);
    render();
    toast(savedToast(toastTxt), { undo: true });
    if (mv.kind !== "owe") feedback([{ type: mv.kind === "gave" ? "expense" : "income", item: "", customerName: name, category: mv.kind === "gave" ? "paid-to" : "received-from", amount }]);
    return true;
  }
  function deleteTx(id) {
    const ref = String(id).slice(2);
    if (id.indexOf("e:") === 0) { askDelete(ref); return; }
    if (id.indexOf("p:") === 0) { deleteKadanPay(ref); return; }
    if (id.indexOf("o:") === 0) {
      withPin("mark-paid", {}, () => {
        const r = L.removeOwe(state.settings.owes, ref);
        if (!r.ok) return;
        const prev = { owes: state.settings.owes };
        state.settings.owes = r.owes;
        saveStore();
        render();
        state.undoEntry = null;
        state.undoAction = { kind: "settings", prev };
        toast(S("அழிக்கப்பட்டது", "Deleted"), { undo: true });
      }, "paid");
    }
  }

  // ---- reminder (due date) dialog ----
  function openReminderDlg(name) {
    const open = L.openReminderFor(state.settings.reminders, name);
    state.rem = { name, spec: "tomorrow" };
    const today = L.todayISO();
    const body = '<div class="modal-q">⏰ ' + H("நினைவூட்டல் தேதி", "Reminder date") + '</div><div class="modal-q"><strong data-user>' + escapeHtml(name) + "</strong></div>" +
      '<div class="mv-chips" id="remChips"><button type="button" data-remspec="today">' + H("இன்று", "Today") + '</button><button type="button" class="on" data-remspec="tomorrow">' + H("நாளை", "Tomorrow") + '</button><button type="button" data-remspec="d3">' + H("3 நாள்", "3 days") + '</button><button type="button" data-remspec="d7">' + H("1 வாரம்", "1 week") + "</button></div>" +
      '<div class="dlg-field"><label class="lab" for="remDate">' + H("அல்லது தேதியைத் தேர்ந்தெடு", "Or pick a date") + '</label><input id="remDate" type="date" min="' + today + '" value="' + L.addDaysISO(today, 1) + '"></div>' +
      '<div class="dlg-field"><input id="remNote" maxlength="80" placeholder="' + escapeHtml(S("குறிப்பு (விரும்பினால்)", "Note (optional)")) + '" value="' + escapeHtml(open ? open.note : "") + '"></div>' +
      '<div class="dlg-err" id="remErr"></div>';
    openDlg(body, [
      { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true },
      { html: H("நினைவூட்டல் வை", "Set reminder"), cls: "ok", id: "remSave", fn: () => submitReminder() }
    ]);
  }
  function submitReminder() {
    const st = state.rem;
    if (!st) return false;
    const due = (document.getElementById("remDate") || {}).value || "";
    const err = document.getElementById("remErr");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due) || due < L.todayISO()) { setMsg(err, S("சரியான தேதியைத் தேர்ந்தெடுக்கவும்", "Pick a valid date")); return false; }
    const prev = { reminders: state.settings.reminders };
    const r = L.addReminder(state.settings.reminders, { name: st.name, due, note: document.getElementById("remNote").value, today: L.todayISO() });
    if (!r.ok) { setMsg(err, S("சேமிக்க முடியவில்லை", "Could not save")); return false; }
    state.settings.reminders = r.reminders;
    state.rem = null;
    state.undoEntry = null;
    state.undoAction = { kind: "settings", prev };
    state.lastSavedIds = [];
    saveStore();
    render();
    toast(H("நினைவூட்டல் வைத்தாச்சு ✓", "Reminder set ✓") + '<span class="t-line">⏰ ' + escapeHtml(L.clipText(r.rec.name, 18) + " — " + fmtDMY(due)) + "</span>", { html: true, undo: true });
    return true;
  }
  function openPhoneDlg(name) {
    const key = L.nameKey(name);
    const cur = (state.settings.peoplePhones || {})[key] || "";
    state.phoneFor = { name, key };
    const body = '<div class="modal-q">📱 ' + H("WhatsApp எண்", "WhatsApp number") + '</div><div class="modal-q"><strong data-user>' + escapeHtml(name) + "</strong></div>" +
      '<div class="dlg-field"><input id="phoneIn" type="tel" inputmode="tel" autocomplete="off" maxlength="16" placeholder="98XXXXXXXX" value="' + escapeHtml(cur) + '"></div>' +
      '<div class="mv-note">' + H("எண் இல்லாவிட்டால் WhatsApp திறந்ததும் நீங்களே தேர்ந்தெடுக்கலாம்.", "Without a number, WhatsApp opens and you pick the contact.") + "</div>";
    openDlg(body, [
      { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true },
      { html: H("சேமி", "Save"), cls: "ok", id: "phoneSave", fn: () => {
        const d = String(document.getElementById("phoneIn").value || "").replace(/\D/g, "");
        const phones = Object.assign({}, state.settings.peoplePhones || {});
        if (d.length >= 10 && d.length <= 15) phones[key] = d; else delete phones[key];
        state.settings.peoplePhones = phones;
        saveStore();
        render();
        return true;
      } }
    ]);
  }

  // ---- Today: due reminders strip ----
  function dueLabel(r) {
    return r.status === "today" ? P("இன்று", "Today") : r.overdueDays + " " + P("நாள் தாமதம்", "days late");
  }
  function renderDueStrip() { renderDueStripCore(); renderMoreBadges(); renderSimpleStatus(); } // v19.3: the ☰ dot and the status line read the strip, so they refresh after it
  function renderDueStripCore() {
    const box = document.getElementById("dueStrip");
    if (!box) return;
    const today = L.todayISO();
    const due = L.dueReminders(state.settings.reminders, today, peopleList());
    if (!due.length || state.dueHiddenFor === today || state.tab !== "Today") { box.hidden = true; box.innerHTML = ""; return; }
    const show = state.dueAll ? due : due.slice(0, 1);
    box.hidden = false;
    box.innerHTML = '<div class="ds-top"><span class="ds-title">' + HS("இன்றைய நினைவூட்டல்", "Due reminders", " (" + due.length + ")", "⏰ ") + '</span>' + (due.length > 1 ? '<button type="button" class="ds-more" data-dsmore="1" aria-expanded="' + (state.dueAll ? "true" : "false") + '" aria-label="' + escapeHtml(state.dueAll ? S("குறைவாகக் காட்டு", "Show less") : S("மேலும் காட்டு", "Show more")) + '">' + (state.dueAll ? "▴" : "+" + (due.length - 1) + " ▾") + "</button>" : "") + '<button type="button" class="ds-x" data-dsx="1" aria-label="' + escapeHtml(S("மூடு", "Close")) + '">✕</button></div>' +
      show.map((r) => {
        const href = waHref(r.name, r.dir === "pay" ? -r.amount : r.amount, r.due);
        const cls = r.dir === "pay" ? "pay" : "rec";
        const what = (r.dir === "pay" ? P("கொடுக்க வேண்டும்", "To pay") : P("வர வேண்டும்", "To receive")) + " " + formatMoney(r.amount);
        return '<div class="ds-row" data-rid="' + escapeHtml(r.id) + '">' + avHtml(r.name, r.key) +
          '<button type="button" class="ds-main" data-dsopen="' + escapeHtml(r.name) + '"><strong>' + escapeHtml(r.name) + '</strong><small class="' + cls + '">' + escapeHtml(what + " · " + dueLabel(r) + (r.note ? " · " + L.clipText(r.note, 24) : "")) + "</small></button>" +
          '<button type="button" class="ds-done" data-dsdone="' + escapeHtml(r.id) + '" aria-label="' + escapeHtml(S("முடிந்தது", "Paid / Done")) + '" title="' + escapeHtml(S("முடிந்தது", "Paid / Done")) + '"><span aria-hidden="true">✓</span><small>' + escapeHtml(P("முடிந்தது", "Done")) + "</small></button>" +
          '<a class="ds-wa" href="' + escapeHtml(href) + '" target="_blank" rel="noopener" aria-label="WhatsApp">💬</a></div>';
      }).join("");
  }
  function doneReminder(id) {
    const prev = { reminders: state.settings.reminders };
    const r = L.markReminderDone(state.settings.reminders, id);
    if (!r.ok) return;
    state.settings.reminders = r.reminders;
    state.undoEntry = null;
    state.undoAction = { kind: "settings", prev };
    state.lastSavedIds = [];
    saveStore();
    render();
    toast(H("நினைவூட்டல் முடிந்தது ✓", "Reminder done ✓") + '<span class="t-line">👤 ' + escapeHtml(L.clipText(r.rec.name, 18)) + "</span>", { html: true, undo: true });
  }

  /* ---------- v18: shop wizard (first launch only), note counter, close day ---------- */
  function showWizard() {
    state.wizTpl = LEGACY_DEFAULTS || !state.settings.newDefaultsV196 ? "tea" : null; // v19.6: nothing pre-chosen on a new phone
    const box = document.getElementById("shopFirst");
    box.hidden = false;
    document.getElementById("wizName").value = "";
    document.getElementById("wizSub").value = "";
    renderWizard();
  }
  function renderWizard() {
    document.querySelectorAll("#wizGrid [data-tpl]").forEach((b) => {
      const on = b.getAttribute("data-tpl") === state.wizTpl;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    const tpl = L.shopTemplate(state.wizTpl);
    const lang = curLang();
    const nm = document.getElementById("wizName");
    const sb = document.getElementById("wizSub");
    nm.placeholder = tpl && tpl.defaultName ? (tpl.defaultName[lang] || tpl.defaultName.en) : (shopTitle() || S("வடா பாவ், மெடிக்கல், டீ கடை…", "Vada pav, Medical, Tea stall…"));
    sb.placeholder = state.wizTpl === "tea" ? "இட்லி • தோசை • டீ — Mumbai" : (L.templateSub(tpl, lang) || "");
  }
  function finishWizard(apply) {
    if (apply && !state.wizTpl) { // v19.6: no shop type chosen — keep the empty item list, just take the typed name
      const nm = L.cleanProfileText(document.getElementById("wizName").value, 60);
      if (nm) state.settings.shopName = nm;
      state.settings.shopSub = String(document.getElementById("wizSub").value || "").trim().slice(0, 60);
      state.settings.wizardDone = true;
      document.getElementById("shopFirst").hidden = true;
      saveStore(); render(); applyStaticLang();
      return;
    }
    if (apply && state.wizTpl === "tea" && !(state.settings.menu || []).length) state.settings.menu = L.defaultMenu(); // tea template on a new phone = the tea stall menu
    if (apply) {
      const res = L.applyShopTemplate(state.settings, state.wizTpl || "tea", {
        name: document.getElementById("wizName").value,
        sub: document.getElementById("wizSub").value,
        lang: curLang(),
        entries: rawEntries()
      });
      if (res.ok) state.settings = res.settings;
      else state.settings.wizardDone = true;
    } else {
      state.settings.wizardDone = true;
    }
    document.getElementById("shopFirst").hidden = true;
    saveStore();
    render();
    applyStaticLang();
    if (apply) toast(S("கடை தயார் ✓", "Shop ready ✓"));
    maybeIntro();
  }
  function notesRead() {
    const o = {};
    document.querySelectorAll("#notesBox [data-note]").forEach((i) => { o[i.getAttribute("data-note")] = i.value; });
    return L.countNotes(o);
  }
  function notesUpdate(fill) {
    const r = notesRead();
    document.getElementById("notesTotal").textContent = formatMoney(r.total);
    if (fill && r.total > 0) document.getElementById("gallaActual").value = String(r.total);
    return r;
  }
  function openCloseDay() {
    const d = state.date;
    const g = gallaInfo(d);
    const plan = L.closeDayPlan(g, state.settings);
    const resHtml = (actual) => {
      const df = L.gallaDifference(g.expected, actual);
      if (df.status === "none") return H("கையில் உள்ள ரொக்கத்தை எண்ணி எழுதுங்கள்", "Count the cash in hand and type it");
      if (df.status === "even") return "✅ " + H("கல்லா சரியாக உள்ளது", "Cash box matches");
      return (df.status === "short" ? "⚠️ " + H("குறைவு", "Short") : "ℹ️ " + H("கூடுதல்", "Extra")) + " <strong>" + escapeHtml(formatMoney(Math.abs(df.diff))) + "</strong>";
    };
    const body = `<div class="modal-q">🌙 ${H("கணக்கு முடி", "Close day")} — ${escapeHtml(formatDateTa(d))}</div>
      <div class="galla-line"><span>${TL("இருக்க வேண்டிய ரொக்கம்", "Expected cash")}</span><strong>${escapeHtml(formatMoney(g.expected))}</strong></div>
      <label class="lab" for="cdActual">${H("கையில் உள்ள ரொக்கம் (எண்ணியது)", "Cash counted in hand")}</label>
      <input class="full" id="cdActual" inputmode="decimal" autocomplete="off" value="${g.actual == null ? "" : escapeHtml(String(g.actual))}">
      <div id="cdResult" class="galla-res-line" aria-live="polite">${resHtml(g.actual)}</div>
      <p class="help cd-backup">${plan.backupDue ? "📦 " + H("இன்று காப்பு எடுக்கவில்லை — கீழே தட்டவும்", "No backup yet today — tap below") : "✅ " + H("இன்று காப்பு எடுத்தாயிற்று", "Backup already taken today")}</p>`;
    const saveActual = () => {
      const raw = (document.getElementById("cdActual").value || "").trim();
      if (raw === "") return true;
      let v = L.parseTamilNumber(raw);
      if (!(v >= 0)) v = Number(raw.replace(",", "."));
      if (!(v >= 0)) { toast(S("தொகை சரியாக இல்லை", "That amount is not valid")); return false; }
      state.settings.galla = L.gallaSet(state.settings.galla, d, { actual: v });
      saveStore();
      render();
      return true;
    };
    openDlg(body, [
      { cls: "ok", id: "cdWhatsApp", html: "📤 " + S("வாட்ஸ்அப்பில் சுருக்கம்", "WhatsApp summary"), fn: () => { if (!saveActual()) return false; shareWhatsApp(); return false; } },
      { cls: "save", id: "cdBackup", html: "💾 " + S("இப்போதே காப்பு எடு", "Back up now"), fn: () => { if (!saveActual()) return false; backupNow("share"); return false; } },
      { cls: "ghost", id: "cdDone", html: S("முடிந்தது", "Done"), fn: () => { saveActual(); } }
    ], { stack: true });
    const inp = document.getElementById("cdActual");
    inp.addEventListener("input", () => {
      const raw = inp.value.trim();
      let v = raw === "" ? null : L.parseTamilNumber(raw);
      if (raw !== "" && !(v >= 0)) v = Number(raw.replace(",", "."));
      document.getElementById("cdResult").innerHTML = resHtml(v >= 0 ? v : null);
    });
  }
  function bindV18() {
    document.querySelectorAll("#wizGrid [data-tpl]").forEach((b) => b.addEventListener("click", () => { state.wizTpl = b.getAttribute("data-tpl"); renderWizard(); }));
    document.getElementById("wizStart").addEventListener("click", () => finishWizard(true));
    document.getElementById("wizSkip").addEventListener("click", () => finishWizard(false));
    const tg = document.getElementById("notesToggle");
    tg.addEventListener("click", () => {
      const box = document.getElementById("notesBox");
      box.hidden = !box.hidden;
      tg.setAttribute("aria-expanded", box.hidden ? "false" : "true");
    });
    document.getElementById("notesBox").addEventListener("input", () => notesUpdate(true));
    document.getElementById("notesUse").addEventListener("click", () => {
      const r = notesUpdate(true);
      if (!(r.total > 0)) { toast(S("நோட்டுகளின் எண்ணிக்கையை எழுதுங்கள்", "Type how many notes")); return; }
      saveGalla("actual");
    });
    document.getElementById("btnCloseDay").addEventListener("click", openCloseDay);
  }

  function bindV17() {
    const kad = document.getElementById("panelKadan");
    kad.addEventListener("click", (e) => {
      const f = e.target.closest("[data-kfilter]");
      if (f) {
        const id = f.getAttribute("data-kfilter");
        state.kfilter = f.classList.contains("tw-tile") && state.kfilter === id ? "all" : id;
        if (f.classList.contains("tw-tile") && (state.kview || "book") === "book") state.kview = "people";
        state.tlLimit = 60;
        render();
        return;
      }
      const v = e.target.closest("[data-kview]");
      if (v) { state.kview = v.getAttribute("data-kview"); state.tlLimit = 60; render(); return; }
      const mv = e.target.closest("[data-mv]");
      if (mv) { openMove(mv.getAttribute("data-mv"), ""); return; }
      if (e.target.closest("#tlMore")) { state.tlLimit = (state.tlLimit || 60) + 60; render(); return; }
      const pr = e.target.closest("[data-person]");
      if (pr) openPledger(pr.getAttribute("data-person"));
    });
    document.getElementById("btnPeople").addEventListener("click", () => { state.kview = "timeline"; state.kfilter = "all"; setTab("Kadan"); });
    const pl = document.getElementById("pledger");
    pl.addEventListener("click", (e) => {
      if (e.target.closest("#plBack")) { closePledger(); return; }
      const name = state.ledgerName;
      const a = e.target.closest("[data-plact]");
      if (a) {
        const k = a.getAttribute("data-plact");
        if (k === "remind") openReminderDlg(name);
        else if (k === "phone") openPhoneDlg(name);
        else openMove(k, name);
        return;
      }
      const rd = e.target.closest("[data-plremdel]");
      if (rd) {
        const prev = { reminders: state.settings.reminders };
        const r = L.removeReminder(state.settings.reminders, rd.getAttribute("data-plremdel"));
        if (r.ok) { state.settings.reminders = r.reminders; state.undoEntry = null; state.undoAction = { kind: "settings", prev }; saveStore(); render(); toast(S("அழிக்கப்பட்டது", "Deleted"), { undo: true }); }
        return;
      }
      const d = e.target.closest("[data-pldel]");
      if (d) deleteTx(d.getAttribute("data-pldel"));
    });
    const dueBox = document.getElementById("dueStrip");
    dueBox.addEventListener("click", (e) => {
      if (e.target.closest("[data-dsx]")) { state.dueHiddenFor = L.todayISO(); renderDueStrip(); return; }
      if (e.target.closest("[data-dsmore]")) { state.dueAll = !state.dueAll; renderDueStrip(); return; }
      const dn = e.target.closest("[data-dsdone]");
      if (dn) { doneReminder(dn.getAttribute("data-dsdone")); return; }
      const op = e.target.closest("[data-dsopen]");
      if (op) openPledger(op.getAttribute("data-dsopen"));
    });
    document.getElementById("dlgBody").addEventListener("click", (e) => {
      const v = e.target.closest("[data-mvvia]");
      if (v && state.mv) { state.mv.via = v.getAttribute("data-mvvia"); document.querySelectorAll("#mvViaSeg [data-mvvia]").forEach((x) => x.classList.toggle("on", x === v)); return; }
      const c = e.target.closest("[data-remspec]");
      if (c) {
        const spec = c.getAttribute("data-remspec");
        const today = L.todayISO();
        const days = spec === "today" ? 0 : spec === "tomorrow" ? 1 : spec === "d3" ? 3 : 7;
        const inp = document.getElementById("remDate");
        if (inp) inp.value = L.addDaysISO(today, days);
        document.querySelectorAll("#remChips [data-remspec]").forEach((x) => x.classList.toggle("on", x === c));
      }
    });
  }

  function bindV12() {
    bindV15();
    bindV16();
    bindV17();
    bindV18();
    bindCloud();
    try {
      if (window.KadaiSync) {
        window.KadaiSync.init({
          storage: localStorage,
          shopName: state.settings.shopName || "Kadai Tracker",
          onRemote: applyRemoteCloud,
          onStatus: renderCloudStatus
        }).then(renderCloudStatus, () => {});
      }
    } catch (e) { /* offline-safe */ }
    bindDlg();
    bindHelp();
    bindTheme();
    bindKadanV12();
    bindStorage();
    document.getElementById("btnUndoRestore").addEventListener("click", undoRestore);
    document.getElementById("formDayChips").addEventListener("click", (e) => {
      const b = e.target.closest("[data-fday]");
      if (b) setFormDay(Number(b.getAttribute("data-fday")));
    });
    document.getElementById("gallaDays").addEventListener("click", (e) => {
      const b = e.target.closest("[data-gday]");
      if (!b) return;
      state.date = L.addDaysISO(L.todayISO(), Number(b.getAttribute("data-gday")));
      render();
    });
    document.getElementById("supPayFull").addEventListener("click", () => {
      const b = L.supplierBalances(state.settings.suppliers, state.settings.supplierTx).find((x) => x.id === state.supSel);
      if (b && b.balance > 0) document.getElementById("supTxAmount").value = String(b.balance);
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) tickDay(); });
    setInterval(tickDay, 60000);
  }

  function bind() {
    paintChromeIcons();
    document.getElementById("dateInput").addEventListener("change", (e) => {
      state.date = L.normalizeDate(e.target.value);
      render();
    });
    document.getElementById("todayBtn").addEventListener("click", () => { state.date = L.todayISO(); render(); });
    document.getElementById("btnIncome").addEventListener("click", () => openForm({ mode: "add", type: "income" }));
    document.getElementById("btnExpense").addEventListener("click", () => openForm({ mode: "add", type: "expense" }));
    document.getElementById("btnSettings").addEventListener("click", () => withPin("settings", {}, openSettings, "settings"));
    document.getElementById("btnAdd").addEventListener("click", (e) => {
      e.stopPropagation();
      const menu = document.getElementById("addMenu");
      setAddMenuOpen(menu && menu.hidden);
    });
    document.addEventListener("click", (e) => {
      const menu = document.getElementById("addMenu");
      if (!menu || menu.hidden) return;
      if (e.target.closest("#addMenu") || e.target.closest("#btnAdd")) return;
      setAddMenuOpen(false);
    });
    document.getElementById("btnIncome").addEventListener("click", () => setAddMenuOpen(false));
    document.getElementById("btnExpense").addEventListener("click", () => setAddMenuOpen(false));
    document.getElementById("backdrop").addEventListener("click", () => {
      setAddMenuOpen(false);
      closeTopOverlay();
      hideBackdropIfFree();
    });
    document.getElementById("closeForm").addEventListener("click", closeForm);
    document.getElementById("entryForm").addEventListener("submit", saveForm);
    document.getElementById("moreToggle").addEventListener("click", () => {
      const box = document.getElementById("moreFields");
      setMoreOpen(box.hidden);
    });
    document.getElementById("toastUndo").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      undoDelete();
    });
    document.getElementById("toastEdit").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      editLastSaved();
    });
    document.querySelectorAll("[data-setlang]").forEach((b) => {
      b.addEventListener("click", () => setLanguage(b.getAttribute("data-setlang")));
    });
    document.querySelectorAll("[data-firstlang]").forEach((b) => {
      b.addEventListener("click", () => {
        setLanguage(b.getAttribute("data-firstlang"));
        document.getElementById("langFirst").hidden = true;
        state.settings.guidePending = true; // v19.4 preview 7: a brand-new install gets the 3-step guide (and not the "What's new" card)
        state.settings.introV194 = true;
        saveStore();
        if (L.shopWizardNeeded(state.settings, rawEntries(), true)) showWizard();
        else maybeIntro();
      });
    });
    document.getElementById("bulkToggle").addEventListener("change", () => {
      document.getElementById("bulkBox").hidden = !document.getElementById("bulkToggle").checked;
      state.amountManual = false;
      updateCalcPreview();
    });
    ["fldQty", "fldUnitPrice", "fldRefQty", "fldRefAmount"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => {
        state.amountManual = false;
        updateHints();
        updateCalcPreview();
      });
    });
    document.getElementById("fldAmount").addEventListener("input", () => {
      state.amountManual = true;
      updateHints();
      updateNoteRequirement();
    });
    document.getElementById("chips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-chip]");
      if (!btn) return;
      const val = btn.getAttribute("data-chip");
      document.getElementById("fldItem").value = val === "பிற" ? "" : val;
      fillChips(state.form.type, val);
      if (val === "சரிகட்டு") { setMoreOpen(true); document.getElementById("fldNote").focus(); }
      else if (val === "பிற") document.getElementById("fldItem").focus();
      else document.getElementById("fldQty").focus();
    });
    document.getElementById("payChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pay]");
      if (!btn) return;
      state.formPay = btn.getAttribute("data-pay");
      syncPayChips();
    });
    // v18.2: tap a row to show its − + ✏️ 🗑️ strip; tapping another row (or the same one) collapses the others
    const toggleRow = (row) => {
      const box = document.getElementById("entryList");
      const was = row.classList.contains("open");
      box.querySelectorAll(".row.open").forEach((r) => { r.classList.remove("open"); r.setAttribute("aria-expanded", "false"); });
      if (!was) { row.classList.add("open"); row.setAttribute("aria-expanded", "true"); }
      state.openRow = was ? "" : (row.getAttribute("data-id") || "");
    };
    document.getElementById("entryList").addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("row")) { e.preventDefault(); toggleRow(e.target); }
    });
    document.getElementById("entryList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) {
        const row = e.target.closest(".row[data-id]");
        if (row) toggleRow(row);
        return;
      }
      const id = btn.getAttribute("data-id");
      const act = btn.getAttribute("data-act");
      if (act === "edit") {
        const entry = state.entries.find((x) => x.id === id);
        if (entry) openForm({ mode: "edit", type: entry.type, id });
      } else if (act === "delete") askDelete(id);
      else if (act === "qty") changeQty(id, Number(btn.getAttribute("data-delta")));
    });
    document.getElementById("menuPaySeg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-mpay]");
      if (!b) return;
      state.menuPay = b.getAttribute("data-mpay") === "upi" ? "upi" : "cash";
      document.querySelectorAll("#menuPaySeg [data-mpay]").forEach((x) => {
        const on = x.getAttribute("data-mpay") === curPay();
        x.classList.toggle("on", on);
        x.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });
    bindTactile();
    (function bindMenuGestures() {
      const grid = document.getElementById("menuGrid");
      let pressTimer = null;
      let pressBtn = null;
      function clearPress() {
        if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
        pressBtn = null;
      }
      function onDown(e) {
        const btn = e.target.closest("[data-menu]");
        if (!btn) return;
        pressBtn = btn;
        state.suppressMenuClick = false;
        pressTimer = setTimeout(() => {
          pressTimer = null;
          state.suppressMenuClick = true;
          showQtyPick(btn.getAttribute("data-menu"));
        }, 450);
      }
      function onUp() { clearPress(); }
      grid.addEventListener("pointerdown", onDown);
      grid.addEventListener("pointerup", onUp);
      grid.addEventListener("pointercancel", onUp);
      grid.addEventListener("pointerleave", (e) => {
        if (e.target === grid) clearPress();
      });
      grid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-menu]");
        if (!btn) return;
        if (state.suppressMenuClick) {
          state.suppressMenuClick = false;
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        addMenuSale(btn.getAttribute("data-menu"), 1);
      });
    })();
    document.getElementById("cancelDelete").addEventListener("click", () => { closeModal(); resetDeleteButtons(); });
    document.getElementById("confirmDelete").addEventListener("click", () => {
      if (state.pendingPaidName) {
        const name = state.pendingPaidName;
        const via = state.paidVia === "upi" ? "upi" : "cash";
        const open = state.entries.filter((e) => e.type === "income" && L.payModeOf(e) === "credit" && !e.creditPaid && !e.deleted && L.nameKey((e.customerName || "").trim() || "—") === L.nameKey(name));
        if (open.length) audit("paid", null, null, { name, amount: L.roundMoney(open.reduce((a, e) => a + Number(e.amount || 0), 0)), count: open.length, via, date: state.date });
        state.entries = L.markKadanPaid(state.entries, name, via);
        saveStore();
        closeModal();
        resetDeleteButtons();
        render();
        toast(name + " — " + S("கடன் முடிந்தது", "marked paid"));
        return;
      }
      confirmDelete();
      resetDeleteButtons();
    });
    document.getElementById("modalBody").addEventListener("click", (e) => {
      const b = e.target.closest("[data-paidvia]");
      if (!b) return;
      state.paidVia = b.getAttribute("data-paidvia");
      document.querySelectorAll("#paidViaSeg [data-paidvia]").forEach((x) => x.classList.toggle("on", x === b));
    });
    document.getElementById("kadanList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-paid]");
      if (btn) askMarkPaid(btn.getAttribute("data-paid"));
    });
    bindV11();
    document.getElementById("closeSettings").addEventListener("click", closeSettings);
    document.getElementById("saveSettings").addEventListener("click", () => {
      const typedShop = document.getElementById("setShopName").value.trim();
      state.settings.shopName = isDefaultShopName(typedShop) ? (LEGACY_DEFAULTS ? DEFAULT_SHOP_TA : "") : typedShop;
      state.settings.shopSub = document.getElementById("setShopSub").value.trim().slice(0, 60);
      { const ed = readMenuEditor(); state.settings.menu = state.settings.newDefaultsV196 && !ed.some((m) => String(m.nameTa || m.nameEn || "").trim()) ? [] : L.normalizeMenu(ed); }
      state.settings.deviceName = document.getElementById("setDevice").value.trim().slice(0, 40);
      const oldToday = L.todayISO();
      const cut = Number(document.getElementById("setCutoff").value);
      state.settings.dayCutoffHour = Number.isNaN(cut) ? 3 : cut;
      L.setDayCutoff(state.settings.dayCutoffHour);
      if (state.date === oldToday) state.date = L.todayISO();
      state.lastToday = L.todayISO();
      state.settings.combos = L.normalizeCombos(comboDraftFromDom(), state.settings.menu);
      saveStore();
      closeSettings();
      render();
      toast(savedToast());
    });
    document.getElementById("addMenuItem").addEventListener("click", () => {
      state.settings.menu = readMenuEditor().concat([{ id: "item-" + Date.now(), nameTa: "", nameEn: "", price: 0, unit: "எண்ணிக்கை" }]);
      renderMenuEditor();
    });
    document.getElementById("menuEditor").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove]");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-remove"));
      const cur = readMenuEditor();
      cur.splice(idx, 1);
      state.settings.menu = cur;
      renderMenuEditor();
    });
    document.getElementById("btnExport").addEventListener("click", exportBackup);
    document.getElementById("btnShareBackup").addEventListener("click", () => backupNow("share"));
    document.getElementById("sysBanners").addEventListener("click", (e) => {
      if (e.target.closest("#backupNow")) backupNow("share");
      else if (e.target.closest("#backupLater")) {
        const bn = document.getElementById("backupBanner");
        if (bn && bn.getAttribute("data-remind") === "daily") {
          state.settings.backupRemindDismissedDate = L.todayISO();
        } else {
          state.settings.backupSnoozeUntil = new Date(Date.now() + 3 * 86400000).toISOString(); /* v19.4 preview: dismiss = quiet for 3 days */
        }
        saveStore();
        renderBanners();
      }
    });
    document.getElementById("importFile").addEventListener("click", (e) => {
      const input = e.currentTarget;
      if (gated("restore", {}, () => input.click(), "restore")) e.preventDefault();
    });
    document.getElementById("importFile").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) importBackup(f);
      e.target.value = "";
    });
    document.getElementById("fldVehicle").addEventListener("input", (e) => {
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      e.target.value = e.target.value.toUpperCase();
      try { e.target.setSelectionRange(start, end); } catch (err) { /* ignore */ }
    });
    // Tap mode (default): a click toggles listening — exactly the v7 path.
    // Hold mode: press starts, release stops; a quick tap (< 600 ms) keeps listening like tap mode.
    const isHold = () => (state.settings.voiceMode || "tap") === "hold" && speechSupported();
    const mic = document.getElementById("micBig");
    mic.addEventListener("click", (e) => {
      if (isHold() && state.holdHandled) { e.preventDefault(); state.holdHandled = false; return; }
      startListen();
    });
    const holdStart = (e) => {
      if (!isHold()) return;
      if (e.button != null && e.button > 0) return;
      state.holdHandled = true;
      if (state.listening) { stopListen("user"); return; }
      state.holdDownAt = Date.now();
      startListen();
      state.holding = state.listening;
    };
    const holdEnd = () => {
      if (!state.holding) return;
      state.holding = false;
      if (Date.now() - (state.holdDownAt || 0) < 600) return; // quick tap → behave like tap mode
      // short grace so the last words arrive as a final result
      setTimeout(() => { if (state.listening && !state.holding) stopListen("user"); }, 450);
    };
    mic.addEventListener("pointerdown", holdStart);
    mic.addEventListener("pointerup", holdEnd);
    mic.addEventListener("pointercancel", holdEnd);
    mic.addEventListener("contextmenu", (e) => { if (isHold()) e.preventDefault(); });
    document.getElementById("voiceModeGrid").addEventListener("click", (e) => {
      const b = e.target.closest("[data-voicemode]");
      if (!b) return;
      state.settings.voiceMode = b.getAttribute("data-voicemode") === "hold" ? "hold" : "tap";
      saveStore();
      render();
    });
    document.getElementById("setMicPulse").addEventListener("change", (e) => {
      state.settings.micPulse = !!e.target.checked;
      saveStore();
    });
    document.getElementById("setShowEnSub").addEventListener("change", (e) => {
      // v19: the simple screen and the full screen each remember their own choice
      if (simpleOn()) state.settings.simpleEnSub = !!e.target.checked; else state.settings.showEnSub = !!e.target.checked;
      document.body.classList.toggle("no-en-sub", !enSubOn());
      saveStore();
      render();
    });
    const dtInp = document.getElementById("setDailyTarget");
    if (dtInp) {
      dtInp.value = state.settings.dailyTarget ? String(state.settings.dailyTarget) : "";
      dtInp.addEventListener("change", () => {
        const raw = Number(dtInp.value);
        state.settings.dailyTarget = Number.isFinite(raw) && raw > 0 ? Math.min(10000000, L.roundMoney(raw)) : 0;
        dtInp.value = state.settings.dailyTarget ? String(state.settings.dailyTarget) : "";
        saveStore();
        render();
      });
    }
    document.getElementById("calcClose").addEventListener("click", hideCalc);
    document.getElementById("calcIncome").addEventListener("click", () => saveCalc("income"));
    document.getElementById("calcExpense").addEventListener("click", () => saveCalc("expense"));
    document.getElementById("unitChips").addEventListener("click", (e) => {
      const b = e.target.closest("[data-unit]");
      if (!b) return;
      document.getElementById("fldUnit").value = b.getAttribute("data-unit");
      renderUnitChips();
      updateCalcPreview();
    });
    document.getElementById("fldUnit").addEventListener("change", renderUnitChips);
    const personClick = (e) => {
      const b = e.target.closest("[data-person]");
      if (b) setPersonFilter(b.getAttribute("data-person"));
    };
    document.getElementById("personCard").addEventListener("click", personClick);
    document.getElementById("personCard").addEventListener("toggle", (e) => { if (e.target.classList && e.target.classList.contains("pc-det")) state.personOpen = e.target.open; }, true);
    document.getElementById("personSumCard").addEventListener("click", personClick);
    document.getElementById("filterBar").addEventListener("click", (e) => {
      if (e.target.closest("#clearFilter")) { state.personFilter = ""; render(); }
      if (e.target.closest("#clearPayFilter")) { state.payFilter = "all"; render(); }
    });
    const waChipEl = document.getElementById("waChip");
    if (waChipEl) {
      waChipEl.addEventListener("click", () => {
        const body = `<div class="modal-q">${H("WhatsApp-ல் பகிர்", "Share on WhatsApp")}</div>`
          + `<div class="modal-warn">${escapeHtml(S("இன்றைய சுருக்கத்தை அனுப்பலாம் (வாடிக்கையாளர் பெயர், கடன் பாக்கி இருக்கும்) அல்லது முழு காப்பு கோப்பைப் பகிரலாம்.", "Send today's summary (includes customer names & credit dues) or share the full backup file."))}</div>`;
        openDlg(body, [
          { html: "📊 " + H("இன்றைய சுருக்கம்", "Today's summary"), cls: "ok", fn: () => { try { shareWhatsApp(); logWaRemind("opened", "summary"); } catch (err) { logWaRemind("failed", "summary"); } } },
          { html: "⏰ " + H("WhatsApp நினைவூட்டல்", "WhatsApp reminder"), cls: "ghost", fn: () => openWaRemindSheet() },
          { html: "💾 " + H("முழு காப்பு கோப்பு", "Full backup file"), cls: "ghost", fn: () => backupNow("share") },
          { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true }
        ], { stack: true });
      });
    }
    const paySplitBarEl = document.getElementById("paySplitBar");
    if (paySplitBarEl) {
      paySplitBarEl.addEventListener("click", (e) => {
        const psb = e.target.closest("[data-pfilter]");
        if (!psb) return;
        const next = psb.getAttribute("data-pfilter") || "all";
        state.payFilter = (next !== "all" && state.payFilter === next) ? "all" : next;
        render();
      });
    }
    document.getElementById("qtyPick").addEventListener("click", (e) => {
      const set = e.target.closest("[data-setqty]");
      if (set) {
        const n = Number(set.getAttribute("data-setqty"));
        setMenuQty(n);
        if (state.qtyForMenuId) {
          addMenuSale(state.qtyForMenuId, n);
          hideQtyPick();
        }
        return;
      }
      const d = e.target.closest("[data-qty-delta]");
      if (d) {
        setMenuQty((state.menuQty || 1) + Number(d.getAttribute("data-qty-delta")));
        if (state.qtyForMenuId) {
          addMenuSale(state.qtyForMenuId, state.menuQty);
          hideQtyPick();
        }
      }
    });
    document.getElementById("confirmTranscript").addEventListener("input", () => {
      if (document.getElementById("confirmCard").hidden) return;
      renderConfirmParsed(document.getElementById("confirmTranscript").value);
    });
    document.getElementById("langTog").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lang]");
      if (!btn) return;
      state.settings.voiceLang = btn.getAttribute("data-lang");
      saveStore();
      render();
    });
    document.getElementById("quickBtn").addEventListener("click", () => {
      const text = document.getElementById("quickEntry").value.trim();
      if (!text) { toast(S("ஒரு வரியில் எழுதுங்கள்", "Type one line first")); return; }
      runCommand(text, { source: "typed" });
    });
    document.getElementById("quickEntry").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById("quickBtn").click();
      }
    });
    document.getElementById("confirmCancel").addEventListener("click", closeConfirm);
    document.getElementById("confirmEdit").addEventListener("click", editParsed);
    document.getElementById("confirmSave").addEventListener("click", saveParsed);
    document.querySelectorAll(".tabbar button").forEach((b) => {
      b.addEventListener("click", () => setTab(b.getAttribute("data-tab")));
    });
    document.getElementById("stockAlert").addEventListener("click", () => {
      state.tab = "Shop";
      state.shopSection = "stock";
      render();
    });
    document.getElementById("shopSub").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-shop]");
      if (!btn) return;
      state.shopSection = btn.getAttribute("data-shop");
      renderShop();
    });
    document.getElementById("btnStockIn").addEventListener("click", () => withPin("stock", {}, () => openStockMove("in"), "stock"));
    document.getElementById("btnStockOut").addEventListener("click", () => withPin("stock", {}, () => openStockMove("out"), "stock"));
    document.getElementById("btnStockNew").addEventListener("click", () => withPin("stock", {}, () => {
      document.getElementById("stockMoveForm").hidden = true;
      document.getElementById("stockNewForm").hidden = false;
      document.getElementById("newStockTa").focus();
    }, "stock"));
    document.getElementById("stockMoveCancel").addEventListener("click", () => { document.getElementById("stockMoveForm").hidden = true; });
    document.getElementById("stockNewCancel").addEventListener("click", () => { document.getElementById("stockNewForm").hidden = true; });
    document.getElementById("stockMoveForm").addEventListener("submit", (e) => { e.preventDefault(); withPin("stock", {}, submitStockMove, "stock"); });
    document.getElementById("stockNewForm").addEventListener("submit", (e) => { e.preventDefault(); withPin("stock", {}, submitNewStock, "stock"); });
    document.getElementById("saveMargins").addEventListener("click", saveMargins);
    document.getElementById("btnAddStaff").addEventListener("click", () => {
      document.getElementById("wageForm").hidden = true;
      document.getElementById("staffForm").hidden = false;
      document.getElementById("staffName").focus();
    });
    document.getElementById("staffFormCancel").addEventListener("click", () => { document.getElementById("staffForm").hidden = true; });
    document.getElementById("wageFormCancel").addEventListener("click", () => { document.getElementById("wageForm").hidden = true; });
    document.getElementById("staffForm").addEventListener("submit", (e) => { e.preventDefault(); submitStaffForm(); });
    document.getElementById("wageForm").addEventListener("submit", (e) => { e.preventDefault(); submitWage(); });
    document.getElementById("staffList").addEventListener("click", (e) => {
      const pay = e.target.closest("[data-payunpaid]");
      if (pay) { payUnpaidWage(pay.getAttribute("data-payunpaid")); return; }
      const wage = e.target.closest("[data-wage]");
      if (wage) openWageForm(wage.getAttribute("data-staff"), wage.getAttribute("data-wage"));
    });
    document.getElementById("btnWhatsApp").addEventListener("click", shareWhatsApp);
    document.getElementById("btnCsv").addEventListener("click", downloadCsv);

    const unsup = L.unsupportedVoiceCode(navigator.userAgent || "", speechSupported());
    if (unsup) {
      document.getElementById("micBig").classList.add("off");
      document.getElementById("voiceNote").hidden = false;
      const vn = document.getElementById("voiceNote");
      const msg = L.voiceErrorMessage(unsup);
      const l = curLang();
      vn.innerHTML = l === "en" ? '<span class="ta">' + msg.en + "</span>" : '<span class="ta">' + (msg[l] || msg.en) + '</span><br><span class="en">' + msg.en + "</span>";
      syncVoicePanel();
    }
    showLive();
    if (!state.settings.lang) document.getElementById("langFirst").hidden = false;
    else maybeIntro();
  }

  /* ---------- v7: language switch ---------- */
  /* ---------- v19: simple screen, ☰ More sheet, quick language, shake-to-speak, home-screen shortcuts ---------- */
  /** Simple screen is ON unless turned off in Settings. The guided demo (Help → Watch) and the older layout tests use the full screen. */
  function simpleOn() {
    if (window.__KADAI_CLASSIC__ || DEMO) return false;
    return state.settings.simpleUI !== false;
  }
  /** Small English lines under labels: full screen → showEnSub, simple screen → simpleEnSub (both default ON; v19.4.1 one-time ON for older phones). */
  function enSubOn() { return simpleOn() ? state.settings.simpleEnSub !== false : state.settings.showEnSub !== false; }
  function renderSimple() {
    const on = simpleOn();
    const b = document.body;
    b.classList.toggle("simple", on);
    b.classList.toggle("not-today", state.date !== L.todayISO());
    const cb = document.getElementById("setSimpleUI");
    if (cb) cb.checked = state.settings.simpleUI !== false;
    b.classList.toggle("show-items", state.settings.showItems === true);
    b.classList.toggle("on-today", state.tab === "Today");
    const dp = document.getElementById("setDefaultPay");
    if (dp) dp.value = state.settings.defaultPay === "cash" ? "cash" : "upi";
    const hp = document.getElementById("setHaptics");
    if (hp) hp.checked = state.settings.haptics !== false;
    const sdn = document.getElementById("setSound");
    if (sdn) sdn.checked = state.settings.sound !== false;
    const spk = document.getElementById("setSpeakBack");
    if (spk) spk.checked = state.settings.speakBack !== false;
    document.querySelectorAll("#menuPaySeg [data-mpay]").forEach((x) => { const on = x.getAttribute("data-mpay") === curPay(); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    const ci = document.getElementById("setShowItems");
    if (ci) ci.checked = state.settings.showItems === true;
    const g = document.getElementById("langQuickGlyph");
    if (g) g.textContent = ({ ta: "அ", en: "A", hi: "अ", mr: "म", gu: "ગ", raj: "रा", te: "త", kn: "ಕ", ml: "മ", bn: "ব", bho: "भो", awa: "अव", mai: "मै" })[curLang()] || "அ";
    const nm = document.getElementById("navMore");
    if (nm) nm.classList.toggle("on", on && (state.tab === "Summary" || state.tab === "Shop"));
    renderMoreBadges();
    // Cash / UPI switch: only for shops that use UPI (a UPI entry in the last 30 days, or the switch already on UPI)
    const since = L.addDaysISO ? L.addDaysISO(L.todayISO(), -30) : "";
    const upi = curPay() === "upi" || (state.entries || []).some((e) => e && !e.deleted && e.payMode === "upi" && (!since || String(e.date) >= since));
    b.classList.toggle("pay-switch", upi);
    const ins = document.querySelector('#moreList [data-more="install"]');
    if (ins) ins.hidden = !installable();
    renderProfileNudge();
    renderMenuEmpty();
    renderItemHints();
    const th = document.querySelector('#moreList [data-more="theme"]');
    const bt = document.getElementById("btnTheme");
    if (th && bt) th.hidden = !!bt.hidden;
    renderSimpleStatus();
    renderCloseDayHome();
    const sb = document.getElementById("shakeBox");
    if (sb) sb.hidden = !shakeSupported();
    const sc = document.getElementById("setShake");
    if (sc) sc.checked = state.settings.shakeVoice === true;
    syncShake();
  }
  /** v19.4 preview: 🌙 Close day on Home — in the evening (6 PM or later) or once today has entries; opens the existing close-day dialog. */
  function renderCloseDayHome() {
    const b = document.getElementById("closeDayHome");
    if (!b) return;
    const d = state.date;
    const n = (state.entries || []).filter((e) => e && !e.deleted && e.date === d).length;
    const h = new Date().getHours();
    const evening = h >= 18 || h < 3; // after 6 PM (and after midnight, while the business day is still open)
    b.hidden = !(state.tab === "Today" && n > 0 && evening && !L.isWorkerMode(state.settings, pinSessionOk()));
  }
  function renderMoreBadges() {
    const b = document.body;
    const nDue = dueCountForMore();
    const dot = document.getElementById("moreDot");
    if (dot) dot.hidden = !(simpleOn() && nDue > 0 && !b.classList.contains("show-due"));
    const nEl = document.getElementById("moreDueN");
    if (nEl) { nEl.hidden = !nDue; nEl.textContent = String(nDue); }
  }
  /** v19.3: one slim line under the header — only what needs attention: night-time business date, reminders due, low stock. Each part is tappable. */
  function renderSimpleStatus() {
    const el = document.getElementById("simpleStatus");
    if (!el) return;
    const parts = [];
    if (simpleOn() && state.tab === "Today") {
      const b = document.body;
      const info = L.businessDayInfo();
      // after midnight the entries still go to the earlier business day: say which date (the full date bar stays hidden on the simple screen)
      if (info.shifted && state.date === info.biz && !b.classList.contains("show-date")) parts.push('<button type="button" data-ss="date">🌙 ' + escapeHtml(formatDateTa(state.date)) + "</button>");
      const nDue = dueCountForMore();
      if (nDue > 0 && !b.classList.contains("show-due")) parts.push('<button type="button" data-ss="due">⏰ ' + nDue + " " + escapeHtml(P("நினைவூட்டல்", "Reminders")) + "</button>");
      if (!L.isWorkerMode(state.settings, pinSessionOk())) {
        const low = L.lowStockItems(state.settings.stock, state.settings.stockMoves);
        if (low.length) parts.push('<button type="button" data-ss="stock">⚠️ ' + escapeHtml(P("குறைவு", "Low stock")) + ": " + escapeHtml(L.clipText(stockName(low[0]), 14)) + (low.length > 1 ? " +" + (low.length - 1) : "") + "</button>");
      }
    }
    el.hidden = !parts.length;
    el.innerHTML = parts.join('<span class="ss-dot" aria-hidden="true">·</span>');
  }
  function statusAction(k) {
    if (k === "date") moreAction("date");
    else if (k === "due") moreAction("due");
    else if (k === "stock") withPin("stock", {}, () => { state.tab = "Shop"; state.shopSection = "stock"; render(); }, "stock");
  }
  function dueCountForMore() {
    const box = document.getElementById("dueStrip");
    if (!box || box.hidden) return 0;
    const m = /\((\d+)\)/.exec(box.querySelector(".ds-title") ? box.querySelector(".ds-title").textContent : "");
    return m ? Number(m[1]) : box.querySelectorAll(".ds-row").length;
  }
  function anyLayerOpen() {
    return ["help", "pinModal", "dlg", "confirmCard", "modal", "sheet", "fastPad", "searchSheet", "customSheet", "netSheet", "waRemindSheet", "bugReportSheet", "staffCalSheet", "upiQrSheet", "upiFolderSheet", "settings", "pledger", "moreSheet", "langSheet", "colorSheet", "iosSheet", "profileSheet"].some((id) => { const e = document.getElementById(id); return !!e && !e.hidden; });
  }
  /** v19.3: the layers that sit on the dim backdrop, top-most first (same order as the Back button). */
  const OVERLAYS = [["pinModal", () => closePin()], ["dlg", () => closeDlg(true)], ["confirmCard", () => closeConfirm()], ["modal", () => { closeModal(); resetDeleteButtons(); }], ["sheet", () => closeForm()], ["fastPad", () => closeFastPad()], ["searchSheet", () => closeSearch()], ["customSheet", () => closeCustom()], ["netSheet", () => closeNetSheet()], ["staffCalSheet", () => closeStaffCal()], ["upiQrSheet", () => { const q = document.getElementById("upiQrSheet"); if (q) q.hidden = true; hideBackdropIfFree(); }], ["upiFolderSheet", () => closeUpiFolder()], ["settings", () => closeSettings()], ["moreSheet", () => closeMore()], ["langSheet", () => closeLangSheet()], ["colorSheet", () => closeColorSheet()], ["iosSheet", () => closeIosSheet()], ["profileSheet", () => closeProfile()]];
  function hideBackdropIfFree() {
    const busy = OVERLAYS.some((o) => { const e = document.getElementById(o[0]); return !!e && !e.hidden; });
    if (!busy) document.getElementById("backdrop").hidden = true;
  }
  /** Tapping the dim backdrop closes only the top-most layer (a dialog over Settings closes the dialog, not Settings behind it). */
  function closeTopOverlay() {
    for (const o of OVERLAYS) {
      const e = document.getElementById(o[0]);
      if (e && !e.hidden) { o[1](); return true; }
    }
    return false;
  }
  function openMore() {
    renderSimple();
    document.getElementById("moreSheet").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  /* ================= v19.5: shop profile header, colour dots, profile sheet ================= */
  /** Today header: round photo (or the shop's first letter on the theme colour), the place under the name, "வணக்கம் <owner> 🙏". */
  function renderShopHead() {
    const photo = L.cleanShopPhoto(state.settings.shopPhoto);
    const letter = shopTitle() ? L.shopInitial(shopTitle()) : "🏪";
    for (const [imgId, letId] of [["shopAvImg", "shopAvLetter"], ["pfAvImg", "pfAvLetter"]]) {
      const img = document.getElementById(imgId), let1 = document.getElementById(letId);
      if (!img || !let1) continue;
      const src = imgId === "pfAvImg" && state.pfDraft ? state.pfDraft.photo : photo;
      if (src) { if (img.getAttribute("src") !== src) img.src = src; img.hidden = false; let1.hidden = true; }
      else { img.removeAttribute("src"); img.hidden = true; let1.hidden = false; let1.textContent = imgId === "pfAvImg" && state.pfDraft ? ((state.pfDraft.shop || shopTitle()) ? L.shopInitial(state.pfDraft.shop || shopTitle()) : "🏪") : letter; }
    }
    const av = document.getElementById("shopAv");
    if (av) av.classList.toggle("has-photo", !!photo);
    const place = document.getElementById("shopPlaceLine");
    if (place) { const t = L.cleanProfileText(state.settings.shopPlace, 60); place.textContent = t ? "📍 " + t : ""; place.hidden = !t; }
    const g = document.getElementById("greetLine");
    if (g) {
      const owner = L.cleanProfileText(state.settings.ownerName, 40);
      const who = owner ? ' <span data-user>' + escapeHtml(owner) + "</span>" : "";
      const word = P("வணக்கம்", "Hello");
      g.innerHTML = curLang() === "en"
        ? '<span class="g-ta">Hello' + who + " 🙏</span>"
        : '<span class="g-ta">' + escapeHtml(word) + who + ' 🙏</span><span class="g-en">· Hello</span>'; // v19.6: one line under the shop name; English inline, owner name not repeated
    }
  }
  /* v19.6: a new phone has no items — friendly card instead of an empty grid */
  /* v19.6: the voice hint and the type-box hint use the shop's own first item (or a neutral hint when there are none) */
  function itemHintName(m, l) {
    if (l === "en") return m.nameEn || m.nameTa;
    if (l === "ta") return m.nameTa || m.nameEn;
    const tr = L.itemLabel(m.nameTa, l);
    return tr && tr !== m.nameTa ? tr : (m.nameEn || m.nameTa);
  }
  function renderItemHints() {
    if (LEGACY_DEFAULTS) return; // older test fixture keeps the old "இட்லி 5" hints
    const l = curLang();
    const first = (state.settings.menu || []).find((m) => String(m.nameTa || m.nameEn || "").trim());
    const SAY = { ta: "சொல்லுங்க", en: "Say", hi: "बोलिए", mr: "बोला", gu: "બોલો", raj: "बोलो", te: "చెప్పండి", kn: "ಹೇಳಿ", ml: "പറയൂ", bn: "বলুন", bho: "बोलीं", awa: "बोला", mai: "बाजू" };
    const NEUTRAL = { ta: "பொருள் + எண்ணிக்கை", en: "item name + quantity", hi: "सामान का नाम + गिनती", mr: "मालाचे नाव + संख्या", gu: "વસ્તુ + સંખ્યા", raj: "सामान + गिनती", te: "వస్తువు + సంఖ్య", kn: "ವಸ್ತು + ಸಂಖ್ಯೆ", ml: "സാധനം + എണ്ണം", bn: "জিনিস + সংখ্যা", bho: "सामान + गिनती", awa: "सामान + गिनती", mai: "सामान + संख्या" };
    const loc = first ? itemHintName(first, l) + " 2" : NEUTRAL[l] || NEUTRAL.en;
    const enTxt = first ? (first.nameEn || first.nameTa) + " 2" : NEUTRAL.en;
    const hint = document.getElementById("micHint");
    if (hint) {
      hint.setAttribute("data-dyn", "1");
      hint.classList.toggle("mh-neutral", !first);
      const line = (SAY[l] || SAY.en) + ": " + loc;
      hint.innerHTML = '<span class="ta">' + escapeHtml(line) + "</span>" + (l === "en" ? "" : '<span class="en">' + escapeHtml("Say: " + enTxt) + "</span>");
    }
    const q = document.getElementById("quickEntry");
    if (q) {
      const ITEM = { ta: "பொருள்", en: "item", hi: "सामान", mr: "माल", gu: "વસ્તુ", raj: "सामान", te: "వస్తువు", kn: "ವಸ್ತು", ml: "സാധനം", bn: "জিনিস", bho: "सामान", awa: "सामान", mai: "सामान" };
      const ex = first ? loc + " · 50" : (ITEM[l] || "item") + " 2 · 50";
      const exEn = first ? enTxt + " · 50" : "item 2 · 50";
      q.setAttribute("placeholder", l === "en" ? (first ? ex : "item name + quantity · 50") : ex + " / " + exEn);
    }
  }
  function renderMenuEmpty() {
    const el = document.getElementById("menuEmpty");
    if (!el) return;
    el.hidden = !(state.tab === "Today" && !(state.settings.menu || []).length);
  }
  function addFirstItem() {
    if (gated("settings", {}, addFirstItem, "settings")) return;
    openSettings();
    openSetGroupFor("menuEditor");
    document.getElementById("addMenuItem").click();
    setTimeout(() => {
      const ins = document.querySelectorAll('#menuEditor input[data-k="nameTa"]');
      const last = ins[ins.length - 1];
      if (last) { try { last.scrollIntoView({ block: "center" }); } catch (e) { /* ignore */ } last.focus(); }
    }, 80);
  }
  function useTeaMenu() {
    const prev = (state.settings.menu || []).map((m) => ({ ...m }));
    state.settings.menu = L.defaultMenu();
    saveStore();
    render();
    state.undoEntry = null;
    state.undoAction = { kind: "settings", prev: { menu: prev } };
    toast(S("டீ கடை மெனு போட்டாச்சு ✓ (6 பொருள்)", "Tea stall menu added ✓ (6 items)"), { undo: true });
  }
  function renderProfileNudge() {
    const el = document.getElementById("profileNudge");
    if (!el) return;
    const due = !window.__KADAI_NO_INTRO__ && !DEMO && simpleOn() && state.tab === "Today" && L.profileNudgeDue(state.settings, (state.entries || []).length, !isDefaultShopName(state.settings.shopName));
    el.hidden = !due;
    document.body.classList.toggle("nudge-on", !!due); // one strip at a time: the shop-name card wins over Install
  }
  /* --- colour: 3 dots + "+" sheet (same setting as Settings → Theme) --- */
  function setAccent(acc) {
    const T = window.KadaiTheme;
    if (!T || !T.ACC[acc]) return;
    T.set({ mode: T.read().mode, accent: acc });
    syncTheme();
    syncColorSheet();
  }
  function syncColorSheet() {
    const T = window.KadaiTheme;
    if (!T) return;
    const m = T.read().mode;
    document.querySelectorAll("[data-cs-mode]").forEach((b) => { const on = b.getAttribute("data-cs-mode") === m; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  function openColorSheet() { syncTheme(); syncColorSheet(); document.getElementById("colorSheet").hidden = false; document.getElementById("backdrop").hidden = false; }
  function closeColorSheet() { document.getElementById("colorSheet").hidden = true; hideBackdropIfFree(); }
  /* --- profile sheet --- */
  function openProfile() {
    state.pfDraft = { photo: L.cleanShopPhoto(state.settings.shopPhoto), shop: isDefaultShopName(state.settings.shopName) ? "" : state.settings.shopName };
    document.getElementById("pfShop").value = state.pfDraft.shop;
    document.getElementById("pfOwner").value = state.settings.ownerName || "";
    document.getElementById("pfPlace").value = state.settings.shopPlace || "";
    syncProfilePhoto();
    document.getElementById("profileSheet").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  function closeProfile() {
    state.pfDraft = null;
    document.getElementById("profileSheet").hidden = true;
    hideBackdropIfFree();
    renderShopHead();
  }
  function syncProfilePhoto() {
    const d = state.pfDraft || {};
    document.getElementById("pfPhotoDel").hidden = !d.photo;
    renderShopHead();
  }
  function saveProfile() {
    const shop = L.cleanProfileText(document.getElementById("pfShop").value, 60);
    state.settings.shopName = shop || (LEGACY_DEFAULTS ? DEFAULT_SHOP_TA : "");
    state.settings.ownerName = L.cleanProfileText(document.getElementById("pfOwner").value, 40);
    state.settings.shopPlace = L.cleanProfileText(document.getElementById("pfPlace").value, 60);
    state.settings.shopPhoto = L.cleanShopPhoto(state.pfDraft && state.pfDraft.photo);
    state.settings.profileAsked = true;
    saveStore();
    closeProfile();
    render();
    toast(S("கடை விவரம் சேமிக்கப்பட்டது ✓", "Shop profile saved ✓"));
  }
  /** Camera / gallery photo → centre square, 256 px, JPEG ≤ ~30 KB (quality steps down until it fits). */
  function shrinkPhoto(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type || "image/")) { reject(new Error("not an image")); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const side = Math.min(img.naturalWidth, img.naturalHeight);
          const sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
          const c = document.createElement("canvas");
          c.width = 256; c.height = 256;
          const g = c.getContext("2d");
          g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, 256, 256);
          g.imageSmoothingQuality = "high";
          g.drawImage(img, sx, sy, side, side, 0, 0, 256, 256);
          let q = 0.82, out = c.toDataURL("image/jpeg", q);
          while (out.length > 40000 && q > 0.35) { q -= 0.08; out = c.toDataURL("image/jpeg", q); }
          URL.revokeObjectURL(url);
          resolve(out);
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
      img.src = url;
    });
  }
  /** 🎤 next to a field: one short phrase goes into that box (does not touch the sale / expense voice). */
  function dictateInto(id, btn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const inp = document.getElementById(id);
    if (!inp) return;
    if (!SR) { toast(S("இந்த போனில் குரல் இல்லை — தட்டச்சு செய்யுங்கள்", "Voice is not available here — please type")); inp.focus(); return; }
    if (state.listening) return;
    let rec;
    try { rec = new SR(); } catch (e) { inp.focus(); return; }
    rec.lang = recLang();
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    if (btn) btn.classList.add("rec-on");
    rec.onresult = (ev) => {
      const r = ev && ev.results && ev.results[0] && ev.results[0][0];
      const t = L.cleanProfileText(r && r.transcript ? String(r.transcript).replace(/[.।]+$/, "") : "", 60);
      if (t) { inp.value = t; inp.dispatchEvent(new Event("input", { bubbles: true })); }
    };
    rec.onend = rec.onerror = () => { if (btn) btn.classList.remove("rec-on"); };
    try { rec.start(); } catch (e) { if (btn) btn.classList.remove("rec-on"); }
  }
  function bindV195() {
    // v19.6: empty item list → "Add your item" / "Use tea stall menu"
    const mea = document.getElementById("menuEmptyAdd");
    if (mea) mea.addEventListener("click", addFirstItem);
    const met = document.getElementById("menuEmptyTea");
    if (met) met.addEventListener("click", useTeaMenu);
    const snm = document.getElementById("shopName");
    if (snm) snm.addEventListener("click", () => { if (!simpleOn() && snm.classList.contains("shop-ph")) openProfile(); });
    // v19.6: one-tap Simple ⇄ Full screen chip (going to Full uses the same PIN gate as ☰ More → Full screen)
    const cf = document.getElementById("chipFull");
    if (cf) cf.addEventListener("click", () => moreAction("classic"));
    const cs = document.getElementById("chipSimple");
    if (cs) cs.addEventListener("click", () => { state.settings.simpleUI = true; saveStore(); render(); toast(S("எளிய திரை ✓", "Simple screen ✓")); });
    const spb = document.getElementById("shopProfileBtn");
    if (spb) spb.addEventListener("click", () => openProfile());
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    const dots = document.getElementById("colorDots");
    if (dots) dots.addEventListener("click", (e) => {
      if (e.target.closest("#colorMore")) { openColorSheet(); return; }
      const b = e.target.closest("[data-accent]");
      if (b) setAccent(b.getAttribute("data-accent"));
    });
    const grid = document.getElementById("colorSheetGrid");
    if (grid) grid.addEventListener("click", (e) => { const b = e.target.closest("[data-accent]"); if (b) setAccent(b.getAttribute("data-accent")); });
    const modes = document.getElementById("colorSheetModes");
    if (modes) modes.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cs-mode]");
      const T = window.KadaiTheme;
      if (!b || !T) return;
      T.set({ mode: b.getAttribute("data-cs-mode"), accent: T.read().accent });
      syncTheme();
      syncColorSheet();
    });
    on("closeColorSheet", closeColorSheet);
    if (!window.KadaiTheme) { const d = document.getElementById("colorDots"); if (d) d.hidden = true; }
    window.addEventListener("kadai-theme", syncColorSheet);
    // profile
    on("shopAv", openProfile);
    const hid = document.getElementById("headId");
    if (hid) hid.addEventListener("click", () => { if (simpleOn()) openProfile(); });
    on("closeProfileSheet", closeProfile);
    on("pfSave", saveProfile);
    on("pfPhotoDel", () => { if (state.pfDraft) state.pfDraft.photo = ""; syncProfilePhoto(); });
    document.getElementById("pfPhotoInput").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      shrinkPhoto(f).then((data) => {
        if (!state.pfDraft) return;
        state.pfDraft.photo = L.cleanShopPhoto(data);
        if (!state.pfDraft.photo) toast(S("படம் பெரியது — வேறு படம் போடுங்க", "Photo too big — try another"));
        syncProfilePhoto();
      }).catch(() => toast(S("இந்தப் படத்தைத் திறக்க முடியவில்லை", "Could not open that photo")));
    });
    document.getElementById("pfShop").addEventListener("input", (e) => { if (state.pfDraft) { state.pfDraft.shop = e.target.value; renderShopHead(); } });
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-dictate]"); if (b) dictateInto(b.getAttribute("data-dictate"), b); });
    on("profileNudgeGo", () => { state.settings.profileAsked = true; saveStore(); renderProfileNudge(); openProfile(); });
    on("profileNudgeX", () => { state.settings.profileAsked = true; saveStore(); renderProfileNudge(); });
  }
  function closeMore() { document.getElementById("moreSheet").hidden = true; hideBackdropIfFree(); }
  function openLangSheet() {
    document.querySelectorAll("[data-quicklang]").forEach((x) => { const on = x.getAttribute("data-quicklang") === curLang(); x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    document.getElementById("langSheet").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  function closeLangSheet() { document.getElementById("langSheet").hidden = true; hideBackdropIfFree(); }
  function moreAction(key) {
    closeMore();
    if (key === "summary") setTab("Summary");
    else if (key === "shop") setTab("Shop");
    else if (key === "people") document.getElementById("btnPeople").click();
    else if (key === "due") { document.body.classList.add("show-due"); state.tab = "Today"; render(); const d = document.getElementById("dueStrip"); if (d && !d.hidden) { try { d.scrollIntoView({ block: "start" }); } catch (e) { /* ignore */ } } else toast(S("இன்று நினைவூட்டல் இல்லை", "No reminders today")); }
    else if (key === "date") { document.body.classList.add("show-date"); state.tab = "Today"; render(); const inp = document.getElementById("dateInput"); if (inp) { try { inp.focus(); if (inp.showPicker) inp.showPicker(); } catch (e) { /* ignore */ } } }
    else if (key === "backup") openSettingsAt("btnShareBackup");
    else if (key === "settings") openSettings();
    else if (key === "help") openHelp();
    else if (key === "guide") openGuide();
    else if (key === "theme") { const bt = document.getElementById("btnTheme"); if (bt) bt.click(); }
    else if (key === "install") installAction();
    else if (key === "profile") openProfile();
    else if (key === "classic") withPin("settings", {}, () => { state.settings.simpleUI = false; saveStore(); render(); toast(S("முழு திரை — அமைப்புகளில் மீண்டும் எளிய திரைக்கு மாற்றலாம்", "Full screen — switch back to the simple screen in Settings")); }, "settings");
  }

  /* shake: two strong shakes within 1.5 s (logic.createShakeDetector) → open voice entry; only while the app is open and visible */
  const SHAKE = { det: null, on: false, seen: false, timer: 0, lastFire: 0 };
  function shakeSupported() { return typeof window.DeviceMotionEvent !== "undefined"; }
  function onMotion(ev) {
    if (document.visibilityState !== "visible") return;
    const a = ev.acceleration && ev.acceleration.x != null ? ev.acceleration : null;
    const g = ev.accelerationIncludingGravity && ev.accelerationIncludingGravity.x != null ? ev.accelerationIncludingGravity : null;
    const src = a || g;
    if (!src) return;
    SHAKE.seen = true;
    if (SHAKE.det.feed(src.x, src.y, src.z, ev.timeStamp || performance.now(), !a)) onShake();
  }
  function onShake() {
    if (state.listening || anyLayerOpen() || state.voiceReview) return;
    SHAKE.lastFire = Date.now();
    buzz();
    openVoiceEntry("shake");
  }
  function syncShake() {
    const want = state.settings.shakeVoice === true && shakeSupported();
    if (want && !SHAKE.on) {
      SHAKE.det = L.createShakeDetector();
      window.addEventListener("devicemotion", onMotion);
      SHAKE.on = true;
      SHAKE.seen = false;
      clearTimeout(SHAKE.timer);
      // honest: if the phone never reports motion, say so under the toggle
      SHAKE.timer = setTimeout(() => { const n = document.getElementById("shakeNoSensor"); if (n) n.hidden = SHAKE.seen; }, 2500);
    } else if (!want && SHAKE.on) {
      window.removeEventListener("devicemotion", onMotion);
      SHAKE.on = false;
      clearTimeout(SHAKE.timer);
      const n = document.getElementById("shakeNoSensor"); if (n) n.hidden = true;
    }
  }
  window.__kadaiShake = { fire: () => onShake(), state: () => ({ on: SHAKE.on, lastFire: SHAKE.lastFire }) };
  /** Voice entry from a shake or the 🎤 home-screen shortcut: go to Today and start the mic (Chrome may still want one tap). */
  function openVoiceEntry(from) {
    if (state.tab !== "Today") { state.tab = "Today"; render(); }
    const mic = document.getElementById("micBig");
    try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
    if (mic) { mic.classList.remove("mic-call"); void mic.offsetWidth; mic.classList.add("mic-call"); setTimeout(() => mic.classList.remove("mic-call"), 3200); }
    if (!speechSupported()) { toast(S("குரல் இந்த போனில் இல்லை — கீழே தட்டச்சு செய்யுங்கள்", "Voice is not available here — type below")); return; }
    try { startListen(); } catch (e) { /* ignore */ }
    setTimeout(() => { if (!state.listening) toast(S("🎤 மைக் பொத்தானைத் தட்டிப் பேசுங்கள்", "🎤 Tap the mic and speak")); }, 1500);
    state.lastVoiceEntryFrom = from || "";
  }
  /** "?go=voice|sale|expense" from a home-screen shortcut: open that screen once, then clean the address. */
  function routeShortcut() {
    const go = L.shortcutRoute(location.search, location.hash);
    if (!go) return "";
    try { history.replaceState(history.state, "", location.pathname); } catch (e) { /* ignore */ }
    state.shortcutGo = go;
    setTimeout(() => {
      if (go === "sale") openForm({ mode: "add", type: "income" });
      else if (go === "expense") openForm({ mode: "add", type: "expense" });
      else openVoiceEntry("shortcut");
    }, 250);
    return go;
  }
  function bindV19() {
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    on("closeDayHome", () => { withPin("profit", {}, () => openCloseDay(), "profit"); });
    on("navMore", openMore);
    on("closeMore", closeMore);
    on("btnLangQuick", openLangSheet);
    on("closeLangSheet", closeLangSheet);
    on("btnBackupQuick", () => openSettingsAt("btnShareBackup"));
    document.getElementById("simpleStatus").addEventListener("click", (e) => { const b = e.target.closest("[data-ss]"); if (b) statusAction(b.getAttribute("data-ss")); });
    document.getElementById("moreList").addEventListener("click", (e) => { const b = e.target.closest("[data-more]"); if (b) moreAction(b.getAttribute("data-more")); });
    document.getElementById("quickLangGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-quicklang]"); if (!b) return; setLanguage(b.getAttribute("data-quicklang")); closeLangSheet(); });
    document.getElementById("setDefaultPay").addEventListener("change", (e) => { state.settings.defaultPay = e.target.value === "cash" ? "cash" : "upi"; state.menuPay = null; saveStore(); render(); });
    document.getElementById("setHaptics").addEventListener("change", (e) => { state.settings.haptics = !!e.target.checked; saveStore(); });
    document.getElementById("guideNext").addEventListener("click", guideNext);
    document.getElementById("guideSkip").addEventListener("click", closeGuide);
    document.getElementById("whatsNewOk").addEventListener("click", closeWhatsNew);
    document.getElementById("micCredit").addEventListener("click", () => document.getElementById("micBig").click());
    document.getElementById("btnKTypeToggle").addEventListener("click", () => setKTyping(document.getElementById("kQuickRow").hidden));
    const kSave = () => {
      const q = document.getElementById("kEntry");
      const text = q.value.trim();
      if (!text) { toast(S("ஒரு வரியில் எழுதுங்கள்", "Type one line first")); return; }
      if (runCommand(text, { source: "typed" })) { q.value = ""; setKTyping(false); }
    };
    document.getElementById("kQuickBtn").addEventListener("click", kSave);
    document.getElementById("kEntry").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); kSave(); } });
    document.getElementById("setSound").addEventListener("change", (e) => { state.settings.sound = !!e.target.checked; saveStore(); if (e.target.checked) ding(); });
    document.getElementById("setSpeakBack").addEventListener("change", (e) => { state.settings.speakBack = !!e.target.checked; saveStore(); if (e.target.checked) speak(P("இட்லி 5, 50 ரூபாய்", "Idli 5, 50 rupees")); });
    document.getElementById("btnTypeToggle").addEventListener("click", () => setTyping(!document.body.classList.contains("typing")));
    document.getElementById("nuRetry").addEventListener("click", () => { hideNotUnderstood(); document.getElementById("micBig").click(); });
    document.getElementById("nuType").addEventListener("click", () => { hideNotUnderstood(); setTyping(true); const q = document.getElementById("quickEntry"); const h = (document.getElementById("liveBox") || {}).textContent || ""; if (q && !q.value && state.finalText) q.value = state.finalText; });
    document.getElementById("nuClose").addEventListener("click", hideNotUnderstood);
    document.getElementById("toastPay").addEventListener("click", flipPayChip);
    document.getElementById("setShowItems").addEventListener("change", (e) => { state.settings.showItems = !!e.target.checked; saveStore(); render(); });
    document.getElementById("setSimpleUI").addEventListener("change", (e) => { state.settings.simpleUI = !!e.target.checked; saveStore(); render(); });
    document.getElementById("setShake").addEventListener("change", (e) => {
      const want = !!e.target.checked;
      const apply = (ok) => { state.settings.shakeVoice = want && ok; saveStore(); render(); if (want && !ok) toast(S("அசைவு அனுமதி கிடைக்கவில்லை", "Motion permission was not given")); };
      // iPhone Safari asks first; Android Chrome needs no permission
      if (want && window.DeviceMotionEvent && typeof window.DeviceMotionEvent.requestPermission === "function") {
        window.DeviceMotionEvent.requestPermission().then((r) => apply(r === "granted")).catch(() => apply(false));
      } else apply(true);
    });
    document.getElementById("dateInput").addEventListener("change", () => { setTimeout(() => { if (state.date === L.todayISO()) document.body.classList.remove("show-date"); renderSimple(); }, 0); });
    bindV199Retail();
  }

  /* ---------- v19.9 retail upgrade: Fast Numpad, Split Bill, Global Search, UPI Check, WA Self-Backup ---------- */
  let fastVal = "";
  function paintFastDisp() {
    const d = document.getElementById("fastDisp");
    if (d) d.textContent = formatMoney(Number(fastVal) || 0);
  }
  function openFastPad() {
    fastVal = "";
    const n = document.getElementById("fastNote"); if (n) n.value = "";
    paintFastDisp();
    showSplitPanel(false);
    document.getElementById("fastPad").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  function closeFastPad() {
    const el = document.getElementById("fastPad");
    if (el) el.hidden = true;
    hideBackdropIfFree();
  }
  function showSplitPanel(on) {
    const fm = document.getElementById("fastMain");
    const sb = document.getElementById("splitBox");
    if (fm) fm.hidden = !!on;
    if (sb) sb.hidden = !on;
    const err = document.getElementById("spErr"); if (err) err.textContent = "";
    if (on) {
      const a = Number(fastVal) || 0;
      const sc = document.getElementById("spCash");
      const su = document.getElementById("spUpi");
      const sr = document.getElementById("spCredit");
      const sn = document.getElementById("spNote");
      const fn = document.getElementById("fastNote");
      if (sc) sc.value = a > 0 ? String(a) : "";
      if (su) su.value = "";
      if (sr) sr.value = "";
      if (sn && fn) sn.value = fn.value;
      updateSplitTotal();
    }
  }
  function updateSplitTotal() {
    const c = Number((document.getElementById("spCash") || {}).value) || 0;
    const u = Number((document.getElementById("spUpi") || {}).value) || 0;
    const k = Number((document.getElementById("spCredit") || {}).value) || 0;
    const t = document.getElementById("spTotal");
    if (t) t.textContent = formatMoney(L.roundMoney(Math.max(0, c) + Math.max(0, u) + Math.max(0, k)));
  }
  function saveFastEntry(type, payMode) {
    const amt = L.roundMoney(Number(fastVal) || 0);
    if (!(amt > 0)) { toast(S("தொகையைப் போடுங்க", "Enter an amount")); return; }
    if (gated("add-entry", { date: state.date }, () => saveFastEntry(type, payMode), "addPast")) return;
    const note = ((document.getElementById("fastNote") || {}).value || "").trim();
    const item = note || (type === "income" ? "விற்பனை" : "செலவு");
    const res = ledger().add({ type, date: state.date, item, amount: amt, payMode, note });
    if (!res.ok || !res.entry) { toast(S("பதிவைச் சேமிக்க முடியவில்லை.", "Could not save this entry.")); return; }
    state.entries = res.entries;
    state.undoEntry = null;
    state.undoAction = { kind: "remove", id: res.entry.id };
    state.lastSavedIds = [res.entry.id];
    saveStore();
    markSaved([res.entry.id]);
    closeFastPad();
    render();
    toast(savedToast(formatMoney(amt) + (payMode === "upi" ? " · UPI" : "")), { undo: true, edit: true, ms: UNDO_MS });
    showPayChip([res.entry]);
  }
  function saveSplitBill() {
    const errEl = document.getElementById("spErr");
    const plan = L.buildSplitPlan({
      cash: (document.getElementById("spCash") || {}).value,
      upi: (document.getElementById("spUpi") || {}).value,
      credit: (document.getElementById("spCredit") || {}).value,
      customer: (document.getElementById("spCustomer") || {}).value,
      note: (document.getElementById("spNote") || {}).value,
      date: state.date
    });
    if (!plan.ok) {
      if (errEl) errEl.textContent = plan.error === "customer"
        ? S("கடனுக்கு வாடிக்கையாளர் பெயர் போடுங்க", "Enter customer name for credit")
        : S("தொகையைப் போடுங்க", "Enter an amount");
      return;
    }
    if (gated("add-entry", { date: state.date }, () => saveSplitBill(), "addPast")) return;
    const led = ledger();
    const ids = [];
    let last = null;
    for (const payload of plan.entries) {
      const r = led.add(payload);
      if (r.ok && r.entry) { ids.push(r.entry.id); last = r; }
    }
    if (!ids.length || !last) { toast(S("பதிவைச் சேமிக்க முடியவில்லை.", "Could not save this entry.")); return; }
    state.entries = last.entries;
    state.undoEntry = null;
    state.undoAction = { kind: "removeMany", ids: ids.slice(), wageIds: [] };
    state.lastSavedIds = ids.slice();
    saveStore();
    markSaved(ids);
    closeFastPad();
    render();
    buzz();
    toast(
      H("சேமிச்சாச்சு ✓", "Saved ✓") +
      '<div class="t-split" style="font-size:14px;font-weight:700;margin-top:2px">' + escapeHtml(formatMoney(plan.total)) + " · " + HN("பதிவுகள்", "entries", ids.length + " ", "") + "</div>",
      { html: true, undo: true, edit: true, ms: UNDO_MS }
    );
  }
  function openSearch() {
    const inp = document.getElementById("searchInput");
    if (inp) inp.value = "";
    renderSearch();
    document.getElementById("searchSheet").hidden = false;
    document.getElementById("backdrop").hidden = false;
    setTimeout(() => { if (inp && inp.focus) inp.focus(); }, 60);
  }
  function closeSearch() {
    const el = document.getElementById("searchSheet");
    if (el) el.hidden = true;
    hideBackdropIfFree();
  }
  function renderSearch() {
    const q = (document.getElementById("searchInput") || {}).value || "";
    const out = L.searchEntries(state.entries, q);
    const sum = document.getElementById("searchSum");
    if (sum) sum.textContent = `${out.rows.length} · +${formatMoney(out.income)} · −${formatMoney(out.expense)}`;
    const box = document.getElementById("searchList");
    if (!box) return;
    if (!out.rows.length) { box.innerHTML = `<div class="empty">${H("பொருந்திய பதிவு இல்லை", "No matching entries")}</div>`; return; }
    box.innerHTML = out.rows.slice(0, 80).map((e) => {
      const sign = e.type === "expense" ? "−" : "+";
      const cls = e.type === "expense" ? "ex" : "in";
      const title = escapeHtml(itemName(e.item) || e.note || (e.type === "expense" ? S("செலவு", "Expense") : S("வரவு", "Income")));
      const meta = [e.date, L.payModeOf(e).toUpperCase(), e.customerName].filter(Boolean).map(escapeHtml).join(" · ");
      return `<button type="button" class="search-row" data-sdate="${escapeHtml(e.date)}"><div class="sr-main"><div class="sr-t" data-user>${title}</div><div class="sr-m">${meta}</div></div><div class="sr-a ${cls}">${sign}${escapeHtml(formatMoney(e.amount))}</div></button>`;
    }).join("");
  }
  function bindV199Retail() {
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    on("btnFastPad", openFastPad);
    on("closeFastPad", closeFastPad);
    const fg = document.getElementById("fastGrid");
    if (fg) fg.addEventListener("click", (e) => {
      const b = e.target.closest("[data-fk]"); if (!b) return;
      const k = b.getAttribute("data-fk");
      if (k === "back") fastVal = fastVal.slice(0, -1);
      else if (fastVal.length < 7) fastVal = (fastVal === "0" ? "" : fastVal) + k;
      fastVal = fastVal.replace(/^0+/, "");
      paintFastDisp();
    });
    on("fastCash", () => saveFastEntry("income", "cash"));
    on("fastUpi", () => saveFastEntry("income", "upi"));
    on("fastExp", () => saveFastEntry("expense", "cash"));
    on("fastSplitOpen", () => showSplitPanel(true));
    on("spBack", () => showSplitPanel(false));
    on("spSave", saveSplitBill);
    for (const id of ["spCash", "spUpi", "spCredit"]) {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", updateSplitTotal);
    }
    on("btnSearchOpen", openSearch);
    on("closeSearchSheet", closeSearch);
    const si = document.getElementById("searchInput");
    if (si) si.addEventListener("input", renderSearch);
    const sl = document.getElementById("searchList");
    if (sl) sl.addEventListener("click", (e) => {
      const row = e.target.closest("[data-sdate]"); if (!row) return;
      const d = row.getAttribute("data-sdate");
      if (d) { state.date = d; state.tab = "Today"; closeSearch(); render(); }
    });
    on("upiCheckSave", saveUpiCheck);
    on("btnWaSelfBackup", () => {
      const txt = L.waBackupSummary(state.entries, state.settings, state.date);
      const url = "https://wa.me/?text=" + encodeURIComponent(txt);
      try { window.open(url, "_blank", "noopener"); } catch (e) { /* ignore */ }
      toast(S("WhatsApp திறக்கப்படுகிறது…", "Opening WhatsApp…"));
    });
    bindCustomSheet();
    bindFreeBackupFeedback();
    bindOfflineAndWordFixes();
    bindStaffComboUpi();
  }

  /* ---------- v20.3 staff-combo-upi: 1-tap calendar attendance, staff biodata edit, UPI folder + SMS paste + safe 30-day clear ---------- */
  function openStaffCal(staffId) {
    const member = (state.settings.staff || []).find((s) => s.id === staffId);
    if (!member) return;
    state.calStaffId = staffId;
    state.calYM = String(state.date || L.todayISO()).slice(0, 7);
    renderStaffCal();
    document.getElementById("staffCalSheet").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  function closeStaffCal() {
    const el = document.getElementById("staffCalSheet");
    if (el) el.hidden = true;
    hideBackdropIfFree();
  }
  function shiftCalMonth(delta) {
    const [y, m] = String(state.calYM || L.todayISO().slice(0, 7)).split("-").map(Number);
    const d = new Date(y, (m - 1) + delta, 1);
    state.calYM = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    renderStaffCal();
  }
  function renderStaffCal() {
    const member = (state.settings.staff || []).find((s) => s.id === state.calStaffId);
    if (!member) return;
    const ym = state.calYM || L.todayISO().slice(0, 7);
    const [y, m] = ym.split("-").map(Number);
    const titleEl = document.getElementById("staffCalTitle");
    if (titleEl) titleEl.textContent = member.name + " — " + P("வருகை", "Attendance");
    const mLabel = document.getElementById("calMonthLabel");
    if (mLabel) mLabel.textContent = new Date(y, m - 1, 1).toLocaleString(curLang() === "ta" ? "ta-IN" : "en-IN", { month: "long", year: "numeric" });
    const firstDow = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const map = (state.settings.staffAttendance && state.settings.staffAttendance[member.id]) || {};
    const today = L.todayISO();
    const markSym = { P: "✓", H: "½", A: "✗" };
    let html = "";
    for (let i = 0; i < firstDow; i++) html += `<span class="cal-day empty"></span>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = ym + "-" + String(d).padStart(2, "0");
      const mk = map[iso] || "";
      html += `<button type="button" class="cal-day${mk ? " m-" + mk : ""}${iso === today ? " today" : ""}" data-caldate="${iso}" aria-label="${iso} ${mk || "clear"}"><span>${d}</span><span class="cd-mark">${markSym[mk] || ""}</span></button>`;
    }
    document.getElementById("calGrid").innerHTML = html;
    const st = L.attendanceMonthStats(state.settings.staffAttendance, member.id, ym, member.dailyWage);
    document.getElementById("calSum").innerHTML = `
      <div>${escapeHtml(S("முழு", "Present"))}<b>${st.present}</b></div>
      <div>${escapeHtml(S("அரை", "Half"))}<b>${st.half}</b></div>
      <div>${escapeHtml(S("இல்லை", "Absent"))}<b>${st.absent}</b></div>
      <div>${escapeHtml(S("கூலி", "Pay"))}<b>${escapeHtml(formatMoney(st.payableAmount))}</b></div>`;
  }
  function openStaffEdit(staffId) {
    const m = (state.settings.staff || []).find((s) => s.id === staffId);
    if (!m) return;
    document.getElementById("wageForm").hidden = true;
    document.getElementById("staffForm").hidden = false;
    document.getElementById("staffFormError").textContent = "";
    document.getElementById("staffEditId").value = m.id;
    document.getElementById("staffName").value = m.name || "";
    document.getElementById("staffDaily").value = m.dailyWage ? String(m.dailyWage) : "";
    document.getElementById("staffWeekly").value = m.weeklyWage ? String(m.weeklyWage) : "";
    document.getElementById("staffPhone").value = m.phone || "";
    document.getElementById("staffIdLast4").value = m.idLast4 || "";
    document.getElementById("staffAddress").value = m.address || "";
    document.getElementById("staffEmergency").value = m.emergency || "";
    document.getElementById("staffName").focus();
  }

  function openUpiFolder() {
    state.upiParsedDraft = null;
    const p = document.getElementById("upiPastePreview"); if (p) { p.hidden = true; p.textContent = ""; }
    const sb = document.getElementById("upiPasteSave"); if (sb) sb.hidden = true;
    renderUpiFolder();
    document.getElementById("upiFolderSheet").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  function closeUpiFolder() {
    const el = document.getElementById("upiFolderSheet");
    if (el) el.hidden = true;
    hideBackdropIfFree();
  }
  function renderUpiFolder() {
    const q = String((document.getElementById("upiFolderSearch") || {}).value || "").trim().toLowerCase();
    const allUpi = (state.entries || []).filter((e) => e && !e.deleted && e.type === "income" && L.payModeOf(e) === "upi");
    const bytes = allUpi.reduce((s, e) => s + JSON.stringify(e).length, 0);
    const plan = L.planUpiClear30(state.entries, state.settings.upiDailyTotals, L.todayISO(), 30);
    const statEl = document.getElementById("upiFolderStats");
    if (statEl) statEl.textContent = `${allUpi.length} ${S("UPI பதிவுகள்", "UPI entries")} · ~${(bytes / 1024).toFixed(1)} KB · ${plan.olderCount} ${S("30+ நாள் பழையது", "older than 30 days")}`;
    const shown = allUpi
      .filter((e) => !q || String(e.item || "").toLowerCase().includes(q) || String(e.note || "").toLowerCase().includes(q) || String(e.amount || "").includes(q) || String(e.date || "").includes(q))
      .slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
      .slice(0, 120);
    const listEl = document.getElementById("upiFolderList");
    if (listEl) {
      listEl.innerHTML = shown.length ? shown.map((e) => {
        const who = e.item || e.note || "UPI";
        let tStr = "";
        if (e.createdAt) { try { tStr = new Date(e.createdAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Calcutta", hour: "2-digit", minute: "2-digit" }); } catch (err) { tStr = ""; } }
        const when = [e.date, tStr].filter(Boolean).join(" · ");
        return `<div class="search-row" data-sdate="${escapeHtml(e.date || "")}"><div class="sr-main"><div class="sr-t">${escapeHtml(who)}</div><div class="sr-m">${escapeHtml(when)}</div></div><div class="sr-a in">+${escapeHtml(formatMoney(e.amount))}</div></div>`;
      }).join("") : `<div class="help" style="padding:10px 2px">${escapeHtml(S("UPI பதிவு இல்லை.", "No UPI entries yet."))}</div>`;
    }
    const archKeys = Object.keys(state.settings.upiDailyTotals || {}).sort();
    const archEl = document.getElementById("upiDailyArchiveInfo");
    if (archEl) archEl.textContent = archKeys.length ? `${S("பாதுகாக்கப்பட்ட தினசரி UPI மொத்தம்", "Saved daily UPI totals")}: ${archKeys.length} ${S("நாட்கள்", "days")}` : "";
    const clrBtn = document.getElementById("upiClear30");
    if (clrBtn) clrBtn.disabled = plan.olderCount === 0;
  }
  function bindStaffComboUpi() {
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    const sl = document.getElementById("staffList");
    if (sl) sl.addEventListener("click", (e) => {
      const att = e.target.closest("[data-staff-att]");
      if (att) { openStaffCal(att.getAttribute("data-staff-att")); return; }
      const ed = e.target.closest("[data-staff-edit]");
      if (ed) { openStaffEdit(ed.getAttribute("data-staff-edit")); }
    });
    const addBtn = document.getElementById("btnAddStaff");
    if (addBtn) addBtn.addEventListener("click", () => {
      for (const id of ["staffEditId", "staffPhone", "staffIdLast4", "staffAddress", "staffEmergency"]) {
        const el = document.getElementById(id); if (el) el.value = "";
      }
    });
    on("closeStaffCal", closeStaffCal);
    on("staffCalDone", closeStaffCal);
    on("calPrev", () => shiftCalMonth(-1));
    on("calNext", () => shiftCalMonth(1));
    on("calGrid", (e) => {
      const btn = e.target.closest("[data-caldate]");
      if (!btn || !state.calStaffId) return;
      const iso = btn.getAttribute("data-caldate");
      if (iso > L.todayISO()) { toast(S("எதிர்கால தேதியில் குறிக்க முடியாது", "Cannot mark future dates")); return; }
      const all = L.normalizeAttendance(state.settings.staffAttendance);
      if (!all[state.calStaffId]) all[state.calStaffId] = {};
      const next = L.nextAttendanceMark(all[state.calStaffId][iso] || "");
      if (next) all[state.calStaffId][iso] = next;
      else delete all[state.calStaffId][iso];
      state.settings.staffAttendance = all;
      saveStore();
      renderStaffCal();
      renderStaff();
    });
    on("btnUpiFolder", openUpiFolder);
    on("closeUpiFolder", closeUpiFolder);
    on("upiFolderDone", closeUpiFolder);
    const uiSearch = document.getElementById("upiFolderSearch");
    if (uiSearch) uiSearch.addEventListener("input", renderUpiFolder);
    on("upiPasteRead", () => {
      const raw = String((document.getElementById("upiPasteInput") || {}).value || "").trim();
      const parsed = L.parseUpiSms(raw);
      const prev = document.getElementById("upiPastePreview");
      const saveBtn = document.getElementById("upiPasteSave");
      if (!parsed.ok) {
        state.upiParsedDraft = null;
        if (prev) {
          prev.hidden = false;
          prev.textContent = parsed.reason === "outgoing-or-failed"
            ? S("இது செலவு / தோல்வியுற்ற SMS — வரவாக சேமிக்கப்படவில்லை", "Outgoing or failed payment SMS — not logged as income")
            : S("தொகை புரியவில்லை — SMS-ஐச் சரிபார்க்கவும்", "Could not read amount — check the pasted SMS");
        }
        if (saveBtn) saveBtn.hidden = true;
        return;
      }
      state.upiParsedDraft = parsed;
      const targetDate = state.date || L.todayISO();
      const dupe = (state.entries || []).find((e) => e && !e.deleted && e.type === "income" && L.payModeOf(e) === "upi" && e.date === targetDate && Number(e.amount) === Number(parsed.amount));
      if (prev) {
        prev.hidden = false;
        prev.textContent = `₹${parsed.amount} · ${parsed.who || "UPI"}${parsed.time ? " · " + parsed.time : ""}` + (dupe ? " — ⚠️ " + S("இதே தொகையில் ஏற்கெனவே UPI பதிவு உள்ளது", "Possible duplicate: same ₹ UPI entry exists today") : "");
      }
      if (saveBtn) saveBtn.hidden = false;
    });
    on("upiPasteSave", () => {
      const d = state.upiParsedDraft;
      if (!d || !d.ok) return;
      const targetDate = state.date || L.todayISO();
      const dupe = (state.entries || []).find((e) => e && !e.deleted && e.type === "income" && L.payModeOf(e) === "upi" && e.date === targetDate && Number(e.amount) === Number(d.amount));
      const led = ledger();
      const res = led.add({ type: "income", date: targetDate, item: d.who || "UPI", qty: 1, unit: "எண்ணிக்கை", amount: d.amount, payMode: "upi", note: d.time ? "UPI " + d.time : "UPI SMS" });
      if (!res.ok) { toast(S("சேமிக்க முடியவில்லை", "Could not save")); return; }
      state.entries = led.all();
      state.upiParsedDraft = null;
      const inp = document.getElementById("upiPasteInput"); if (inp) inp.value = "";
      const prev = document.getElementById("upiPastePreview"); if (prev) prev.hidden = true;
      const saveBtn = document.getElementById("upiPasteSave"); if (saveBtn) saveBtn.hidden = true;
      saveStore();
      render();
      renderUpiFolder();
      toast(dupe ? S("சேமிக்கப்பட்டது (ஒரே தொகை மீண்டும் உள்ளதா?) ✓", "Saved — same ₹ entry already existed today ✓") : savedToast("UPI"));
    });
    on("upiClear30", () => {
      const plan = L.planUpiClear30(state.entries, state.settings.upiDailyTotals, L.todayISO(), 30);
      if (!plan.olderCount) return;
      const body = `<div class="modal-q">${H("30 நாளுக்கு முந்தைய UPI பதிவுகளை சுருக்கவா?", "Archive UPI entries older than 30 days?")}</div>
        <div class="modal-warn">${escapeHtml(plan.olderCount + " " + S("பதிவுகள் தினசரி மொத்தமாகச் சுருக்கப்படும்", "entries archived into daily totals") + " (~" + (plan.freedBytes / 1024).toFixed(1) + " KB). " + S("தினசரி மொத்தம் பாதுகாக்கப்படும். முதலில் காப்பு எடுக்கவும்!", "Daily totals stay saved. Back up first!"))}</div>`;
      openDlg(body, [
        { html: H("வேண்டாம்", "Cancel"), cls: "ghost", cancel: true },
        { html: H("ஆம், சுருக்கு", "Yes, archive"), cls: "danger", fn: () => {
          const drop = new Set(plan.removeIds);
          const nowIso = new Date().toISOString();
          // Keep full tombstones (including updatedAt) so backup merges never resurrect cleared entries,
          // and add/update a live rollup entry per day (unique id for new rollups so deleted old rollups never drop newer ones!).
          const keptEntries = [];
          const coveredByDate = {};
          const coverMapByDate = {};
          for (const e of state.entries || []) {
            if (drop.has(e.id)) {
              state.tombs = (state.tombs || []).concat([{ ...e, deleted: true, deletedAt: nowIso, updatedAt: nowIso, archivedUpi: true }]);
              if (e.date) {
                if (!coveredByDate[e.date]) coveredByDate[e.date] = [];
                if (!coverMapByDate[e.date]) coverMapByDate[e.date] = {};
                coveredByDate[e.date].push(e.id);
                coverMapByDate[e.date][e.id] = L.roundMoney(Number(e.amount) || 0);
              }
            } else {
              keptEntries.push(e);
            }
          }
          for (const d of Object.keys(plan.byDate || {})) {
            const info = plan.byDate[d];
            const addedIds = coveredByDate[d] || [];
            const addedMap = coverMapByDate[d] || {};
            const prevIdx = keptEntries.findIndex((x) => x && !x.deleted && x.isUpiRollup && x.date === d);
            if (prevIdx >= 0) {
              const prev = keptEntries[prevIdx];
              const mergedCovers = Array.from(new Set([].concat(Array.isArray(prev.covers) ? prev.covers : [], addedIds)));
              const mergedMap = { ...(prev.coverMap && typeof prev.coverMap === "object" ? prev.coverMap : {}), ...addedMap };
              keptEntries[prevIdx] = { ...prev, amount: L.roundMoney((Number(prev.amount) || 0) + info.total), covers: mergedCovers, coverMap: mergedMap, updatedAt: nowIso };
            } else {
              const rid = "upi-rollup-" + d + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
              keptEntries.push({ id: rid, type: "income", date: d, item: S("UPI தினசரி மொத்தம்", "Daily UPI total"), qty: 1, unit: "எண்ணிக்கை", amount: info.total, payMode: "upi", isUpiRollup: true, covers: addedIds, coverMap: addedMap, createdAt: nowIso, updatedAt: nowIso, note: info.count + " entries" });
            }
          }
          state.entries = keptEntries;
          state.settings.upiDailyTotals = plan.nextDailyTotals;
          saveStore();
          render();
          renderUpiFolder();
          toast(S("பழைய UPI பதிவுகள் சுருக்கப்பட்டன ✓", "Old UPI entries archived into daily totals ✓"));
        } }
      ], { stack: true });
    });

    const renderUpiQr = () => {
      const idEl = document.getElementById("upiQrId");
      const amtEl = document.getElementById("upiQrAmt");
      const svgEl = document.getElementById("upiQrSvg");
      const imgEl = document.getElementById("upiQrImgPreview");
      const clrEl = document.getElementById("upiQrImgClear");
      const uriEl = document.getElementById("upiQrUri");
      const hasCustomImg = !!(state.settings && state.settings.shopQrImg);
      if (imgEl) { imgEl.hidden = !hasCustomImg; if (hasCustomImg) imgEl.src = state.settings.shopQrImg; }
      if (clrEl) clrEl.hidden = !hasCustomImg;
      if (svgEl) svgEl.hidden = hasCustomImg;
      const pa = idEl ? idEl.value.trim() : "";
      const amParsed = amtEl && L.parseUpiAmount ? L.parseUpiAmount(amtEl.value) : null;
      const am = amParsed ? (amParsed.ok && !amParsed.empty ? amParsed.value : 0) : (amtEl && Number.isFinite(Number(amtEl.value)) && Number(amtEl.value) > 0 ? Number(amtEl.value) : 0);
      const uri = L.buildUpiUri ? L.buildUpiUri(pa, shopTitle(), am) : "";
      const svgHtml = uri && L.qrSvg ? L.qrSvg(uri) : "";
      if (svgEl && !hasCustomImg) svgEl.innerHTML = svgHtml;
      if (uriEl) uriEl.textContent = hasCustomImg ? (S("சொந்த QR படம் — வாடிக்கையாளர் தொகையைத் தானே போட வேண்டும்", "Custom photo QR — customer enters amount in their app") + (am > 0 ? " (" + formatMoney(am) + ")" : "")) : (!uri ? S("சரியான UPI ID போடவும் (உதா. name@okaxis)", "Enter a valid UPI ID (e.g. name@okaxis)") : (!svgHtml ? S("UPI ID மிக நீளம் — சுருக்கமான ID போடவும்", "UPI ID too long for QR") : uri));
      document.querySelectorAll("#upiQrChips [data-qramt]").forEach((b) => {
        b.classList.toggle("on", Number(b.getAttribute("data-qramt") || 0) === am);
      });
    };
    const openUpiQr = () => {
      if (typeof closeMore === "function") closeMore();
      const uf = document.getElementById("upiFolderSheet");
      if (uf) uf.hidden = true;
      const qr = document.getElementById("upiQrSheet");
      if (!qr) return;
      const idEl = document.getElementById("upiQrId");
      if (idEl) idEl.value = state.settings.shopUpiId || "";
      qr.hidden = false;
      const bd = document.getElementById("backdrop");
      if (bd) bd.hidden = false;
      renderUpiQr();
    };
    const closeUpiQr = () => {
      const qr = document.getElementById("upiQrSheet");
      if (qr) qr.hidden = true;
      hideBackdropIfFree();
    };
    on("btnShopQr", openUpiQr);
    on("btnHomeQr", openUpiQr);
    on("btnHeaderQr", openUpiQr);
    on("btnQrToSms", () => {
      closeUpiQr();
      openUpiFolder();
    });
    on("closeUpiQr", closeUpiQr);
    on("upiQrDone", closeUpiQr);
    const idInp = document.getElementById("upiQrId");
    if (idInp) idInp.addEventListener("input", () => {
      state.settings.shopUpiId = idInp.value.trim().slice(0, 80);
      saveStore();
      renderUpiQr();
    });
    const amtInp = document.getElementById("upiQrAmt");
    if (amtInp) amtInp.addEventListener("input", renderUpiQr);
    const qrChips = document.getElementById("upiQrChips");
    if (qrChips) qrChips.addEventListener("click", (e) => {
      const b = e.target.closest("[data-qramt]");
      if (!b || !amtInp) return;
      amtInp.value = b.getAttribute("data-qramt") || "";
      renderUpiQr();
    });
    const fitQrPhoto = (file) => new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = () => reject(new Error("read"));
      r.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("img"));
        img.onload = () => {
          const cap = L.SHOP_PHOTO_MAX || 60000;
          for (const max of [512, 420, 340, 280]) {
            const sc = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
            const w = Math.max(1, Math.round((img.width || 1) * sc));
            const h = Math.max(1, Math.round((img.height || 1) * sc));
            const c = document.createElement("canvas"); c.width = w; c.height = h;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            const png = c.toDataURL("image/png");
            if (png.length <= cap) { resolve(png); return; }
            const jpg = c.toDataURL("image/jpeg", 0.9);
            if (jpg.length <= cap) { resolve(jpg); return; }
          }
          resolve("");
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
    const qrImgInp = document.getElementById("upiQrImgInput");
    if (qrImgInp) qrImgInp.addEventListener("change", async () => {
      const file = qrImgInp.files && qrImgInp.files[0];
      qrImgInp.value = "";
      if (!file) return;
      try {
        const dataUrl = await fitQrPhoto(file);
        if (!dataUrl) { toast(S("படத்தைத் திறக்க முடியவில்லை", "Could not open that photo")); return; }
        state.settings.shopQrImg = dataUrl;
        saveStore();
        renderUpiQr();
      } catch { toast(S("படத்தைத் திறக்க முடியவில்லை", "Could not open that photo")); }
    });
    on("upiQrImgClear", () => {
      state.settings.shopQrImg = "";
      saveStore();
      renderUpiQr();
    });
    on("upiQrPaid", () => {
      const paidBtn = document.getElementById("upiQrPaid");
      if (paidBtn && paidBtn.disabled) return;
      if (paidBtn) { paidBtn.disabled = true; setTimeout(() => { paidBtn.disabled = false; }, 600); }
      const rawAm = Number(amtInp && amtInp.value);
      const am = Number.isFinite(rawAm) && rawAm > 0 && rawAm <= 10000000 ? L.roundMoney(rawAm) : 0;
      if (!am) { toast(S("சரியான தொகை போடவும் (எ.கா. 120)", "Enter a valid amount (e.g. 120)")); return; }
      const targetDate = state.date || L.todayISO();
      if (gated("add-entry", { date: targetDate }, () => document.getElementById("upiQrPaid")?.click(), "addPast")) return;
      const led = ledger();
      const res = led.add({ type: "income", date: state.date || L.todayISO(), item: S("UPI QR", "UPI QR"), qty: 1, unit: "எண்ணிக்கை", amount: am, payMode: "upi" });
      if (res.ok) {
        if (amtInp) amtInp.value = "";
        closeUpiQr();
        if (typeof closeMore === "function") closeMore();
        if (state.tab !== "Today") setTab("Today");
        applyLedger(res, savedToast("UPI QR"));
      }
    });
  }

  /* ---------- v20.2 offline-guide-wordfix: Live Online/Offline chip, info sheet, custom offline word fixes & Vivid colour mode ---------- */
  function syncNetStatusUI() {
    const online = typeof navigator === "undefined" || navigator.onLine !== false;
    const chip = document.getElementById("netChip");
    const cTa = document.getElementById("netChipTa");
    const cEn = document.getElementById("netChipEn");
    const bar = document.getElementById("netStatusBar");
    const bTa = document.getElementById("netStatusTa");
    const bEn = document.getElementById("netStatusEn");
    if (chip) chip.classList.toggle("is-offline", !online);
    if (cTa) cTa.textContent = online ? P("ஆன்லைன்", "Online") : P("ஆஃப்லைன்", "Offline");
    if (cEn) { cEn.textContent = online ? "Online" : "Offline"; cEn.hidden = curLang() === "en"; }
    if (bar) bar.classList.toggle("off", !online);
    if (bTa) bTa.textContent = online ? P("இணையம் உள்ளது", "Online now") : P("இணையம் இல்லை — ஆஃப்லைன் முறை", "No internet — Offline mode");
    if (bEn) { bEn.textContent = online ? "Online now" : "No internet — Offline mode"; bEn.hidden = curLang() === "en"; }
  }
  function renderWordFixes() {
    const box = document.getElementById("wfList");
    if (!box) return;
    const list = L.normalizeWordFixes(state.settings.wordFixes);
    state.settings.wordFixes = list;
    if (!list.length) {
      box.innerHTML = `<div class="help" style="margin:2px 0">${escapeHtml(S("இன்னும் சொல் திருத்தம் இல்லை.", "No word fixes yet."))}</div>`;
      return;
    }
    box.innerHTML = list.map((w, i) => `<div class="wf-item"><span>${escapeHtml(w.from)}<span class="wf-arrow">→</span>${escapeHtml(w.to)}</span><button type="button" data-wf-del="${i}" aria-label="${escapeHtml(S("நீக்கு", "Delete"))}">×</button></div>`).join("");
  }
  function applyVividPref() {
    const on = state.settings.vividMode === true;
    document.documentElement.setAttribute("data-vivid", on ? "on" : "off");
    document.querySelectorAll("#cuVivid [data-vivid]").forEach((b) => {
      const act = (b.getAttribute("data-vivid") === "on") === on;
      b.classList.toggle("on", act);
      b.setAttribute("aria-pressed", act ? "true" : "false");
    });
  }
  function openNetSheet() {
    syncNetStatusUI();
    renderWordFixes();
    document.getElementById("netSheet").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  function closeNetSheet() {
    const el = document.getElementById("netSheet");
    if (el) el.hidden = true;
    hideBackdropIfFree();
  }
  function bindOfflineAndWordFixes() {
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    on("netChip", openNetSheet);
    on("closeNetSheet", closeNetSheet);
    on("netDone", closeNetSheet);
    on("wfAdd", () => {
      const wi = document.getElementById("wfWrong");
      const ri = document.getElementById("wfRight");
      const from = String((wi && wi.value) || "").trim();
      const to = String((ri && ri.value) || "").trim();
      if (!from || !to) { toast(S("இரண்டு வார்த்தைகளையும் போடுங்கள்", "Enter both words")); return; }
      if (from.toLowerCase() === to.toLowerCase()) { toast(S("வெவ்வேறு வார்த்தை போடுங்கள்", "Enter a different correction")); return; }
      state.settings.wordFixes = L.normalizeWordFixes([{ from, to }, ...(state.settings.wordFixes || [])]);
      saveStore();
      if (wi) wi.value = "";
      if (ri) ri.value = "";
      renderWordFixes();
      toast(S("சேமிச்சாச்சு ✓", "Saved ✓"));
    });
    on("wfList", (e) => {
      const del = e.target.closest("[data-wf-del]");
      if (!del) return;
      const idx = Number(del.getAttribute("data-wf-del"));
      const list = L.normalizeWordFixes(state.settings.wordFixes);
      if (idx >= 0 && idx < list.length) {
        list.splice(idx, 1);
        state.settings.wordFixes = list;
        saveStore();
        renderWordFixes();
      }
    });
    on("cuVivid", (e) => {
      const b = e.target.closest("[data-vivid]"); if (!b) return;
      state.settings.vividMode = b.getAttribute("data-vivid") === "on";
      saveStore();
      applyVividPref();
    });
    window.addEventListener("online", syncNetStatusUI);
    window.addEventListener("offline", syncNetStatusUI);
    syncNetStatusUI();
    renderWordFixes();
    applyVividPref();
  }

  /* ---------- v20.1 free-backup-feedback: Daily backup reminder time, WhatsApp Feedback (no private data), colour shortcut ---------- */
  function syncBackupRemindUI() {
    const val = /^\d{2}:\d{2}$/.test(String(state.settings.backupRemindTime || "")) ? String(state.settings.backupRemindTime) : "";
    const inp = document.getElementById("backupRemindTime");
    if (inp) inp.value = val;
    document.querySelectorAll("#backupRemindChips [data-bktime]").forEach((b) => {
      const on = b.getAttribute("data-bktime") === val;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function buildFeedbackText() {
    const theme = (document.documentElement.getAttribute("data-theme") || "light");
    const accent = (document.documentElement.getAttribute("data-accent") || "mono");
    const lay = state.settings.entryLayout === "dock" ? "dock" : "mic";
    const ms = /^(sm|md|lg)$/.test(state.settings.micSize) ? state.settings.micSize : "md";
    const ts = state.settings.textSize === "big" ? "big" : "normal";
    return [
      "Kadai Tracker feedback",
      "Build: " + String(window.KADAI_BUILD || "dev"),
      "Lang: " + curLang(),
      "Theme: " + theme + " / " + accent,
      "Layout: " + lay + " / Mic: " + ms + " / Text: " + ts,
      "---",
      "My suggestion / issue: "
    ].join("\n");
  }
  function bindFreeBackupFeedback() {
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    on("backupRemindChips", (e) => {
      const b = e.target.closest("[data-bktime]"); if (!b) return;
      state.settings.backupRemindTime = b.getAttribute("data-bktime") || "";
      state.settings.backupRemindDismissedDate = null;
      saveStore();
      syncBackupRemindUI();
      renderBanners();
      toast(state.settings.backupRemindTime ? S("நினைவூட்டல் அமைக்கப்பட்டது ✓", "Reminder set ✓") : S("நினைவூட்டல் நிறுத்தப்பட்டது", "Reminder turned off"));
    });
    const inp = document.getElementById("backupRemindTime");
    if (inp) inp.addEventListener("change", () => {
      const v = String(inp.value || "").trim();
      state.settings.backupRemindTime = /^\d{2}:\d{2}$/.test(v) ? v : "";
      state.settings.backupRemindDismissedDate = null;
      saveStore();
      syncBackupRemindUI();
      renderBanners();
    });
    on("cuOpenColors", () => { closeCustom(); openColorSheet(); });
    on("btnFeedbackWa", () => {
      const txt = buildFeedbackText();
      const url = "https://wa.me/?text=" + encodeURIComponent(txt);
      try { window.open(url, "_blank", "noopener"); } catch (e) { /* ignore */ }
      toast(S("WhatsApp திறக்கப்படுகிறது…", "Opening WhatsApp…"));
    });
    syncBackupRemindUI();
    try { bindV22Features(); } catch (e) { captureErr("BOOT", e && e.message); }
    setInterval(() => {
      if (!document.hidden && /^\d{2}:\d{2}$/.test(String(state.settings.backupRemindTime || ""))) renderBanners();
    }, 60000);
  }
  /* =====================================================================
   * v22: Global error ring buffer, IndexedDB mirror, Install/Open-Web,
   *      WhatsApp Reminder Scheduler & Delivery Log, Voice/Text Bug Report
   * ===================================================================== */
  const KADAI_ERR_LOGS = [];
  const KADAI_WEB_URL = "https://galla.rajalabs.in/";
  let bugShotFile = null;
  function captureErr(kind, msg) {
    try {
      const line = "[" + new Date().toISOString().slice(11, 19) + " " + kind + "] " + String(msg || "").slice(0, 200);
      KADAI_ERR_LOGS.push(line);
      if (KADAI_ERR_LOGS.length > 15) KADAI_ERR_LOGS.shift();
    } catch (e) { /* ignore */ }
  }
  try {
    window.addEventListener("error", (ev) => captureErr("ERR", (ev && ev.message) || "runtime error"));
    window.addEventListener("unhandledrejection", (ev) => captureErr("PROMISE", (ev && ev.reason && (ev.reason.message || ev.reason)) || "rejected"));
  } catch (e) { /* ignore */ }

  let _idbHandle = null;
  function idbOpen() {
    if (_idbHandle) return Promise.resolve(_idbHandle);
    if (typeof indexedDB === "undefined") return Promise.reject(new Error("no idb"));
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open("kadai-idb-v1", 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("mirror")) db.createObjectStore("mirror");
        };
        req.onsuccess = () => { _idbHandle = req.result; state.idbOk = true; resolve(_idbHandle); };
        req.onerror = () => reject(req.error || new Error("idb err"));
      } catch (e) { reject(e); }
    });
  }
  function idbMirrorSave(es, ss) {
    if (DEMO) return;
    idbOpen().then((db) => {
      const tx = db.transaction("mirror", "readwrite");
      const st = tx.objectStore("mirror");
      st.put({ at: Date.now(), entries: es, settings: ss }, "latest");
    }).catch(() => { /* optional mirror */ });
    if (navigator.storage && navigator.storage.estimate && !state.storageQuotaChecked) {
      state.storageQuotaChecked = true;
      navigator.storage.estimate().then((est) => {
        if (est && est.quota) state.storageQuotaMb = Math.round(est.quota / (1024 * 1024));
      }).catch(() => { /* ignore */ });
    }
  }

  function openWebVersion() {
    const base = /^https?:$/.test(location.protocol) ? (location.origin + location.pathname) : KADAI_WEB_URL;
    const url = (base.includes("galla.rajalabs.in") ? base : KADAI_WEB_URL) + "?from=pwa";
    try {
      const w = window.open(url, "_blank", "noopener");
      if (!w) location.href = url;
    } catch (e) { location.href = url; }
    toast(S("வெப் பதிப்பு திறக்கப்படுகிறது…", "Opening web version…"));
  }
  function syncInstallOrWebPill() {
    const btn = document.getElementById("btnInstallOrWeb");
    const txt = document.getElementById("pwaChipTxt");
    const dot = document.getElementById("waRemindDot");
    if (btn && txt) {
      const standalone = isStandalone();
      btn.classList.toggle("is-web", standalone);
      if (standalone) {
        txt.textContent = P("வெப்", "Web");
        btn.setAttribute("aria-label", S("வெப் பதிப்பைத் திற", "Open Web Version"));
      } else {
        txt.textContent = P("நிறுவு", "Install");
        btn.setAttribute("aria-label", S("App-ஆ போடு", "Install App"));
      }
    }
    if (dot) {
      const tm = String(state.settings.backupRemindTime || "").trim();
      const due = typeof dailyBackupRemindDue === "function" && dailyBackupRemindDue();
      dot.hidden = !tm;
      dot.classList.toggle("pending", !!due);
    }
  }
  function triggerInstallOrWeb() {
    try {
      if (isStandalone()) { openWebVersion(); return; }
      if (state.installEvt) { installAction(); return; }
      if (state.iosInstall) { openIosSheet(); return; }
      openDlg(
        '<div class="modal-q">' + H("App-ஆ போடு (Chrome)", "Install App (Chrome)") + '</div>' +
        '<div class="modal-warn">' + escapeHtml(S(
          "Chrome மேலே வலதுபுறம் உள்ள ⋮ (மூன்று புள்ளி) பட்டனைத் தட்டி → \"Install app\" / \"Add to Home screen\" தேர்வு செய்யவும். நிறுவிய பிறகு இணையம் இல்லாமலும் 100% வேலை செய்யும்!",
          "Tap the ⋮ menu in Chrome (top right) → \"Install app\" or \"Add to Home screen\". Once installed, it works 100% offline!"
        )) + '</div>',
        [
          { html: "🌐 " + H("வெப் பதிப்பு", "Open Web Version"), cls: "ghost", fn: () => openWebVersion() },
          { html: H("சரி", "Got it"), cls: "ok", cancel: true }
        ],
        { stack: true }
      );
    } catch (e) {
      captureErr("INSTALL", e && e.message);
      toast(S("Chrome ⋮ → Install app தட்டுங்கள்", "Tap Chrome ⋮ → Install app"));
    }
  }
  function checkUpdateManual() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      toast(S("இப்போது ஆஃப்லைனில் உள்ளீர்கள் — இணையம் வந்ததும் தானாக புதுப்பிப்பு பார்க்கும்.", "You are offline — updates check automatically when online."));
      return;
    }
    if (state.swReg && state.swReg.update) {
      try { state.swReg.update().catch(() => {}); } catch (e) { /* ignore */ }
    }
    checkBuildNow();
    toast(S("புதிய பதிப்பு உள்ளதா என்று பார்க்கப்படுகிறது…", "Checking for updates…"));
  }

  function logWaRemind(status, note) {
    if (!L.appendWaRemindLog) return;
    state.settings.waRemindLog = L.appendWaRemindLog(state.settings.waRemindLog, {
      date: L.todayISO(),
      time: String(state.settings.backupRemindTime || ""),
      status,
      note: note || ""
    });
    saveStore();
    renderWaRemindSheet();
    syncInstallOrWebPill();
  }
  function renderWaRemindSheet() {
    const val = /^\d{2}:\d{2}$/.test(String(state.settings.backupRemindTime || "")) ? String(state.settings.backupRemindTime) : "";
    const cb = document.getElementById("waRemindConsent");
    if (cb) cb.checked = !!state.settings.waRemindConsent;
    const ti = document.getElementById("waSheetCustomTime");
    if (ti) ti.value = val;
    document.querySelectorAll("#waSheetChips [data-watime]").forEach((b) => {
      const on = b.getAttribute("data-watime") === val;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    const prev = document.getElementById("waRemindPreview");
    if (prev && L.waBackupSummary) {
      prev.textContent = L.waBackupSummary(state.entries, state.settings, state.date);
    }
    const logBox = document.getElementById("waRemindLogBox");
    if (logBox) {
      const rows = (Array.isArray(state.settings.waRemindLog) ? state.settings.waRemindLog : []).slice().reverse().slice(0, 8);
      if (!rows.length) {
        logBox.innerHTML = '<div class="help">' + escapeHtml(S("இன்னும் பதிவு இல்லை", "No reminder logs yet")) + '</div>';
      } else {
        logBox.innerHTML = rows.map((r) => '<div class="v22-log-row"><span>' + escapeHtml(r.date + (r.time ? " " + r.time : "")) + '</span><strong>' + escapeHtml(r.status.toUpperCase()) + '</strong></div>').join("");
      }
    }
  }
  function openWaRemindSheet() {
    renderWaRemindSheet();
    const el = document.getElementById("waRemindSheet");
    if (el) el.hidden = false;
    const bd = document.getElementById("backdrop");
    if (bd) bd.hidden = false;
  }
  function closeWaRemindSheet() {
    const el = document.getElementById("waRemindSheet");
    if (el) el.hidden = true;
    hideBackdropIfFree();
  }

  function activeScreenName() {
    const ids = ["settings", "upiQrSheet", "upiFolderSheet", "waRemindSheet", "netSheet", "customSheet", "fastPad", "searchSheet", "staffCalSheet", "pledger"];
    for (const id of ids) { const e = document.getElementById(id); if (e && !e.hidden) return id; }
    return document.body.classList.contains("simple") ? "simple-home" : "full-home";
  }
  function buildBugReportPayload() {
    const txt = (document.getElementById("bugText") || {}).value || "";
    return L.makeBugReportRecord({
      text: txt,
      screen: activeScreenName(),
      build: String(window.KADAI_BUILD || "dev"),
      lang: curLang(),
      online: typeof navigator === "undefined" || navigator.onLine !== false,
      standalone: isStandalone(),
      storagePct: state.storage ? state.storage.pct : 0,
      entryCount: (state.entries || []).length,
      hasScreenshot: !!bugShotFile,
      device: typeof navigator !== "undefined" ? navigator.userAgent : "",
      errorLogs: KADAI_ERR_LOGS
    });
  }
  function formatBugText(rec) {
    return [
      "Galla Bug Report",
      "Category: " + rec.categoryLabel + " (" + rec.severity + ")",
      "Build: " + rec.build + " | Lang: " + rec.lang + " | Mode: " + (rec.standalone ? "PWA" : "Web"),
      "Screen: " + rec.screen + " | Online: " + (rec.online ? "Yes" : "No"),
      "Storage: " + rec.storagePct + "% | Entries: " + rec.entryCount,
      "Issue: " + (rec.text || "(no text)"),
      rec.errorLogs.length ? "Errors: " + rec.errorLogs.join(" | ") : "Errors: none"
    ].join("\n");
  }
  function renderBugReportUI() {
    const rec = buildBugReportPayload();
    const badge = document.getElementById("bugCatBadge");
    if (badge) badge.textContent = rec.categoryLabel;
    const diag = document.getElementById("bugDiagBox");
    if (diag) diag.textContent = formatBugText(rec);
    const listBox = document.getElementById("bugSavedList");
    if (listBox) {
      const saved = (Array.isArray(state.settings.bugReports) ? state.settings.bugReports : []).slice().reverse().slice(0, 5);
      listBox.innerHTML = saved.length
        ? saved.map((r) => '<div class="v22-log-row"><span>' + escapeHtml((r.categoryLabel || "Other") + ": " + String(r.text || "").slice(0, 32)) + '</span><strong>' + escapeHtml(r.status || "saved") + '</strong></div>').join("")
        : "";
    }
  }
  function openBugReportSheet() {
    renderBugReportUI();
    const el = document.getElementById("bugReportSheet");
    if (el) el.hidden = false;
    const bd = document.getElementById("backdrop");
    if (bd) bd.hidden = false;
  }
  function closeBugReportSheet() {
    const el = document.getElementById("bugReportSheet");
    if (el) el.hidden = true;
    hideBackdropIfFree();
  }
  function saveBugReportLocally(status) {
    const rec = buildBugReportPayload();
    rec.status = status || rec.status;
    const prev = Array.isArray(state.settings.bugReports) ? state.settings.bugReports : [];
    state.settings.bugReports = prev.concat([rec]).slice(-20);
    saveStore();
    renderBugReportUI();
    return rec;
  }
  function startBugVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast(S("இந்த உலாவியில் குரல் உள்ளீடு இல்லை", "Voice input not supported in this browser")); return; }
    try {
      const rec = new SR();
      rec.lang = L.speechLangFor(curLang());
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      toast(S("சிக்கலைப் பேசுங்கள்…", "Speak the problem…"));
      rec.onresult = (ev) => {
        const spoken = ev && ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : "";
        const ta = document.getElementById("bugText");
        if (ta && spoken) { ta.value = (ta.value ? ta.value + " " : "") + spoken; renderBugReportUI(); }
      };
      rec.onerror = () => toast(S("குரலைப் படிக்க முடியவில்லை", "Could not read voice"));
      rec.start();
    } catch (e) { toast(S("குரல் உள்ளீடு தொடங்கவில்லை", "Could not start mic")); }
  }

  var _v22Bound = false;
  function bindV22Features() {
    if (_v22Bound) return;
    _v22Bound = true;
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    on("btnInstallOrWeb", triggerInstallOrWeb);
    on("btnCheckUpdateNow", checkUpdateManual);
    on("btnOpenWebNet", openWebVersion);
    on("btnBugReport", openBugReportSheet);
    on("closeBugReportSheet", closeBugReportSheet);
    on("closeWaRemindSheet", closeWaRemindSheet);
    on("btnBugVoice", startBugVoice);
    const bt = document.getElementById("bugText");
    if (bt) bt.addEventListener("input", renderBugReportUI);
    const bs = document.getElementById("bugShotInput");
    if (bs) bs.addEventListener("change", () => {
      const f = bs.files && bs.files[0];
      bugShotFile = f || null;
      const pv = document.getElementById("bugShotPreview");
      if (pv) {
        if (f) {
          const url = URL.createObjectURL(f);
          pv.hidden = false;
          pv.innerHTML = '<img src="' + url + '" alt="Screenshot preview"><span>' + escapeHtml(f.name) + '</span>';
        } else { pv.hidden = true; pv.innerHTML = ""; }
      }
      renderBugReportUI();
    });
    on("btnBugCopy", () => {
      const rec = saveBugReportLocally("copied");
      const txt = formatBugText(rec);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => toast(S("நகலெடுக்கப்பட்டது ✓", "Report copied ✓"))).catch(() => toast(S("நகலெடுக்க முடியவில்லை", "Could not copy")));
      } else { toast(S("நகலெடுக்க முடியவில்லை", "Could not copy")); }
    });
    on("btnBugDownload", () => {
      const rec = saveBugReportLocally("downloaded");
      downloadJson("galla-bug-report-" + L.todayISO() + ".json", rec);
      toast(S("அறிக்கை பதிவிறக்கம் ✓", "Report downloaded ✓"));
    });
    on("btnBugSendWa", () => {
      const rec = saveBugReportLocally(navigator.onLine === false ? "queued-offline" : "sent-wa");
      const txt = formatBugText(rec);
      if (bugShotFile && navigator.canShare && navigator.canShare({ files: [bugShotFile] })) {
        navigator.share({ title: "Galla Bug Report", text: txt, files: [bugShotFile] }).catch(() => {
          try { window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener"); } catch (e) { /* ignore */ }
        });
      } else {
        try { window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener"); } catch (e) { /* ignore */ }
      }
      toast(navigator.onLine === false ? S("ஆஃப்லைனில் சேமிக்கப்பட்டது ✓", "Saved offline — send when online ✓") : S("WhatsApp திறக்கப்படுகிறது…", "Opening WhatsApp…"));
    });

    const wc = document.getElementById("waRemindConsent");
    if (wc) wc.addEventListener("change", () => {
      state.settings.waRemindConsent = !!wc.checked;
      saveStore();
    });
    on("waSheetChips", (e) => {
      const b = e.target.closest("[data-watime]"); if (!b) return;
      const t = b.getAttribute("data-watime") || "";
      if (t && !state.settings.waRemindConsent) {
        toast(S("முதலில் சம்மதப் பெட்டியைத் தேர்ந்தெடுக்கவும்", "Please tick the consent box first"));
        return;
      }
      state.settings.backupRemindTime = t;
      state.settings.backupRemindDismissedDate = null;
      saveStore();
      syncBackupRemindUI();
      renderWaRemindSheet();
      renderBanners();
      syncInstallOrWebPill();
      toast(t ? S("WhatsApp நினைவூட்டல் அமைக்கப்பட்டது ✓", "WhatsApp reminder set ✓") : S("நினைவூட்டல் நிறுத்தப்பட்டது", "Reminder turned off"));
    });
    const wt = document.getElementById("waSheetCustomTime");
    if (wt) wt.addEventListener("change", () => {
      const v = String(wt.value || "").trim();
      if (v && !state.settings.waRemindConsent) {
        toast(S("முதலில் சம்மதப் பெட்டியைத் தேர்ந்தெடுக்கவும்", "Please tick the consent box first"));
        wt.value = "";
        return;
      }
      state.settings.backupRemindTime = /^\d{2}:\d{2}$/.test(v) ? v : "";
      state.settings.backupRemindDismissedDate = null;
      saveStore();
      syncBackupRemindUI();
      renderWaRemindSheet();
      renderBanners();
      syncInstallOrWebPill();
    });
    on("btnWaRemindSendNow", () => {
      try {
        const txt = L.waBackupSummary ? L.waBackupSummary(state.entries, state.settings, state.date) : "";
        const w = window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener");
        logWaRemind(w ? "opened" : "blocked", "manual");
      } catch (e) { logWaRemind("failed", "error"); }
    });
    on("btnWaRemindBackupNow", () => { backupNow("share"); logWaRemind("opened", "backup"); });
    syncInstallOrWebPill();
    setInterval(syncInstallOrWebPill, 60000);
  }
  if (typeof document !== "undefined" && document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { try { bindV22Features(); syncInstallOrWebPill(); } catch (e) { /* ignore */ } });
  }


  /* ---------- v20.0 custom-mic-ux: Mic size (sm/md/lg), Screen style (mic/dock), Text size, Default pay ---------- */
  function applyCustomPrefs() {
    const b = document.body;
    const ms = /^(sm|md|lg)$/.test(state.settings.micSize) ? state.settings.micSize : "md";
    const lay = state.settings.entryLayout === "dock" ? "dock" : "mic";
    const ts = state.settings.textSize === "big" ? "big" : "normal";
    const dp = state.settings.defaultPay === "cash" ? "cash" : "upi";
    b.classList.remove("mic-sm", "mic-md", "mic-lg");
    b.classList.add("mic-" + ms);
    b.classList.toggle("layout-dock", lay === "dock");
    b.classList.toggle("text-big", ts === "big");
    const pv = document.getElementById("cuMicPreview");
    if (pv) pv.className = "cu-mic-dot " + ms;
    document.querySelectorAll("[data-micsize]").forEach((x) => { const on = x.getAttribute("data-micsize") === ms; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    document.querySelectorAll("[data-layout]").forEach((x) => { const on = x.getAttribute("data-layout") === lay; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    document.querySelectorAll("[data-txtsize]").forEach((x) => { const on = x.getAttribute("data-txtsize") === ts; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
    document.querySelectorAll("[data-defpay]").forEach((x) => { const on = x.getAttribute("data-defpay") === dp; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  function openCustom() {
    applyCustomPrefs();
    document.getElementById("customSheet").hidden = false;
    document.getElementById("backdrop").hidden = false;
  }
  function closeCustom() {
    const el = document.getElementById("customSheet");
    if (el) el.hidden = true;
    hideBackdropIfFree();
  }
  function bindCustomSheet() {
    const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener("click", fn); };
    on("btnCustomize", openCustom);
    on("btnOpenCustomSet", () => { closeSettings(); openCustom(); });
    on("closeCustomSheet", closeCustom);
    on("cuDone", () => { closeCustom(); toast(S("சேமிச்சாச்சு ✓", "Saved ✓")); });
    on("cuMicSize", (e) => { const b = e.target.closest("[data-micsize]"); if (!b) return; state.settings.micSize = b.getAttribute("data-micsize"); saveStore(); applyCustomPrefs(); });
    on("cuLayout", (e) => { const b = e.target.closest("[data-layout]"); if (!b) return; state.settings.entryLayout = b.getAttribute("data-layout"); saveStore(); applyCustomPrefs(); });
    on("cuTextSize", (e) => { const b = e.target.closest("[data-txtsize]"); if (!b) return; state.settings.textSize = b.getAttribute("data-txtsize"); saveStore(); applyCustomPrefs(); });
    on("cuDefaultPay", (e) => { const b = e.target.closest("[data-defpay]"); if (!b) return; state.settings.defaultPay = b.getAttribute("data-defpay") === "cash" ? "cash" : "upi"; state.menuPay = null; saveStore(); applyCustomPrefs(); render(); });
    applyCustomPrefs();
  }

  function setLanguage(lang) {
    if (LANGS.indexOf(lang) === -1) return;
    state.settings.lang = lang;
    state.settings.voiceLang = L.speechLangFor(lang);
    saveStore();
    hideToast();
    render();
    if (!document.getElementById("settings").hidden) {
      renderMenuEditor();
      const inp = document.getElementById("setShopName");
      if (isDefaultShopName(inp.value)) inp.value = shopTitle();
    }
    showLive();
    syncMicLabel();
  }

  // v19.4.1: Tamil / Hindi / Marathi hints carry the English too ("… / e.g. idli, rice")
  const PLACEHOLDERS = {
    quickEntry: {
      ta: "2 பொருள் 50 / 2 item 50",
      en: "2 item 50",
      hi: "2 सामान 50 / 2 item 50",
      mr: "2 वस्तू 50 / 2 item 50"
    },
    kEntry: { ta: "முருகன் 50 கடன் / Murugan 50 credit", en: "Murugan 50 credit", hi: "मुरुगन 50 उधार / Murugan 50 credit", mr: "मुरुगन 50 उधार / Murugan 50 credit" },
    fldItem: { ta: "எ.கா. அரிசி, சர்க்கரை / e.g. rice, sugar", en: "e.g. rice, sugar, oil", hi: "जैसे चावल, चीनी / e.g. rice, sugar", mr: "उदा. तांदूळ, साखर / e.g. rice, sugar" },
    fldQty: { ta: "3 / மூன்று / three", en: "3 / three", hi: "3 / तीन / three", mr: "3 / तीन / three" },
    fldUnitPrice: { ta: "50 / ஐம்பது / fifty", en: "50 / fifty", hi: "50 / पचास / fifty", mr: "50 / पन्नास / fifty" },
    fldAmount: { ta: "150 / நூற்றி ஐம்பது / one fifty", en: "150", hi: "150 / डेढ़ सौ / one fifty", mr: "150 / दीडशे / one fifty" },
    fldRefQty: { ta: "10 / பத்து / ten", en: "10 / ten", hi: "10 / दस / ten", mr: "10 / दहा / ten" },
    fldRefAmount: { ta: "100 / நூறு / hundred", en: "100 / hundred", hi: "100 / सौ / hundred", mr: "100 / शंभर / hundred" },
    fldNote: { ta: "சரிகட்டு, கழிவு, அல்லது வேறு விவரம் / Adjustment or other detail", en: "Adjustment or other detail", hi: "समायोजन या कोई और बात / Adjustment or other detail", mr: "समायोजन किंवा इतर तपशील / Adjustment or other detail" },
    fldCustomer: { ta: "எ.கா. ரமேஷ் / Ramesh", en: "e.g. Ramesh", hi: "जैसे रमेश / Ramesh", mr: "उदा. रमेश / Ramesh" },
    staffName: { ta: "எ.கா. முருகன் / e.g. Murugan", en: "e.g. Murugan", hi: "जैसे राजू / e.g. Raju", mr: "उदा. राजू / e.g. Raju" },
    stockAmount: { ta: "விருப்பம் / optional", en: "optional", hi: "चाहें तो / optional", mr: "हवे असल्यास / optional" },
    stockNote: { ta: "விருப்பம் / optional", en: "optional", hi: "चाहें तो / optional", mr: "हवे असल्यास / optional" }
  };
  const EXTRA_PH = {"quickEntry":{"gu":"2 વસ્તુ 50 / 2 item 50","raj":"2 सामान 50 / 2 item 50","te":"2 వస్తువు 50 / 2 item 50","kn":"2 ವಸ್ತು 50 / 2 item 50","ml":"2 സാധനം 50 / 2 item 50","bn":"2 জিনিস 50 / 2 item 50"},"kEntry":{"gu":"રમેશ 50 ઉધાર / Ramesh 50 credit","raj":"रमेश 50 उधार / Ramesh 50 credit","te":"రమేష్ 50 అప్పు / Ramesh 50 credit","kn":"ರಮೇಶ್ 50 ಸಾಲ / Ramesh 50 credit","ml":"രമേശ് 50 കടം / Ramesh 50 credit","bn":"রমেশ 50 ধার / Ramesh 50 credit"},"fldItem":{"gu":"જેમ ચોખા, ખાંડ / e.g. rice, sugar","raj":"जैसे चावल, चीनी / e.g. rice, sugar","te":"ఉదా. బియ్యం, చక్కెర / e.g. rice, sugar","kn":"ಉದಾ. ಅಕ್ಕಿ, ಸಕ್ಕರೆ / e.g. rice, sugar","ml":"ഉദാ. അരി, പഞ്ചസാര / e.g. rice, sugar","bn":"যেমন চাল, চিনি / e.g. rice, sugar"},"fldCustomer":{"gu":"જેમ રમેશ / Ramesh","raj":"जैसे रमेश / Ramesh","te":"ఉదా. రమేష్ / Ramesh","kn":"ಉದಾ. ರಮೇಶ್ / Ramesh","ml":"ഉദാ. രമേശ് / Ramesh","bn":"যেমন রমেশ / Ramesh"},"staffName":{"gu":"જેમ રાજુ / e.g. Raju","raj":"जैसे राजू / e.g. Raju","te":"ఉదా. రాజు / e.g. Raju","kn":"ಉದಾ. ರಾಜು / e.g. Raju","ml":"ഉദാ. രാജു / e.g. Raju","bn":"যেমন রাজু / e.g. Raju"},"stockAmount":{"gu":"મરજિયાત / optional","raj":"चाहो तो / optional","te":"ఐచ్ఛికం / optional","kn":"ಐಚ್ಛಿಕ / optional","ml":"നിർബന്ധമില്ല / optional","bn":"ঐচ্ছিক / optional"},"stockNote":{"gu":"મરજિયાત / optional","raj":"चाहो तो / optional","te":"ఐచ్ఛికం / optional","kn":"ಐಚ್ಛಿಕ / optional","ml":"നിർബന്ധമില്ല / optional","bn":"ঐচ্ছিক / optional"}};
  for (const k of Object.keys(EXTRA_PH)) { if (PLACEHOLDERS[k]) Object.assign(PLACEHOLDERS[k], EXTRA_PH[k]); }
  const EXTRA_PH_BU = {
    quickEntry: { bho: "2 सामान 50 / 2 item 50", awa: "2 सामान 50 / 2 item 50", mai: "2 सामान 50 / 2 item 50" },
    kEntry: { bho: "रमेश 50 उधार / Ramesh 50 credit", awa: "रमेश 50 उधार / Ramesh 50 credit", mai: "रमेश 50 उधार / Ramesh 50 credit" },
    fldItem: { bho: "जइसे चाउर, चीनी / e.g. rice, sugar", awa: "जइसे चाउर, चीनी / e.g. rice, sugar", mai: "जेना चाउर, चीनी / e.g. rice, sugar" },
    fldCustomer: { bho: "जइसे रमेश / Ramesh", awa: "जइसे रमेश / Ramesh", mai: "जेना रमेश / Ramesh" },
    staffName: { bho: "जइसे राजू / e.g. Raju", awa: "जइसे राजू / e.g. Raju", mai: "जेना राजू / e.g. Raju" },
    stockAmount: { bho: "चाहीं त / optional", awa: "चाहा त / optional", mai: "चाही त / optional" },
    stockNote: { bho: "चाहीं त / optional", awa: "चाहा त / optional", mai: "चाही त / optional" }
  };
  for (const k of Object.keys(EXTRA_PH_BU)) { if (PLACEHOLDERS[k]) Object.assign(PLACEHOLDERS[k], EXTRA_PH_BU[k]); }

  /** Re-label the static page (Tamil originals stay in data-ta0 / data-en0). */
  function applyStaticLang() {
    const l = curLang();
    document.documentElement.lang = l;
    document.body.classList.remove("lang-ta", "lang-en", "lang-hi", "lang-mr", "lang-gu", "lang-raj", "lang-bho", "lang-awa", "lang-mai", "lang-te", "lang-kn", "lang-ml", "lang-bn");
    document.body.classList.add("lang-" + l);
    try { if (typeof syncInstallOrWebPill === "function") syncInstallOrWebPill(); } catch (e) { /* ignore */ }
    document.querySelectorAll(".bi").forEach((el) => {
      if (el.hasAttribute("data-dyn")) return;
      if (el.closest("#entryList, #kadanList, #eodCard, #weekCard, #monthCard, #topCard, #stockList, #staffList, #dayMarginBox, #marginList, #menuEditor, #confirmBody, #toastMsg, #liveBox, #menuGrid, #chips, #modalBody")) return;
      const ta = el.querySelector(":scope > .ta");
      const en = el.querySelector(":scope > .en");
      if (!ta || !en || ta.id || en.id) return;
      if (el.dataset.ta0 == null) {
        el.dataset.ta0 = ta.textContent;
        el.dataset.en0 = en.textContent;
      }
      const p = P(el.dataset.ta0, el.dataset.en0);
      ta.textContent = p;
      en.hidden = l === "en" || p === el.dataset.en0;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const parts = el.getAttribute("data-i18n-aria").split("|");
      el.setAttribute("aria-label", S(parts[0], parts[1]));
    });
    Object.keys(PLACEHOLDERS).forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute("placeholder", PLACEHOLDERS[id][l] || PLACEHOLDERS[id].en);
    });
    document.querySelectorAll("#fldUnit option").forEach((o) => {
      if (o.dataset.u == null) o.dataset.u = o.value || o.textContent;
      o.value = o.dataset.u;
      o.textContent = l === "ta" ? o.dataset.u : unitName(o.dataset.u);
    });
    const sub = document.querySelector("header.top .sub");
    if (sub && String(state.settings.shopSub || "").trim()) sub.textContent = String(state.settings.shopSub).trim();
    else if (sub && state.settings.newDefaultsV196) sub.textContent = ""; // v19.6: no tea-stall sub title on a new phone
    else if (sub) sub.textContent = l === "ta" ? "இட்லி • தோசை • டீ — Mumbai" : [itemName("இட்லி"), itemName("தோசை"), itemName("டீ")].join(" • ") + " — Mumbai";
    renderItemHints();
    const mic = document.getElementById("micLabel");
    if (mic && !state.listening) syncMicLabel();
    syncTheme();
    document.title = l === "ta" ? "கடை கணக்கு — Kadai Tracker" : P("கடை கணக்கு", "Kadai Tracker") + (l === "en" ? "" : " — Kadai Tracker");
  }

  loadStore();
  L.setDayCutoff(state.settings.dayCutoffHour);
  state.date = L.todayISO();
  state.lastToday = state.date;
  syncStock();
  syncCredit();
  if (state.settingsMigrated) {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings)); } catch (e) { /* ignore */ }
  }
  bind();
  bindV19();
  bindV195();
  watchBanners();
  bindPin();
  bindRecipes();
  bindV12();
  setupPwa();
  measureStorageNow();
  render();
  routeShortcut();
  setupBackButton();
  if (DEMO) {
    document.body.classList.add("demo");
    // handle for the guided demo (help-core.js): reset to a clean Today screen between steps
    window.__kadaiDemoApi = {
      ready: true,
      closeAll() {
        let n = 0;
        while (n++ < 14 && closeTopLayer()) { /* close one layer at a time */ }
        const t = document.getElementById("toast"); if (t) t.classList.remove("show");
      }
    };
  }
})();
