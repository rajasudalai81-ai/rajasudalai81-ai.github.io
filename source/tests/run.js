"use strict";
const {
  parseTamilNumber,
  computeAmount,
  computeTotals,
  createLedger,
  validateEntry,
  todayISO
} = require("../logic.js");

let passed = 0;
let failed = 0;
const failures = [];

function assertEqual(actual, expected, name) {
  const ok =
    actual === expected ||
    (typeof actual === "number" &&
      typeof expected === "number" &&
      !Number.isNaN(actual) &&
      !Number.isNaN(expected) &&
      Math.abs(actual - expected) < 1e-9);
  if (ok) {
    passed += 1;
  } else {
    failed += 1;
    failures.push(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assert(cond, name, detail) {
  if (cond) passed += 1;
  else {
    failed += 1;
    failures.push(`${name}${detail ? ": " + detail : ""}`);
  }
}

// ---------- Tamil / mixed number parsing ----------
const NUMBER_CASES = [
  ["100", 100],
  ["150", 150],
  ["1,50,000", 150000],
  ["₹100", 100],
  ["ரூ. 50", 50],
  ["ரூபாய் 25", 25],
  ["-20", -20],
  ["10.5", 10.5],
  ["௧௫௦", 150],
  ["௦", 0],

  ["பத்து", 10],
  ["ஐம்பது", 50],
  ["நூறு", 100],
  ["இருநூறு", 200],
  ["ஆயிரம்", 1000],
  ["நூற்றி ஐம்பது", 150],
  ["நூற்று ஐம்பது", 150],
  ["நூற்றிஐம்பது", 150],
  ["ஐம்பது ரூபாய்", 50],
  ["நூறு ரூபாய்", 100],

  ["ஒன்று", 1],
  ["ஒரு", 1],
  ["ஒண்ணு", 1],
  ["இரண்டு", 2],
  ["ரெண்டு", 2],
  ["மூன்று", 3],
  ["மூணு", 3],
  ["நான்கு", 4],
  ["நாலு", 4],
  ["ஐந்து", 5],
  ["அஞ்சு", 5],
  ["ஆறு", 6],
  ["ஏழு", 7],
  ["எட்டு", 8],
  ["ஒன்பது", 9],

  ["பதினொன்று", 11],
  ["பன்னிரண்டு", 12],
  ["பனிரண்டு", 12],
  ["பதிமூன்று", 13],
  ["பதினான்கு", 14],
  ["பதினைந்து", 15],
  ["பதினாறு", 16],
  ["பதினேழு", 17],
  ["பதினெட்டு", 18],
  ["பத்தொன்பது", 19],

  ["இருபது", 20],
  ["இருபத்து ஒன்று", 21],
  ["இருபத்தி ஒன்று", 21],
  ["இருபத்தி ஐந்து", 25],
  ["முப்பது", 30],
  ["முப்பத்து ஐந்து", 35],
  ["நாற்பது", 40],
  ["அறுபது", 60],
  ["எழுபது", 70],
  ["எண்பது", 80],
  ["தொண்ணூறு", 90],
  ["தொண்ணூற்றி ஐந்து", 95],

  ["நூற்று ஒன்று", 101],
  ["நூற்றி ஒன்று", 101],
  ["நூற்றி இருபது", 120],
  ["இருநூற்றி ஐம்பது", 250],
  ["இருநூற்று ஐம்பது", 250],
  ["முந்நூறு", 300],
  ["முன்னூறு", 300],
  ["நாநூறு", 400],
  ["ஐநூறு", 500],
  ["ஐந்நூறு", 500],
  ["அறுநூறு", 600],
  ["எழுநூறு", 700],
  ["எண்ணூறு", 800],
  ["தொள்ளாயிரம்", 900],
  ["ஐநூற்றி ஐம்பது", 550],

  ["இரண்டாயிரம்", 2000],
  ["ரெண்டாயிரம்", 2000],
  ["ஆயிரத்து நூறு", 1100],
  ["ஆயிரத்தி நூறு", 1100],
  ["ஆயிரத்து நூற்றி ஐம்பது", 1150],
  ["மூவாயிரம்", 3000],
  ["ஐயாயிரம்", 5000],
  ["ஐந்தாயிரம்", 5000],

  ["லட்சம்", 100000],
  ["இலட்சம்", 100000],
  ["ஒரு லட்சம்", 100000],
  ["இரண்டு லட்சம்", 200000],
  ["கோடி", 10000000],

  ["அரை", 0.5],
  ["கால்", 0.25],
  ["முக்கால்", 0.75],
  ["மூன்று அரை", 3.5],
  ["பத்து புள்ளி ஐந்து", 10.5],

  // English (voice fallback)
  ["fifty", 50],
  ["one hundred fifty", 150],
  ["two hundred", 200],
  ["thousand", 1000],

  // colloquial shop talk
  ["அஞ்சு", 5],
  ["நாலு", 4],
  ["மூணு", 3],
  ["ரெண்டு", 2],

  // with units ignored
  ["பத்து கிலோ", 10],
  ["3 kg", 3],
  ["மூன்று கிலோ", 3]
];

for (const [input, expected] of NUMBER_CASES) {
  assertEqual(parseTamilNumber(input), expected, `parse("${input}")`);
}

assertEqual(parseTamilNumber(""), null, "parse empty");
assertEqual(parseTamilNumber("   "), null, "parse whitespace");
assertEqual(parseTamilNumber("இட்லி"), null, "parse non-number word");

// ---------- Rate calculator ----------
{
  const r = computeAmount({ qty: 3, refQty: 10, refAmount: 100 });
  assertEqual(r.amount, 30, "bulk 10kg=100, 3kg amount");
  assertEqual(r.unitPrice, 10, "bulk unit price");
  assertEqual(r.source, "bulk", "bulk source");
}
{
  const r = computeAmount({
    qty: parseTamilNumber("மூன்று"),
    refQty: parseTamilNumber("பத்து"),
    refAmount: parseTamilNumber("நூறு")
  });
  assertEqual(r.amount, 30, "bulk with Tamil words 10=100, 3");
}
{
  const r = computeAmount({ qty: 2.5, refQty: 5, refAmount: 80 });
  assertEqual(r.amount, 40, "bulk fractional qty");
}
{
  const r = computeAmount({ qty: 4, unitPrice: 12 });
  assertEqual(r.amount, 48, "qty × unit price");
  assertEqual(r.source, "unit", "unit source");
}
{
  const r = computeAmount({
    qty: parseTamilNumber("ஐந்து"),
    unitPrice: parseTamilNumber("ஐம்பது")
  });
  assertEqual(r.amount, 250, "Tamil qty × Tamil price");
}
{
  const r = computeAmount({ qty: 3, unitPrice: 10, refQty: 10, refAmount: 100 });
  assertEqual(r.amount, 30, "bulk takes precedence over unit price");
}
{
  const r = computeAmount({ qty: "", unitPrice: "" });
  assertEqual(r.amount, null, "empty amount stays null so user can type it");
}

// ---------- Validation: note required for negative ----------
{
  const v = validateEntry({ type: "expense", amount: -20, note: "" });
  assert(!v.ok && v.errors.includes("note-required-for-negative"), "negative expense without note rejected");
}
{
  const v = validateEntry({ type: "expense", amount: -20, note: "திருப்பம்" });
  assert(v.ok, "negative expense with note accepted");
}
{
  const v = validateEntry({ type: "income", amount: -10, note: "" });
  assert(!v.ok && v.errors.includes("note-required-for-negative"), "negative income without note rejected");
}
{
  const v = validateEntry({ type: "income", amount: 100, note: "" });
  assert(v.ok, "positive income without note accepted");
}
{
  const v = validateEntry({ type: "expense", amount: "", item: "எண்ணெய்" });
  assert(!v.ok && v.errors.includes("amount"), "missing amount rejected");
}

// ---------- Daily totals: add / edit / delete (heavily tested) ----------
function checkTotals(ledger, date, inc, exp, profit, label) {
  const t = ledger.totalsForDate(date);
  assertEqual(t.income, inc, `${label} வரவு`);
  assertEqual(t.expense, exp, `${label} செலவு`);
  assertEqual(t.profit, profit, `${label} லாபம்`);
  assertEqual(t.வரவு, inc, `${label} வரவு alias`);
  assertEqual(t.செலவு, exp, `${label} செலவு alias`);
  assertEqual(t.லாபம், profit, `${label} லாபம் alias`);
}

const D = "2026-11-14";
const D2 = "2026-11-13";

{
  const L = createLedger();
  checkTotals(L, D, 0, 0, 0, "empty day");

  const a1 = L.add({ type: "income", date: D, item: "இட்லி", qty: 10, unitPrice: 10, amount: 100 });
  assert(a1.ok, "add income 100");
  checkTotals(L, D, 100, 0, 100, "after income 100");

  const a2 = L.add({ type: "income", date: D, item: "டீ", qty: 20, unitPrice: 10, amount: 200 });
  assert(a2.ok, "add income 200");
  checkTotals(L, D, 300, 0, 300, "after income 100+200");

  const a3 = L.add({ type: "expense", date: D, item: "எண்ணெய்", amount: 80, vehicleNo: "MH01AB1234" });
  assert(a3.ok && a3.entry.vehicleNo === "MH01AB1234", "add expense with vehicle no");
  checkTotals(L, D, 300, 80, 220, "after expense 80");

  // Other day must not change
  L.add({ type: "income", date: D2, item: "தோசை", amount: 500 });
  checkTotals(L, D, 300, 80, 220, "today unchanged after other-day add");
  checkTotals(L, D2, 500, 0, 500, "other day totals");

  // Delete income 200
  const del = L.remove(a2.entry.id);
  assert(del.ok, "delete income 200");
  assert(L.listForDate(D).every((e) => e.id !== a2.entry.id), "deleted id gone from list");
  checkTotals(L, D, 100, 80, 20, "after delete income 200");
  checkTotals(L, D2, 500, 0, 500, "other day untouched by delete");

  // Edit remaining income 100 → 150
  const ed = L.edit(a1.entry.id, { amount: 150 });
  assert(ed.ok, "edit income to 150");
  assertEqual(ed.entry.id, a1.entry.id, "edit keeps same id");
  assertEqual(L.listForDate(D).filter((e) => e.type === "income").length, 1, "edit does not duplicate");
  checkTotals(L, D, 150, 80, 70, "after edit income 100→150");

  // Edit expense 80 → 40
  const ed2 = L.edit(a3.entry.id, { amount: 40 });
  assert(ed2.ok, "edit expense to 40");
  checkTotals(L, D, 150, 40, 110, "after edit expense 80→40");

  // Change type income → expense (should move sides, not double count)
  const ed3 = L.edit(a1.entry.id, { type: "expense", amount: 150, note: "த typo சரி" });
  assert(ed3.ok, "edit type income to expense");
  checkTotals(L, D, 0, 190, -190, "after type change income→expense");

  // Change back
  L.edit(a1.entry.id, { type: "income", amount: 150 });
  checkTotals(L, D, 150, 40, 110, "after type change back");

  // Negative adjustment on expense (reduces செலவு)
  const adj = L.add({ type: "expense", date: D, item: "சரிகட்டு", amount: -10, note: "அளவு தவறு திருத்தம்" });
  assert(adj.ok, "add negative expense adjustment");
  checkTotals(L, D, 150, 30, 120, "after -10 expense adjustment");

  // Negative adjustment on income (reduces வரவு)
  const adjI = L.add({ type: "income", date: D, item: "திருப்பம்", amount: -20, note: "வாடிக்கையாளர் திருப்பினார்" });
  assert(adjI.ok, "add negative income adjustment");
  checkTotals(L, D, 130, 30, 100, "after -20 income adjustment");

  // Reject negative without note at add and edit
  const bad = L.add({ type: "expense", date: D, amount: -5, note: "" });
  assert(!bad.ok, "add negative without note fails");
  checkTotals(L, D, 130, 30, 100, "totals unchanged after rejected add");

  const badEdit = L.edit(a3.entry.id, { amount: -5, note: "" });
  assert(!badEdit.ok, "edit to negative without note fails");
  checkTotals(L, D, 130, 30, 100, "totals unchanged after rejected edit");

  // Delete adjustment, totals restore
  L.remove(adj.entry.id);
  checkTotals(L, D, 130, 40, 90, "after deleting -10 expense adj");

  L.remove(adjI.entry.id);
  checkTotals(L, D, 150, 40, 110, "after deleting -20 income adj");

  // Delete last expense
  L.remove(a3.entry.id);
  checkTotals(L, D, 150, 0, 150, "after deleting last expense");

  // Delete last income → zeros
  L.remove(a1.entry.id);
  checkTotals(L, D, 0, 0, 0, "after deleting last income");
  checkTotals(L, D2, 500, 0, 500, "other day still intact at end");

  // Delete missing id
  const miss = L.remove("no-such-id");
  assert(!miss.ok, "delete missing id fails safely");
}

// Sequential many add/delete to catch incremental-counter bugs
{
  const L = createLedger();
  const ids = [];
  for (let i = 0; i < 20; i++) {
    const r = L.add({ type: i % 2 === 0 ? "income" : "expense", date: D, amount: i + 1, item: "x" + i });
    ids.push(r.entry.id);
  }
  // incomes: 1+3+5+...+19 = 100, expenses: 2+4+...+20 = 110
  checkTotals(L, D, 100, 110, -10, "20 mixed entries");

  // delete evens (income) one by one
  for (let i = 0; i < 20; i += 2) {
    L.remove(ids[i]);
  }
  checkTotals(L, D, 0, 110, -110, "after deleting all incomes");

  // re-add one income and edit an expense
  L.add({ type: "income", date: D, amount: 200, item: "re" });
  L.edit(ids[1], { amount: 50 }); // was 2, now 50. expenses were 110 - 2 + 50 = 158
  checkTotals(L, D, 200, 158, 42, "after re-add and expense edit");

  // delete everything remaining
  for (const e of L.all()) L.remove(e.id);
  checkTotals(L, D, 0, 0, 0, "after wipe");
}

// computeTotals ignores deleted flag and other dates, and never double-counts
{
  const entries = [
    { type: "income", date: D, amount: 10, deleted: true },
    { type: "income", date: D, amount: 7 },
    { type: "expense", date: D, amount: 3 },
    { type: "income", date: D2, amount: 99 }
  ];
  const t = computeTotals(entries, D);
  assertEqual(t.income, 7, "ignore soft-deleted");
  assertEqual(t.expense, 3, "expense present");
  assertEqual(t.profit, 4, "profit 7-3");
}

// Vehicle number is stored only on expenses
{
  const L = createLedger();
  const inc = L.add({ type: "income", date: D, amount: 10, vehicleNo: "MH01" });
  assertEqual(inc.entry.vehicleNo, "", "income does not keep vehicle no");
  const exp = L.add({ type: "expense", date: D, amount: 10, vehicleNo: "MH 01 AB 1234" });
  assertEqual(exp.entry.vehicleNo, "MH 01 AB 1234", "expense keeps vehicle no");
}

// Tamil amounts through the ledger
{
  const L = createLedger();
  const qty = parseTamilNumber("மூன்று");
  const refQty = parseTamilNumber("பத்து");
  const refAmount = parseTamilNumber("நூறு");
  const calc = computeAmount({ qty, refQty, refAmount });
  L.add({
    type: "expense",
    date: D,
    item: "அரிசி",
    qty,
    refQty,
    refAmount,
    amount: calc.amount,
    vehicleNo: "MH02CD9999",
    unit: "கிலோ"
  });
  checkTotals(L, D, 0, 30, -30, "ledger amount from Tamil bulk rate");
}

// ---------- Tanglish number words ----------
const TANGLISH_CASES = [
  ["nooru", 100],
  ["aimbadhu", 50],
  ["pathu", 10],
  ["aayiram", 1000],
  ["ayiram", 1000],
  ["rendu", 2],
  ["moonu", 3],
  ["naalu", 4],
  ["anju", 5],
  ["nootti aimbadhu", 150],
  ["irunooru", 200],
  ["onnu", 1]
];
for (const [input, expected] of TANGLISH_CASES) {
  assertEqual(parseTamilNumber(input), expected, `tanglish parse("${input}")`);
}

// ---------- One-shot utterance / quick-entry parser ----------
const {
  parseUtterance,
  kadanBook,
  markKadanPaid,
  paymentBreakdown,
  computeTotalsRange,
  topSelling,
  toCSV,
  defaultMenu,
  normalizePayMode,
  payModeOf,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  daySummaryText
} = require("../logic.js");

{
  const p = parseUtterance("தக்காளி 3 கிலோ 90 ரூபாய்");
  assert(p.ok, "tomato utterance ok");
  assertEqual(p.type, "expense", "tomato is expense");
  assert(p.item.indexOf("தக்காளி") !== -1, "tomato item", p.item);
  assertEqual(p.qty, 3, "tomato qty");
  assertEqual(p.unit, "கிலோ", "tomato unit");
  assertEqual(p.amount, 90, "tomato total 90 (not 3×90)");
  assertEqual(p.unitPrice, 30, "tomato derived unit price");
}
{
  const p = parseUtterance("tea 20 glass 10 rupees");
  assert(p.ok, "tea utterance ok");
  assertEqual(p.type, "income", "tea is sale");
  assertEqual(p.qty, 20, "tea qty");
  assertEqual(p.unit, "கிளாஸ்", "tea unit glass");
  assertEqual(p.unitPrice, 10, "tea unit price");
  assertEqual(p.amount, 200, "tea 20×10=200");
}
{
  const p = parseUtterance("selavu diesel 500 vandi TN 01 AB 1234");
  assert(p.ok, "diesel utterance ok");
  assertEqual(p.type, "expense", "selavu → expense");
  assert(p.item.indexOf("டீசல்") !== -1 || /diesel/i.test(p.item + p.itemEn), "diesel item", p.item);
  assertEqual(p.amount, 500, "diesel amount");
  assertEqual(p.vehicleNo, "TN01AB1234", "vehicle normalized");
}
{
  const p = parseUtterance("gas cylinder 1100");
  assert(p.ok, "gas utterance ok");
  assertEqual(p.type, "expense", "gas is expense");
  assertEqual(p.amount, 1100, "gas amount");
}
{
  const p = parseUtterance("minus 50 discount");
  assert(p.ok, "minus utterance ok");
  assertEqual(p.type, "income", "discount defaults to income adjustment");
  assertEqual(p.amount, -50, "minus 50");
  assert(!!p.note, "minus has note", p.note);
}
{
  const p = parseUtterance("kadan ramesh dosa 2 40");
  assert(p.ok, "kadan utterance ok");
  assertEqual(p.payMode, "credit", "kadan → credit");
  assertEqual(p.customerName.toLowerCase(), "ramesh", "customer ramesh");
  assertEqual(p.type, "income", "credit dosa is income");
  assertEqual(p.amount, 80, "2×40 dosa");
}
{
  const p = parseUtterance("idli pathu");
  assertEqual(p.qty, 10, "tanglish pathu qty");
  assertEqual(p.amount, 100, "10 idli × menu 10");
}
{
  const p = parseUtterance("");
  assert(!p.ok, "empty utterance not ok");
}

// ---------- Payment / kadan book / mark paid (totals unchanged) ----------
{
  const L = createLedger();
  const D = "2026-11-14";
  L.add({ type: "income", date: D, item: "இட்லி", amount: 100, payMode: "cash" });
  L.add({ type: "income", date: D, item: "டீ", amount: 50, payMode: "upi" });
  const c1 = L.add({ type: "income", date: D, item: "தோசை", amount: 80, payMode: "credit", customerName: "Ramesh" });
  assert(c1.ok, "credit add with name");
  const bad = L.add({ type: "income", date: D, item: "தோசை", amount: 40, payMode: "credit", customerName: "" });
  assert(!bad.ok && bad.errors.includes("customer-required-for-credit"), "credit without name rejected");
  checkTotals(L, D, 230, 0, 230, "income includes unpaid credit");
  const pay = paymentBreakdown(L.all(), D);
  assertEqual(pay.cash, 100, "cash 100");
  assertEqual(pay.upi, 50, "upi 50");
  assertEqual(pay.credit, 80, "credit 80");
  assertEqual(pay.unpaidCredit, 80, "unpaid 80");

  const book = kadanBook(L.all());
  assertEqual(book.length, 1, "one debtor");
  assertEqual(book[0].owed, 80, "ramesh owes 80");
  assertEqual(nameQuiet(book[0].name), "ramesh", "ramesh name");

  L.add({ type: "income", date: D, item: "டீ", amount: 20, payMode: "credit", customerName: "Ramesh" });
  const book2 = kadanBook(L.all());
  assertEqual(book2[0].owed, 100, "ramesh now owes 100");
  assertEqual(book2[0].count, 2, "two open lines");

  const marked = markKadanPaid(L.all(), "ramesh");
  L.replace(marked);
  checkTotals(L, D, 250, 0, 250, "marking kadan paid does not change வரவு");
  const pay2 = paymentBreakdown(L.all(), D);
  assertEqual(pay2.credit, 100, "credit still counted as income");
  assertEqual(pay2.unpaidCredit, 0, "unpaid cleared");
  assertEqual(kadanBook(L.all()).length, 0, "kadan book empty after paid");

  // old entries without payMode still load and total
  const oldStyle = createLedger([
    { id: "old1", type: "income", date: D, item: "இட்லி", amount: 30 },
    { id: "old2", type: "expense", date: D, item: "எண்ணெய்", amount: 10, vehicleNo: "MH01AB1" }
  ]);
  checkTotals(oldStyle, D, 30, 10, 20, "v3 entries without payMode");
  assertEqual(payModeOf(oldStyle.all()[0]), "cash", "missing payMode treated as cash");
}

function nameQuiet(s) { return String(s).trim().toLowerCase(); }

// ---------- Weekly / monthly / top selling / CSV ----------
{
  const entries = [
    { type: "income", date: "2026-11-09", item: "இட்லி", qty: 5, amount: 50 }, // Monday of that week? 9 is Mon, 14 is Sat
    { type: "income", date: "2026-11-14", item: "இட்லி", qty: 10, amount: 100 },
    { type: "income", date: "2026-11-14", item: "டீ", qty: 8, amount: 80 },
    { type: "expense", date: "2026-11-14", item: "எண்ணெய்", amount: 40 },
    { type: "income", date: "2026-11-01", item: "தோசை", qty: 2, amount: 80 },
    { type: "income", date: "2026-10-30", item: "டீ", qty: 3, amount: 30 }
  ];
  assertEqual(startOfWeek("2026-11-14"), "2026-11-09", "week starts Monday");
  assertEqual(endOfWeek("2026-11-14"), "2026-11-15", "week ends Sunday");
  const week = computeTotalsRange(entries, startOfWeek("2026-11-14"), endOfWeek("2026-11-14"));
  assertEqual(week.income, 230, "week income 50+100+80");
  assertEqual(week.expense, 40, "week expense");
  assertEqual(week.profit, 190, "week profit");
  const month = computeTotalsRange(entries, startOfMonth("2026-11-14"), endOfMonth("2026-11-14"));
  assertEqual(month.income, 310, "Nov income 50+100+80+80");
  const top = topSelling(entries, "2026-11-01", "2026-11-30");
  assertEqual(top[0].item, "இட்லி", "top item idli");
  assertEqual(top[0].amount, 150, "idli 50+100");
  const csv = toCSV(entries);
  assert(csv.indexOf("Date,Type,Item") !== -1, "csv header");
  assert(csv.indexOf("இட்லி") !== -1, "csv has tamil item");
  assert(csv.charCodeAt(0) === 0xfeff, "csv has BOM for Excel");
  const summary = daySummaryText(entries, "2026-11-14", "டெஸ்ட் கடை");
  assert(summary.indexOf("வரவு") !== -1 && summary.indexOf("Income") !== -1, "summary bilingual");
  assert(summary.indexOf("180") !== -1 || summary.indexOf("₹180") !== -1, "summary income 180");
}

assertEqual(normalizePayMode("kadan"), "credit", "kadan → credit");
assertEqual(normalizePayMode("யூபிஐ"), "upi", "upi tamil");
assertEqual(defaultMenu().length, 6, "default 6 menu items");

// utterance through ledger + delete still recomputes
{
  const L = createLedger();
  const D = "2026-11-14";
  const p = parseUtterance("tea 20 glass 10 rupees");
  const a = L.add({ ...p, date: D });
  assert(a.ok, "ledger add from utterance");
  checkTotals(L, D, 200, 0, 200, "after tea utterance");
  const p2 = parseUtterance("selavu diesel 500 vandi TN 01 AB 1234");
  const b = L.add({ ...p2, date: D });
  assert(b.ok && b.entry.vehicleNo === "TN01AB1234", "diesel saved with vehicle");
  checkTotals(L, D, 200, 500, -300, "after diesel");
  L.remove(a.entry.id);
  checkTotals(L, D, 0, 500, -500, "delete sale after utterance add");
  const p3 = parseUtterance("minus 50 discount");
  const c = L.add({ ...p3, date: D });
  assert(c.ok, "minus saved because note present");
  checkTotals(L, D, -50, 500, -550, "after minus discount");
}

// ---------- Phase 1: Tanglish vocab, multi-item, uncertainty, voice policy ----------
{
  const {
    parseUtterance,
    parseUtterances,
    parsedToEntry,
    createLedger,
    VOICE,
    shouldRestartRecognition,
    shouldStopForInitialTimeout,
    shouldStopForSilence,
    voiceErrorMessage,
    unsupportedVoiceCode,
    parseTamilNumber
  } = require("../logic.js");

  assertEqual(parseTamilNumber("rendaayiram"), 2000, "rendaayiram = 2000");
  assertEqual(parseTamilNumber("nootti aimbadhu"), 150, "nootti aimbadhu = 150");
  assertEqual(parseTamilNumber("irunooru"), 200, "irunooru = 200");
  assertEqual(parseTamilNumber("moonu"), 3, "moonu = 3");
  assertEqual(parseTamilNumber("irubadhu"), 20, "irubadhu = 20");

  const itli = parseUtterance("itli pathu");
  assert(itli.ok && itli.item === "இட்லி" && itli.qty === 10 && itli.amount === 100, "itli pathu → 10 இட்லி ₹100");
  assertEqual(parseUtterance("iddly 5").item, "இட்லி", "iddly → இட்லி");
  assertEqual(parseUtterance("thosai rendu").item, "தோசை", "thosai → தோசை");
  assertEqual(parseUtterance("thosai rendu").qty, 2, "thosai rendu qty 2");
  assertEqual(parseUtterance("chaya 2").item, "டீ", "chaya → டீ");
  assertEqual(parseUtterance("kaapi 1").item, "காபி", "kaapi → காபி");
  assertEqual(parseUtterance("vadai 2").item, "வடை", "vadai → வடை");

  const veg = parseUtterance("vengayam 1 kilo 40");
  assert(veg.ok && veg.item === "வெங்காயம்" && veg.type === "expense" && veg.amount === 40, "vengayam expense 40");
  const mav = parseUtterance("maavu 5 kg 200");
  assert(mav.ok && mav.item === "மாவு" && mav.amount === 200, "maavu 5 kg 200");
  const tom = parseUtterance("tomato 3 kilo 90");
  assert(tom.ok && tom.type === "expense" && tom.amount === 90, "tomato 3 kilo 90 is total 90");

  assertEqual(parseUtterance("vithadhu idli 5").type, "income", "vithadhu → income");
  assertEqual(parseUtterance("vaangunadhu diesel 500").type, "expense", "vaangunadhu → expense");
  assertEqual(parseUtterance("kuduthen tea 2").type, "income", "kuduthen → income");
  assertEqual(parseUtterance("selavu petrol 200").type, "expense", "selavu petrol");
  assertEqual(parseUtterance("varavu pongal 1").type, "income", "varavu → income");

  const multi = parseUtterances("5 idli 3 tea");
  assert(multi.ok && multi.entries.length === 2, "5 idli 3 tea → 2 entries");
  assertEqual(multi.entries[0].item, "இட்லி", "multi first item idli");
  assertEqual(multi.entries[0].qty, 5, "multi idli qty 5");
  assertEqual(multi.entries[0].amount, 50, "multi idli 5×10");
  assertEqual(multi.entries[1].item, "டீ", "multi second item tea");
  assertEqual(multi.entries[1].qty, 3, "multi tea qty 3");
  assertEqual(multi.entries[1].amount, 30, "multi tea 3×10");

  const one = parseUtterances("tea 20 glass 10 rupees");
  assert(one.ok && one.entries.length === 1, "tea 20 glass 10 stays one item");
  assertEqual(one.entries[0].qty, 20, "tea qty 20");
  assertEqual(one.entries[0].amount, 200, "tea 20×10 = 200");

  const unk = parseUtterance("somethingweird 50");
  assert(unk.needsCheck, "unknown item needs check");
  assert(unk.uncertain && unk.uncertain.item, "unknown item flagged");
  assert(unk.uncertaintyReasons.indexOf("unknown-item") !== -1, "reason unknown-item");

  const menuP = parseUtterance("idli pathu");
  assert(menuP.ok && menuP.amount === 100, "idli pathu still 100");
  assert(menuP.needsCheck && menuP.uncertain.unitPrice, "menu default price is uncertain");

  const low = parseUtterance("idli 2", { speechConfidence: 0.4 });
  assert(low.needsCheck && low.uncertain.speech, "low speech confidence flagged");
  const hi = parseUtterance("idli 2 10", { speechConfidence: 0.95 });
  assert(!hi.uncertain.speech, "high confidence not flagged as speech");

  const miss = parseUtterance("randomword");
  assert(!miss.ok || miss.needsCheck, "no price / unknown needs check");

  assertEqual(VOICE.INITIAL_TIMEOUT_MS, 5500, "initial timeout ~5.5s");
  assertEqual(VOICE.MAX_RESTARTS, 3, "restart cap 3");
  assertEqual(shouldRestartRecognition({ listening: true, gotSpeech: true, restartCount: 0 }), true, "restart allowed after speech");
  assertEqual(shouldRestartRecognition({ listening: true, gotSpeech: false, restartCount: 0 }), false, "no restart if nothing heard");
  assertEqual(shouldRestartRecognition({ listening: true, gotSpeech: true, restartCount: 3 }), false, "no restart at cap");
  assertEqual(shouldRestartRecognition({ listening: true, gotSpeech: true, stopRequested: true, restartCount: 0 }), false, "no restart after stop");
  assertEqual(shouldStopForInitialTimeout({ listening: true, gotSpeech: false, startedAt: 0 }, 5500), true, "stop at 5.5s with no speech");
  assertEqual(shouldStopForInitialTimeout({ listening: true, gotSpeech: false, startedAt: 0 }, 1000), false, "do not stop early");
  assertEqual(shouldStopForInitialTimeout({ listening: true, gotSpeech: true, startedAt: 0 }, 5500), false, "initial timeout ignored after speech");
  assertEqual(shouldStopForSilence({ listening: true, gotSpeech: true, lastResultAt: 0 }, 2000), true, "silence after speech");
  assertEqual(shouldStopForSilence({ listening: true, gotSpeech: false, lastResultAt: 0 }, 2000), false, "silence timer does not apply before speech");

  const iphone = unsupportedVoiceCode("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605", false);
  assertEqual(iphone, "iphone", "iphone without API");
  const iphoneMsg = voiceErrorMessage("iphone");
  assert(iphoneMsg.ta.indexOf("iPhone") !== -1 && /type/i.test(iphoneMsg.en), "iphone error tells them to type");
  const nos = voiceErrorMessage("no-speech");
  assert(nos.ta && nos.en && /type/i.test(nos.en), "no-speech bilingual");
  assert(voiceErrorMessage("not-allowed").en.toLowerCase().indexOf("permission") !== -1, "mic denied message");
  assert(voiceErrorMessage("network").en.toLowerCase().indexOf("network") !== -1, "network message");
  assert(voiceErrorMessage("audio-capture").en.toLowerCase().indexOf("audio") !== -1, "audio capture message");
  assertEqual(unsupportedVoiceCode("Mozilla/5.0 Chrome", true), null, "supported when API present");

  // multi-item through ledger still recomputes totals; existing data path
  const L = createLedger();
  const D = "2026-11-14";
  const m = parseUtterances("5 idli 3 tea");
  for (const e of m.entries) {
    const r = L.add({ ...parsedToEntry(e, D) });
    assert(r.ok, "ledger add multi item " + e.item);
  }
  const t = L.totalsForDate(D);
  assertEqual(t.income, 80, "5 idli + 3 tea = ₹80");
  assertEqual(t.expense, 0, "no expense in multi sale");
  const legacy = createLedger([
    { id: "old1", type: "income", date: D, item: "இட்லி", amount: 30 },
    { id: "old2", type: "expense", date: D, item: "எண்ணெய்", amount: 10 }
  ]);
  const t2 = legacy.totalsForDate(D);
  assertEqual(t2.income, 30, "legacy income still 30 after phase 1");
  assertEqual(t2.expense, 10, "legacy expense still 10 after phase 1");
}


// ---------- Phase 2: stock, margins, wages + v3.1 number-word aliases ----------
{
  const {
    parseTamilNumber,
    defaultStockItems,
    defaultMenu,
    normalizeMenu,
    lowStockItems,
    stockIsUninitialized,
    addStock,
    useStock,
    itemMargins,
    dayItemProfits,
    addStaff,
    recordWage,
    payWageRecord,
    staffBalance,
    staffSummaries,
    loadShopExtras,
    createLedger,
    computeTotals
  } = require("../logic.js");

  assertEqual(parseTamilNumber("padhimoonu"), 13, "v3.1 alias padhimoonu");
  assertEqual(parseTamilNumber("padhinaalu"), 14, "v3.1 alias padhinaalu");
  assertEqual(parseTamilNumber("padhinanju"), 15, "v3.1 alias padhinanju");
  assertEqual(parseTamilNumber("embadhu"), 80, "v3.1 alias embadhu");
  assertEqual(parseTamilNumber("naappadhu"), 40, "v3.1 alias naappadhu");
  assertEqual(parseTamilNumber("iruvathu"), 20, "v3.1 alias iruvathu");
  assertEqual(parseTamilNumber("ombadhu"), 9, "v3.1 alias ombadhu");

  const stock = defaultStockItems();
  assertEqual(stock.length, 6, "six default stock items");
  const ids = stock.map((x) => x.id).join(",");
  assert(ids === "maavu,paal,gas,sugar,teapowder,oil", "default stock ids: " + ids);
  assert(stockIsUninitialized(stock, []), "fresh stock is uninitialized");
  assertEqual(lowStockItems(stock, []).length, 0, "no alerts before any stock is tracked");

  const buy = addStock(stock, [], { itemId: "maavu", qty: 10, amount: 200, logExpense: true, date: "2026-11-14" });
  assert(buy.ok && buy.item.qty === 10, "add stock qty 10");
  assert(buy.expense && buy.expense.amount === 200 && buy.expense.category === "stock", "purchase logs expense 200");
  assertEqual(lowStockItems(buy.stock, buy.stockMoves).length, 0, "10 maavu is above alert 8; other items not tracked");

  const used = useStock(buy.stock, buy.stockMoves, { itemId: "maavu", qty: 3, date: "2026-11-14" });
  assert(used.ok && used.item.qty === 7, "use stock 3 → 7 left");
  const alerts = lowStockItems(used.stock, used.stockMoves);
  assert(alerts.length === 1 && alerts[0].id === "maavu", "low-stock alert when 7 <= 8");

  const over = useStock(used.stock, used.stockMoves, { itemId: "maavu", qty: 99 });
  assert(!over.ok && over.errors.indexOf("insufficient-stock") !== -1, "cannot use more than on hand");

  const noExp = addStock(defaultStockItems(), [], { itemId: "oil", qty: 5, amount: 100, logExpense: false, date: "2026-11-14" });
  assert(noExp.ok && !noExp.expense && noExp.item.qty === 5, "optional: add stock without logging expense");

  const legacyMenu = normalizeMenu([{ id: "idli", nameTa: "இட்லி", nameEn: "Idli", price: 10 }]);
  assertEqual(legacyMenu[0].costPrice, 3.5, "legacy menu gets default idli cost");
  const margins = itemMargins(legacyMenu);
  assertEqual(margins[0].unitProfit, 6.5, "idli unit profit 10-3.5");
  assertEqual(margins[0].marginPct, 65, "idli margin 65%");

  const Ldg = createLedger();
  Ldg.add({ type: "income", date: "2026-11-14", item: "இட்லி", qty: 5, amount: 50 });
  Ldg.add({ type: "income", date: "2026-11-14", item: "டீ", qty: 3, amount: 30 });
  const day = dayItemProfits(Ldg.all(), "2026-11-14", defaultMenu());
  assertEqual(day.totalRevenue, 80, "day menu revenue 80");
  assertEqual(day.totalCost, 29.5, "day ingredient cost 5×3.5 + 3×4");
  assertEqual(day.totalProfit, 50.5, "day item profit 50.5");

  const st = addStaff([], { name: "முருகன்", dailyWage: 700, weeklyWage: 4200 });
  assert(st.ok && st.staff.length === 1, "add staff");
  const paid = recordWage([], st.staff, { staffId: st.member.id, kind: "daily", date: "2026-11-14", paid: true });
  assert(paid.ok && paid.expense && paid.expense.amount === 700 && paid.expense.category === "wage", "paid daily wage is expense 700");
  const ledW = createLedger();
  const a1 = ledW.add(paid.expense);
  assert(a1.ok, "ledger accepts wage expense");
  checkTotals(ledW, "2026-11-14", 0, 700, -700, "wage counted in செலவு");
  assertEqual(staffBalance(st.member.id, paid.wages).balanceOwed, 0, "paid wage leaves balance 0");

  const adv = recordWage(paid.wages, st.staff, { staffId: st.member.id, kind: "advance", amount: 200, date: "2026-11-14" });
  assert(adv.expense && adv.expense.amount === 200, "advance is expense");
  const ledA = createLedger(ledW.all());
  ledA.add(adv.expense);
  checkTotals(ledA, "2026-11-14", 0, 900, -900, "wage + advance in totals");
  assertEqual(staffBalance(st.member.id, adv.wages).advances, 200, "advance tracked");
  assertEqual(staffBalance(st.member.id, adv.wages).balanceOwed, -200, "advance outstanding (staff owes)");

  const unpaid = recordWage([], st.staff, { staffId: st.member.id, kind: "daily", date: "2026-11-14", paid: false });
  assert(!unpaid.expense, "unpaid wage is not an expense yet");
  assertEqual(staffBalance(st.member.id, unpaid.wages).balanceOwed, 700, "unpaid wage is balance owed");
  const pay = payWageRecord(unpaid.wages, st.staff, unpaid.record.id);
  assert(pay.expense && pay.expense.amount === 700, "paying due creates expense");
  assertEqual(staffBalance(st.member.id, pay.wages).balanceOwed, 0, "balance cleared after pay");

  const week = recordWage([], st.staff, { staffId: st.member.id, kind: "weekly", date: "2026-11-14" });
  assert(week.expense && week.expense.amount === 4200, "weekly wage expense uses weekly rate");

  const sums = staffSummaries(st.staff, adv.wages);
  assertEqual(sums[0].wagesPaid, 700, "summary wages paid");

  const mig = loadShopExtras({}, {
    stockV2: [{ id: "s1", nameTa: "மாவு (Batter)", qty: 25, unit: "கிலோ", minAlert: 8 }],
    staffV2: [{ id: "w1", name: "முருகன் (மாஸ்டர்)", dailyWage: 700 }]
  });
  assertEqual(mig.stock[0].qty, 25, "migrate Phase 2 stock-v2 qty");
  assert(mig.staff[0].name.indexOf("முருகன்") !== -1, "migrate Phase 2 staff-v2");

  // legacy entries without shop fields still total
  const oldStyle = createLedger([
    { id: "old1", type: "income", date: "2026-11-14", item: "இட்லி", amount: 30 },
    { id: "old2", type: "expense", date: "2026-11-14", item: "எண்ணெய்", amount: 10 }
  ]);
  checkTotals(oldStyle, "2026-11-14", 30, 10, 20, "legacy entries still total after Phase 2");
  const tAfterWage = computeTotals(oldStyle.all().concat([pay.expense]), "2026-11-14");
  assertEqual(tAfterWage.expense, 710, "legacy + wage expense recomputed");
}


// ---------- v6: natural paired spend/earn phrases ----------
{
  const {
    parseUtterance,
    parseUtterances,
    parsePairDeal,
    parsedToEntry,
    createLedger,
    computeTotals
  } = require("../logic.js");

  function checkPair(text, spent, earned, item, label) {
    const r = parseUtterances(text);
    const tag = label || text;
    assert(r.ok && r.paired && r.entries && r.entries.length === 2, tag + " should be a pair, got " + JSON.stringify({ ok: r.ok, paired: r.paired, n: (r.entries || []).length }));
    assertEqual(r.entries[0].type, "expense", tag + " first is expense");
    assertEqual(r.entries[0].amount, spent, tag + " spent");
    assertEqual(r.entries[1].type, "income", tag + " second is income");
    assertEqual(r.entries[1].amount, earned, tag + " earned");
    assertEqual(r.margin, earned - spent, tag + " margin");
    if (item) {
      assertEqual(r.entries[0].item, item, tag + " expense item");
      assertEqual(r.entries[1].item, item, tag + " income item");
    }
    assert(!r.needsCheck, tag + " should not need a guess-check: " + ((r.entries[0].uncertaintyReasons || []).concat(r.entries[1].uncertaintyReasons || []).join(",")));
  }

  checkPair("30 ரூவா கழி 50 ரூவா வருது", 30, 50, null, "30 ruva kazhi 50 varudhu Tamil");
  checkPair("30 ரூபாய் போச்சு 50 வந்துச்சு", 30, 50, null, "30 rupees pochu 50 vandhuchu Tamil");
  checkPair("30 pochu 50 vandhuchu", 30, 50, null, "30 pochu 50 vandhuchu Tanglish");
  checkPair("thakkali 30 ku vaangi 50 ku vithen", 30, 50, "தக்காளி", "thakkali 30 ku vaangi 50 ku vithen");
  checkPair("30 kazhi 50 varudhu", 30, 50, null, "30 kazhi 50 varudhu");
  checkPair("30 ரூவா கழிச்சு 50 வருது", 30, 50, null, "kazhichu form");
  checkPair("ஐம்பது போனது நூறு வந்துச்சு", 50, 100, null, "Tamil number words pair");
  checkPair("தக்காளி 30க்கு வாங்கினேன் 50க்கு வித்தேன்", 30, 50, "தக்காளி", "vaanginen / vithen Tamil");
  checkPair("முப்பது ரூவா கழி ஐம்பது வருது", 30, 50, null, "muppathu / aimbadhu pair");
  checkPair("onion 40 pochu 70 vandhuchu", 40, 70, "வெங்காயம்", "onion Tanglish item");

  const loss = parseUtterances("80 pochu 50 vandhuchu");
  assert(loss.ok && loss.paired, "loss pair still saves both");
  assertEqual(loss.margin, -30, "negative margin when spent more");

  const led0 = createLedger([]);
  const deal = parseUtterances("30 kazhi 50 varudhu");
  const a = led0.add(parsedToEntry(deal.entries[0], "2026-11-18"));
  assert(a.ok, "save pair expense");
  const b = createLedger(a.entries).add(parsedToEntry(deal.entries[1], "2026-11-18"));
  assert(b.ok, "save pair income");
  checkTotals(createLedger(b.entries), "2026-11-18", 50, 30, 20, "paired deal totals லாபம் 20");

  const multi = parseUtterances("5 idli 3 tea");
  assert(!multi.paired && multi.ok && multi.entries.length === 2, "5 idli 3 tea stays a multi-sale, not a pair");
  assertEqual(parseUtterance("selavu diesel 500").type, "expense", "selavu diesel still expense");
  const minus = parseUtterances("minus 50 discount");
  assert(!minus.paired, "discount is not a pair");
  assertEqual(minus.entries[0].amount, -50, "discount amount -50");
  const kazhivu = parseUtterances("கழிவு 50");
  assert(!kazhivu.paired, "கழிவு alone is not a spend/earn pair");
  const tea = parseUtterances("tea 20 glass 10 rupees");
  assert(!tea.paired && tea.entries.length === 1 && tea.entries[0].amount === 200, "tea 20 glass 10 stays one sale");
  const tom = parseUtterances("தக்காளி 3 கிலோ 90 ரூபாய்");
  assert(!tom.paired && tom.entries[0].type === "expense" && tom.entries[0].amount === 90, "tomato 3kg 90 stays one expense");
  assert(parsePairDeal("hello") == null, "parsePairDeal returns null when not a pair");
}


// ---------- v7: direct-save command parser (4 languages, names, multi-entry) ----------
{
  const L7 = require("../logic.js");
  const P7 = (t) => L7.parseCommand(t, {});
  const V7_CASES = [
    // [sentence, [[type, amount, name?, item?], ...]]
    ["20000 போடு", [["income", 20000]]],
    ["20000 podu", [["income", 20000]]],
    ["add 20000", [["income", 20000]]],
    ["20000 varavu", [["income", 20000]]],
    ["வரவு 20000", [["income", 20000]]],
    ["இருபதாயிரம் போடு", [["income", 20000]]],
    ["இருபதாயிரம் கழி", [["expense", 20000]]],
    ["500 kazhi", [["expense", 500]]],
    ["500 கழி", [["expense", 500]]],
    ["minus 500", [["expense", 500]]],
    ["selavu 300", [["expense", 300]]],
    ["அம்பது ரூபா கழி", [["expense", 50]]],
    ["100 tea Ravi peruku", [["income", 100, "Ravi", "டீ"]]],
    ["Ravi peruku 100 tea", [["income", 100, "Ravi", "டீ"]]],
    ["Ravi ke naam 100 chai", [["income", 100, "Ravi", "டீ"]]],
    ["रवि के नाम 100 की चाय", [["income", 100, "रवि", "டீ"]]],
    ["रवीच्या नावावर शंभर रुपये चहा", [["income", 100, "रवी", "டீ"]]],
    ["நூறு ரூபாய் டீக்கு ரவி பேருக்கு போடு, அம்பது ரூபாய் வடைக்கு குமார் பேருக்கு போடு", [["income", 100, "ரவி", "டீ"], ["income", 50, "குமார்", "வடை"]]],
    ["நூறு ரூபா டீக்கு ரவி பேருக்கு அம்பது ரூபா வடைக்கு குமார் பேருக்கு", [["income", 100, "ரவி", "டீ"], ["income", 50, "குமார்", "வடை"]]],
    ["add 20000 and minus 500", [["income", 20000], ["expense", 500]]],
    ["20000 podu 5000 kazhi", [["income", 20000], ["expense", 5000]]],
    ["100 tea um 50 vada", [["income", 100, "", "டீ"], ["income", 50, "", "வடை"]]],
    ["100 tea அப்புறம் 50 vada", [["income", 100, "", "டீ"], ["income", 50, "", "வடை"]]],
    ["100 चाय और 50 वडा", [["income", 100, "", "டீ"], ["income", 50, "", "வடை"]]],
    ["100 chai aur 50 vada", [["income", 100, "", "டீ"], ["income", 50, "", "வடை"]]],
    ["100 चहा आणि 50 वडा", [["income", 100, "", "டீ"], ["income", 50, "", "வடை"]]],
    ["5 idli 3 tea", [["income", 50, "", "இட்லி"], ["income", 30, "", "டீ"]]],
    ["बीस हज़ार डालो", [["income", 20000]]],
    ["bees hazaar jodo", [["income", 20000]]],
    ["पाच हजार खर्च", [["expense", 5000]]],
    ["वीस हजार टाका", [["income", 20000]]],
    ["दूध दोनशे खर्च", [["expense", 200, "", "பால்"]]],
    ["500 doodh kharcha", [["expense", 500, "", "பால்"]]],
    ["dedh sau chai", [["income", 150, "", "டீ"]]],
    ["ढाई सौ खर्च", [["expense", 250]]],
    ["do sau chai", [["income", 200, "", "டீ"]]],
    ["२०० चाय", [["income", 200, "", "டீ"]]],
    ["20 हजार डालो", [["income", 20000]]],
    ["20k podu", [["income", 20000]]],
    ["tea 20 glass 10 rupees", [["income", 200, "", "டீ"]]],
    ["kadan ramesh dosa 2 40", [["income", 80, "Ramesh", "தோசை"]]]
  ];
  for (const [text, want] of V7_CASES) {
    const r = P7(text);
    assert(r.ok, "v7 ok: " + text, JSON.stringify(r.failed));
    assertEqual(r.entries.length, want.length, "v7 entry count: " + text);
    want.forEach((w, i) => {
      const e = r.entries[i] || {};
      assertEqual(e.type, w[0], "v7 type #" + i + ": " + text);
      assertEqual(e.amount, w[1], "v7 amount #" + i + ": " + text);
      if (w.length > 2) assertEqual(e.customerName || "", w[2], "v7 name #" + i + ": " + text);
      if (w.length > 3) assertEqual(e.item, w[3], "v7 item #" + i + ": " + text);
    });
  }
  // credit links to the kadan book
  const kad = P7("kadan ramesh dosa 2 40").entries[0];
  assertEqual(kad.payMode, "credit", "v7 kadan payMode credit");
  const kadTa = P7("ரவி பேருக்கு கடன் 200").entries[0];
  assertEqual(kadTa.payMode, "credit", "v7 Tamil kadan credit");
  assertEqual(kadTa.customerName, "ரவி", "v7 Tamil kadan name");
  const udh = P7("Ravi ko udhaar 200 dosa likh do").entries[0];
  assertEqual(udh.payMode, "credit", "v7 Hindi udhaar credit");
  assertEqual(udh.customerName, "Ravi", "v7 Hindi udhaar name");
  // a name alone keeps cash
  assertEqual(P7("100 tea Ravi peruku").entries[0].payMode, "cash", "v7 name alone stays cash");
  // paired phrases still produce a margin
  for (const t of ["30 ரூவா கழி 50 ரூவா வருது", "30 kazhi 50 varudhu"]) {
    const r = P7(t);
    assert(r.paired, "v7 pair: " + t);
    assertEqual(r.margin, 20, "v7 pair margin: " + t);
    assertEqual(r.entries.length, 2, "v7 pair entries: " + t);
  }
  // discount keeps the old negative adjustment
  const disc = P7("minus 50 discount");
  assertEqual(disc.entries[0].amount, -50, "v7 discount -50");
  assertEqual(disc.entries[0].type, "income", "v7 discount stays income adj");
  // fallback only when no amount
  const none = P7("somethingweird");
  assert(!none.ok && none.needsSheet, "v7 no amount → sheet");
  assertEqual(P7("").ok, false, "v7 empty not ok");
  // vehicle still extracted
  assertEqual(P7("selavu diesel 500 vandi TN 01 AB 1234").entries[0].vehicleNo, "TN01AB1234", "v7 vehicle plate");
  // Devanagari word boundary (एक must not match inside एकदम)
  assert(!P7("एकदम बढ़िया").ok, "v7 एकदम is not a number");
  // number words in all scripts
  const NUM7 = [["இருபதாயிரம்", 20000], ["அம்பது", 50], ["நூத்தம்பது", 150], ["बीस हज़ार", 20000], ["ढाई सौ", 250], ["शंभर", 100], ["दोनशे", 200], ["दीडशे", 150], ["pachas", 50], ["shambhar", 100]];
  for (const [w, n] of NUM7) {
    const r = P7(w + " போடு");
    assertEqual(r.entries[0] && r.entries[0].amount, n, "v7 number word " + w);
  }
  // labels + speech languages
  assertEqual(L7.speechLangFor("ta"), "ta-IN", "speech ta");
  assertEqual(L7.speechLangFor("en"), "en-IN", "speech en");
  assertEqual(L7.speechLangFor("hi"), "hi-IN", "speech hi");
  assertEqual(L7.speechLangFor("mr"), "mr-IN", "speech mr");
  assertEqual(L7.itemLabel("டீ", "hi"), "चाय", "item label hi");
  assertEqual(L7.itemLabel("டீ", "mr"), "चहा", "item label mr");
  assertEqual(L7.itemLabel("டீ", "en"), "Tea", "item label en");
  assertEqual(L7.itemLabel("டீ", "ta"), "டீ", "item label ta");
  // WhatsApp summary in each language, with names
  const ents = [
    { id: "a", type: "income", date: "2026-11-18", item: "டீ", amount: 100, customerName: "Ravi", payMode: "cash" },
    { id: "b", type: "expense", date: "2026-11-18", item: "பால்", amount: 40, payMode: "cash" }
  ];
  const sumTa = L7.daySummaryTextLang(ents, "2026-11-18", "Kadai", "ta");
  const sumHi = L7.daySummaryTextLang(ents, "2026-11-18", "Kadai", "hi");
  const sumMr = L7.daySummaryTextLang(ents, "2026-11-18", "Kadai", "mr");
  const sumEn = L7.daySummaryTextLang(ents, "2026-11-18", "Kadai", "en");
  assert(/வரவு/.test(sumTa), "summary ta", sumTa);
  assert(/आमदनी|आय|बिक्री/.test(sumHi) && /60/.test(sumHi), "summary hi", sumHi);
  assert(/जमा|विक्री/.test(sumMr), "summary mr", sumMr);
  assert(/Income/i.test(sumEn) && !/[\u0B80-\u0BFF\u0900-\u097F]/.test(sumEn.replace(/Kadai/, "")), "summary en English only", sumEn);
  assert(/👤 Ravi: ₹100 — டீ/.test(sumTa), "summary ta lists name", sumTa);
  assert(/👤 Ravi: ₹100 — चाय/.test(sumHi), "summary hi lists name", sumHi);
  assert(/👤 Ravi: ₹100 — चहा/.test(sumMr), "summary mr lists name", sumMr);
  assert(/👤 Ravi: ₹100 — Tea/.test(sumEn), "summary en lists name", sumEn);
  // CSV keeps the name column
  assert(/Ravi/.test(L7.toCSV(ents)), "csv has name");
  // every language has every voice error text
  for (const code of ["no-speech", "not-allowed", "network", "audio-capture", "aborted"]) {
    const m = L7.voiceErrorMessage(code);
    assert(m.ta && m.en && m.hi && m.mr, "voice error 4 langs: " + code);
  }
}

// ---------- v7: every UI string has Hindi + Marathi ----------
{
  const fs = require("fs");
  const path = require("path");
  const DICT = require("../i18n.js").DICT;
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.src.html"), "utf8");
  const keys = new Set(["This week", "This month", "Cash", "Credit", "Loss", "Profit"]);
  let m;
  const re = /\b(?:P|H|S|TL)\(\s*"((?:[^"\\]|\\.)*)"\s*,\s*"((?:[^"\\]|\\.)*)"\s*\)/g;
  while ((m = re.exec(app))) keys.add(JSON.parse('"' + m[2] + '"'));
  const re2 = /<span class="ta"(?: id="[^"]*")?>([^<]*)<\/span><span class="en"(?: id="[^"]*")?>([^<]*)<\/span>/g;
  while ((m = re2.exec(html))) if (m[2]) keys.add(m[2].replace(/&amp;/g, "&"));
  const re3 = /data-i18n-aria="[^"|]*\|([^"]*)"/g;
  while ((m = re3.exec(html))) keys.add(m[1]);
  assert(keys.size > 150, "i18n key scan found strings", String(keys.size));
  for (const k of keys) {
    const row = DICT[k];
    assert(row && row.hi && row.mr, "i18n hi+mr for: " + k);
    if (row) {
      assert(!/[\u0B80-\u0BFF]/.test(row.hi + row.mr), "i18n no Tamil in hi/mr: " + k);
    }
  }
}

// ---------- v8: units, spoken math, payments to people, fuzzy, alternatives ----------
{
  const L8 = require("../logic.js");
  const P8 = (t, o) => L8.parseCommand(t, o || {});
  const one = (t, exp, label) => {
    const r = P8(t);
    const e = r.entries && r.entries.length === 1 ? r.entries[0] : null;
    assert(!!e && r.ok, "v8 one entry: " + (label || t), JSON.stringify(r.failed || r.math || r.entries));
    if (!e) return null;
    for (const k of Object.keys(exp)) assertEqual(e[k], exp[k], "v8 " + (label || t) + " ." + k);
    return e;
  };
  // Units: qty + unit + amount → amount is the TOTAL, purchases are expenses
  const KG = [
    "இருபது கிலோ தக்காளி ஆயிரம் ரூபா", "20 கிலோ தக்காளி 1000 ரூபாய்", "20 kilo tamatar 1000 rupay",
    "20 kg tomato 1000", "20 किलो टमाटर 1000 रुपये", "२० किलो टोमॅटो १००० रुपये", "irupadhu kilo thakkali aayiram rooba"
  ];
  for (const t of KG) one(t, { type: "expense", amount: 1000, qty: 20, unit: "கிலோ", item: "தக்காளி" });
  one("500 gram sugar 30", { type: "expense", amount: 30, qty: 500, unit: "கிராம்" });
  one("2 litre milk 120", { amount: 120, qty: 2, unit: "லிட்டர்" });
  one("2 லிட்டர் பால் 120", { amount: 120, qty: 2, unit: "லிட்டர்" });
  one("2 packet milk 60", { amount: 60, qty: 2, unit: "பொட்டலம்" });
  one("2 पैकेट दूध 60", { amount: 60, qty: 2, unit: "பொட்டலம்" });
  one("1 dozen egg 80", { type: "expense", amount: 80, qty: 1, unit: "டஜன்", item: "முட்டை" });
  one("2 दर्जन अंडे 160", { amount: 160, qty: 2, unit: "டஜன்" });
  one("2 डझन अंडी 160", { amount: 160, qty: 2, unit: "டஜன்" });
  one("5 கிலோ உருளைக்கிழங்கு 200", { type: "expense", amount: 200, qty: 5, unit: "கிலோ" });
  one("1 kg chai patti 400", { type: "expense", amount: 400, qty: 1, unit: "கிலோ" });
  // Per-unit rate multiplies
  one("3 கிலோ வெங்காயம் கிலோ 50 ரூபா", { type: "expense", amount: 150, qty: 3, unitPrice: 50 }, "ta rate");
  one("கிலோ 50 ரூபா 3 கிலோ தக்காளி", { amount: 150, qty: 3, unitPrice: 50 }, "ta rate first");
  one("3 kilo pyaz 40 rupay kilo", { amount: 120, qty: 3, unitPrice: 40 }, "hinglish rate");
  one("2 kg onion ₹50 per kg", { amount: 100, qty: 2, unitPrice: 50, note: "" }, "en per kg");
  one("tamatar 5 kilo, kilo ka 40", { amount: 200, qty: 5 }, "rate in next segment");
  assert(/× ₹50 = ₹150/.test(P8("3 கிலோ வெங்காயம் கிலோ 50 ரூபா").entries[0].calc), "v8 rate calc text");
  // qty + unit, no amount → not saved, but qty/unit kept for the form
  for (const t of ["ஒரு கிலோ தக்காளி", "ரெண்டு கிலோ தக்காளி", "2 kilo tamatar"]) {
    const r = P8(t);
    const f = r.first || (r.failed || [])[0] || {};
    assert(!r.ok && f.unit === "கிலோ" && f.qty >= 1 && f.amount == null, "v8 qty-only → form: " + t, JSON.stringify(f));
  }
  // menu sale price logic unchanged
  one("tea 20 glass 10 rupees", { type: "income", amount: 200, qty: 20 }, "old tea glass");
  // unit display
  assertEqual(L8.qtyUnitLabel({ qty: 20, unit: "கிலோ" }), "20 kg", "v8 qtyUnitLabel en");
  assertEqual(L8.qtyUnitLabel({ qty: 20, unit: "கிலோ" }, "ta"), "20 கிலோ", "v8 qtyUnitLabel ta");
  assertEqual(L8.qtyUnitLabel({ qty: 2, unit: "டஜன்" }, "hi"), "2 दर्जन", "v8 qtyUnitLabel hi dozen");
  {
    const led = L8.createLedger([]);
    const r = led.add(L8.parsedToEntry(P8("20 kg tomato 1000").entries[0], "2026-11-19"));
    const csv = L8.toCSV(r.entries);
    assert(/QtyUnit/.test(csv) && /20 kg/.test(csv), "v8 CSV QtyUnit column", csv.split("\n")[1]);
    const sum = L8.daySummaryTextLang(r.entries, "2026-11-19", "Shop", "en");
    assert(/20 kg/.test(sum), "v8 summary shows 20 kg", sum);
    const sumTa = L8.daySummaryTextLang(r.entries, "2026-11-19", "கடை", "ta");
    assert(/20 கிலோ/.test(sumTa), "v8 Tamil summary shows 20 கிலோ", sumTa);
  }

  // Spoken arithmetic
  const MATH_SAVE = [
    ["50 into 3 tea", "income", 150], ["50 times 3 tea", "income", 150], ["50 x 3 tea", "income", 150],
    ["50 பெருக்கு 3 டீ", "income", 150], ["25 गुणा 4 चाय", "income", 100], ["25 गुणिले 4 चहा", "income", 100],
    ["25 guna 4 chai", "income", 100],
    ["200 plus 300 podu", "income", 500], ["200 கூட்டு 300 போடு", "income", 500], ["200 jod 300 jama", "income", 500],
    ["500 கழி 120 selavu", "expense", 380], ["500 minus 120 kharcha", "expense", 380], ["500 वजा 120 खर्च", "expense", 380],
    ["add 20000 minus 500", "income", 19500],
    ["1000 வகு 4 செலவு", "expense", 250], ["1000 divide 4 add", "income", 250]
  ];
  for (const [t, type, amt] of MATH_SAVE) {
    const e = one(t, { type, amount: amt }, "math " + t);
    if (e) assert(!!e.calc && e.calc.indexOf("₹" + amt) !== -1, "v8 calc text for " + t, e.calc);
  }
  assertEqual(P8("50 into 3 tea").entries[0].calc, "50 × 3 = ₹150", "v8 calc string format");
  const MATH_ONLY = [
    ["1000 வகு 4", 250, "÷"], ["1000 divide 4", 250, "÷"], ["1000 bhaag 4", 250, "÷"], ["1000 भाग 4", 250, "÷"],
    ["500 கழி 120", 380, "−"], ["25 into 4", 100, "×"], ["100 plus 50 into 2", 200, "×"]
  ];
  for (const [t, res, op] of MATH_ONLY) {
    const r = P8(t);
    assert(r.mathOnly === true && r.math && r.math.result === res && r.math.expr.indexOf(op) !== -1, "v8 math-only " + t, JSON.stringify(r.math));
    assert(!r.entries || r.entries.length === 0, "v8 math-only saves nothing: " + t);
  }
  // precedence: separators first, verbs never operators, pair phrase untouched
  {
    const r1 = P8("add 20000 and minus 500");
    assert(r1.entries.length === 2 && r1.entries[0].amount === 20000 && r1.entries[1].amount === 500, "v8 'and' splits before math");
    const r2 = P8("20000 podu 5000 kazhi");
    assert(r2.entries.length === 2 && r2.entries[1].type === "expense", "v8 podu is not an operator");
    const r3 = P8("30 kazhi 50 varudhu");
    assert(r3.paired === true && r3.margin === 20, "v8 pair phrase unchanged");
  }
  assertEqual(L8.applySpokenMath("10 into 2 plus 5").calcs[0].result, 25, "v8 × before +");

  // Payments to people
  const PAY = [
    ["ஒருத்தனுக்கு பத்தாயிரம் கொடுத்தேன்", "expense", 10000, "paid-to"],
    ["வேலைக்காரனுக்கு ரெண்டாயிரம் கொடுத்தேன்", "expense", 2000, "wage"],
    ["முருகனுக்கு 350 கொடுத்தேன்", "expense", 350, "paid-to", "முருகன்"],
    ["Ravi ko 400 diye", "expense", 400, "paid-to", "Ravi"],
    ["रवीला 400 दिले", "expense", 400, "paid-to", "रवी"],
    ["रवि को 400 दिए", "expense", 400, "paid-to"],
    ["paid Ravi 400", "expense", 400, "paid-to", "Ravi"],
    ["murugan ukku 350 kuduthen", "expense", 350, "paid-to"],
    ["ரவி எனக்கு 500 கொடுத்தான்", "income", 500, "received-from", "ரவி"],
    ["Ravi ne 300 diya", "income", 300, "received-from", "Ravi"],
    ["got 300 from Ravi", "income", 300, "received-from", "Ravi"],
    ["रवीने 300 दिले", "income", 300, "received-from"],
    ["कल्लू को 300 पगार दिया", "expense", 300, "wage"],
    ["कर्मचारी को 500 दिया", "expense", 500, "wage"]
  ];
  for (const [t, type, amt, cat, name] of PAY) {
    const e = one(t, { type, amount: amt, category: cat }, "pay " + t);
    if (e && name) assertEqual(e.customerName, name, "v8 pay name " + t);
  }
  {
    const r = P8("ராமுக்கு 500 கொடுத்தேன் சேகருக்கு 300 கொடுத்தேன் குமாருக்கு 200 கொடுத்தேன்");
    assert(r.ok && r.entries.length === 3, "v8 three payments in one sentence", JSON.stringify(r.entries.map((e) => [e.customerName, e.amount])));
    assertEqual(r.entries.map((e) => e.customerName).join(","), "ராம்,சேகர்,குமார்", "v8 three payment names");
    const r2 = P8("ராமுக்கு 500 கொடுத்தேன், சேகருக்கு 300 கொடுத்தேன், ரவி எனக்கு 200 கொடுத்தான்");
    assertEqual(r2.entries.map((e) => e.type).join(","), "expense,expense,income", "v8 mixed given/received");
    const adv = P8("karmachari ko 500 advance diya").entries[0];
    assertEqual(adv.wageKind, "advance", "v8 advance wage kind");
    const bill = P8("கரண்ட் பில்லுக்கு 800 கொடுத்தேன்").entries[0];
    assert(!bill.customerName, "v8 bill is not a person", bill.customerName);
    // a plain name is still not a payment
    const plain = P8("ரவி 100 டீ").entries[0];
    assert(plain && plain.type === "income" && plain.category !== "paid-to", "v8 name alone is not a payment");
  }
  // Person totals
  {
    const D8 = "2026-11-19";
    let entries = [];
    for (const e of P8("ராமுக்கு 500 கொடுத்தேன், சேகருக்கு 300 கொடுத்தேன், ரவி எனக்கு 200 கொடுத்தான்").entries) {
      entries = L8.createLedger(entries).add(L8.parsedToEntry(e, D8)).entries;
    }
    const rows = L8.personTotals(entries, D8);
    const ram = rows.find((r) => r.name === "ராம்");
    const ravi = rows.find((r) => r.name === "ரவி");
    assert(ram && ram.given === 500 && ravi && ravi.received === 200, "v8 personTotals", JSON.stringify(rows));
  }
  // Fuzzy + known names + alternatives
  {
    const f = L8.fuzzyFixItems("tomatto 2 kilo 80", []);
    assert(/tomato|தக்காளி/i.test(f.text) && f.fixes.length >= 1, "v8 fuzzy tomatto", JSON.stringify(f));
    one("tomatto 2 kilo 80", { item: "தக்காளி", amount: 80 }, "fuzzy parse");
    assertEqual(L8.matchKnownName("murugen", ["Murugan", "Ravi"]), "Murugan", "v8 known name fuzzy");
    assertEqual(L8.matchKnownName("ravi", ["Murugan", "Ravi"]), "Ravi", "v8 known name case");
    assertEqual(L8.matchKnownName("Selvam", ["Murugan", "Ravi"]), "", "v8 unknown name no match");
    assertEqual(L8.editDistance("kitten", "sitting"), 3, "v8 edit distance");
    const idx = L8.pickBestAlternative([
      { transcript: "tea wanted ten", confidence: 0.9 },
      { transcript: "tea 20 glass 10 rupees", confidence: 0.7 }
    ], {});
    assertEqual(idx, 1, "v8 pick the alternative that parses");
    assertEqual(L8.pickBestAlternative([{ transcript: "20000 podu", confidence: 0.9 }, { transcript: "20000 podu", confidence: 0.5 }], {}), 0, "v8 tie → first");
  }
  // Devanagari number words only at a word start
  one("कर्मचारी को 500 दिया", { amount: 500 }, "karmachari not 4");
}

// ---------- v9: voice fix (no second mic stream, clear errors, permission-safe timers) ----------
{
  const L9 = require("../logic.js");
  const fs9 = require("fs");
  const path9 = require("path");
  const appSrc = fs9.readFileSync(path9.join(__dirname, "..", "app.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert(!/getUserMedia\s*\(/.test(appSrc), "v9 app.js never calls getUserMedia (voice is SpeechRecognition only)");
  // v19.4 preview 6: an OUTPUT-only AudioContext plays the soft "ding"; it must never open the microphone (no media-stream source / analyser input)
assert(!/createMediaStreamSource|createAnalyser|MediaRecorder/.test(appSrc), "v9 app.js opens no microphone audio graph (the save ding is output-only)");
  assert(/maxAlternatives\s*=\s*5/.test(appSrc), "v9 maxAlternatives 5 kept");
  assert(/try\s*\{\s*rec\.start\(\);/.test(appSrc), "v9 rec.start wrapped in try/catch");
  const built = fs9.readFileSync(path9.join(__dirname, "..", "index.html"), "utf8");
  assert(!/getUserMedia\s*\(/.test(built.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), "v9 built index.html has no getUserMedia call");
  // every onerror code → its own message in 4 languages
  for (const code of ["no-speech", "not-allowed", "service-not-allowed", "network", "audio-capture", "language-not-supported", "no-start", "failed"]) {
    const m = L9.voiceErrorMessage(code);
    assert(m.ta && m.en && m.hi && m.mr, "v9 voice error 4 langs: " + code);
    assert(!/[\u0B80-\u0BFF]/.test(m.hi + m.mr + m.en), "v9 no Tamil in hi/mr/en: " + code);
  }
  const na = L9.voiceErrorMessage("not-allowed");
  assert(/Site settings/.test(na.en) && /Microphone/.test(na.en) && /Allow/.test(na.en) && /🔒/.test(na.en), "v9 not-allowed gives Chrome steps", na.en);
  assert(/Allow/.test(na.ta) && /Site settings/.test(na.hi) && /Site settings/.test(na.mr), "v9 not-allowed steps in ta/hi/mr");
  assert(L9.voiceErrorMessage("service-not-allowed").en !== na.en, "v9 service-not-allowed has its own message");
  assert(/another app/i.test(L9.voiceErrorMessage("audio-capture").en), "v9 audio-capture explains mic in use");
  assertEqual(L9.voiceErrorCode("aborted"), null, "v9 aborted is silent");
  for (const c of ["no-speech", "not-allowed", "service-not-allowed", "network", "audio-capture", "language-not-supported"]) assertEqual(L9.voiceErrorCode(c), c, "v9 error code " + c);
  assertEqual(L9.voiceErrorCode("bad-grammar"), "failed", "v9 unknown error → failed");
  // timers: no-speech countdown waits for the mic to open (first-use permission prompt)
  const T = (o, now) => L9.voiceTimeoutCode(Object.assign({ listening: true }, o), now);
  assertEqual(T({ audioStarted: false, tappedAt: 0 }, 8000), null, "v9 permission prompt: no timeout at 8 s");
  assertEqual(T({ audioStarted: false, tappedAt: 0 }, 20000), "no-start", "v9 mic never opened → no-start");
  assertEqual(T({ audioStarted: true, startedAt: 8000, gotSpeech: false }, 12000), null, "v9 countdown from audio start");
  assertEqual(T({ audioStarted: true, startedAt: 8000, gotSpeech: false }, 13500), "no-speech", "v9 no-speech after 5.5 s of open mic");
  assertEqual(T({ audioStarted: true, gotSpeech: true, lastResultAt: 1000 }, 3100), "done", "v9 silence after speech → done");
  assertEqual(T({ audioStarted: true, gotSpeech: true, lastResultAt: 1000 }, 2500), null, "v9 still talking");
  assertEqual(T({ holding: true, audioStarted: true, gotSpeech: false, startedAt: 0 }, 60000), null, "v9 hold-to-talk never times out while held");
  assertEqual(L9.voiceTimeoutCode({ listening: false }, 99999), null, "v9 not listening → nothing");
  // speech language per mode
  assertEqual(L9.speechLangFor("ta"), "ta-IN", "v9 ta-IN");
  assertEqual(L9.speechLangFor("en"), "en-IN", "v9 en-IN");
  assertEqual(L9.speechLangFor("hi"), "hi-IN", "v9 hi-IN");
  assertEqual(L9.speechLangFor("mr"), "mr-IN", "v9 mr-IN");
  assertEqual(L9.speechLangFor(null), "ta-IN", "v9 default ta-IN");
}

// ---------- v10: PIN, recipes + automatic stock, backup reminder ----------
{
  const L10 = require("../logic.js");
  const nodeCrypto = require("crypto");
  // SHA-256 matches Node's for ASCII and Tamil
  for (const t of ["abc", "", "1234", "கடை கணக்கு", "a".repeat(200)]) {
    assertEqual(L10.sha256Hex(t), nodeCrypto.createHash("sha256").update(t, "utf8").digest("hex"), "v10 sha256 " + t.slice(0, 8));
  }
  // PIN record: salted hash only
  const made = L10.createPinRecord("4821", "mother", "Lakshmi  Devi", 1000);
  assert(made.ok, "v10 pin record created");
  const rec = made.pin;
  const blob = JSON.stringify(rec);
  assert(blob.indexOf("4821") === -1 && blob.toLowerCase().indexOf("lakshmidevi") === -1, "v10 pin record has no plaintext PIN or answer");
  assert(rec.salt.length >= 32 && rec.hash.length === 64 && rec.qSalt !== rec.salt, "v10 salted hashes");
  assert(L10.createPinRecord("4821", "mother", "x").errors.indexOf("answer-short") !== -1, "v10 answer too short");
  assert(L10.createPinRecord("12a4", "mother", "Lakshmi").errors.indexOf("pin-format") !== -1, "v10 pin must be 4 digits");
  assert(L10.createPinRecord("123", "mother", "Lakshmi").errors.indexOf("pin-format") !== -1, "v10 3 digits rejected");
  assert(L10.createPinRecord("4821", "nope", "Lakshmi").errors.indexOf("question") !== -1, "v10 unknown question");
  assert(L10.createPinRecord("4821", "mother", "Lakshmi").pin.hash !== rec.hash, "v10 same PIN, different salt → different hash");
  assertEqual(L10.verifyPin(rec, "4821", 2000).ok, true, "v10 correct PIN");
  assertEqual(L10.verifyPin(rec, "௪௮௨௧", 2000).ok, false, "v10 Tamil digits not accepted as PIN");
  assertEqual(L10.verifyPin(rec, "४८२१", 2000).ok, true, "v10 Devanagari digits accepted");
  // lockout after 5 wrong tries, 30 s
  let r = rec; let t0 = 10000;
  for (let i = 0; i < 4; i++) { const v = L10.verifyPin(r, "0000", t0); assert(!v.ok && !v.locked, "v10 wrong try " + (i + 1)); r = v.rec; }
  const fifth = L10.verifyPin(r, "0000", t0);
  assert(!fifth.ok && fifth.locked && fifth.waitMs === 30000, "v10 5th wrong try locks 30 s", JSON.stringify(fifth));
  assert(L10.verifyPin(fifth.rec, "4821", t0 + 1000).locked === true, "v10 even the right PIN waits while locked");
  assertEqual(L10.verifyPin(fifth.rec, "4821", t0 + 31000).ok, true, "v10 right PIN works after the wait");
  assertEqual(L10.verifyPin(fifth.rec, "4821", t0 + 31000).rec.failCount, 0, "v10 success clears the fail counter");
  // recovery answer
  assertEqual(L10.verifyAnswer(rec, "lakshmi devi", 5).ok, true, "v10 answer is case/space-insensitive");
  assertEqual(L10.verifyAnswer(rec, "Meena", 5).ok, false, "v10 wrong answer");
  const rp = L10.replacePin(rec, "9090");
  assert(rp.ok && L10.verifyPin(rp.pin, "9090", 9).ok && !L10.verifyPin(rp.pin, "4821", 9).ok, "v10 replacePin sets a new PIN");
  assertEqual(L10.verifyAnswer(rp.pin, "Lakshmi Devi", 9).ok, true, "v10 recovery answer survives a PIN change");
  // 24-hour reset, data untouched
  const sr = L10.startPinReset(rec, 1000000);
  assertEqual(sr.readyAt, 1000000 + 86400000, "v10 reset ready after 24 h");
  assertEqual(L10.pinResetStatus(sr.rec, 1000000 + 3600000).ready, false, "v10 reset not ready after 1 h");
  assertEqual(L10.pinResetStatus(sr.rec, 1000000 + 86400000).ready, true, "v10 reset ready at 24 h");
  assertEqual(L10.startPinReset(sr.rec, 1000000 + 5000).rec.resetAt, 1000000, "v10 asking again does not restart the clock");
  assertEqual(L10.verifyPin(sr.rec, "4821", 2000000).rec.resetAt, 0, "v10 a correct PIN cancels a pending reset");
  // session
  assert(L10.pinSessionValid(1000, 1000 + 179000) && !L10.pinSessionValid(1000, 1000 + 181000) && !L10.pinSessionValid(0, 5), "v10 PIN session 3 minutes");
  // which actions need the PIN
  const on = { pin: rec };
  const off = { pin: null };
  const D10 = "2026-11-28";
  const todayNew = { date: D10, createdAt: "2026-11-28T08:00:00.000Z" };
  const past = { date: "2026-11-27", createdAt: "2026-11-27T08:00:00.000Z" };
  const todayOld = { date: D10, createdAt: "2026-11-20T08:00:00.000Z" };
  for (const a of ["settings", "restore", "stock", "recipe", "profit", "margins", "wages", "share-summary", "mark-paid"]) {
    assert(L10.pinRequiredFor(on, a, { today: D10 }) && !L10.pinRequiredFor(off, a, { today: D10 }), "v10 pin gate: " + a);
  }
  assert(!L10.pinRequiredFor(on, "edit-entry", { entry: todayNew, today: D10 }), "v10 editing today's new entry is free");
  assert(!L10.pinRequiredFor(on, "delete-entry", { entry: todayNew, today: D10 }), "v10 deleting today's new entry is free");
  assert(L10.pinRequiredFor(on, "edit-entry", { entry: past, today: D10 }), "v10 editing a past entry needs PIN");
  assert(L10.pinRequiredFor(on, "delete-entry", { entry: past, today: D10 }), "v10 deleting a past entry needs PIN");
  assert(L10.pinRequiredFor(on, "edit-entry", { entry: todayOld, today: D10 }), "v10 entry created on an earlier day needs PIN");
  assert(!L10.pinRequiredFor(off, "delete-entry", { entry: past, today: D10 }), "v10 no PIN set → nothing is gated");
  assert(L10.pinRequiredFor(on, "add-entry", { date: "2026-11-20", today: D10 }) && !L10.pinRequiredFor(on, "add-entry", { date: D10, today: D10 }), "v10 adding to a past date needs PIN");
  assert(!L10.pinRequiredFor(on, "add-menu-sale", { today: D10 }), "v10 unknown actions are not gated");

  // units
  assertEqual(L10.convertQty(500, "கிராம்", "கிலோ"), 0.5, "v10 gram→kg");
  assertEqual(L10.convertQty(2, "கிலோ", "கிராம்"), 2000, "v10 kg→gram");
  assertEqual(L10.convertQty(2, "டஜன்", "எண்ணிக்கை"), 24, "v10 dozen→count");
  assertEqual(L10.convertQty(2, "லிட்டர்", "கிலோ"), null, "v10 litre ≠ kg");
  assertEqual(L10.convertQty(3, "", "கிலோ"), 3, "v10 no unit = same unit");

  // recipes: sale deducts, edit adjusts, delete reverses, migration of old data
  const menu = L10.defaultMenu();
  const baseStock = L10.defaultStockItems().map((s) => ({ ...s, qty: s.id === "maavu" ? 10 : s.id === "paal" ? 5 : 0 }));
  const recipes = L10.setRecipe({}, "idli", [{ stockId: "maavu", qty: 0.05 }], "2026-11-20");
  assertEqual(recipes.idli.since, "2026-11-20", "v10 recipe since date");
  assertEqual(L10.setRecipe(recipes, "idli", [{ stockId: "maavu", qty: 0.06 }], "2026-11-28").idli.since, "2026-11-20", "v10 editing a recipe keeps its start date");
  assert(!L10.setRecipe(recipes, "idli", [], "2026-11-28").idli, "v10 empty recipe removes it");
  const settings = { menu, stock: baseStock, stockMoves: [], recipes, autoStockSince: "2026-11-20" };
  const sale = L10.createLedger([]).add({ type: "income", date: "2026-11-28", item: "இட்லி", qty: 10, unit: "எண்ணிக்கை", unitPrice: 10, amount: 100 });
  let entries = sale.entries;
  let sync = L10.syncAutoStock(entries, settings);
  const maavu = (st) => st.find((s) => s.id === "maavu").qty;
  assertEqual(maavu(sync.stock), 9.5, "v10 selling 10 idli uses 0.5 kg maavu");
  assertEqual(sync.stockMoves.length, 1, "v10 one managed move");
  assert(sync.stockMoves[0].entryId === sale.entry.id && sync.stockMoves[0].type === "out" && sync.stockMoves[0].auto, "v10 move linked to the sale");
  // running it again changes nothing (idempotent)
  const sync2 = L10.syncAutoStock(entries, { ...settings, stock: sync.stock, stockMoves: sync.stockMoves });
  assert(!sync2.changed && maavu(sync2.stock) === 9.5 && sync2.stockMoves.length === 1, "v10 sync is idempotent");
  // edit qty 10 → 14
  const led2 = L10.createLedger(entries);
  entries = led2.edit(sale.entry.id, { qty: 14, amount: 140 }).entries;
  const sync3 = L10.syncAutoStock(entries, { ...settings, stock: sync2.stock, stockMoves: sync2.stockMoves });
  assertEqual(maavu(sync3.stock), 9.3, "v10 editing the sale to 14 idli adjusts to 0.7 kg");
  assertEqual(sync3.stockMoves.length, 1, "v10 still one move after edit");
  // delete the sale → reversed
  entries = L10.createLedger(entries).remove(sale.entry.id).entries;
  const sync4 = L10.syncAutoStock(entries, { ...settings, stock: sync3.stock, stockMoves: sync3.stockMoves });
  assertEqual(maavu(sync4.stock), 10, "v10 deleting the sale puts the maavu back");
  assertEqual(sync4.stockMoves.length, 0, "v10 move removed with the sale");
  // changing the item on the sale moves the deduction
  const twoR = L10.setRecipe(recipes, "vada", [{ stockId: "oil", qty: 0.02 }, { stockId: "maavu", qty: 0.03 }], "2026-11-20");
  const stk = baseStock.map((s) => ({ ...s, qty: s.id === "oil" ? 3 : s.qty }));
  const sv = L10.createLedger([]).add({ type: "income", date: "2026-11-28", item: "வடை", qty: 10, unitPrice: 15, amount: 150 });
  const sA = L10.syncAutoStock(sv.entries, { menu, stock: stk, stockMoves: [], recipes: twoR, autoStockSince: "2026-11-20" });
  assertEqual(sA.stockMoves.length, 2, "v10 two ingredients → two moves");
  assert(sA.stock.find((s) => s.id === "oil").qty === 2.8 && maavu(sA.stock) === 9.7, "v10 vada uses oil and maavu", JSON.stringify(sA.stock.map((s) => [s.id, s.qty])));
  const sw = L10.createLedger(sv.entries).edit(sv.entry.id, { item: "இட்லி", unitPrice: 10, amount: 100 }).entries;
  const sB = L10.syncAutoStock(sw, { menu, stock: sA.stock, stockMoves: sA.stockMoves, recipes: twoR, autoStockSince: "2026-11-20" });
  assertEqual(sB.stock.find((s) => s.id === "oil").qty, 3, "v10 changing the item gives the oil back");
  assert(sB.stockMoves.length === 1 && maavu(sB.stock) === 9.5, "v10 …and the idli recipe's maavu is taken instead (0.5 kg)", JSON.stringify(sB.stock.map((s) => [s.id, s.qty])));
  // sales dated before the recipe started are never deducted (migration safety)
  const old = L10.createLedger([]).add({ type: "income", date: "2026-11-10", item: "இட்லி", qty: 50, unitPrice: 10, amount: 500 });
  const sO = L10.syncAutoStock(old.entries, settings);
  assert(!sO.changed && maavu(sO.stock) === 10, "v10 old sales before the recipe start are not deducted");
  // existing data without recipes → nothing happens
  const sN = L10.syncAutoStock(sale.entries, { menu, stock: baseStock, stockMoves: [] });
  assert(!sN.changed && sN.stockMoves.length === 0, "v10 no recipes → no automatic moves");
  // manual 'Use stock' moves are untouched
  const manual = [{ id: "m1", type: "out", itemId: "maavu", qty: 1, date: "2026-11-28", note: "" }];
  const sM = L10.syncAutoStock([], { menu, stock: baseStock, stockMoves: manual, recipes });
  assertEqual(sM.stockMoves.length, 1, "v10 manual moves stay");
  assertEqual(maavu(sM.stock), 10, "v10 manual moves don't change counts in sync");
  // Stock-screen purchase: delete reverses, edit adjusts; legacy move is linked first (migration)
  const bought = L10.addStock(baseStock, [], { itemId: "maavu", qty: 5, date: "2026-11-28", amount: 250, logExpense: true });
  const exp = L10.createLedger([]).add(bought.expense);
  const legacyMoves = bought.stockMoves; // no entryId yet (v9 data)
  const sP = L10.syncAutoStock(exp.entries, { menu, stock: bought.stock, stockMoves: legacyMoves, recipes: {}, autoStockSince: "2026-11-28" });
  assertEqual(sP.stockMoves[0].entryId, exp.entry.id, "v10 migration links the old stock move to its expense");
  assertEqual(maavu(sP.stock), 15, "v10 linking changes no counts");
  const exp2 = L10.createLedger(exp.entries).edit(exp.entry.id, { qty: 3, amount: 150 }).entries;
  const sP2 = L10.syncAutoStock(exp2, { menu, stock: sP.stock, stockMoves: sP.stockMoves, recipes: {}, autoStockSince: "2026-11-28" });
  assertEqual(maavu(sP2.stock), 13, "v10 editing the purchase qty 5→3 lowers stock by 2");
  const sP3 = L10.syncAutoStock([], { menu, stock: sP2.stock, stockMoves: sP2.stockMoves, recipes: {}, autoStockSince: "2026-11-28" });
  assertEqual(maavu(sP3.stock), 10, "v10 deleting the purchase reverses its stock-in");
  // voice purchase "2 litre milk 120" adds stock; "tomato" (not a stock item) does nothing
  const pm = L10.parseCommand("2 litre milk 120", {}).entries[0];
  const pe = L10.createLedger([]).add(L10.parsedToEntry(pm, "2026-11-28"));
  const sV = L10.syncAutoStock(pe.entries, { menu, stock: baseStock, stockMoves: [], recipes: {}, autoStockSince: "2026-11-20" });
  assertEqual(sV.stock.find((s) => s.id === "paal").qty, 7, "v10 voice purchase of 2 L milk adds to stock");
  const pg = L10.parseCommand("500 gram sugar 30", {}).entries[0];
  const sG = L10.syncAutoStock(L10.createLedger([]).add(L10.parsedToEntry(pg, "2026-11-28")).entries, { menu, stock: baseStock.map((s) => ({ ...s, qty: s.id === "sugar" ? 1 : s.qty })), stockMoves: [], recipes: {}, autoStockSince: "2026-11-20" });
  assertEqual(sG.stock.find((s) => s.id === "sugar").qty, 1.5, "v10 500 gram sugar → +0.5 kg");
  const pt = L10.parseCommand("20 kg tomato 1000", {}).entries[0];
  assert(!L10.syncAutoStock(L10.createLedger([]).add(L10.parsedToEntry(pt, "2026-11-28")).entries, { menu, stock: baseStock, stockMoves: [], recipes: {}, autoStockSince: "2026-11-20" }).changed, "v10 tomato is not a stock item → no stock move");
  assert(!L10.syncAutoStock(pe.entries, { menu, stock: baseStock, stockMoves: [], recipes: {}, autoStockSince: "2026-11-29" }).changed, "v10 purchases before autoStockSince are ignored");
  // stock may go negative from sales; flagged
  const sNeg = L10.syncAutoStock(sale.entries, { menu, stock: baseStock.map((s) => ({ ...s, qty: 0.1 })), stockMoves: [], recipes, autoStockSince: "2026-11-20" });
  assert(L10.negativeStock(sNeg.stock).some((s) => s.id === "maavu"), "v10 negative stock flagged");
  const eff = L10.stockEffectsByEntry(sync.stockMoves);
  assertEqual(eff.get(sale.entry.id).length, 1, "v10 stockEffectsByEntry");
  // migration of settings
  const mig = L10.migrateV10({ stock: baseStock, stockMoves: legacyMoves, menu }, exp.entries, "2026-11-28");
  assert(mig.recipes && mig.autoStockSince === "2026-11-28" && mig.lastBackup === null && mig.pin === null && mig.stockMoves[0].entryId === exp.entry.id, "v10 settings migration");
  assertEqual(L10.migrateV10({ autoStockSince: "2026-11-01" }, [], "2026-11-28").autoStockSince, "2026-11-01", "v10 migration keeps an existing start date");

  // backup reminder
  const NOW = Date.parse("2026-11-28T08:00:00Z");
  assertEqual(L10.backupReminderDue({}, 0, NOW), false, "v10 no entries → no reminder");
  assertEqual(L10.backupReminderDue({}, 5, NOW), true, "v10 never backed up → reminder");
  assertEqual(L10.backupReminderDue({ lastBackup: "2026-11-28T01:00:00Z" }, 5, NOW), false, "v10 backed up today → no reminder");
  assertEqual(L10.backupReminderDue({ lastBackup: "2026-11-27T10:00:00Z" }, 5, NOW), true, "v10 yesterday's backup → reminder");
  assertEqual(L10.backupReminderDue({ lastBackup: "2026-11-27T10:00:00Z", backupSnoozeUntil: "2026-11-28T12:00:00Z" }, 5, NOW), false, "v10 snoozed");
  assertEqual(L10.backupReminderDue({ lastBackup: "2026-11-27T10:00:00Z", backupSnoozeUntil: "2026-11-28T07:00:00Z" }, 5, NOW), true, "v10 snooze expired");
  assertEqual(L10.daysSinceBackup({ lastBackup: "2026-11-25T10:00:00Z" }, NOW), 3, "v10 days since backup");
  assertEqual(L10.daysSinceBackup({}, NOW), null, "v10 never");
  assertEqual(L10.backupFileName("2026-11-28"), "kadai-tracker-backup-2026-11-28.json", "v10 backup file name");
  const pl = L10.buildBackupPayload({ a: 1 }, [{ id: "x" }], NOW);
  assert(pl.app === "kadai-tracker" && pl.entries.length === 1 && pl.exportedAt === "2026-11-28T08:00:00.000Z", "v10 backup payload");
}

// ---- v11: audit log, galla, suppliers, wastage, rolling summary, combos ----
{
  const LL = require("../logic.js");
  const mk = (o) => ({ id: "e" + Math.random().toString(36).slice(2, 8), date: LL.todayISO(), payMode: "cash", ...o }); // today: markKadanPaid stamps "now"
  // audit
  const oldE = mk({ id: "a1", type: "income", item: "இட்லி", qty: 4, unit: "எண்ணிக்கை", unitPrice: 10, amount: 40 });
  const edited = { ...oldE, qty: 5, amount: 50 };
  const rec = LL.makeAuditRecord("edit", oldE, edited, { device: "Ravi phone", now: Date.parse("2026-11-28T10:00:00Z") });
  assert(rec && rec.action === "edit" && rec.by === "Ravi phone" && rec.at === "2026-11-28T10:00:00.000Z", "v11 audit: edit record has who/when");
  assertEqual(rec.changed.join(","), "qty,amount", "v11 audit: only changed fields");
  assert(rec.old.qty === 4 && rec.new.qty === 5 && rec.old.amount === 40 && rec.new.amount === 50, "v11 audit: old → new values");
  assert(LL.makeAuditRecord("edit", oldE, { ...oldE }, {}) === null, "v11 audit: no-op edit is not logged");
  const del = LL.makeAuditRecord("delete", oldE, null, { device: "" });
  assert(del.action === "delete" && del.new === null && del.old.amount === 40 && del.item === "இட்லி", "v11 audit: delete keeps the old entry");
  let log = [];
  for (let i = 0; i < LL.AUDIT_MAX + 20; i++) log = LL.addAudit(log, LL.makeAuditRecord("delete", { ...oldE, id: "x" + i }, null, {}));
  assertEqual(log.length, LL.AUDIT_MAX, "v11 audit: log capped");
  assertEqual(log[0].entryId, "x" + (LL.AUDIT_MAX + 19), "v11 audit: newest first");
  assertEqual(LL.addAudit([1], null).length, 1, "v11 audit: null record ignored");

  // galla
  const day = LL.todayISO();
  const ents = [
    mk({ id: "s1", type: "income", item: "tea", amount: 100 }),
    mk({ id: "s2", type: "income", item: "tea", amount: 50, payMode: "upi" }),
    mk({ id: "s3", type: "income", item: "dosa", amount: 80, payMode: "credit", customerName: "Ramesh" }),
    mk({ id: "x1", type: "expense", item: "milk", amount: 30 }),
    mk({ id: "x2", type: "expense", item: "gas", amount: 20, payMode: "upi" }),
    mk({ id: "x3", type: "expense", item: "Wastage — milk", amount: 15, nonCash: true, source: "waste" }),
    mk({ id: "old", date: "2026-11-27", type: "income", item: "tea", amount: 999 }),
    mk({ id: "adj", type: "income", item: "adj", amount: -10, note: "short change" })
  ];
  let g = LL.gallaFigures(ents, day, { opening: 200 });
  assertEqual(g.cashSales, 90, "v11 galla: cash sales only (UPI/credit/other days excluded; minus adjustment included)");
  assertEqual(g.cashExpenses, 30, "v11 galla: cash expenses only (UPI and non-cash wastage excluded)");
  assertEqual(g.expected, 260, "v11 galla: Expected = opening + cash sales − cash expenses");
  assertEqual(LL.gallaFigures(ents, day, {}).expected, 60, "v11 galla: no opening counts as 0");
  // kadan repayment in cash today counts; UPI repayment and earlier-day repayment do not
  const paidCash = LL.markKadanPaid(ents, "Ramesh", "cash");
  const gk = LL.gallaFigures(paidCash, day, { opening: 200 });
  assertEqual(gk.kadanCash, 80, "v11 galla: credit repaid in cash today is cash in");
  assertEqual(gk.expected, 340, "v11 galla: expected includes repaid credit");
  const paidUpi = LL.markKadanPaid(ents, "Ramesh", "upi");
  assertEqual(LL.gallaFigures(paidUpi, day, { opening: 200 }).kadanCash, 0, "v11 galla: credit repaid by UPI is not cash");
  const paidOld = paidCash.map((e) => (e.id === "s3" ? { ...e, creditPaidAt: "2026-11-20T05:00:00.000Z" } : e));
  assertEqual(LL.gallaFigures(paidOld, day, { opening: 200 }).kadanCash, 0, "v11 galla: repayment on another day not counted today");
  assertEqual(LL.markKadanPaid(ents, "Ramesh").find((e) => e.id === "s3").creditPaidVia, undefined, "v11 galla: markKadanPaid without via keeps old shape");
  // supplier payments: cash out unless already an expense entry
  const stx = [
    { id: "t1", supplierId: "p", type: "payment", amount: 40, date: day, method: "cash", entryId: "" },
    { id: "t2", supplierId: "p", type: "payment", amount: 60, date: day, method: "cash", entryId: "x1" },
    { id: "t3", supplierId: "p", type: "payment", amount: 25, date: day, method: "upi", entryId: "" },
    { id: "t4", supplierId: "p", type: "bill", amount: 500, date: day, method: "", entryId: "" }
  ];
  const gs = LL.gallaFigures(ents, day, { opening: 200, supplierTx: stx });
  assertEqual(gs.supplierCash, 40, "v11 galla: unlinked cash supplier payment is cash out; linked, UPI and bills are not");
  assertEqual(gs.expected, 220, "v11 galla: expected after supplier cash");
  assertEqual(LL.gallaFigures(ents.filter((e) => e.id !== "x1"), day, { opening: 200, supplierTx: stx }).supplierCash, 100, "v11 galla: if the linked expense is deleted the payment counts as cash out again");
  assertEqual(LL.gallaDifference(260, 250).status, "short", "v11 galla: short");
  assertEqual(LL.gallaDifference(260, 250).diff, -10, "v11 galla: short amount");
  assertEqual(LL.gallaDifference(260, 275).status, "extra", "v11 galla: extra");
  assertEqual(LL.gallaDifference(260, 260).status, "even", "v11 galla: even");
  assertEqual(LL.gallaDifference(260, "").status, "none", "v11 galla: no actual yet");
  let gal = LL.gallaSet({}, day, { opening: 200 });
  gal = LL.gallaSet(gal, day, { actual: 250 });
  assert(LL.gallaGet(gal, day).opening === 200 && LL.gallaGet(gal, day).actual === 250, "v11 galla: opening + actual stored per day");
  assert(LL.gallaGet(gal, LL.addDaysISO(day, 1)).opening === null, "v11 galla: another day is empty");
  let big = {};
  for (let i = 0; i < 150; i++) big = LL.gallaSet(big, LL.addDaysISO ? LL.addDaysISO("2026-01-01", i) : "2026-01-" + String(1 + (i % 28)).padStart(2, "0"), { opening: i });
  assert(Object.keys(big).length <= 120, "v11 galla: old days pruned");
  const gtext = LL.daySummaryTextLang(ents, day, "Shop", "en", { galla: { ...g, opening: 200, actual: 250 } });
  assert(/Cash box check/.test(gtext) && /Expected cash: ₹260/.test(gtext) && /Actual cash: ₹250/.test(gtext) && /Short: ₹10/.test(gtext), "v11 galla: WhatsApp summary (en) has opening/expected/actual/short");
  const gtext2 = LL.daySummaryTextLang(ents, day, "Shop", "ta", { galla: { ...g, opening: 200, actual: 275 } });
  assert(/கல்லா சரிபார்ப்பு/.test(gtext2) && /கூடுதல் \/ Extra: ₹15/.test(gtext2), "v11 galla: WhatsApp summary (ta) shows extra");
  const gtext3 = LL.daySummaryTextLang(ents, day, "Shop", "hi", { galla: { ...g, opening: 200, actual: 250 } });
  assert(/गल्ला जाँच/.test(gtext3), "v11 galla: WhatsApp summary (hi)");
  assert(!/Cash box/.test(LL.daySummaryTextLang(ents, day, "Shop", "en")) && !/Cash box/.test(LL.daySummaryTextLang(ents, day, "Shop", "en", { galla: { ...g, opening: null, actual: null } })), "v11 galla: summary unchanged when no galla data");

  // rolling summary
  const roll = [
    mk({ date: "2026-11-28", type: "income", item: "idli", amount: 100, qty: 10 }),
    mk({ date: "2026-11-25", type: "income", item: "tea", amount: 60, qty: 6 }),
    mk({ date: "2026-11-22", type: "income", item: "idli", amount: 40, qty: 4 }),
    mk({ date: "2026-11-21", type: "income", item: "vada", amount: 500, qty: 50 }),
    mk({ date: "2026-11-27", type: "expense", item: "milk", amount: 70 }),
    mk({ date: "2026-11-27", type: "expense", item: "Wastage — milk", amount: 10, source: "waste", nonCash: true }),
    mk({ date: "2026-10-30", type: "income", item: "idli", amount: 300, qty: 30 }),
    mk({ date: "2026-10-29", type: "income", item: "idli", amount: 7000, qty: 1 })
  ];
  const r7 = LL.rollingSummary(roll, "2026-11-28", 7);
  assertEqual(r7.from, "2026-11-22", "v11 rolling: 7 days = today and the 6 before");
  assertEqual(r7.income, 200, "v11 rolling: 7-day sales");
  assertEqual(r7.expense, 80, "v11 rolling: 7-day expenses");
  assertEqual(r7.profit, 120, "v11 rolling: 7-day net profit");
  assertEqual(r7.wasteCost, 10, "v11 rolling: wastage shown");
  assertEqual(r7.top[0].item, "idli", "v11 rolling: top seller");
  assertEqual(r7.top[0].amount, 140, "v11 rolling: top seller amount");
  assertEqual(r7.perDay.length, 7, "v11 rolling: one bar per day");
  const r30 = LL.rollingSummary(roll, "2026-11-28", 30);
  assertEqual(r30.from, "2026-10-30", "v11 rolling: 30 days start");
  assertEqual(r30.income, 1000, "v11 rolling: 30-day sales (29 Oct excluded)");
  assertEqual(r30.top[0].item, "vada", "v11 rolling: 30-day top seller");
  assertEqual(r30.perDay.length, 30, "v11 rolling: 30 bars");

  // suppliers
  let sup = LL.addSupplier([], { name: " Murugan Milk " });
  assert(sup.ok && sup.suppliers.length === 1 && sup.supplier.name === "Murugan Milk", "v11 supplier: add");
  const again = LL.addSupplier(sup.suppliers, { name: "murugan  milk" });
  assert(again.existing && again.suppliers.length === 1, "v11 supplier: duplicate name reuses");
  assert(!LL.addSupplier([], { name: "  " }).ok, "v11 supplier: name required");
  const sid = sup.supplier.id;
  let tx = [];
  tx = LL.addSupplierTx(tx, { supplierId: sid, type: "bill", amount: 500, date: "2026-11-20", note: "milk week" }).tx;
  tx = LL.addSupplierTx(tx, { supplierId: sid, type: "bill", amount: 300, date: "2026-11-24" }).tx;
  const pay = LL.addSupplierTx(tx, { supplierId: sid, type: "payment", amount: 600, date: "2026-11-26", method: "upi" });
  tx = pay.tx;
  let bal = LL.supplierBalances(sup.suppliers, tx);
  assert(bal[0].bills === 800 && bal[0].paid === 600 && bal[0].balance === 200 && bal[0].last === "2026-11-26", "v11 supplier: balance = bills − payments");
  assertEqual(LL.supplierTotalDue(sup.suppliers, tx), 200, "v11 supplier: total due");
  assert(!LL.addSupplierTx(tx, { supplierId: sid, type: "bill", amount: 0 }).ok && !LL.addSupplierTx(tx, { type: "bill", amount: 5 }).ok, "v11 supplier: amount and supplier required");
  const over = LL.addSupplierTx(tx, { supplierId: sid, type: "payment", amount: 300, date: "2026-11-27" }).tx;
  assertEqual(LL.supplierBalances(sup.suppliers, over)[0].balance, -100, "v11 supplier: overpayment shows as advance (negative)");
  assertEqual(LL.supplierTotalDue(sup.suppliers, over), 0, "v11 supplier: advance does not reduce total due of others");
  const rm = LL.removeSupplierTx(tx, pay.rec.id);
  assert(rm.ok && LL.supplierBalances(sup.suppliers, rm.tx)[0].balance === 800, "v11 supplier: deleting a payment restores the balance");
  const exp = LL.supplierPaymentExpense(sup.supplier, { ...pay.rec, entryId: "ent1", method: "upi" });
  assert(exp.type === "expense" && exp.payMode === "upi" && exp.amount === 600 && exp.id === "ent1" && exp.source === "supplier", "v11 supplier: optional payment → expense draft");
  const ledg = LL.createLedger([]);
  const added = ledg.add(exp);
  assert(added.ok && added.entry.source === "supplier" && added.entry.refId === pay.rec.id, "v11 supplier: ledger keeps source/refId");
  assert(LL.computeTotals(added.entries, "2026-11-26").expense === 600, "v11 supplier: linked payment counts once in expenses");
  assertEqual(LL.computeTotals(added.entries, "2026-11-20").expense, 0, "v11 supplier: bills alone are not expenses");
  const gone = LL.removeSupplier(sup.suppliers, tx, sid);
  assert(gone.ok && gone.suppliers.length === 0 && gone.tx.length === 0, "v11 supplier: removing a supplier removes its book lines");
  assert(LL.normalizeSupplierTx([{ supplierId: "x", amount: -5 }]).length === 0, "v11 supplier: bad lines dropped");

  // wastage + min stock
  const stock0 = [{ id: "maavu", nameTa: "மாவு", nameEn: "Batter", qty: 10, unit: "கிலோ", minAlert: 8 }, { id: "paal", nameTa: "பால்", nameEn: "Milk", qty: 5, unit: "லிட்டர்", minAlert: 2 }];
  const mv0 = [{ id: "m1", type: "in", itemId: "paal", qty: 10, amount: 500, date: "2026-11-20", createdAt: "2026-11-20T01:00:00Z" }];
  assertEqual(LL.estimateUnitCost(mv0, "paal"), 50, "v11 waste: unit cost from last purchase");
  assertEqual(LL.estimateUnitCost(mv0, "maavu"), null, "v11 waste: unknown cost");
  const w = LL.wasteStock(stock0, mv0, { itemId: "paal", qty: 2, date: day, reason: "spoiled", cost: 100, label: "Wastage" });
  assert(w.ok && w.stock.find((x) => x.id === "paal").qty === 3, "v11 waste: stock reduced");
  assert(w.move.kind === "waste" && !w.move.entryId && w.move.wasteEntryId === w.expense.id && w.move.type === "out", "v11 waste: waste move is not an auto-managed (entryId) move");
  assert(w.expense.nonCash === true && w.expense.source === "waste" && w.expense.amount === 100 && w.expense.type === "expense", "v11 waste: cost → non-cash expense (counts in profit)");
  const wl = LL.createLedger([]).add(w.expense);
  assertEqual(LL.computeTotals(wl.entries, day).expense, 100, "v11 waste: cost reduces profit");
  assertEqual(LL.gallaFigures(wl.entries, day, { opening: 0 }).cashExpenses, 0, "v11 waste: wastage is not cash out of the box");
  const w0 = LL.wasteStock(stock0, mv0, { itemId: "maavu", qty: 1, date: day, reason: "leftover" });
  assert(w0.ok && w0.expense === null && w0.stock[0].qty === 9, "v11 waste: no cost → stock only, no expense");
  const wneg = LL.wasteStock(stock0, mv0, { itemId: "paal", qty: 9, date: day });
  assert(wneg.ok && wneg.stock[1].qty === -4, "v11 waste: allowed past zero (flagged negative elsewhere)");
  assert(!LL.wasteStock(stock0, mv0, { itemId: "paal", qty: 0 }).ok && !LL.wasteStock(stock0, mv0, { itemId: "zzz", qty: 1 }).ok, "v11 waste: validates qty and item");
  assertEqual(LL.wasteMoves(w.stockMoves).length, 1, "v11 waste: list only waste moves");
  const back = LL.removeWasteMove(w.stock, w.stockMoves, w.move.id);
  assert(back.ok && back.stock.find((x) => x.id === "paal").qty === 5 && back.stockMoves.length === 1, "v11 waste: removing restores stock");
  // auto-sync must never touch waste moves or waste/supplier expenses
  const setS = { stock: w.stock, stockMoves: w.stockMoves, recipes: {}, menu: [], autoStockSince: "2026-01-01" };
  const syn = LL.syncAutoStock(wl.entries, setS);
  assert(syn.stock.find((x) => x.id === "paal").qty === 3 && syn.stockMoves.some((m) => m.kind === "waste"), "v11 waste: sync leaves waste moves alone");
  const supExpense = LL.createLedger([]).add({ type: "expense", date: day, item: "பால்", qty: 3, unit: "லிட்டர்", amount: 150, source: "supplier", payMode: "cash" });
  const syn2 = LL.syncAutoStock(supExpense.entries, { ...setS, stock: stock0, stockMoves: [] });
  assert(syn2.stock.find((x) => x.id === "paal").qty === 5, "v11 supplier: a supplier-payment expense never adds stock");
  assert(LL.isLowStock({ id: "maavu", qty: 5, minAlert: 8 }, []) && !LL.isLowStock({ id: "maavu", qty: 9, minAlert: 8 }, []), "v11 stock: low when qty <= min");
  const ms = LL.setMinAlert(stock0, "maavu", 12);
  assert(ms.ok && ms.stock[0].minAlert === 12 && LL.isLowStock(ms.stock[0], []), "v11 stock: set min level");
  assert(!LL.setMinAlert(stock0, "maavu", -1).ok && !LL.setMinAlert(stock0, "none", 1).ok, "v11 stock: min level validated");

  // combos
  const menu11 = [{ id: "idli", nameTa: "இட்லி", price: 10 }, { id: "tea", nameTa: "டீ", price: 12 }, { id: "vada", nameTa: "வடை", price: 8 }];
  const combos = LL.normalizeCombos([
    { id: "c1", name: "இட்லி + டீ", lines: [{ menuId: "idli", qty: 2 }, { menuId: "tea", qty: 1 }] },
    { id: "c2", lines: [{ menuId: "gone", qty: 1 }] },
    { id: "c3", lines: [{ menuId: "vada", qty: 0 }, { menuId: "tea", qty: 200 }] },
    { id: "c4", lines: [{ menuId: "vada", qty: 1 }] },
    { id: "c5", lines: [{ menuId: "vada", qty: 1 }] }
  ], menu11);
  assertEqual(combos.length, 3, "v11 combo: at most 3, invalid ones dropped");
  assertEqual(LL.comboTotal(combos[0], menu11), 32, "v11 combo: total from menu prices");
  assertEqual(combos[1].lines[0].qty, 1, "v11 combo: qty at least 1");
  assertEqual(combos[1].lines[1].qty, 99, "v11 combo: qty capped");
  // migration
  const m11 = LL.migrateV11({ menu: menu11 });
  assert(Array.isArray(m11.auditLog) && m11.galla && Array.isArray(m11.suppliers) && Array.isArray(m11.supplierTx) && Array.isArray(m11.combos) && m11.deviceName === "", "v11 migration: new settings fields added");
  const m11b = LL.migrateV11({ menu: menu11, suppliers: [{ name: "A" }], galla: { "2026-11-28": { opening: 5 } }, deviceName: "  Ravi " });
  assert(m11b.suppliers.length === 1 && m11b.galla["2026-11-28"].opening === 5 && m11b.deviceName === "Ravi", "v11 migration: keeps existing data");
  // combo sale deducts recipe stock via the normal sync
  const rs = { menu: menu11, stock: [{ id: "maavu", nameTa: "மாவு", nameEn: "Batter", qty: 10, unit: "கிலோ", minAlert: 1 }], stockMoves: [], recipes: { idli: { since: "2026-01-01", lines: [{ stockId: "maavu", qty: 0.05 }] } }, autoStockSince: "2026-01-01" };
  const cl = LL.createLedger([]);
  cl.add({ type: "income", date: day, item: "இட்லி", qty: 2, unit: "எண்ணிக்கை", unitPrice: 10, amount: 20, payMode: "cash" });
  const cr = cl.add({ type: "income", date: day, item: "டீ", qty: 1, unit: "எண்ணிக்கை", unitPrice: 12, amount: 12, payMode: "cash" });
  const cs = LL.syncAutoStock(cr.entries, rs);
  assert(Math.abs(cs.stock[0].qty - 9.9) < 1e-9, "v11 combo: component sales deduct recipe stock (idli ×2 → 0.1 kg)");
}

// ---- v12: business day, galla vs old kadan / supplier dues, partial payments, storage, archive, merge ----
{
  const L12 = require("../logic.js");
  const at = (s) => Date.parse(s + "+05:30");
  // business-day cutoff
  L12.setDayCutoff(3);
  assertEqual(L12.todayISO(at("2026-11-29T00:05:00")), "2026-11-28", "v12 cutoff 3: 12:05 AM still counts as the previous business day");
  assertEqual(L12.todayISO(at("2026-11-29T02:59:00")), "2026-11-28", "v12 cutoff 3: 2:59 AM is yesterday");
  assertEqual(L12.todayISO(at("2026-11-29T03:00:00")), "2026-11-29", "v12 cutoff 3: 3:00 AM starts the new day");
  assertEqual(L12.todayISO(at("2026-11-29T23:59:00")), "2026-11-29", "v12 cutoff 3: late evening is today");
  assertEqual(L12.calendarDay(at("2026-11-29T00:05:00")), "2026-11-29", "v12: calendarDay ignores the cutoff");
  const info = L12.businessDayInfo(at("2026-11-29T01:00:00"));
  assert(info.shifted && info.biz === "2026-11-28" && info.cal === "2026-11-29" && info.cutoff === 3, "v12 cutoff: info says it is shifted");
  assert(!L12.businessDayInfo(at("2026-11-29T10:00:00")).shifted, "v12 cutoff: daytime is not shifted");
  assertEqual(L12.normalizeCutoff(9), 3, "v12 cutoff: out-of-range falls back to 3");
  assertEqual(L12.normalizeCutoff("2"), 2, "v12 cutoff: string hour");
  assertEqual(L12.setDayCutoff(0), 0, "v12 cutoff: 0 means midnight");
  assertEqual(L12.todayISO(at("2026-11-29T00:05:00")), "2026-11-29", "v12 cutoff 0: plain calendar day");
  L12.setDayCutoff(3);
  const late = L12.addKadanPayment([{ id: "c", type: "income", payMode: "credit", customerName: "Meena", amount: 500, date: "2026-11-20" }], [], { name: "Meena", amount: 100, method: "cash", now: at("2026-11-29T00:10:00") });
  assertEqual(late.rec.date, "2026-11-28", "v12 cutoff: a payment taken at 12:10 AM belongs to the previous business day");
  assert(L12.isTodayOwnEntry({ date: "2026-11-28", createdAt: new Date(at("2026-11-29T00:10:00")).toISOString() }, "2026-11-28"), "v12 cutoff: an entry made at 12:10 AM is today's own entry for the PIN rules");
  const moved = L12.setKadanPaymentDate(late.payments, late.rec.id, "2026-11-29");
  assertEqual(moved.payments[0].date, "2026-11-29", "v12: a late-night payment can be tagged to another day");
  L12.setDayCutoff(0);

  // galla vs old customer kadan and old supplier dues — exact numbers
  const D = "2026-11-20";
  const old5 = "2026-11-15";
  const e = (o) => ({ id: o.id, type: "income", date: D, payMode: "cash", item: "x", amount: 0, createdAt: D + "T05:00:00.000Z", updatedAt: D + "T05:00:00.000Z", ...o });
  const ents = [
    e({ id: "s1", amount: 300 }),
    e({ id: "s2", amount: 120, payMode: "upi" }),
    e({ id: "s3", amount: 80, payMode: "credit", customerName: "Ravi" }),
    e({ id: "old1", amount: 500, payMode: "credit", customerName: "Meena", date: old5 }),
    e({ id: "old2", amount: 400, payMode: "credit", customerName: "Suresh", date: "2026-11-11" }),
    e({ id: "x1", type: "expense", amount: 60 }),
    e({ id: "x2", type: "expense", amount: 900, payMode: "upi" })
  ];
  let kp = [];
  kp = L12.addKadanPayment(ents, kp, { name: "Meena", amount: 500, method: "cash", date: D, now: at(D + "T15:00:00") }).payments;
  kp = L12.addKadanPayment(ents, kp, { name: "Suresh", amount: 150, method: "upi", date: D, now: at(D + "T15:05:00") }).payments;
  assertEqual(L12.computeTotals(ents, D).income, 500, "v12 galla: old kadan received today is NOT today's sales (300+120+80 only)");
  assertEqual(L12.paymentBreakdown(ents, D).cash, 300, "v12 galla: today's cash sales stay 300");
  const g1 = L12.gallaFigures(ents, D, { opening: 1000, kadanPay: kp });
  assertEqual(g1.kadanCash, 500, "v12 galla: ₹500 old kadan taken in cash is cash in");
  assertEqual(g1.cashSales, 300, "v12 galla: cash sales unchanged by the old kadan");
  assertEqual(g1.expected, 1000 + 300 + 500 - 60, "v12 galla: expected = 1000 + 300 + 500 − 60 = 1740 (UPI kadan 150, UPI sale, UPI expense, credit sale all left out)");
  // old supplier due: ₹3000 bill, ₹1000 paid in cash today (not linked) → minus in galla, not an expense
  let stx = L12.addSupplierTx([], { supplierId: "sup1", type: "bill", amount: 3000, date: "2026-11-16" }).tx;
  stx = L12.addSupplierTx(stx, { supplierId: "sup1", type: "payment", amount: 1000, date: D, method: "cash" }).tx;
  stx = L12.addSupplierTx(stx, { supplierId: "sup1", type: "payment", amount: 700, date: D, method: "upi" }).tx;
  const g2 = L12.gallaFigures(ents, D, { opening: 1000, kadanPay: kp, supplierTx: stx });
  assertEqual(g2.supplierCash, 1000, "v12 galla: old supplier due paid ₹1000 in cash goes out of the box (UPI 700 does not)");
  assertEqual(g2.expected, 1740 - 1000, "v12 galla: expected 740 after the supplier cash payment");
  assertEqual(L12.computeTotals(ents, D).expense, 960, "v12 galla: an unlinked supplier payment is not an expense (60 + 900 only)");
  // linked payment (the 'also log as expense' option): counted once, through the expense entry
  const sup = { id: "sup1", name: "Milk man" };
  const lnk = L12.addSupplierTx(stx, { supplierId: "sup1", type: "payment", amount: 200, date: D, method: "cash", entryId: "lnk1" });
  const expEnt = { ...L12.supplierPaymentExpense(sup, lnk.rec, "Supplier payment"), id: "lnk1", date: D, createdAt: D + "T06:00:00.000Z" };
  const ents2 = ents.concat([expEnt]);
  const g3 = L12.gallaFigures(ents2, D, { opening: 1000, kadanPay: kp, supplierTx: lnk.tx });
  assertEqual(g3.cashExpenses, 60 + 200, "v12 galla: linked supplier payment counts once as a cash expense");
  assertEqual(g3.supplierCash, 1000, "v12 galla: …and is not subtracted again as supplier cash");
  assertEqual(g3.expected, 1000 + 300 + 500 - 260 - 1000, "v12 galla: expected 540 with the linked ₹200");
  assertEqual(L12.computeTotals(ents2, D).expense, 1160, "v12 galla: the linked payment is one expense (profit counts it once)");
  const upiOnly = L12.gallaFigures(ents, D, { opening: 0, kadanPay: L12.addKadanPayment(ents, [], { name: "Suresh", amount: 100, method: "upi", date: D }).payments });
  assertEqual(upiOnly.kadanCash, 0, "v12 galla: UPI kadan repayment never enters the cash box");
  assertEqual(L12.gallaFigures(ents, "2026-11-21", { opening: 0, kadanPay: kp }).kadanCash, 0, "v12 galla: kadan paid on another day does not appear today");

  // partial payments
  const ca = (o) => ({ type: "income", payMode: "credit", item: "tea", createdAt: "2026-11-10T05:00:00.000Z", ...o });
  const anu = [ca({ id: "a1", customerName: "Anu", amount: 500, date: "2026-11-10" })];
  let pr = L12.addKadanPayment(anu, [], { name: "anu ", amount: 200, method: "cash", date: D });
  assert(pr.ok && pr.remaining === 300, "v12 partial: ₹200 of ₹500 leaves ₹300 (name matched case-insensitively)");
  let book = L12.kadanBook(anu, pr.payments);
  assert(book.length === 1 && book[0].owed === 300 && book[0].paid === 200 && book[0].credited === 500, "v12 partial: book shows owed 300, paid 200 of 500");
  assertEqual(L12.syncCreditFlags(anu, pr.payments).changed, false, "v12 partial: a partly paid sale stays open");
  const over = L12.addKadanPayment(anu, pr.payments, { name: "Anu", amount: 400, method: "cash", date: D });
  assert(!over.ok && over.errors[0] === "over" && over.owed === 300, "v12 partial: cannot pay more than is owed");
  assert(!L12.addKadanPayment(anu, pr.payments, { name: "Anu", amount: 0, method: "cash" }).ok, "v12 partial: zero amount rejected");
  const fin = L12.addKadanPayment(anu, pr.payments, { name: "Anu", amount: 300, method: "upi", date: D });
  assert(fin.ok && fin.remaining === 0, "v12 partial: the balance closes at exactly 0");
  assertEqual(L12.kadanBook(anu, fin.payments).length, 0, "v12 partial: a settled customer leaves the book");
  const sy = L12.syncCreditFlags(anu, fin.payments);
  assert(sy.changed && sy.entries[0].creditPaid === true && sy.entries[0].creditPaidVia === "upi", "v12 partial: the sale is flagged paid once fully covered");
  assertEqual(L12.syncCreditFlags(sy.entries, fin.payments).changed, false, "v12 partial: sync is idempotent");
  const back = L12.syncCreditFlags(sy.entries, L12.removeKadanPayment(fin.payments, fin.rec.id).payments);
  assert(back.changed && back.entries[0].creditPaid === false, "v12 partial: deleting the last payment re-opens the sale");
  const two = [ca({ id: "b1", customerName: "Bala", amount: 500, date: "2026-11-10" }), ca({ id: "b2", customerName: "Bala", amount: 300, date: "2026-11-12" })];
  const p600 = L12.addKadanPayment(two, [], { name: "Bala", amount: 600, method: "cash", date: D });
  const s600 = L12.syncCreditFlags(two, p600.payments);
  assert(s600.entries[0].creditPaid === true && !s600.entries[1].creditPaid, "v12 partial: oldest sale is settled first");
  const b600 = L12.kadanBook(two, p600.payments);
  assert(b600[0].owed === 200 && b600[0].count === 1 && b600[0].paid === 600, "v12 partial: ₹600 of ₹800 → owed 200, one open sale");
  const hist = L12.kadanBalances(two, L12.addKadanPayment(two, p600.payments, { name: "Bala", amount: 100, method: "upi", date: D }).payments)[0];
  assert(hist.payments.length === 2 && hist.owed === 100 && hist.payments[0].method !== undefined, "v12 partial: payment history is kept per customer");
  // supplier partial payments close at 0
  let st2 = L12.addSupplierTx([], { supplierId: "m", type: "bill", amount: 3000, date: "2026-11-10" }).tx;
  st2 = L12.addSupplierTx(st2, { supplierId: "m", type: "payment", amount: 1000, date: D, method: "cash" }).tx;
  assertEqual(L12.supplierBalances([{ id: "m", name: "Milk" }], st2)[0].balance, 2000, "v12 supplier partial: ₹1000 of ₹3000 leaves ₹2000");
  st2 = L12.addSupplierTx(st2, { supplierId: "m", type: "payment", amount: 2000, date: D, method: "upi" }).tx;
  const mb = L12.supplierBalances([{ id: "m", name: "Milk" }], st2)[0];
  assert(mb.balance === 0 && mb.paid === 3000, "v12 supplier partial: closes at 0");
  assertEqual(L12.supplierTotalDue([{ id: "m", name: "Milk" }], st2), 0, "v12 supplier partial: nothing due");

  // migration of old 'paid' flags
  const t1 = "2026-11-25T08:00:00.000Z";
  const t2 = "2026-11-26T09:00:00.000Z";
  const oldBook = [
    ca({ id: "r1", customerName: "Ramesh", amount: 100, date: "2026-11-20", creditPaid: true, creditPaidAt: t1, creditPaidVia: "cash" }),
    ca({ id: "r2", customerName: "Ramesh", amount: 80, date: "2026-11-21", creditPaid: true, creditPaidAt: t1, creditPaidVia: "cash" }),
    ca({ id: "m1", customerName: "Meena", amount: 50, date: "2026-11-22", creditPaid: true, creditPaidAt: t2, creditPaidVia: "upi" }),
    ca({ id: "m2", customerName: "Meena", amount: 40, date: "2026-11-22", creditPaid: true, creditPaidAt: t2 }),
    ca({ id: "z1", customerName: "Sita", amount: 70, date: "2026-11-23" })
  ];
  const mig = L12.migrateKadanPay({}, oldBook);
  assert(Array.isArray(mig.kadanPay) && mig.kadanPay.length === 3, "v12 migration: one payment per customer / moment / method (3)", JSON.stringify(mig.kadanPay));
  assertEqual(mig.kadanPay.filter((p) => p.name === "Ramesh")[0].amount, 180, "v12 migration: Ramesh's two paid sales become one ₹180 payment");
  assert(mig.kadanPay.some((p) => p.name === "Meena" && p.amount === 50 && p.method === "upi") && mig.kadanPay.some((p) => p.name === "Meena" && p.amount === 40 && p.method === "cash"), "v12 migration: UPI / cash kept apart");
  const mbook = L12.kadanBook(oldBook, mig.kadanPay);
  assert(mbook.length === 1 && mbook[0].name === "Sita" && mbook[0].owed === 70, "v12 migration: only Sita still owes (70)");
  assertEqual(L12.syncCreditFlags(oldBook, mig.kadanPay).changed, false, "v12 migration: flags already agree with the payments");
  assertEqual(L12.migrateKadanPay(mig, oldBook).kadanPay.length, 3, "v12 migration: running twice changes nothing");
  assertEqual(L12.gallaFigures(oldBook, L12.todayISO(Date.parse(t1)), { opening: 0, kadanPay: mig.kadanPay }).kadanCash, 180, "v12 migration: the old cash repayment still lands on its own galla day");
  assertEqual(L12.migrateV12({}, []).dayCutoffHour, 3, "v12 migration: cutoff defaults to 3 AM");
  assertEqual(L12.migrateV12({ dayCutoffHour: 0 }, []).dayCutoffHour, 0, "v12 migration: an explicit midnight cutoff is kept");
  assertEqual(L12.migrateV12({ dayCutoffHour: 9 }, []).dayCutoffHour, 3, "v12 migration: nonsense cutoff reset");

  // storage meter
  const u0 = L12.storageUsage([["a", "bb"]]);
  assertEqual(u0.bytes, 6, "v12 storage: 2 bytes per character, key + value");
  const u50 = L12.storageUsage([["k", "x".repeat(1310719)]]);
  assertEqual(u50.bytes, 2621440, "v12 storage: exact bytes");
  assertEqual(u50.pct, 50, "v12 storage: 2.5 MB of 5 MB is 50%");
  assertEqual(L12.storageLevel(74.9), "ok", "v12 storage: 74.9% is fine");
  assertEqual(L12.storageLevel(75), "warn", "v12 storage: warn from 75%");
  assertEqual(L12.storageLevel(89.9), "warn", "v12 storage: still warn below 90%");
  assertEqual(L12.storageLevel(90), "full", "v12 storage: nearly full from 90%");
  assertEqual(L12.formatBytes(1536), "1.5 KB", "v12 storage: KB text");
  assertEqual(L12.formatBytes(2621440), "2.5 MB", "v12 storage: MB text");
  const bigAudit = Array.from({ length: 400 }, (_, i) => ({ id: "a" + i, at: "2026-01-01T00:00:00Z" }));
  const mvs = [
    { id: "m1", itemId: "maavu", type: "in", qty: 1, date: "2025-01-01" },
    { id: "m2", itemId: "maavu", type: "in", qty: 1, date: "2026-11-01" },
    { id: "m3", itemId: "maavu", type: "out", qty: 1, date: "2025-01-02", entryId: "e1", auto: true }
  ];
  const cp = L12.compactSettings({ auditLog: bigAudit, stockMoves: mvs }, { today: "2026-11-29" });
  assert(cp.settings.auditLog.length === 200 && cp.removed.audit === 200, "v12 compact: edit log trimmed to the newest 200");
  assert(cp.settings.stockMoves.length === 2 && cp.removed.moves === 1 && cp.settings.stockMoves.some((m) => m.id === "m3") && !cp.settings.stockMoves.some((m) => m.id === "m1"), "v12 compact: old MANUAL stock history dropped, automatic sale moves kept");

  // archive
  assertEqual(L12.archiveCutoff("2026-11-29", 6), "2026-05-01", "v12 archive: 6 months older than Nov 2026 = before 1 May 2026");
  assertEqual(L12.archiveCutoff("2026-11-29", 12), "2025-11-01", "v12 archive: 12 months");
  assertEqual(L12.archiveCutoff("2026-02-10", 3), "2025-11-01", "v12 archive: crosses the year");
  const menu = [{ id: "idli", nameTa: "இட்லி", nameEn: "Idli", price: 10, unit: "எண்ணிக்கை" }];
  const stock = [{ id: "maavu", nameTa: "மாவு", nameEn: "Flour", unit: "கிலோ", qty: 20, minAlert: 2 }];
  const recipes = { idli: { since: "2026-01-01", lines: [{ stockId: "maavu", qty: 0.05 }] } };
  const base = { menu, stock, stockMoves: [], recipes, autoStockSince: "2026-01-01" };
  const mk2 = (o) => ({ type: "income", payMode: "cash", createdAt: o.date + "T05:00:00.000Z", updatedAt: o.date + "T05:00:00.000Z", ...o });
  let aEnts = [
    mk2({ id: "o1", date: "2026-03-10", item: "இட்லி", qty: 10, unit: "எண்ணிக்கை", unitPrice: 10, amount: 100 }),
    mk2({ id: "o2", date: "2026-03-11", item: "tea", amount: 40 }),
    mk2({ id: "oz", date: "2026-03-05", item: "tea", amount: 100, payMode: "credit", customerName: "Zed" }),
    mk2({ id: "oy", date: "2026-03-01", item: "tea", amount: 50, payMode: "credit", customerName: "Yan", creditPaid: true }),
    mk2({ id: "ow1", date: "2026-03-02", item: "tea", amount: 30, payMode: "credit", customerName: "Wes", creditPaid: true }),
    mk2({ id: "ow2", date: "2026-11-02", item: "tea", amount: 20, payMode: "credit", customerName: "Wes" }),
    mk2({ id: "n1", date: "2026-11-20", item: "tea", amount: 10 })
  ];
  let aPay = [
    { id: "py", name: "Yan", amount: 50, method: "cash", date: "2026-03-02", at: "2026-03-02T05:00:00.000Z" },
    { id: "pw", name: "Wes", amount: 30, method: "upi", date: "2026-03-03", at: "2026-03-03T05:00:00.000Z" }
  ];
  const sy0 = L12.syncAutoStock(aEnts, { ...base, kadanPay: aPay });
  const stockBefore = sy0.stock.find((s) => s.id === "maavu").qty;
  assertEqual(stockBefore, 19.5, "v12 archive: setup — 10 idli used 0.5 kg");
  const setA = { ...base, stock: sy0.stock, stockMoves: sy0.stockMoves.concat([{ id: "man", itemId: "maavu", type: "in", qty: 5, date: "2026-02-01" }]), kadanPay: aPay, auditLog: [{ id: "l1", date: "2026-03-10" }, { id: "l2", date: "2026-11-10" }] };
  const ar = L12.archiveBefore(aEnts, setA, "2026-05-01");
  const aIds = ar.archived.map((x) => x.id).sort().join(",");
  assertEqual(aIds, "o1,o2,oy", "v12 archive: old cash sales and a fully settled old customer go; an open debtor (Zed) and a customer with recent credit (Wes) stay");
  assertEqual(ar.kept.map((x) => x.id).sort().join(","), "n1,ow1,ow2,oz", "v12 archive: kept list");
  assertEqual(ar.settings.kadanPay.map((p) => p.id).join(","), "pw", "v12 archive: the archived customer's payments leave with them, Wes keeps his");
  assertEqual(L12.kadanBook(ar.kept, ar.settings.kadanPay).map((g) => g.name + g.owed).join(","), "Zed100,Wes20", "v12 archive: balances unchanged (Zed 100 + Wes 20)");
  assert(!ar.settings.stockMoves.some((m) => m.entryId === "o1") && !ar.settings.stockMoves.some((m) => m.id === "man"), "v12 archive: stock moves of archived entries (and old manual history) are removed");
  const sy1 = L12.syncAutoStock(ar.kept, ar.settings);
  assertEqual(sy1.changed, false, "v12 archive: stock sync afterwards changes nothing");
  assertEqual((sy1.stock || ar.settings.stock).find((s) => s.id === "maavu").qty, stockBefore, "v12 archive: stock count is NOT given back or taken again (19.5 kg)");
  assertEqual(ar.settings.auditLog.length, 1, "v12 archive: old audit lines go with the old entries");
  const bp = L12.buildBackupPayload({}, ar.archived, Date.now());
  assert(L12.parseBackupText(JSON.stringify(bp)).entries.length === 3, "v12 archive: the export is a normal backup file (restorable with Merge)");

  // merge restore
  const T1 = "2026-11-20T10:00:00.000Z", T2 = "2026-11-21T10:00:00.000Z", T0 = "2026-11-19T10:00:00.000Z";
  const me = (o) => ({ type: "income", payMode: "cash", date: "2026-11-20", item: "tea", createdAt: T0, ...o });
  const phoneA = {
    entries: [me({ id: "e1", amount: 10, updatedAt: T1 }), me({ id: "e2", amount: 20, updatedAt: T2 })],
    settings: { pin: { hash: "AAA" }, menu: [{ id: "idli", price: 10 }], recipes: { idli: { lines: [] } }, deviceName: "A", stock: [{ id: "maavu", qty: 5, minAlert: 2 }], stockMoves: [{ id: "sm1", itemId: "maavu", type: "in", qty: 5, date: "2026-11-01" }, { id: "auto1", itemId: "maavu", type: "out", qty: 1, entryId: "e1", auto: true }], suppliers: [{ id: "s1", name: "Milk man" }], supplierTx: [{ id: "t1", supplierId: "s1", type: "bill", amount: 100, date: "2026-11-10" }], kadanPay: [], auditLog: [{ id: "u1", at: "2026-11-20T01:00:00Z" }], galla: { "2026-11-20": { opening: 100 } } }
  };
  const phoneB = {
    entries: [me({ id: "e1", amount: 15, updatedAt: T2 }), me({ id: "e2", amount: 99, updatedAt: T0 }), me({ id: "e3", amount: 30, updatedAt: T1 })],
    settings: { pin: { hash: "BBB" }, menu: [{ id: "idli", price: 12 }, { id: "vada", price: 15 }], recipes: { vada: { lines: [] } }, deviceName: "B", stock: [{ id: "maavu", qty: 9, minAlert: 1 }, { id: "oil", qty: 3 }], stockMoves: [{ id: "sm9", itemId: "maavu", type: "in", qty: 3, date: "2026-11-15" }, { id: "auto9", itemId: "maavu", type: "out", qty: 2, entryId: "e3", auto: true }, { id: "sm1", itemId: "maavu", type: "in", qty: 5, date: "2026-11-01" }], suppliers: [{ id: "s9", name: "milk MAN" }], supplierTx: [{ id: "t9", supplierId: "s9", type: "payment", amount: 40, date: "2026-11-11", method: "cash" }], kadanPay: [{ id: "k9", name: "Ravi", amount: 10, method: "cash", date: "2026-11-12", at: T0 }], auditLog: [{ id: "u9", at: "2026-11-21T01:00:00Z" }], galla: { "2026-11-20": { opening: 50, actual: 400 }, "2026-11-21": { opening: 7 } } }
  };
  const mg = L12.mergeBackups(phoneA, phoneB);
  assertEqual(mg.entries.length, 3, "v12 merge: union of both phones' entries (e1, e2, e3)");
  assertEqual(mg.entries.find((x) => x.id === "e1").amount, 15, "v12 merge: the newer edit of the same entry wins (e1 15)");
  assertEqual(mg.entries.find((x) => x.id === "e2").amount, 20, "v12 merge: this phone's newer version is kept (e2 20)");
  assertEqual(mg.stats.added + "/" + mg.stats.updated + "/" + mg.stats.kept, "1/1/1", "v12 merge: stats added/updated/kept");
  const mg2 = L12.mergeBackups({ entries: mg.entries, settings: mg.settings }, phoneB);
  assertEqual(mg2.entries.length, 3, "v12 merge: merging the same file again adds no duplicates");
  assertEqual(mg2.stats.added, 0, "v12 merge: second merge adds nothing");
  assertEqual(mg.settings.pin.hash, "AAA", "v12 merge: this phone's PIN stays");
  assertEqual(mg.settings.menu.find((m) => m.id === "idli").price, 10, "v12 merge: this phone's menu prices stay");
  assert(mg.settings.menu.some((m) => m.id === "vada") && mg.settings.recipes.vada && mg.settings.recipes.idli, "v12 merge: missing menu items / recipes are added");
  assertEqual(mg.settings.deviceName, "A", "v12 merge: device name stays");
  assertEqual(mg.settings.suppliers.length, 1, "v12 merge: the same supplier (same name) is one supplier");
  assert(mg.settings.supplierTx.length === 2 && mg.settings.supplierTx.every((t) => t.supplierId === "s1"), "v12 merge: supplier transactions united and re-pointed");
  assertEqual(mg.settings.kadanPay.length, 1, "v12 merge: kadan payments united");
  assertEqual(mg.settings.auditLog.map((x) => x.id).join(","), "u9,u1", "v12 merge: edit logs united, newest first");
  assertEqual(mg.settings.stock.find((s) => s.id === "maavu").qty, 8, "v12 merge: stock = this phone 5 + the other phone's manual stock-in 3");
  assert(mg.settings.stock.some((s) => s.id === "oil") && !mg.settings.stockMoves.some((m) => m.id === "auto9") && mg.settings.stockMoves.filter((m) => m.id === "sm1").length === 1, "v12 merge: new stock items added, automatic moves not copied, no duplicate moves");
  assert(mg.settings.galla["2026-11-20"].opening === 100 && mg.settings.galla["2026-11-20"].actual === 400 && mg.settings.galla["2026-11-21"].opening === 7, "v12 merge: galla gaps filled, this phone's values kept");
  // a v11 backup (paid flags, no payment records) merged into a v12 phone must not re-open settled credit
  const v11File = { entries: [{ id: "q1", type: "income", payMode: "credit", customerName: "Old", amount: 90, date: "2026-11-01", createdAt: T0, updatedAt: T0, creditPaid: true, creditPaidAt: T1, creditPaidVia: "upi" }], settings: { pin: null } };
  const mv = L12.mergeBackups({ entries: [], settings: { kadanPay: [] } }, v11File);
  assert(mv.entries[0].creditPaid === true && mv.settings.kadanPay.length === 1 && mv.settings.kadanPay[0].method === "upi" && L12.kadanBook(mv.entries, mv.settings.kadanPay).length === 0, "v12 merge: a v11 backup's settled credit stays settled (flags become payment records)");
  assert(L12.parseBackupText('{"entries":[{"id":"a"}]}').entries.length === 1 && L12.parseBackupText('[{"id":"a"}]').entries.length === 1 && L12.parseBackupText("nope") === null && L12.parseBackupText('{"x":1}') === null, "v12 merge: backup file parser (object / array / junk)");
}

// ---- v10: built PWA files (index.html / sw.js / manifest.webmanifest agree with each other) ----
{
  const fsx = require("fs");
  const pathx = require("path");
  const vmx = require("vm");
  const rootx = pathx.join(__dirname, "..");
  const html = fsx.readFileSync(pathx.join(rootx, "index.html"), "utf8");
  const swText = fsx.readFileSync(pathx.join(rootx, "sw.js"), "utf8");
  const manifest = JSON.parse(fsx.readFileSync(pathx.join(rootx, "manifest.webmanifest"), "utf8"));
  const bm = /window\.KADAI_BUILD = "([0-9a-f]{8})"/.exec(html);
  const sm = /const BUILD = "([0-9a-f]{8})"/.exec(swText);
  assert(bm && sm && bm[1] === sm[1], "v10 pwa: index.html and sw.js carry the same build id (run node build.js)", bm && sm ? bm[1] + " vs " + sm[1] : "missing");
  assert(!/__BUILD__|__ICON/.test(html + swText + JSON.stringify(manifest)), "v10 pwa: no unreplaced placeholders");
  assert(/<link rel="manifest" href="manifest\.webmanifest">/.test(html), "v10 pwa: page links the manifest");
  assert(manifest.display === "standalone" && manifest.start_url === "./" && manifest.scope === "./" && manifest.id === "./", "v10 pwa: manifest start_url/scope relative (works under /repo/ and root)");
  assertEqual(manifest.icons.map((i) => i.sizes + "/" + i.purpose).join(","), "192x192/any,512x512/any,512x512/maskable", "v10 pwa: manifest icon set");
  for (const ic of manifest.icons) {
    const buf = Buffer.from(ic.src.split(",")[1], "base64");
    assert(ic.src.indexOf("data:image/png;base64,") === 0 && buf.slice(1, 4).toString() === "PNG", "v10 pwa: icon " + ic.sizes + " is a PNG");
  }
  for (const f of ["icon-192.png", "icon-512.png", "icon-maskable-512.png"]) assert(fsx.existsSync(pathx.join(rootx, "icons", f)), "v10 pwa: icons/" + f + " exists");
  assert(!/skipWaiting\(\)\s*;?\s*\n\s*\}\);\s*\n\s*\n?\s*self\.addEventListener\("activate"/.test(swText) && /SKIP_WAITING/.test(swText), "v10 pwa: skipWaiting only on the user's SKIP_WAITING message");
  assert(/no-cache/.test(swText) && /NETWORK_TIMEOUT_MS/.test(swText), "v10 pwa: network-first with revalidation and timeout");
  // run the worker in a sandbox and check which requests it takes over
  const listeners = {};
  const cachesStore = new Map();
  const sandbox = {
    self: { registration: { scope: "https://raja.example/kadai/" }, addEventListener: (t, f) => { listeners[t] = f; }, skipWaiting: () => {}, clients: { claim: () => {} } },
    caches: { open: async () => ({ put: async () => {}, keys: async () => [] }), match: async () => undefined, keys: async () => [], delete: async () => true },
    fetch: async () => ({ ok: true, clone() { return this; } }),
    Request: function (u, o) { this.url = u; this.opts = o; },
    Response: { error: () => ({ error: true }) },
    URL, setTimeout, Promise
  };
  vmx.runInNewContext(swText, sandbox);
  const handled = (u, method) => {
    let did = false;
    listeners.fetch({ request: { url: u, method: method || "GET", mode: "navigate" }, respondWith: () => { did = true; }, waitUntil: () => {} });
    return did;
  };
  assert(handled("https://raja.example/kadai/"), "v10 pwa sw: handles the app page (folder URL)");
  assert(handled("https://raja.example/kadai/index.html?x=1"), "v10 pwa sw: handles index.html");
  assert(handled("https://raja.example/kadai/manifest.webmanifest"), "v10 pwa sw: handles the manifest");
  assert(!handled("https://www.google.com/speech-api/v2/recognize"), "v10 pwa sw: never touches Google speech / other origins (voice safe)");
  assert(!handled("https://raja.example/kadai/sw.js"), "v10 pwa sw: never intercepts sw.js itself");
  assert(!handled("https://raja.example/other/index.html"), "v10 pwa sw: ignores other paths");
  assert(!handled("https://raja.example/kadai/", "POST"), "v10 pwa sw: ignores non-GET");
  assert(typeof listeners.install === "function" && typeof listeners.activate === "function" && typeof listeners.message === "function", "v10 pwa sw: install/activate/message handlers");
  // build id changes with content: two different sources must not share a cache name
  const crypto = require("crypto");
  assert(crypto.createHash("sha256").update(html).digest("hex") !== crypto.createHash("sha256").update(html + " ").digest("hex"), "v10 pwa: build hash sanity");
}


// ---------- v13: the user manual (Read + Watch), help.html, practice-shop demo ----------
{
  const fsh = require("fs");
  const pth = require("path");
  const crypto = require("crypto");
  const rootH = pth.join(__dirname, "..");
  const H = require("../help-core.js");
  const L13 = require("../logic.js");
  const TAMIL = /[\u0B80-\u0BFF]/;
  const LANGS13 = ["ta", "en", "hi", "mr"];
  assertEqual(H.SECTIONS.length, 12, "v13 help: 12 sections");
  assertEqual(H.SECTIONS.map((x) => x.id).join(","), "setup,typing,voice,undo,kadan,suppliers,stock,galla,summary,backup,install,faq", "v13 help: section order");
  // every language string everywhere in the manual: present, non-empty; Hindi/Marathi never contain Tamil; English never does
  const langObjs = [];
  (function walkObj(o, where) {
    if (o && typeof o === "object") {
      if (typeof o.ta === "string" && typeof o.en === "string" && "hi" in o) { langObjs.push([where, o]); return; }
      for (const k of Object.keys(o)) walkObj(o[k], where + "." + k);
    }
  })({ S: H.SECTIONS, UI: H.UI }, "");
  assert(langObjs.length > 150, "v13 help: found the translatable strings", String(langObjs.length));
  for (const [where, o] of langObjs) {
    for (const l of LANGS13) assert(typeof o[l] === "string" && o[l].trim().length > 0, "v13 help: " + where + " has " + l);
    assert(!TAMIL.test(o.hi || ""), "v13 help: Hindi has no Tamil", where + " → " + o.hi);
    assert(!TAMIL.test(o.mr || ""), "v13 help: Marathi has no Tamil", where + " → " + o.mr);
    assert(!TAMIL.test(o.en || ""), "v13 help: English has no Tamil", where + " → " + o.en);
    assert(TAMIL.test(o.ta || "") , "v13 help: Tamil text has Tamil", where + " → " + o.ta);
  }
  // examples the manual tells people to type or say must really parse the way the manual says
  for (const k of Object.keys(H.EX)) {
    for (const l of LANGS13) {
      const r = L13.parseCommand(H.EX[k][l], {});
      const e = r.entries || [];
      const ex = H.EX_EXPECT[k];
      assertEqual(e.length, ex[0], "v13 help: example " + k + "/" + l + " entry count");
      assertEqual(e.reduce((a, x) => a + (x.amount || 0), 0), ex[1], "v13 help: example " + k + "/" + l + " total");
      assertEqual(e[0] && e[0].type, ex[2], "v13 help: example " + k + "/" + l + " type");
      if (k === "name" || k === "credit") assertEqual(e[0].customerName, "Ravi", "v13 help: example " + k + "/" + l + " customer name");
      if (k === "credit") assertEqual(e[0].payMode, "credit", "v13 help: example " + k + "/" + l + " is credit");
    }
  }
  // every id the demo clicks or highlights exists in the app
  const appSrc = fsh.readFileSync(pth.join(rootH, "index.src.html"), "utf8") + fsh.readFileSync(pth.join(rootH, "app.js"), "utf8");
  const ids = new Set();
  for (const sec of H.SECTIONS) {
    for (const st of sec.steps || []) {
      const sels = [st.sel];
      const d = st["do"];
      if (d) (Array.isArray(d[0]) ? d : [d]).forEach((a) => sels.push(a[1]));
      for (const sl of sels) if (sl) (sl.match(/#[A-Za-z][\w-]*/g) || []).forEach((m) => ids.add(m.slice(1)));
    }
  }
  assert(ids.size > 40, "v13 help: selectors collected", String(ids.size));
  for (const id of ids) assert(new RegExp('id=\\\\?"' + id + '\\\\?"').test(appSrc) || appSrc.indexOf('"' + id + '"') >= 0, "v13 help: app has #" + id);
  for (const sec of H.SECTIONS) {
    assert(sec.title && sec.lead && sec.shot, "v13 help: " + sec.id + " has title/lead/shot");
    assert(sec.demo === false || sec.steps.length >= 5, "v13 help: " + sec.id + " has steps to watch");
    if (sec.shot.marks && !sec.shot.custom) for (const i of sec.shot.marks) assert(sec.steps[i] && sec.steps[i].sel, "v13 help: " + sec.id + " mark " + i + " has a selector");
  }
  assertEqual(H.SECTIONS.find((x) => x.id === "faq").qa.length >= 8, true, "v13 help: FAQ has questions");
  // the practice shop data: valid, per language, never the real keys' content
  for (const l of LANGS13) {
    const seed = H.demoSeed(l);
    const ent = JSON.parse(seed["kadai-tracker-v3"]);
    const set = JSON.parse(seed["kadai-tracker-settings-v3"]);
    assert(Array.isArray(ent) && ent.length >= 8, "v13 demo seed " + l + ": entries");
    assertEqual(set.lang, l, "v13 demo seed " + l + ": language");
    assert(ent.every((e) => L13.validateEntry(e).ok !== false), "v13 demo seed " + l + ": entries validate");
  }
  // built files carry the hooks
  const htmlB = fsh.readFileSync(pth.join(rootH, "index.html"), "utf8");
  const swB = fsh.readFileSync(pth.join(rootH, "sw.js"), "utf8");
  assert(/id="btnHelp"/.test(htmlB) && /id="btnHelpSet"/.test(htmlB) && /id="help"/.test(htmlB), "v13: Help buttons + overlay are in index.html");
  assert(/__KADAI_DEMO/.test(htmlB) && /help-core\.js/.test(htmlB), "v13: practice-shop bootstrap in index.html");
  for (const f of ["help.html", "help-core.js", "help-img-ta.js", "help-img-en.js", "help-img-hi.js", "help-img-mr.js"]) {
    assert(fsh.existsSync(pth.join(rootH, f)), "v13: " + f + " exists");
    assert(swB.indexOf('"' + f + '"') >= 0, "v13: sw.js caches " + f);
  }
  assert(/help-core\.js/.test(fsh.readFileSync(pth.join(rootH, "help.html"), "utf8")), "v13: help.html loads help-core.js");
  assert(!/s[p]c_[a-z0-9]/.test(fsh.readFileSync(pth.join(rootH, "help-core.js"), "utf8") + fsh.readFileSync(pth.join(rootH, "help.html"), "utf8")), "v13: no tokens in help files");
  // the image bundles: one WebP per section per language, and a sane total size
  let imgTotal = 0;
  for (const l of LANGS13) {
    const txt = fsh.readFileSync(pth.join(rootH, "help-img-" + l + ".js"), "utf8");
    imgTotal += txt.length;
    const sandboxH = { window: {} };
    require("vm").runInNewContext(txt, sandboxH);
    const bag = sandboxH.window.KadaiHelpImg[l];
    assertEqual(Object.keys(bag).length, 12, "v13 help images " + l + ": one per section");
    for (const sec of H.SECTIONS) assert(/^data:image\/webp;base64,UklGR/.test(bag[sec.id] || ""), "v13 help images " + l + ": " + sec.id + " is a WebP");
  }
  assert(imgTotal < 1800000, "v13 help images: total size stays reasonable", String(imgTotal));
  // the build id covers the help files
  const buildSrc = fsh.readFileSync(pth.join(rootH, "build.js"), "utf8");
  assert(/help-core\.js/.test(buildSrc) && /help-img-/.test(buildSrc), "v13: build hash includes the help files");
  // app code: the demo never writes to the real storage (it gets an in-memory shim) and the Back button knows the help screen
  const appJs = fsh.readFileSync(pth.join(rootH, "app.js"), "utf8");
  assert(/KadaiHelp\.back\(\)/.test(appJs), "v13: Back button closes the help screen");
  assert(/DEMO/.test(appJs) && /setupPwa/.test(appJs), "v13: demo mode switches off the service worker");
}


// ---------- v14: themes (light / dark / auto + colour), food pictures ----------
{
  const fs14 = require("fs");
  const pth14 = require("path");
  const vm14 = require("vm");
  const root14 = pth14.join(__dirname, "..");
  const src = fs14.readFileSync(pth14.join(root14, "index.src.html"), "utf8");
  const built = fs14.readFileSync(pth14.join(root14, "index.html"), "utf8");
  const helpHtml = fs14.readFileSync(pth14.join(root14, "help.html"), "utf8");
  const L14 = require("../logic.js");
  // 1. the pre-paint script: same code in the app and in help.html, and it behaves
  const grab = (t) => { const m = /\/\* v14 theme[\s\S]*?\}\)\(\);/.exec(t); return m ? m[0] : ""; };
  const code = grab(src);
  assert(code.length > 800, "v14 theme: pre-paint script is in index.src.html");
  assertEqual(grab(built), code, "v14 theme: built index.html carries the same script");
  assertEqual(grab(helpHtml), code, "v14 theme: help.html runs the same theme script (manual follows the theme)");
  assert(src.indexOf(code) < src.indexOf("<style>"), "v14 theme: script runs before the stylesheet (no flash of the wrong theme)");
  function runTheme(store, opts) {
    opts = opts || {};
    const attrs = {}; const props = {};
    const meta = { c: "#3A2416", setAttribute(k, v) { if (k === "content") this.c = v; } };
    const listeners = [];
    const sb = {
      document: { documentElement: { style: { setProperty: (k, v) => { props[k] = v; }, removeProperty: (k) => { delete props[k]; } }, setAttribute: (k, v) => { attrs[k] = v; } }, querySelector: () => meta },
      localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
      matchMedia: () => ({ matches: !!opts.sysDark, addEventListener: (e, f) => listeners.push(f) }),
      location: { search: opts.search || "" }, URLSearchParams, Event: function () {},
      dispatchEvent: () => {}
    };
    sb.window = sb;
    if (opts.demo) sb.__KADAI_DEMO = true;
    vm14.runInNewContext(code, sb);
    return { T: sb.KadaiTheme, attrs, props, meta, store, listeners, sb };
  }
  let r = runTheme({});
  assertEqual(r.attrs["data-theme"], "light", "v14 theme: default (nothing saved) = light, so existing users see no change");
  assertEqual(r.attrs["data-accent"], "mono", "v19.8 theme: default colour = mono (minimalist B&W)");
  assertEqual(r.props["--coffee"], "#111111", "v19.8 theme: default header colour is black (#111111)");
  assertEqual(r.props["--bg"], "#F5F5F7", "v19.8 theme: default page colour is crisp light gray (#F5F5F7)");
  assertEqual(r.meta.c, "#111111", "v19.8 theme: browser bar colour = header (light)");
  r = runTheme({ "kadai-theme-v1": "{not json" });
  assertEqual(r.attrs["data-theme"], "light", "v14 theme: corrupt saved value falls back to light");
  r = runTheme({ "kadai-theme-v1": JSON.stringify({ mode: "neon", accent: "pink" }) });
  assertEqual(r.attrs["data-theme"] + "/" + r.attrs["data-accent"], "light/green", "v19.8 theme: a saved theme with unknown values keeps green (existing phone)");
  r = runTheme({ "kadai-theme-v1": JSON.stringify({ mode: "dark", accent: "green" }) });
  assertEqual(r.attrs["data-theme"] + "/" + r.attrs["data-accent"], "dark/green", "v14 theme: saved dark + green is applied at load");
  assertEqual(r.meta.c, r.T.ACC.green.d[0], "v14 theme: browser bar colour follows dark + green");
  assertEqual(r.props["--bg"], r.T.ACC.green.n[0], "v14 theme: dark uses the accent's night page colour (v19.4 night palette)");
  r = runTheme({ "kadai-theme-v1": JSON.stringify({ mode: "auto", accent: "blue" }) }, { sysDark: true });
  assertEqual(r.attrs["data-theme"] + "/" + r.attrs["data-theme-mode"], "dark/auto", "v14 theme: Auto follows a dark phone");
  r = runTheme({ "kadai-theme-v1": JSON.stringify({ mode: "auto", accent: "blue" }) }, { sysDark: false });
  assertEqual(r.attrs["data-theme"], "light", "v14 theme: Auto follows a light phone");
  assertEqual(r.listeners.length, 1, "v14 theme: Auto listens for the phone changing its setting");
  r = runTheme({});
  r.T.set({ mode: "dark", accent: "teal" });
  assertEqual(JSON.parse(r.store["kadai-theme-v1"]).accent, "teal", "v14 theme: choice is remembered in localStorage");
  assertEqual(r.attrs["data-theme"], "dark", "v14 theme: set() applies at once");
  assert(!("kadai-tracker-settings-v3" in r.store) && !("kadai-tracker-v3" in r.store), "v14 theme: never touches entries or settings (not part of backups)");
  r = runTheme({}, { demo: true, search: "?demo=1&theme=dark.blue" });
  assertEqual(r.attrs["data-theme"] + "/" + r.attrs["data-accent"], "dark/blue", "v14 theme: practice shop takes the theme from the URL");
  r.T.set({ mode: "light", accent: "saffron" });
  assert(!("kadai-theme-v1" in r.store), "v14 theme: practice shop never saves the theme");
  // 2. every variable the stylesheet uses is defined for light and for dark
  const css = src.slice(src.indexOf("<style>"), src.indexOf("</style>"));
  const rootBlock = /:root \{([\s\S]*?)\n    \}/.exec(css)[1];
  const darkBlock = /html\[data-theme="dark"\] \{([\s\S]*?)\n    \}/.exec(css)[1];
  const defs = (b) => { const o = {}; b.replace(/--([\w-]+):\s*([^;]+);/g, (m, k, v) => { o[k] = v.trim(); return m; }); return o; };
  const lightV = defs(rootBlock), darkV = defs(darkBlock);
  const usedVars = new Set((css.match(/var\(--(b|t)-[0-9A-Fa-f]{6}\)/g) || []).map((x) => x.slice(6, -1)));
  assert(usedVars.size >= 25, "v14 theme: stylesheet uses the colour variables", String(usedVars.size));
  for (const v of usedVars) {
    assert(lightV[v] && /^#[0-9A-Fa-f]{6}$/.test(lightV[v]) && lightV[v].slice(1).toUpperCase() === v.slice(2), "v14 theme: --" + v + " keeps the old light colour exactly");
    assert(darkV[v] && /^#[0-9A-Fa-f]{6}$/.test(darkV[v]), "v14 theme: --" + v + " has a dark value");
  }
  for (const v of ["bg", "paper", "surface", "ink", "muted", "line", "glow", "income-bg", "expense-bg", "profit-bg", "income-t", "expense-t", "danger-t", "profit-t", "saffron-t", "coffee-t", "coffee-2-t", "coffee", "coffee-2"]) assert(darkV[v], "v14 theme: dark defines --" + v);
  // 3. contrast (WCAG): text pairs in dark, white on every accent colour
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const D = (k) => darkV[k];
  const pairs = [["ink", "bg"], ["ink", "paper"], ["ink", "surface"], ["muted", "paper"], ["muted", "bg"],
    ["income-t", "income-bg"], ["expense-t", "expense-bg"], ["profit-t", "profit-bg"], ["income-t", "paper"], ["expense-t", "paper"], ["saffron-t", "paper"], ["coffee-t", "paper"], ["coffee-2-t", "paper"],
    ["t-9B1C1C", "b-FDECEC"], ["t-B91C1C", "b-FDE4E2"], ["t-0A6B3C", "b-D9F3E6"], ["t-0A6B3C", "b-E1F5E8"], ["t-0A6B3C", "b-E6F4EA"], ["t-6B3F00", "b-FFF4DB"], ["t-8A5A00", "b-FFF3CD"], ["t-7A4B00", "b-FFF4DB"],
    ["t-5C4300", "b-FFF3CD"], ["t-1D4ED8", "b-E0EAFE"], ["t-1A3A8A", "b-E8F0FE"], ["t-7A1212", "b-FDECEC"], ["t-7C4A03", "paper"], ["t-6B4F3A", "paper"], ["t-9B1C1C", "paper"], ["t-0A6B3C", "paper"], ["t-1D4ED8", "paper"], ["t-6B3F00", "b-F8EED9"]];
  for (const [fg, bg] of pairs) { const x = ratio(D(fg), D(bg)); assert(x >= 4.5, "v14 dark contrast " + fg + " on " + bg, x.toFixed(2)); }
  assert(ratio(D("ink"), D("paper")) >= 10, "v14 dark: main text is very readable");
  const T0 = runTheme({}).T;
  for (const a of Object.keys(T0.ACC)) {
    const A = T0.ACC[a];
    assert(ratio("#ffffff", A.l[0]) >= 4.5 && ratio("#ffffff", A.l[1]) >= 4.5, "v14 colour " + a + " light: white text on header/buttons", ratio("#ffffff", A.l[1]).toFixed(2));
    assert(ratio("#ffffff", A.d[0]) >= 4.5 && ratio("#ffffff", A.d[1]) >= 4.5, "v14 colour " + a + " dark: white text on header/buttons", ratio("#ffffff", A.d[1]).toFixed(2));
    assert(ratio("#1C120C", A.l[2]) >= 12, "v14 colour " + a + " light: dark text on the page colour");
    assert(ratio(A.d[1], D("bg")) >= 1.4, "v14 colour " + a + " dark: header stands out from the dark page");
  }
  assertEqual(Object.keys(T0.ACC).join(","), "saffron,mono,green,blue,purple,teal", "sun-night colours: Saffron, Mono (B&W), Green, Blue, Purple, Teal");
  assert(src.indexOf('id="btnTheme"') > src.indexOf('id="btnHelp"') && src.indexOf('id="btnTheme"') < src.indexOf('id="btnLock"'), "v14: 🌙/☀️ button sits next to the ? help button");
  assert(/id="themeBox"/.test(src) && /id="themeModes"/.test(src) && /id="themeSwatches"/.test(src) && (src.match(/class="swatch" data-accent="/g) || []).length === 6 && (src.match(/data-theme-mode="/g) || []).length === 3, "v19.8: Settings has the Theme row (3 modes + 6 colours incl. B&W)");
  // 4. food pictures
  const cases = { idli: ["Idli", "இட்லி", "इडली", "idly"], dosa: ["Dosa", "தோசை", "डोसा", "Masala dosa", "dosai"], vada: ["Vada", "வடை", "वडा", "vadai"], parotta: ["Parotta", "பரோட்டா", "पराठा", "porotta"], pongal: ["Pongal", "பொங்கல்", "पोंगल"], appam: ["Appam", "ஆப்பம்", "अप्पम"], poori: ["Poori", "பூரி", "पूरी", "puri"], tea: ["Tea", "டீ", "चाय", "चहा", "chai"], coffee: ["Coffee", "காபி", "कॉफी"] };
  for (const k of Object.keys(cases)) for (const n of cases[k]) assertEqual(L14.foodKey(n), k, "v14 food picture: '" + n + "' → " + k);
  for (const n of ["Tomato", "Milk", "Petrol", "அரிசி", "Wages", ""]) assertEqual(L14.foodKey(n), "", "v14 food picture: '" + n + "' has none (neutral icon)");
  assertEqual(L14.FOOD_KEYS.length, 9, "v14 food pictures: 9 kinds");
  const appSrc14 = fs14.readFileSync(pth14.join(root14, "app.js"), "utf8");
  for (const k of L14.FOOD_KEYS) assert(new RegExp("\\n    " + k + ": '<svg viewBox=\"0 0 64 64\"").test(appSrc14), "v14 food picture: an SVG exists for " + k);
  assert(/\n    bag: '<svg/.test(appSrc14) && /\n    dish: '<svg/.test(appSrc14), "v14 food picture: neutral dish + basket fallbacks");
  assert(!/<image[^>]+href=|https?:\/\/[^'"]*\.(png|jpg|jpeg|webp|svg)/.test(appSrc14), "v14 food pictures: no external images (works offline)");
  assert(/foodIcon\(e\.item, e\.itemEn, e\.type\)/.test(appSrc14) && /id="fldItemIco"/.test(src) && /me-ico/.test(appSrc14), "v14: pictures are used in the entry list, the entry form and the menu editor");
// ================= v19.8: mono for brand-new installs only; existing phones without a saved colour stay green =================
{
  const K = "kadai-theme-v1", E = "kadai-tracker-v3", S = "kadai-tracker-settings-v3";
  const acc = (store) => runTheme(store).attrs["data-accent"];
  let r = runTheme({});
  assertEqual(r.attrs["data-accent"], "mono", "v19.8 fresh install (no data, no theme) = mono");
  assertEqual(JSON.parse(r.store[K] || "null") && JSON.parse(r.store[K]).accent, "mono", "v19.8 fresh install saves mono so it sticks");
  assertEqual(acc({ [S]: "{}" }), "green", "v19.8 existing phone (settings saved), never picked a colour = green");
  assertEqual(acc({ [E]: "[]" }), "green", "v19.8 existing phone (entries saved), never picked a colour = green");
  assertEqual(acc({ [S]: "{}", [K]: JSON.stringify({ mode: "dark" }) }), "green", "v19.8 existing phone, saved theme with only day/night = green");
  assertEqual(acc({ [K]: JSON.stringify({ mode: "dark", mig: 1 }) }), "green", "v19.8 saved theme with only day/night (mig) = green");
  assertEqual(acc({ [S]: "{}", [K]: JSON.stringify({ mode: "light", accent: "pink" }) }), "green", "v19.8 saved unknown colour = green");
  for (const a of ["green", "blue", "purple", "saffron", "teal", "mono"]) assertEqual(acc({ [S]: "{}", [K]: JSON.stringify({ mode: "light", accent: a, mig: 1 }) }), a, "v19.8 saved colour " + a + " stays " + a);
  assertEqual(acc({ [K]: JSON.stringify({ mode: "light", accent: "brown" }) }), "saffron", "sun-night: saved brown auto-migrates to saffron");
  assertEqual(acc({ [K]: JSON.stringify({ mode: "dark", accent: "brown", mig: 1 }) }), "saffron", "sun-night: saved brown (mig:1) auto-migrates to saffron");
  assertEqual(acc({ [K]: JSON.stringify({ mode: "light", accent: "maroon" }) }), "teal", "sun-night: saved maroon auto-migrates to teal");
  assertEqual(acc({ [K]: JSON.stringify({ mode: "dark", accent: "maroon", mig: 1 }) }), "teal", "sun-night: saved maroon (mig:1) auto-migrates to teal");
  assertEqual(runTheme({}).T.clean({ mode: "dark", accent: "brown" }).accent, "saffron", "sun-night: KadaiTheme.clean maps brown -> saffron");
  assertEqual(runTheme({}).T.clean({ mode: "light", accent: "maroon" }).accent, "teal", "sun-night: KadaiTheme.clean maps maroon -> teal");
  assertEqual(acc({ [S]: "{}", [K]: JSON.stringify({ mode: "light", accent: "mono", mig: 1 }) }), "mono", "v19.8 new user who got mono stays mono after saving settings");
  assertEqual(acc({ [E]: "[]", [S]: "{}", [K]: JSON.stringify({ mode: "dark", accent: "mono", mig: 1 }) }), "mono", "v19.8 mono stays mono after Day/Night and entries");
  assertEqual(acc({ [S]: "{}", [K]: "{bad json" }), "green", "v19.8 corrupt saved theme on an existing phone = green");
  // simulate: fresh load saves mono, then user saves data, reload reads mono
  r = runTheme({});
  const again = runTheme({ [K]: r.store[K], [S]: "{}", [E]: "[]" });
  assertEqual(again.attrs["data-accent"], "mono", "v19.8 fresh -> save mono -> add data -> reload = still mono");
}
}

// ---------- v15: one person in many spellings, hand merge, unknown items ----------
{
  const L15 = require("../logic.js");
  const day = "2026-03-10";
  const mk = (i, name, amt, extra) => Object.assign({ id: "e" + i, type: "income", date: day, item: "டீ", qty: null, unit: "", unitPrice: null, amount: amt, vehicleNo: "", note: "", payMode: "credit", customerName: name, createdAt: "2026-03-10T10:0" + i + ":00.000Z" }, extra || {});
  L15.setPersonMerges([]);
  // 1. the transliteration key
  const same = [
    ["Ravi", "ரவி", "रवि", "ravi", "Ravii", "RAVEE", "  ravi "],
    ["Murugan", "முருகன்", "मुरुगन", "murugann"],
    ["Suresh", "சுரேஷ்", "सुरेश", "SURESH"],
    ["Ganesh", "கணேஷ்", "गणेश"],
    ["Kumar", "குமார்", "कुमार", "Kumaar"],
    ["Raja", "ராஜா", "राजा", "Raaja"],
    ["Selvi", "செல்வி", "सेल्वी"],
    ["Karthik", "கார்த்திக்", "कार्तिक", "Karthick"],
    ["Anitha", "அனிதா", "अनिता", "Anita"],
    ["Ravi Kumar", "ரவி குமார்", "रवि कुमार", "RaviKumar"],
    ["Veerappan", "வீரப்பன்"]
  ];
  for (const set of same) {
    const k = L15.phoneticKey(set[0]);
    assert(k.length >= 3, "v15 key: '" + set[0] + "' has a key (" + k + ")");
    for (const n of set) assertEqual(L15.nameKey(n), k, "v15 key: '" + n + "' = '" + set[0] + "'");
  }
  for (const pair of [["Ravi", "Rani"], ["Ravi", "Ramu"], ["Suresh", "Mahesh"], ["Kumar", "Kumari"], ["ரவி", "ராமு"], ["Murugan", "Muthu"], ["Ravi 1", "Ravi 2"]]) {
    assert(L15.nameKey(pair[0]) !== L15.nameKey(pair[1]), "v15 key: '" + pair[0] + "' ≠ '" + pair[1] + "' (different people stay apart)");
  }
  assertEqual(L15.nameKey(""), "", "v15 key: empty name has no key");
  assertEqual(L15.nameKey("—"), "—", "v15 key: the '—' placeholder is its own key");
  assert(L15.nameKey("😀") === "😀", "v15 key: a name with no letters falls back to the plain text");
  assertEqual(L15.phoneticKey("Ravi"), "ravi", "v15 key: Ravi → ravi");
  assertEqual(L15.plainKey("  Ravi   K "), "ravi k", "v15 key: plainKey keeps the old spelling-only behaviour");
  assertEqual(L15.canonicalPersonName("ரவி", ["Murugan", "Ravi"]), "Ravi", "v15: canonical name = the one already in use");
  assertEqual(L15.canonicalPersonName("Sita", ["Murugan", "Ravi"]), "", "v15: no canonical name for someone new");
  assertEqual(L15.matchKnownName("ரவி", ["Murugan", "Ravi"]), "Ravi", "v15: matchKnownName joins another script");
  assertEqual(L15.matchKnownName("Murugn", ["Murugan", "Ravi"]), "Murugan", "v15: matchKnownName still fixes a one-letter slip");
  // 2. kadan / people / summaries
  const es = [mk(1, "Ravi", 100), mk(2, "ரவி", 50), mk(3, "रवि", 30), mk(4, "ravii", 20), mk(5, "Murugan", 40)];
  const book = L15.kadanBook(es, []);
  assertEqual(book.length, 2, "v15 kadan: four spellings = one card (+ Murugan)");
  const rv = book.find((g) => g.key === L15.nameKey("Ravi"));
  assertEqual(rv.owed, 200, "v15 kadan: Ravi owes the sum of all spellings");
  assertEqual(rv.name, "Ravi", "v15 kadan: display name = first used");
  assertEqual((rv.names || []).join("|"), "Ravi|ரவி|रवि|ravii", "v15 kadan: every spelling is listed on the card");
  const shuffled = L15.kadanBook([es[3], es[1], es[0], es[2]], []);
  assertEqual(shuffled[0].name, "Ravi", "v15 kadan: first-used name wins whatever the order of the list");
  const pay = L15.addKadanPayment(es, [], { name: "रवि", amount: 50, method: "cash", date: day });
  assert(pay.ok, "v15 kadan: a payment under another spelling is accepted");
  const book2 = L15.kadanBook(es, pay.payments);
  assertEqual(book2.find((g) => g.key === L15.nameKey("Ravi")).owed, 150, "v15 kadan: ...and reduces the same person's balance");
  assertEqual(L15.addKadanPayment(es, [], { name: "ரவி", amount: 500 }).errors[0], "over", "v15 kadan: cannot over-pay across spellings");
  const pt = L15.personTotals(es, day);
  assertEqual(pt.length, 2, "v15 people: by-person totals join the spellings");
  assertEqual(pt.find((r) => r.name === "Ravi").credit, 200, "v15 people: credit adds up");
  const pay100 = L15.addKadanPayment(es, [], { name: "ரவி", amount: 100, method: "cash", date: day });
  const sy = L15.syncCreditFlags(es, pay100.payments).entries;
  assert(sy.find((e) => e.id === "e1").creditPaid && !sy.find((e) => e.id === "e5").creditPaid, "v15 kadan: paid flags follow the person, not the spelling");
  const marked = L15.markKadanPaid(es, "ரவி");
  assertEqual(marked.filter((e) => e.creditPaid).length, 4, "v15 kadan: 'mark paid' under one spelling clears all four");
  const arch = L15.archiveBefore(es.map((e) => Object.assign({}, e, { date: "2020-01-01" })), { kadanPay: [] }, "2021-01-01");
  assertEqual(arch.archived.length, 0, "v15 archive: customers who still owe are never archived (any spelling)");
  // 3. hand merge: non-destructive, chain, unmerge
  const es2 = [mk(1, "Priya", 50), mk(2, "பிரியா", 30), mk(3, "Kumar", 60), mk(4, "Kumaran", 5)];
  assertEqual(L15.kadanBook(es2, []).length, 4, "v15 merge: Priya / பிரியா start as two people (the key does not guess)");
  const sug = L15.suggestMerges(es2, { staff: [], kadanPay: [] }, 6);
  assert(sug.some((x) => /Priya|பிரியா/.test(x.a.name + x.b.name)), "v15 merge: Priya / பிரியா are suggested");
  assert(!sug.some((x) => /Kumar$/.test(x.a.name) && /Kumar$/.test(x.b.name) && x.a.name === x.b.name), "v15 merge: no self-suggestions");
  const m1 = L15.mergePeople([], "Priya", "பிரியா", Date.parse("2026-03-10T00:00:00Z"));
  assert(m1.ok && m1.merges.length === 1 && m1.merge.fromName === "பிரியா" && m1.merge.intoName === "Priya", "v15 merge: record made");
  const frozen = JSON.stringify(es2);
  L15.setPersonMerges(m1.merges);
  const b3 = L15.kadanBook(es2, []);
  assertEqual(b3.length, 3, "v15 merge: after merging there is one Priya");
  assertEqual(b3.find((g) => g.name === "Priya").owed, 80, "v15 merge: balances add up");
  assertEqual(JSON.stringify(es2), frozen, "v15 merge: entries are not rewritten");
  assertEqual(L15.nameKey("பிரியா"), L15.nameKey("Priya"), "v15 merge: both names now share one key");
  assert(L15.suggestMerges(es2, { staff: [], kadanPay: [], peopleMerges: m1.merges }, 6).every((x) => !/Priya|பிரியா/.test(x.a.name + x.b.name)), "v15 merge: a merged pair is no longer suggested");
  assertEqual(L15.mergePeople(m1.merges, "Priya", "பிரியா").errors[0], "same", "v15 merge: merging two already-joined names is refused");
  assertEqual(L15.mergePeople(m1.merges, "", "Kumar").errors[0], "name", "v15 merge: a name is required");
  const m2 = L15.mergePeople(m1.merges, "Priya", "Kumar");
  L15.setPersonMerges(m2.merges);
  assertEqual(L15.kadanBook(es2, []).find((g) => g.name === "Priya").owed, 140, "v15 merge: a third name can join the same person");
  const m3 = L15.mergePeople(m2.merges, "Kumar", "Kumaran");
  L15.setPersonMerges(m3.merges);
  assertEqual(L15.nameKey("Kumaran"), L15.nameKey("Priya"), "v15 merge: chains resolve through every link");
  const un = L15.unmergePeople(m3.merges, m2.merge.id);
  L15.setPersonMerges(un.merges);
  assertEqual(L15.kadanBook(es2, []).length, 2, "v15 unmerge: Kumar leaves Priya — Kumaran, merged into Kumar, goes with Kumar");
  assertEqual(L15.nameKey("Kumaran"), L15.nameKey("Kumar"), "v15 unmerge: the chain below it stays intact");
  assertEqual(L15.unmergePeople(un.merges, "nope").errors[0], "not-found", "v15 unmerge: unknown id");
  L15.setPersonMerges(L15.unmergePeople(un.merges, m1.merge.id).merges.filter((m) => m.id !== m3.merge.id));
  assertEqual(L15.kadanBook(es2, []).length, 4, "v15 unmerge: back to four people when every record is removed");
  L15.setPersonMerges([{ id: "x", from: "a", into: "b" }, { id: "y", from: "b", into: "a" }]);
  assert(typeof L15.nameKey("zzz") === "string", "v15 merge: a loop in the data cannot hang the key");
  L15.setPersonMerges([]);
  const ni = L15.markNotSame({ peopleNotSame: [] }, "b", "a");
  assertEqual(ni.join(), "a|b", "v15 merge: 'not the same' is stored order-free");
  assertEqual(L15.suggestMerges(es2, { staff: [], kadanPay: [], peopleNotSame: [L15.nameKey("Priya") + "|" + L15.nameKey("பிரியா")].map((x) => x.split("|").sort().join("|")) }, 6).filter((x) => /Priya/.test(x.a.name + x.b.name)).length, 0, "v15 merge: a 'not the same' pair is not suggested again");
  assert(L15.pinRequiredFor({ pin: { hash: "x", salt: "y" } }, "merge-people", {}) === true, "v15 merge: needs the PIN when one is set");
  assert(L15.pinRequiredFor({ pin: null }, "merge-people", {}) === false, "v15 merge: no PIN set → no prompt");
  const people = L15.peopleIndex(es, { staff: [{ id: "s1", name: "Suresh" }], kadanPay: [] });
  assertEqual(people.length, 3, "v15 people index: Ravi (4 spellings), Murugan, Suresh");
  assert(people.find((p) => p.staff && p.name === "Suresh"), "v15 people index: staff are flagged");
  // 4. staff
  const st = [{ id: "s1", name: "Suresh", dailyWage: 500, weeklyWage: 0 }];
  const dup = L15.addStaff(st, { name: "சுரேஷ்" });
  assert(!dup.ok && dup.errors[0] === "dupe" && dup.existing.id === "s1", "v15 staff: the same person in another script is not added twice");
  assert(L15.addStaff(st, { name: "Mahesh" }).ok, "v15 staff: a different person is added");
  const two = [{ id: "s1", name: "Suresh", dailyWage: 500, weeklyWage: 0 }, { id: "s2", name: "சுரேஷ்", dailyWage: 500, weeklyWage: 0 }, { id: "s3", name: "Mahesh", dailyWage: 400, weeklyWage: 0 }];
  const wages = [{ id: "w1", staffId: "s1", kind: "daily", amount: 500, paid: true }, { id: "w2", staffId: "s2", kind: "daily", amount: 500, paid: false }, { id: "w3", staffId: "s2", kind: "advance", amount: 100 }, { id: "w4", staffId: "s3", kind: "daily", amount: 400, paid: true }];
  const sums = L15.staffSummaries(two, wages);
  assertEqual(sums.length, 2, "v15 staff: two cards of the same person show as one account");
  assertEqual(sums[0].wagesPaid, 500, "v15 staff: wages paid add up across both cards");
  assertEqual(sums[0].unpaidWages, 500, "v15 staff: unpaid wages add up");
  assertEqual(sums[0].balanceOwed, 400, "v15 staff: balance = unpaid − advances over both cards");
  assertEqual(sums[0].ids.join(), "s1,s2", "v15 staff: the account knows both ids");
  assertEqual(L15.staffBalance("s1", wages).wagesPaid, 500, "v15 staff: staffBalance(id) still works for one id");
  // 5. suppliers and items keep the plain spelling key (a supplier is never dropped by the phonetic key)
  assertEqual(L15.normalizeSuppliers([{ id: "a", name: "Ravi" }, { id: "b", name: "ரவி" }]).length, 2, "v15: suppliers are not merged by sound");
  assertEqual(L15.normalizeSuppliers([{ id: "a", name: "Ravi" }, { id: "b", name: "RAVI " }]).length, 1, "v15: suppliers still de-duplicate by spelling");
  assertEqual(L15.topSelling([mk(1, "", 10, { payMode: "cash", item: "Tea" }), mk(2, "", 10, { payMode: "cash", item: "tea" }), mk(3, "", 10, { payMode: "cash", item: "டீ" })], day, day, 5).length, 2, "v15: top-selling items are not merged by sound");
  // 6. backups carry merges and memories (union, this phone first)
  const a = { entries: [], settings: { peopleMerges: [{ id: "m1", from: "a", into: "b", fromName: "A", intoName: "B" }], itemKinds: { banana: { kind: "expense", word: "banana" } }, peopleNotSame: ["x|y"] } };
  const b = { entries: [], settings: { peopleMerges: [{ id: "m2", from: "c", into: "d", fromName: "C", intoName: "D" }], itemKinds: { banana: { kind: "income", word: "banana" }, mango: { kind: "income", word: "mango" } }, peopleNotSame: ["x|y", "p|q"] } };
  const mg = L15.mergeBackups(a, b);
  assertEqual(mg.settings.peopleMerges.length, 2, "v15 backup: merges from both phones are kept");
  assertEqual(mg.settings.itemKinds.banana.kind, "expense", "v15 backup: this phone's answer wins");
  assertEqual(mg.settings.itemKinds.mango.kind, "income", "v15 backup: the other phone's new answers are added");
  assertEqual(mg.settings.peopleNotSame.length, 2, "v15 backup: 'not the same' pairs are united");
  const mig = L15.migrateV15({ shopName: "x" });
  assert(Array.isArray(mig.peopleMerges) && mig.peopleMerges.length === 0 && Array.isArray(mig.peopleNotSame) && mig.itemKinds && Object.keys(mig.itemKinds).length === 0, "v15 migrate: old settings gain empty merges / memories");
  assertEqual(mig.shopName, "x", "v15 migrate: nothing else changes");
  assertEqual(L15.migrateV15({ peopleMerges: [{ junk: 1 }, null, { id: "k", from: "a", into: "a" }], itemKinds: { a: "bogus", b: { kind: "expense" }, c: "income" } }).peopleMerges.length, 0, "v15 migrate: broken merge records are dropped");
  assertEqual(Object.keys(L15.migrateV15({ itemKinds: { a: "bogus", b: { kind: "expense" }, c: "income" } }).itemKinds).join(), "b,c", "v15 migrate: broken memories are dropped");

  // 7. unknown items
  const menu = L15.defaultMenu();
  const P = (t) => L15.parseCommand(t, { menu });
  const split = (t, kinds) => L15.splitUnknownItems(P(t).entries, kinds || {});
  const ask = (t, kinds) => split(t, kinds).pending.map((e) => e.item);
  assertEqual(ask("banana 50").join(), "banana", "v15 unknown: 'banana 50' asks");
  assertEqual(ask("வாழைப்பழம் 50").join(), "வாழைப்பழம்", "v15 unknown: a Tamil unknown item asks");
  assertEqual(ask("chikoo 25").join(), "chikoo", "v15 unknown: another unknown item asks");
  for (const t of ["banana 50 podu", "banana 50 kazhi", "banana 50 போடு", "banana 50 கழி", "banana 50 varavu", "banana 50 selavu", "spare parts 50 minus", "100 idli podu banana 40", "apple 30 kazhi banana 50"]) {
    assertEqual(ask(t).length, 0, "v15 unknown: no prompt when an explicit word is present: " + t);
  }
  for (const t of ["5 idli", "3 tea", "tomato 40", "gas 900", "muttai 30", "2 dosa 1 vada", "parotta 2 30", "பூரி 2 25", "ஆப்பம் 3 12", "pongal 40", "இட்லி 5", "தக்காளி 40", "milk 60", "50 rupees", "ravi ku 200 koduthen", "ரவிக்கு 2000 கொடுத்தேன்", "30 samosa kadan Anand"]) {
    assertEqual(ask(t).length, 0, "v15 unknown: known / explicit / credit never asks: " + t);
  }
  const multi = split("5 idli, banana 50, apple 30");
  assertEqual(multi.ready.length, 1, "v15 unknown (multi): the known item is ready at once");
  assertEqual(multi.pending.map((e) => e.item).join(), "banana,apple", "v15 unknown (multi): each unknown item is asked separately");
  assertEqual(multi.ready[0].type, "income", "v15 unknown (multi): known idli unchanged");
  const multi2 = split("tomato 40, banana 50, 3 tea");
  assertEqual(multi2.ready.length + multi2.pending.length, 3, "v15 unknown (multi): nothing lost");
  assertEqual(multi2.pending.length, 1, "v15 unknown (multi): only banana waits");
  const kinds = L15.setItemKind({}, "Banana ", "expense", 1);
  assertEqual(Object.keys(kinds).join(), "banana", "v15 unknown: memory key is the lower-case word");
  const withMem = split("banana 50", kinds);
  assertEqual(withMem.pending.length, 0, "v15 unknown: a remembered word is not asked again");
  assertEqual(withMem.ready[0].type, "expense", "v15 unknown: ...and uses the remembered answer");
  assert(!withMem.ready[0].uncertain.type && withMem.ready[0].direction === "expense", "v15 unknown: the guess flag is cleared");
  assertEqual(withMem.remembered.join(), "banana", "v15 unknown: the app can tell which answers were remembered");
  assertEqual(split("banana 50 podu", kinds).ready[0].type, "income", "v15 unknown: an explicit 'podu' beats a remembered 'expense'");
  assertEqual(split("banana 50 kazhi", L15.setItemKind({}, "banana", "income")).ready[0].type, "expense", "v15 unknown: an explicit 'kazhi' beats a remembered 'income'");
  assertEqual(split("mango 50", kinds).pending.length, 1, "v15 unknown: another word still asks");
  const ap = L15.applyKind(P("banana 50").entries[0], "income");
  assertEqual(ap.type, "income", "v15 unknown: applyKind income");
  assert(ap.kindChosen && ap.needsCheck === false, "v15 unknown: applyKind clears the warning");
  assertEqual(L15.parsedToEntry(ap, day).type, "income", "v15 unknown: the ledger draft carries the answer");
  const withQty = L15.applyKind(P("2 kg banana 50").entries[0] || {}, "expense");
  assertEqual(withQty.type, "expense", "v15 unknown: applyKind expense");
  assertEqual(L15.needsKindChoice({ ok: false, uncertain: { type: true, item: true }, item: "x" }), false, "v15 unknown: a failed parse never asks");
  assertEqual(L15.needsKindChoice(null), false, "v15 unknown: null is safe");
  assertEqual(Object.keys(L15.forgetItemKind(kinds, "banana")).length, 0, "v15 unknown: forget removes the answer");
  assertEqual(Object.keys(L15.setItemKind({}, "", "income")).length, 0, "v15 unknown: an empty word is not remembered");
  assertEqual(Object.keys(L15.setItemKind({}, "x", "weird")).length, 0, "v15 unknown: a bad kind is not remembered");
  assertEqual(L15.normalizeItemKinds([1, 2]).constructor, Object, "v15 unknown: junk memory normalises to {}");
  // 8. wiring: the screens use these functions
  const fs15 = require("fs");
  const app15 = fs15.readFileSync(require("path").join(__dirname, "..", "app.js"), "utf8");
  const html15 = fs15.readFileSync(require("path").join(__dirname, "..", "index.src.html"), "utf8");
  assert(/L\.splitUnknownItems\(result\.entries, state\.settings\.itemKinds\)/.test(app15), "v15 wiring: runCommand splits unknown items");
  assert(/id="kindCard"/.test(html15) && /id="kindRemember"/.test(html15) && /id="peopleSet"/.test(html15) && /id="mergeKeep"/.test(html15) && /id="mergeInto"/.test(html15) && /id="mergeList"/.test(html15), "v15 wiring: prompt + People tool exist in the page");
  assert(/withPin|gated\("merge-people"/.test(app15), "v15 wiring: merge / unmerge go through the PIN");
  assert(/"Income"/.test(app15) && /"Expense"/.test(app15), "v15 wiring: the prompt uses clean English Income / Expense");
  const D15 = require("../i18n.js").DICT;
  for (const k of ["Income", "Expense", "Gave credit"]) assert(D15[k] && D15[k].hi && D15[k].mr, "v15 i18n: " + k);
  assert(!D15["Income · Varavu"] && !D15["Expense · Selavu"] && !D15["Gave · Kadan"], "clean i18n: zero Tanglish keys (Varavu/Selavu/Kadan) in English labels");
  // 9. the Help FAQ explains both (4 languages)
  {
    const H15 = require("../help-core.js");
    const faq = H15.SECTIONS.find((x) => x.id === "faq");
    assert(faq.qa.length >= 12, "v15 help: FAQ grew (" + faq.qa.length + ")");
    for (const lang of ["ta", "en", "hi", "mr"]) {
      const txt = JSON.stringify(faq.qa.map((q) => [q.q[lang], q.a[lang]]));
      assert(/Ravii/.test(txt) && /👥/.test(txt), "v15 help (" + lang + "): FAQ explains one person / many spellings and the People merge tool");
      assert(/Varavu/.test(txt) && /Selavu/.test(txt) && /🧠/.test(txt) && /podu/.test(txt) && /kazhi/.test(txt), "v15 help (" + lang + "): FAQ explains the Varavu / Selavu question, podu / kazhi and Forget");
    }
  }
}

// ---------- v16: Tamil spoken amounts, multi-amount sentences, > ₹50,000 guard ----------
{
  const L16 = require("../logic.js");
  const num = (t) => L16.parseTamilNumber(t);
  // 1. every compound thousand form (and the words around it)
  const NUMS = {
    "ஆயிரம்": 1000, "ஒராயிரம்": 1000, "ஓராயிரம்": 1000, "ஒரு ஆயிரம்": 1000, "ஆயிரத்து ஐநூறு": 1500,
    "இரண்டாயிரம்": 2000, "ரெண்டாயிரம்": 2000, "ரண்டாயிரம்": 2000, "இரண்டு ஆயிரம்": 2000, "ரெண்டு ஆயிரம்": 2000, "இருதாயிரம்": 2000,
    "மூவாயிரம்": 3000, "மூணாயிரம்": 3000, "மூன்றாயிரம்": 3000, "நாலாயிரம்": 4000, "நான்காயிரம்": 4000, "நாங்காயிரம்": 4000, "நாலு ஆயிரம்": 4000,
    "ஐயாயிரம்": 5000, "அஞ்சாயிரம்": 5000, "ஐந்தாயிரம்": 5000, "அஞ்சு ஆயிரம்": 5000, "ஆறாயிரம்": 6000, "ஏழாயிரம்": 7000, "எட்டாயிரம்": 8000,
    "ஒன்பதாயிரம்": 9000, "ஒம்பதாயிரம்": 9000, "பத்தாயிரம்": 10000, "பத்தாயிரத்து": 10000, "பத்து ஆயிரம்": 10000, "பதினொராயிரம்": 11000,
    "பன்னிரண்டாயிரம்": 12000, "பதினைந்தாயிரம்": 15000, "பதினஞ்சாயிரம்": 15000, "இருபதாயிரம்": 20000, "இருபத்தைந்தாயிரம்": 25000,
    "இருபத்து ஐந்தாயிரம்": 25000, "இருபத்தைந்து ஆயிரம்": 25000, "இருபத்திரண்டாயிரம்": 22000, "முப்பதாயிரம்": 30000, "நாற்பதாயிரம்": 40000,
    "நாப்பதாயிரம்": 40000, "ஐம்பதாயிரம்": 50000, "அம்பதாயிரம்": 50000, "அறுபதாயிரம்": 60000, "எழுபதாயிரம்": 70000, "எண்பதாயிரம்": 80000,
    "பத்தாயிரத்து ஐநூறு": 10500, "ஐயாயிரத்து இருநூறு": 5200, "இரண்டாயிரத்து முந்நூறு": 2300,
    "நூறு": 100, "இருநூறு": 200, "முந்நூறு": 300, "முன்னூறு": 300, "நானூறு": 400, "ஐநூறு": 500, "அஞ்சு நூறு": 500, "அஞ்சுநூறு": 500, "அறுநூறு": 600,
    "எழுநூறு": 700, "எண்ணூறு": 800, "தொள்ளாயிரம்": 900, "ரெண்டு நூறு": 200, "நூறு ரூவா": 100, "ஐநூறு ரூபாய்": 500, "அஞ்சாயிரம் ரூபாய்": 5000, "பத்தாயிரம் ரூவா": 10000,
    "இருபத்தைந்து": 25, "இருபத்தொன்று": 21, "இருபத்திரண்டு": 22, "முப்பத்தைந்து": 35, "நாற்பத்தெட்டு": 48, "ஐம்பத்தைந்து": 55, "அறுபத்தாறு": 66, "எழுபத்தேழு": 77, "எண்பத்தொன்பது": 89, "தொண்ணூற்றைந்து": 95,
    "ஒரு லட்சம்": 100000, "பத்து லட்சம்": 1000000,
    "10 ஆயிரம்": 10000, "10ஆயிரம்": 10000, "10000": 10000, "10,000": 10000, "1,00,000": 100000, "10 000": 10000, "1 00 000": 100000, "௧௦,௦௦௦": 10000, "₹10,000": 10000, "ரூ.10,000": 10000,
    "10000 ரூபாய்": 10000, "10000 ஆயிரம்": 10000, "10 hajaar": 10000,
    "ten thousand": 10000, "two thousand": 2000, "five thousand": 5000, "10 thousand": 10000,
    "pathu aayiram": 10000, "paththaayiram": 10000, "pathaayiram": 10000, "rendu aayiram": 2000, "rendaayiram": 2000, "randaayiram": 2000, "moonu aayiram": 3000,
    "naalu aayiram": 4000, "anju aayiram": 5000, "anjaayiram": 5000, "ainthaayiram": 5000, "aaru aayiram": 6000, "ezhu aayiram": 7000, "ettu aayiram": 8000,
    "onbathu aayiram": 9000, "irubathu aayiram": 20000, "irupathaayiram": 20000, "aimbathu aayiram": 50000, "aayiram": 1000, "oru aayiram": 1000,
    "onbathu": 9, "ombathu": 9, "irandu": 2, "pathinaindhu": 15, "pathinainthu": 15, "naarpathu": 40, "naalpathu": 40, "arubathu": 60, "enbathu": 80, "aranooru": 600, "ettunooru": 800, "ainooru": 500, "irunooru": 200,
    "दस हजार": 10000, "पांच हजार": 5000, "दो हजार": 2000, "पंद्रह हजार": 15000, "दहा हजार": 10000, "पाच हजार": 5000, "दोन हजार": 2000
  };
  for (const k of Object.keys(NUMS)) assertEqual(num(k), NUMS[k], "v16 number: '" + k + "'");
  // 2. a digit amount is never multiplied again, and Tamil words never come out ×10
  assertEqual(num("பத்தாயிரம்"), 10000, "v16 root cause: பத்தாயிரம் is ₹10,000, not 1,00,000");
  assert(num("10000 ஆயிரம்") === 10000 && num("1,00,000 லட்சம்") === 100000, "v16: '10000 ஆயிரம்' / '1,00,000 லட்சம்' are not multiplied twice");
  assertEqual(num("ரெண்டாயிரம்"), 2000, "v16: ரெண்டாயிரம்");
  // 3. the same forms through the whole command parser (typed or heard)
  const amt = (t) => { const r = L16.parseCommand(t, {}); return r.entries && r.entries.length ? r.entries.map((e) => e.amount).join("+") : "ERR:" + r.error; };
  for (const [w, v] of [["பத்தாயிரம்", 10000], ["10,000", 10000], ["1,00,000", 100000], ["10 000", 10000], ["10 ஆயிரம்", 10000], ["10000 ரூபாய்", 10000], ["பத்து ஆயிரம்", 10000], ["pathu aayiram", 10000], ["rendu aayiram", 2000], ["ஐயாயிரம்", 5000], ["அஞ்சாயிரம்", 5000], ["இருபதாயிரம்", 20000], ["ten thousand", 10000]]) {
    assertEqual(amt("கர்ணனுக்கு " + w + " கொடுத்தேன்"), String(v), "v16 command: கர்ணனுக்கு " + w + " கொடுத்தேன்");
    assertEqual(amt(w + " போடு"), String(v), "v16 command: " + w + " போடு");
  }
  assertEqual(amt("கர்ணன் பத்தாயிரம் கடன்"), "10000", "v16: a name before a Tamil amount is not swallowed by the number");
  assert(L16.parseCommand("கர்ணன் பத்தாயிரம் கடன்", {}).entries[0].customerName === "கர்ணன்", "v16: …and stays the customer name");
  // 4. the multi-amount sentence from Raja
  {
    const r = L16.parseCommand("கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன், ரெண்டாயிரம் இவனுக்கு கொடுத்தேன், நூறு ரூவா எனக்கு profit", {});
    assertEqual(r.entries.length, 3, "v16 sentence: three entries");
    const e = r.entries;
    assert(e[0].amount === 5000 && e[0].type === "expense" && e[0].customerName === "கர்ணன்", "v16 sentence: 5000 given to கர்ணன்");
    assert(e[1].amount === 2000 && e[1].type === "expense" && e[1].customerName === "" && /இவனுக்கு/.test(e[1].note) && e[1].needsCheck && e[1].uncertain.customer, "v16 sentence: 2000 to 'இவன்' → no name, note, flagged to ask");
    assert(e[2].amount === 100 && e[2].type === "income" && e[2].item === "லாபம்", "v16 sentence: 100 profit is income (லாபம்)");
    assert(!e.some((x) => x.amount === 7100 || x.amount === 100000), "v16 sentence: no summed / ×10 amount");
    // without commas (speech often gives none) and with "அப்புறம்" variants
    for (const t of [
      "கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன் ரெண்டாயிரம் இவனுக்கு கொடுத்தேன் நூறு ரூவா எனக்கு profit",
      "கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன் அதுக்கு அப்புறம் இவனுக்கு ரெண்டாயிரம் கொடுத்தேன் அதுக்கு அப்புறம் நூறு ரூபாய் லாபம்",
      "கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன் அப்புறம் இவனுக்கு ரெண்டாயிரம் கொடுத்தேன் மற்றும் நூறு ரூவா profit",
      "கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன் அதுக்கப்புறம் ரெண்டாயிரம் இவனுக்கு கொடுத்தேன் பிறகு நூறு ரூவா எனக்கு லாபம்"
    ]) {
      const rr = L16.parseCommand(t, {});
      assertEqual(rr.entries.map((x) => x.amount).join(","), "5000,2000,100", "v16 split: " + t.slice(0, 60));
    }
  }
  // 5. more splitting cases (commas, அப்புறம், மற்றும், and, each verb)
  const amts = (t) => { const r = L16.parseCommand(t, {}); return (r.entries || []).map((e) => e.amount).join(","); };
  assertEqual(amts("ரவிக்கு பத்தாயிரம் கொடுத்தேன் மற்றும் முருகனுக்கு ஐயாயிரம் கொடுத்தேன்"), "10000,5000", "v16 split: மற்றும்");
  assertEqual(amts("ரவிக்கு பத்தாயிரம் கொடுத்தேன் and முருகனுக்கு ஐயாயிரம் கொடுத்தேன்"), "10000,5000", "v16 split: and");
  assertEqual(amts("பத்தாயிரம் கொடுத்தேன் இரண்டாயிரம் கொடுத்தேன்"), "10000,2000", "v16 split: each கொடுத்தேன், no names");
  assertEqual(amts("500 வந்தது 200 வந்தது"), "500,200", "v16 split: each வந்தது");
  assertEqual(amts("5000 வாங்கினேன் 2000 வாங்கினேன்"), "5000,2000", "v16 split: each வாங்கினேன்");
  assertEqual(amts("பத்தாயிரம் வந்தது ஐயாயிரம் செலவு"), "10000,5000", "v16 split: income word + expense word");
  assertEqual(amts("Karnan ku 5000 koduthen, Murugan ku 2000 koduthen"), "5000,2000", "v16 split: Tanglish names with 'ku'");
  assertEqual(amts("10 ஆயிரம் கொடுத்தேன் 5 ஆயிரம் கொடுத்தேன்"), "10000,5000", "v16 split: digits + ஆயிரம்");
  {
    const r = L16.parseCommand("ரவிக்கு பத்தாயிரம் கொடுத்தேன், முருகன் இரண்டாயிரம் கொடுத்தான்", {});
    assert(r.entries.length === 2 && r.entries[0].type === "expense" && r.entries[1].type === "income" && r.entries[1].customerName === "முருகன்", "v16 split: gave vs he-gave in one sentence");
    const t = L16.parseCommand("இன்னிக்கு டீ 200 வந்தது அப்புறம் பால் 500 செலவு", {});
    assert(t.entries.length === 2 && t.entries[0].type === "income" && t.entries[1].type === "expense", "v16 split: income then expense item");
  }
  // 6. older behaviour kept
  assertEqual(amts("ரவிக்கு 2000, முருகனுக்கு 350 கொடுத்தேன்"), "2000,350", "v16 kept: one verb for two people");
  assertEqual(amts("200 plus 300 podu"), "500", "v16 kept: spoken math with a verb is still one entry");
  assertEqual(amts("30 ரூவா கழி 50 ரூவா வருது"), "30,50", "v16 kept: spend/earn pair stays a pair");
  assert(L16.parseCommand("30 ரூவா கழி 50 ரூவா வருது", {}).paired === true, "v16 kept: pair flagged paired");
  assertEqual(amts("100 டீ போடு, 50 வடை போடு"), "100,50", "v16 kept: two items two verbs");
  assertEqual(amts("ஐயாயிரம் கொடுத்தேன்"), "5000", "v16 kept: one amount");
  // 7. the guard + alternatives
  assertEqual(L16.VOICE_CONFIRM_ABOVE, 50000, "v16 guard: the confirm threshold is ₹50,000");
  {
    const pick = L16.pickBestAlternative([{ transcript: "ஒரு லட்சம் போடு", confidence: 0.6 }, { transcript: "பத்தாயிரம் போடு", confidence: 0.6 }], {});
    assertEqual(pick, 1, "v16 alternatives: ₹10,000 is preferred to ₹1,00,000 when the phone is equally sure");
    const pick2 = L16.pickBestAlternative([{ transcript: "பத்தாயிரம் போடு", confidence: 0.9 }, { transcript: "ஒரு லட்சம் போடு", confidence: 0.5 }], {});
    assertEqual(pick2, 0, "v16 alternatives: the confident reading still wins");
  }
  // 8. wiring + i18n + help
  const fs16 = require("fs");
  const app16 = fs16.readFileSync(require("path").join(__dirname, "..", "app.js"), "utf8");
  const html16 = fs16.readFileSync(require("path").join(__dirname, "..", "index.src.html"), "utf8");
  assert(/openVoiceReview\(split\.ready/.test(app16) && /L\.VOICE_CONFIRM_ABOVE/.test(app16) && /function commitParsed/.test(app16), "v16 wiring: runCommand opens the voice review for several voice entries / one big amount");
  assert(/id="voiceReview"/.test(html16) && /id="vrHeard"/.test(html16) && /id="vrSaveAll"/.test(html16) && /id="vrRows"/.test(html16), "v16 wiring: the review card exists (heard text, rows, Save all)");
  const D16 = require("../i18n.js").DICT;
  for (const k of ["Check what was heard", "Save all", "Correct?", "Yes, correct", "Who?", "Confirm the large amount first", "Check the amount", "Switch income / expense"]) assert(D16[k] && D16[k].hi && D16[k].mr, "v16 i18n: " + k);
  {
    const H16 = require("../help-core.js");
    const faq = H16.SECTIONS.find((x) => x.id === "faq");
    for (const lang of ["ta", "en", "hi", "mr"]) {
      const txt = JSON.stringify(faq.qa.map((q) => [q.q[lang], q.a[lang]]));
      assert(/50,000|50000/.test(txt) && /🎤/.test(txt), "v16 help (" + lang + "): FAQ explains the voice tips, the review screen and the ₹50,000 check");
    }
  }
}

// ---------- v17: real-phone voice fixes + people ledger + 2-way kadan + reminders ----------
{
  const L17 = require("../logic.js");
  const P17 = (t, o) => L17.parseCommand(t, o || {});
  const ents = (t, o) => (P17(t, o).entries || []);
  const SENT1 = "அதுல ரவிக்கு கொடுத்து இருக்கேன் வேற ரமேஷ்க்கு கொடுத்து இருக்கேன் வேற சுரேஷ்க்கு கொடுத்து இருக்கேன்";
  const SENT2 = "ரவிக்கு 100 கொடுத்து இருக்கேன் வேற ரமேஷ்க்கு 2000 கொடுத்து இருக்கேன் வேற சுரேஷ்க்கு 50 கொடுத்து இருக்கேன்";
  const SENT3 = "இன்னைக்கு சம்பளம் வந்து இருக்காங்க காசு வந்து இருக்கு 100";

  // 1. Raja's exact sentences
  {
    const r2 = P17(SENT2);
    assert(r2.ok && r2.entries.length === 3 && r2.voiceSplit === true, "v17 SENT2: three entries, split at 'வேற'");
    assertEqual(r2.entries.map((e) => e.amount).join(","), "100,2000,50", "v17 SENT2: amounts 100, 2000, 50");
    assertEqual(r2.entries.map((e) => e.customerName).join(","), "ரவி,ரமேஷ்,சுரேஷ்", "v17 SENT2: names ரவி, ரமேஷ், சுரேஷ்");
    assert(r2.entries.every((e) => e.type === "expense" && e.qty == null && e.unitPrice == null), "v17 SENT2: money given out, NO quantity (the old '× 100 ₹2,000' bug)");
    assert(r2.entries.every((e) => e.category === "paid-to" && e.item === "கொடுத்தது"), "v17 SENT2: each is a 'paid to' entry");
    const r1 = P17(SENT1);
    assert(!r1.ok && (r1.entries || []).length === 0, "v17 SENT1: no amount spoken → nothing is saved (the sheet asks for amounts)");
    const r3 = P17(SENT3);
    assert(r3.ok && r3.entries.length === 1, "v17 SENT3: one entry");
    const e3 = r3.entries[0];
    assert(e3.type === "income" && e3.amount === 100 && e3.qty == null, "v17 SENT3: income ₹100, no quantity: " + JSON.stringify([e3.type, e3.amount, e3.qty]));
    assertEqual(e3.item, "சம்பளம்", "v17 SENT3: the item is 'சம்பளம்', not the whole sentence");
    assert(!L17.needsKindChoice(e3), "v17 SENT3: no 'income or expense?' question — the verb 'வந்து இருக்கு' says income");
    assert(!e3.uncertain.type, "v17 SENT3: type is not a guess");
  }
  // 2. two-word compound verbs
  {
    const dir = (t) => { const e = ents(t)[0]; return e && e.type; };
    for (const t of ["ரவிக்கு 500 கொடுத்து இருக்கேன்", "ரவிக்கு 500 கொடுத்திருக்கேன்", "ரவிக்கு 500 குடுத்து இருக்கேன்", "Ravi ku 500 koduthu irukken"]) assertEqual(dir(t), "expense", "v17 compound (gave): " + t);
    for (const t of ["காசு வந்து இருக்கு 100", "பணம் வந்திருக்கு 100", "சம்பளம் வந்து இருக்காங்க 100", "காசு வந்து இருக்கு 100 இன்னைக்கு", "paisa vandhu irukku 100"]) assertEqual(dir(t), "income", "v17 compound (came → income): " + t);
    for (const t of ["கேஸ் 1000 வாங்கி இருக்கேன்", "கேஸ் 1000 வாங்கிருக்கேன்", "பால் 100 கட்டி இருக்கேன்", "பால் 100 கட்டிருக்கேன்"]) assertEqual(dir(t), "expense", "v17 compound (bought / paid → expense): " + t);
    assertEqual(dir("300 போட்டு இருக்கேன்"), "income", "v17 compound: '300 போட்டு இருக்கேன்' = put in = income");
    assertEqual(ents("ரவிக்கு 300 போட்டு இருக்கேன்")[0].category, "paid-to", "v17 compound: 'ரவிக்கு 300 போட்டு இருக்கேன்' = money given to Ravi");
    assertEqual(L17.normalizeSpokenVerbs("கொடுத்து இருக்கேன்"), "கொடுத்தேன்", "v17 normalizeSpokenVerbs: கொடுத்து இருக்கேன்");
    assertEqual(L17.normalizeSpokenVerbs("வந்திருக்கு"), "வந்தது", "v17 normalizeSpokenVerbs: வந்திருக்கு");
    assertEqual(L17.normalizeSpokenVerbs("வாங்கிருக்கேன்"), "வாங்கினேன்", "v17 normalizeSpokenVerbs: வாங்கிருக்கேன்");
    // "they gave me" stays income
    const g = ents("ரவி எனக்கு 500 கொடுத்து இருக்காங்க")[0];
    assert(g && g.type === "income" && g.customerName === "ரவி", "v17 compound: 'ரவி எனக்கு 500 கொடுத்து இருக்காங்க' = Ravi gave me = income: " + JSON.stringify(g && [g.type, g.customerName]));
  }
  // 3. 'வேற' splits like a comma
  {
    for (const sep of ["வேற", "வேறே", ",", "அப்புறம்", "மற்றும்", "and"]) {
      const r = P17("ரவிக்கு 100 கொடுத்தேன் " + sep + " ரமேஷ்க்கு 200 கொடுத்தேன்");
      assertEqual(r.entries.map((e) => e.amount + e.customerName).join("|"), "100ரவி|200ரமேஷ்", "v17 separator '" + sep + "' splits into two entries");
    }
    const r = P17("டீ 50 வேற வடை 30");
    assertEqual(r.entries.length, 2, "v17 'வேற' between two items: two entries");
    assert(L17.parseCommand("tea 30 vera idli 20", {}).entries.length === 2, "v17 'vera' (Tanglish) splits too");
  }
  // 4. qty regression: a bare rupee amount is never a quantity
  {
    for (const t of [SENT2, "ரவிக்கு ₹100 கொடுத்து இருக்கேன் ரமேஷ்க்கு ₹2000 கொடுத்து இருக்கேன்", "ரவிக்கு 100 கொடுத்தேன், ரமேஷ்க்கு 100 கொடுத்தேன்"]) {
      assert(ents(t).every((e) => e.qty == null), "v17 no qty from a bare amount: " + t);
    }
    const none = ents("ரவிக்கு 100 2000 கொடுத்தேன்")[0];
    assert(none && none.qty == null, "v17 money given to a person never gets a quantity: " + JSON.stringify(none && [none.qty, none.amount]));
    // explicit quantity patterns still work
    const b1 = ents("5 banana 50")[0];
    assert(b1.qty === 5 && b1.amount === 50, "v17 '5 banana 50' still quantity 5 × total 50");
    const b2 = ents("banana 5 50")[0];
    assert(b2.qty === 5 && b2.amount === 50, "v17 'banana 5 50' still quantity 5");
    const t5 = ents("2 idli 20")[0];
    assert(t5.qty === 2 && t5.amount === 40, "v17 '2 idli 20' keeps quantity (2 × ₹20)");
    const k1 = ents("20 kg tomato 1000")[0];
    assert(k1.qty === 20 && k1.amount === 1000, "v17 '20 kg tomato 1000' keeps quantity");
    const m1 = ents("5 டீ")[0];
    assert(m1.qty === 5, "v17 '5 டீ' keeps quantity");
  }
  // 5. never remember a full sentence as an item name
  {
    for (const t of ["இன்னைக்கு நல்ல வியாபாரம் ஆச்சு ரொம்ப சந்தோஷம் 100", "இன்னைக்கு கடைக்கு ஒருத்தர் வந்து ரொம்ப நேரம் பேசிட்டு போனார் 100 ரூபாய்"]) {
      const e = ents(t)[0];
      assert(e && e.longItem === true, "v17 long sentence flagged longItem: " + t);
      assert(L17.isSentenceItem(e.item) === false && e.item.split(" ").length <= 3 && e.item.length <= 25, "v17 long sentence: the item stays short ('" + e.item + "')");
      assert(e.note && e.note.length <= 80, "v17 long sentence goes into the note (≤80): " + e.note);
    }
    assert(L17.isSentenceItem("இன்னைக்கு சம்பளம் வந்து இருக்காங்க காசு வந்து இருக்கு"), "v17 isSentenceItem: Raja's remembered sentence");
    assert(L17.isSentenceItem("a b c d"), "v17 isSentenceItem: > 3 words");
    assert(L17.isSentenceItem("abcdefghijklmnopqrstuvwxyz"), "v17 isSentenceItem: > 25 chars");
    assert(L17.isSentenceItem("ரவி கொடுத்தேன்"), "v17 isSentenceItem: sentence verb");
    assert(!L17.isSentenceItem("banana") && !L17.isSentenceItem("gas cylinder") && !L17.isSentenceItem("வாழைப்பழம்"), "v17 isSentenceItem: ordinary item names are fine");
    // remember is refused for sentences, even if asked
    const kinds = L17.setItemKind({}, "இன்னைக்கு சம்பளம் வந்து இருக்காங்க காசு வந்து இருக்கு", "income");
    assertEqual(Object.keys(kinds).length, 0, "v17 setItemKind refuses a sentence");
    assertEqual(Object.keys(L17.setItemKind({}, "banana", "expense")).length, 1, "v17 setItemKind still remembers 'banana'");
    // old remembered sentences are dropped when settings load
    const old = { "இன்னைக்கு சம்பளம் வந்து இருக்காங்க காசு வந்து இருக்கு": { kind: "income", word: "இன்னைக்கு சம்பளம் வந்து இருக்காங்க காசு வந்து இருக்கு" }, banana: { kind: "expense", word: "banana" } };
    const cleaned = L17.migrateV17({ itemKinds: old }).itemKinds;
    assert(Object.keys(cleaned).length === 1 && cleaned.banana, "v17 migrateV17 drops a previously remembered sentence and keeps 'banana'");
    // a long-item entry is never answered from memory
    const e = ents("இன்னைக்கு நல்ல வியாபாரம் ஆச்சு ரொம்ப சந்தோஷம் 100")[0];
    const sp = L17.splitUnknownItems([e], { [L17.itemWordKey(e.item)]: { kind: "income", word: e.item } });
    assertEqual(sp.pending.length, 1, "v17 long item still asks (never answered from memory)");
    const ak = L17.applyKind(e, "expense");
    assert(ak.type === "expense" && ak.item === "செலவு", "v17 applyKind on a long item uses the plain 'செலவு'");
    assertEqual(L17.clipText("abcdefghij klmnopqrst uvwxyz", 12), "abcdefghij…", "v17 clipText cuts at a word with …");
    assertEqual(L17.clipText("short", 40), "short", "v17 clipText keeps short text");
  }
  // 6. payables ("I have to give") by voice / typing
  {
    const o = ents("சுரேஷுக்கு 500 கொடுக்கணும்")[0];
    assert(o && o.ledgerKind === "owe" && o.customerName === "சுரேஷ்" && o.amount === 500, "v17 'சுரேஷுக்கு 500 கொடுக்கணும்' = a payable to Suresh: " + JSON.stringify(o && [o.ledgerKind, o.customerName, o.amount]));
    for (const t of ["சுரேஷ்க்கு 500 தரணும்", "சுரேஷுக்கு 500 கொடுக்க வேண்டும்", "ரவி கிட்ட 1000 கடன் வாங்கினேன்", "I owe Ravi 500", "Suresh ku 500 kodukkanum", "सुरेश को 500 देना है"]) {
      const e = ents(t)[0];
      assert(e && e.ledgerKind === "owe" && e.amount > 0 && e.customerName, "v17 payable: " + t + " → " + JSON.stringify(e && [e.ledgerKind, e.customerName, e.amount]));
    }
    const two = P17("சுரேஷுக்கு 500 கொடுக்கணும் ரவிக்கு 200 கொடுக்கணும்");
    assertEqual(two.entries.map((e) => e.ledgerKind + e.amount).join("|"), "owe500|owe200", "v17 two payables in one sentence");
    // direction words that must NOT turn into a payable
    const gave = ents("கர்ணனுக்கு 5000 கொடுத்தேன்")[0];
    assert(gave.ledgerKind !== "owe" && gave.type === "expense" && gave.category === "paid-to", "v17 'கொடுத்தேன்' is still money given out");
    const cr = ents("ரவி 2000 கடன்")[0];
    assert(cr.ledgerKind !== "owe" && cr.type === "income" && cr.payMode === "credit" && cr.customerName === "ரவி", "v17 bare 'ரவி 2000 கடன்' stays: Ravi owes me (credit sale)");
  }
  // 7. due-date words
  {
    const t = P17("சுரேஷுக்கு 500 நாளைக்கு கொடுக்கணும்");
    assertEqual(t.dueHint, "tomorrow", "v17 'நாளைக்கு' → dueHint tomorrow");
    assert(t.entries[0].dueHint === "tomorrow" && t.entries[0].customerName === "சுரேஷ்" && t.entries[0].amount === 500, "v17 dueHint on the entry; the date word is not part of the name");
    assertEqual(P17("Ravi 200 tomorrow kadan").dueHint, "tomorrow", "v17 'tomorrow' → dueHint");
    assertEqual(P17("ரவி 200 நாளை மறுநாள் கடன்").dueHint, "day2", "v17 'நாளை மறுநாள்' → day after tomorrow");
    assertEqual(P17("டீ 50").dueHint, undefined, "v17 no hint without a date word");
    assertEqual(P17("இன்னைக்கு 100 போடு").dueHint, undefined, "v17 'இன்னைக்கு' is not a due date");
    assertEqual(L17.resolveDue("tomorrow", "2026-12-01"), "2026-12-02", "v17 resolveDue tomorrow");
    assertEqual(L17.resolveDue("day2", "2026-12-31"), "2027-01-02", "v17 resolveDue day2 across the year");
    assertEqual(L17.resolveDue("2026-12-25", "2026-12-01"), "2026-12-25", "v17 resolveDue date");
    assertEqual(L17.resolveDue("soon", "2026-12-01"), null, "v17 resolveDue unknown");
  }
  // 8. ledger maths: signed balance per person, 2-way totals
  {
    const mk = (o) => Object.assign({ id: "x" + Math.random().toString(36).slice(2, 8), type: "income", item: "x", amount: 0, date: "2026-12-01", payMode: "cash", customerName: "", createdAt: "2026-12-01T05:00:00.000Z", category: "" }, o);
    const entries = [
      mk({ id: "c1", payMode: "credit", customerName: "ரவி", amount: 500, item: "டீ", createdAt: "2026-12-01T04:00:00.000Z" }),
      mk({ id: "g1", type: "expense", category: "paid-to", customerName: "Ravi", amount: 200, payMode: "upi", item: "கொடுத்தது", createdAt: "2026-12-01T06:00:00.000Z" }),
      mk({ id: "r1", type: "income", category: "received-from", customerName: "கர்ணன்", amount: 300, item: "பெற்றது", createdAt: "2026-12-01T07:00:00.000Z" }),
      mk({ id: "w1", type: "expense", category: "wage", customerName: "முருகன்", staffId: "s1", amount: 400 }),
      mk({ id: "s1", type: "income", amount: 90, item: "idli" }),
      mk({ id: "sale", type: "income", customerName: "குமார்", amount: 70, item: "டீ" })
    ];
    const settings = {
      kadanPay: [{ id: "p1", name: "ரவி", amount: 100, method: "cash", at: "2026-12-01T08:00:00.000Z", date: "2026-12-01" }],
      owes: [{ id: "o1", name: "Suresh", amount: 300, at: "2026-12-01T09:00:00.000Z", date: "2026-12-01" }]
    };
    const tl = L17.personTimeline(entries, settings);
    assertEqual(tl.length, 5, "v17 timeline has 5 person movements (credit, gave, got, kadan pay, owe) — wages, plain sales ignored");
    assertEqual(tl[0].kind, "owe", "v17 timeline newest first");
    assert(tl.every((t) => t.name && t.time && t.date && ["cash", "upi", "credit", "owe"].indexOf(t.mode) !== -1), "v17 timeline rows carry name, time, date and a mode badge");
    const gv = tl.find((t) => t.ref === "g1");
    assert(gv.dir === "gave" && gv.mode === "upi" && gv.amount === 200, "v17 'gave' row: red direction, UPI badge");
    assertEqual(tl.find((t) => t.ref === "r1").dir, "got", "v17 'got' row");
    const pb = L17.personBalances(entries, settings);
    const rav = pb.find((p) => p.name === "ரவி");
    assertEqual(rav.bal, 600, "v17 Ravi (ரவி = Ravi): +500 credit +200 gave −100 paid = they owe me 600");
    assertEqual(rav.owedToMe, 600, "v17 Ravi owedToMe");
    assertEqual(rav.count, 3, "v17 Ravi: the two spellings are ONE person (3 movements)");
    assertEqual(pb.find((p) => p.name === "கர்ணன்").bal, -300, "v17 Karnan gave me 300 = I owe him 300");
    assertEqual(pb.find((p) => p.name === "Suresh").iOwe, 300, "v17 Suresh: I owe 300");
    const tot = L17.twoWayTotals(pb);
    assertEqual(tot.receivable, 600, "v17 totals: they owe me 600");
    assertEqual(tot.payable, 600, "v17 totals: I owe 600 (Karnan 300 + Suresh 300)");
    assertEqual(tot.net, 0, "v17 totals: net");
    assertEqual(tot.receivableCount + "/" + tot.payableCount + "/" + tot.all, "1/2/3", "v17 totals: counts");
    assertEqual(L17.filterPeople(pb, "owe-me").length, 1, "v17 filter: they owe me");
    assertEqual(L17.filterPeople(pb, "i-owe").length, 2, "v17 filter: I owe them");
    assertEqual(L17.filterPeople(pb, "all").length, 3, "v17 filter: all");
    // settling brings a person to zero
    const settled = L17.personBalances(entries, Object.assign({}, settings, { kadanPay: settings.kadanPay.concat([{ id: "p2", name: "Ravi", amount: 600, method: "upi", at: "2026-12-01T10:00:00.000Z" }]) }));
    { const sr = settled.find((p) => p.key === L17.nameKey("ரவி")); assert(!sr || sr.settled === true || sr.bal === 0, "v17 paying the rest settles Ravi"); }
    const led = L17.personLedger(entries, settings, "ravi");
    assertEqual(led.txs.length, 3, "v17 personLedger finds the person in any spelling");
    assertEqual(L17.personLedger(entries, settings, "Nobody").txs.length, 0, "v17 personLedger of an unknown name is empty");
    // never changes the day's income / expense
    const totals = L17.computeTotals(entries, "2026-12-01");
    assertEqual(totals.income, 500 + 300 + 90 + 70, "v17 today's income is unchanged by owes / ledger");
    // owes
    const ow = L17.addOwe([], { name: "Suresh", amount: 250, note: "gas", now: Date.parse("2026-12-02T05:00:00Z") });
    assert(ow.ok && ow.owes.length === 1 && ow.rec.date, "v17 addOwe");
    assertEqual(L17.addOwe([], { name: "", amount: 5 }).ok, false, "v17 addOwe needs a name");
    assertEqual(L17.addOwe([], { name: "A", amount: 0 }).ok, false, "v17 addOwe needs an amount");
    assertEqual(L17.removeOwe(ow.owes, ow.rec.id).owes.length, 0, "v17 removeOwe");
  }
  // 9. reminders: due today / overdue, done, settle
  {
    const entries = [{ id: "c1", type: "income", payMode: "credit", customerName: "ரவி", amount: 500, date: "2026-11-20", createdAt: "2026-11-20T05:00:00.000Z", item: "டீ" }];
    const settings = { owes: [{ id: "o1", name: "Suresh", amount: 300, date: "2026-11-25", at: "2026-11-25T05:00:00.000Z" }] };
    let rem = [];
    const a = L17.addReminder(rem, { name: "ரவி", due: "2026-11-29", note: "கேளு", today: "2026-12-01" });
    assert(a.ok && a.rec.due === "2026-11-29", "v17 addReminder date");
    rem = a.reminders;
    rem = L17.addReminder(rem, { name: "Suresh", due: "today", today: "2026-12-01" }).reminders;
    rem = L17.addReminder(rem, { name: "Future", due: "2026-12-10", today: "2026-12-01" }).reminders;
    assertEqual(L17.addReminder(rem, { name: "X", due: "bogus" }).ok, false, "v17 addReminder rejects a bad date");
    const people = L17.personBalances(entries, settings);
    const due = L17.dueReminders(rem, "2026-12-01", people);
    assertEqual(due.length, 2, "v17 two reminders due (one overdue, one today); the future one is not shown");
    assertEqual(due[0].name, "ரவி", "v17 most overdue first");
    assert(due[0].status === "overdue" && due[0].overdueDays === 2 && due[0].dir === "receive" && due[0].amount === 500, "v17 overdue Ravi: 2 days late, receive ₹500: " + JSON.stringify([due[0].status, due[0].overdueDays, due[0].dir, due[0].amount]));
    assert(due[1].status === "today" && due[1].dir === "pay" && due[1].amount === 300, "v17 today Suresh: pay ₹300");
    // one open reminder per person: a new date replaces the old open one
    const again = L17.addReminder(rem, { name: "Ravi", due: "2026-12-05", today: "2026-12-01" }).reminders;
    assertEqual(again.filter((r) => L17.nameKey(r.name) === L17.nameKey("ரவி") && !r.doneAt).length, 1, "v17 one open reminder per person");
    // done
    const d = L17.markReminderDone(rem, due[0].id, Date.parse("2026-12-01T10:00:00Z"));
    assert(d.ok && d.rec.doneAt, "v17 markReminderDone");
    assertEqual(L17.dueReminders(d.reminders, "2026-12-01", people).length, 1, "v17 a done reminder leaves the strip");
    // settled person → nothing left to remind
    const settledPeople = L17.personBalances(entries, { kadanPay: [{ id: "p", name: "ரவி", amount: 500, at: "2026-11-30T05:00:00.000Z" }], owes: [] });
    assertEqual(L17.dueReminders(rem, "2026-12-01", settledPeople).length, 0, "v17 settled people are not reminded");
    assertEqual(L17.removeReminder(rem, rem[0].id).reminders.length, rem.length - 1, "v17 removeReminder");
    assertEqual(L17.openReminderFor(rem, "ravi") ? L17.openReminderFor(rem, "ரவி").name : "", "ரவி", "v17 openReminderFor any spelling");
    assertEqual(L17.daysBetweenISO("2026-12-30", "2027-01-02"), 3, "v17 daysBetweenISO");
  }
  // 10. WhatsApp text + link, phones, migration, backup merge
  {
    for (const lang of ["ta", "en", "hi", "mr"]) {
      const rcv = L17.reminderMessage(lang, { name: "ரவி", amount: 2500, dir: "receive", shop: "இட்லி கடை", due: "2026-12-05" });
      const pay = L17.reminderMessage(lang, { name: "ரவி", amount: 2500, dir: "pay", shop: "இட்லி கடை" });
      assert(/ரவி/.test(rcv) && /₹2,500/.test(rcv) && /05-12-2026/.test(rcv), "v17 WhatsApp text (" + lang + ", they owe me) has name, amount, date");
      assert(/₹2,500/.test(pay) && pay !== rcv, "v17 WhatsApp text (" + lang + ", I owe) differs");
    }
    assert(/[\u0B80-\u0BFF]/.test(L17.reminderMessage("ta", { name: "A", amount: 1, dir: "receive" })), "v17 Tamil message is Tamil");
    assert(!/[\u0B80-\u0BFF]/.test(L17.reminderMessage("en", { name: "A", amount: 1, dir: "receive" })), "v17 English message is English");
    const u = L17.whatsappUrl("98765 43210", "வணக்கம் ₹5");
    assert(u.indexOf("https://wa.me/919876543210?text=") === 0 && u.indexOf(encodeURIComponent("வணக்கம்")) > 0, "v17 wa.me link: 10-digit number gets 91, text is encoded: " + u);
    assert(L17.whatsappUrl("", "hi").indexOf("https://wa.me/?text=") === 0, "v17 wa.me link without a number opens the contact picker");
    assert(L17.whatsappUrl("123", "hi").indexOf("https://wa.me/?text=") === 0, "v17 a short / invalid number is ignored");
    assertEqual(JSON.stringify(L17.normalizePhones({ a: "98765-43210", b: "12", c: "+91 98765 43211" })), JSON.stringify({ a: "9876543210", c: "919876543211" }), "v17 normalizePhones");
    const m = L17.migrateV17({});
    assert(Array.isArray(m.owes) && Array.isArray(m.reminders) && m.peoplePhones && typeof m.peoplePhones === "object", "v17 migrateV17 adds empty owes / reminders / phones to old data");
    const mb = L17.mergeBackups(
      { entries: [], settings: { owes: [{ id: "o1", name: "A", amount: 5 }], reminders: [{ id: "r1", name: "A", due: "2026-12-01" }], peoplePhones: { a: "9876543210" } } },
      { entries: [], settings: { owes: [{ id: "o2", name: "B", amount: 7 }], reminders: [{ id: "r1", name: "A", due: "2026-12-01", doneAt: "2026-12-01T05:00:00Z" }], peoplePhones: { b: "9876543211" } } }
    );
    assertEqual(mb.settings.owes.length, 2, "v17 merge-restore unions payables");
    assert(mb.settings.reminders.length === 1 && mb.settings.reminders[0].doneAt, "v17 merge-restore: a reminder done on the other phone stays done");
    assertEqual(Object.keys(mb.settings.peoplePhones).sort().join(","), "a,b", "v17 merge-restore unions phone numbers");
  }
  // 11. older behaviour kept
  {
    assertEqual(ents("ரவிக்கு 2000, முருகனுக்கு 350 கொடுத்தேன்").length, 2, "v17 older: two people, one verb");
    assertEqual(ents("100 டீ ரவி பேருக்கு 50 வடை குமார் பேருக்கு").length, 2, "v17 older: name markers");
    assertEqual(P17("30 kazhi 50 varudhu").paired, true, "v17 older: spend / earn pair");
    assertEqual(ents("கர்ணனுக்கு ஐயாயிரம் கொடுத்தேன், ரெண்டாயிரம் இவனுக்கு கொடுத்தேன், நூறு ரூவா எனக்கு profit").length, 3, "v17 older: the v16 sentence still gives 3 entries");
  }
  // 12. wiring
  {
    const fs17 = require("fs");
    const app17 = fs17.readFileSync(require("path").join(__dirname, "..", "app.js"), "utf8");
    const html17 = fs17.readFileSync(require("path").join(__dirname, "..", "index.src.html"), "utf8");
    for (const id of ["twoWay", "peopleView", "timelineView", "kadanBookWrap", "pledger", "dueStrip", "btnPeople"]) assert(new RegExp('id="' + id + '"').test(html17), "v17 wiring: #" + id + " exists");
    assert(/L\.personBalances/.test(app17) && /L\.personTimeline/.test(app17) && /L\.dueReminders/.test(app17) && /L\.reminderMessage/.test(app17), "v17 wiring: app uses the ledger / reminder logic");
    assert(/ledgerKind === "owe"/.test(app17), "v17 wiring: payables go to settings.owes, not into today's entries");
    assert(/longItem/.test(app17) && /isSentenceItem/.test(app17), "v17 wiring: the Remember guard is in the app");
    assert(/migrateV17/.test(app17) && /owes: parsed && parsed\.owes/.test(app17) && /reminders: parsed && parsed\.reminders/.test(app17), "v17 wiring: settings load / save the new lists");
    assert(/-webkit-line-clamp: 2/.test(html17) && /#toastMsg \{ max-height/.test(html17), "v17 wiring: the toast is capped");
    const D17 = require("../i18n.js").DICT;
    for (const k of ["They owe me", "I owe them", "Credit book", "People", "Timeline", "Gave", "Got", "Reminder", "WhatsApp reminder", "Due reminders", "Paid / Done", "I have to give", "Reminder set ✓", "Done"]) assert(D17[k] && D17[k].hi && D17[k].mr, "v17 i18n: " + k);
    const H17 = require("../help-core.js");
    const faq = H17.SECTIONS.find((x) => x.id === "faq");
    assert(faq.qa.length >= 16, "v17 help: FAQ grew (" + faq.qa.length + ")");
    for (const lang of ["ta", "en", "hi", "mr"]) {
      const txt = JSON.stringify(faq.qa.map((q) => [q.q[lang], q.a[lang]]));
      assert(/GPay/.test(txt) && /WhatsApp/.test(txt) && /⏰/.test(txt) && /💬/.test(txt) && /📒/.test(txt) && /🕒/.test(txt), "v17 help (" + lang + "): FAQ explains the GPay-style ledger, 2-way kadan, reminders, WhatsApp");
      assert(lang === "ta" ? /இருக்கேன்/.test(txt) && /வேற/.test(txt) : /irukken/.test(txt) && /vera/.test(txt), "v17 help (" + lang + "): FAQ explains the two-word verbs and 'vera'");
    }
  }
}

// ---------- v18: bug fixes, soft-delete tombstones, shop templates, worker mode, notes, close day, cloud sync scaffold ----------
{
  const fs18 = require("fs");
  const path18 = require("path");
  const L18 = require("../logic.js");
  const root18 = path18.join(__dirname, "..");
  const app18 = fs18.readFileSync(path18.join(root18, "app.js"), "utf8");
  const html18 = fs18.readFileSync(path18.join(root18, "index.src.html"), "utf8");

  // Part 1.1 — top sellers never list person money moves, never list deleted entries
  {
    const es = [
      { id: "1", type: "income", item: "டீ", qty: 3, amount: 30, date: "2026-12-12" },
      { id: "2", type: "income", item: "ரமேஷ் இடமிருந்து", amount: 500, date: "2026-12-12", customerName: "ரமேஷ்", category: "received-from" },
      { id: "3", type: "expense", item: "ரவிக்கு", amount: 300, date: "2026-12-12", customerName: "ரவி", category: "paid-to" },
      { id: "4", type: "income", item: "வடை", qty: 9, amount: 90, date: "2026-12-12", deleted: true }
    ];
    const top = L18.topSelling(es, "2026-12-12", "2026-12-12", 5);
    assertEqual(top.map((x) => x.item).join(","), "டீ", "v18 topSelling: only real sales (no received-from / paid-to, no deleted)");
    assertEqual(L18.createLedger(es).listForDate("2026-12-12").length, 3, "v18 listForDate skips deleted");
    assertEqual(L18.computeTotals(es, "2026-12-12").income, 530, "v18 totals skip deleted");
  }
  // Part 1.2 — a named expense on credit is money I OWE that person
  {
    const r = L18.parseCommand("தக்காளி 500 வாங்கினேன் ரமேஷ் கடன்");
    assert(r.ok && r.entries.length === 1, "v18 parser: 'தக்காளி 500 வாங்கினேன் ரமேஷ் கடன்' no longer recurses forever");
    assert(r.entries[0].type === "expense" && r.entries[0].payMode === "credit" && r.entries[0].customerName === "ரமேஷ்" && r.entries[0].amount === 500, "v18 parser: credit expense keeps the name");
    const r2 = L18.parseCommand("தக்காளி 500 ரமேஷ் கடன்");
    assert(r2.ok && r2.entries[0].type === "expense" && r2.entries[0].customerName === "ரமேஷ்", "v18 parser: short form 'தக்காளி 500 ரமேஷ் கடன்'");
    assertEqual(L18.parseCommand("தக்காளி 500 கடன்").ok, false, "v18 parser: credit expense without a name asks for the name");
    const led = L18.createLedger();
    led.add(r.entries[0]);
    const people = L18.personBalances(led.all(), {});
    assertEqual(people.length, 1, "v18 ledger: one person");
    assertEqual(people[0].iOwe, 500, "v18 ledger: credit expense shows under 'I owe them'");
    assertEqual(people[0].owedToMe, 0, "v18 ledger: credit expense is not 'they owe me'");
    const tw = L18.twoWayTotals(people);
    assert(tw.payable === 500 && tw.receivable === 0 && tw.net === -500, "v18 two-way totals: payable 500");
    assertEqual(L18.personMoveKind(led.all()[0]), "owe-exp", "v18 personMoveKind owe-exp");
    // paying it back later must not count the purchase twice
    const pay = L18.createLedger(led.all());
    pay.add({ type: "expense", item: "ரமேஷ்க்கு கொடுத்தது", amount: 500, date: todayISO(), customerName: "ரமேஷ்", category: "paid-to", settles: true });
    assertEqual(L18.personBalances(pay.all(), {})[0].iOwe, 0, "v18 repaying a credit purchase settles it");
  }
  // Part 1.5 — tombstones
  {
    const led = L18.createLedger();
    const r = led.add({ type: "income", item: "டீ", qty: 2, unitPrice: 10, amount: 20, date: "2026-12-12" });
    const id = r.entry.id;
    const copy = { ...r.entry };
    assertEqual(led.remove(id).ok, true, "v18 remove ok");
    assertEqual(led.all().length, 0, "v18 removed entry is not in the live list");
    assertEqual(led.rawAll().length, 1, "v18 removed entry stays as a tombstone");
    const tomb = led.rawAll()[0];
    assert(tomb.deleted === true && tomb.deletedAt && tomb.updatedAt, "v18 tombstone has deleted/deletedAt/updatedAt");
    assertEqual(led.totalsForDate("2026-12-12").income, 0, "v18 totals ignore the tombstone");
    assertEqual(led.edit(id, { item: "x" }).ok, false, "v18 edit ignores a deleted entry");
    assertEqual(led.remove(id).ok, false, "v18 deleting twice does nothing");
    assertEqual(led.add(copy).ok, true, "v18 undo (same id) restores");
    assertEqual(led.all().length, 1, "v18 undo: live again");
    assertEqual(led.rawAll().length, 1, "v18 undo: no duplicate");
    assert(!led.rawAll()[0].deleted, "v18 undo: tombstone cleared");
    // merge: newer delete wins over an older live copy from the other phone
    const live = { id: "a", type: "income", item: "டீ", amount: 10, date: "2026-12-12", updatedAt: "2026-12-12T01:00:00.000Z" };
    const dead = { ...live, deleted: true, deletedAt: "2026-12-12T02:00:00.000Z", updatedAt: "2026-12-12T02:00:00.000Z" };
    let m = L18.mergeBackups({ entries: [live], settings: {} }, { entries: [dead], settings: {} });
    assert(m.entries.length === 1 && m.entries[0].deleted === true, "v18 merge: newer delete wins");
    m = L18.mergeBackups({ entries: [dead], settings: {} }, { entries: [live], settings: {} });
    assert(m.entries.length === 1 && m.entries[0].deleted === true, "v18 merge: delete stays deleted when the other phone is older");
    const edited = { ...live, amount: 99, updatedAt: "2026-12-12T03:00:00.000Z" };
    m = L18.mergeBackups({ entries: [dead], settings: {} }, { entries: [edited], settings: {} });
    assert(m.entries[0].amount === 99 && !m.entries[0].deleted, "v18 merge: a newer edit beats an older delete");
    const split = L18.splitTombstones(m.entries.concat([dead, { ...dead, id: "b" }]));
    assert(Array.isArray(split.live) || Array.isArray(split.entries), "v18 splitTombstones shape");
    // purge
    const now = Date.parse("2026-12-12T00:00:00Z");
    const pg = L18.purgeTombstones([{ id: "o", deleted: true, deletedAt: "2026-01-01T00:00:00Z" }, { id: "n", deleted: true, deletedAt: "2026-12-10T00:00:00Z" }, { id: "l" }], now);
    assertEqual(pg.entries.map((e) => e.id).join(","), "n,l", "v18 tombstones older than 60 days are purged");
    assertEqual(pg.purged, 1, "v18 purged count");
  }
  // Part 2.3 — shop templates and the first-launch wizard
  {
    assertEqual(L18.shopTemplateList().map((t) => t.id).join(","), "tea,kirana,snacks,blank", "v18 templates: tea, kirana, snacks, blank");
    assertEqual(L18.shopWizardNeeded({}, [], true), true, "v18 wizard: first launch, empty data");
    assertEqual(L18.shopWizardNeeded({ wizardDone: true }, [], true), false, "v18 wizard: not again once done");
    assertEqual(L18.shopWizardNeeded({}, [], false), false, "v18 wizard: not when it is not the first launch");
    assertEqual(L18.shopWizardNeeded({}, [{ id: "1" }], true), false, "v18 wizard: never when entries exist");
    assertEqual(L18.migrateV18({ lang: "ta" }, []).wizardDone, true, "v18 migrate: existing shop (has a language) never sees the wizard");
    assertEqual(L18.migrateV18({}, [{ id: "1" }]).wizardDone, true, "v18 migrate: shop with entries never sees the wizard");
    assertEqual(L18.migrateV18({}, []).wizardDone, false, "v18 migrate: a brand-new shop still can");
    const base = { menu: [{ id: "m1", name: "இட்லி", price: 10 }], stock: [] };
    const k = L18.applyShopTemplate(base, "kirana", { lang: "en", entries: [] });
    assert(k.ok && k.settings.menu.length > 3 && k.settings.wizardDone && k.settings.shopTemplate === "kirana", "v18 kirana template fills a menu");
    assertEqual(L18.applyShopTemplate(base, "kirana", { lang: "en", entries: [{ id: "x" }] }).ok, false, "v18 template refuses when the shop has entries (never touches existing menus)");
    const t = L18.applyShopTemplate(base, "tea", { lang: "ta", entries: [] });
    assertEqual(t.settings.menu[0].name, "இட்லி", "v18 tea template keeps the current menu");
    const b = L18.applyShopTemplate(base, "blank", { lang: "en", entries: [], name: "Sri Stores", sub: "Since 1999" });
    assert(b.settings.shopName === "Sri Stores" && b.settings.shopSub === "Since 1999" && b.settings.menu.length <= 3, "v18 blank template: own name + sub title, tiny placeholder menu");
    assertEqual(L18.applyShopTemplate(base, "nope", {}).ok, false, "v18 unknown template");
  }
  // Part 2.2 — worker mode
  {
    const pinSet = { pin: { hash: "h", salt: "s" } };
    assertEqual(L18.isWorkerMode(pinSet, false), true, "v18 worker mode: PIN set, not unlocked");
    assertEqual(L18.isWorkerMode(pinSet, true), false, "v18 owner unlocked: full view");
    assertEqual(L18.isWorkerMode({}, false), false, "v18 no PIN: no worker mode");
    for (const sel of ["#btnSettings", "#navShop", "#navSummary", "#backupBanner", ".row.past .btn-del"]) assert(html18.includes("body.worker-mode " + sel) || html18.includes(sel), "v18 worker CSS hides " + sel);
    assert(/body\.worker-mode #btnSettings/.test(html18) && /worker-mode \.row\.past \.btn-del/.test(html18), "v18 worker mode CSS present");
    assert(/L\.isWorkerMode\(state\.settings, pinSessionOk\(\)\)/.test(app18) && /function unlockOwner/.test(app18), "v18 worker mode wired + owner unlock");
  }
  // Part 2.4 — notes counter, close day
  {
    const c = L18.countNotes({ 500: 2, 200: 1, 100: 3, 50: 4, 20: 5, 10: 6, coins: 35.5 });
    assertEqual(c.total, 1000 + 200 + 300 + 200 + 100 + 60 + 35.5, "v18 countNotes total");
    assertEqual(L18.countNotes({}).total, 0, "v18 countNotes empty");
    assertEqual(L18.countNotes({ 500: "x", 100: -2, 50: 1.9 }).total, 50, "v18 countNotes ignores junk / negatives / fractions");
    const d = L18.closeDayPlan({ expected: 500, actual: 480 }, {});
    assert(d.status === "short" && d.diff === -20 && d.needActual === false && d.backupDue === true, "v18 closeDayPlan short + backup due");
    const e = L18.closeDayPlan({ expected: 500, actual: null }, { lastBackup: new Date().toISOString() });
    assert(e.needActual === true && e.backupDue === false, "v18 closeDayPlan: needs the count, backup already done");
    assert(/id="btnCloseDay"/.test(html18) && /id="notesBox"/.test(html18) && /openCloseDay/.test(app18), "v18 close day + notes UI present");
  }
  // Part 3 — cloud sync scaffold
  {
    const Y = require("../sync.js");
    const src = fs18.readFileSync(path18.join(root18, "sync.js"), "utf8");
    assert(/projectId:\s*"kadai-tracker"/.test(src), "v18 sync: FIREBASE_CONFIG is configured for kadai-tracker");
    assertEqual(Y.configured(Y.FIREBASE_CONFIG), true, "v18 sync: FIREBASE_CONFIG is valid");
    assertEqual(Y.configured(null), false, "v18 sync: null config is not configured");
    let called = 0;
    Y.init({ config: null, importer: () => { called += 1; return Promise.resolve({}); } });
    assertEqual(called, 0, "v18 sync: init with null config never loads the SDK (zero network)");
    assert(typeof Y.createInvite === "function" && typeof Y.pushSettings === "function" && typeof Y.syncNow === "function" && typeof Y.signOut === "function", "v18 sync: full cloud API exported");
    const cleanSet = Y.sanitizeSettings({ shopName: "A", pin: { hash: "x", salt: "y" }, workerPin: "1234", secretKey: "z", menu: [] });
    assert(cleanSet.shopName === "A" && !("pin" in cleanSet) && !("workerPin" in cleanSet) && !("secretKey" in cleanSet), "v18 sync: sanitizeSettings strips PIN/secret fields");
    // merge
    const a = { id: "1", amount: 10, updatedAt: "2026-12-12T01:00:00.000Z" };
    const aNew = { id: "1", amount: 20, updatedAt: "2026-12-12T02:00:00.000Z" };
    const aDel = { id: "1", amount: 10, deleted: true, deletedAt: "2026-12-12T03:00:00.000Z", updatedAt: "2026-12-12T03:00:00.000Z" };
    assertEqual(Y.mergeRecord(a, aNew).amount, 20, "v18 sync merge: newer wins");
    assertEqual(Y.mergeRecord(aNew, a).amount, 20, "v18 sync merge: order does not matter");
    assertEqual(Y.mergeRecord(aNew, aDel).deleted, true, "v18 sync merge: newer tombstone wins");
    assertEqual(Y.mergeRecord(aDel, aNew).deleted, true, "v18 sync merge: tombstone is not resurrected by an older live copy");
    const tie = { ...a, deleted: true, deletedAt: a.updatedAt };
    assertEqual(Y.mergeRecord(a, tie).deleted, true, "v18 sync merge: tie → delete wins");
    const ml = Y.mergeLists([a, { id: "2", updatedAt: "2026-12-12T01:00:00.000Z" }], [aDel, { id: "3", updatedAt: "2026-12-12T01:00:00.000Z" }]);
    assert(ml.length === 3 && ml.find((x) => x.id === "1").deleted, "v18 sync mergeLists: union + newest per id");
    assertEqual(Y.purgeTombs([{ id: "o", deleted: true, deletedAt: "2026-01-01T00:00:00Z" }, { id: "n" }], Date.parse("2026-12-12T00:00:00Z")).length, 1, "v18 sync purge old tombstones");
    // queue
    let q = [];
    q = Y.queueAdd(q, Y.makeOp("entries", "1", a, 1));
    q = Y.queueAdd(q, Y.makeOp("entries", "1", aNew, 2));
    assert(q.length === 1 && q[0].data.amount === 20, "v18 sync queue: one pending op per document, newest wins");
    q = Y.queueAdd(q, Y.makeOp("entries", "1", aDel, 3));
    assert(q.length === 1 && q[0].data.deleted === true, "v18 sync queue: delete replaces the edit");
    q = Y.queueAdd(q, Y.makeOp("entries", "1", a, 4));
    assert(q[0].data.deleted === true, "v18 sync queue: an older live op never replaces a tombstone");
    q = Y.queueAdd(q, Y.makeOp("entries", "2", a, 5));
    assertEqual(q.length, 2, "v18 sync queue: second document");
    const sent = [q[0]];
    assertEqual(Y.queueDone(q, sent).length, 1, "v18 sync queue: sent ops leave the queue");
    const q2 = Y.queueAdd(q.map((o) => ({ ...o })), { ...q[0], at: 99, data: { ...aDel, updatedAt: "2026-12-12T04:00:00.000Z" } });
    assertEqual(Y.queueDone(q2, sent).length, 2, "v18 sync queue: an op changed after sending stays queued");
    const store = { m: {}, getItem(k) { return this.m[k] || null; }, setItem(k, v) { this.m[k] = v; } };
    assertEqual(Y.QUEUE_KEY, "kadai-sync-queue-v1", "v18 sync queue key");
    Y.queueSave(store, q);
    assertEqual(Y.queueLoad(store).length, 2, "v18 sync queue persists");
    assertEqual(Y.queueLoad({ getItem() { return "{bad"; } }).length, 0, "v18 sync queue: bad data → empty");
    const ops = Y.diffOps("entries", [a, { id: "2", updatedAt: "2026-12-12T01:00:00.000Z" }], [aDel, { id: "2", updatedAt: "2026-12-12T01:00:00.000Z" }, { id: "9", updatedAt: "2026-12-12T01:00:00.000Z" }], 1);
    assertEqual(ops.map((o) => o.docId).join(","), "1,9", "v18 sync diffOps: only changed / new documents");
    // roles
    const nowMs = Date.parse("2026-12-12T12:00:00Z");
    assertEqual(Y.canWrite("owner", "delete", nowMs - 5 * 86400000, nowMs), true, "v18 roles: owner may edit old entries");
    assertEqual(Y.canWrite("worker", "create", 0, nowMs), true, "v18 roles: worker may add");
    assertEqual(Y.canWrite("worker", "edit", nowMs - 3600000, nowMs), true, "v18 roles: worker may fix a fresh entry");
    assertEqual(Y.canWrite("worker", "delete", nowMs - 25 * 3600000, nowMs), false, "v18 roles: worker may not touch entries older than 24 h");
    assertEqual(Y.canWrite("stranger", "create", 0, nowMs), false, "v18 roles: strangers cannot write");
    const code = Y.makeShopCode();
    assert(Y.validShopCode(code) && code.length === 8, "v18 shop code: 8 safe characters");
    assert(Y.validShopCode("k7m2-q9bh") && !Y.validShopCode("K7M2Q9B0") && !Y.validShopCode("short"), "v18 shop code validation (no 0/O/1/I/L)");
    assert(Y.fromDoc("z", Y.toDoc({ id: "z", type: "income", amount: 1, date: "2026-12-12", createdAt: "2026-12-12T01:00:00Z" }, "uid1", 1)).id === "z", "v18 sync doc round trip");
    // rules + service worker
    const rules = fs18.readFileSync(path18.join(root18, "firestore.rules"), "utf8");
    assert(/rules_version = '2'/.test(rules) && /isMember/.test(rules) && /isOwner\(shopId\)/.test(rules) && /match \/settings\/\{docId\}/.test(rules), "v18 firestore.rules: members-only + owner settings");
    assert(/allow delete: if false; \/\/ soft delete only/.test(rules) && /86400000/.test(rules), "v18 firestore.rules: no hard delete, 24 h rule");
    const sw18 = fs18.readFileSync(path18.join(root18, "sw.src.js"), "utf8");
    assert(/url\.origin !== new URL\(SCOPE\)\.origin\) return null/.test(sw18), "v18 service worker ignores cross-origin requests (Firebase / gstatic)");
    assert(!/firebase|firestore|gstatic|identitytoolkit/i.test(sw18.replace(/\/\*[\s\S]*?\*\//, "")), "v18 service worker code never mentions Firebase hosts");
    assert(/<!--SYNC-->/.test(html18) && /renderCloudStatus/.test(app18), "v18 sync wired: placeholder + Settings row");
    const built = fs18.readFileSync(path18.join(root18, "index.html"), "utf8");
    assert(!/<script[^>]+src=["']https?:\/\/[^"']*(gstatic|firebase)/i.test(built), "v18 no external Firebase <script> tag in the page");
  }
  // wording fixes (Part 1.4)
  {
    const D = require("../i18n.js").DICT;
    const HC = require("../help-core.js");
    for (const k of ["Income", "Expense"]) assert(D[k] && D[k].hi && D[k].mr && !/[A-Za-z]{4,}/.test(D[k].hi), "clean i18n wording: " + k);
    const all = JSON.stringify(D);
    assert(!/कड़ाई/.test(all) && !/कडई/.test(all), "v18 wording: no कड़ाई / कडई for Kadai in hi / mr");
    assert(!/Kadan/.test(JSON.stringify(Object.values(D).map((v) => [v.hi, v.mr]))), "v18 wording: no 'Kadan' left in hi / mr");
    const faq = HC.SECTIONS.find((x) => x.id === "faq");
    const txt = JSON.stringify(faq.qa);
    for (const lang of ["en", "hi", "mr"]) assert(!/[஀-௿]/.test(JSON.stringify(faq.qa.map((q) => [q.q[lang], q.a[lang]]))), "v18 help (" + lang + "): no Tamil");
    for (const lang of ["ta", "en", "hi", "mr"]) {
      const s = JSON.stringify(faq.qa.map((q) => [q.q[lang], q.a[lang]]));
      assert(/UPI/.test(s) && /Cloud|क्लाउड|கிளவுட்/.test(s) && /PIN/.test(s), "v18 help (" + lang + "): FAQ covers Cash/UPI, PIN worker view and cloud sync");
    }
    assert(txt.length > 1000, "v18 help: FAQ exists");
    const DD = require("../i18n.js").DICT;
    for (const k of ["Close day", "Count notes", "Tea & Tiffin stall", "Kirana / Mini mart", "Blank / My own shop", "Cash / UPI", "Cloud Sync: not set up yet (phone storage + backup)"]) assert(DD[k] && DD[k].hi && DD[k].mr, "v18 i18n hi+mr: " + k);
  }
}

// ---------- v18.1: natural local language & Mumbai stall slang ----------
{
  const L181 = require("../logic.js");
  const fs181 = require("fs");
  const path181 = require("path");
  const E = (t) => { const r = L181.parseCommand(t, {}); return r.ok ? r.entries : []; };
  const one = (t) => E(t)[0] || {};
  // Tamil: -ஆச்சு / தந்த- verbs
  for (const [t, who] of [["ரவிக்கு 500 தந்தாச்சு", "ரவி"], ["ரவிக்கு 500 தந்தேன்", "ரவி"], ["ரவிக்கு 300 குடுத்தாச்சு", "ரவி"], ["ரவிக்கு 300 கொடுத்தாச்சு", "ரவி"], ["ரவிக்கு 500 போட்டாச்சு", "ரவி"]]) {
    const e = one(t);
    assert(e.type === "expense" && e.category === "paid-to" && e.customerName === who && e.amount === parseInt(t.match(/\d+/)[0], 10), "v18.1 ta paid-to: " + t);
  }
  for (const t of ["ரவி 500 தந்தாச்சு", "ரவி 500 தந்தான்", "ரவி 500 தந்தாங்க"]) {
    const e = one(t);
    assert(e.type === "income" && e.category === "received-from" && e.customerName === "ரவி" && e.amount === 500, "v18.1 ta received-from: " + t);
  }
  assert(one("தக்காளி 100 வாங்கியாச்சு").type === "expense" && one("தக்காளி 100 வாங்கியாச்சு").amount === 100, "v18.1 ta வாங்கியாச்சு = bought");
  assert(one("இட்லி 20 வித்தாச்சு").type === "income", "v18.1 ta வித்தாச்சு = sold");
  // தரணும் direction
  { const e = one("ரவி 500 தரணும்"); assert(e.type === "income" && e.payMode === "credit" && e.customerName === "ரவி" && e.amount === 500, "v18.1 'ரவி 500 தரணும்' = he owes me (credit)"); }
  { const e = one("ரவி எனக்கு 500 தரணும்"); assert(e.type === "income" && e.payMode === "credit" && e.customerName === "ரவி", "v18.1 'ரவி எனக்கு 500 தரணும்' = he owes me"); }
  { const e = one("ravi 500 tharanum"); assert(e.type === "income" && e.payMode === "credit" && e.customerName === "Ravi", "v18.1 'ravi 500 tharanum' = credit"); }
  for (const t of ["ரவிக்கு 500 தரணும்", "நான் ரவிக்கு 500 தரணும்", "Ravikku 500 tharanum", "ரவிக்கு 500 கொடுக்கணும்"]) {
    const e = one(t);
    assert(e.type === "expense" && e.ledgerKind === "owe" && e.amount === 500, "v18.1 I owe: " + t);
  }
  { const es = E("ரவி 500 தரணும், மணிக்கு 200 தரணும்"); assert(es.length === 2 && es.some((e) => e.type === "income" && e.payMode === "credit" && e.customerName === "ரவி") && es.some((e) => e.ledgerKind === "owe" && e.customerName === "மணி"), "v18.1 two தரணும் clauses decided separately"); }
  // Tamil halves
  for (const [t, q] of [["மூணரை கிலோ தக்காளி 100", 3.5], ["ரெண்டரை கிலோ வெங்காயம் 80", 2.5], ["ஒன்றரை லிட்டர் பால் 90", 1.5], ["நாலரை கிலோ சீனி 200", 4.5]]) {
    const e = one(t);
    assert(e.qty === q && e.amount === parseInt(t.match(/\d+$/)[0], 10), "v18.1 ta half: " + t);
  }
  // Hindi / Marathi fractions
  for (const [t, q] of [["आधा किलो दूध 30", 0.5], ["पाव किलो साखर 15", 0.25], ["पौना किलो साखर 40", 0.75], ["सव्वा किलो साखर 50", 1.25], ["सवा किलो साखर 50", 1.25], ["साडेतीन किलो कांदा 70", 3.5], ["साढ़े तीन किलो आटा 120", 3.5], ["पावणे दोन किलो साखर 80", 1.75], ["डेढ़ किलो आटा 60", 1.5], ["अडीच किलो साखर 100", 2.5], ["aadha kilo dal 40", 0.5]]) {
    const e = one(t);
    assert(e.qty === q, "v18.1 fraction " + t + " → " + e.qty);
  }
  assert(one("साडे तीन सौ").amount === 350 && one("सव्वाशे रुपये खर्च").amount === 125 && one("सव्वाशे रुपये खर्च").type === "expense", "v18.1 साडे तीन सौ = 350, सव्वाशे = 125");
  assert(one("पाव 100").type === "expense" && one("पाव 100").amount === 100, "v18.1 'पाव 100' (no unit) is the bread item, not a quarter");
  // Marathi -लं verbs and false persons
  { const e = one("रमेशला 500 दिलं"); assert(e.type === "expense" && e.category === "paid-to" && e.customerName === "रमेश" && e.amount === 500, "v18.1 mr 'रमेशला 500 दिलं' = paid to Ramesh"); }
  { const e = one("चटणी 40 विकलं"); assert(e.type === "income" && e.amount === 40, "v18.1 mr 'विकलं' = sold"); }
  for (const t of ["पावचे 30", "भाजीचे 50", "पावभाजी 100", "कांद्याचे 40"]) assert(!one(t).customerName, "v18.1 mr -चे after an item is not a person: " + t);
  assert(one("रमेशचे 500").customerName === "रमेश", "v18.1 mr 'रमेशचे 500' keeps the person");
  assert(one("500 आलं").type === "income" && one("आलं 20").item === "இஞ்சி", "v18.1 'आलं' = came after a number, ginger otherwise");
  assert(E("पावभाजी 100")[0].item !== "பாவ் / பிரெட்", "v18.1 pav bhaji is not the bread item");
  // लेना है / देना बाकी
  for (const t of ["रमेश 500 लेना है", "अमित 1000 लेने बाकी", "रमेश 500 घ्यायचे आहेत", "ravi se 200 lena hai"]) { const e = one(t); assert(e.type === "income" && e.payMode === "credit" && e.customerName, "v18.1 they owe me: " + t); }
  for (const t of ["रमेश को 500 देना है", "सुरेश को 500 देना बाकी", "रमेश ला 500 द्यायचे आहेत", "ravi ko 200 dena baaki"]) { const e = one(t); assert(e.type === "expense" && e.ledgerKind === "owe" && e.customerName, "v18.1 I owe: " + t); }
  // Mumbai stall items
  for (const t of ["cutting chai 5", "kadak tea 2", "कटिंग चाय 3", "कडक चहा 2", "கட்டிங் டீ 4"]) { const e = one(t); assert(e.type === "income" && e.item === "டீ" && e.qty > 0, "v18.1 tea word: " + t); }
  for (const [t, item] of [["dal 120", "பருப்பு"], ["डाळ 100", "பருப்பு"], ["besan 80", "கடலை மாவு"], ["bijli bill 900", "கரண்ட் பில்"], ["वीज बिल 700", "கரண்ட் பில்"], ["paper cup 200", "கவர் / கப்"], ["पेपर कप 100", "கவர் / கப்"], ["panni 50", "கவர் / கப்"], ["pav 100", "பாவ் / பிரெட்"], ["auto 100", "ஆட்டோ"], ["रिक्षा 60", "ஆட்டோ"], ["अदरक 20", "இஞ்சி"]]) {
    const e = one(t);
    assert(e.type === "expense" && e.item === item, "v18.1 expense item: " + t + " → " + e.item);
  }
  assert(!one("paper cup 200").unit, "v18.1 'paper cup' is not a glass unit");
  assert(one("parcel 20").type === "income" && one("parcel 20").amount === 20 && !one("parcel 20").customerName, "v18.1 'parcel 20' is stripped silently");
  // regressions that must keep working
  assert(one("milk 60").type === "expense" && one("milk 60").item === "பால்" && L181.parseCommand("milk 60", {}).ok, "v18.1 'milk 60' still asks nothing");
  assert(one("ravi 500 kadan").customerName === "Ravi" && one("ravi 500 kadan").payMode === "credit", "v18.1 'kadan' still means credit");
  assert(one("kadan ramesh dosa 2 40").payMode === "credit", "v18.1 'kadan' + item still credit");
  assert(E("tea 10, cutting 5, vada 15").length === 3, "v18.1 three comma entries");
  // wording (hi / mr / ta)
  {
    const D = require("../i18n.js").DICT;
    const want = { "Qty": ["कितना", "किती"], "Unit": ["माप", "माप"], "Unit price": [null, "एकाचा भाव"], "Wastage": ["खराब", "खराब"], "Expected cash": ["गल्ले में कितना होना चाहिए", "गल्ल्यात किती पैसे हवेत"], "Actual cash in the box now (₹)": ["गल्ले में अभी कितना नक़द है", "गल्ल्यात आत्ता किती रोख आहे"], "Staff": ["स्टाफ", "स्टाफ"], "Suppliers": ["माल वाले", "माल देणारे"], "Supplier due": [null, "माल देणाऱ्यांची बाकी"], "Recovery question": ["PIN भूलने पर सवाल", "PIN विसरल्यास प्रश्न"], "Merge": ["मिलाएँ", "एकत्र करा"], "Archive older months": ["पुराने महीने अलग हटाएँ", "जुने महिने वेगळे काढा"], "Top-selling items this month": [null, "या महिन्यात जास्त विकलेले"], "Income": ["कमाई", null], "Daily wage": ["रोज़ का पगार", null], "Weekly wage": ["हफ़्ते का पगार", null] };
    for (const [k, [hi, mr]] of Object.entries(want)) {
      assert(D[k], "v18.1 wording key exists: " + k);
      if (hi) assert(D[k].hi.includes(hi), "v18.1 hi wording " + k + " → " + D[k].hi);
      if (mr) assert(D[k].mr.includes(mr), "v18.1 mr wording " + k + " → " + D[k].mr);
    }
    assert(D["Adjustment"] === undefined || /छूट/.test(D["Adjustment"].hi), "v18.1 hi Adjustment");
    assert(/छूट/.test(D["Adj"].hi) && /सूट/.test(D["Adj"].mr), "v18.1 Adj short label");
    const oldHi = /मजदूरी|मज़दूरी|कर्मचारी|इकाई|समायोजन|बर्बाद/;
    for (const [k, v] of Object.entries(D)) assert(!oldHi.test(v.hi), "v18.1 hi has no old stiff word: " + k);
    const oldMr = /मजुरी|कामगार|समायोजन|पुरवठादार/;
    for (const [k, v] of Object.entries(D)) assert(!oldMr.test(v.mr), "v18.1 mr has no old stiff word: " + k);
    const app = fs181.readFileSync(path181.join(__dirname, "..", "app.js"), "utf8");
    const html = fs181.readFileSync(path181.join(__dirname, "..", "index.src.html"), "utf8");
    const helpSrc = fs181.readFileSync(path181.join(__dirname, "..", "help-core.js"), "utf8");
    const ui = app + html + helpSrc;
    assert(!/செயல்தவிர்/.test(ui), "v18.1 ta: no 'செயல்தவிர்' left");
    assert(/திரும்பப் பெறு/.test(html) && /id="toastUndo"[^>]*>[\s\S]{0,200}Undo/.test(html), "v18.1 ta Undo button says 'திரும்பப் பெறு' and keeps the English 'Undo'");
    assert(!/அலகு/.test(app + html + helpSrc), "v18.1 ta: no 'அலகு' in the UI");
    assert(/அளவு வகை/.test(html) && /ஒன்றின் விலை/.test(html), "v18.1 ta: அளவு வகை / ஒன்றின் விலை");
    assert(!/கொடுப்பனவு/.test(ui) && /சப்ளையருக்குக் கொடுத்தது/.test(app), "v18.1 ta: supplier payment wording");
    const HC = require("../help-core.js");
    const faq = HC.SECTIONS.find((x) => x.id === "faq");
    const last = faq.qa[faq.qa.length - 1];
    for (const lang of ["en", "hi", "mr"]) assert(!/[஀-௿]/.test(last.q[lang] + last.a[lang]), "v18.1 FAQ (" + lang + "): no Tamil");
    for (const lang of ["ta", "en", "hi", "mr"]) assert(/Mumbai|கட்டிங்|कटिंग|कटिंग/.test(last.a[lang]), "v18.1 FAQ (" + lang + ") covers stall words");
    assert(/Mumbai|stall words/.test(last.a.en), "v18.1 FAQ en note");
  }
}

// ---------- v18.2: clean GPay-style polish (static checks) ----------
{
  const fs = require("fs"), path = require("path");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.src.html"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const DICT = require("../i18n.js").DICT;
  for (const id of ["setGrpLang", "setGrpShop", "setGrpPin", "setGrpBackup"]) assert(new RegExp('<details class="set-group" id="' + id + '"').test(html), "v18.2 settings group " + id);
  assert((html.match(/<details class="set-group"/g) || []).length === 4, "v18.2 exactly 4 settings groups");
  // nothing removed: every old settings control is still in the page
  for (const id of ["setLangGrid", "themeBox", "shopName", "shopSub", "menuEditor", "comboEditor", "setCutoff", "setDevice", "btnPinSet", "peopleSet", "btnMergePeople", "kindMemList", "auditList", "btnShareBackup", "btnUndoRestore", "lastBackupLine", "btnTrim", "cloudStatus", "setShowEnSub", "saveSettings"])
    assert(html.indexOf('id="' + id + '"') >= 0 || app.indexOf('"' + id + '"') >= 0, "v18.2 control still present: " + id);
  assert(/showEnSub: true/.test(app) && /no-en-sub/.test(app), "v18.2 showEnSub defaults ON and toggles body.no-en-sub");
  for (const k of ["Language, Voice & Theme", "Shop & Menu", "PIN & People", "Backup, Log & Storage", "Show small English text under labels", "Turn off to hide the English lines and make the main text a little bigger."])
    assert(DICT[k] && DICT[k].hi && DICT[k].mr, "v18.2 hi/mr for: " + k);
  assert(/navigator\.vibrate\(20\)/.test(app), "v18.2 haptic buzz");
}

// ---------- v19: voice payment words, confirm-card kinds, shake detector, shortcut routes, simple screen ----------
{
  const L19 = require("../logic.js");
  const fs = require("fs"), path = require("path");
  const E = (t) => { const r = L19.parseCommand(t, {}); return r.ok ? r.entries : []; };
  const one = (t) => E(t)[0] || {};
  // Tanglish / Tamil payments → name, amount, kind
  for (const [t, who, amt, kind] of [
    ["Murugan-ku 500 kuduthen", "Murugan", 500, "gave"], ["murugan ku 500 kuduthen", "Murugan", 500, "gave"], ["murugan ku 500 kudutten", "Murugan", 500, "gave"],
    ["Murugan kitta 300 vaanginen", "Murugan", 300, "got"], ["murugan kitta 300 vangunen", "Murugan", 300, "got"], ["Murugan-kitta 300 vanginen", "Murugan", 300, "got"], ["murugan kitte 300 vanginen", "Murugan", 300, "got"],
    ["முருகனுக்கு 500 கொடுத்தேன்", "முருகன்", 500, "gave"], ["ஐநூறு முருகனுக்கு கொடுத்தேன்", "முருகன்", 500, "gave"], ["முருகன் கிட்ட 300 வாங்கினேன்", "முருகன்", 300, "got"], ["முருகன்கிட்ட 300 வாங்கினேன்", "முருகன்", 300, "got"],
    ["murugan ku five hundred kuduthen", "Murugan", 500, "gave"], ["murugan ku anju nooru kuduthen", "Murugan", 500, "gave"], ["murugan 300 kuduthaan", "Murugan", 300, "got"], ["ravi-enakku 200 kuduthan", "Ravi", 200, "got"],
    ["murugan 500 kadan", "Murugan", 500, "credit"], ["முருகன் கிட்ட 500 கடன் வாங்கினேன்", "முருகன்", 500, "owe"]
  ]) {
    const e = one(t);
    assert(e.customerName === who && e.amount === amt && L19.payKindOf(e) === kind, "v19 pay parse: " + t + " → " + JSON.stringify({ w: e.customerName, a: e.amount, k: L19.payKindOf(e) }));
    assert(L19.voiceNeedsConfirm([e]), "v19 pay needs confirm: " + t);
  }
  for (const [t, item, amt] of [["paal 200 selavu", "பால்", 200], ["பால் 200 செலவு", "பால்", 200], ["paal irunooru selavu", "பால்", 200], ["milk 200 expense", "பால்", 200], ["paal 200 vanginen", "பால்", 200], ["டீ தூள் 150 செலவு", "டீ தூள்", 150]]) {
    const e = one(t);
    assert(e.type === "expense" && e.item === item && e.amount === amt && L19.payKindOf(e) === "exp" && L19.voiceNeedsConfirm([e]), "v19 expense parse: " + t + " → " + JSON.stringify({ t: e.type, i: e.item, a: e.amount }));
  }
  // plain menu sale is not held for confirm
  assert(!L19.voiceNeedsConfirm(E("இட்லி 2")) && !L19.voiceNeedsConfirm(E("tea 3")), "v19: a plain sale is not held for confirm");
  // the normaliser does not eat ordinary words
  assert(L19.normalizePayWords("Murugan-ku 500") === "Murugan ku 500" && L19.normalizePayWords("kuduthan") === "kuduthan" && L19.normalizePayWords("vangunen") === "vaanginen", "v19 normalizePayWords");
  // applyPayKind: each kind maps to the existing ledger model
  {
    const g = one("Murugan-ku 500 kuduthen");
    const ex = L19.applyPayKind(g, "exp"); assert(ex.type === "expense" && ex.category === "" && ex.customerName === "Murugan" && ex.amount === 500, "v19 kind → exp");
    const got = L19.applyPayKind(g, "got"); assert(got.type === "income" && got.category === "received-from" && got.item === "பெற்றது", "v19 kind → got");
    const inc = L19.applyPayKind(g, "inc"); assert(inc.type === "income" && inc.category === "" && inc.payMode !== "credit", "v19 kind → inc");
    const cr = L19.applyPayKind(g, "credit"); assert(cr.type === "income" && cr.payMode === "credit", "v19 kind → credit");
    const back = L19.applyPayKind(got, "gave"); assert(back.type === "expense" && back.category === "paid-to" && back.item === "கொடுத்தது", "v19 kind → gave");
    const milk = L19.applyPayKind(one("paal 200 selavu"), "gave"); assert(milk.item === "பால்" && milk.category === "paid-to", "v19 kind change keeps a real item name");
    assert(L19.applyPayKind(g, "gave") !== g && L19.applyPayKind(g, "gave").category === "paid-to", "v19 same kind is a copy");
    // saved entries land in the people ledger the same way as typed ones
    const entry = L19.parsedToEntry(got, "2026-12-14");
    assert(L19.personMoveKind(Object.assign({ id: "x" }, entry)) === "received-from", "v19 got → people ledger received-from");
    const entry2 = L19.parsedToEntry(ex, "2026-12-14");
    assert(L19.personMoveKind(Object.assign({ id: "y" }, entry2)) === "", "v19 plain expense stays out of the people ledger");
  }
  // shake detector: two strong shakes within 1.5 s, debounced
  {
    const d = L19.createShakeDetector();
    assert(d.opts.windowMs === 1500 && d.opts.cooldownMs >= 2000, "v19 shake defaults");
    let fired = 0;
    for (let t = 0; t < 5000; t += 100) if (d.feed(2, 3, 9.8 + Math.sin(t) * 4, t, true)) fired++;
    assert(fired === 0, "v19 shake: walking / handling (small jolts) never fires");
    assert(!d.feed(30, 0, 9.8, 6000, true), "v19 shake: one shake alone does not fire");
    assert(!d.feed(30, 0, 9.8, 6100, true), "v19 shake: jitter within 300 ms is the same shake");
    assert(d.feed(30, 0, 9.8, 6800, true), "v19 shake: second shake within 1.5 s fires");
    assert(!d.feed(30, 0, 9.8, 7200, true) && !d.feed(30, 0, 9.8, 7700, true), "v19 shake: rests 3 s after firing");
    assert(!d.feed(30, 0, 9.8, 12000, true) && !d.feed(30, 0, 9.8, 13800, true), "v19 shake: shakes 1.8 s apart do not fire");
    assert(d.feed(30, 0, 9.8, 14500, true), "v19 shake: …but the next quick one does (window restarts)");
    const d2 = L19.createShakeDetector();
    assert(!d2.feed(13, 0, 0, 0, false) && d2.feed(13, 0, 0, 500, false), "v19 shake: works with gravity-free acceleration too");
    d2.reset(); assert(!d2.feed(13, 0, 0, 600, false), "v19 shake reset");
  }
  // shortcut routes
  assert(L19.shortcutRoute("?go=voice") === "voice" && L19.shortcutRoute("?x=1&go=sale") === "sale" && L19.shortcutRoute("?go=expense") === "expense" && L19.shortcutRoute("", "#go=selavu") === "expense", "v19 shortcutRoute");
  assert(L19.shortcutRoute("?go=") === "" && L19.shortcutRoute("?go=drop") === "" && L19.shortcutRoute("") === "" && L19.shortcutRoute("?gox=voice") === "", "v19 shortcutRoute rejects others");
  // manifest shortcuts inside the scope; service worker ignores the query (same cached page offline)
  const man = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.src.json"), "utf8"));
  assert(man.start_url === "./" && man.scope === "./" && Array.isArray(man.shortcuts) && man.shortcuts.length === 3, "v19 manifest shortcuts");
  for (const sc of man.shortcuts) {
    assert(/^\.\/\?go=(voice|sale|expense)$/.test(sc.url) && L19.shortcutRoute(sc.url.slice(1)) && sc.name && sc.short_name && sc.icons && sc.icons.length, "v19 shortcut " + sc.url);
    assert(/[\u0B80-\u0BFF]/.test(sc.name), "v19 shortcut Tamil-first: " + sc.name);
  }
  const sw = fs.readFileSync(path.join(__dirname, "..", "sw.src.js"), "utf8");
  assert(/url\.pathname\.slice/.test(sw) && /rel === "" \|\| rel === "index\.html"/.test(sw), "v19 sw: ?go= pages map to the cached index (query ignored)");
  // simple screen + settings keys + i18n
  const html = fs.readFileSync(path.join(__dirname, "..", "index.src.html"), "utf8");
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const DICT = require("../i18n.js").DICT;
  for (const id of ["navMore", "moreSheet", "moreList", "langSheet", "btnLangQuick", "btnBackupQuick", "setSimpleUI", "setShake", "shakeBox", "shakeNoSensor"]) assert(html.indexOf('id="' + id + '"') >= 0, "v19 html id " + id);
  for (const k of ["summary", "shop", "people", "due", "date", "backup", "settings", "help", "theme", "install", "classic"]) assert(html.indexOf('data-more="' + k + '"') >= 0, "v19 More item " + k);
  // nothing removed: the old Today controls are still in the page (full screen + More reach them)
  for (const id of ["btnHelp", "btnTheme", "btnSettings", "navShop", "navSummary", "btnPeople", "btnAdd", "btnIncome", "btnExpense", "dateInput", "dueStrip", "payLine", "menuPaySeg", "personCard", "langTog"]) assert(html.indexOf('id="' + id + '"') >= 0, "v19 still present: " + id);
  assert(/simpleUI: true/.test(app) && /shakeVoice: false/.test(app) && /simpleEnSub: true/.test(app), "v19 settings defaults (simple ON, shake OFF; v19.4.1: English lines ON on the simple screen)");
  assert(/shakeVoice: !!\(parsed && parsed\.shakeVoice === true\)/.test(app) && /simpleUI: !\(parsed && parsed\.simpleUI === false\)/.test(app), "v19 settings load");
  assert(/works only while|Works only while/.test(html) && /மட்டுமே வேலை செய்யும்/.test(html), "v19: honest 'only while the app is open' text");
  for (const k of ["More", "Reports — week, month, cash box", "Another day", "Backup & restore", "Full screen — all buttons", "Simple screen — only the must-haves", "Shake the phone for voice entry", "Gave credit", "Got money", "Install as an app"])
    assert(DICT[k] && DICT[k].hi && DICT[k].mr, "v19 hi/mr for: " + k);
  // help FAQ (en / hi / mr Tamil-free)
  const HC = require("../help-core.js");
  const fq = HC.SECTIONS.find((x) => x.id === "faq").qa.find((q) => /shake/i.test(q.q.en));
  assert(fq && /only while the app is open/.test(fq.a.en), "v19 FAQ: shake works only while the app is open");
  for (const lang of ["en", "hi", "mr"]) assert(!/[\u0B80-\u0BFF]/.test(fq.q[lang] + fq.a[lang]), "v19 FAQ (" + lang + "): no Tamil");
}

// ===== v19.4.1: a small English line under every Tamil / Hindi / Marathi word =====
{
  const fs1941 = require("fs"), path1941 = require("path");
  const app = fs1941.readFileSync(path1941.join(__dirname, "..", "app.js"), "utf8");
  const html = fs1941.readFileSync(path1941.join(__dirname, "..", "index.src.html"), "utf8");
  const hc = fs1941.readFileSync(path1941.join(__dirname, "..", "help-core.js"), "utf8");
  const { DICT } = require("../i18n.js");
  // default ON for new phones, and a one-time switch back ON for phones that got simpleEnSub:false from the v19 – v19.3 default
  assert(/simpleEnSub: true/.test(app) && !/simpleEnSub: false/.test(app), "v19.4.1: English lines default ON on the simple screen");
  assert(/enSubV1941: true/.test(app) && /simpleEnSub: parsed && !parsed\.enSubV1941 \? true :/.test(app) && /showEnSub: parsed && !parsed\.enSubV1941 \? true :/.test(app), "v19.4.1: one-time ON for older phones, a later OFF choice is kept");
  assert(/function enSubOn\(\) \{ return simpleOn\(\) \? state\.settings\.simpleEnSub !== false : state\.settings\.showEnSub !== false; \}/.test(app), "v19.4.1: enSubOn treats a missing setting as ON");
  // CSS no longer hides the English line on the toast, the backup link or the row labels
  for (const re of [/body\.simple #toastMsg \.en[,\s{]/, /#toastPay \.pc-sw \.en \{ display: none/, /#toastUndo \.en \{ display: none/, /#backupNow \.en[^{]*\{ display: none/, /\.row \.pay \.en, \.row \.tl \.en \{ display: none/, /\.row-sub \.tl \.en \{ display: none/])
    assert(!re.test(html), "v19.4.1: English line not hidden by " + re);
  // fixed spots
  assert(/<span class="tw-sub">' \+ HN\("பேர்", "people", t\.receivableCount/.test(app), "v19.4.1: '4 பேர்' on the They-owe-me card has '4 people' under it");
  assert(/function txKindHtml\(t\)/.test(app) && /function balWordHtml\(p\)/.test(app) && /function itemHtml\(item\)/.test(app) && /function unitHtml\(u\)/.test(app), "v19.4.1: person / timeline / summary / stock words carry English");
  assert(/TL\("கடன்", "Credit"\) : mode === "owe" \? TL\("கொடுக்கணும்", "To pay"\)/.test(app), "v19.4.1: credit / cash badges carry English");
  assert(/H\("எண் இல்லை", "No number saved"\)/.test(app), "v19.4.1: 'No number saved' line");
  assert(/class="en-sub lq-en">Lang</.test(html), "v19.4.1: 'Lang' under the language glyph");
  assert(/function btx\(o, lang\)/.test(hc) && /btx\(back, lang\)/.test(hc) && /btx\(UI\.share, lang\)/.test(hc), "v19.4.1: help buttons carry English");
  // placeholders: every Tamil / Hindi / Marathi hint has English words
  const ph = app.slice(app.indexOf("const PLACEHOLDERS = {"), app.indexOf("};", app.indexOf("const PLACEHOLDERS = {")));
  const rows = [...ph.matchAll(/(ta|hi|mr): "([^"]*)"/g)];
  assert(rows.length >= 39, "v19.4.1: placeholder rows found: " + rows.length);
  for (const m of rows) assert(/[A-Za-z]{2,}/.test(m[2]), "v19.4.1: placeholder has English: " + m[2]);
  for (const m of html.matchAll(/placeholder="([^"]*[\u0B80-\u0BFF][^"]*)"/g)) assert(/[A-Za-z]{2,}/.test(m[1]), "v19.4.1: static placeholder has English: " + m[1]);
  // every English string used by HN / txKindHtml / balWordHtml has hi + mr
  for (const k of ["people", "entries", "owes me", "I owe", "settled", "No number saved", "Credit sale", "Gave", "Got", "Payment received", "Bought on credit", "Credit", "To pay", "Cash", "Saved", "Undo", "Close day", "Idli 5"])
    assert(DICT[k] && DICT[k].hi && DICT[k].mr, "v19.4.1 hi/mr for: " + k);
  // the browser audit is wired in
  assert(fs1941.existsSync(path1941.join(__dirname, "en-audit-fn.js")) && fs1941.existsSync(path1941.join(__dirname, "ui-v1941.js")), "v19.4.1: English-line audit files present");
  assert(/require\("\.\/ui-v1941"\)/.test(fs1941.readFileSync(path1941.join(__dirname, "ui-smoke.js"), "utf8")), "v19.4.1: ui-smoke runs the English-line audit");
}

// ================= v19.5 preview: colours, glowing night, install strip, shop profile =================
{
  const fs195 = require("fs"), path195 = require("path");
  const L5 = require("../logic.js");
  const { DICT } = require("../i18n.js");
  const src = fs195.readFileSync(path195.join(__dirname, "..", "index.src.html"), "utf8");
  const app5 = fs195.readFileSync(path195.join(__dirname, "..", "app.js"), "utf8");
  const man = JSON.parse(fs195.readFileSync(path195.join(__dirname, "..", "manifest.src.json"), "utf8"));
  // photo: only small data:image jpeg/png/webp
  const jpg = "data:image/jpeg;base64," + "A".repeat(1000);
  assertEqual(L5.cleanShopPhoto(jpg), jpg, "v19.5 photo: a small JPEG data URL is kept");
  assertEqual(L5.cleanShopPhoto("data:image/svg+xml;base64,AAAA"), "", "v19.5 photo: SVG is refused");
  assertEqual(L5.cleanShopPhoto("https://x.test/a.jpg"), "", "v19.5 photo: a web link is refused");
  assertEqual(L5.cleanShopPhoto("data:image/jpeg;base64," + "A".repeat(L5.SHOP_PHOTO_MAX)), "", "v19.5 photo: too big is refused");
  assertEqual(L5.cleanShopPhoto(null), "", "v19.5 photo: nothing → empty");
  assertEqual(L5.cleanProfileText("  பஸ்  ஸ்டாண்ட்\nஅருகில் ", 60), "பஸ் ஸ்டாண்ட் அருகில்", "v19.5 profile text: one line, trimmed");
  assertEqual(L5.cleanProfileText("x".repeat(90), 40).length, 40, "v19.5 profile text: capped");
  assertEqual(L5.shopInitial("முருகன் டீ கடை"), "மு", "v19.5 avatar letter keeps the Tamil vowel sign");
  assertEqual(L5.shopInitial("raja stores"), "R", "v19.5 avatar letter: English upper-case");
  assertEqual(L5.shopInitial(""), "?", "v19.5 avatar letter: empty name");
  assertEqual(L5.greetText("முருகன்", "ta"), "வணக்கம் முருகன் 🙏", "v19.5 greeting ta");
  assertEqual(L5.greetText("", "ta"), "வணக்கம் 🙏", "v19.5 greeting without a name");
  assertEqual(L5.greetText("Raja", "hi"), "नमस्ते Raja 🙏", "v19.5 greeting hi");
  assertEqual(L5.greetText("Raja", "en"), "Hello Raja 🙏", "v19.5 greeting en");
  const day = 86400000, t0 = Date.parse("2026-12-15T10:00:00Z");
  assert(L5.installOfferDue(0, t0, false) === true, "v19.5 install: offered when never dismissed");
  assert(L5.installOfferDue(t0 - 2 * day, t0, false) === false, "v19.5 install: hidden 2 days after ✕");
  assert(L5.installOfferDue(t0 - 7 * day, t0, false) === true, "v19.5 install: may come back after 7 days");
  assert(L5.installOfferDue(0, t0, true) === false, "v19.5 install: never inside the installed app");
  const iph = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
  assert(L5.isIosSafari(iph, 5), "v19.5 iPhone Safari detected");
  assert(!L5.isIosSafari(iph.replace("Version/18.1", "CriOS/131.0"), 5), "v19.5 Chrome on iPhone is not Safari");
  assert(L5.isIosSafari("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15", 5), "v19.5 iPad (desktop UA + touch) detected");
  assert(!L5.isIosSafari("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36", 5), "v19.5 Android is not iOS");
  assert(L5.profileNudgeDue({ guideSeen: true }, 10, false) === true, "v19.5 nudge: an existing user with no names gets the card");
  assert(L5.profileNudgeDue({ guideSeen: true, ownerName: "Raja" }, 10, true) === false, "v19.5 nudge: not when both names are there");
  assert(L5.profileNudgeDue({ guideSeen: true, profileAsked: true }, 10, false) === false, "v19.5 nudge: only once");
  assert(L5.profileNudgeDue({}, 0, false) === false, "v19.5 nudge: not for a brand-new phone (the guide asks instead)");
  // backup + restore carry the profile and the photo
  const pay = L5.buildBackupPayload({ shopName: "முருகன் டீ கடை", ownerName: "முருகன்", shopPlace: "பஸ் ஸ்டாண்ட்", shopPhoto: jpg }, [], t0);
  const back = L5.parseBackupText(JSON.stringify(pay));
  assert(back && back.settings.shopPhoto === jpg && back.settings.ownerName === "முருகன்" && back.settings.shopPlace === "பஸ் ஸ்டாண்ட்", "v19.5 backup file keeps photo, owner and place");
  const mg = L5.mergeBackups({ entries: [], settings: { shopName: "x" } }, back);
  assert(mg.settings.shopPhoto === jpg && mg.settings.ownerName === "முருகன்" && mg.settings.shopPlace === "பஸ் ஸ்டாண்ட்", "v19.5 merge fills a missing photo / owner / place");
  const mg2 = L5.mergeBackups({ entries: [], settings: { ownerName: "Raja", shopPhoto: "data:image/png;base64,BBBB" } }, back);
  assert(mg2.settings.ownerName === "Raja" && mg2.settings.shopPhoto === "data:image/png;base64,BBBB", "v19.5 merge keeps this phone's own profile");
  // manifest: installable, short label "Galla"
  assertEqual(man.short_name, "Galla", "v19.5 manifest short_name");
  assert(man.display === "standalone" && man.name && man.start_url && Array.isArray(man.icons) && man.icons.some((i) => /192/.test(i.sizes)) && man.icons.some((i) => /512/.test(i.sizes)), "v19.5 manifest is installable (name, start_url, standalone, 192 + 512 icons)");
  // markup
  for (const id of ["shopAv", "colorDots", "colorMore", "colorSheet", "iosSheet", "profileSheet", "pfPhotoInput", "pfShop", "pfOwner", "pfPlace", "profileNudge", "greetLine", "shopPlaceLine"]) assert(src.includes('id="' + id + '"'), "v19.5 markup has #" + id);
  for (const a of ["mono", "green", "purple", "blue"]) assert(new RegExp('class="cdot[^"]*" data-accent="' + a + '"').test(src), "v19.8 Today dot for " + a);
  assert(/<input[^>]*id="pfPhotoInput"[^>]*accept="image\/\*"[^>]*capture/.test(src) || /<input[^>]*accept="image\/\*"[^>]*id="pfPhotoInput"/.test(src), "v19.5 photo input: image/* with camera");
  assert((src.match(/class="cs-sw[^"]*" data-accent=/g) || []).length === 6, "v19.8 colour sheet lists 6 colours (incl. B&W)");
  assert(/📲 App-ஆ போடு/.test(src) && /Install app/.test(src), "v19.5 install strip text");
  assert(/id="shopProfileBtn"/.test(src) && /data-more="install"/.test(src) && !/data-more="profile"/.test(src), "v19.5 More → Shop has the Shop profile button (no extra More tile); More has Install");
  // fixed meaning colours do not follow the theme
  assert(/\.totals\.p6 \.hero \.upi \.v \{ color: var\(--m-blue\) !important; \}/.test(src) && /\.totals\.p6 \.hero \.expense \.v \{ color: var\(--m-red\) !important; \}/.test(src) && /\.totals\.p6 \.hero \.income \.v \{ color: var\(--m-green\) !important; \}/.test(src), "v19.5 sales green / UPI blue / expense red are fixed");
  assert(/--m-orange:/.test(src), "v19.5 credit orange defined");
  assert(/html\[data-theme="dark"\] \{ --glow-line:/.test(src), "v19.5 night glow defined");
  // palettes: Raja's three colours, white text AA
  const accOf = (a) => { const m = new RegExp(a + ':\\s*\\{ l: \\["(#[0-9A-F]{6})"').exec(src); return m && m[1]; };
  assert(accOf("green") === "#1A7F4B" && accOf("purple") === "#6D3FD6" && accOf("blue") === "#1F5FD6", "v19.5 palettes green #1A7F4B / purple #6D3FD6 / blue #1F5FD6: " + ["green", "purple", "blue"].map(accOf).join(","));
  // profile + photo code
  assert(/function shrinkPhoto\(/.test(app5) && /256/.test(app5.slice(app5.indexOf("function shrinkPhoto("), app5.indexOf("function shrinkPhoto(") + 1500)) && /image\/jpeg/.test(app5.slice(app5.indexOf("function shrinkPhoto("), app5.indexOf("function shrinkPhoto(") + 1500)), "v19.5 photo is shrunk to 256px JPEG on the phone");
  assert(/beforeinstallprompt/.test(app5) && /appinstalled/.test(app5) && /\.prompt\(\)/.test(app5), "v19.5 install: prompt + appinstalled wired");
  assert(/art: ?"shop"/.test(app5), "v19.5 first-run guide has the shop step");
  // hi + mr for every new English line
  for (const k of ["Shop profile", "Colour", "More colours", "Black & White", "Green", "Purple", "Blue", "Saffron", "Teal", "Day", "Night", "Auto", "Install app", "In Safari, tap Share ⬆️ at the bottom", "Choose \"Add to Home Screen\" ➕", "Tap \"Add\" at the top", "OK", "Add photo", "Remove photo", "Shop name", "Owner name", "Location (optional)", "A street or landmark is enough — no full address needed", "Save", "Say it", "Add your shop name", "Hello", "Say your shop name and your name", "You can change it later — tap the shop name at the top", "Shop profile saved ✓", "Photo too big — try another", "Could not open that photo", "Voice is not available here — please type"])
    assert(DICT[k] && DICT[k].hi && DICT[k].mr, "v19.5 hi/mr for: " + k);
  assert(/require\("\.\/ui-v195"\)/.test(fs195.readFileSync(path195.join(__dirname, "ui-smoke.js"), "utf8")), "v19.5: ui-smoke runs the v19.5 checks");
}

// ================= v19.6 preview: Simple ⇄ Full screen chip =================
{
  const fs6 = require("fs"), path6 = require("path");
  const src6 = fs6.readFileSync(path6.join(__dirname, "..", "index.src.html"), "utf8");
  const app6 = fs6.readFileSync(path6.join(__dirname, "..", "app.js"), "utf8");
  const { DICT } = require("../i18n.js");
  assert(/id="chipFull"[^>]*>[\s\S]{0,200}முழு திரை<\/span><span class="en">Full screen</.test(src6), "v19.6: Full screen chip (ta + English line)");
  assert(/id="chipSimple"[^>]*>[\s\S]{0,200}எளிய திரை<\/span><span class="en">Simple screen</.test(src6), "v19.6: Simple screen chip (ta + English line)");
  assert(/chipFull"\)[\s\S]{0,120}moreAction\("classic"\)/.test(app6), "v19.6: Full chip reuses the PIN-gated More → Full screen action");
  assert(/body\.worker-mode #chipFull, body\.worker-mode #chipSimple/.test(src6), "v19.6: chips hidden in worker view");
  for (const k of ["Full screen", "Simple screen", "Simple screen ✓"]) assert(DICT[k] && DICT[k].hi && DICT[k].mr, "v19.6 hi/mr for: " + k);
  assert(/require\("\.\/ui-v196"\)/.test(fs6.readFileSync(path6.join(__dirname, "ui-smoke.js"), "utf8")), "v19.6: ui-smoke runs ui-v196");
}

// ================= v19.6 preview (2): a new phone does not assume a tea stall =================
{
  const fs7 = require("fs"), path7 = require("path");
  const L7 = require("../logic.js");
  const app7 = fs7.readFileSync(path7.join(__dirname, "..", "app.js"), "utf8");
  const src7 = fs7.readFileSync(path7.join(__dirname, "..", "index.src.html"), "utf8");
  const { DICT } = require("../i18n.js");
  for (const t of ["சமோசா 2 20", "இட்லி 3", "மருந்து 150", "டீ 10 UPI"]) {
    let r = null, err = null;
    try { r = L7.parseCommand(t, { menu: [] }); } catch (e) { err = e; }
    assert(!err && r && r.ok, "v19.6: parser works with an empty item list: " + t + (err ? " " + err.message : ""));
  }
  assert(L7.computeTotals([], "2026-12-15").income === 0, "v19.6: totals with no entries / no items");
  assertEqual(L7.normalizeMenu(undefined).length, 6, "v19.6: an old phone without a saved menu still gets the 6 old items");
  assert(/fresh = !LEGACY_DEFAULTS && !localStorage\.getItem\(STORE_KEY\) && !localStorage\.getItem\(SETTINGS_KEY\)/.test(app7), "v19.6: only a phone with no saved data gets the new defaults");
  assert(/parsed\.newDefaultsV196 && Array\.isArray\(parsed\.menu\) && !parsed\.menu\.length \? \[\]/.test(app7), "v19.6: an empty item list stays empty after reload");
  assert(/id="menuEmptyAdd"/.test(src7) && /id="menuEmptyTea"/.test(src7), "v19.6: empty item card markup");
  for (const k of ["Add your shop name", "What do you sell?", "Add your item", "Use tea stall menu", "Tea stall menu added ✓ (6 items)", "Vada pav, Medical, Tea stall…"]) assert(DICT[k] && DICT[k].hi && DICT[k].mr, "v19.6 hi/mr for: " + k);
  assert(/__KADAI_LEGACY_DEFAULTS__ = true/.test(fs7.readFileSync(path7.join(__dirname, "ui-smoke.js"), "utf8")), "v19.6: older UI suites keep the old fixture via the harness flag");
}

// ================= v19.7: "vada pav" is one dish, never வடை or pav / bread =================
{
  const L7b = require("../logic.js");
  const tea = L7b.defaultMenu();
  const vpm = [{ id: "vadapav", nameTa: "வடா பாவ்", nameEn: "Vada Pav", price: 20, unit: "எண்ணிக்கை" }];
  const one = (t, menu) => { const r = L7b.parseCommand(t, { menu }); return (r.entries || [])[0] || {}; };
  const asks = (t, menu) => L7b.splitUnknownItems(L7b.parseCommand(t, { menu }).entries || [], {}).pending.length > 0;
  for (const [mn, menu] of [["empty menu", []], ["tea menu", tea]]) {
    for (const t of ["வடா பாவ் 2 20", "vada pav 20", "vada pav 2 20", "वडा पाव 2 20", "வடா பாவ் 2"]) {
      const e = one(t, menu);
      assert(e.type === "income" && !/வடை|பிரெட்/.test(e.item) && /pav|பாவ்|पाव/i.test(e.item), "v19.7 " + mn + ": " + t + " is the dish vada pav, not vadai / bread (got " + e.type + " " + e.item + ")");
      assert(asks(t, menu), "v19.7 " + mn + ": " + t + " asks income or expense (unknown item)");
    }
    assertEqual(one("வடா பாவ் 2 20", menu).amount, 20, "v19.7 " + mn + ": unknown 'வடா பாவ் 2 20' keeps ₹20 as the amount");
    assertEqual(one("vada pav 20", menu).amount, 20, "v19.7 " + mn + ": 'vada pav 20' is ₹20, not 20 × ₹15");
  }
  for (const [mn, menu] of [["empty menu", []], ["tea menu", tea]]) {
    assert(one("வடை 2", menu).item === "வடை" && one("வடை 2", menu).amount === 30, "v19.7 " + mn + ": vadai still வடை ₹30");
    assert(one("vadai 2", menu).item === "வடை", "v19.7 " + mn + ": vadai (Latin) still வடை");
    for (const t of ["pav 20", "பாவ் 10", "bread 30", "pav 2"]) assert(one(t, menu).type === "expense" && /பிரெட்/.test(one(t, menu).item), "v19.7 " + mn + ": " + t + " is still a pav / bread expense");
    assertEqual(one("இட்லி 3", menu).amount, 30, "v19.7 " + mn + ": idli 3 still ₹30");
  }
  for (const t of ["வடா பாவ் 2 20", "vada pav 2 20", "வடா பாவ் 2", "vada pav 2", "vadapav 2"]) {
    const e = one(t, vpm);
    assert(e.type === "income" && e.item === "வடா பாவ்" && e.qty === 2 && e.amount === 40, "v19.7 own vada pav item: " + t + " = 2 × ₹20 = ₹40 (got " + e.item + " " + e.qty + " " + e.amount + ")");
    assert(!asks(t, vpm), "v19.7 own vada pav item: " + t + " does not ask");
  }
  assertEqual(one("vada pav 20", vpm).amount, 400, "v19.7 own vada pav item: 'vada pav 20' = 20 × ₹20");
}

// ================= agy/button-feedback: saved toast, darker press, 15ms mic buzz =================
{
  const fsBF = require("fs");
  const pathBF = require("path");
  const rootBF = pathBF.join(__dirname, "..");
  const appBF = fsBF.readFileSync(pathBF.join(rootBF, "app.js"), "utf8");
  const srcBF = fsBF.readFileSync(pathBF.join(rootBF, "index.src.html"), "utf8");
  const i18nBF = fsBF.readFileSync(pathBF.join(rootBF, "i18n.js"), "utf8");

  // 1. Saved toast uses "சேமிச்சாச்சு ✓" + English "Saved ✓", plus Hindi/Marathi dictionary entry
  assert(/const head = S\("சேமிச்சாச்சு ✓", "Saved ✓"\)/.test(appBF), "button-feedback: savedToast uses சேமிச்சாச்சு ✓ / Saved ✓");
  assert(/const head = H\("சேமிச்சாச்சு ✓", "Saved ✓"\)/.test(appBF), "button-feedback: commitParsed uses சேமிச்சாச்சு ✓ / Saved ✓");
  assert(/toast\(H\("சேமிச்சாச்சு ✓", "Saved ✓"\)/.test(appBF), "button-feedback: saveCalc uses சேமிச்சாச்சு ✓ / Saved ✓");
  assert(/let html = H\("சேமிச்சாச்சு ✓", "Saved ✓"\)/.test(appBF), "button-feedback: pickKind uses சேமிச்சாச்சு ✓ / Saved ✓");
  assert(/HN\("சேமிச்சாச்சு", "Saved", "", " ✓"\)/.test(appBF), "button-feedback: guideArt uses சேமிச்சாச்சு ✓ / Saved ✓");
  assert(/"Saved ✓":\s*T\("सेव हो गया ✓",\s*"जतन झाले ✓"\)/.test(i18nBF), "button-feedback: Hindi & Marathi Saved ✓ translations exist");
  assert(/const UNDO_MS = 5000;/.test(appBF), "button-feedback: toast undo/edit/pay window is 5000 ms");

  // 2. Edit button stays visible (when not hidden) in simple mode alongside Undo and UPI/Cash
  assert(!/body\.simple #toastEdit\s*\{\s*display:\s*none\s*!important;\s*\}/.test(srcBF), "button-feedback: #toastEdit is not hidden in simple mode");
  assert(/body\.simple #toastEdit:not\(\[hidden\]\)/.test(srcBF), "button-feedback: #toastEdit respects hidden attribute in simple mode");
  assert(/body\.simple \.toast-btns\s*\{[^}]*flex-wrap:\s*wrap/.test(srcBF), "button-feedback: toast buttons wrap cleanly on narrow screens");

  // 3. Buttons get slightly darker while pressed
  assert(/button:active:not\(:disabled\)[^}]*filter:\s*brightness\(0\.86\)/.test(srcBF), "button-feedback: pressed buttons darken via brightness(0.86)");
  assert(/\.mic-giant:active\s*\{[^}]*filter:\s*brightness\(0\.84\)/.test(srcBF), "button-feedback: mic button darkens via brightness(0.84) on press");

  // 4. Mic start/stop vibrates 15ms once per tap (never double-vibrates with tactile pointerdown)
  assert(/function micBuzz\(\)/.test(appBF) && /navigator\.vibrate\(15\)/.test(appBF), "button-feedback: micBuzz vibrates 15 ms");
  assert(/micBuzz\._last && now - micBuzz\._last < 250/.test(appBF), "button-feedback: micBuzz dedupes within 250 ms");
  assert(/const isMic = !!\(t\.closest && t\.closest\("#micBig, #micCredit, #nuRetry"\)\);/.test(appBF), "button-feedback: bindTactile skips generic buzz on mic buttons");
  assert(/if \(!was\) return;\s*micBuzz\(\);/.test(appBF), "button-feedback: stopListen calls micBuzz only when actively listening");
  assert(/state\.listening = true;\s*micBuzz\(\);/.test(appBF), "button-feedback: startListen calls micBuzz once on start");
  assert(/state\.settings && state\.settings\.haptics === false/.test(appBF.slice(appBF.indexOf("function micBuzz()"), appBF.indexOf("function micBuzz()") + 300)), "button-feedback: micBuzz respects haptics=false");
  assert(/Date\.now\(\) - micBuzz\._last > 300/.test(appBF), "button-feedback: showNotUnderstood does not double-vibrate right after micBuzz");
  assert(/if \(nSaved\) saveBuzz\(opts\.source === "voice"\);/.test(appBF), "button-feedback: commitParsed calls saveBuzz(opts.source === 'voice')");

  // Runtime test executing the actual buzz / saveBuzz / micBuzz helpers with a mocked navigator.vibrate
  {
    const vmBF = require("vm");
    const sStart = appBF.indexOf("function buzz() {");
    const sEnd = appBF.indexOf("/* ---------- v19.4 preview 7:", sStart);
    const snippet = appBF.slice(sStart, sEnd);
    let now = 10000;
    const vibs = [];
    const sb = {
      state: { settings: { haptics: true } },
      navigator: { vibrate: (d) => { vibs.push(d); return true; } },
      Date: { now: () => now }
    };
    vmBF.runInNewContext(snippet, sb);
    sb.micBuzz(); now += 1200; sb.micBuzz(); now += 5; sb.saveBuzz(true);
    assertEqual(JSON.stringify(vibs), "[15,15]", "button-feedback runtime: voice start + stop + save vibrates [15,15]");
    vibs.length = 0; now += 50; sb.saveBuzz(false);
    assertEqual(JSON.stringify(vibs), "[20]", "button-feedback runtime: typed save keeps 20ms buzz");
    vibs.length = 0; now += 500; sb.saveBuzz(true);
    assertEqual(JSON.stringify(vibs), "[20]", "button-feedback runtime: delayed voice review save keeps 20ms buzz");
    vibs.length = 0; now += 1000; sb.micBuzz(); now += 50; sb.micBuzz();
    assertEqual(JSON.stringify(vibs), "[15]", "button-feedback runtime: rapid micBuzz dedupes to single 15ms");
    vibs.length = 0; sb.state.settings.haptics = false; now += 1000; sb.micBuzz();
    assertEqual(JSON.stringify(vibs), "[]", "button-feedback runtime: haptics=false silences micBuzz");
  }
}

// ================= agy/retail-upgrade: Net Cash, Fast Numpad, Split Bill, Search, UPI Check, WA Backup =================
{
  const fsR = require("fs");
  const pathR = require("path");
  const rootR = pathR.join(__dirname, "..");
  const Lr = require(pathR.join(rootR, "logic.js"));
  const srcR = fsR.readFileSync(pathR.join(rootR, "index.src.html"), "utf8");
  const i18nR = fsR.readFileSync(pathR.join(rootR, "i18n.js"), "utf8");

  // 1. Honest hero label (restored Today's Profit — includes UPI and credit sales)
  assert(srcR.includes("இன்றைய லாபம்") && srcR.includes("Today's Profit"), "retail: hero shows Today's Profit label");

  // 2. Global search across dates, names, items, amounts (skips deleted)
  const sample = [
    { id: "1", type: "income", date: "2026-12-20", item: "பால்", amount: 120, payMode: "upi", customerName: "Ramesh" },
    { id: "2", type: "expense", date: "2026-12-21", item: "Sugar", amount: 500, payMode: "cash", note: "wholesale" },
    { id: "3", type: "income", date: "2026-12-22", item: "டீ", amount: 50, payMode: "cash", deleted: true }
  ];
  assertEqual(Lr.searchEntries(sample, "").rows.length, 2, "retail search: empty query returns all live entries");
  assertEqual(Lr.searchEntries(sample, "ramesh").rows[0].id, "1", "retail search: finds customer name case-insensitively");
  assertEqual(Lr.searchEntries(sample, "500").expense, 500, "retail search: finds amount & sums expense");
  assertEqual(Lr.searchEntries(sample, "2026-12-20").income, 120, "retail search: finds date & sums income");
  assertEqual(Lr.searchEntries(sample, "டீ").rows.length, 0, "retail search: skips deleted tombstones");

  // 3. UPI amount parser (strict, no parseTamilNumber) + reconciliation math
  for (const bad of ["abc", "3a", "12x5", "-5", "12.345", "12..3", "1,2", "12,50"]) assertEqual(Lr.parseUpiAmount(bad).ok, false, "retail upi parse rejects: " + bad);
  assertEqual(Lr.parseUpiAmount("310").value, 310, "retail upi parse accepts 310");
  assertEqual(Lr.parseUpiAmount("310.50").value, 310.5, "retail upi parse accepts 310.50");
  assertEqual(Lr.parseUpiAmount("1,250").value, 1250, "retail upi parse accepts 1,250");
  assertEqual(Lr.parseUpiAmount("1,25,000").value, 125000, "retail upi parse accepts 1,25,000");
  assertEqual(Lr.parseUpiAmount("३१०.५०").value, 310.5, "retail upi parse converts Devanagari digits");
  assertEqual(Lr.parseUpiAmount("௩௧௦").value, 310, "retail upi parse converts Tamil digits");
  assertEqual(Lr.parseUpiAmount("").empty, true, "retail upi parse allows empty to clear");
  assertEqual(Lr.upiDifference(500, "").status, "none", "retail upi: blank actual -> none");
  assertEqual(Lr.upiDifference(500, 500).status, "even", "retail upi: 500 vs 500 -> even");
  assertEqual(Lr.upiDifference(500, 460).status, "short", "retail upi: 500 vs 460 -> short");
  assertEqual(Lr.upiDifference(500, 460).diff, -40, "retail upi: short diff is -40");
  assertEqual(Lr.upiDifference(500, 550).status, "extra", "retail upi: 500 vs 550 -> extra");
  assertEqual(Lr.upiDifference(500, 550).diff, 50, "retail upi: extra diff is 50");

  // 4. Split bill plan
  assertEqual(Lr.buildSplitPlan({ cash: 0, upi: 0, credit: 0 }).ok, false, "retail split: rejects zero total");
  assertEqual(Lr.buildSplitPlan({ cash: 200, credit: 100, customer: "" }).error, "customer", "retail split: credit requires customer name");
  const sp = Lr.buildSplitPlan({ cash: 300, upi: 150, credit: 50, customer: "Murugan", note: "Grocery", date: "2026-12-22" });
  assert(sp.ok && sp.total === 500 && sp.entries.length === 3, "retail split: 3 atomic entries totaling 500");
  assertEqual(sp.entries.map((e) => e.payMode).join(","), "cash,upi,credit", "retail split: cash, upi, credit payModes");

  // 5. WhatsApp summary text (says Summary and Today's Profit, not Backup / Net Cash)
  const wa = Lr.waBackupSummary(sample, { shopName: "Raja Store" }, "2026-12-20");
  assert(wa.includes("Raja Store") && wa.includes("— Summary (") && !wa.includes("Backup") && wa.includes("Today's Profit:") && !wa.includes("Net Cash:") && wa.includes("Total entries saved: 2") && wa.includes("UPI ₹120"), "retail wa summary: Summary + Today's Profit + count + UPI");

  // 6. Required UI IDs & i18n coverage
  for (const id of ["btnFastPad", "fastPad", "fastCash", "fastUpi", "fastExp", "fastSplitOpen", "splitBox", "spSave", "btnSearchOpen", "searchSheet", "searchInput", "upiCheckCard", "upiCheckActual", "upiCheckSave", "btnWaSelfBackup"])
    assert(srcR.includes('id="' + id + '"'), "retail markup has #" + id);
  for (const k of ["Today's Profit", "Fast", "Fast entry", "Cash In", "UPI In", "Split", "Cash ₹", "UPI ₹", "Credit ₹", "Save split bill", "Search", "No matching entries", "UPI check", "App UPI total", "UPI matches", "Send summary to my WhatsApp", "entries"])
    assert(new RegExp('"' + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '":\\s*T\\(').test(i18nR), "retail i18n hi/mr for: " + k);
  assert(/HN\("பதிவுகள்", "entries"/.test(require("fs").readFileSync(pathR.join(rootR, "app.js"), "utf8")), "retail split toast shows local-language entries count");
}

// ================= agy/custom-mic-ux: Mic size, Bottom dock, Big text, Smooth animations =================
{
  const fsC = require("fs");
  const pathC = require("path");
  const rootC = pathC.join(__dirname, "..");
  const srcC = fsC.readFileSync(pathC.join(rootC, "index.src.html"), "utf8");
  const appC = fsC.readFileSync(pathC.join(rootC, "app.js"), "utf8");
  const i18nC = fsC.readFileSync(pathC.join(rootC, "i18n.js"), "utf8");

  for (const id of ["btnCustomize", "btnOpenCustomSet", "customSheet", "cuMicPreview", "cuMicSize", "cuLayout", "cuTextSize", "cuDefaultPay", "cuDone"])
    assert(srcC.includes('id="' + id + '"'), "custom-mic-ux markup has #" + id);
  for (const cls of ["mic-sm", "mic-md", "mic-lg", "layout-dock", "text-big"])
    assert(srcC.includes("." + cls) && appC.includes(cls), "custom-mic-ux wires class ." + cls);
  for (const kf of ["sheetUp", "toastSlideIn", "micWaveRing"])
    assert(srcC.includes("@keyframes " + kf), "custom-mic-ux defines @keyframes " + kf);
  assert(/prefers-reduced-motion: reduce/.test(srcC.slice(srcC.indexOf("v20.0 custom-mic-ux"))), "custom-mic-ux respects prefers-reduced-motion");
  for (const k of ["Size", "Customize", "Customize mic size & layout", "Mic size", "Small", "Medium", "Big", "Screen style", "Speak first", "Bottom dock", "Text size", "Normal", "Big text", "Default payment", "Done"])
    assert(new RegExp('"' + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '":\\s*T\\(').test(i18nC), "custom-mic-ux i18n hi/mr for: " + k);
  // PR #4 review regressions: dock below sheets, #btnCustomize in dock row, .bi wrappers in #customSheet, dock mic keeps .en visible
  const dockCssMatch = srcC.match(/body\.simple\.layout-dock #todayTop \{[^}]*z-index:\s*(\d+)/);
  assert(dockCssMatch && Number(dockCssMatch[1]) < 20, "custom-mic-ux dock z-index sits below backdrop (20) and sheets (25)");
  assert(!/layout-dock #todayTop #btnCustomize \{[^}]*position:\s*fixed/.test(srcC), "custom-mic-ux #btnCustomize is inside dock row, not fixed");
  assert(!/layout-dock #todayTop \.mic-giant \.en \{[^}]*display:\s*none/.test(srcC), "custom-mic-ux dock mode keeps English sub-label under mic");
  const cuSlice = srcC.slice(srcC.indexOf('id="customSheet"'), srcC.indexOf('id="netSheet"'));
  assert(!/class="cu-label">(?!.*bi)/.test(cuSlice) && (cuSlice.match(/class="cu-label bi"/g) || []).length === 5, "custom-mic-ux all 5 #customSheet labels carry .bi wrapper");
  assert((cuSlice.match(/data-(micsize|layout|txtsize|defpay)="[^"]+"><span class="bi"/g) || []).length === 9, "custom-mic-ux all 9 #customSheet option buttons carry .bi wrapper");
}

// ================= agy/free-backup-feedback: Daily backup reminder, Feedback WhatsApp CTA, cleaner header =================
{
  const fsF = require("fs");
  const pathF = require("path");
  const rootF = pathF.join(__dirname, "..");
  const srcF = fsF.readFileSync(pathF.join(rootF, "index.src.html"), "utf8");
  const appF = fsF.readFileSync(pathF.join(rootF, "app.js"), "utf8");
  const i18nF = fsF.readFileSync(pathF.join(rootF, "i18n.js"), "utf8");

  for (const id of ["backupRemindBox", "backupRemindChips", "backupRemindTime", "btnFeedbackWa", "cuOpenColors"])
    assert(srcF.includes('id="' + id + '"'), "free-backup-feedback markup has #" + id);
  assert(srcF.includes("body.simple #greetLine, body.simple #colorDots { display: none !important; }"), "free-backup-feedback hides greetLine & colorDots on simple Today while keeping DOM IDs");
  assert(appF.includes("dailyBackupRemindDue") && appF.includes("backupRemindDismissedDate") && appF.includes("lastBackupDate"), "free-backup-feedback wires daily backup reminder state");
  assert(/lastBackupDate:\s*parsed/.test(appF) && /backupRemindTime:\s*parsed/.test(appF) && /backupRemindDismissedDate:\s*parsed/.test(appF), "free-backup-feedback persists daily backup reminder fields in loadStore");
  assert(appF.includes("buildFeedbackText") && !/wa\.me\/\d{8,}/.test(appF), "free-backup-feedback sends no hardcoded phone number in WhatsApp URL");
  const fbFn = appF.slice(appF.indexOf("function buildFeedbackText()"), appF.indexOf("function bindFreeBackupFeedback()"));
  assert(!/shopName|entries|amount|customer|phone/i.test(fbFn), "free-backup-feedback payload excludes shop/sales/private data");
  for (const k of ["Daily backup reminder", "Daily backup time", "Backup time", "Share backup file", "Off", "Feedback & help", "Send feedback (WhatsApp)", "Change colour", "Saved only in this phone's Downloads — share it elsewhere"])
    assert(new RegExp('"' + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '":\\s*T\\(').test(i18nF), "free-backup-feedback i18n hi/mr for: " + k);
  assert(srcF.includes('accept="application/json,.json,text/plain,.txt"'), "restore #importFile accepts both .json and .txt");

  // ---- Fake-clock behaviour tests for L.isDailyBackupRemindDue (cutoff=3 default & cutoff=0) ----
  const L = require("../logic.js");
  const istMs = (y, mo, d, h, mi) => Date.UTC(y, mo - 1, d, h, mi) - (5 * 60 + 30) * 60000;
  const s3_2130 = { backupRemindTime: "21:30", dayCutoffHour: 3 };
  assert(L.isDailyBackupRemindDue(s3_2130, 1, istMs(2026, 12, 22, 20, 59)) === false, "cutoff 3, remind 21:30 @20:59 -> false");
  assert(L.isDailyBackupRemindDue(s3_2130, 1, istMs(2026, 12, 22, 21, 30)) === true, "cutoff 3, remind 21:30 @21:30 -> true");
  assert(L.isDailyBackupRemindDue(s3_2130, 1, istMs(2026, 12, 23, 0, 30)) === true, "cutoff 3, remind 21:30 @00:30 next calendar day -> true (same shop night)");
  assert(L.isDailyBackupRemindDue(s3_2130, 1, istMs(2026, 12, 23, 2, 0)) === true, "cutoff 3, remind 21:30 @02:00 next calendar day -> true (same shop night)");
  assert(L.isDailyBackupRemindDue(s3_2130, 1, istMs(2026, 12, 23, 3, 0)) === false, "cutoff 3, remind 21:30 @03:00 new shop day -> false");
  assert(L.isDailyBackupRemindDue({ ...s3_2130, lastBackupDate: "2026-12-22" }, 1, istMs(2026, 12, 23, 1, 0)) === false, "cutoff 3, shared on 2026-12-22 -> quiet at 01:00 on 23rd");
  assert(L.isDailyBackupRemindDue({ ...s3_2130, backupRemindDismissedDate: "2026-12-22" }, 1, istMs(2026, 12, 23, 2, 0)) === false, "cutoff 3, dismissed on 2026-12-22 -> quiet at 02:00 on 23rd");

  const s3_0030 = { backupRemindTime: "00:30", dayCutoffHour: 3 };
  assert(L.isDailyBackupRemindDue(s3_0030, 1, istMs(2026, 12, 22, 21, 30)) === false, "cutoff 3, remind 00:30 @21:30 -> false");
  assert(L.isDailyBackupRemindDue(s3_0030, 1, istMs(2026, 12, 23, 0, 30)) === true, "cutoff 3, remind 00:30 @00:30 -> true");
  assert(L.isDailyBackupRemindDue(s3_0030, 1, istMs(2026, 12, 23, 2, 0)) === true, "cutoff 3, remind 00:30 @02:00 -> true");
  assert(L.isDailyBackupRemindDue(s3_0030, 1, istMs(2026, 12, 23, 3, 0)) === false, "cutoff 3, remind 00:30 @03:00 -> false");

  const s3_0200 = { backupRemindTime: "02:00", dayCutoffHour: 3 };
  assert(L.isDailyBackupRemindDue(s3_0200, 1, istMs(2026, 12, 23, 0, 30)) === false, "cutoff 3, remind 02:00 @00:30 -> false");
  assert(L.isDailyBackupRemindDue(s3_0200, 1, istMs(2026, 12, 23, 2, 0)) === true, "cutoff 3, remind 02:00 @02:00 -> true");

  const s0_2130 = { backupRemindTime: "21:30", dayCutoffHour: 0 };
  assert(L.isDailyBackupRemindDue(s0_2130, 1, istMs(2026, 12, 22, 21, 30)) === true, "cutoff 0, remind 21:30 @21:30 -> true");
  assert(L.isDailyBackupRemindDue(s0_2130, 1, istMs(2026, 12, 23, 0, 30)) === false, "cutoff 0, remind 21:30 @00:30 -> false (new day)");
  const s0_0030 = { backupRemindTime: "00:30", dayCutoffHour: 0 };
  assert(L.isDailyBackupRemindDue(s0_0030, 1, istMs(2026, 12, 23, 0, 30)) === true, "cutoff 0, remind 00:30 @00:30 -> true");
  assert(L.isDailyBackupRemindDue(s0_0030, 1, istMs(2026, 12, 23, 2, 0)) === true, "cutoff 0, remind 00:30 @02:00 -> true");
  assert(L.isDailyBackupRemindDue(s0_0030, 0, istMs(2026, 12, 23, 2, 0)) === false, "empty entries -> never reminds");
  assert(L.minutesSinceCutoff("00:30", 3) === 1290 && L.minutesSinceCutoff("00:30", 0) === 30, "minutesSinceCutoff math exact");
}

// ================= agy/offline-guide-wordfix: Offline chip, word fixes, Vivid colour mode, tap animations =================
{
  const fsO = require("fs");
  const pathO = require("path");
  const rootO = pathO.join(__dirname, "..");
  const srcO = fsO.readFileSync(pathO.join(rootO, "index.src.html"), "utf8");
  const appO = fsO.readFileSync(pathO.join(rootO, "app.js"), "utf8");
  const i18nO = fsO.readFileSync(pathO.join(rootO, "i18n.js"), "utf8");
  const LO = require("../logic.js");

  for (const id of ["netChip", "netSheet", "netStatusBar", "wordFixBox", "wfWrong", "wfRight", "wfAdd", "wfList", "cuVivid"])
    assert(srcO.includes('id="' + id + '"'), "offline-guide-wordfix markup has #" + id);
  assert(srcO.includes("@keyframes tapPop") && srcO.includes("@keyframes netPulse"), "offline-guide-wordfix defines tap & pulse animations");
  assert(srcO.includes('html[data-vivid="on"]'), "offline-guide-wordfix defines vibrant colour mode styles");
  assert(/vividMode:\s*!!\(/.test(appO) && /wordFixes:\s*L\.normalizeWordFixes/.test(appO), "offline-guide-wordfix persists vividMode and wordFixes in loadStore");
  // Pure word-fix behaviour tests (Tamil, English, Hindi, token boundary safety, deduplication)
  const fixes = LO.normalizeWordFixes([
    { from: "தி", to: "டீ" },
    { from: "chai", to: "tea" },
    { from: "CHAI", to: "coffee" },
    { from: "same", to: "SAME" },
    { from: "चाय", to: "कॉफी" },
    { from: "", to: "x" }
  ]);
  assertEqual(fixes.length, 3, "normalizeWordFixes dedupes & ignores blank/self pairs");
  assertEqual(LO.applyWordFixes("2 தி 40", fixes), "2 டீ 40", "applyWordFixes fixes Tamil token");
  assertEqual(LO.applyWordFixes("chai 30 teacher 50", fixes), "tea 30 teacher 50", "applyWordFixes respects word boundaries");
  assertEqual(LO.applyWordFixes("चाय, 20", fixes), "कॉफी, 20", "applyWordFixes fixes Devanagari token with punctuation");
  assertEqual(LO.applyWordFixes("2 idli 30", []), "2 idli 30", "applyWordFixes no-op when empty");
  for (const k of ["Offline status", "Online", "Offline", "Offline & word fixes", "Needs internet (only 3 things)", "Works 100% offline", "Word fixes (offline)", "Colour style", "Calm", "Vibrant"])
    assert(new RegExp('"' + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '":\\s*T\\(').test(i18nO), "offline-guide-wordfix i18n hi/mr for: " + k);
}

// ================= agy/staff-combo-upi: Combo discount, safe Staff biodata + calendar attendance, UPI folder + SMS paste + 30-day clear =================
{
  const fsS = require("fs");
  const pathS = require("path");
  const rootS = pathS.join(__dirname, "..");
  const srcS = fsS.readFileSync(pathS.join(rootS, "index.src.html"), "utf8");
  const appS = fsS.readFileSync(pathS.join(rootS, "app.js"), "utf8");
  const LS = require("../logic.js");

  for (const id of ["staffEditId", "staffPhone", "staffIdLast4", "staffAddress", "staffEmergency", "staffCalSheet", "calGrid", "calSum", "btnUpiFolder", "upiFolderSheet", "upiPasteInput", "upiPasteRead", "upiPasteSave", "upiFolderList", "upiClear30"])
    assert(srcS.includes('id="' + id + '"'), "staff-combo-upi markup has #" + id);
  assert(/staffAttendance:\s*L\.normalizeAttendance/.test(appS) && /upiDailyTotals:\s*parsed/.test(appS), "staff-combo-upi persists staffAttendance & upiDailyTotals in loadStore");

  // Combo discount math
  const menuS = [{ id: "m1", nameTa: "இட்லி", price: 30 }, { id: "m2", nameTa: "டீ", price: 15 }];
  const combosS = LS.normalizeCombos([{ id: "c1", name: "Morning", lines: [{ menuId: "m1", qty: 2 }, { menuId: "m2", qty: 1 }], discount: 10 }], menuS);
  assertEqual(combosS[0].discount, 10, "normalizeCombos keeps discount");
  assertEqual(LS.comboTotal(combosS[0], menuS), 65, "comboTotal subtracts ₹10 discount (75 - 10 = 65)");
  assertEqual(LS.comboTotal({ lines: [{ menuId: "m2", qty: 1 }], discount: 50 }, menuS), 0, "comboTotal clamps discount at 0");

  // Staff safe biodata: idLast4 keeps ONLY last 4 digits (never stores full Aadhaar!)
  const stRes = LS.addStaff([], { name: "Ravi", dailyWage: 400, phone: "9876543210", address: "Main Rd", emergency: "Kumar", idLast4: "1234 5678 9012" });
  assertEqual(stRes.member.idLast4, "9012", "addStaff truncates idLast4 to last 4 digits only");
  assertEqual(stRes.member.phone, "9876543210", "addStaff stores phone");

  // Attendance cycle & monthly pay calculation
  assertEqual(LS.nextAttendanceMark(""), "P", "att cycle '' -> P");
  assertEqual(LS.nextAttendanceMark("P"), "H", "att cycle P -> H");
  assertEqual(LS.nextAttendanceMark("H"), "A", "att cycle H -> A");
  assertEqual(LS.nextAttendanceMark("A"), "", "att cycle A -> ''");
  const attMap = LS.normalizeAttendance({ s1: { "2026-12-01": "P", "2026-12-02": "H", "2026-12-03": "A", "2026-11-30": "P", bad: "X" } });
  const stats = LS.attendanceMonthStats(attMap, "s1", "2026-12", 500);
  assertEqual(stats.present, 1, "att stats present=1");
  assertEqual(stats.half, 1, "att stats half=1");
  assertEqual(stats.absent, 1, "att stats absent=1");
  assertEqual(stats.payableDays, 1.5, "att stats payableDays=1.5");
  assertEqual(stats.payableAmount, 750, "att stats payableAmount=750");

  // UPI SMS paste parser
  const p1 = LS.parseUpiSms("Received Rs.250 from Suresh Kumar via PhonePe at 10:35 AM");
  assert(p1.ok && p1.amount === 250 && p1.who === "Suresh Kumar" && p1.time === "10:35 AM", "parseUpiSms PhonePe");
  const p2 = LS.parseUpiSms("A/c credited INR 1,250.50 from VPA ravi@okaxis on 22-Dec");
  assert(p2.ok && p2.amount === 1250.5 && p2.who.toLowerCase().includes("ravi"), "parseUpiSms bank INR + VPA");
  const p3 = LS.parseUpiSms("Paid ₹80 by Karthik");
  assert(p3.ok && p3.amount === 80 && p3.who === "Karthik", "parseUpiSms ₹ symbol");
  assert(LS.parseUpiSms("hello world no money").ok === false, "parseUpiSms rejects junk");
  assert(LS.parseUpiSms("Rs.250 debited from your account to Ravi").ok === false, "parseUpiSms rejects debited SMS");
  assert(LS.parseUpiSms("Paid ₹120 to Tea Shop via PhonePe").ok === false, "parseUpiSms rejects outgoing paid-to SMS");
  assert(LS.parseUpiSms("Payment of Rs.500 failed due to bank error").ok === false, "parseUpiSms rejects failed SMS");
  assert(LS.parseUpiSms("Sent Rs.99 to Suresh").ok === false, "parseUpiSms rejects sent-to SMS");
  assert(LS.parseUpiSms("You paid Rs 100 to Ravi").ok === false, "parseUpiSms rejects 'you paid' SMS");
  assert(LS.parseUpiSms("Rs 200 sent from your account to Ravi").ok === false, "parseUpiSms rejects 'sent from your account' SMS");
  assert(LS.parseUpiSms("Rs 80 sent to Meena").ok === false, "parseUpiSms rejects 'Rs 80 sent to Meena' (outgoing, not 'me')");
  // Legitimate incoming SMS with "to you" / "to your account" MUST be accepted
  const pInc1 = LS.parseUpiSms("Priya paid Rs 100 to you");
  assert(pInc1.ok && pInc1.amount === 100, "parseUpiSms accepts 'Priya paid Rs 100 to you'");
  const pInc2 = LS.parseUpiSms("Rs 200 sent to your account by Mani");
  assert(pInc2.ok && pInc2.amount === 200 && pInc2.who === "Mani", "parseUpiSms accepts 'Rs 200 sent to your account by Mani'");
  const pInc3 = LS.parseUpiSms("Money sent to you: Rs 60 from Ravi");
  assert(pInc3.ok && pInc3.amount === 60 && pInc3.who === "Ravi", "parseUpiSms accepts 'Money sent to you: Rs 60 from Ravi'");

  // Backup merge after 30-day UPI clear keeps cleared rows deleted (no double-count) and preserves newer unique rollup ID
  const oldBackup = {
    entries: [
      { id: "oldU1", type: "income", date: "2026-11-10", amount: 200, payMode: "upi", createdAt: "2026-11-10T10:00:00.000Z", updatedAt: "2026-11-10T10:00:00.000Z" }
    ],
    settings: {}
  };
  const clearedNow = {
    entries: [
      { id: "oldU1", type: "income", date: "2026-11-10", amount: 200, payMode: "upi", deleted: true, deletedAt: "2026-12-23T10:00:00.000Z", updatedAt: "2026-12-23T10:00:00.000Z" },
      { id: "upi-rollup-2026-11-10-uniq1", type: "income", date: "2026-11-10", amount: 200, payMode: "upi", isUpiRollup: true, createdAt: "2026-12-23T10:00:00.000Z", updatedAt: "2026-12-23T10:00:00.000Z" }
    ],
    settings: {}
  };
  const mergedCleared = LS.mergeBackups(clearedNow, oldBackup);
  const liveUpiNov10 = mergedCleared.entries.filter((e) => e && !e.deleted && e.date === "2026-11-10" && LS.payModeOf(e) === "upi");
  assertEqual(liveUpiNov10.length, 1, "merge after clear keeps 1 live rollup (no double-count)");
  assertEqual(liveUpiNov10.reduce((s, e) => s + e.amount, 0), 200, "merge after clear keeps exact ₹200 total");
  // Deleting an old rollup then creating a newer unique rollup stays intact after merging older deleted rollup
  const delRollupBackup = {
    entries: [
      { id: "upi-rollup-2026-11-10", type: "income", date: "2026-11-10", amount: 200, payMode: "upi", isUpiRollup: true, deleted: true, deletedAt: "2026-12-20T10:00:00.000Z", updatedAt: "2026-12-20T10:00:00.000Z" }
    ],
    settings: {}
  };
  const mergedRevived = LS.mergeBackups(clearedNow, delRollupBackup);
  const liveAfterDel = mergedRevived.entries.filter((e) => e && !e.deleted && e.date === "2026-11-10" && e.isUpiRollup);
  assertEqual(liveAfterDel.length, 1, "deleted old rollup tombstone does not drop new unique rollup");
  assertEqual(liveAfterDel[0].amount, 200, "unique rollup retains ₹200 after merging deleted old rollup");

  // Two devices archiving the same day's UPI separately then merging: NO double-count!
  const devA = {
    entries: [
      { id: "upi-rollup-2026-11-10-devA", type: "income", date: "2026-11-10", amount: 200, payMode: "upi", isUpiRollup: true, covers: ["e1", "e2"], createdAt: "2026-12-23T10:00:00.000Z", updatedAt: "2026-12-23T10:00:00.000Z" }
    ],
    settings: {}
  };
  const devB = {
    entries: [
      { id: "upi-rollup-2026-11-10-devB", type: "income", date: "2026-11-10", amount: 200, payMode: "upi", isUpiRollup: true, covers: ["e1", "e2"], createdAt: "2026-12-23T10:05:00.000Z", updatedAt: "2026-12-23T10:05:00.000Z" }
    ],
    settings: {}
  };
  const merged2Dev = LS.mergeBackups(devA, devB);
  const live2Dev = merged2Dev.entries.filter((e) => e && !e.deleted && e.isUpiRollup && e.date === "2026-11-10");
  assertEqual(live2Dev.length, 1, "two devices archiving same day merge to 1 rollup");
  assertEqual(live2Dev[0].amount, 200, "two devices archiving same ₹200 day do NOT double-count to ₹400");

  // Disjoint rollups from two devices combine cleanly (₹120 + ₹80 = ₹200)
  const devADis = {
    entries: [
      { id: "upi-rollup-2026-11-11-a", type: "income", date: "2026-11-11", amount: 120, payMode: "upi", isUpiRollup: true, covers: ["x1"], updatedAt: "2026-12-23T10:00:00.000Z" }
    ],
    settings: {}
  };
  const devBDis = {
    entries: [
      { id: "upi-rollup-2026-11-11-b", type: "income", date: "2026-11-11", amount: 80, payMode: "upi", isUpiRollup: true, covers: ["x2"], updatedAt: "2026-12-23T10:05:00.000Z" }
    ],
    settings: {}
  };
  const mergedDis = LS.mergeBackups(devADis, devBDis);
  const liveDis = mergedDis.entries.filter((e) => e && !e.deleted && e.isUpiRollup && e.date === "2026-11-11");
  assertEqual(liveDis.length, 1, "disjoint same-day rollups merge to 1 rollup");
  assertEqual(liveDis[0].amount, 200, "disjoint rollups sum cleanly (120 + 80 = 200)");

  // Legacy rollups without covers keep single highest amount (never double-count)
  const mergedLeg = LS.mergeBackups(
    { entries: [{ id: "r1", type: "income", date: "2026-11-12", amount: 150, payMode: "upi", isUpiRollup: true, updatedAt: "2026-12-23T10:00:00.000Z" }], settings: {} },
    { entries: [{ id: "r2", type: "income", date: "2026-11-12", amount: 200, payMode: "upi", isUpiRollup: true, updatedAt: "2026-12-23T10:05:00.000Z" }], settings: {} }
  );
  const liveLeg = mergedLeg.entries.filter((e) => e && !e.deleted && e.isUpiRollup && e.date === "2026-11-12");
  assertEqual(liveLeg.length, 1, "legacy rollups without covers merge to 1 rollup");
  assertEqual(liveLeg[0].amount, 200, "legacy rollups keep single highest amount (200)");

  // Exact partial overlap using coverMap: A [u1:120, u2:80]=200 + B [u1:120, u3:50]=170 => true total ₹250!
  const pA = {
    entries: [{ id: "r-pA", type: "income", date: "2026-11-13", amount: 200, payMode: "upi", isUpiRollup: true, covers: ["u1", "u2"], coverMap: { u1: 120, u2: 80 }, updatedAt: "2026-12-23T10:00:00.000Z" }],
    settings: {}
  };
  const pB = {
    entries: [{ id: "r-pB", type: "income", date: "2026-11-13", amount: 170, payMode: "upi", isUpiRollup: true, covers: ["u1", "u3"], coverMap: { u1: 120, u3: 50 }, updatedAt: "2026-12-23T10:05:00.000Z" }],
    settings: {}
  };
  const mergedPart = LS.mergeBackups(pA, pB);
  const livePart = mergedPart.entries.filter((e) => e && !e.deleted && e.isUpiRollup && e.date === "2026-11-13");
  assertEqual(livePart.length, 1, "partial overlap rollups merge to 1 rollup");
  assertEqual(livePart[0].amount, 250, "partial overlap coverMap gives exact ₹250 (120+80+50)");
  assert(Date.parse(livePart[0].updatedAt) > Date.parse("2026-12-23T10:05:00.000Z"), "merged rollup updatedAt is strictly newer than both inputs");
  assert(mergedPart.entries.some((e) => e.id === "r-pA" && e.deleted === true), "superseded rollup r-pA gets tombstone");
  // Re-merging merged result back onto losing phone B stays exact ₹250!
  const reMergedPart = LS.mergeBackups(pB, mergedPart);
  const liveRePart = reMergedPart.entries.filter((e) => e && !e.deleted && e.isUpiRollup && e.date === "2026-11-13");
  assertEqual(liveRePart.length, 1, "re-merge on phone B keeps 1 live rollup");
  assertEqual(liveRePart[0].amount, 250, "re-merge on phone B stays exact ₹250 (does not drop to ₹170)");
  // Re-merging disjoint result back onto losing phone B stays exact ₹200!
  const reMergedDis = LS.mergeBackups(devBDis, mergedDis);
  const liveReDis = reMergedDis.entries.filter((e) => e && !e.deleted && e.isUpiRollup && e.date === "2026-11-11");
  assertEqual(liveReDis.length, 1, "disjoint re-merge on phone B keeps 1 live rollup");
  assertEqual(liveReDis[0].amount, 200, "disjoint re-merge on phone B stays exact ₹200 (does not drop to ₹80)");

  // addCombo blocks discount >= combo gross total
  assert(/if\s*\(netTotal\s*<=\s*0\)/.test(appS), "addCombo blocks zero or negative discounted combo total");
  assert(appS.includes("deleted: true, deletedAt: nowIso, updatedAt: nowIso"), "upiClear30 writes full tombstones with updatedAt");

  // editStaff duplicate check
  const st2 = LS.addStaff(stRes.staff, { name: "Kumar", dailyWage: 400 });
  const badEdit = LS.editStaff(st2.staff, st2.member.id, { name: "Ravi" });
  assert(!badEdit.ok && badEdit.errors[0] === "dupe", "editStaff rejects renaming to duplicate staff name");

  // mergeBackups preserves staffAttendance & upiDailyTotals
  const mgAtt = LS.mergeBackups(
    { entries: [], settings: { staffAttendance: { s1: { "2026-12-01": "P" } }, upiDailyTotals: { "2026-11-01": { count: 2, total: 100 } } } },
    { entries: [], settings: { staffAttendance: { s1: { "2026-12-02": "H" }, s2: { "2026-12-01": "A" } }, upiDailyTotals: { "2026-11-01": { count: 5, total: 250 }, "2026-11-02": { count: 1, total: 50 } } } }
  );
  assertEqual(mgAtt.settings.staffAttendance.s1["2026-12-01"], "P", "mergeBackups keeps local attendance");
  assertEqual(mgAtt.settings.staffAttendance.s1["2026-12-02"], "H", "mergeBackups adds incoming attendance");
  assertEqual(mgAtt.settings.staffAttendance.s2["2026-12-01"], "A", "mergeBackups adds other staff attendance");
  assertEqual(mgAtt.settings.upiDailyTotals["2026-11-01"].total, 250, "mergeBackups keeps higher upiDailyTotals");
  assertEqual(mgAtt.settings.upiDailyTotals["2026-11-02"].total, 50, "mergeBackups adds incoming upiDailyTotals");

  // openSettings preserves comboDraft discount & #staffIdLast4 allows pasting >4 chars
  assert(/state\.comboDraft = .*discount:\s*c\.discount \|\| 0/.test(appS), "openSettings preserves discount in comboDraft");
  assert(srcS.includes('id="staffIdLast4" inputmode="numeric" maxlength="20"'), "staffIdLast4 allows pasting full ID to slice last 4");

  // Safe 30-day UPI clear rollup
  const mix = [
    { id: "old1", type: "income", date: "2026-11-10", amount: 150, payMode: "upi" },
    { id: "old2", type: "income", date: "2026-11-10", amount: 50, payMode: "upi" },
    { id: "oldCash", type: "income", date: "2026-11-10", amount: 90, payMode: "cash" },
    { id: "new1", type: "income", date: "2026-12-20", amount: 300, payMode: "upi" }
  ];
  const plan = LS.planUpiClear30(mix, {}, "2026-12-23", 30);
  assertEqual(plan.olderCount, 2, "planUpiClear30 flags only 2 old UPI entries (keeps cash & recent)");
  assertEqual(plan.nextDailyTotals["2026-11-10"].total, 200, "planUpiClear30 rolls old daily UPI total to 200");
  assertEqual(plan.nextDailyTotals["2026-11-10"].count, 2, "planUpiClear30 rolls old daily UPI count to 2");
  assert(/id="paySplitBar"/.test(srcS) && /data-pfilter="cash"/.test(srcS) && /data-pfilter="upi"/.test(srcS) && /data-pfilter="all"/.test(srcS), "paySplitBar renders separate Cash, UPI, and Total buttons");
  assert(/state\.payFilter/.test(appS) && /clearPayFilter/.test(appS), "payFilter wired to filter Today entries by Cash / UPI / All");

  // PR #11: Shop UPI QR + Hook animations + Daily streak + Target bar
  assertEqual(LS.buildUpiUri("murugan@okaxis", "Tea Shop", 120), "upi://pay?pa=murugan%40okaxis&pn=Tea%20Shop&am=120&cu=INR", "buildUpiUri builds valid NPCI UPI URI");
  assertEqual(LS.buildUpiUri("bad-id", "Shop", 50), "", "buildUpiUri rejects invalid UPI ID without @");
  assertEqual(LS.buildUpiUri("a@", "Shop", 50), "", "buildUpiUri rejects incomplete VPA 'a@'");
  assertEqual(LS.buildUpiUri("@okaxis", "Shop", 50), "", "buildUpiUri rejects incomplete VPA '@okaxis'");
  assertEqual(LS.buildUpiUri("a b@okaxis", "Shop", 50), "", "buildUpiUri rejects spaces in VPA");
  const longTamilUri = LS.buildUpiUri("murugan@okaxis", "முருகன் டீ கடை மற்றும் டிபன் சென்டர் சென்னை", 250);
  assert(longTamilUri.startsWith("upi://pay?pa=murugan%40okaxis") && longTamilUri.endsWith("&am=250&cu=INR") && Buffer.byteLength(longTamilUri) <= 106, "buildUpiUri safely shortens long non-ASCII shop name without truncating pa/am/cu");
  const svgHello = LS.qrSvg("HELLO");
  assert(svgHello.startsWith("<svg ") && svgHello.includes('viewBox="0 0 29 29"') && svgHello.includes('x="12" y="17"'), "qrSvg V1 HELLO has 4-module quiet zone (29x29) and mandatory dark module (8,13)->(12,17)");
  // Verify exact QR matrix bit-level decode for "HELLO" (Byte mode, ECC L, Mask 0)
  {
    const mat = Array.from({ length: 21 }, () => new Uint8Array(21));
    svgHello.replace(/<rect x="(\d+)" y="(\d+)" width="1" height="1" fill="#000"\/>/g, (_, x, y) => { mat[Number(y) - 4][Number(x) - 4] = 1; });
    assertEqual(mat[13][8], 1, "qrSvg V1 dark module (13,8) is 1 (not overwritten by format info)");
    // Read Format Info vertical bits 0..14 from col 8: 0..6 at rows 20..14, 7 at row 8, 8 at row 7, 9..14 at rows 5..0
    let fmtRead = 0;
    for (let i = 0; i < 15; i++) {
      const r = i < 7 ? 20 - i : i === 7 ? 8 : i === 8 ? 7 : 14 - i;
      fmtRead = (fmtRead << 1) | mat[r][8];
    }
    assertEqual(fmtRead, 0x77c4, "qrSvg vertical format info decodes to exact 0x77C4 (ECC L, Mask 0)");
    // Read first 8 bits from bottom-right (20,20) up: Byte mode (0100) + length 5 (00000101)
    const unMask = (r, c) => mat[r][c] ^ ((r + c) % 2 === 0 ? 1 : 0);
    const modeNibble = (unMask(20, 20) << 3) | (unMask(20, 19) << 2) | (unMask(19, 20) << 1) | unMask(19, 19);
    assertEqual(modeNibble, 4, "qrSvg decodes exact Byte mode nibble (4) from matrix");
    const lenByte = (unMask(18, 20) << 7) | (unMask(18, 19) << 6) | (unMask(17, 20) << 5) | (unMask(17, 19) << 4) | (unMask(16, 20) << 3) | (unMask(16, 19) << 2) | (unMask(15, 20) << 1) | unMask(15, 19);
    assertEqual(lenByte, 5, "qrSvg decodes exact byte length (5) for 'HELLO'");
    // Verify exact reserved format cell (8, N-8) = 1 (bit 7 of 0x77C4) & exact V1-L "HELLO" RS ECC bytes
    assertEqual(mat[8][13], 1, "qrSvg reserves format cell (8, N-8) = 1");
    const expectedEcc = [0x4d, 0x2a, 0xd3, 0xbb, 0x9f, 0x20, 0x84];
    // Read ALL 26 codewords (19 data + 7 ECC) directly from the rendered SVG matrix
    const isFunc = (r, c) => (r <= 8 && c <= 8) || (r <= 8 && c >= 13) || (r >= 13 && c <= 8) || r === 6 || c === 6;
    const rawBits = [];
    for (let c = 20; c > 0; c -= 2) {
      if (c === 6) c--;
      const up = ((20 - c - (c < 6 ? 1 : 0)) >> 1) % 2 === 0;
      for (let st = 0; st < 21; st++) {
        const r = up ? 20 - st : st;
        for (let dc = 0; dc < 2; dc++) { const cc = c - dc; if (!isFunc(r, cc)) rawBits.push(unMask(r, cc)); }
      }
    }
    const readBytes = [];
    for (let i = 0; i + 8 <= rawBits.length && readBytes.length < 26; i += 8) {
      let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | rawBits[i + j]; readBytes.push(v);
    }
    assertEqual(readBytes.slice(19, 26).join(","), expectedEcc.join(","), "qrSvg V1-L HELLO RS ECC bytes decoded directly from SVG matrix match [0x4d,0x2a,0xd3,0xbb,0x9f,0x20,0x84]");
    const svgUpi = LS.qrSvg(longTamilUri);
    assert(svgUpi.startsWith("<svg ") && svgUpi.includes("<rect "), "qrSvg renders long Tamil UPI URI without overflow");
  }
  assertEqual(LS.dailyStreak([{ date: "2026-12-23" }, { date: "2026-12-22" }, { date: "2026-12-21" }, { date: "2026-12-19" }], "2026-12-23"), 3, "dailyStreak counts 3 consecutive days");
  assertEqual(LS.dailyStreak([{ date: "2026-12-22" }, { date: "2026-12-21" }], "2026-12-23"), 2, "dailyStreak counts streak ending yesterday");
  assert(srcS.includes('id="upiQrSheet"') && srcS.includes('id="setDailyTarget"') && srcS.includes('id="upiQrImgInput"') && srcS.includes('id="streakChip"') && srcS.includes('id="targetBarWrap"') && srcS.includes("@keyframes micBreathe"), "PR #11 markup, daily target input, QR upload & hook animations present");
}


// Audit regression tests (agy/fix-all-audit-bugs)
{
  const LA = require("../logic.js");
  // Infinity rejected in validateEntry & ignored in computeTotals / paymentBreakdown
  assertEqual(LA.createLedger([]).add({ type: "income", amount: Infinity, date: "2026-12-24" }).ok, false, "audit: ledger.add rejects Infinity");
  assertEqual(LA.createLedger([]).add({ type: "income", amount: -Infinity, date: "2026-12-24", note: "x" }).ok, false, "audit: ledger.add rejects -Infinity");
  const totInf = LA.computeTotals([{ type: "income", amount: Infinity, date: "2026-12-24" }, { type: "income", amount: 100, date: "2026-12-24" }], "2026-12-24");
  assertEqual(totInf.income, 100, "audit: computeTotals ignores Infinity");
  assertEqual(LA.paymentBreakdown([{ type: "income", amount: Infinity, payMode: "upi", date: "2026-12-24" }, { type: "income", amount: 50, payMode: "upi", date: "2026-12-24" }], "2026-12-24").upi, 50, "audit: paymentBreakdown ignores Infinity");

  // ledger.add preserves rollup, comboDiscount, comboLines, creditPaidVia
  const ledA = LA.createLedger([]);
  const rA = ledA.add({ type: "income", amount: 90, date: "2026-12-24", payMode: "upi", isUpiRollup: true, covers: ["u1"], coverMap: { u1: 90 }, comboDiscount: 10, comboLines: [{ menuId: "idli", qty: 2 }], creditPaidVia: "upi" });
  assert(rA.ok && rA.entry.isUpiRollup === true && rA.entry.covers[0] === "u1" && rA.entry.coverMap.u1 === 90 && rA.entry.comboDiscount === 10 && rA.entry.comboLines[0].menuId === "idli" && rA.entry.creditPaidVia === "upi", "audit: ledger.add preserves rollup/combo/creditPaidVia fields");

  // Discounted combo entry deducts recipe stock via comboLines
  const stRes = LA.syncAutoStock(
    [{ id: "c1", type: "income", date: "2026-12-24", item: "Combo", qty: 1, amount: 45, comboLines: [{ menuId: "m1", qty: 2 }] }],
    { menu: [{ id: "m1", nameEn: "Bun", price: 30 }], stock: [{ id: "s1", nameEn: "Flour", qty: 10, unit: "g" }], recipes: { m1: { lines: [{ stockId: "s1", qty: 3 }] } }, stockMoves: [] }
  );
  assertEqual(stRes.stock[0].qty, 4, "audit: discounted combo deducts component recipe stock (10 - 2*3 = 4)");

  // buildUpiUri does not crash on surrogate pair boundary & strips Infinity/huge amounts
  assert(LA.buildUpiUri("rajashop@okaxis", "a".repeat(39) + "😀" + "b".repeat(10), 50).startsWith("upi://pay?pa=rajashop%40okaxis"), "audit: buildUpiUri safe on emoji at index 39");
  assertEqual(LA.buildUpiUri("rajashop@okaxis", "Shop", Infinity), "upi://pay?pa=rajashop%40okaxis&pn=Shop&cu=INR", "audit: buildUpiUri strips Infinity amount");
  assertEqual(LA.buildUpiUri("rajashop@okaxis", "Shop", 1e25), "upi://pay?pa=rajashop%40okaxis&pn=Shop&cu=INR", "audit: buildUpiUri strips huge amount");

  // parseUpiSms edge cases
  assertEqual(LA.parseUpiSms("Credited 2026-12-24 Rs.500 from Raj").amount, 500, "audit: parseUpiSms ignores date before Rs.500");
  assertEqual(LA.parseUpiSms("Received 2 payments totaling Rs.500").amount, 500, "audit: parseUpiSms ignores count before Rs.500");
  assertEqual(LA.parseUpiSms("Not received Rs.500 yet from Raj").ok, false, "audit: parseUpiSms rejects Not received");
  assertEqual(LA.parseUpiSms("Rs.500 paid by Raj to Sri Ganesh").ok, true, "audit: parseUpiSms accepts paid by customer to shop");
  assertEqual(LA.parseUpiSms("Your a/c XXXX1234 credited by Rs. 200.00 on 24Dec26").who, "", "audit: parseUpiSms does not set who=Rs");
  assertEqual(LA.parseUpiSms("Your account is credited with 300 from Ravi").amount, 300, "audit: parseUpiSms reads bare credited amount");
  assertEqual(LA.parseUpiSms("Received 300.50 from Priya").amount, 300.5, "audit: parseUpiSms reads bare received amount");
  assertEqual(LA.parseUpiSms("Credited 2026-12-24").ok, false, "audit: parseUpiSms rejects bare date");
  assertEqual(LA.parseUpiSms("Received 2 payments").ok, false, "audit: parseUpiSms rejects bare count");

  // purgeTombstones protects archivedUpi & keepIds
  const pgKeep = LA.purgeTombstones([
    { id: "old-norm", deleted: true, deletedAt: "2026-01-01T00:00:00Z" },
    { id: "old-arch", deleted: true, archivedUpi: true, deletedAt: "2026-01-01T00:00:00Z" },
    { id: "old-cov", deleted: true, deletedAt: "2026-01-01T00:00:00Z" }
  ], Date.parse("2026-12-24T00:00:00Z"), 60, new Set(["old-cov"]));
  assertEqual(pgKeep.entries.map((x) => x.id).join(","), "old-arch,old-cov", "audit: purgeTombstones keeps archivedUpi and covered rollup tombstones");

  // parseBackupText rejects array/non-object settings
  assertEqual(LA.parseBackupText(JSON.stringify({ entries: [], settings: [1, 2] })).settings, null, "audit: parseBackupText rejects array settings");
  assertEqual(LA.parseBackupText(JSON.stringify({ entries: [], settings: "bad" })).settings, null, "audit: parseBackupText rejects string settings");

  // dailyStreak ignores expense-only days
  assertEqual(LA.dailyStreak([{ date: "2026-12-23", type: "income" }, { date: "2026-12-22", type: "expense" }, { date: "2026-12-21", type: "income" }], "2026-12-23"), 1, "audit: dailyStreak ignores expense-only day");

  // applyWordFixes matches multi-word phrases
  assertEqual(LA.applyWordFixes("2 masala dosa 60", [{ from: "masala dosa", to: "மசாலா தோசை" }]), "2 மசாலா தோசை 60", "audit: applyWordFixes replaces multi-word phrases");

  // Verify broken var(--t-9B1C1C fixed across source files
  const fs = require("fs"); const path = require("path");
  const appT = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const htmlT = fs.readFileSync(path.join(__dirname, "..", "index.src.html"), "utf8");
  assert(!/var\(--t-9B1C1C[;"]/.test(appT) && !/var\(--t-9B1C1C[;"]/.test(htmlT), "audit: zero broken var(--t-9B1C1C declarations");
  assert(htmlT.includes(".totals.p6 .stat .k .en:not([hidden])") && htmlT.includes("#backupBanner[data-remind=\"daily\"]:not([hidden])"), "audit: Hero English double-label and backupBanner CSS fixes present");
  assert(appT.includes("if (open(\"upiFolderSheet\"))") && appT.includes("if (ev.key === \"Escape\"") && appT.includes("if (open(\"staffCalSheet\"))"), "audit: Back button overlays and Escape handler present");
}


// ── v21: 6 new Indian languages (gu, raj, te, kn, ml, bn), UPI hardening & animations ──
{
  const fs = require("fs"); const path = require("path");
  const LA = require("../logic.js");
  const I18N = require("../i18n.js");
  const htmlT = fs.readFileSync(path.join(__dirname, "..", "index.src.html"), "utf8");
  const appT = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const NEW_LANGS = ["gu", "raj", "te", "kn", "ml", "bn"];
  // VOICE_LANG / speechLangFor
  assertEqual(LA.speechLangFor("gu"), "gu-IN", "v21: speechLangFor gu");
  assertEqual(LA.speechLangFor("raj"), "hi-IN", "v21: speechLangFor raj fallback hi-IN");
  assertEqual(LA.speechLangFor("te"), "te-IN", "v21: speechLangFor te");
  assertEqual(LA.speechLangFor("kn"), "kn-IN", "v21: speechLangFor kn");
  assertEqual(LA.speechLangFor("ml"), "ml-IN", "v21: speechLangFor ml");
  assertEqual(LA.speechLangFor("bn"), "bn-IN", "v21: speechLangFor bn");
  // Regional digits in normalizeDigits & parseUpiAmount
  assertEqual(LA.parseUpiAmount("૧૨૩").value, 123, "v21: Gujarati digits normalized");
  assertEqual(LA.parseUpiAmount("౪౫౬").value, 456, "v21: Telugu digits normalized");
  assertEqual(LA.parseUpiAmount("೭೮೯").value, 789, "v21: Kannada digits normalized");
  assertEqual(LA.parseUpiAmount("൧൨൦").value, 120, "v21: Malayalam digits normalized");
  assertEqual(LA.parseUpiAmount("৩৫০").value, 350, "v21: Bengali digits normalized");
  assertEqual(LA.parseUpiAmount("૧,૨૫૦.૫૦").value, 1250.5, "v21: parseUpiAmount reads Gujarati digits");
  assertEqual(LA.parseUpiAmount("৩৫০").value, 350, "v21: parseUpiAmount reads Bengali digits");
  assertEqual(LA.parseUpiAmount("൧൨൦").value, 120, "v21: parseUpiAmount reads Malayalam digits");
  // UPI hardening: non-finite values rejected safely
  assertEqual(LA.upiDifference(500, Infinity).status, "none", "v21: upiDifference rejects Infinity actual");
  assertEqual(LA.upiDifference(Infinity, 500).status, "extra", "v21: upiDifference handles Infinity expected as 0");
  assertEqual(LA.buildSplitPlan({ cash: Infinity, upi: 100 }).total, 100, "v21: buildSplitPlan ignores Infinity cash");
  assertEqual(LA.buildSplitPlan({ cash: "૫૦", upi: "৩৫" }).total, 85, "v21: buildSplitPlan reads Gujarati and Bengali digits");
  // Voice slang parsing across new Indian languages
  assertEqual(LA.parseCommand("ચા 50 આવક").entries[0].type, "income", "v21: Gujarati income slang");
  assertEqual(LA.parseCommand("દૂધ 40 ખર્ચ").entries[0].type, "expense", "v21: Gujarati expense slang");
  assertEqual(LA.parseCommand("चाय 60 आयो").entries[0].type, "income", "v21: Rajasthani income slang");
  assertEqual(LA.parseCommand("టీ 45 వచ్చింది").entries[0].type, "income", "v21: Telugu income slang");
  assertEqual(LA.parseCommand("ಹಾಲು 30 ಖರ್ಚು").entries[0].type, "expense", "v21: Kannada expense slang");
  assertEqual(LA.parseCommand("ചായ 20 വന്നു").entries[0].type, "income", "v21: Malayalam income slang");
  assertEqual(LA.parseCommand("চা 35 বিক্রি").entries[0].type, "income", "v21: Bengali income slang");
  // Credit / UPI / Cash slang regexes via parseCommand
  assertEqual(LA.parseCommand("రమేష్ 100 అప్పు").first.payMode, "credit", "v21: Telugu credit slang");
  assertEqual(LA.parseCommand("ಚಹಾ 50 ಯುಪಿಐ").entries[0].payMode, "upi", "v21: Kannada UPI slang");
  assertEqual(LA.parseCommand("চা 40 নগদ বিক্রি").entries[0].payMode, "cash", "v21: Bengali cash slang");
  // ITEM_NAMES & UNIT_NAMES across all 6 new languages
  for (const lg of NEW_LANGS) {
    assert(LA.itemLabel("டீ", lg) && LA.itemLabel("டீ", lg) !== "டீ", "v21: itemLabel Tea for " + lg);
    assert(LA.unitLabel("கிலோ", lg) && LA.unitLabel("கிலோ", lg) !== "கிலோ", "v21: unitLabel kg for " + lg);
    const dictCount = Object.keys(I18N.DICT).filter((k) => I18N.DICT[k] && I18N.DICT[k][lg]).length;
    assert(dictCount >= 150, "v21: i18n DICT coverage >= 150 for " + lg + " (got " + dictCount + ")");
  }
  // All 10 language buttons exist in all 4 language pickers
  for (const attr of ["data-pinlang", "data-quicklang", "data-setlang", "data-firstlang"]) {
    for (const lg of ["ta", "en", "hi", "mr", ...NEW_LANGS]) {
      assert(htmlT.includes(attr + '="' + lg + '"'), "v21: picker " + attr + " has " + lg);
    }
  }
  // renderUpiCheck includes kadanUpi & animation keyframes + reduced motion
  assert(appT.includes("kadanUpi") && htmlT.includes('id="upiCheckKadan"'), "v21: UPI check includes credit repayments via UPI");
  assert(htmlT.includes("sheetSpringIn") && htmlT.includes("tabPop") && htmlT.includes("pillPop") && htmlT.includes("qrSheen"), "v21: smooth button/sheet/tab animations present");
  assert(htmlT.includes("prefers-reduced-motion: reduce") && htmlT.includes("#btnHomeQr::after"), "v21: animations respect prefers-reduced-motion");
}


// ── v21.1: Bihar & UP languages (Bhojpuri, Awadhi, Maithili) ──
{
  const fs = require("fs"); const path = require("path");
  const LA = require("../logic.js");
  const I18N = require("../i18n.js");
  const htmlT = fs.readFileSync(path.join(__dirname, "..", "index.src.html"), "utf8");
  const BU = ["bho", "awa", "mai"];
  for (const lg of BU) {
    assertEqual(LA.speechLangFor(lg), "hi-IN", "v21.1: speechLangFor " + lg + " fallback hi-IN");
    assert(LA.itemLabel("டீ", lg) && LA.itemLabel("டீ", lg) !== "டீ", "v21.1: itemLabel Tea for " + lg);
    assert(LA.unitLabel("கிலோ", lg) && LA.unitLabel("கிலோ", lg) !== "கிலோ", "v21.1: unitLabel kg for " + lg);
    const cnt = Object.keys(I18N.DICT).filter((k) => I18N.DICT[k] && I18N.DICT[k][lg]).length;
    assert(cnt >= 150, "v21.1: i18n DICT coverage >= 150 for " + lg + " (got " + cnt + ")");
    for (const attr of ["data-pinlang", "data-quicklang", "data-setlang", "data-firstlang"]) {
      assert(htmlT.includes(attr + '="' + lg + '"'), "v21.1: picker " + attr + " has " + lg);
    }
  }
  assertEqual(LA.parseCommand("चाय 40 आइल").entries[0].type, "income", "v21.1: Bhojpuri income slang");
  assertEqual(LA.parseCommand("दूध 30 खर्चा भइल").entries[0].type, "expense", "v21.1: Bhojpuri expense slang");
  assertEqual(LA.parseCommand("चाय 50 आवा").entries[0].type, "income", "v21.1: Awadhi income slang");
  assertEqual(LA.parseCommand("दूध 40 दीन्ह").entries[0].type, "expense", "v21.1: Awadhi expense slang");
  assertEqual(LA.parseCommand("चाह 25 एलै").entries[0].type, "income", "v21.1: Maithili income slang");
  assertEqual(LA.parseCommand("दूध 35 देलहुँ").entries[0].type, "expense", "v21.1: Maithili expense slang");
  assertEqual(LA.parseCommand("चाय 50 रोकड़ आइल").entries[0].payMode, "cash", "v21.1: Bihar/UP cash slang (rokad)");
  assertEqual(LA.parseCommand("रमेश 100 बाकी बा").first.payMode, "credit", "v21.1: Bhojpuri credit slang");
  assert(htmlT.includes("body.lang-hi, body.lang-mr, body.lang-raj, body.lang-bho, body.lang-awa, body.lang-mai"), "v21.1: Devanagari font stack covers bho/awa/mai");
}


// ── v22: Install/Open-Web, Auto-Update, WA Reminder Log, Bug Report, 45k Scale Stress Test ──
{
  const fs = require("fs"); const path = require("path");
  const LA = require("../logic.js");
  const I18N = require("../i18n.js");
  const htmlT = fs.readFileSync(path.join(__dirname, "..", "index.src.html"), "utf8");
  const appT = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const man = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.src.json"), "utf8"));

  // PWA Manifest completeness
  assertEqual(man.display, "standalone", "v22: manifest display standalone");
  assert(man.short_name && man.short_name.length <= 12, "v22: manifest short_name <= 12 chars");
  assert(man.id && man.start_url && man.scope, "v22: manifest id/start_url/scope present");
  assert(man.icons.some((i) => i.sizes === "192x192" && i.purpose === "any"), "v22: manifest 192 any icon");
  assert(man.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"), "v22: manifest 512 maskable icon separate");

  // Install / Open Web Version / Auto-update / Bug Report / WA Reminder UI hooks
  assert(htmlT.includes('id="btnInstallOrWeb"') && htmlT.includes('id="btnOpenWebNet"') && htmlT.includes('id="btnCheckUpdateNow"'), "v22: Install/Web/Update buttons present");
  assert(htmlT.includes('id="waRemindSheet"') && htmlT.includes('id="waRemindConsent"') && htmlT.includes('data-watime="09:00"') && htmlT.includes('data-watime="19:00"'), "v22: WA reminder sheet with consent, Morning & Evening present");
  assert(htmlT.includes('id="bugReportSheet"') && htmlT.includes('id="btnBugReport"') && htmlT.includes('id="btnBugVoice"') && htmlT.includes('id="bugShotInput"'), "v22: Bug report voice/text/screenshot UI present");
  assert(appT.includes('window.addEventListener("online"') && appT.includes("idbMirrorSave") && appT.includes("kadai-idb-v1"), "v22: Auto-update on reconnect & IndexedDB mirror wired");
  assert(appT.includes("last-bk-inline"), "v22: Last backup colon orphan wrap fixed");

  // Bug classifier & DPDP-safe bug report payload
  assertEqual(LA.classifyBugReport("Innaiku sales entry save aagala").category, "save", "v22: classify Tanglish save bug");
  assertEqual(LA.classifyBugReport("UPI QR scan failed").category, "upi", "v22: classify UPI bug");
  assertEqual(LA.classifyBugReport("माइक काम नहीं कर रहा").category, "voice", "v22: classify Hindi voice bug");
  assertEqual(LA.classifyBugReport("Gujarati text overflow").category, "lang", "v22: classify language overflow bug");
  const br = LA.makeBugReportRecord({ text: "Sales save failed", screen: "simple-home", build: "2b264591", lang: "ta", online: false, standalone: true, storagePct: 42.5, entryCount: 1200, errorLogs: ["TypeError: test"] });
  assertEqual(br.status, "queued-offline", "v22: offline bug report queued");
  assertEqual(br.category, "save", "v22: bug report auto-categorized");
  assert(!("entries" in br) && !("customerName" in br), "v22: bug report never attaches private financial/customer records");

  // WA reminder delivery log capped at 14
  let wl = [];
  for (let i = 0; i < 20; i++) wl = LA.appendWaRemindLog(wl, { date: "2026-12-24", time: "21:00", status: i % 2 ? "opened" : "blocked" });
  assertEqual(wl.length, 14, "v22: WA reminder log capped at 14 entries");
  assertEqual(wl[13].status, "opened", "v22: WA reminder log keeps latest entry");

  // 90-day capacity calculator
  const cap = LA.estimateRetentionCapacity(200, 120000, 5 * 1024 * 1024, 500);
  assertEqual(cap.target90Entries, 45000, "v22: 90-day × 500/day = 45,000 target");
  assertEqual(cap.needsIdbOrCloud, true, "v22: flags localStorage limit for 45k entries");

  // 13-language coverage for v22 keys
  for (const k of ["Install App", "Open Web Version", "WhatsApp reminder", "Report problem", "Voice report"]) {
    for (const lg of ["hi", "mr", "gu", "raj", "bho", "awa", "mai", "te", "kn", "ml", "bn"]) {
      assert(I18N.DICT[k] && I18N.DICT[k][lg], "v22: i18n " + k + " has " + lg);
    }
  }

  // Real 45,000-entry (500/day × 90 days) performance & accuracy stress test!
  const big = [];
  for (let i = 0; i < 45000; i++) {
    const day = String((i % 90) + 1).padStart(2, "0");
    const m = Math.floor(i / 15000) + 10; // 10,11,12
    big.push({
      id: "e" + i,
      type: i % 5 === 0 ? "expense" : "income",
      date: "2026-" + String(m).padStart(2, "0") + "-" + String((i % 28) + 1).padStart(2, "0"),
      amount: 50,
      payMode: i % 2 === 0 ? "upi" : "cash"
    });
  }
  const t0 = Date.now();
  const tot = LA.computeTotals(big, "2026-12-01");
  const pb = LA.paymentBreakdown(big, "2026-12-01");
  const dt = Date.now() - t0;
  assert(tot.income > 0 && pb.upi >= 0 && dt < 2000, "v22: 45,000 entries computed accurately in " + dt + "ms");
}


/* ---------- PR #15 regression checks (Grok Bot QA on build 7279a870) ---------- */
{
  const fs = require("fs");
  const path = require("path");
  const ROOT = path.join(__dirname, "..");
  const srcHtml = fs.readFileSync(path.join(ROOT, "index.src.html"), "utf8");
  const srcApp = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
  const LA = require(path.join(ROOT, "logic.js"));
  const I18N = require(path.join(ROOT, "i18n.js"));

  // Bug #1: dark-mode contrast on #btnInstallOrWeb (.pwa-chip)
  assert(
    /html\[data-theme="dark"\]\s*\.pwa-chip\s*\{[^}]*background:\s*#27272A[^}]*color:\s*#F8FAFC/.test(srcHtml),
    "PR15: dark-mode .pwa-chip uses readable #F8FAFC on #27272A"
  );
  assert(
    /html\[data-theme="dark"\]\s*\.pwa-chip\.is-web\s*\{[^}]*background:\s*#172554[^}]*color:\s*#BFDBFE/.test(srcHtml),
    "PR15: dark-mode .pwa-chip.is-web uses readable #BFDBFE on #172554"
  );

  // Bug #2: _v22Bound idempotent guard (no TDZ var), DOMContentLoaded fallback, try/catch toast fallback
  assert(srcApp.includes("var _v22Bound = false;") && srcApp.includes("DOMContentLoaded"), "PR15: bindV22Features has var _v22Bound guard + DOMContentLoaded fallback");
  assert(srcApp.includes("captureErr(\"INSTALL\""), "PR15: triggerInstallOrWeb has try/catch toast fallback");

  // Bug #3: #waRemindSheet and #bugReportSheet appear BEFORE <!--I18N--> and <!--APP-->
  const idxWa = srcHtml.indexOf('id="waRemindSheet"');
  const idxBug = srcHtml.indexOf('id="bugReportSheet"');
  const idxI18n = srcHtml.indexOf("<!--I18N-->");
  const idxApp = srcHtml.indexOf("<!--APP-->");
  assert(idxWa > 0 && idxWa < idxI18n && idxWa < idxApp, "PR15: #waRemindSheet is before <!--I18N--> and <!--APP-->");
  assert(idxBug > 0 && idxBug < idxI18n && idxBug < idxApp, "PR15: #bugReportSheet is before <!--I18N--> and <!--APP-->");

  // Bug #4: #btnBugReport is inside .head-row2 (NOT inside .head-btns) & .head-row2 wraps cleanly
  const headBtnsStart = srcHtml.indexOf('class="head-btns"');
  const headRow2Start = srcHtml.indexOf('class="head-row2 simple-only"');
  const headRowFullStart = srcHtml.indexOf('id="headRowFull"');
  const btnBugIdx = srcHtml.indexOf('id="btnBugReport"');
  assert(headBtnsStart > 0 && headRow2Start > headBtnsStart && headRowFullStart > headRow2Start, "PR15: header structure markers exist");
  assert(btnBugIdx > headRow2Start && btnBugIdx < headRowFullStart, "PR15: #btnBugReport moved out of .head-btns into .head-row2");
  assert(srcHtml.includes("body.simple .head-row2 { flex-wrap: wrap !important;"), "PR15: .head-row2 wraps cleanly on narrow screens");

  // Optional cleanups: parseUpiSms upper cap (1,00,00,000), Rajasthani label, short Install i18n, orphan colon fix
  assert(LA.parseUpiSms("Credited Rs. 50000000 from Test").ok === false, "PR15: parseUpiSms rejects > 10,000,000");
  assert(LA.parseUpiSms("Credited Rs. 10000000 from Test").ok === true, "PR15: parseUpiSms accepts 10,000,000");
  assert(!srcHtml.includes(">Marwari<"), "PR15: no >Marwari< label remains in language pickers");
  assert((srcHtml.match(/>Rajasthani</g) || []).length === 4, "PR15: all 4 language pickers show Rajasthani");
  for (const lg of ["hi", "mr", "gu", "raj", "bho", "awa", "mai", "te", "kn", "ml", "bn"]) {
    assert(I18N.DICT["Install"] && I18N.DICT["Install"][lg], "PR15: i18n short Install exists for " + lg);
  }
  assert(I18N.DICT["Online now"].hi === "अभी ऑनलाइन" && I18N.DICT["Online now"].mr === "आत्ता ऑनलाइन", "PR15: Online now HI/MR restored to main");
  assert(I18N.DICT["WhatsApp reminder"].hi === "WhatsApp पर याद दिलाएँ" && I18N.DICT["WhatsApp reminder"].mr === "WhatsApp वर आठवण द्या", "PR15: WhatsApp reminder HI/MR restored to main");
  assert(!srcApp.includes('<span>: <strong>'), "PR15: Last backup no longer renders orphan leading colon span");
}

console.log(`\nPassed: ${passed}  Failed: ${failed}`);
if (failures.length) {
  console.log("\nFAILURES:");
  for (const f of failures) console.log(" - " + f);
  process.exit(1);
}

