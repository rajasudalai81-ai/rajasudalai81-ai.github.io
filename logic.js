/**
 * Kadai Tracker — shared ledger + Tamil number logic.
 * Works in the browser (via KadaiLogic) and in Node tests (module.exports).
 * Typing never depends on voice APIs.
 */
(function (root) {
  "use strict";

  const TAMIL_DIGITS = {
    "௦": "0", "௧": "1", "௨": "2", "௩": "3", "௪": "4",
    "௫": "5", "௬": "6", "௭": "7", "௮": "8", "௯": "9"
  };

  // Longest-first word list: value + kind
  // kind: ones | ten | tensprefix | hundred | thousand | lakh | crore | fraction | scale
  // For forms like இருபத்து / நூற்றி the value is the scale amount and they expect a following ones/tens.
  const WORD_SPECS = [
    // Crores / lakhs
    ["கோடியே", 1e7, "crore"],
    ["கோடி", 1e7, "crore"],
    ["இலட்சத்து", 1e5, "lakh"],
    ["இலட்சத்தி", 1e5, "lakh"],
    ["லட்சத்து", 1e5, "lakh"],
    ["லட்சத்தி", 1e5, "lakh"],
    ["இலட்சம்", 1e5, "lakh"],
    ["லட்சம்", 1e5, "lakh"],
    ["லட்ச", 1e5, "lakh"],

    // 900 is a special word
    ["தொள்ளாயிரத்து", 900, "hundred"],
    ["தொள்ளாயிரத்தி", 900, "hundred"],
    ["தொள்ளாயிரம்", 900, "hundred"],

    // Thousands (compound first)
    ["ஒன்பதாயிரத்து", 9000, "thousand"],
    ["ஒன்பதாயிரத்தி", 9000, "thousand"],
    ["ஒன்பதாயிரம்", 9000, "thousand"],
    ["எட்டாயிரத்து", 8000, "thousand"],
    ["எட்டாயிரத்தி", 8000, "thousand"],
    ["எட்டாயிரம்", 8000, "thousand"],
    ["ஏழாயிரத்து", 7000, "thousand"],
    ["ஏழாயிரத்தி", 7000, "thousand"],
    ["ஏழாயிரம்", 7000, "thousand"],
    ["ஆறாயிரத்து", 6000, "thousand"],
    ["ஆறாயிரத்தி", 6000, "thousand"],
    ["ஆறாயிரம்", 6000, "thousand"],
    ["ஐயாயிரத்து", 5000, "thousand"],
    ["ஐயாயிரத்தி", 5000, "thousand"],
    ["ஐயாயிரம்", 5000, "thousand"],
    ["ஐந்தாயிரத்து", 5000, "thousand"],
    ["ஐந்தாயிரத்தி", 5000, "thousand"],
    ["ஐந்தாயிரம்", 5000, "thousand"],
    ["நான்காயிரத்து", 4000, "thousand"],
    ["நான்காயிரத்தி", 4000, "thousand"],
    ["நான்காயிரம்", 4000, "thousand"],
    ["நாலாயிரத்து", 4000, "thousand"],
    ["நாலாயிரத்தி", 4000, "thousand"],
    ["நாலாயிரம்", 4000, "thousand"],
    ["மூவாயிரத்து", 3000, "thousand"],
    ["மூவாயிரத்தி", 3000, "thousand"],
    ["மூவாயிரம்", 3000, "thousand"],
    ["மூன்றாயிரத்து", 3000, "thousand"],
    ["மூன்றாயிரத்தி", 3000, "thousand"],
    ["மூன்றாயிரம்", 3000, "thousand"],
    ["இரண்டாயிரத்து", 2000, "thousand"],
    ["இரண்டாயிரத்தி", 2000, "thousand"],
    ["இரண்டாயிரம்", 2000, "thousand"],
    ["ரெண்டாயிரத்து", 2000, "thousand"],
    ["ரெண்டாயிரத்தி", 2000, "thousand"],
    ["ரெண்டாயிரம்", 2000, "thousand"],
    ["ஆயிரத்து", 1000, "thousand"],
    ["ஆயிரத்தி", 1000, "thousand"],
    ["ஆயிரம்", 1000, "thousand"],

    // Hundreds (compound)
    ["எண்ணூற்று", 800, "hundred"],
    ["எண்ணூற்றி", 800, "hundred"],
    ["எண்ணூறு", 800, "hundred"],
    ["எழுநூற்று", 700, "hundred"],
    ["எழுநூற்றி", 700, "hundred"],
    ["எழுநூறு", 700, "hundred"],
    ["அறுநூற்று", 600, "hundred"],
    ["அறுநூற்றி", 600, "hundred"],
    ["அறுநூறு", 600, "hundred"],
    ["ஐந்நூற்று", 500, "hundred"],
    ["ஐந்நூற்றி", 500, "hundred"],
    ["ஐந்நூறு", 500, "hundred"],
    ["ஐநூற்று", 500, "hundred"],
    ["ஐநூற்றி", 500, "hundred"],
    ["ஐநூறு", 500, "hundred"],
    ["நாநூற்று", 400, "hundred"],
    ["நாநூற்றி", 400, "hundred"],
    ["நாநூறு", 400, "hundred"],
    ["நானூற்று", 400, "hundred"],
    ["நானூற்றி", 400, "hundred"],
    ["நானூறு", 400, "hundred"],
    ["முந்நூற்று", 300, "hundred"],
    ["முந்நூற்றி", 300, "hundred"],
    ["முந்நூறு", 300, "hundred"],
    ["முன்னூற்று", 300, "hundred"],
    ["முன்னூற்றி", 300, "hundred"],
    ["முன்னூறு", 300, "hundred"],
    ["இருநூற்று", 200, "hundred"],
    ["இருநூற்றி", 200, "hundred"],
    ["இருநூறு", 200, "hundred"],
    ["ஒருநூற்று", 100, "hundred"],
    ["ஒருநூற்றி", 100, "hundred"],
    ["ஒருநூறு", 100, "hundred"],
    ["நூற்று", 100, "hundred"],
    ["நூற்றி", 100, "hundred"],
    ["நூற்து", 100, "hundred"],
    ["நூத்தி", 100, "hundred"],
    ["நூறு", 100, "hundred"],

    // Teens
    ["பத்தொன்பது", 19, "ones"],
    ["பத்தொம்போது", 19, "ones"],
    ["பதினெட்டு", 18, "ones"],
    ["பதினேழு", 17, "ones"],
    ["பதினேலு", 17, "ones"],
    ["பதினாறு", 16, "ones"],
    ["பதினைந்து", 15, "ones"],
    ["பதினஞ்சு", 15, "ones"],
    ["பதினான்கு", 14, "ones"],
    ["பதிநாலு", 14, "ones"],
    ["பதிமூன்று", 13, "ones"],
    ["பதின்மூன்று", 13, "ones"],
    ["பதிமூணு", 13, "ones"],
    ["பன்னிரண்டு", 12, "ones"],
    ["பனிரண்டு", 12, "ones"],
    ["பன்னண்டு", 12, "ones"],
    ["பதினொன்று", 11, "ones"],
    ["பதினொரு", 11, "ones"],
    ["பதினோன்று", 11, "ones"],
    ["பதினொண்ணு", 11, "ones"],

    // Tens complete + connecting forms
    ["தொண்ணூற்று", 90, "tensprefix"],
    ["தொண்ணூற்றி", 90, "tensprefix"],
    ["தொண்ணூறு", 90, "ten"],
    ["எண்பத்து", 80, "tensprefix"],
    ["எண்பத்தி", 80, "tensprefix"],
    ["எண்பது", 80, "ten"],
    ["எழுபத்து", 70, "tensprefix"],
    ["எழுபத்தி", 70, "tensprefix"],
    ["எழுபது", 70, "ten"],
    ["அறுபத்து", 60, "tensprefix"],
    ["அறுபத்தி", 60, "tensprefix"],
    ["அறுபது", 60, "ten"],
    ["ஐம்பத்து", 50, "tensprefix"],
    ["ஐம்பத்தி", 50, "tensprefix"],
    ["ஐம்பது", 50, "ten"],
    ["நாற்பத்து", 40, "tensprefix"],
    ["நாற்பத்தி", 40, "tensprefix"],
    ["நாற்பது", 40, "ten"],
    ["முப்பத்து", 30, "tensprefix"],
    ["முப்பத்தி", 30, "tensprefix"],
    ["முப்பது", 30, "ten"],
    ["இருபத்து", 20, "tensprefix"],
    ["இருபத்தி", 20, "tensprefix"],
    ["இருபது", 20, "ten"],
    ["பத்து", 10, "ten"],
    ["பதின்", 10, "tensprefix"],

    // Fractions (before ones, so அரை is not confused)
    ["முக்கால்", 0.75, "fraction"],
    ["கால்", 0.25, "fraction"],
    ["அரை", 0.5, "fraction"],
    ["பாதி", 0.5, "fraction"],
    ["புள்ளி", 0, "point"],

    // Ones + colloquial
    ["பூஜ்ஜியம்", 0, "ones"],
    ["சுழியம்", 0, "ones"],
    ["சுன்னா", 0, "ones"],
    ["ஒன்பது", 9, "ones"],
    ["ஒம்போது", 9, "ones"],
    ["ஒண்ணு", 1, "ones"],
    ["ஒன்று", 1, "ones"],
    ["ஒன்னு", 1, "ones"],
    ["ஒரு", 1, "ones"],
    ["இரண்டு", 2, "ones"],
    ["ரெண்டு", 2, "ones"],
    ["மூன்று", 3, "ones"],
    ["மூணு", 3, "ones"],
    ["நான்கு", 4, "ones"],
    ["நாலு", 4, "ones"],
    ["ஐந்து", 5, "ones"],
    ["அஞ்சு", 5, "ones"],
    ["ஆறு", 6, "ones"],
    ["ஆரு", 6, "ones"],
    ["ஏழு", 7, "ones"],
    ["எட்டு", 8, "ones"],

    // English words (voice sometimes returns these)
    ["crore", 1e7, "crore"],
    ["lakh", 1e5, "lakh"],
    ["thousand", 1000, "thousand"],
    ["hundred", 100, "hundred"],
    ["ninety", 90, "ten"],
    ["eighty", 80, "ten"],
    ["seventy", 70, "ten"],
    ["sixty", 60, "ten"],
    ["fifty", 50, "ten"],
    ["forty", 40, "ten"],
    ["thirty", 30, "ten"],
    ["twenty", 20, "ten"],
    ["twelve", 12, "ones"],
    ["thirteen", 13, "ones"],
    ["fourteen", 14, "ones"],
    ["fifteen", 15, "ones"],
    ["sixteen", 16, "ones"],
    ["seventeen", 17, "ones"],
    ["eighteen", 18, "ones"],
    ["nineteen", 19, "ones"],
    ["eleven", 11, "ones"],
    ["ten", 10, "ten"],
    ["zero", 0, "ones"],
    ["one", 1, "ones"],
    ["two", 2, "ones"],
    ["three", 3, "ones"],
    ["four", 4, "ones"],
    ["five", 5, "ones"],
    ["six", 6, "ones"],
    ["seven", 7, "ones"],
    ["eight", 8, "ones"],
    ["nine", 9, "ones"],
    ["point", 0, "point"],

    // Tanglish / Romanized Tamil number words
    ["thonnooru", 90, "ten"],
    ["thonnuru", 90, "ten"],
    ["thonnootti", 90, "tensprefix"],
    ["irunootti", 200, "hundred"],
    ["irunooru", 200, "hundred"],
    ["irunuru", 200, "hundred"],
    ["munnooru", 300, "hundred"],
    ["naanooru", 400, "hundred"],
    ["ainooru", 500, "hundred"],
    ["ainnuru", 500, "hundred"],
    ["arunooru", 600, "hundred"],
    ["ezhunooru", 700, "hundred"],
    ["ennooru", 800, "hundred"],
    ["nootti", 100, "hundred"],
    ["nootri", 100, "hundred"],
    ["nootru", 100, "hundred"],
    ["nooru", 100, "hundred"],
    ["aayiram", 1000, "thousand"],
    ["ayiram", 1000, "thousand"],
    ["irubathu", 20, "ten"],
    ["irubadhu", 20, "ten"],
    ["irupadhu", 20, "ten"],
    ["irubathi", 20, "tensprefix"],
    ["muppathu", 30, "ten"],
    ["muppadhu", 30, "ten"],
    ["muppathi", 30, "tensprefix"],
    ["naarpadhu", 40, "ten"],
    ["narpathu", 40, "ten"],
    ["naarbadhu", 40, "ten"],
    ["aimbadhu", 50, "ten"],
    ["aimpathu", 50, "ten"],
    ["aimbathu", 50, "ten"],
    ["aimpathi", 50, "tensprefix"],
    ["arubadhu", 60, "ten"],
    ["arupadhu", 60, "ten"],
    ["ezhubadhu", 70, "ten"],
    ["ezhupathu", 70, "ten"],
    ["enbadhu", 80, "ten"],
    ["enpathu", 80, "ten"],
    ["pathinonnu", 11, "ones"],
    ["pannirendu", 12, "ones"],
    ["pannendu", 12, "ones"],
    ["pathu", 10, "ten"],
    ["paththu", 10, "ten"],
    ["patthu", 10, "ten"],
    ["ondru", 1, "ones"],
    ["onnu", 1, "ones"],
    ["rendu", 2, "ones"],
    ["rendhu", 2, "ones"],
    ["moondru", 3, "ones"],
    ["moonru", 3, "ones"],
    ["moonu", 3, "ones"],
    ["naanku", 4, "ones"],
    ["naalu", 4, "ones"],
    ["aindhu", 5, "ones"],
    ["ainthu", 5, "ones"],
    ["anju", 5, "ones"],
    ["aaru", 6, "ones"],
    ["ezhu", 7, "ones"],
    ["yezhu", 7, "ones"],
    ["ettu", 8, "ones"],
    ["onbadhu", 9, "ones"],
    ["onpathu", 9, "ones"],
    ["ombadhu", 9, "ones"],
    ["iruvathu", 20, "ten"],
    ["naappadhu", 40, "ten"],
    ["embadhu", 80, "ten"],
    ["padhimoonu", 13, "ones"],
    ["padhinaalu", 14, "ones"],
    ["padhinanju", 15, "ones"],
    ["rendaayiram", 2000, "thousand"],
    ["rendayiram", 2000, "thousand"],
    ["irandaayiram", 2000, "thousand"],
    ["moonaayiram", 3000, "thousand"],
    ["anjuayiram", 5000, "thousand"],
    ["arai", 0.5, "fraction"],

    // v7: Tamil compound tens-of-thousands + colloquial / Tirunelveli forms
    ["தொண்ணூறாயிரத்து", 90000, "thousand"], ["தொண்ணூறாயிரம்", 90000, "thousand"],
    ["எண்பதாயிரத்து", 80000, "thousand"], ["எண்பதாயிரம்", 80000, "thousand"], ["எம்பதாயிரம்", 80000, "thousand"],
    ["எழுபதாயிரத்து", 70000, "thousand"], ["எழுபதாயிரம்", 70000, "thousand"], ["எழுவதாயிரம்", 70000, "thousand"],
    ["அறுபதாயிரத்து", 60000, "thousand"], ["அறுபதாயிரம்", 60000, "thousand"], ["அறுவதாயிரம்", 60000, "thousand"],
    ["ஐம்பதாயிரத்து", 50000, "thousand"], ["ஐம்பதாயிரம்", 50000, "thousand"], ["அம்பதாயிரத்து", 50000, "thousand"], ["அம்பதாயிரம்", 50000, "thousand"],
    ["நாற்பதாயிரத்து", 40000, "thousand"], ["நாற்பதாயிரம்", 40000, "thousand"], ["நாப்பதாயிரம்", 40000, "thousand"],
    ["முப்பதாயிரத்து", 30000, "thousand"], ["முப்பதாயிரம்", 30000, "thousand"],
    ["இருபதாயிரத்து", 20000, "thousand"], ["இருபதாயிரம்", 20000, "thousand"], ["இருவதாயிரம்", 20000, "thousand"],
    ["இருபத்தஞ்சாயிரம்", 25000, "thousand"], ["இருபத்தைந்தாயிரம்", 25000, "thousand"],
    ["பதினைந்தாயிரம்", 15000, "thousand"], ["பதினஞ்சாயிரம்", 15000, "thousand"],
    ["பன்னிரண்டாயிரம்", 12000, "thousand"],
    ["பத்தாயிரத்து", 10000, "thousand"], ["பத்தாயிரம்", 10000, "thousand"],
    ["லெட்சம்", 1e5, "lakh"], ["லச்சம்", 1e5, "lakh"], ["லெச்சம்", 1e5, "lakh"],
    ["நூத்தம்பது", 150, "hundred"], ["நூத்தியம்பது", 150, "hundred"],
    ["அஞ்ஞூறு", 500, "hundred"], ["அஞ்சுநூறு", 500, "hundred"], ["எரநூறு", 200, "hundred"], ["எறநூறு", 200, "hundred"],
    ["தொன்னூறு", 90, "ten"], ["தொன்னூத்தி", 90, "tensprefix"],
    ["எம்பது", 80, "ten"], ["எம்பத்தி", 80, "tensprefix"],
    ["எழுவது", 70, "ten"], ["எழுவத்தி", 70, "tensprefix"],
    ["அறுவது", 60, "ten"], ["அறுவத்தி", 60, "tensprefix"],
    ["அம்பது", 50, "ten"], ["அம்பத்தி", 50, "tensprefix"], ["அம்பத்து", 50, "tensprefix"],
    ["நாப்பது", 40, "ten"], ["நாப்பத்தி", 40, "tensprefix"],
    ["முப்பத்தஞ்சு", 35, "ones"], ["இருபத்தஞ்சு", 25, "ones"], ["இருவத்தஞ்சு", 25, "ones"],
    ["இருவது", 20, "ten"], ["இருவத்தி", 20, "tensprefix"],
    ["ஒன்றரை", 1.5, "fraction"], ["ஒன்னரை", 1.5, "fraction"], ["ரெண்டரை", 2.5, "fraction"],
    // Tanglish extras
    ["irubadhayiram", 20000, "thousand"], ["irupathayiram", 20000, "thousand"], ["iruvadhayiram", 20000, "thousand"], ["iruvathayiram", 20000, "thousand"],
    ["muppadhayiram", 30000, "thousand"], ["muppathayiram", 30000, "thousand"],
    ["naarpadhayiram", 40000, "thousand"], ["naappadhayiram", 40000, "thousand"],
    ["aimbadhayiram", 50000, "thousand"], ["ambadhayiram", 50000, "thousand"], ["ambathayiram", 50000, "thousand"],
    ["pathayiram", 10000, "thousand"], ["paththayiram", 10000, "thousand"], ["pathaayiram", 10000, "thousand"],
    ["ambadhu", 50, "ten"], ["ambathu", 50, "ten"], ["ambathi", 50, "tensprefix"],
    ["naappathu", 40, "ten"], ["naapathu", 40, "ten"],
    ["iruvadhu", 20, "ten"],
    ["laksham", 1e5, "lakh"], ["latcham", 1e5, "lakh"], ["lacham", 1e5, "lakh"], ["letcham", 1e5, "lakh"],

    // v7: Hindi (Devanagari, nukta removed before matching)
    ["दो सौ", 200, "hundred"], ["दो हजार", 2000, "thousand"], ["दो लाख", 2e5, "lakh"],
    ["करोड", 1e7, "crore"], ["लाख", 1e5, "lakh"], ["हजार", 1000, "thousand"], ["सौ", 100, "hundred"],
    ["नब्बे", 90, "ten"], ["पचासी", 85, "ones"], ["अस्सी", 80, "ten"], ["पचहत्तर", 75, "ones"], ["सत्तर", 70, "ten"],
    ["पैंसठ", 65, "ones"], ["साठ", 60, "ten"], ["पचपन", 55, "ones"], ["पचास", 50, "ten"], ["पैंतालीस", 45, "ones"],
    ["चालीस", 40, "ten"], ["पैंतीस", 35, "ones"], ["तीस", 30, "ten"], ["पच्चीस", 25, "ones"], ["बीस", 20, "ten"],
    ["उन्नीस", 19, "ones"], ["अठारह", 18, "ones"], ["सत्रह", 17, "ones"], ["सोलह", 16, "ones"], ["पंद्रह", 15, "ones"], ["पन्द्रह", 15, "ones"],
    ["चौदह", 14, "ones"], ["तेरह", 13, "ones"], ["बारह", 12, "ones"], ["ग्यारह", 11, "ones"], ["दस", 10, "ten"],
    ["नौ", 9, "ones"], ["आठ", 8, "ones"], ["सात", 7, "ones"], ["छह", 6, "ones"], ["छः", 6, "ones"], ["पांच", 5, "ones"],
    ["चार", 4, "ones"], ["तीन", 3, "ones"], ["एक", 1, "ones"],
    ["डेढ", 1.5, "fraction"], ["ढाई", 2.5, "fraction"], ["सवा", 1.25, "fraction"],
    // v7: Marathi
    ["कोटी", 1e7, "crore"], ["हजार", 1000, "thousand"],
    ["नऊशे", 900, "hundred"], ["आठशे", 800, "hundred"], ["सातशे", 700, "hundred"], ["सहाशे", 600, "hundred"], ["पाचशे", 500, "hundred"],
    ["चारशे", 400, "hundred"], ["तीनशे", 300, "hundred"], ["दोनशे", 200, "hundred"], ["अडीचशे", 250, "hundred"], ["दीडशे", 150, "hundred"],
    ["शंभर", 100, "hundred"], ["नव्वद", 90, "ten"], ["ऐंशी", 80, "ten"], ["पंच्याहत्तर", 75, "ones"], ["पासष्ट", 65, "ones"],
    ["पंचावन्न", 55, "ones"], ["पन्नास", 50, "ten"], ["पंचेचाळीस", 45, "ones"], ["चाळीस", 40, "ten"], ["पस्तीस", 35, "ones"],
    ["पंचवीस", 25, "ones"], ["वीस", 20, "ten"], ["एकोणीस", 19, "ones"], ["अठरा", 18, "ones"], ["सतरा", 17, "ones"], ["सोळा", 16, "ones"],
    ["पंधरा", 15, "ones"], ["चौदा", 14, "ones"], ["तेरा", 13, "ones"], ["बारा", 12, "ones"], ["अकरा", 11, "ones"], ["दहा", 10, "ten"],
    ["नऊ", 9, "ones"], ["सहा", 6, "ones"], ["पाच", 5, "ones"], ["दोन", 2, "ones"],
    ["दीड", 1.5, "fraction"], ["अडीच", 2.5, "fraction"],
    // v7: Hinglish / Marathi romanized
    ["do sau", 200, "hundred"], ["do hazaar", 2000, "thousand"], ["do hazar", 2000, "thousand"], ["do hajar", 2000, "thousand"], ["do lakh", 2e5, "lakh"],
    ["karod", 1e7, "crore"], ["lac", 1e5, "lakh"], ["laakh", 1e5, "lakh"],
    ["hazaar", 1000, "thousand"], ["hazar", 1000, "thousand"], ["hajaar", 1000, "thousand"], ["hajar", 1000, "thousand"],
    ["sau", 100, "hundred"], ["shambhar", 100, "hundred"], ["shambar", 100, "hundred"],
    ["donshe", 200, "hundred"], ["teenshe", 300, "hundred"], ["paachshe", 500, "hundred"], ["pachshe", 500, "hundred"],
    ["nabbe", 90, "ten"], ["navvad", 90, "ten"], ["assi", 80, "ten"], ["sattar", 70, "ten"], ["saath", 60, "ten"],
    ["pachaas", 50, "ten"], ["pachas", 50, "ten"], ["pannas", 50, "ten"], ["chaalis", 40, "ten"], ["chalis", 40, "ten"], ["chalees", 40, "ten"],
    ["tees", 30, "ten"], ["pachchees", 25, "ones"], ["pachees", 25, "ones"], ["pachis", 25, "ones"], ["panchvees", 25, "ones"],
    ["bees", 20, "ten"], ["vees", 20, "ten"], ["pandrah", 15, "ones"], ["pandhra", 15, "ones"], ["barah", 12, "ones"], ["gyarah", 11, "ones"],
    ["daha", 10, "ten"], ["das", 10, "ten"], ["nau", 9, "ones"], ["aath", 8, "ones"], ["saat", 7, "ones"], ["chhah", 6, "ones"], ["chhe", 6, "ones"], ["saha", 6, "ones"],
    ["paanch", 5, "ones"], ["panch", 5, "ones"], ["paach", 5, "ones"], ["chaar", 4, "ones"], ["char", 4, "ones"], ["teen", 3, "ones"], ["don", 2, "ones"], ["ek", 1, "ones"],
    ["dedh", 1.5, "fraction"], ["dhai", 2.5, "fraction"], ["adich", 2.5, "fraction"], ["deed", 1.5, "fraction"]
  ];

  // Sort longest word first for greedy match
  WORD_SPECS.sort((a, b) => b[0].length - a[0].length);

  const IGNORE_WORDS = new Set([
    "ரூபாய்", "ரூபா", "ருபாய்", "rupees", "rupee", "rs", "inr",
    "மட்டும்", "ம்", "and", "only",
    "கிலோ", "கிலோகிராம்", "kg", "kgs", "kilo", "kilos", "kilogram", "kilograms",
    "லிட்டர்", "லிட்டர்", "liter", "litre", "liters", "litres", "l",
    "கிராம்", "gram", "grams", "g",
    "பொட்டலம்", "packet", "packets", "pck",
    "எண்ணிக்கை", "quantity", "qty",
    "அலகு", "unit", "units"
  ]);

  function normalizeDigits(str) {
    return String(str)
      .replace(/[௦-௯]/g, (ch) => TAMIL_DIGITS[ch] || ch)
      .replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 0x0966))
      .replace(/[\u0AE6-\u0AEF]/g, (ch) => String(ch.charCodeAt(0) - 0x0AE6))
      .replace(/[\u0C66-\u0C6F]/g, (ch) => String(ch.charCodeAt(0) - 0x0C66))
      .replace(/[\u0CE6-\u0CEF]/g, (ch) => String(ch.charCodeAt(0) - 0x0CE6))
      .replace(/[\u0D66-\u0D6F]/g, (ch) => String(ch.charCodeAt(0) - 0x0D66))
      .replace(/[\u09E6-\u09EF]/g, (ch) => String(ch.charCodeAt(0) - 0x09E6));
  }

  // Devanagari spelling variants: drop nukta, precomposed nukta letters -> base,
  // chandrabindu -> anusvara. So हज़ार / हजार and पाँच / पांच match the same word.
  const DEVA_NUKTA_MAP = { "\u0958": "\u0915", "\u0959": "\u0916", "\u095A": "\u0917", "\u095B": "\u091C", "\u095C": "\u0921", "\u095D": "\u0922", "\u095E": "\u092B", "\u095F": "\u092F" };
  function normalizeDeva(str) {
    return String(str)
      .replace(/[\u0958-\u095F]/g, (ch) => DEVA_NUKTA_MAP[ch] || ch)
      .replace(/\u093C/g, "")
      .replace(/\u0901/g, "\u0902");
  }

  function stripNoise(raw) {
    let s = normalizeDeva(normalizeDigits(String(raw || ""))).trim();
    s = s.replace(/[₹]/g, " ");
    s = s.replace(/ரூ\.?/g, " ");
    s = s.replace(/rs\.?/gi, " ");
    s = s.replace(/,/g, "");
    s = s.replace(/[-–—]/g, " - ");
    s = s.replace(/[=]/g, " ");
    s = s.replace(/[()]/g, " ");
    s = s.replace(/\s+/g, " ").trim();
    s = groupDigits(s);
    s = expandThousandForms(s);
    return s;
  }

  // v16: "10 000" / "1 00 000" (space as thousands separator) is ONE number, not "10" and "000".
  function groupDigits(s) {
    return String(s)
      .replace(/(^|[^\d.])(\d{1,3})((?: 000)+)(?![\d])/g, (m, pre, a, rest) => pre + a + rest.replace(/ /g, ""))
      .replace(/(^|[^\d.])(\d{1,2})((?: \d{2})+ \d{3})(?![\d])/g, (m, pre, a, rest) => pre + a + rest.replace(/ /g, ""));
  }

  // v16: Tamil "N + ஆயிரம்" sandhi stems: பத்தாயிரம் = பத்த+ாயிரம், ஐயாயிரம் = ஐய+ாயிரம், ரெண்டாயிரம் = ரெண்ட+ாயிரம் …
  const TA_THOUSAND_STEMS = {};
  (function () {
    const add = (n, list) => list.split(" ").forEach((w) => { TA_THOUSAND_STEMS[w] = n; });
    add(1, "ஒர ஓர ஒன்றா ஒன்ற ஒண்ணா");
    add(2, "இரண்ட ரெண்ட ரண்ட இரெண்ட இருண்ட இரண்டு இரு இருத ரெண்டு இர");
    add(3, "மூவ மூண மூன்ற மூன மூணு மூன்று முவ முன்ற மூ");
    add(4, "நால நான்க நாங்க நாலு நாண்க நால்வ நாக நாற்");
    add(5, "ஐய ஐந்த ஐஞ்ச அஞ்ச ஐம்ப அய்ய ஐ ஐந்து அஞ்சு ஐஞ்சு");
    add(6, "ஆற அற ஆறு ஆர");
    add(7, "ஏழ எழ ஏழு ஏலு");
    add(8, "எட்ட எட்டு எடு");
    add(9, "ஒன்பத ஒம்பத ஒன்பது ஒம்பது ஒண்பத தொம்பத");
    add(10, "பத்த பத பத்து");
    add(11, "பதினொர பதினொன்ற பதினொண்ற");
    add(12, "பன்னிரண்ட பனிரண்ட பன்னிரெண்ட பன்னெண்ட பன்னிரண்டு");
    add(13, "பதின்மூன்ற பதிமூன்ற பதிமூண பதின்மூண பதிமூன");
    add(14, "பதினான்க பதினால பதிநால பதினாங்க");
    add(15, "பதினைந்த பதினஞ்ச பதினைஞ்ச பதினைந்து");
    add(16, "பதினாற பதினாற");
    add(17, "பதினேழ பதினேழு");
    add(18, "பதினெட்ட பதினெட்டு");
    add(19, "பத்தொன்பத பத்தொம்பத");
    add(20, "இருப இருவ இருபத இருவத இருபது");
    add(25, "இருபத்தைந்த இருபத்தஞ்ச இருபத்தைஞ்ச");
    add(30, "முப்ப முப்பத முப்பது");
    add(35, "முப்பத்தைந்த முப்பத்தஞ்ச");
    add(40, "நாற்ப நாற்பத நாப்பத நாற்பது நாப்பது நாப்ப");
    add(45, "நாற்பத்தைந்த நாப்பத்தஞ்ச");
    add(50, "ஐம்பத அம்பத ஐம்பது அம்பது");
    add(60, "அறுபத அறுவத அறுபது");
    add(70, "எழுபத எழுவத எழுபது");
    add(80, "எண்பத எண்பது");
    add(90, "தொண்ணூற்ற தொண்ணூறு");
  })();
  const LA_THOUSAND_STEMS = {};
  (function () {
    const add = (n, list) => list.split(" ").forEach((w) => { LA_THOUSAND_STEMS[w] = n; });
    // canonical: lower-case, no "h", doubled letters collapsed, d→t, b→p, final vowel dropped, aa→a …
    add(1, "or on");
    add(2, "rent irant irent rant");
    add(3, "mon mun mu moond");
    add(4, "nal nang nank nan");
    add(5, "anj ainj aint aim ay aiy anc");
    add(6, "ar");
    add(7, "ez yez");
    add(8, "et");
    add(9, "onpat ompat onpet ombot");
    add(10, "pat pet");
    add(15, "patinaint patinanj patinainj");
    add(20, "irupat iruvat");
    add(30, "muppat");
    add(40, "narpat nappat napat");
    add(50, "ampat aimpat");
    add(60, "arupat");
    add(70, "ezupat");
    add(80, "enpat empat");
  })();
  function canonLatinStem(w) {
    let c = String(w).toLowerCase().replace(/h/g, "").replace(/d/g, "t").replace(/b/g, "p").replace(/w/g, "v");
    c = c.replace(/(.)\1+/g, "$1").replace(/[aeiou]+$/g, "");
    return c;
  }
  const TA_TENS = { "இருப": 20, "இருவ": 20, "முப்ப": 30, "நாற்ப": 40, "நாப்ப": 40, "ஐம்ப": 50, "அம்ப": 50, "அறுப": 60, "அறுவ": 60, "எழுப": 70, "எண்ப": 80, "தொண்ணூற்": 90 };
  const TA_ONES_WORD = { 1: "தொன்று தொண்ணு தொன்னு", 2: "திரண்டு திரெண்டு தெண்டு தெரண்டு", 3: "துமூன்று துமூணு தமூணு தமூன்று", 4: "துநான்கு துநாலு தினான்கு துநான்கு", 5: "தைந்து தஞ்சு தைஞ்சு", 6: "தாறு தாரு", 7: "தேழு தெழு", 8: "தெட்டு", 9: "தொன்பது தொம்பது தொண்பது" };
  const TA_ONES_STEM = { 1: "தொன்ற", 2: "திரண்ட திரெண்ட தெண்ட", 3: "துமூவ துமூண துமூன்ற தமூவ தமூன்ற", 4: "துநால துநான்க தினான்க", 5: "தைந்த தஞ்ச தைஞ்ச", 6: "தாற", 7: "தேழ", 8: "தெட்ட", 9: "தொன்பத தொம்பத" };
  const TA_COMPOUND = {}; // "இருபத்திரண்டு" → 22
  const TA_COMPOUND_STEM = {}; // "இருபத்திரண்ட" → 22 (before "ாயிரம்")
  (function () {
    Object.keys(TA_TENS).forEach((t) => {
      const tn = TA_TENS[t];
      const stemEnd = t === "தொண்ணூற்" ? "" : "த்";
      for (let o = 1; o <= 9; o++) {
        TA_ONES_WORD[o].split(" ").forEach((w) => { TA_COMPOUND[t + stemEnd + w] = tn + o; });
        TA_ONES_STEM[o].split(" ").forEach((w) => { TA_COMPOUND_STEM[t + stemEnd + w] = tn + o; });
      }
    });
    // தொண்ணூற்றொன்று … (90 + n)
    const nin = { 1: "றொன்று", 2: "றிரண்டு", 3: "றுமூன்று", 4: "றுநான்கு", 5: "றைந்து", 6: "றாறு", 7: "றேழு", 8: "றெட்டு", 9: "றொன்பது" };
    for (let o = 1; o <= 9; o++) TA_COMPOUND["தொண்ணூற்" + nin[o].replace(/^ற/, "ற")] = 90 + o;
  })();
  function expandTamilCompounds(t) {
    if (!/[\u0B80-\u0BFF]/.test(t)) return t;
    return t.replace(/[\u0B80-\u0BFF]+/g, (w) => (TA_COMPOUND[w] ? " " + TA_COMPOUND[w] + " " : w));
  }
  // Tanglish number words: any spelling that sounds the same ("pathinaindhu" = "pathinainthu" = 15)
  const LA_NUM_CANON = {};
  (function () {
    const add = (n, kind, list) => list.split(" ").forEach((w) => { LA_NUM_CANON[w] = [n, kind]; });
    add(1, "ones", "oru onu ontru ontu");
    add(2, "ones", "rentu irantu irentu rantu irantu");
    add(3, "ones", "monu munu montru muntru montu");
    add(4, "ones", "nalu nangu nanku nangu");
    add(5, "ones", "anju ainju aintu anchu");
    add(6, "ones", "aru");
    add(7, "ones", "ezu yezu elu");
    add(8, "ones", "etu");
    add(9, "ones", "onpatu ompatu onpotu ompotu tompatu tonpatu");
    add(10, "ones", "patu");
    add(11, "ones", "patinonu patinontu");
    add(12, "ones", "panirantu panirentu panentu panirentu panrentu");
    add(13, "ones", "patimonu patinmonu patimontu");
    add(14, "ones", "patinalu patinangu patinanku");
    add(15, "ones", "patinaintu patinanju patinainju patinanchu");
    add(16, "ones", "patinaru");
    add(17, "ones", "patinezu");
    add(18, "ones", "patinetu");
    add(19, "ones", "patonpatu patompatu");
    add(20, "ones", "irupatu iruvatu");
    add(30, "ones", "mupatu");
    add(40, "ones", "narpatu nalpatu napatu nanpatu");
    add(50, "ones", "aimpatu ampatu");
    add(60, "ones", "arupatu aruvatu");
    add(70, "ones", "ezupatu");
    add(80, "ones", "enpatu empatu");
    add(90, "ones", "tonoru tonuru tonnuru");
    add(100, "hundred", "noru nuru");
    add(200, "hundred", "irunoru irunuru");
    add(300, "hundred", "munoru munnoru munuru");
    add(400, "hundred", "nanoru nanuru");
    add(500, "hundred", "ainoru ainuru ainoru anjunoru");
    add(600, "hundred", "aranoru aranuru");
    add(700, "hundred", "ezunoru ezunuru");
    add(800, "hundred", "etunoru enoru etunuru");
    add(900, "hundred", "tolayiram");
  })();
  function laNumCanon(w) {
    return String(w).toLowerCase().replace(/h/g, "").replace(/d/g, "t").replace(/b/g, "p").replace(/w/g, "v").replace(/(.)\1+/g, "$1");
  }
  const TA_THOUSAND_RE = /([\u0B80-\u0BFF]*?)ாயிர(?:ம்|த்து|த்தி|மும்|ம)(?![\u0B80-\u0BFF])/g;
  const LA_THOUSAND_RE = /\b([A-Za-z]+?)a?(?:aayir|ayir|aayur|ayur)(?:am|um|athu|u|a)?\b/gi;
  function expandThousandForms(s) {
    let t = String(s);
    if (/[\u0B80-\u0BFF]/.test(t) && t.indexOf("ாயிர") !== -1) {
      t = t.replace(TA_THOUSAND_RE, (m, stem) => {
        const n = stem ? (TA_THOUSAND_STEMS[stem] || TA_COMPOUND_STEM[stem]) : null;
        return n ? " " + n + " ஆயிரம் " : m;
      });
    }
    t = expandTamilCompounds(t);
    if (/aa?yi?[ru]/i.test(t)) {
      t = t.replace(LA_THOUSAND_RE, (m, stem) => {
        const n = LA_THOUSAND_STEMS[canonLatinStem(stem)];
        return n ? " " + n + " thousand " : m;
      });
    }
    return t.replace(/\s+/g, " ").trim();
  }

  const DEVA_SUFFIXES = new Set(["ला", "चा", "ची", "चे", "च्या", "ने", "ही", "मध्ये", "वर", "नी", "को", "का", "की", "के", "से", "में"]);

  function tokenize(s) {
    const tokens = [];
    let i = 0;
    let lastEnd = -1;
    const lower = s;
    while (i < lower.length) {
      const ch = lower[i];
      if (/\s/.test(ch) || ch === "," || ch === "+") {
        i += 1;
        continue;
      }
      if (ch === "-" && tokens.length === 0) {
        tokens.push({ kind: "sign", value: -1, raw: "-" });
        i += 1;
        continue;
      }
      if (ch === "-") {
        i += 1;
        continue;
      }
      // ASCII number (int or decimal)
      if (/[0-9]/.test(ch) || (ch === "." && i + 1 < lower.length && /[0-9]/.test(lower[i + 1]))) {
        let j = i;
        let num = "";
        while (j < lower.length && /[0-9.]/.test(lower[j])) {
          num += lower[j];
          j += 1;
        }
        const n = Number(num);
        if (!Number.isNaN(n) && num !== ".") {
          tokens.push({ kind: "num", value: n, raw: num });
          i = j;
          continue;
        }
      }
      // v16: a whole Latin word that sounds like a Tamil number word ("pathinaindhu", "naarpathu", "ettunooru")
      if (/[A-Za-z]/.test(ch) && (i === 0 || !/[A-Za-z]/.test(lower[i - 1]))) {
        let e = i;
        while (e < lower.length && /[A-Za-z]/.test(lower[e])) e += 1;
        const hit = LA_NUM_CANON[laNumCanon(lower.slice(i, e))];
        if (hit && e - i >= 3) {
          tokens.push({ kind: hit[1], value: hit[0], raw: lower.slice(i, e) });
          i = e;
          lastEnd = e;
          continue;
        }
      }
      // Word match (case-insensitive for latin)
      const rest = lower.slice(i);
      const restLower = rest.toLowerCase();
      let matched = false;
      for (const [word, value, kind] of WORD_SPECS) {
        const w = word;
        const chunk = word[0] <= "z" ? restLower : rest;
        if (chunk.startsWith(w)) {
          const after = i + w.length;
          const nextCh = lower[after];
          // Don't match latin word mid-token (e.g. "ten" in "tender")
          if (word[0] <= "z" && nextCh && /[a-zA-Z]/.test(nextCh)) {
            continue;
          }
          // Devanagari: "एक" must not match inside "एकदम". Allow inflection
          // (vowel sign / virama right after) or a short case suffix (शंभरला, हजाराचे).
          if (/[\u0900-\u097F]/.test(word[0]) && nextCh && /[\u0900-\u097F]/.test(nextCh) && !/[\u093E-\u094D]/.test(nextCh)) {
            let k = after;
            while (k < lower.length && /[\u0900-\u097F]/.test(lower[k])) k += 1;
            const tail = lower.slice(after, k);
            if (!DEVA_SUFFIXES.has(tail)) continue;
          }
          // v8: Devanagari number words only at a word start ("चार" is not inside "कर्मचारी")
          if (/[\u0900-\u097F]/.test(word[0]) && i > 0 && /[\u0900-\u097F]/.test(lower[i - 1]) && lastEnd !== i) continue;
          tokens.push({ kind, value, raw: w });
          i = after;
          lastEnd = after;
          matched = true;
          break;
        }
      }
      if (matched) continue;

      // Skip an ignore word
      let skipped = false;
      const restL = rest.toLowerCase();
      for (const w of IGNORE_WORDS) {
        if (restL.startsWith(w) || rest.startsWith(w)) {
          const after = i + w.length;
          const nextCh = lower[after];
          if (w[0] <= "z" && nextCh && /[a-zA-Z]/.test(nextCh)) continue;
          i = after;
          skipped = true;
          break;
        }
      }
      if (skipped) continue;

      // Skip a single unknown char (punctuation) or consume a tamil/letter chunk
      i += 1;
    }
    return tokens;
  }

  /**
   * Parse Tamil / English / digit number words into a JS number.
   * Returns null if nothing numeric could be read.
   */
  function parseTamilNumber(raw) {
    if (raw == null) return null;
    const text = stripNoise(raw);
    if (!text) return null;

    // Fast path: plain numeric
    const plain = text.replace(/^[+\s]+/, "");
    const sign0 = /^\s*-/.test(text) ? -1 : 1;
    if (/^-?\d+(\.\d+)?$/.test(plain.replace(/^\s*-/, "").trim() ? text.replace(/\s/g, "") : "")) {
      const n = Number(text.replace(/\s/g, ""));
      if (!Number.isNaN(n)) return n;
    }
    if (/^-?\d+(\.\d+)?$/.test(text.replace(/\s/g, ""))) {
      const n = Number(text.replace(/\s/g, ""));
      if (!Number.isNaN(n)) return n;
    }

    const tokens = tokenize(text);
    if (!tokens.length) return null;

    let sign = 1;
    let total = 0;
    let group = 0;
    let current = 0;
    let saw = false;
    let pendingPoint = false;
    let fractionDigits = "";

    function flushCurrent() {
      if (pendingPoint && fractionDigits) {
        current = current + Number("0." + fractionDigits);
        pendingPoint = false;
        fractionDigits = "";
      }
    }

    function addNumber(n) {
      flushCurrent();
      current += n;
      saw = true;
    }

    function applyScale(scale) {
      flushCurrent();
      const base = current === 0 ? 1 : current;
      const piece = base * scale;
      // If scale is smaller than what's already in group in a way that means append? 
      // Standard Indian grouping: when we hit a scale, add to group.
      // If we already have a larger/equal unfinished group? For "ஆயிரத்து நூறு":
      // thousand(1000) then hundred(100) → group 1000 + 100
      if (current === 0 && group > 0 && scale < group) {
        // e.g. already flushed? shouldn't happen
      }
      group += piece;
      current = 0;
      saw = true;
    }

    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      if (tok.kind === "sign") {
        sign = tok.value;
        continue;
      }
      if (tok.kind === "point") {
        flushCurrent();
        pendingPoint = true;
        fractionDigits = "";
        saw = true;
        continue;
      }
      if (pendingPoint && (tok.kind === "num" || tok.kind === "ones" || tok.kind === "ten")) {
        // digits after point
        const as = String(tok.value);
        if (/^\d+$/.test(as)) {
          fractionDigits += as;
          saw = true;
          continue;
        }
      }
      if (tok.kind === "fraction") {
        flushCurrent();
        current += tok.value;
        saw = true;
        continue;
      }
      if (tok.kind === "crore") {
        applyScale(1e7);
        continue;
      }
      if (tok.kind === "lakh") {
        applyScale(1e5);
        continue;
      }
      if (tok.kind === "thousand") {
        applyScale(1000);
        continue;
      }
      if (tok.kind === "hundred") {
        applyScale(100);
        // value already includes multiplier for இருநூறு etc. (value is 200, kind hundred)
        // Wait: applyScale uses current * scale. For இருநூறு, value is 200 kind hundred.
        // That's wrong if we treat it as scale 100.
        // Fix: compound hundreds have the full value in `value`.
        // I already pushed {kind:"hundred", value:200} for இருநூறு.
        // applyScale(100) would do (current||1)*100 which is wrong.
        // I'll handle this below by not using generic applyScale for those.
        continue;
      }
      if (tok.kind === "ten" || tok.kind === "tensprefix" || tok.kind === "ones" || tok.kind === "num") {
        addNumber(tok.value);
        continue;
      }
    }
    // The hundred handling above is broken. I'll rewrite the loop more carefully
    // by doing a second implementation below and using that.
    return parseTokens(tokens);
  }

  function parseTokens(tokens) {
    if (!tokens.length) return null;
    let sign = 1;
    let total = 0;
    let group = 0; // between major scales
    let current = 0;
    let saw = false;
    let pendingPoint = false;
    let fractionDigits = "";

    function flushPoint() {
      if (pendingPoint) {
        if (fractionDigits) current += Number("0." + fractionDigits);
        pendingPoint = false;
        fractionDigits = "";
      }
    }

    function takeCurrentOrOne() {
      flushPoint();
      const n = current === 0 ? 1 : current;
      current = 0;
      return n;
    }

    for (const tok of tokens) {
      if (tok.kind === "sign") {
        sign = tok.value;
        continue;
      }
      if (tok.kind === "point") {
        flushPoint();
        pendingPoint = true;
        fractionDigits = "";
        saw = true;
        continue;
      }
      if (pendingPoint && (tok.kind === "num" || tok.kind === "ones" || tok.kind === "ten")) {
        const as = String(tok.value);
        if (/^\d+$/.test(as) && !String(tok.raw || "").includes(".")) {
          fractionDigits += as;
          saw = true;
          continue;
        }
        flushPoint();
      }

      if (tok.kind === "fraction") {
        flushPoint();
        current += tok.value;
        saw = true;
        continue;
      }

      if (tok.kind === "crore") {
        // "கோடி" with optional preceding number; compound not used
        const n = takeCurrentOrOne();
        total += (group + n) * tok.value;
        group = 0;
        saw = true;
        continue;
      }
      if (tok.kind === "lakh") {
        let n = takeCurrentOrOne();
        if (n >= tok.value) { group += n; n = 0; total += group; group = 0; saw = true; continue; }
        total += (group + n) * tok.value;
        group = 0;
        saw = true;
        continue;
      }
      if (tok.kind === "thousand") {
        // "ஆயிரம்" (1000) or "இரண்டாயிரம்" (2000)
        flushPoint();
        if (tok.value > 1000 && current === 0) {
          group += tok.value;
        } else if (tok.value > 1000 && current !== 0) {
          // "இருபத்து ஐந்தாயிரம்": tens + ones-thousand = 25 × 1000
          if (current < 100) group += (current + tok.value / 1000) * 1000;
          else { group += current; group += tok.value; }
          current = 0;
        } else {
          // v16: a digit number that is already thousands ("10000 ஆயிரம்") is not multiplied again
          const n = current === 0 ? 1 : current;
          current = 0;
          group += n >= 1000 ? n : n * 1000;
        }
        saw = true;
        continue;
      }
      if (tok.kind === "hundred") {
        flushPoint();
        if (tok.value > 100 && current === 0) {
          // இருநூறு = 200 already
          group += tok.value;
        } else if (tok.value > 100) {
          group += current;
          current = 0;
          group += tok.value;
        } else {
          const n = current === 0 ? 1 : current;
          current = 0;
          group += n * 100;
        }
        saw = true;
        continue;
      }

      if (tok.kind === "ten" || tok.kind === "tensprefix" || tok.kind === "ones" || tok.kind === "num") {
        if (pendingPoint && /^\d+$/.test(String(tok.value))) {
          fractionDigits += String(tok.value);
          saw = true;
          continue;
        }
        flushPoint();
        current += tok.value;
        saw = true;
        continue;
      }
    }
    flushPoint();
    if (!saw) return null;
    const result = sign * (total + group + current);
    // Guard against floating dust
    const rounded = Math.round(result * 1000) / 1000;
    return rounded;
  }

  /**
   * Amount from qty × unit price, or from a bulk reference rate.
   * If refQty and refAmount are provided and refQty !== 0,
   * unit price = refAmount / refQty, amount = qty * unit price.
   */
  function computeAmount({ qty, unitPrice, refQty, refAmount, amountOverride }) {
    if (amountOverride != null && amountOverride !== "" && !Number.isNaN(Number(amountOverride))) {
      // Only use override when explicitly provided; callers decide.
    }
    const q = Number(qty);
    if (refQty != null && refQty !== "" && refAmount != null && refAmount !== "") {
      const rq = Number(refQty);
      const ra = Number(refAmount);
      if (!Number.isNaN(q) && !Number.isNaN(rq) && !Number.isNaN(ra) && rq !== 0) {
        const unit = ra / rq;
        const amt = q * unit;
        return { amount: roundMoney(amt), unitPrice: roundMoney(unit), source: "bulk" };
      }
    }
    const up = Number(unitPrice);
    if (!Number.isNaN(q) && !Number.isNaN(up) && q !== 0 && unitPrice !== "" && unitPrice != null) {
      return { amount: roundMoney(q * up), unitPrice: roundMoney(up), source: "unit" };
    }
    return { amount: null, unitPrice: Number.isNaN(up) ? null : up, source: null };
  }

  function roundMoney(n) {
    if (n == null || Number.isNaN(n)) return n;
    return Math.round(Number(n) * 100) / 100;
  }

  // v12: the shop's "business day" can end after midnight (default set by the app from Settings; 0 here = plain calendar day).
  let DAY_CUTOFF = 0;
  function normalizeCutoff(h) {
    const n = Math.round(Number(h));
    return Number.isNaN(n) || n < 0 || n > 6 ? 3 : n;
  }
  function setDayCutoff(h) { DAY_CUTOFF = h === 0 || h === "0" ? 0 : normalizeCutoff(h); return DAY_CUTOFF; }
  function getDayCutoff() { return DAY_CUTOFF; }
  /** Business day (YYYY-MM-DD, Asia/Calcutta): before the cutoff hour it is still the previous day. */
  function todayISO(now) {
    const t = now ? new Date(now).getTime() : Date.now();
    return calendarDay(t - DAY_CUTOFF * 3600000);
  }
  function calendarDay(now) {
    const d = now ? new Date(now) : new Date();
    // Asia/Calcutta
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Calcutta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(d);
    const y = parts.find((p) => p.type === "year").value;
    const m = parts.find((p) => p.type === "month").value;
    const day = parts.find((p) => p.type === "day").value;
    return `${y}-${m}-${day}`;
  }

  function normalizeDate(d) {
    if (!d) return todayISO();
    const s = String(d).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    return todayISO();
  }

  function newId() {
    return (
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 10)
    );
  }

  function defaultMenu() {
    return [
      { id: "idli", nameTa: "இட்லி", nameEn: "Idli", price: 10, unit: "எண்ணிக்கை", costPrice: 3.5 },
      { id: "dosa", nameTa: "தோசை", nameEn: "Dosa", price: 40, unit: "எண்ணிக்கை", costPrice: 12 },
      { id: "vada", nameTa: "வடை", nameEn: "Vada", price: 15, unit: "எண்ணிக்கை", costPrice: 5 },
      { id: "pongal", nameTa: "பொங்கல்", nameEn: "Pongal", price: 40, unit: "எண்ணிக்கை", costPrice: 12 },
      { id: "tea", nameTa: "டீ", nameEn: "Tea", price: 10, unit: "கிளாஸ்", costPrice: 4 },
      { id: "coffee", nameTa: "காபி", nameEn: "Coffee", price: 15, unit: "கிளாஸ்", costPrice: 6 }
    ];
  }

  function normalizePayMode(mode) {
    const s = String(mode || "").trim().toLowerCase();
    if (!s) return "cash";
    if (/^(upi|gpay|phonepe|யூபிஐ|google\s*pay|phope)$/.test(s)) return "upi";
    if (/^(credit|kadan|udhari|கடன்|பாக்கி|baaki|later)$/.test(s)) return "credit";
    if (/^(cash|கேஷ்|ரொக்கம்|cache)$/.test(s)) return "cash";
    return "cash";
  }

  function payModeOf(entry) {
    if (!entry || entry.payMode == null || entry.payMode === "") return "cash";
    return normalizePayMode(entry.payMode);
  }

  function addDaysISO(iso, n) {
    const d = normalizeDate(iso);
    const [y, m, day] = d.split("-").map(Number);
    const dt = new Date(y, m - 1, day + n);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    return `${yy}-${mm}-${dd}`;
  }

  function startOfWeek(iso) {
    const d = normalizeDate(iso);
    const [y, m, day] = d.split("-").map(Number);
    const dt = new Date(y, m - 1, day);
    const dow = dt.getDay();
    const diff = dow === 0 ? -6 : 1 - dow;
    return addDaysISO(d, diff);
  }

  function endOfWeek(iso) {
    return addDaysISO(startOfWeek(iso), 6);
  }

  function startOfMonth(iso) {
    return normalizeDate(iso).slice(0, 8) + "01";
  }

  function endOfMonth(iso) {
    const d = normalizeDate(iso);
    const [y, m] = d.split("-").map(Number);
    const last = new Date(y, m, 0).getDate();
    return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
  }

  function inRange(date, from, to) {
    const d = normalizeDate(date);
    return d >= from && d <= to;
  }

  function computeTotalsRange(entries, from, to) {
    const fr = normalizeDate(from);
    const toD = normalizeDate(to);
    const subset = (entries || []).filter((e) => e && !e.deleted && inRange(e.date, fr, toD));
    const t = computeTotals(subset, null);
    t.from = fr;
    t.to = toD;
    t.payments = paymentBreakdown(subset, null);
    return t;
  }

  function paymentBreakdown(entries, date) {
    const d = date ? normalizeDate(date) : null;
    const out = { cash: 0, upi: 0, credit: 0, unpaidCredit: 0 };
    for (const e of entries || []) {
      if (!e || e.deleted) continue;
      if (d && e.date !== d) continue;
      if (e.type !== "income") continue;
      const amt = Number(e.amount);
      if (!Number.isFinite(amt)) continue;
      const pm = payModeOf(e);
      out[pm] = roundMoney((out[pm] || 0) + amt);
      if (pm === "credit" && !e.creditPaid && amt > 0) {
        out.unpaidCredit = roundMoney(out.unpaidCredit + amt);
      }
    }
    return out;
  }

  /* =====================================================================
   * v15: one person, many spellings — a transliteration-based match key (Tamil / Devanagari / Latin → one phonetic form),
   * a non-destructive "merge these two people" list (settings.peopleMerges), and remembered answers for unknown items.
   * Nothing stored is rewritten: names stay as typed, the key is computed when reading.
   * ===================================================================== */
  const PH_TA_C = { "க": "k", "ங": "ng", "ச": "s", "ஞ": "n", "ட": "t", "ண": "n", "த": "t", "ந": "n", "ப": "p", "ம": "m", "ய": "y", "ர": "r", "ல": "l", "வ": "v", "ழ": "l", "ள": "l", "ற": "r", "ன": "n", "ஜ": "s", "ஷ": "s", "ஸ": "s", "ஹ": "h" };
  const PH_TA_V = { "அ": "a", "ஆ": "a", "இ": "i", "ஈ": "i", "உ": "u", "ஊ": "u", "எ": "e", "ஏ": "e", "ஐ": "ai", "ஒ": "o", "ஓ": "o", "ஔ": "au" };
  const PH_TA_S = { "ா": "a", "ி": "i", "ீ": "i", "ு": "u", "ூ": "u", "ெ": "e", "ே": "e", "ை": "ai", "ொ": "o", "ோ": "o", "ௌ": "au" };
  const PH_DV_C = { "क": "k", "ख": "k", "ग": "k", "घ": "k", "ङ": "ng", "च": "s", "छ": "s", "ज": "s", "झ": "s", "ञ": "n", "ट": "t", "ठ": "t", "ड": "t", "ढ": "t", "ण": "n", "त": "t", "थ": "t", "द": "t", "ध": "t", "न": "n", "प": "p", "फ": "p", "ब": "p", "भ": "p", "म": "m", "य": "y", "र": "r", "ल": "l", "ळ": "l", "व": "v", "श": "s", "ष": "s", "स": "s", "ह": "h" };
  const PH_DV_V = { "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o", "ऍ": "e" };
  const PH_DV_S = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e" };
  function phIsLetter(ch) { return !!ch && (/[A-Za-z0-9]/.test(ch) || PH_TA_C[ch] !== undefined || PH_DV_C[ch] !== undefined || PH_TA_V[ch] !== undefined || PH_DV_V[ch] !== undefined || PH_TA_S[ch] !== undefined || PH_DV_S[ch] !== undefined || ch === "ं" || ch === "ँ" || ch === "்" || ch === "्" || ch === "़"); }
  /** "Ravi" / "ரவி" / "रवि" / "Ravii" / "RAVEE" → "ravi". "" when the text has no letters. */
  const PH_CACHE = new Map();
  function phoneticKey(name) {
    const raw = String(name || "");
    if (PH_CACHE.has(raw)) return PH_CACHE.get(raw);
    const k = phoneticKeyRaw(raw);
    if (PH_CACHE.size > 4000) PH_CACHE.clear();
    PH_CACHE.set(raw, k);
    return k;
  }
  function phoneticKeyRaw(name) {
    const chars = Array.from(String(name || "").normalize("NFC"));
    let out = "";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      let cons = PH_TA_C[ch];
      let dev = false;
      if (cons === undefined && PH_DV_C[ch] !== undefined) { cons = PH_DV_C[ch]; dev = true; }
      if (cons !== undefined) {
        let j = i + 1;
        if (chars[j] === "़") j++;
        const nx = chars[j];
        if (nx === "்" || nx === "्") { out += cons; i = j; continue; }
        if (dev && (nx === "ं" || nx === "ँ")) { out += cons + "an"; i = j; continue; }
        const sg = dev ? PH_DV_S[nx] : PH_TA_S[nx];
        if (sg !== undefined) { out += cons + sg; i = j; continue; }
        const atEnd = !phIsLetter(chars[j]);
        out += cons + (dev && atEnd ? "" : "a");
        i = j - 1;
        continue;
      }
      if (PH_TA_V[ch] !== undefined) out += PH_TA_V[ch];
      else if (PH_DV_V[ch] !== undefined) out += PH_DV_V[ch];
      else if (PH_TA_S[ch] !== undefined) out += PH_TA_S[ch];
      else if (PH_DV_S[ch] !== undefined) out += PH_DV_S[ch];
      else if (ch === "ं" || ch === "ँ") out += "n";
      else if (ch === "்" || ch === "्" || ch === "़") continue;
      else out += ch;
    }
    let s = out.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    s = s.replace(/[^a-z0-9 ]+/g, " ");
    s = s.replace(/zh/g, "l").replace(/ch|sh/g, "s").replace(/([kgtdbpjc])h/g, "$1").replace(/ck/g, "k").replace(/x/g, "ks").replace(/q/g, "k");
    s = s.replace(/ee/g, "i").replace(/oo/g, "u").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k");
    s = s.replace(/w/g, "v").replace(/f/g, "p").replace(/z/g, "s").replace(/j/g, "s").replace(/b/g, "p").replace(/d/g, "t").replace(/g/g, "k");
    s = s.replace(/\s+/g, "").replace(/(.)\1+/g, "$1");
    return s;
  }
  /** The old spelling-only key (items, suppliers): lower case, single spaces. */
  function plainKey(name) {
    return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  }
  let PERSON_MERGES = new Map();
  function normalizePeopleMerges(list) {
    const out = [];
    const seen = new Set();
    for (const m of Array.isArray(list) ? list : []) {
      if (!m || !m.from || !m.into || m.from === m.into) continue;
      const id = String(m.id || newId());
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, from: String(m.from), into: String(m.into), fromName: String(m.fromName || ""), intoName: String(m.intoName || ""), at: m.at || new Date().toISOString() });
    }
    return out;
  }
  /** Tell the key function which people were merged by hand (call after loading / changing settings.peopleMerges). */
  function setPersonMerges(list) {
    PERSON_MERGES = new Map();
    for (const m of normalizePeopleMerges(list)) if (!PERSON_MERGES.has(m.from)) PERSON_MERGES.set(m.from, m.into);
  }
  function resolvePersonKey(k) {
    let n = 0;
    while (PERSON_MERGES.has(k) && n++ < 30) k = PERSON_MERGES.get(k);
    return k;
  }
  /** One key per real person: phonetic, merge-aware. "" for an empty name. */
  function nameKey(name) {
    const raw = String(name || "").trim();
    if (!raw) return "";
    return resolvePersonKey(phoneticKey(raw) || plainKey(raw));
  }
  /** The name already in use that is the same person (same key) — "" when there is none. */
  function canonicalPersonName(name, known) {
    const k = nameKey(name);
    if (!k) return "";
    for (const kk of known || []) if (nameKey(kk) === k) return String(kk);
    return "";
  }
  /** Stable "who was first" ordering for picking the display name of a person. */
  function firstOrd(date, at, id) { return String(date || "9999") + "|" + String(at || "") + "|" + String(id || ""); }
  function noteFirst(g, name, ord) {
    if (g._ord === undefined || ord < g._ord) { g._ord = ord; g.name = name; }
    if (!g.names) g.names = [];
    if (g.names.indexOf(name) === -1) g.names.push(name);
  }
  function cleanGroup(g) { delete g._ord; if (g.names && g.names.length < 2) delete g.names; return g; }

  /** Every person seen in entries, kadan payments and staff, grouped by key. */
  function peopleIndex(entries, settings) {
    const s = settings || {};
    const map = new Map();
    function slot(name, ord) {
      const key = nameKey(name);
      if (!key) return null;
      if (!map.has(key)) map.set(key, { key, name, names: [], count: 0, staff: false, owed: 0, _ord: undefined });
      const g = map.get(key);
      noteFirst(g, name, ord);
      return g;
    }
    for (const e of entries || []) {
      if (!e || e.deleted) continue;
      const nm = String(e.customerName || "").trim();
      if (!nm) continue;
      const g = slot(nm, firstOrd(e.date, e.createdAt, e.id));
      g.count += 1;
    }
    for (const p of normalizeKadanPay(s.kadanPay)) {
      const g = slot(p.name, firstOrd(p.date, p.at, p.id));
      if (g) g.count += 1;
    }
    for (const m of s.staff || []) {
      if (!m || !String(m.name || "").trim()) continue;
      const g = slot(String(m.name).trim(), "0000");
      if (g) { g.staff = true; g.count += 1; }
    }
    for (const g of kadanBalances(entries, s.kadanPay)) {
      const row = map.get(g.key);
      if (row) row.owed = g.owed;
    }
    return Array.from(map.values()).map((g) => { cleanGroup(g); if (!g.names) g.names = [g.name]; return g; })
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }
  function vowelless(k) { return String(k || "").replace(/[aeiou]/g, ""); }
  /** Pairs the key could not join but that look like one person (one letter off / same consonants). */
  function suggestMerges(entries, settings, limit) {
    const people = peopleIndex(entries, settings).filter((p) => p.key);
    const notSame = new Set(Array.isArray(settings && settings.peopleNotSame) ? settings.peopleNotSame : []);
    const out = [];
    for (let i = 0; i < people.length && i < 300; i++) {
      for (let j = i + 1; j < people.length && j < 300; j++) {
        const a = people[i];
        const b = people[j];
        const la = Array.from(a.key).length;
        const lb = Array.from(b.key).length;
        if (Math.min(la, lb) < 4) continue;
        const near = editDistance(a.key, b.key, 1) <= 1;
        const va = vowelless(a.key);
        const sk = va.length >= 4 && va === vowelless(b.key);
        if (!near && !sk) continue;
        const id = [a.key, b.key].sort().join("|");
        if (notSame.has(id)) continue;
        out.push({ id, a, b });
      }
    }
    return out.slice(0, limit || 6);
  }
  /** Merge person B into person A (A's name is kept). Returns the new list; nothing in entries changes. */
  function mergePeople(merges, nameA, nameB, now) {
    const list = normalizePeopleMerges(merges);
    const keep = nameKey(nameA);
    const gone = nameKey(nameB);
    if (!keep || !gone) return { ok: false, errors: ["name"] };
    if (keep === gone) return { ok: false, errors: ["same"] };
    // `into` is A's own key (not its root) so a chain A ← B ← C unmerges link by link
    const intoKey = phoneticKey(String(nameA || "")) || plainKey(nameA);
    const rec = { id: newId(), from: gone, into: intoKey, fromName: String(nameB || "").trim(), intoName: String(nameA || "").trim(), at: new Date(now || Date.now()).toISOString() };
    return { ok: true, merges: list.concat([rec]), merge: rec };
  }
  function unmergePeople(merges, id) {
    const list = normalizePeopleMerges(merges);
    const rec = list.find((m) => m.id === id);
    if (!rec) return { ok: false, errors: ["not-found"] };
    return { ok: true, merges: list.filter((m) => m.id !== id), merge: rec };
  }
  function markNotSame(settings, keyA, keyB) {
    const id = [keyA, keyB].sort().join("|");
    const cur = Array.isArray(settings && settings.peopleNotSame) ? settings.peopleNotSame : [];
    return cur.indexOf(id) === -1 ? cur.concat([id]) : cur;
  }

  /* ---- v15: unknown items — ask Varavu / Selavu instead of silently counting income ---- */
  function itemWordKey(item) { return plainKey(item); }
  function normalizeItemKinds(obj) {
    const out = {};
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      for (const k of Object.keys(obj)) {
        const v = obj[k];
        // v17: a remembered full sentence (saved by an older version) is dropped
        if (isSentenceItem((v && v.word) || k)) continue;
        const kind = v && (v.kind || v.k) || (typeof v === "string" ? v : "");
        if (!k || (kind !== "income" && kind !== "expense")) continue;
        out[k] = { kind, word: String((v && v.word) || k), at: (v && v.at) || "" };
      }
    }
    return out;
  }
  /** A parsed entry whose type was only a guess AND whose item is not in the menu / known words. */
  function needsKindChoice(e) {
    if (!e || e.ok === false) return false;
    const u = e.uncertain || {};
    if (!u.type || !u.item) return false;
    if (e.direction || e.negative || e.category) return false;
    if (e.payMode === "credit") return false;
    if (!String(e.item || "").trim()) return false;
    if (foodKey(e.item, e.itemEn) && !new RegExp(VADAPAV_RE.source, "i").test(String(e.item || "") + " " + String(e.itemEn || ""))) return false; // a dish the stall sells (idli, parotta, appam, poori …) is a known sale word
    return true;
  }
  /** Split parsed entries: ready to save (known, explicit, or remembered) and pending (ask the owner). */
  function splitUnknownItems(entries, kinds) {
    const mem = normalizeItemKinds(kinds);
    const ready = [];
    const pending = [];
    const remembered = [];
    for (const e of entries || []) {
      if (!needsKindChoice(e)) { ready.push(e); continue; }
      const hit = e.longItem ? null : mem[itemWordKey(e.item)];
      if (hit) { ready.push(applyKind(e, hit.kind)); remembered.push(e.item); } else pending.push(e);
    }
    return { ready, pending, remembered };
  }
  /** The entry with the owner's answer applied (type known now, no unknown-type warning). */
  function applyKind(e, kind) {
    const type = kind === "expense" ? "expense" : "income";
    const reasons = (e.uncertaintyReasons || []).filter((r) => r !== "type-unstated" && r !== "unknown-item");
    const u = { ...(e.uncertain || {}) };
    delete u.type;
    delete u.item;
    const out = { ...e, type, direction: type, uncertain: u, uncertaintyReasons: reasons, needsCheck: reasons.length > 0, kindChosen: true };
    if (e.longItem) { out.item = type === "expense" ? "செலவு" : "வரவு"; out.itemEn = type === "expense" ? "Expense" : "Income"; }
    if (type === "expense") {
      if (out.unit === "எண்ணிக்கை") out.unit = "";
    } else {
      out.vehicleNo = "";
      if (out.qty != null && !out.unit) out.unit = "எண்ணிக்கை";
    }
    return out;
  }
  function setItemKind(kinds, item, kind, now) {
    if (isSentenceItem(item)) return { ...normalizeItemKinds(kinds) }; // v17: never remember a sentence
    const k = itemWordKey(item);
    const out = { ...normalizeItemKinds(kinds) };
    if (!k || (kind !== "income" && kind !== "expense")) return out;
    out[k] = { kind, word: String(item).trim(), at: new Date(now || Date.now()).toISOString() };
    return out;
  }
  function forgetItemKind(kinds, key) {
    const out = { ...normalizeItemKinds(kinds) };
    delete out[key];
    return out;
  }
  function migrateV15(settings) {
    const s = { ...settings };
    s.peopleMerges = normalizePeopleMerges(s.peopleMerges);
    s.peopleNotSame = Array.isArray(s.peopleNotSame) ? s.peopleNotSame.filter((x) => typeof x === "string") : [];
    s.itemKinds = normalizeItemKinds(s.itemKinds);
    return s;
  }

  function kadanBook(entries, payments) {
    if (Array.isArray(payments)) return kadanBookV12(entries, payments);
    const groups = new Map();
    for (const e of entries || []) {
      if (!e || e.deleted) continue;
      if (e.type !== "income") continue;
      if (payModeOf(e) !== "credit") continue;
      const amt = Number(e.amount);
      if (Number.isNaN(amt) || amt <= 0) continue;
      if (e.creditPaid) continue;
      const display = String(e.customerName || "").trim() || "—";
      const key = nameKey(display) || "—";
      if (!groups.has(key)) {
        groups.set(key, { name: display, owed: 0, count: 0, entries: [] });
      }
      const g = groups.get(key);
      noteFirst(g, display, firstOrd(e.date, e.createdAt, e.id));
      g.owed = roundMoney(g.owed + amt);
      g.count += 1;
      g.entries.push({ ...e });
    }
    return [...groups.values()].map(cleanGroup).sort((a, b) => b.owed - a.owed || a.name.localeCompare(b.name));
  }

  function markKadanPaid(entries, customerName, via) {
    const key = nameKey(customerName);
    const now = new Date().toISOString();
    return (entries || []).map((e) => {
      if (!e || e.deleted) return e;
      if (e.type !== "income" || payModeOf(e) !== "credit" || e.creditPaid) return e;
      const display = String(e.customerName || "").trim() || "—";
      if (nameKey(display) !== key) return e;
      return via ? { ...e, creditPaid: true, creditPaidAt: now, creditPaidVia: via === "upi" ? "upi" : "cash", updatedAt: now } : { ...e, creditPaid: true, creditPaidAt: now, updatedAt: now };
    });
  }

  function topSelling(entries, from, to, limit) {
    const fr = normalizeDate(from);
    const toD = normalizeDate(to);
    const map = new Map();
    for (const e of entries || []) {
      if (!e || e.deleted) continue;
      if (e.type !== "income") continue;
      if (e.category === "received-from" || e.category === "paid-to") continue; // v18: money a person handed back is not a "sale"
      if (!inRange(e.date, fr, toD)) continue;
      const amt = Number(e.amount);
      if (Number.isNaN(amt) || amt <= 0) continue;
      const item = String(e.item || "").trim() || "—";
      const k = plainKey(item);
      if (!map.has(k)) map.set(k, { item, qty: 0, amount: 0, count: 0, unit: String(e.unit || "") });
      const g = map.get(k);
      g.qty += e.qty != null && !Number.isNaN(Number(e.qty)) ? Number(e.qty) : 0;
      g.amount = roundMoney(g.amount + amt);
      g.count += 1;
    }
    return [...map.values()]
      .sort((a, b) => b.amount - a.amount || b.qty - a.qty)
      .slice(0, limit || 8);
  }

  function csvEscape(v) {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function toCSV(entries) {
    const header = [
      "Date", "Type", "Item", "Qty", "Unit", "UnitPrice", "Amount",
      "Payment", "Vehicle", "Customer", "CreditPaid", "Note", "QtyUnit", "Category", "Calc"
    ];
    const rows = [header.join(",")];
    const list = (entries || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
    for (const e of list) {
      if (!e || e.deleted) continue;
      rows.push([
        e.date,
        e.type,
        csvEscape(e.item),
        e.qty == null ? "" : e.qty,
        csvEscape(e.unit),
        e.unitPrice == null ? "" : e.unitPrice,
        e.amount,
        payModeOf(e),
        csvEscape(e.vehicleNo),
        csvEscape(e.customerName),
        payModeOf(e) === "credit" ? (e.creditPaid ? "yes" : "no") : "",
        csvEscape(e.note),
        csvEscape(qtyUnitLabel(e)),
        csvEscape(e.category || ""),
        csvEscape(e.calc || "")
      ].join(","));
    }
    return "\uFEFF" + rows.join("\n");
  }

  function daySummaryText(entries, date, shopName) {
    const d = normalizeDate(date);
    const t = computeTotals(entries, d);
    const pay = paymentBreakdown(entries, d);
    const top = topSelling(entries, d, d, 5);
    const shop = shopName || "கடை கணக்கு";
    const lines = [
      shop,
      "கணக்கு / Accounts — " + d,
      "",
      "வரவு / Income: ₹" + t.income,
      "செலவு / Expense: ₹" + t.expense,
      "லாபம் / Profit: ₹" + t.profit,
      "",
      "ரொக்கம் / Cash: ₹" + pay.cash,
      "UPI: ₹" + pay.upi,
      "கடன் / Credit: ₹" + pay.credit,
      "நிலுவைக் கடன் / Unpaid credit: ₹" + pay.unpaidCredit
    ];
    if (top.length) {
      lines.push("", "அதிகம் விற்றவை / Top items:");
      top.forEach((x, i) => {
        lines.push(i + 1 + ". " + x.item + " — ₹" + x.amount + (x.qty ? " (" + x.qty + ")" : ""));
      });
    }
    return lines.join("\n");
  }

  const UNIT_ALIASES = [
    { names: ["கிலோகிராம்", "கிலோ", "kilograms", "kilogram", "kilos", "kilo", "kgs", "kg", "किलो", "किलोग्राम", "keelo", "kelo"], unit: "கிலோ", en: "kg" },
    { names: ["கிராம்", "grams", "gram", "gms", "gm", "ग्राम", "ग्रॅम", "graam"], unit: "கிராம்", en: "gram" },
    { names: ["லிட்டர்", "லீட்டர்", "liters", "litres", "liter", "litre", "ltr", "lit", "लीटर", "लिटर"], unit: "லிட்டர்", en: "litre" },
    { names: ["கிளாஸ்", "glasses", "glass", "tumbler", "டம்ளர்", "cup", "cups", "ग्लास", "कप"], unit: "கிளாஸ்", en: "glass" },
    { names: ["பொட்டலம்", "பாக்கெட்", "packets", "packet", "packt", "pck", "pkt", "पैकेट", "पाकीट", "पॅकेट", "paket", "pocket"], unit: "பொட்டலம்", en: "packet" },
    { names: ["டஜன்", "dozens", "dozen", "darjan", "dazan", "darzan", "दर्जन", "डझन", "डजन"], unit: "டஜன்", en: "dozen" },
    { names: ["மூட்டை", "bags", "bag"], unit: "மூட்டை", en: "bag" },
    { names: ["சிலிண்டர்", "cylinders", "cylinder"], unit: "சிலிண்டர்", en: "cylinder" },
    { names: ["பிளேட்", "plates", "plate", "प्लेट"], unit: "பிளேட்", en: "plate" },
    { names: ["எண்ணிக்கை", "எண்ணம்", "பீஸ்", "pieces", "piece", "pcs", "nos", "number", "पीस", "नग"], unit: "எண்ணிக்கை", en: "pcs" }
  ];

  const EXPENSE_ITEMS = [
    { names: ["தக்காளி", "takkaali", "thakkali", "thakkaali", "thakkali", "tomato", "tomatoes", "टमाटर", "टोमॅटो", "टोमाटो", "tamatar", "tamaatar"], nameTa: "தக்காளி", nameEn: "Tomato" },
    { names: ["வெங்காயம்", "vengayam", "venkayam", "onion", "onions", "प्याज", "कांदा", "कांदे", "pyaz", "pyaaz", "pyaj", "kanda"], nameTa: "வெங்காயம்", nameEn: "Onion" },
    { names: ["மாவு", "maavu", "maavu", "flour", "atta", "आटा", "पीठ", "aata"], nameTa: "மாவு", nameEn: "Flour" },
    { names: ["டீசல்", "diesel", "डीजल", "डिझेल", "डीझेल"], nameTa: "டீசல்", nameEn: "Diesel" },
    { names: ["பெட்ரோல்", "petrol", "पेट्रोल"], nameTa: "பெட்ரோல்", nameEn: "Petrol" },
    { names: ["வாயு சிலிண்டர்", "gas cylinder", "சிலிண்டர்", "cylinder", "வாயு", "gas", "கேஸ்", "गैस", "गॅस", "सिलेंडर", "सिलिंडर"], nameTa: "வாயு சிலிண்டர்", nameEn: "Gas cylinder" },
    { names: ["அரிசி", "arisi", "rice", "चावल", "तांदूळ", "तांदुळ", "chawal", "chaawal", "tandul"], nameTa: "அரிசி", nameEn: "Rice" },
    { names: ["உளுந்து", "ulundhu", "ulundu", "उडद", "उडीद", "urad"], nameTa: "உளுந்து", nameEn: "Urad dal" },
    { names: ["எண்ணெய்", "ennai", "oil", "तेल"], nameTa: "எண்ணெய்", nameEn: "Oil" },
    { names: ["சீனி", "சர்க்கரை", "சக்கரை", "seeni", "sakkarai", "sarkkarai", "sugar", "चीनी", "शक्कर", "साखर", "cheeni", "chini", "shakkar", "sakhar"], nameTa: "சீனி", nameEn: "Sugar" },
    { names: ["டீ தூள்", "டீத்தூள்", "டீ பவுடர்", "tea powder", "tea thool", "tea thul", "chai patti", "chai patti", "chaipatti", "चाय पत्ती", "चायपत्ती", "चहा पावडर", "चहापत्ती", "chaha pavdar"], nameTa: "டீ தூள்", nameEn: "Tea powder" },
    { names: ["காபி தூள்", "காபித்தூள்", "coffee powder", "coffee thool", "कॉफी पाउडर", "कॉफी पावडर"], nameTa: "காபி தூள்", nameEn: "Coffee powder" },
    { names: ["உருளைக்கிழங்கு", "உருளை", "urulai", "potato", "potatoes", "aloo", "alu", "आलू", "बटाटा", "batata"], nameTa: "உருளைக்கிழங்கு", nameEn: "Potato" },
    { names: ["மிளகாய்", "milagai", "chilli", "chillies", "chili", "mirchi", "मिर्च", "मिर्ची", "मिरची"], nameTa: "மிளகாய்", nameEn: "Chilli" },
    { names: ["தேங்காய்", "thengai", "thenga", "coconut", "nariyal", "नारियल", "नारळ", "naral"], nameTa: "தேங்காய்", nameEn: "Coconut" },
    { names: ["முட்டை", "muttai", "egg", "eggs", "anda", "ande", "अंडा", "अंडे", "अंडी"], nameTa: "முட்டை", nameEn: "Eggs" },
    { names: ["கொத்தமல்லி", "kothamalli", "coriander", "dhaniya", "धनिया", "कोथिंबीर", "kothimbir"], nameTa: "கொத்தமல்லி", nameEn: "Coriander" },
    { names: ["காய்கறி", "kaaykari", "vegetable", "vegetables", "सब्जी", "भाजी", "sabzi", "sabji", "subzi"], nameTa: "காய்கறி", nameEn: "Vegetables" },
    { names: ["பால்", "paal", "paal", "milk", "दूध", "दुध", "doodh", "dudh"], nameTa: "பால்", nameEn: "Milk", ambiguous: true },
    { names: ["வாடகை", "vaadagai", "rent", "किराया", "भाडे", "भाडं", "भाड़ा", "kiraya", "kiraaya", "bhade", "bhada", "bhaada"], nameTa: "வாடகை", nameEn: "Rent" },
    { names: ["தண்ணீர்", "thanneer", "water", "पानी", "पाणी", "paani"], nameTa: "தண்ணீர்", nameEn: "Water" },
    // v18.1: Mumbai stall purchases — always an expense, never asks Varavu / Selavu
    { names: ["துவரம் பருப்பு", "பருப்பு", "paruppu", "toor dal", "tur dal", "dal", "daal", "dhal", "दाल", "डाळ", "तूर डाळ"], nameTa: "பருப்பு", nameEn: "Dal", strict: true },
    { names: ["கடலை மாவு", "kadalai maavu", "besan", "बेसन"], nameTa: "கடலை மாவு", nameEn: "Besan", strict: true },
    { names: ["கரண்ட் பில்", "current bill", "light bill", "lightbill", "bijli bill", "bijli", "electricity", "mseb", "बिजली बिल", "बिजली", "लाइट बिल", "लाईट बिल", "वीज बिल", "वीजबिल", "वीज"], nameTa: "கரண்ட் பில்", nameEn: "Electricity bill", strict: true },
    { names: ["பேப்பர் கப்", "பேப்பர் பிளேட்", "paper cup", "paper cups", "paper plate", "paperkap", "पेपरकैप", "पत्रावळी", "पन्नी", "panni", "thaili", "थैली", "पिशवी", "pishvi", "carry bag", "கவர்", "plastic cover"], nameTa: "கவர் / கப்", nameEn: "Cups / covers", strict: true },
    { names: ["பிரெட்", "பாவ்", "pav", "paav", "bread", "ब्रेड", "पाव", "पाँव"], nameTa: "பாவ் / பிரெட்", nameEn: "Pav / Bread", strict: true, not: /bhaji|भाजी|vada|வடா|வட\s*பாவ்|वडा|misal|मिसळ|usal|उसळ|sandwich|burger|\bbhurji\b/i },
    { names: ["ஆட்டோ", "டெம்போ", "auto", "tempo", "ऑटो", "रिक्षा", "टेम्पो"], nameTa: "ஆட்டோ", nameEn: "Auto / transport", strict: true },
    { names: ["இஞ்சி", "inji", "ginger", "adrak", "अदरक", "आलं"], nameTa: "இஞ்சி", nameEn: "Ginger", strict: true }
  ];

  const TYPE_EXPENSE_RE = /(?:செலவு|selavu|selavu|expense|expenses|vaangunadhu|vaangunaathu|vaangunathu|vaanguna|vaanginen|vaangitten|வாங்குனது|வாங்கினேன்|வாங்கியது|வாங்கினது|spent|purchase|kharcha|கர்ச்சு)/i;
  const TYPE_INCOME_RE = /(?:வரவு|varavu|vithadhu|viththadhu|vittadhu|kuduthen|kuduthaen|kuduthen|கொடுத்தேன்|விற்றது|sales?|income|விற்பனை|விற்றேன்|sold)/i;
  const MINUS_RE = /(?:minus|மைனஸ்|கழிவு|சரிகட்டு|discount|தள்ளுபடி|refund|திருப்பம்|negative)/i;
  const PAY_UPI_RE = /(?:\bupi\b|யூபிஐ|gpay|phonepe|google\s*pay)/i;
  const PAY_CREDIT_RE = /(?:\bcredit\b|கடன்|kadan|udhari|பாக்கி|baaki|\blater\b)/i;
  const PAY_CASH_RE = /(?:\bcash\b|கேஷ்|ரொக்கம்)/i;
  const VEHICLE_RE = /(?:vandi|vaandi|vehicle|vaahanam|வாகன(?:ம்)?(?:\s*எண்)?)\s*[:\-]?\s*([A-Za-z]{2}\s*-?\s*\d{1,2}\s*-?\s*[A-Za-z]{1,3}\s*-?\s*\d{1,4})|(\b[A-Za-z]{2}\s*-?\s*\d{1,2}\s*-?\s*[A-Za-z]{1,3}\s*-?\s*\d{1,4}\b)/i;

  function normalizeVehicle(raw) {
    if (!raw) return "";
    return String(raw).replace(/[\s-]+/g, "").toUpperCase();
  }

  function escapeReg(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function findAlias(list, text) {
    const lower = text.toLowerCase();
    let best = null;
    for (const row of list) {
      for (const n of row.names) {
        const re = new RegExp(n.charCodeAt(0) < 128 ? "\\b" + escapeReg(n) + "\\b" : escapeReg(n), "i");
        // v18.1: rows marked strict (short Mumbai words like "pav", "dal", "auto") must match as whole words, never inside another word
        if (row.strict && row.not && row.not.test(text)) continue; // e.g. "pav bhaji" / "vada pav" are dishes, not bread
        if (row.id === "vada" && !isVadapavRow(row) && vadapavSpans(text).length && !/(?:^|\s)(?:vada|வடை)(?:\s|$)/i.test(text.replace(new RegExp(VADAPAV_RE.source, "gi"), " "))) continue; // v19.7
        if (row.strict && n.charCodeAt(0) < 128) { if (re.test(lower) && (!best || n.length > best.len)) best = { row, len: n.length, raw: n }; continue; }
        if (row.strict && /[\u0900-\u097F]/.test(n)) {
          // Devanagari: whole word, or word + a case suffix (पावचे, पाव ला) — never inside another word (पावभाजी)
          const dre = new RegExp("(?<![\\u0900-\\u097F])" + escapeReg(n) + "(?:(?:" + Array.from(DEVA_SUFFIXES).sort((x, y) => y.length - x.length).map(escapeReg).join("|") + ")(?![\\u0900-\\u097F])|(?![\\u0900-\\u097F]))");
          if (dre.test(text) && (!best || n.length > best.len)) best = { row, len: n.length, raw: n };
          continue;
        }
        if (re.test(n.charCodeAt(0) < 128 ? lower : text) || lower.includes(n.toLowerCase()) || text.indexOf(n) !== -1) {
          if (!best || n.length > best.len) best = { row, len: n.length, raw: n };
        }
      }
    }
    return best;
  }

  function stripPhrase(text, phrase) {
    if (!phrase) return text;
    const re = new RegExp(phrase.charCodeAt(0) < 128 ? "\\b" + escapeReg(phrase) + "\\b" : escapeReg(phrase), "ig");
    return text.replace(re, " ");
  }

  function menuAliases(menu) {
    const list = [];
    const src = menu && menu.length ? menu : defaultMenu();
    const extras = {
      dosa: ["தோசை", "dosai", "thosai", "thosa", "dose", "dosai", "डोसा", "दोसा", "डोसे", "dhosa"],
      idli: ["இட்லி", "இட்ளி", "idly", "itli", "iddly", "iddli", "idlee", "इडली", "इडली", "इटली", "idali"],
      tea: ["டீ", "தேநீர்", "tee", "chaya", "chaaya", "chai", "saya", "சாய்", "चाय", "चहा", "chay", "chaay", "chaha",
        // v18.1 Mumbai tapri: cutting (half glass) / kadak (strong) tea
        "cutting chai", "cutting tea", "kadak chai", "kadak tea", "cutting", "kadak", "கட்டிங் டீ", "கட்டிங் சாய்", "கட்டிங்", "कटिंग चाय", "कटिंग चहा", "कटिंग", "कटींग", "कड़क चाय", "कडक चहा", "कड़क", "कडक"],
      coffee: ["காபி", "கோபி", "kaapi", "kapi", "kopi", "cafe", "kofi", "कॉफी", "कोफी", "काफी", "कॉफ़ी", "kaafi"],
      vada: ["வடை", "vadai", "wada", "vadai", "वडा", "वडे"],
      pongal: ["பொங்கல்", "pongal", "ven pongal", "venpongal", "पोंगल"]
    };
    for (const m of src) {
      const names = [m.nameTa, m.nameEn, m.id].filter(Boolean);
      if (extras[m.id]) names.push.apply(names, extras[m.id]);
      list.push({ names, nameTa: m.nameTa, nameEn: m.nameEn, price: m.price, unit: m.unit, id: m.id, menu: true });
    }
    return list;
  }

  function extractNumbersInOrder(text) {
    // Walk the string extracting numeric tokens (digits or number words) left to right,
    // skipping already-consumed ranges via parse of maximal phrases.
    const tokens = [];
    const s = String(text || "");
    let i = 0;
    while (i < s.length) {
      if (/\s/.test(s[i])) { i += 1; continue; }
      // digits
      if (/[0-9௦-௯०-९]/.test(s[i]) || (s[i] === "-" && i + 1 < s.length && /[0-9]/.test(s[i + 1]))) {
        let j = i + (s[i] === "-" ? 1 : 0);
        while (j < s.length && /[0-9௦-௯०-९.,]/.test(s[j])) j += 1;
        // trailing "." or "," is punctuation, not part of the number
        while (j > i + 1 && /[.,]/.test(s[j - 1])) j -= 1;
        let n = parseTamilNumber(s.slice(i, j));
        let end = j;
        // "20 हजार" / "5 ஆயிரம்" / "20 thousand" / "20k": digits followed by a scale word
        const after = s.slice(j);
        const kMatch = after.match(/^\s*k\b/i);
        if (n != null && kMatch) {
          n = n * 1000;
          end = j + kMatch[0].length;
        } else if (n != null) {
          const w = after.match(/^\s*([A-Za-z\u0B80-\u0BFF\u0900-\u097F]+)/);
          if (w) {
            const toks = tokenize(stripNoise(w[1]));
            if (toks.length === 1 && /^(hundred|thousand|lakh|crore)$/.test(toks[0].kind) && toks[0].value <= 1e7 && [100, 1000, 1e5, 1e7].indexOf(toks[0].value) !== -1) {
              // v16: "10000 ஆயிரம்" — digits that are already that big are not multiplied again
              if (n < toks[0].value) n = n * toks[0].value;
              end = j + w[0].length;
            }
          }
        }
        if (n != null) tokens.push({ value: n, start: i, end: end, raw: s.slice(i, end) });
        i = end;
        continue;
      }
      // Try to parse a number-word sequence from here
      let j = i;
      // consume letters (latin or tamil)
      while (j < s.length && /[A-Za-z\u0B80-\u0BFF\u0900-\u097F]/.test(s[j])) j += 1;
      // v16: a non-number word never starts a number phrase ("கர்ணன் பத்தாயிரம்" must not swallow the name)
      if (j > i && parseTamilNumber(s.slice(i, j)) == null) {
        const nx = s.slice(j).match(/^\s+([A-Za-z\u0B80-\u0BFF\u0900-\u097F]+)/);
        const joined = nx ? parseTamilNumber(s.slice(i, j) + " " + nx[1]) : null;
        // "do sau" (two hundred) is one phrase; "கர்ணன் பத்தாயிரம்" is a name, then a number
        if (!nx || joined == null || joined === parseTamilNumber(nx[1])) { i = j; continue; }
      }
      // extend over following number words (nooru aimbadhu)
      let end = j;
      let k = j;
      while (k < s.length) {
        if (/\s/.test(s[k])) { k += 1; continue; }
        let p = k;
        while (p < s.length && /[A-Za-z\u0B80-\u0BFF\u0900-\u097F]/.test(s[p])) p += 1;
        if (p === k) break;
        const piece = s.slice(k, p);
        if (parseTamilNumber(piece) != null) {
          end = p;
          k = p;
          continue;
        }
        break;
      }
      const chunk = s.slice(i, end);
      const n = parseTamilNumber(chunk);
      if (n != null && /[A-Za-z\u0B80-\u0BFF\u0900-\u097F]/.test(chunk)) {
        tokens.push({ value: n, start: i, end: end, raw: chunk });
        i = end;
        continue;
      }
      i += 1;
    }
    return tokens;
  }

  /**
   * Parse a one-shot spoken or typed sentence into a ledger entry draft.
   * Same function is used for the big mic and the typed quick-entry box.
   */
  function parseUtterance(text, options) {
    const raw = String(text || "").trim();
    if (!raw) return { ok: false, error: "empty", raw: "" };
    const menu = (options && options.menu) || defaultMenu();
    let work = raw.replace(/\s+/g, " ");

    let vehicleNo = "";
    const vMatch = work.match(VEHICLE_RE);
    if (vMatch) {
      vehicleNo = normalizeVehicle(vMatch[1] || vMatch[2] || "");
      work = work.replace(vMatch[0], " ");
    }

    const negative = MINUS_RE.test(work);
    let payMode = "cash";
    if (PAY_CREDIT_RE.test(work)) payMode = "credit";
    else if (PAY_UPI_RE.test(work)) payMode = "upi";
    else if (PAY_CASH_RE.test(work)) payMode = "cash";

    let typeHint = null;
    if (TYPE_EXPENSE_RE.test(work)) typeHint = "expense";
    else if (TYPE_INCOME_RE.test(work)) typeHint = "income";
    if (vehicleNo && !typeHint) typeHint = "expense";

    const saleHit = findAlias(menuAliases(menu), work);
    const expHit = findAlias(EXPENSE_ITEMS, work);
    const unitHit = findAlias(UNIT_ALIASES, work);

    let item = "";
    let itemEn = "";
    let menuPrice = null;
    let menuUnit = "";
    if (saleHit && (!expHit || saleHit.len >= expHit.len)) {
      item = saleHit.row.nameTa;
      itemEn = saleHit.row.nameEn;
      menuPrice = saleHit.row.price != null ? Number(saleHit.row.price) : null;
      menuUnit = saleHit.row.unit || "";
    } else if (expHit) {
      item = expHit.row.nameTa;
      itemEn = expHit.row.nameEn;
    }

    let type = typeHint;
    if (!type) {
      if (expHit && (!saleHit || expHit.len > saleHit.len)) type = "expense";
      else if (saleHit) type = "income";
      else if (unitHit && (unitHit.row.unit === "கிலோ" || unitHit.row.unit === "லிட்டர்" || unitHit.row.unit === "சிலிண்டர்")) type = "expense";
      else if (negative) type = "income";
      else type = "income";
    }

    // Strip known keywords to find leftover name / note
    let leftover = work;
    leftover = leftover.replace(TYPE_EXPENSE_RE, " ");
    leftover = leftover.replace(TYPE_INCOME_RE, " ");
    leftover = leftover.replace(PAY_UPI_RE, " ");
    leftover = leftover.replace(PAY_CREDIT_RE, " ");
    leftover = leftover.replace(PAY_CASH_RE, " ");
    leftover = leftover.replace(MINUS_RE, " ");
    leftover = leftover.replace(/\b(?:vandi|vaandi|vehicle|vaahanam)\b/gi, " ");
    leftover = leftover.replace(/வாகன(?:ம்)?(?:\s*எண்)?/g, " ");
    if (saleHit) leftover = stripPhrase(leftover, saleHit.raw);
    if (expHit) leftover = stripPhrase(leftover, expHit.raw);
    if (unitHit) leftover = stripPhrase(leftover, unitHit.raw);
    leftover = leftover.replace(/ரூவா|ரூபாய்|ரூபா|ருபாய்|rupees?|ruva|ruwa|ruvaa|rs\.?|inr|₹/gi, " ");

    const nums = extractNumbersInOrder(work);
    let qty = null;
    let unitPrice = null;
    let amount = null;

    if (nums.length >= 2) {
      qty = nums[0].value;
      const priceNum = nums[1].value;
      const isSale = type === "income" && saleHit;
      if (isSale) {
        unitPrice = priceNum;
        amount = roundMoney(qty * unitPrice);
      } else {
        // Market talk: "tomato 3 kg 90 rupees" is a total
        amount = priceNum;
        if (qty) unitPrice = roundMoney(amount / qty);
      }
    } else if (nums.length === 1) {
      if (saleHit && type === "income" && menuPrice != null && !negative) {
        // "tea 20" → 20 teas at menu price? or total 20?
        // If unit present or number is small-ish qty, treat as qty.
        // If only "tea 20" without unit, could be qty 20 at menu price.
        qty = nums[0].value;
        unitPrice = menuPrice;
        amount = roundMoney(qty * unitPrice);
      } else {
        amount = nums[0].value;
      }
    } else if (saleHit && type === "income" && menuPrice != null && !negative) {
      qty = 1;
      unitPrice = menuPrice;
      amount = menuPrice;
    }

    if (negative && amount != null && amount > 0) amount = roundMoney(-amount);
    if (negative && unitPrice != null && amount == null) {
      amount = roundMoney(-Math.abs(unitPrice));
      unitPrice = null;
      qty = null;
    }

    const unit = (unitHit && unitHit.row.unit) || menuUnit || (type === "income" ? "எண்ணிக்கை" : "");

    // Customer name: leftover words that aren't numbers
    let customerName = "";
    let noteParts = [];
    const leftoverClean = leftover.replace(/[0-9௦-௯.,\-]+/g, " ").replace(/\s+/g, " ").trim();
    // remove leftover number-words
    let nameBits = leftoverClean;
    // strip remaining number words by iterating known short leftovers
    const bits = leftoverClean.split(/\s+/).filter(Boolean);
    const words = [];
    for (const b of bits) {
      if (parseTamilNumber(b) != null) continue;
      if (/^(rupees?|rs|inr|only|and|the|a|an|of|for|to|at|per|each|ஒன்றுக்கு|கிலோவுக்கு|க்கு)$/i.test(b)) continue;
      words.push(b);
    }
    if (payMode === "credit" && words.length) {
      customerName = words.join(" ");
    } else if (words.length) {
      if (!item) {
        if (negative) {
          item = "சரிகட்டு";
          itemEn = "Adjustment";
          noteParts = words;
        } else {
          item = words.join(" ");
        }
      } else {
        noteParts = words;
      }
    }

    if (negative) {
      const disc = raw.match(MINUS_RE);
      if (disc && noteParts.join(" ").toLowerCase().indexOf(String(disc[0]).toLowerCase()) === -1) {
        noteParts.unshift(disc[0]);
      }
      if (!item) {
        item = "சரிகட்டு";
        itemEn = "Adjustment";
      }
    }

    const note = noteParts.join(" ").trim();

    if (amount == null) {
      return attachUncertainty({
        ok: false, error: "no-amount", raw, type, item, itemEn, qty, unit, unitPrice,
        amount, vehicleNo, note, payMode, customerName, negative,
        confidence: "low"
      }, { typeHint, saleHit, expHit, usedMenuPrice: false, numsLength: nums.length, speechConfidence: options && options.speechConfidence });
    }

    const usedMenuPrice = !!(saleHit && type === "income" && menuPrice != null && (nums.length <= 1) && !negative);
    return attachUncertainty({
      ok: true,
      raw,
      type,
      item: item || "",
      itemEn: itemEn || "",
      qty,
      unit,
      unitPrice,
      amount: roundMoney(amount),
      vehicleNo,
      note,
      payMode,
      customerName,
      negative,
      confidence: typeHint || saleHit || expHit ? "high" : "medium"
    }, {
      typeHint,
      saleHit,
      expHit,
      usedMenuPrice,
      numsLength: nums.length,
      speechConfidence: options && options.speechConfidence,
      ambiguousItem: !!(expHit && expHit.row && expHit.row.ambiguous && !typeHint)
    });
  }

  function attachUncertainty(parsed, ctx) {
    ctx = ctx || {};
    const uncertain = {};
    const reasons = [];
    const knownItem = !!(ctx.saleHit || ctx.expHit);
    if (!ctx.typeHint && (!knownItem || ctx.ambiguousItem)) {
      uncertain.type = true;
      reasons.push(ctx.ambiguousItem ? "item-ambiguous" : "type-unstated");
    }
    if (!parsed.item) {
      uncertain.item = true;
      reasons.push("missing-item");
    } else if (!knownItem && parsed.item !== "சரிகட்டு") {
      uncertain.item = true;
      reasons.push("unknown-item");
    }
    if (ctx.usedMenuPrice) {
      uncertain.unitPrice = true;
      reasons.push("price-from-menu");
    }
    if (parsed.ok === false || parsed.amount == null) {
      uncertain.amount = true;
      reasons.push("missing-price");
    }
    if (ctx.numsLength === 1 && ctx.saleHit && ctx.usedMenuPrice) {
      uncertain.qty = true;
      reasons.push("number-ambiguous");
    }
    if (ctx.speechConfidence != null && ctx.speechConfidence > 0 && ctx.speechConfidence < 0.7) {
      uncertain.speech = true;
      reasons.push("low-speech-confidence");
    }
    parsed.uncertain = uncertain;
    parsed.uncertaintyReasons = reasons;
    parsed.needsCheck = reasons.length > 0;
    if (ctx.speechConfidence != null) parsed.speechConfidence = ctx.speechConfidence;
    return parsed;
  }

  function allItemCatalog(menu) {
    const list = [];
    menuAliases(menu).forEach((row) => {
      list.push({ names: row.names, nameTa: row.nameTa, nameEn: row.nameEn, price: row.price, unit: row.unit, id: row.id, kind: "sale", menu: true });
    });
    EXPENSE_ITEMS.forEach((row) => {
      list.push({ names: row.names, nameTa: row.nameTa, nameEn: row.nameEn, kind: "expense", ambiguous: !!row.ambiguous, strict: !!row.strict, not: row.not || null });
    });
    return list;
  }

  /* v19.7: "vada pav" (வடா பாவ் / वडा पाव / vadapav) is one dish. It must never be read as வடை (vada) or as a pav / bread expense.
     If the shop's own menu has a vada pav item, that item is matched (as one phrase). Otherwise the phrase is one unknown item. */
  const VADAPAV_RE = /வடா\s*பாவ்|வடபாவ்|வடாபாவ்|\b(?:vada|wada|vadda)\s*pa+v\b|\b(?:vada|wada)pav\b|वडा\s*पाव|वड़ा\s*पाव|वडापाव/gi;
  function vadapavSpans(text) {
    const out = [];
    const re = new RegExp(VADAPAV_RE.source, "gi");
    let m;
    while ((m = re.exec(text))) { out.push({ start: m.index, end: m.index + m[0].length }); if (m.index === re.lastIndex) re.lastIndex += 1; }
    return out;
  }
  function isVadapavRow(row) {
    return !!(row && row.kind === "sale" && /வடா\s*பாவ்|வடபாவ்|vada\s*pav|vadapav|वडा\s*पाव/i.test([row.nameTa, row.nameEn, row.id].filter(Boolean).join(" ")));
  }
  function vadapavRow(menu) {
    return allItemCatalog(menu).find((r) => r.menu && isVadapavRow(r)) || null;
  }

  function findAllItemHits(text, menu) {
    const raw = String(text || "");
    const lower = raw.toLowerCase();
    const catalog = allItemCatalog(menu);
    const cands = [];
    const vpSpans = vadapavSpans(raw);
    if (vpSpans.length) {
      const vpRow = vadapavRow(menu);
      if (vpRow) vpSpans.forEach((sp) => cands.push({ start: sp.start, end: sp.end, len: sp.end - sp.start, raw: raw.slice(sp.start, sp.end), row: vpRow }));
    }
    for (const row of catalog) {
      for (const n of row.names) {
        if (!n) continue;
        const isLatin = n.charCodeAt(0) < 128;
        if (row.strict && row.not && row.not.test(raw)) continue;
        let src = isLatin ? "\\b" + escapeReg(n) + "\\b" : escapeReg(n);
        // v18.1: strict Devanagari names match as a whole word (+ case suffix) — "पाव" is not inside "पावभाजी"
        if (row.strict && /[\u0900-\u097F]/.test(n)) src = "(?<![\\u0900-\\u097F])" + escapeReg(n) + "(?:(?:" + Array.from(DEVA_SUFFIXES).sort((x, y) => y.length - x.length).map(escapeReg).join("|") + ")(?![\\u0900-\\u097F])|(?![\\u0900-\\u097F]))";
        const re = new RegExp(src, "ig");
        const hay = isLatin ? lower : raw;
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(hay))) {
          // v19.7: a vada / pav match inside "vada pav" belongs to the dish, not to வடை or bread
          if (vpSpans.some((sp) => m.index < sp.end && m.index + m[0].length > sp.start)) { if (m.index === re.lastIndex) re.lastIndex += 1; continue; }
          cands.push({ start: m.index, end: m.index + m[0].length, len: m[0].length, raw: raw.slice(m.index, m.index + m[0].length), row: row });
          if (m.index === re.lastIndex) re.lastIndex += 1;
        }
      }
    }
    cands.sort((a, b) => b.len - a.len || a.start - b.start);
    const taken = [];
    for (const c of cands) {
      if (taken.some((t) => !(c.end <= t.start || c.start >= t.end))) continue;
      taken.push(c);
    }
    taken.sort((a, b) => a.start - b.start);
    return taken;
  }

  function extractGlobals(text) {
    const work = String(text || "");
    let vehicleNo = "";
    const vMatch = work.match(VEHICLE_RE);
    if (vMatch) vehicleNo = normalizeVehicle(vMatch[1] || vMatch[2] || "");
    let payMode = "cash";
    if (PAY_CREDIT_RE.test(work)) payMode = "credit";
    else if (PAY_UPI_RE.test(work)) payMode = "upi";
    let typeHint = null;
    if (TYPE_EXPENSE_RE.test(work)) typeHint = "expense";
    else if (TYPE_INCOME_RE.test(work)) typeHint = "income";
    const customerBits = [];
    if (payMode === "credit") {
      const p = parseUtterance(work);
      if (p && p.customerName) customerBits.push(p.customerName);
    }
    return { vehicleNo, payMode, typeHint, negative: MINUS_RE.test(work), customerName: customerBits[0] || "" };
  }

  function splitAroundItems(text, hits) {
    const nums = extractNumbersInOrder(text);
    const chunks = [];
    for (let i = 0; i < hits.length; i++) {
      const prevEnd = i === 0 ? 0 : hits[i - 1].end;
      const nextStart = i + 1 < hits.length ? hits[i + 1].start : text.length;
      // include a leading number after previous item and before this item
      let start = hits[i].start;
      for (const n of nums) {
        if (n.start >= prevEnd && n.end <= hits[i].start) start = Math.min(start, n.start);
      }
      let end = nextStart;
      // do not swallow the next item's leading number
      if (i + 1 < hits.length) {
        for (const n of nums) {
          if (n.start >= hits[i].end && n.end <= hits[i + 1].start) {
            end = Math.min(end, n.start);
            break;
          }
        }
      }
      const chunk = text.slice(start, end).trim();
      if (chunk) chunks.push({ text: chunk, hit: hits[i] });
    }
    return chunks;
  }

  const PAIR_EXPENSE_WORDS = [
    "கழிச்சேன்", "கழித்தேன்", "கழிச்சு",
    "kazhichen", "kazhichchaen", "kazhichu", "kazhichchu", "kazhi",
    "கழி",
    "போய்விட்டது", "போயிற்று", "போனது", "போச்சு",
    "poyiduchu", "poyichu", "ponathu", "ponadhu", "pochchu", "pochu",
    "வாங்கினேன்", "வாங்குனேன்", "வாங்கியது", "வாங்கினது", "வாங்குனது", "வாங்கி",
    "vaangitten", "vaanginen", "vaangunen", "vaangunadhu", "vaangunaathu", "vaangi",
    "spent"
  ];
  const PAIR_INCOME_WORDS = [
    "வந்துச்சு", "வந்தது", "வருகிறது", "வருது",
    "vandhuchu", "vanthuchu", "vanduchu", "vandhuthu", "varudhu", "varuthu",
    "வித்தேன்", "விற்றேன்",
    "viththen", "viththuten", "vittuten", "vithen"
  ];
  const PAIR_FILLER_RE = /^(?:ரூவா|ரூபாய்|ரூபா|ருபாய்|rupees?|ruva|ruwa|ruvaa|rs\.?|inr|₹|ku|kku|க்கு)+$/i;

  function findWordHits(text, words) {
    const raw = String(text || "");
    const lower = raw.toLowerCase();
    const cands = [];
    const sorted = words.slice().sort((a, b) => b.length - a.length);
    for (const n of sorted) {
      if (!n) continue;
      const isLatin = n.charCodeAt(0) < 128;
      const re = new RegExp(isLatin ? "\\b" + escapeReg(n) + "\\b" : escapeReg(n), "ig");
      const hay = isLatin ? lower : raw;
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(hay))) {
        if (n === "கழி" && raw.slice(m.index, m.index + 4) === "கழிவு") continue;
        cands.push({ start: m.index, end: m.index + m[0].length, len: m[0].length, raw: raw.slice(m.index, m.index + m[0].length), word: n });
        if (m.index === re.lastIndex) re.lastIndex += 1;
      }
    }
    cands.sort((a, b) => b.len - a.len || a.start - b.start);
    const taken = [];
    for (const c of cands) {
      if (taken.some((t) => !(c.end <= t.start || c.start >= t.end))) continue;
      taken.push(c);
    }
    taken.sort((a, b) => a.start - b.start);
    return taken;
  }

  function isPairFiller(text, from, to) {
    const mid = String(text || "").slice(from, to).replace(/\s+/g, "").trim();
    return mid === "" || PAIR_FILLER_RE.test(mid);
  }

  function amountNearestBefore(verbStart, nums, text) {
    let best = null;
    for (const n of nums) {
      if (n.end <= verbStart && isPairFiller(text, n.end, verbStart)) best = n;
    }
    return best;
  }

  /**
   * Shop talk that names both what went out and what came in, in one sentence.
   * "30 ரூவா கழி 50 ரூவா வருது" → expense 30 + income 50, margin 20.
   * Returns null when the sentence is not a spend/earn pair.
   */
  function parsePairDeal(text, options) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    const menu = (options && options.menu) || defaultMenu();
    const expHits = findWordHits(raw, PAIR_EXPENSE_WORDS);
    const incHits = findWordHits(raw, PAIR_INCOME_WORDS);
    if (!expHits.length || !incHits.length) return null;

    const nums = extractNumbersInOrder(raw);
    if (nums.length < 2) return null;

    const expHit = expHits[0];
    const incHit = incHits[0];
    let spentTok = amountNearestBefore(expHit.start, nums, raw);
    let earnedTok = amountNearestBefore(incHit.start, nums, raw);
    if (!spentTok || !earnedTok || spentTok.start === earnedTok.start) {
      spentTok = nums[0];
      earnedTok = nums[1];
    }
    if (!spentTok || !earnedTok) return null;

    const spent = roundMoney(spentTok.value);
    const earned = roundMoney(earnedTok.value);
    if (spent == null || earned == null || Number.isNaN(spent) || Number.isNaN(earned)) return null;

    let qty = null;
    let unit = "";
    const unitHit = findAlias(UNIT_ALIASES, raw);
    if (unitHit && nums.length >= 3) {
      const others = nums.filter((n) => n.start !== spentTok.start && n.start !== earnedTok.start);
      if (others.length) {
        qty = others[0].value;
        unit = unitHit.row.unit;
      }
    }

    let leftover = raw;
    const holes = expHits.concat(incHits).concat(nums).slice().sort((a, b) => b.start - a.start);
    holes.forEach((h) => {
      leftover = leftover.slice(0, h.start) + " " + leftover.slice(h.end);
    });
    leftover = leftover.replace(/ரூவா|ரூபாய்|ரூபா|ருபாய்|rupees?|ruva|ruwa|ruvaa|rs\.?|inr|₹|\bku\b|\bkku\b|க்கு/gi, " ");
    if (unitHit) leftover = stripPhrase(leftover, unitHit.raw);
    leftover = leftover.replace(/\s+/g, " ").trim();

    const saleHit = leftover ? findAlias(menuAliases(menu), leftover) : null;
    const itemHit = leftover ? findAlias(EXPENSE_ITEMS, leftover) : null;
    let item = "";
    let itemEn = "";
    if (saleHit && (!itemHit || saleHit.len >= itemHit.len)) {
      item = saleHit.row.nameTa;
      itemEn = saleHit.row.nameEn;
    } else if (itemHit) {
      item = itemHit.row.nameTa;
      itemEn = itemHit.row.nameEn;
    }

    const globals = extractGlobals(raw);
    const payMode = globals.payMode || "cash";
    const vehicleNo = globals.vehicleNo || "";
    const margin = roundMoney(earned - spent);

    const expense = attachUncertainty({
      ok: true,
      raw,
      type: "expense",
      item: item || "செலவு",
      itemEn: itemEn || (item ? "" : "Expense"),
      qty: qty,
      unit: unit,
      unitPrice: qty ? roundMoney(spent / qty) : null,
      amount: spent,
      vehicleNo,
      note: "",
      payMode,
      customerName: globals.customerName || "",
      negative: false,
      confidence: "high",
      pairRole: "spent"
    }, { typeHint: "expense", saleHit: false, expHit: itemHit, usedMenuPrice: false, numsLength: nums.length, speechConfidence: options && options.speechConfidence });

    const income = attachUncertainty({
      ok: true,
      raw,
      type: "income",
      item: item || "வரவு",
      itemEn: itemEn || (item ? "" : "Income"),
      qty: qty,
      unit: unit,
      unitPrice: qty ? roundMoney(earned / qty) : null,
      amount: earned,
      vehicleNo: "",
      note: "",
      payMode,
      customerName: globals.customerName || "",
      negative: false,
      confidence: "high",
      pairRole: "earned"
    }, { typeHint: "income", saleHit: saleHit, expHit: false, usedMenuPrice: false, numsLength: nums.length, speechConfidence: options && options.speechConfidence });

    function soften(entry) {
      const ignore = { "unknown-item": 1, "missing-item": 1, "type-unstated": 1 };
      entry.uncertaintyReasons = (entry.uncertaintyReasons || []).filter((r) => !ignore[r]);
      if (entry.uncertain) {
        entry.uncertain.item = false;
        entry.uncertain.type = false;
      }
      entry.needsCheck = entry.uncertaintyReasons.length > 0;
      return entry;
    }
    soften(expense);
    soften(income);

    return {
      ok: true,
      raw,
      paired: true,
      margin,
      entries: [expense, income],
      first: expense,
      needsCheck: expense.needsCheck || income.needsCheck
    };
  }

  /**
   * Parse one or more stall lines from a single spoken/typed sentence.
   * "5 idli 3 tea" → two sale drafts in one result.
   */
  function parseUtterances(text, options) {
    const raw = String(text || "").trim();
    if (!raw) return { ok: false, error: "empty", raw: "", entries: [] };
    const pairDeal = parsePairDeal(raw, options);
    if (pairDeal && pairDeal.ok) return pairDeal;
    const menu = (options && options.menu) || defaultMenu();
    const hits = findAllItemHits(raw, menu);
    const saleOrDistinct = [];
    const seen = new Set();
    for (const h of hits) {
      const key = h.start + ":" + h.end;
      if (seen.has(key)) continue;
      seen.add(key);
      saleOrDistinct.push(h);
    }
    if (saleOrDistinct.length >= 2) {
      const chunks = splitAroundItems(raw, saleOrDistinct);
      const globals = extractGlobals(raw);
      const entries = [];
      for (const ch of chunks) {
        const p = parseUtterance(ch.text, options);
        if (globals.payMode && globals.payMode !== "cash" && (!p.payMode || p.payMode === "cash")) p.payMode = globals.payMode;
        if (globals.customerName && !p.customerName) p.customerName = globals.customerName;
        if (globals.vehicleNo && !p.vehicleNo && p.type === "expense") p.vehicleNo = globals.vehicleNo;
        if (globals.typeHint && !TYPE_EXPENSE_RE.test(ch.text) && !TYPE_INCOME_RE.test(ch.text)) {
          // keep per-chunk type (menu vs expense item) — do not force global type onto food items
        }
        if (p.ok) entries.push(p);
      }
      if (entries.length >= 2) {
        return {
          ok: true,
          raw,
          entries,
          needsCheck: entries.some((e) => e.needsCheck)
        };
      }
    }
    const one = parseUtterance(raw, options);
    return { ok: !!one.ok, raw, entries: one.ok ? [one] : [], first: one, needsCheck: !!(one && one.needsCheck), error: one.ok ? undefined : one.error };
  }

  const VOICE_CONFIRM_ABOVE = 50000;
  const VOICE = {
    INITIAL_TIMEOUT_MS: 5500,
    SILENCE_MS: 2000,
    MAX_RESTARTS: 3,
    START_TIMEOUT_MS: 20000
  };

  function shouldRestartRecognition(s) {
    s = s || {};
    return !!(s.listening && s.gotSpeech && !s.stopRequested && (s.restartCount || 0) < VOICE.MAX_RESTARTS);
  }

  function shouldStopForInitialTimeout(s, now) {
    s = s || {};
    return !!(s.listening && !s.gotSpeech && (now - (s.startedAt || 0)) >= VOICE.INITIAL_TIMEOUT_MS);
  }

  function shouldStopForSilence(s, now) {
    s = s || {};
    return !!(s.listening && s.gotSpeech && (now - (s.lastResultAt || 0)) >= VOICE.SILENCE_MS);
  }

  /** v9: one clear bilingual message per SpeechRecognition error code (with steps where the user can fix it). */
  function voiceErrorMessage(code) {
    const allowSteps = {
      ta: "மைக் அனுமதி மறுக்கப்பட்டது. சரிசெய்ய: முகவரிப் பட்டியில் 🔒 (அல்லது ⓘ) தட்டவும் → அனுமதிகள் / Permissions → மைக்ரோஃபோன் → அனுமதி (Allow). அல்லது Chrome ⋮ → Settings → Site settings → Microphone → இந்தத் தளம் → Allow. பிறகு பக்கத்தைப் புதுப்பிக்கவும். அதுவரை தட்டச்சு செய்யுங்கள்.",
      en: "Mic permission denied. To fix: tap the 🔒 (or ⓘ) in the address bar → Permissions → Microphone → Allow. Or Chrome ⋮ → Settings → Site settings → Microphone → this site → Allow. Then reload the page. Until then, please type.",
      hi: "माइक की अनुमति नहीं मिली। ठीक करें: पता-पट्टी में 🔒 (या ⓘ) दबाएँ → Permissions → Microphone → Allow। या Chrome ⋮ → Settings → Site settings → Microphone → यह साइट → Allow। फिर पेज रीलोड करें। तब तक टाइप करें।",
      mr: "माइकची परवानगी नाही. दुरुस्त करा: पत्त्याच्या पट्टीत 🔒 (किंवा ⓘ) दाबा → Permissions → Microphone → Allow. किंवा Chrome ⋮ → Settings → Site settings → Microphone → ही साइट → Allow. मग पेज रीलोड करा. तोपर्यंत टाइप करा."
    };
    const messages = {
      "no-speech": {
        ta: "ஒன்றும் கேட்கவில்லை. போனை வாய்க்கு அருகில் வைத்து மீண்டும் மைக்கைத் தட்டுங்கள், அல்லது தட்டச்சு செய்யுங்கள்.",
        en: "Nothing was heard. Hold the phone close, tap the mic again and speak — or type instead.",
        hi: "कुछ सुनाई नहीं दिया। फ़ोन पास रखकर फिर माइक दबाएँ और बोलें — या टाइप कर दीजिए।",
        mr: "काहीच ऐकू आले नाही. फोन जवळ धरून पुन्हा माइक दाबा आणि बोला — किंवा टाइप करा."
      },
      "not-allowed": allowSteps,
      "service-not-allowed": {
        ta: "இந்த போனில் Chrome குரல் சேவை அனுமதிக்கப்படவில்லை. Chrome-ஐ புதுப்பிக்கவும், Google ஆப் (குரல் தேடல்) இயக்கத்தில் உள்ளதா பார்க்கவும். Incognito-வில் வேலை செய்யாது. அதுவரை தட்டச்சு செய்யுங்கள்.",
        en: "Chrome's speech service is not allowed on this phone. Update Chrome and make sure the Google app (voice typing) is enabled; it does not work in Incognito. Please type for now.",
        hi: "इस फ़ोन पर Chrome की आवाज़ सेवा की अनुमति नहीं है। Chrome अपडेट करें और Google ऐप (वॉइस टाइपिंग) चालू रखें; Incognito में नहीं चलता। अभी टाइप करें।",
        mr: "या फोनवर Chrome ची आवाज सेवा चालू नाही. Chrome अपडेट करा आणि Google ॲप (व्हॉइस टायपिंग) चालू ठेवा; Incognito मध्ये चालत नाही. आत्ता टाइप करा."
      },
      "network": {
        ta: "இணையம் இல்லை. குரல் இணையம் வேண்டும் — இணையத்தை இயக்கி மீண்டும் முயலவும், அல்லது தட்டச்சு செய்யுங்கள்.",
        en: "No network. Voice needs the internet — turn on data/Wi-Fi and try again, or type instead.",
        hi: "इंटरनेट नहीं है। आवाज़ के लिए इंटरनेट चाहिए — डेटा/Wi-Fi चालू करके फिर कोशिश करें, या टाइप करें।",
        mr: "इंटरनेट नाही. आवाजासाठी इंटरनेट लागते — डेटा/Wi-Fi चालू करून पुन्हा प्रयत्न करा, किंवा टाइप करा."
      },
      "audio-capture": {
        ta: "மைக்கைப் பிடிக்க முடியவில்லை — வேறு ஆப் (அழைப்பு, WhatsApp குரல், ரெக்கார்டர்) மைக்கைப் பயன்படுத்துகிறதா? அதை மூடிவிட்டு மீண்டும் தட்டுங்கள், அல்லது தட்டச்சு செய்யுங்கள்.",
        en: "Could not capture audio from the mic — is another app (a call, WhatsApp voice, recorder) using it? Close it and tap again, or type instead.",
        hi: "माइक से आवाज़ नहीं मिली — क्या कोई और ऐप (कॉल, WhatsApp वॉइस, रिकॉर्डर) माइक इस्तेमाल कर रहा है? उसे बंद करके फिर दबाएँ, या टाइप करें।",
        mr: "माइकमधून आवाज मिळाला नाही — दुसरे ॲप (कॉल, WhatsApp व्हॉइस, रेकॉर्डर) माइक वापरत आहे का? ते बंद करून पुन्हा दाबा, किंवा टाइप करा."
      },
      "no-start": {
        ta: "மைக் திறக்கவில்லை. Chrome அனுமதி கேட்டால் 'Allow' அழுத்தவும், பிறகு மீண்டும் மைக்கைத் தட்டுங்கள்.",
        en: "The mic did not open. If Chrome asks for permission, tap 'Allow', then tap the mic again.",
        hi: "माइक नहीं खुला। Chrome अनुमति माँगे तो 'Allow' दबाएँ, फिर माइक दोबारा दबाएँ।",
        mr: "माइक उघडला नाही. Chrome ने परवानगी मागितल्यास 'Allow' दाबा, मग माइक पुन्हा दाबा."
      },
      "language-not-supported": {
        ta: "இந்த மொழிக்கு இந்த போனில் குரல் இல்லை. வேறு மொழியைத் தேர்ந்தெடுக்கவும், அல்லது தட்டச்சு செய்யுங்கள்.",
        en: "This phone has no voice support for this language. Pick another voice language, or type instead.",
        hi: "इस फ़ोन में इस भाषा के लिए आवाज़ नहीं है। दूसरी भाषा चुनें, या टाइप करें।",
        mr: "या फोनवर या भाषेसाठी आवाज नाही. दुसरी भाषा निवडा, किंवा टाइप करा."
      },
      "iphone": {
        ta: "iPhone / Safari-ல் குரல் வேலை செய்யாது. தட்டச்சு செய்யுங்கள்.",
        en: "Voice does not work on iPhone/Safari. Please type instead.",
        hi: "iPhone / Safari में आवाज़ काम नहीं करती। टाइप करें।",
        mr: "iPhone / Safari मध्ये आवाज चालत नाही. टाइप करा."
      },
      "unsupported": {
        ta: "இந்த உலாவியில் குரல் இல்லை. Chrome-ல் திறக்கவும், அல்லது தட்டச்சு செய்யுங்கள்.",
        en: "Voice is not supported in this browser. Open in Chrome, or please type instead.",
        hi: "इस ब्राउज़र में आवाज़ नहीं है। Chrome में खोलें, या टाइप करें।",
        mr: "या ब्राउझरमध्ये आवाज नाही. Chrome मध्ये उघडा, किंवा टाइप करा."
      },
      "failed": {
        ta: "குரல் பிடிக்கவில்லை. மீண்டும் மைக்கைத் தட்டுங்கள், அல்லது தட்டச்சு செய்யுங்கள்.",
        en: "Voice capture failed. Tap the mic again, or please type instead.",
        hi: "आवाज़ पकड़ में नहीं आई। माइक फिर दबाएँ, या टाइप करें।",
        mr: "आवाज पकडता आला नाही. माइक पुन्हा दाबा, किंवा टाइप करा."
      }
    };
    messages["permission"] = allowSteps;
    return messages[code] || messages.failed;
  }

  /** v9: map a SpeechRecognition onerror code to our message code. "aborted" is our own stop. */
  function voiceErrorCode(err) {
    const e = String(err || "");
    if (e === "aborted") return null;
    if (["no-speech", "not-allowed", "service-not-allowed", "network", "audio-capture", "language-not-supported"].indexOf(e) !== -1) return e;
    return "failed";
  }

  /** v9: the no-speech countdown starts when the mic actually opens (after a first-use permission prompt). */
  function voiceTimeoutCode(s, now) {
    s = s || {};
    if (!s.listening || s.holding) return null;
    if (!s.audioStarted) return (now - (s.tappedAt || 0)) >= VOICE.START_TIMEOUT_MS ? "no-start" : null;
    if (!s.gotSpeech) return (now - (s.startedAt || 0)) >= VOICE.INITIAL_TIMEOUT_MS ? "no-speech" : null;
    return (now - (s.lastResultAt || 0)) >= VOICE.SILENCE_MS ? "done" : null;
  }

  function unsupportedVoiceCode(ua, hasSpeechAPI) {
    if (hasSpeechAPI) return null;
    const u = String(ua || "");
    const ios = /iPhone|iPad|iPod/.test(u);
    if (ios) return "iphone";
    return "unsupported";
  }

  function parsedToEntry(parsed, date) {
    return {
      type: parsed.type,
      date: normalizeDate(date),
      item: parsed.item,
      qty: parsed.qty,
      unit: parsed.unit,
      unitPrice: parsed.unitPrice,
      amount: parsed.amount,
      vehicleNo: parsed.vehicleNo,
      note: parsed.note,
      payMode: parsed.payMode,
      customerName: parsed.customerName,
      category: parsed.category || "",
      calc: parsed.calc || "",
      wageKind: parsed.wageKind || ""
    };
  }

    function validateEntry(input) {
    const errors = [];
    const type = input.type === "income" ? "income" : input.type === "expense" ? "expense" : null;
    if (!type) errors.push("type");
    const amount = roundMoney(Number(input.amount));
    if (input.amount == null || input.amount === "" || !Number.isFinite(amount)) {
      errors.push("amount");
    }
    const note = String(input.note || "").trim();
    if (!Number.isNaN(amount) && amount < 0 && !note) {
      errors.push("note-required-for-negative");
    }
    const payMode = normalizePayMode(input.payMode);
    const customerName = String(input.customerName || "").trim();
    if (payMode === "credit" && type === "income" && amount > 0 && !customerName) {
      errors.push("customer-required-for-credit");
    }
    return { ok: errors.length === 0, errors, type, amount, note, payMode, customerName };
  }

  function createLedger(initialEntries) {
    let entries = Array.isArray(initialEntries) ? initialEntries.map((e) => ({ ...e })) : [];

    // v18: remove() keeps a tombstone ({deleted:true, deletedAt, updatedAt}) so a delete can win a merge / cloud sync.
    // snapshot() / .entries / all() are the LIVE entries only (every screen, total and list keeps working unchanged);
    // rawAll() / tombstones() give the full list that is saved and merged.
    function snapshot() {
      return entries.filter((e) => !e.deleted).map((e) => ({ ...e }));
    }
    function rawSnapshot() {
      return entries.map((e) => ({ ...e }));
    }
    function tombstones() {
      return entries.filter((e) => e.deleted).map((e) => ({ ...e }));
    }

    function add(input) {
      const v = validateEntry(input);
      if (!v.ok) return { ok: false, errors: v.errors };
      const entry = {
        id: input.id || newId(),
        type: v.type,
        date: normalizeDate(input.date),
        item: String(input.item || "").trim(),
        qty: input.qty == null || input.qty === "" ? null : Number(input.qty),
        unit: String(input.unit || "").trim(),
        unitPrice: input.unitPrice == null || input.unitPrice === "" ? null : Number(input.unitPrice),
        refQty: input.refQty == null || input.refQty === "" ? null : Number(input.refQty),
        refAmount: input.refAmount == null || input.refAmount === "" ? null : Number(input.refAmount),
        amount: v.amount,
        vehicleNo: v.type === "expense" ? String(input.vehicleNo || "").trim() : "",
        note: v.note,
        payMode: v.payMode || "cash",
        customerName: v.customerName || "",
        creditPaid: !!input.creditPaid,
        creditPaidAt: input.creditPaidAt || null,
        createdAt: input.createdAt || new Date().toISOString(),
        updatedAt: input.updatedAt || new Date().toISOString(),
        category: input.category ? String(input.category) : "",
        calc: input.calc ? String(input.calc) : "",
        staffId: input.staffId ? String(input.staffId) : "",
        wageKind: input.wageKind ? String(input.wageKind) : "",
        wageRecordId: input.wageRecordId ? String(input.wageRecordId) : "",
        stockItemId: input.stockItemId ? String(input.stockItemId) : "",
        stockMoveId: input.stockMoveId ? String(input.stockMoveId) : "",
        source: input.source ? String(input.source) : "",
        nonCash: !!input.nonCash,
        refId: input.refId ? String(input.refId) : ""
      };
      if (input.settles) entry.settles = true; // v18: repays an earlier credit purchase — cash goes out, but it is not a second expense
      if (input.creditPaidVia) entry.creditPaidVia = String(input.creditPaidVia);
      if (input.isUpiRollup) entry.isUpiRollup = true;
      if (Array.isArray(input.covers)) entry.covers = input.covers.map(String);
      if (input.coverMap && typeof input.coverMap === "object" && !Array.isArray(input.coverMap)) entry.coverMap = { ...input.coverMap };
      if (input.comboDiscount != null && Number.isFinite(Number(input.comboDiscount)) && Number(input.comboDiscount) > 0) entry.comboDiscount = roundMoney(Number(input.comboDiscount));
      if (Array.isArray(input.comboLines)) entry.comboLines = input.comboLines.map((cl) => ({ menuId: String(cl.menuId || ""), qty: Number(cl.qty) || 1 })).filter((cl) => cl.menuId && cl.qty > 0);
      const dead = entry.id && entries.findIndex((e) => e.id === entry.id && e.deleted);
      if (dead != null && dead !== false && dead >= 0) {
        // undo / restore of a deleted entry: the same id comes back to life (newer updatedAt, no tombstone fields)
        entry.updatedAt = new Date().toISOString();
        entries = entries.slice();
        entries[dead] = entry;
      } else entries = entries.concat([entry]);
      return { ok: true, entry, entries: snapshot() };
    }

    function edit(id, patch) {
      const idx = entries.findIndex((e) => e.id === id && !e.deleted);
      if (idx === -1) return { ok: false, errors: ["not-found"] };
      const merged = { ...entries[idx], ...patch, id };
      const v = validateEntry(merged);
      if (!v.ok) return { ok: false, errors: v.errors };
      const entry = {
        ...merged,
        type: v.type,
        date: normalizeDate(merged.date),
        item: String(merged.item || "").trim(),
        qty: merged.qty == null || merged.qty === "" ? null : Number(merged.qty),
        unit: String(merged.unit || "").trim(),
        unitPrice: merged.unitPrice == null || merged.unitPrice === "" ? null : Number(merged.unitPrice),
        refQty: merged.refQty == null || merged.refQty === "" ? null : Number(merged.refQty),
        refAmount: merged.refAmount == null || merged.refAmount === "" ? null : Number(merged.refAmount),
        amount: v.amount,
        vehicleNo: v.type === "expense" ? String(merged.vehicleNo || "").trim() : "",
        note: v.note,
        payMode: v.payMode || "cash",
        customerName: v.customerName || "",
        creditPaid: !!merged.creditPaid,
        creditPaidAt: merged.creditPaidAt || null,
        updatedAt: new Date().toISOString()
      };
      entries = entries.slice();
      entries[idx] = entry;
      return { ok: true, entry, entries: snapshot() };
    }

    function remove(id) {
      const idx = entries.findIndex((e) => e.id === id && !e.deleted);
      if (idx === -1) return { ok: false, errors: ["not-found"] };
      const removed = entries[idx];
      const now = new Date().toISOString();
      entries = entries.slice();
      entries[idx] = { ...removed, deleted: true, deletedAt: now, updatedAt: now };
      return { ok: true, removed: { ...removed }, entries: snapshot() };
    }

    function totalsForDate(date) {
      return computeTotals(entries, date);
    }

    function listForDate(date) {
      const d = normalizeDate(date);
      return entries.filter((e) => !e.deleted && e.date === d);
    }

    return {
      add,
      edit,
      remove,
      totalsForDate,
      listForDate,
      all: snapshot,
      rawAll: rawSnapshot,
      tombstones,
      replace(next) {
        entries = Array.isArray(next) ? next.map((e) => ({ ...e })) : [];
      }
    };
  }

  /**
   * Daily totals are always recomputed from the full entry list.
   * Never incrementally add/subtract — that is what broke earlier versions.
   * வரவு = sum(income amounts), செலவு = sum(expense amounts), லாபம் = வரவு - செலவு.
   * Negative adjustments (with a required note) reduce the corresponding side.
   */
  function computeTotals(entries, date) {
    const d = date ? normalizeDate(date) : null;
    let income = 0;
    let expense = 0;
    const list = Array.isArray(entries) ? entries : [];
    for (const e of list) {
      if (!e || e.deleted) continue;
      if (d && e.date !== d) continue;
      const amt = Number(e.amount);
      if (!Number.isFinite(amt)) continue;
      if (e.type === "income") income += amt;
      else if (e.type === "expense") { if (!e.settles) expense += amt; } // v18: repaying a credit purchase is not a second expense
    }
    income = roundMoney(income);
    expense = roundMoney(expense);
    return {
      income,
      expense,
      profit: roundMoney(income - expense),
      வரவு: income,
      செலவு: expense,
      லாபம்: roundMoney(income - expense)
    };
  }


  function roundQty(n) {
    return Math.round(Number(n) * 1000) / 1000;
  }

  const DEFAULT_COST_BY_ID = { idli: 3.5, dosa: 12, vada: 5, pongal: 12, tea: 4, coffee: 6 };

  function defaultCostPrice(id) {
    const key = String(id || "");
    return DEFAULT_COST_BY_ID[key] != null ? DEFAULT_COST_BY_ID[key] : null;
  }

  function normalizeMenu(menu) {
    const base = defaultMenu();
    if (!Array.isArray(menu) || !menu.length) return base.map((m) => ({ ...m }));
    return menu.map((m, i) => {
      const id = String(m.id || "item-" + i);
      let cost = m.costPrice;
      if (cost == null || cost === "") cost = defaultCostPrice(id);
      else cost = Number(cost);
      if (Number.isNaN(cost)) cost = defaultCostPrice(id);
      return {
        id,
        nameTa: String(m.nameTa || m.name || ""),
        nameEn: String(m.nameEn || ""),
        price: Number(m.price) || 0,
        unit: m.unit || "எண்ணிக்கை",
        costPrice: cost
      };
    }).filter((m) => m.nameTa || m.nameEn);
  }

  function defaultStockItems() {
    return [
      { id: "maavu", nameTa: "மாவு", nameEn: "Batter / Flour", qty: 0, unit: "கிலோ", minAlert: 8 },
      { id: "paal", nameTa: "பால்", nameEn: "Milk", qty: 0, unit: "லிட்டர்", minAlert: 4 },
      { id: "gas", nameTa: "வாயு சிலிண்டர்", nameEn: "Gas / LPG", qty: 0, unit: "எண்ணிக்கை", minAlert: 1 },
      { id: "sugar", nameTa: "சக்கரை", nameEn: "Sugar", qty: 0, unit: "கிலோ", minAlert: 2 },
      { id: "teapowder", nameTa: "டீ தூள்", nameEn: "Tea powder", qty: 0, unit: "கிலோ", minAlert: 1 },
      { id: "oil", nameTa: "எண்ணெய்", nameEn: "Oil", qty: 0, unit: "லிட்டர்", minAlert: 2 }
    ];
  }

  function normalizeStockItem(s, i) {
    s = s || {};
    return {
      id: String(s.id || "stock-" + i),
      nameTa: String(s.nameTa || s.name || ""),
      nameEn: String(s.nameEn || ""),
      qty: s.qty == null || s.qty === "" || Number.isNaN(Number(s.qty)) ? 0 : Number(s.qty),
      unit: String(s.unit || "கிலோ"),
      minAlert: s.minAlert == null || s.minAlert === "" || Number.isNaN(Number(s.minAlert)) ? 0 : Number(s.minAlert)
    };
  }

  function normalizeStockList(list) {
    if (!Array.isArray(list) || !list.length) return defaultStockItems();
    return list.map(normalizeStockItem).filter((s) => s.nameTa || s.nameEn);
  }

  function stockIsUninitialized(stock, moves) {
    const noMoves = !Array.isArray(moves) || moves.length === 0;
    const allZero = (stock || []).every((s) => Number(s.qty) === 0);
    return noMoves && allZero;
  }

  function lowStockItems(stock, moves) {
    const items = stock || [];
    return items.filter((s) => {
      const tracked = Number(s.qty) !== 0 || (moves || []).some((m) => m.itemId === s.id);
      return tracked && Number(s.qty) <= Number(s.minAlert || 0);
    });
  }

  function upsertStockItem(stock, input) {
    const items = (stock || []).map((s) => ({ ...s }));
    const next = normalizeStockItem({
      id: input && input.id,
      nameTa: input && (input.nameTa || input.name),
      nameEn: input && input.nameEn,
      qty: input && input.qty,
      unit: input && input.unit,
      minAlert: input && input.minAlert
    }, items.length);
    if (!next.nameTa && !next.nameEn) return { ok: false, errors: ["name"] };
    const idx = items.findIndex((s) => s.id === next.id);
    if (idx === -1) {
      if (!next.id || next.id === "stock-" + items.length) next.id = newId();
      items.push(next);
    } else {
      next.qty = input && input.qty != null && input.qty !== "" ? next.qty : items[idx].qty;
      items[idx] = { ...items[idx], ...next, id: items[idx].id };
    }
    return { ok: true, stock: items, item: idx === -1 ? items[items.length - 1] : items[idx] };
  }

  function addStock(stock, moves, input) {
    input = input || {};
    const qty = Number(input.qty);
    if (!(qty > 0) || Number.isNaN(qty)) return { ok: false, errors: ["qty"] };
    const items = (stock || []).map((s) => ({ ...s }));
    const idx = items.findIndex((s) => s.id === input.itemId);
    if (idx === -1) return { ok: false, errors: ["not-found"] };
    items[idx] = { ...items[idx], qty: roundQty(Number(items[idx].qty) + qty) };
    const amount = input.amount == null || input.amount === "" ? null : Number(input.amount);
    const unitPrice = input.unitPrice == null || input.unitPrice === ""
      ? (amount != null && qty ? roundMoney(amount / qty) : null)
      : Number(input.unitPrice);
    const move = {
      id: input.moveId || newId(),
      type: "in",
      itemId: items[idx].id,
      qty,
      date: normalizeDate(input.date),
      note: String(input.note || "").trim(),
      amount: amount != null && !Number.isNaN(amount) ? roundMoney(amount) : null,
      createdAt: new Date().toISOString()
    };
    const stockMoves = (moves || []).concat([move]);
    let expense = null;
    const logExpense = input.logExpense === true || (input.logExpense !== false && amount != null && amount > 0 && input.logExpense !== 0);
    // Only log when explicitly requested, or when amount given and logExpense not false
    const shouldLog = input.logExpense === true || (input.logExpense !== false && amount != null && amount > 0);
    if (input.logExpense === false) {
      // never
    } else if (shouldLog && amount != null && amount > 0) {
      expense = {
        id: input.entryId || newId(),
        type: "expense",
        date: move.date,
        item: items[idx].nameTa || items[idx].nameEn,
        qty,
        unit: items[idx].unit,
        unitPrice,
        amount: roundMoney(amount),
        payMode: "cash",
        note: move.note || "இருப்பு வாங்குதல் / Stock purchase",
        category: "stock",
        stockItemId: items[idx].id,
        stockMoveId: move.id
      };
    }
    return { ok: true, stock: items, stockMoves, move, expense, item: items[idx] };
  }

  function useStock(stock, moves, input) {
    input = input || {};
    const qty = Number(input.qty);
    if (!(qty > 0) || Number.isNaN(qty)) return { ok: false, errors: ["qty"] };
    const items = (stock || []).map((s) => ({ ...s }));
    const idx = items.findIndex((s) => s.id === input.itemId);
    if (idx === -1) return { ok: false, errors: ["not-found"] };
    if (Number(items[idx].qty) < qty) {
      return { ok: false, errors: ["insufficient-stock"], item: items[idx], available: Number(items[idx].qty) };
    }
    items[idx] = { ...items[idx], qty: roundQty(Number(items[idx].qty) - qty) };
    const move = {
      id: input.moveId || newId(),
      type: "out",
      itemId: items[idx].id,
      qty,
      date: normalizeDate(input.date),
      note: String(input.note || "").trim(),
      createdAt: new Date().toISOString()
    };
    return { ok: true, stock: items, stockMoves: (moves || []).concat([move]), move, item: items[idx] };
  }

  function itemMargins(menu) {
    return (menu || []).map((m) => {
      const price = Number(m.price) || 0;
      const cost = m.costPrice == null || m.costPrice === "" || Number.isNaN(Number(m.costPrice))
        ? null
        : Number(m.costPrice);
      const unitProfit = cost == null ? null : roundMoney(price - cost);
      const marginPct = cost == null || !price ? null : roundMoney((unitProfit / price) * 100);
      return {
        id: m.id,
        nameTa: m.nameTa,
        nameEn: m.nameEn,
        price,
        costPrice: cost,
        unit: m.unit,
        unitProfit,
        marginPct,
        costMissing: cost == null
      };
    });
  }

  function matchMenuItem(entry, menu) {
    const item = String((entry && entry.item) || "").trim().toLowerCase();
    if (!item) return null;
    const list = menu || [];
    return list.find((m) =>
      String(m.id || "").toLowerCase() === item ||
      String(m.nameTa || "").toLowerCase() === item ||
      String(m.nameEn || "").toLowerCase() === item
    ) || null;
  }

  function dayItemProfits(entries, date, menu) {
    const d = normalizeDate(date);
    const rows = itemMargins(menu).map((m) => ({
      ...m,
      qtySold: 0,
      revenue: 0,
      costTotal: 0,
      profitTotal: null
    }));
    const byId = {};
    rows.forEach((r) => { byId[r.id] = r; });
    let unmatchedRevenue = 0;
    for (const e of entries || []) {
      if (!e || e.deleted || e.type !== "income" || e.date !== d) continue;
      const amt = Number(e.amount);
      if (Number.isNaN(amt) || amt < 0) continue;
      const hit = matchMenuItem(e, menu);
      const qty = e.qty == null || e.qty === "" || Number.isNaN(Number(e.qty)) ? 1 : Number(e.qty);
      if (!hit || !byId[hit.id]) {
        unmatchedRevenue = roundMoney(unmatchedRevenue + amt);
        continue;
      }
      const row = byId[hit.id];
      row.qtySold = roundQty(row.qtySold + qty);
      row.revenue = roundMoney(row.revenue + amt);
      if (row.costPrice != null) {
        row.costTotal = roundMoney(row.costTotal + qty * row.costPrice);
        row.profitTotal = roundMoney(row.revenue - row.costTotal);
      }
    }
    const withSales = rows.filter((r) => r.qtySold);
    const priced = rows.filter((r) => r.profitTotal != null);
    return {
      rows,
      withSales,
      totalRevenue: roundMoney(rows.reduce((s, r) => s + r.revenue, 0)),
      totalCost: roundMoney(priced.reduce((s, r) => s + r.costTotal, 0)),
      totalProfit: roundMoney(priced.reduce((s, r) => s + r.profitTotal, 0)),
      unmatchedRevenue
    };
  }

  function normalizeStaffMember(s, i) {
    s = s || {};
    const phone = String(s.phone || "").replace(/[^\d+\-\s]/g, "").trim().slice(0, 18);
    const idLast4 = String(s.idLast4 || "").replace(/\D/g, "").slice(-4);
    return {
      id: String(s.id || "staff-" + i),
      name: String(s.name || s.nameTa || "").trim(),
      dailyWage: s.dailyWage == null || s.dailyWage === "" || Number.isNaN(Number(s.dailyWage)) ? 0 : Number(s.dailyWage),
      weeklyWage: s.weeklyWage == null || s.weeklyWage === "" || Number.isNaN(Number(s.weeklyWage)) ? 0 : Number(s.weeklyWage),
      phone,
      address: String(s.address || "").trim().slice(0, 120),
      emergency: String(s.emergency || "").trim().slice(0, 60),
      idLast4
    };
  }

  function normalizeAttendance(obj) {
    const out = {};
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
    for (const sid of Object.keys(obj)) {
      const m = obj[sid];
      if (!m || typeof m !== "object" || Array.isArray(m)) continue;
      const clean = {};
      for (const d of Object.keys(m)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(d) && /^[PHA]$/.test(String(m[d]))) clean[d] = String(m[d]);
      }
      if (Object.keys(clean).length) out[sid] = clean;
    }
    return out;
  }

  function nextAttendanceMark(cur) {
    if (cur === "P") return "H";
    if (cur === "H") return "A";
    if (cur === "A") return "";
    return "P";
  }

  function attendanceMonthStats(attMap, staffId, ym, dailyWage) {
    const m = (attMap && attMap[staffId]) || {};
    const pref = String(ym || "").slice(0, 7) + "-";
    let present = 0, half = 0, absent = 0;
    for (const d of Object.keys(m)) {
      if (!d.startsWith(pref)) continue;
      if (m[d] === "P") present++;
      else if (m[d] === "H") half++;
      else if (m[d] === "A") absent++;
    }
    const payableDays = present + half * 0.5;
    return { present, half, absent, payableDays, payableAmount: roundMoney(payableDays * (Number(dailyWage) || 0)) };
  }

  function normalizeStaffList(list) {
    if (!Array.isArray(list)) return [];
    return list.map(normalizeStaffMember).filter((s) => s.name);
  }

  function addStaff(staff, input) {
    const member = normalizeStaffMember({
      id: (input && input.id) || newId(),
      name: input && input.name,
      dailyWage: input && input.dailyWage,
      weeklyWage: input && input.weeklyWage,
      phone: input && input.phone,
      address: input && input.address,
      emergency: input && input.emergency,
      idLast4: input && input.idLast4
    }, (staff || []).length);
    if (!member.name) return { ok: false, errors: ["name"] };
    const same = (staff || []).find((x) => nameKey(x.name) === nameKey(member.name));
    if (same) return { ok: false, errors: ["dupe"], existing: same };
    return { ok: true, staff: (staff || []).concat([member]), member };
  }

  function editStaff(staff, id, patch) {
    const items = (staff || []).map((s) => ({ ...s }));
    const idx = items.findIndex((s) => s.id === id);
    if (idx === -1) return { ok: false, errors: ["not-found"] };
    const merged = normalizeStaffMember({ ...items[idx], ...(patch || {}), id }, idx);
    if (!merged.name) return { ok: false, errors: ["name"] };
    const same = items.find((x) => x.id !== id && nameKey(x.name) === nameKey(merged.name));
    if (same) return { ok: false, errors: ["dupe"], existing: same };
    items[idx] = merged;
    return { ok: true, staff: items, member: merged };
  }

  function staffBalance(staffId, wages) {
    const ids = Array.isArray(staffId) ? staffId : [staffId];
    let unpaidWages = 0;
    let wagesPaid = 0;
    let advances = 0;
    for (const w of wages || []) {
      if (!w || ids.indexOf(w.staffId) === -1) continue;
      const amt = Number(w.amount) || 0;
      if (w.kind === "advance") advances += amt;
      else if (w.kind === "daily" || w.kind === "weekly") {
        if (w.paid) wagesPaid += amt;
        else unpaidWages += amt;
      }
    }
    return {
      unpaidWages: roundMoney(unpaidWages),
      wagesPaid: roundMoney(wagesPaid),
      advances: roundMoney(advances),
      balanceOwed: roundMoney(unpaidWages - advances)
    };
  }

  function staffSummaries(staff, wages) {
    // v15: two staff cards for the same person (Ravi / ரவி) show as one account
    const groups = [];
    const byKey = new Map();
    for (const s of staff || []) {
      const k = nameKey(s.name) || "id:" + s.id;
      if (byKey.has(k)) { byKey.get(k).ids.push(s.id); continue; }
      const g = { s, ids: [s.id] };
      byKey.set(k, g);
      groups.push(g);
    }
    return groups.map((g) => Object.assign({}, g.s, { ids: g.ids }, staffBalance(g.ids, wages)));
  }

  function wageExpenseDraft(rec, member) {
    const isAdv = rec.kind === "advance";
    const label = isAdv ? "முன்பணம்" : "கூலி";
    return {
      id: rec.entryId,
      type: "expense",
      date: rec.date,
      item: label + ": " + member.name,
      qty: 1,
      unit: rec.kind === "weekly" ? "வாரம்" : "நாள்",
      amount: rec.amount,
      payMode: "cash",
      note: rec.note || (isAdv ? "முன்பணம் / Advance" : (rec.kind === "weekly" ? "வாரக் கூலி / Weekly wage" : "தினக்கூலி / Daily wage")),
      category: "wage",
      staffId: rec.staffId,
      wageKind: rec.kind,
      wageRecordId: rec.id
    };
  }

  function recordWage(wages, staff, input) {
    input = input || {};
    const member = (staff || []).find((s) => s.id === input.staffId);
    if (!member) return { ok: false, errors: ["not-found"] };
    const kind = input.kind === "weekly" ? "weekly" : input.kind === "advance" ? "advance" : "daily";
    let amount;
    if (input.amount != null && input.amount !== "") amount = Number(input.amount);
    else if (kind === "weekly") amount = Number(member.weeklyWage);
    else if (kind === "daily") amount = Number(member.dailyWage);
    if (!(amount > 0) || Number.isNaN(amount)) return { ok: false, errors: ["amount"] };
    const paid = kind === "advance" ? true : input.paid !== false;
    const rec = {
      id: input.id || newId(),
      staffId: member.id,
      date: normalizeDate(input.date),
      kind,
      amount: roundMoney(amount),
      paid,
      note: String(input.note || "").trim(),
      entryId: paid ? (input.entryId || newId()) : null,
      createdAt: new Date().toISOString()
    };
    const expense = paid ? wageExpenseDraft(rec, member) : null;
    return { ok: true, wages: (wages || []).concat([rec]), record: rec, expense, member };
  }

  function payWageRecord(wages, staff, recordId) {
    const list = (wages || []).map((w) => ({ ...w }));
    const idx = list.findIndex((w) => w.id === recordId);
    if (idx === -1) return { ok: false, errors: ["not-found"] };
    if (list[idx].paid) return { ok: false, errors: ["already-paid"] };
    const member = (staff || []).find((s) => s.id === list[idx].staffId);
    if (!member) return { ok: false, errors: ["not-found"] };
    list[idx].paid = true;
    list[idx].entryId = newId();
    return { ok: true, wages: list, record: list[idx], expense: wageExpenseDraft(list[idx], member), member };
  }

  function removeWageRecord(wages, recordId) {
    const list = wages || [];
    const rec = list.find((w) => w.id === recordId);
    if (!rec) return { ok: false, errors: ["not-found"] };
    return { ok: true, wages: list.filter((w) => w.id !== recordId), record: rec };
  }

  /**
   * Load stock/staff from settings (preferred) or from the Phase 2 file's
   * standalone keys, if a user already tried that page on this phone.
   */
  function loadShopExtras(parsedSettings, legacy) {
    const s = parsedSettings || {};
    const lg = legacy || {};
    const stockSrc = Array.isArray(s.stock) && s.stock.length ? s.stock : lg.stockV2;
    const staffSrc = Array.isArray(s.staff) ? s.staff : lg.staffV2;
    return {
      stock: normalizeStockList(stockSrc),
      staff: normalizeStaffList(staffSrc),
      wages: Array.isArray(s.wages) ? s.wages.map((w) => ({ ...w })) : [],
      stockMoves: Array.isArray(s.stockMoves) ? s.stockMoves.map((m) => ({ ...m })) : []
    };
  }


  /* =====================================================================
   * v7: one-shot commands — speak or type once, save directly (no confirm).
   * parseCommand() understands Tamil, English, Hindi and Marathi (script or
   * romanized, mixed in one sentence), several entries in one sentence, a
   * person's name ("ரவி பேருக்கு", "Ravi ke naam", "रवीच्या नावावर"), and
   * add / minus verbs ("போடு", "kazhi", "daalo", "वजा" …).
   * ===================================================================== */

  const CMD_INCOME_WORDS = [
    // Tamil (prefix match on a word)
    "போட", "போடு", "சேர்", "கூட்டு", "கூட்டி", "வரவு", "வந்தது", "வந்துச்சு", "வந்திருக்கு", "வருது", "வருகிறது",
    "லாபம்", "லாபமா", "profit", "கிடைச்சது", "கிடைத்தது", "வித்தேன்", "வித்தது", "விற்றேன்", "விற்றது", "பிளஸ்",
    // Tanglish
    "podu", "poadu", "pottu", "podunga", "podungo", "podanum", "podu.", "ser", "serthu", "serththu", "serthuko", "kootu", "koottu", "kootti",
    "varavu", "vandhadhu", "vanthathu", "vandhuchu", "vanthuchu", "varudhu", "varuthu", "kidaichadhu", "kidaichathu", "vithadhu", "viththen", "vithen",
    // English
    "add", "plus", "income", "received", "receive", "got", "sold", "earned", "credit to",
    // Hindi
    "jama", "jodo", "jod", "daalo", "dalo", "daal do", "dal do", "aaya", "aya", "aayi", "aaye", "aae", "mila", "mili", "mile", "becha", "bika", "bikri",
    "जमा", "जोडो", "जोड", "डालो", "डाल दो", "डाल", "आया", "आई", "आए", "आये", "मिला", "मिली", "मिले", "बेचा", "बिका", "बिक्री",
    // Marathi
    "टाका", "टाक", "आले", "आली", "आला", "मिळाले", "मिळाला", "विकले", "विक्री", "taka", "taak", "aale", "aala", "milale", "vikle", "vikri",
    // Gujarati
    "આવક", "મળ્યા", "મળ્યું", "વેચ્યું", "ઉમેરો", "નાખો", "જમા", "વેચાણ", "aavak", "malya", "malyu", "vechyu", "umero", "nakho", "vechan",
    // Rajasthani / Marwari
    "आयो", "आया", "आई", "मिल्यो", "मिल्या", "बेच्यो", "नाखो", "जोड़ो", "aayo", "milyo", "bechyo", "nakho", "roko",
    // Telugu
    "వచ్చింది", "వచ్చాయి", "అమ్మాను", "అమ్మకం", "కలుపు", "జమ", "ఆదాయం", "vachindi", "vachai", "ammanu", "ammakam", "kalupu", "aadayam",
    // Kannada
    "ಬಂತು", "ಬಂದಿದೆ", "ಮಾರಾಟ", "ಸೇರಿಸು", "ಜಮೆ", "ಆದಾಯ", "ಸಿಕ್ತು", "bantu", "bandide", "maarata", "serisu", "aadaaya", "siktu",
    // Malayalam
    "വന്നു", "കിട്ടി", "വിറ്റു", "വിൽപ്പന", "ചേർക്കുക", "വരവ്", "vannu", "kitti", "vittu", "vilpana", "varavu",
    // Bengali
    "এলো", "পেয়েছি", "বিক্রি", "জমা", "যোগ", "আয়", "ঢুকলো", "elo", "peyechi", "bikri", "joma", "jog", "aay", "dhuklo",
    // Bhojpuri / Awadhi / Maithili (Bihar & UP)
    "आइल", "आइ", "भइल", "मिलल", "बिकल", "बेचलीं", "डाल दिअ", "aail", "milal", "bikal", "bechli",
    "आवा", "मिला", "बेचा", "बिक्री भवा", "aawa", "bhawa",
    "एलै", "भेटल", "बिकेल", "बेचलहुँ", "elai", "bhetal", "bikel"
  ];
  const CMD_EXPENSE_WORDS = [
    // Tamil
    "கழி", "செலவு", "செலவாச்சு", "போச்சு", "போனது", "போயிடுச்சு", "போய்விட்டது", "மைனஸ்", "கட்டினேன்", "கட்டியது",
    "வாங்கினேன்", "வாங்குனேன்", "வாங்கியது", "வாங்கினது", "வாங்குனது",
    // Tanglish
    "kazhi", "kazhichu", "kazhikka", "kazhichidu", "kazhichudu", "kazhichen", "kalichu", "kazichu", "kazhi.",
    "selavu", "chelavu", "selavaachu", "pochu", "pochchu", "ponadhu", "ponathu", "poyiduchu", "poyichu",
    "kattinen", "vaanginen", "vaangunen", "vaangitten", "vaangunadhu", "vaangunaathu",
    // English
    "minus", "expense", "spent", "spend", "subtract", "deduct", "bought",
    // Hindi
    "kharcha", "kharch", "kharche", "ghatao", "ghata do", "ghatado", "gaya", "gaye", "gayi", "diya", "diye", "kam karo", "kam kar do", "bhara", "chukaya", "kharida", "khareeda",
    "खर्चा", "खर्च", "खर्चे", "घटाओ", "घटा दो", "गया", "गए", "गये", "गई", "दिया", "दिए", "दिये", "कम करो", "कम कर दो", "भरा", "चुकाया", "खरीदा",
    // Marathi
    "वजा", "वजा करा", "गेले", "गेला", "गेली", "दिले", "दिला", "दिली", "भरले", "घेतले", "खरेदी",
    "vaja", "gele", "gela", "dile", "dila", "bharle", "ghetle", "kharedi",
    // Gujarati
    "ખર્ચ", "ગયા", "આપ્યા", "આપ્યું", "લીધું", "ખરીદી", "બાદ", "ભર્યા", "kharch", "gaya", "aapya", "aapyu", "lidhu", "kharidi", "baad",
    // Rajasthani / Marwari
    "खर्चो", "गयो", "दियो", "खरीद्यो", "घटाओ", "काटो", "kharcho", "gayo", "diyo", "kharidyo", "kato",
    // Telugu
    "ఖర్చు", "ఇచ్చాను", "పోయింది", "కొన్నాను", "తీసేయి", "కట్టాను", "kharchu", "ichanu", "poyindi", "konnanu", "teeseyi",
    // Kannada
    "ಖರ್ಚು", "ಕೊಟ್ಟೆ", "ಹೋಯಿತು", "ಕೊಂಡೆ", "ಕಳೆ", "ಕಟ್ಟಿದೆ", "kharchu", "kotte", "hoyitu", "konde", "kale",
    // Malayalam
    "ചെലവ്", "കൊടുത്തു", "പോയി", "വാങ്ങി", "കുറയ്ക്കുക", "അടച്ചു", "chelavu", "koduthu", "poyi", "vaangi", "adachu",
    // Bengali
    "খরচ", "দিলাম", "গেল", "কিনলাম", "বাদ", "কাটো", "khoroch", "dilam", "gelo", "kinlam", "baad", "kato",
    // Bhojpuri / Awadhi / Maithili (Bihar & UP)
    "देलीं", "खर्चा भइल", "गइल", "कीनलीं", "घटाईं", "काटीं", "deli", "gail", "kinli",
    "दीन्ह", "गवा", "खरीदा", "खर्च भवा", "deenh", "gawa",
    "देलहुँ", "गेल", "किनलहुँ", "खर्च भेल", "delahun", "gel", "kinlahun"
  ];
  // Words that mean the amount was a discount / refund (old "minus adjustment" path).
  const CMD_ADJ_RE = /(?:discount|தள்ளுபடி|கழிவு|சரிகட்டு|refund|திருப்பம்|negative|adjustment|छूट|छुट|सूट|डिस्काउंट|chhoot|chhut)/i;
  // Credit: "kadan", "udhaar", "baaki" — or "write it in X's name" (likh do / எழுது).
  const CMD_CREDIT_RE = /(?:\bcredit\b|கடன்|கடனா|kadan|udhari|udhaar|udhar|उधार|उधारी|उसने|पाक्की|பாக்கி|baaki|baki|बाकी|\blater\b|likh do|likh lo|likho|लिख दो|लिख लो|लिखो|लिहा|लिहून ठेवा|எழுது|எழுதிக்கோ|எழுதிடு|ezhuthu|ezhudhu|ezhuthiko|ezhudhiko|khate me|khaate me|खाते में|खात्यावर|khatyavar|ઉધાર|બાકી|ખાતામાં|અપુ|అప్పు|బాకీ|appu|ಸಾಲ|ಬಾಕಿ|saala|കടം|ബാക്കി|kadam|ধার|বাকি|dhaar|dhar|bakir|उधार लिख ल|उधार लिख ले|उधार लिख लिअ|बाकी बा|बाकी अहय|बाकी अछि|लिख लीं|लिख लिअ)/i;
  const CMD_UPI_RE = /(?:\bupi\b|யூபிஐ|यूपीआई|gpay|g pay|phonepe|phone pe|फोनपे|फ़ोनपे|paytm|पेटीएम|google\s*pay|गूगल पे|\bonline\b|ऑनलाइन|ஆன்லைன்|યુપીઆઈ|ઓનલાઈન|యూపీఐ|ఆన్‌లైన్|ಯುಪಿಐ|ಆನ್‌ಲೈನ್|യുപിഐ|ഓൺലൈൻ|ইউপিআই|অনলাইন)/i;
  /** v19.4 preview 5: did the person say "cash" out loud / in the typed line? (then the entry stays Cash even when UPI is the default) */
  function saysCash(text) { return CMD_CASH_RE.test(String(text || "")); }
  const CMD_CASH_RE = /(?:\bcash\b|கேஷ்|ரொக்கம்|नकद|नगद|कैश|रोख|\bnakad\b|\brokh\b|રોકડ|rokad|रोकड़|నగదు|nagadu|ನಗದು|nagadu|ക്യാഷ്|പണം|panam|নগদ|nogod|ক্যাশ|रोकड़|rokad|हथनगद)/i;
  const CMD_CURRENCY_AFTER_RE = /^\s*(?:ரூவா|ரூபாய்|ரூபா|ருபாய்|ரூ\.?|rupees?|rupaye|rupaiye|rupay|rupiya|rupya|ruva|ruwa|ruvaa|rs\.?|inr|₹|रुपये|रुपए|रुपया|रुपय|रूपये|रूपए|रु\.?|पैसे|paise|bucks)(?![A-Za-z])/i;
  const CMD_CURRENCY_BEFORE_RE = /(?:₹|(?:^|[^A-Za-z])rs\.?|(?:^|[^A-Za-z])inr|रु\.?|ரூ\.?)\s*$/i;

  // Strong "in X's name" markers. Names come right before them.
  const NAME_MARKERS = [
    // Tamil / Tanglish
    "பேருக்கு", "பேர்ல", "பேர்லே", "பேரில்", "பேருல", "பேர்க்கு", "பெயருக்கு", "பெயரில்", "பெயர்ல", "கணக்குல", "கணக்கில்", "கணக்குக்கு",
    "peruku", "perukku", "perla", "perle", "perula", "peril", "peyaruku", "peyarukku", "peyaril", "kanakula", "kanakkula", "kanakkil", "kanakkuku",
    // Hindi
    "के नाम पर", "के नाम पे", "के नाम से", "के नाम", "के खाते में", "के खाते", "का खाता",
    "ke naam par", "ke naam pe", "ke naam se", "ke naam", "ke nam par", "ke nam", "ke khate me", "ke khate mein", "ke khate", "ka khata", "ke account",
    // Marathi (name usually carries च्या: "रवीच्या नावावर")
    "च्या नावावर", "च्या नावाने", "च्या नावे", "च्या खात्यावर", "च्या खात्यात", "नावावर", "नावाने", "खात्यावर", "खात्यात",
    "chya navavar", "chya naavavar", "chya navane", "chya khatyavar", "navavar", "naavavar", "navane", "khatyavar",
    // English
    "'s name", "'s account", "s name", "name", "account", "a/c"
  ];
  const WEAK_NAME_MARKERS = ["ka", "ki", "ke", "ko", "का", "की", "के", "को"];
  const MARATHI_POSSESSIVE_RE = /(च्या|चे|चा|ची)$/;
  const SEPARATOR_WORDS = [
    "and", "um", "உம்", "மற்றும்", "மற்றும", "பிறகு", "பின்னர்", "அதோடு", "அப்புறமும்", "அப்புறம", "matrum", "piragu", "pirgu", "appuram", "அப்புறம்", "அப்றம்", "அப்பறம்", "அப்புறமா", "அடுத்து", "மேலும்", "appuram", "apram", "approm", "aprom", "aduthu",
    "வேற", "வேறே", "வேறு", "vera", "veraa", "then", "also", "next", "aur", "और", "ani", "aani", "आणि", "व", "phir", "fir", "फिर", "मग", "mag", "तसेच"
  ];
  const LEFTOVER_STOP = new Set([
    "ka", "ki", "ke", "ko", "ne", "se", "me", "mein", "main", "hai", "he", "tha", "liye", "wala", "wali", "paise", "paisa", "rupaye", "rupees", "rupee", "rs", "inr",
    "aaj", "kal", "abhi", "bhai", "bhaiya", "ji", "sir", "please", "plz", "ok", "okay", "haan", "ha", "to", "for", "of", "a", "an", "the", "and", "in", "on", "at", "is", "was",
    "it", "this", "that", "today", "now", "total", "only", "ku", "kku", "ah", "la", "le", "inniki", "innikku", "ippo", "naa", "nga", "anna", "akka", "sari", "seri",
    "chya", "cha", "chi", "che", "sathi", "zale", "kela", "kele", "karo", "kar", "do", "de", "dena", "bhi", "ye", "yeh", "wo", "vo", "rupay", "ruva", "ruvaa", "ruwa", "rupiya",
    "pls", "aa", "o", "ae", "ennaku", "enakku", "unakku", "please.", "with", "parcel", "parcels", "पार्सल", "பார்சல்",
    "இன்னைக்கு", "இன்றைக்கு", "இன்னைக்கும்", "அதுல", "அதில்", "அதுலயும்", "காசு", "பணம்", "kaasu", "kasu", "panam", "வந்து", "இருக்கு", "இருக்கேன்", "இருக்காங்க", "இருக்கான்", "இருக்கார்", "நாளைக்கு", "நாளை", "money",
    "எனக்கு", "எனக்கும்", "நமக்கு", "ஆனது", "ஆச்சு", "ஆச்சி", "ஆகுது", "aanadhu", "aanathu", "aachu", "aagudhu",
    "க்கு", "கு", "இன்னிக்கு", "இன்று", "இப்போ", "இப்ப", "சரி", "அண்ணா", "அண்ணே", "அக்கா", "மொத்தம்", "ஆ", "தான்", "இந்த", "அந்த", "ரூவா", "ரூபாய்", "ரூபா", "ருபாய்", "ஓகே", "சார்",
    "का", "की", "के", "को", "ने", "से", "में", "है", "हैं", "था", "थे", "लिए", "वाला", "वाली", "पैसे", "पैसा", "रुपये", "रुपए", "रुपया", "रूपये", "आज", "कल", "अभी", "भाई", "भैया", "जी",
    "हां", "हा", "यह", "ये", "वो", "कुल", "सिर्फ", "करो", "कर", "दे", "दो", "देना", "भी",
    "चा", "ची", "चे", "च्या", "ला", "मध्ये", "साठी", "काल", "आता", "भाऊ", "झाले", "केले", "करा", "एकूण", "फक्त"
  ]);
  const NAME_BLOCK = new Set([
    "dukan", "dukaan", "दुकान", "ghar", "घर", "shop", "kadai", "கடை", "gaadi", "गाडी", "bijli", "बिजली", "light", "bill", "बिल", "maal", "माल",
    "saman", "सामान", "staff", "pagar", "पगार", "salary", "sambalam", "சம்பளம்", "கரண்ட்", "current", "my", "his", "her", "our", "customer", "aadmi", "आदमी",
    "cash", "upi", "kadan", "credit", "udhaar", "baaki", "online",
    "पाव", "ब्रेड", "चटणी", "दही", "सांबार", "पनीर", "बटाटा", "पन्नी", "कप", "थैली", "पिशवी", "भाजी", "डाळ", "दाल", "बेसन", "तेल", "साखर", "चहा", "दूध", "कांदा", "वडा", "समोसा", "भजी", "आलं",
    "pav", "bread", "chutney", "dahi", "paneer", "sambar", "cup", "panni", "thaili", "dal", "besan"
  ]);
  const INDIAN_STATE_CODES = /^(?:AN|AP|AR|AS|BR|CG|CH|DD|DL|DN|GA|GJ|HP|HR|JH|JK|KA|KL|LA|LD|MH|ML|MN|MP|MZ|NL|OD|OR|PB|PY|RJ|SK|TN|TR|TS|UK|UP|WB)$/i;
  const CMD_VEHICLE_KEY_RE = /(?:vandi|vaandi|vehicle|vaahanam|gaadi|gadi|गाडी|गाड़ी|वाहन|வண்டி|வாகன(?:ம்)?(?:\s*எண்)?)\s*(?:no\.?|number|नंबर|எண்)?\s*[:\-]?\s*([A-Za-z]{2}\s*-?\s*\d{1,2}\s*-?\s*[A-Za-z]{1,3}\s*-?\s*\d{1,4})/i;
  const CMD_VEHICLE_BARE_RE = /(^|[^A-Za-z0-9])([A-Za-z]{2})(\s*-?\s*)(\d{1,2})(\s*-?\s*)([A-Za-z]{1,3})(\s*-?\s*)(\d{1,4})(?![A-Za-z0-9])/;

  const ITEM_NAMES = {
    "இட்லி": { en: "Idli", hi: "इडली", mr: "इडली" },
    "தோசை": { en: "Dosa", hi: "डोसा", mr: "डोसा" },
    "மசாலா தோசை": { en: "Masala dosa", hi: "मसाला डोसा", mr: "मसाला डोसा" },
    "வடை": { en: "Vada", hi: "वडा", mr: "वडा" },
    "பொங்கல்": { en: "Pongal", hi: "पोंगल", mr: "पोंगल" },
    "டீ": { en: "Tea", hi: "चाय", mr: "चहा" },
    "காபி": { en: "Coffee", hi: "कॉफी", mr: "कॉफी" },
    "தக்காளி": { en: "Tomato", hi: "टमाटर", mr: "टोमॅटो" },
    "வெங்காயம்": { en: "Onion", hi: "प्याज", mr: "कांदा" },
    "மாவு": { en: "Batter / flour", hi: "आटा / घोल", mr: "पीठ" },
    "டீசல்": { en: "Diesel", hi: "डीजल", mr: "डिझेल" },
    "பெட்ரோல்": { en: "Petrol", hi: "पेट्रोल", mr: "पेट्रोल" },
    "வாயு சிலிண்டர்": { en: "Gas cylinder", hi: "गैस सिलेंडर", mr: "गॅस सिलेंडर" },
    "அரிசி": { en: "Rice", hi: "चावल", mr: "तांदूळ" },
    "உளுந்து": { en: "Urad dal", hi: "उड़द दाल", mr: "उडीद डाळ" },
    "எண்ணெய்": { en: "Oil", hi: "तेल", mr: "तेल" },
    "சீனி": { en: "Sugar", hi: "चीनी", mr: "साखर" },
    "சக்கரை": { en: "Sugar", hi: "चीनी", mr: "साखर" },
    "காய்கறி": { en: "Vegetables", hi: "सब्जी", mr: "भाजी" },
    "பால்": { en: "Milk", hi: "दूध", mr: "दूध" },
    "வாடகை": { en: "Rent", hi: "किराया", mr: "भाडे" },
    "தண்ணீர்": { en: "Water", hi: "पानी", mr: "पाणी" },
    "டீ தூள்": { en: "Tea powder", hi: "चाय पत्ती", mr: "चहा पावडर" },
    "காபி தூள்": { en: "Coffee powder", hi: "कॉफी पाउडर", mr: "कॉफी पावडर" },
    "உருளைக்கிழங்கு": { en: "Potato", hi: "आलू", mr: "बटाटा" },
    "மிளகாய்": { en: "Chilli", hi: "मिर्च", mr: "मिरची" },
    "தேங்காய்": { en: "Coconut", hi: "नारियल", mr: "नारळ" },
    "முட்டை": { en: "Eggs", hi: "अंडे", mr: "अंडी" },
    "கொத்தமல்லி": { en: "Coriander", hi: "धनिया", mr: "कोथिंबीर" },
    "கொடுத்தது": { en: "Paid to", hi: "दिया", mr: "दिले" },
    "பெற்றது": { en: "Received from", hi: "मिला", mr: "मिळाले" },
    "gas": { en: "Gas", hi: "गैस", mr: "गॅस" },
    "வரவு": { en: "Income", hi: "आमदनी", mr: "जमा" },
    "செலவு": { en: "Expense", hi: "खर्च", mr: "खर्च" },
    "சரிகட்டு": { en: "Adjustment", hi: "समायोजन", mr: "समायोजन" },
    "பிற": { en: "Other", hi: "अन्य", mr: "इतर" },
    "கூலி": { en: "Wages", hi: "मजदूरी", mr: "पगार" },
    "முன்பணம்": { en: "Advance", hi: "एडवांस", mr: "आगाऊ" }
  };

  const ITEM_NAMES_EXTRA = {"இட்லி":{"gu":"ઇડલી","raj":"इडली","te":"ఇడ్లీ","kn":"ಇಡ್ಲಿ","ml":"ഇഡ്ഡലി","bn":"ইডলি"},"தோசை":{"gu":"ઢોસા","raj":"डोसा","te":"దోశ","kn":"ದೋಸೆ","ml":"ദോശ","bn":"ডোসা"},"மசாலா தோசை":{"gu":"મસાલા ઢોસા","raj":"मसाला डोसा","te":"మసాలా దోశ","kn":"ಮಸಾಲಾ ದೋಸೆ","ml":"മസാല ദോശ","bn":"মাসালা ডোসা"},"வடை":{"gu":"વડા","raj":"वड़ा","te":"వడ","kn":"ವಡೆ","ml":"വട","bn":"বড়া"},"பொங்கல்":{"gu":"પોંગલ","raj":"पोंगल","te":"పొంగల్","kn":"ಪೊಂಗಲ್","ml":"പൊങ്കൽ","bn":"পোঙ্গল"},"டீ":{"gu":"ચા","raj":"चाय","te":"టీ","kn":"ಚಹಾ","ml":"ചായ","bn":"চা"},"காபி":{"gu":"કોફી","raj":"कॉफी","te":"కాఫీ","kn":"ಕಾಫಿ","ml":"കാപ്പി","bn":"কফি"},"தக்காளி":{"gu":"ટામેટા","raj":"टमाटर","te":"టమాటా","kn":"ಟೊಮೆಟೊ","ml":"തക്കാളി","bn":"টমেটো"},"வெங்காயம்":{"gu":"ડુંગળી","raj":"कांदा","te":"ఉల్లిపాయ","kn":"ಈರುಳ್ಳಿ","ml":"ഉള്ളി","bn":"পেঁয়াজ"},"மாவு":{"gu":"લોટ","raj":"आटो","te":"పిండి","kn":"ಹಿಟ್ಟು","ml":"മാവ്","bn":"আটা"},"டீசல்":{"gu":"ડીઝલ","raj":"डीज़ल","te":"డీజిల్","kn":"ಡೀಸೆಲ್","ml":"ഡീസൽ","bn":"ডিজেল"},"பெட்ரோல்":{"gu":"પેટ્રોલ","raj":"पेट्रोल","te":"పెట్రోల్","kn":"ಪೆಟ್ರೋಲ್","ml":"പെട്രോൾ","bn":"পেট্রোল"},"வாயு சிலிண்டர்":{"gu":"ગેસ સિલિન્ડર","raj":"गैस सिलेंडर","te":"గ్యాస్ సిలిండర్","kn":"ಗ್ಯಾಸ್ ಸಿಲಿಂಡರ್","ml":"ഗ്യാസ് സിലിണ്ടർ","bn":"গ্যাস সিলিন্ডার"},"அரிசி":{"gu":"ચોખા","raj":"चावल","te":"బియ్యం","kn":"ಅಕ್ಕಿ","ml":"അരി","bn":"চাল"},"உளுந்து":{"gu":"અડદ દાળ","raj":"उड़द दाल","te":"మినప్పప్పు","kn":"ಉದ್ದಿನ ಬೇಳೆ","ml":"ഉഴുന്ന്","bn":"বিউলির ডাল"},"எண்ணெய்":{"gu":"તેલ","raj":"तेल","te":"నూనె","kn":"ಎಣ್ಣೆ","ml":"എണ്ണ","bn":"তেল"},"சீனி":{"gu":"ખાંડ","raj":"चीनी","te":"చక్కెర","kn":"ಸಕ್ಕರೆ","ml":"പഞ്ചസാര","bn":"চিনি"},"சக்கரை":{"gu":"ખાંડ","raj":"चीनी","te":"చక్కెర","kn":"ಸಕ್ಕರೆ","ml":"പഞ്ചസാര","bn":"চিনি"},"காய்கறி":{"gu":"શાકભાજી","raj":"सब्ज़ी","te":"కూరగాయలు","kn":"ತರಕಾರಿ","ml":"പച്ചക്കറി","bn":"সবজি"},"பால்":{"gu":"દૂધ","raj":"दूध","te":"పాలు","kn":"ಹಾಲು","ml":"പാൽ","bn":"দুধ"},"வாடகை":{"gu":"ભાડું","raj":"किरायो","te":"అద్దె","kn":"ಬಾಡಿಗೆ","ml":"വാടക","bn":"ভাড়া"},"தண்ணீர்":{"gu":"પાણી","raj":"पाणी","te":"నీళ్ళు","kn":"ನೀರು","ml":"വെള്ളം","bn":"জল"},"டீ தூள்":{"gu":"ચા પત્તી","raj":"चाय पत्ती","te":"టీ పొడి","kn":"ಚಹಾ ಪುಡಿ","ml":"ചായപ്പൊടി","bn":"চা পাতা"},"காபி தூள்":{"gu":"કોફી પાવડર","raj":"कॉफी पाउडर","te":"కాఫీ పొడి","kn":"ಕಾಫಿ ಪುಡಿ","ml":"കാപ്പിപ്പൊടി","bn":"কফি গুঁড়ো"},"உருளைக்கிழங்கு":{"gu":"બટાકા","raj":"आलू","te":"బంగాళాదుంప","kn":"ಆಲೂಗಡ್ಡೆ","ml":"ഉരുളക്കിഴങ്ങ്","bn":"আলু"},"மிளகாய்":{"gu":"મરચાં","raj":"मिरच","te":"మిర్చి","kn":"ಮೆಣಸಿನಕಾಯಿ","ml":"മുളക്","bn":"লঙ্কা"},"தேங்காய்":{"gu":"નાળિયેર","raj":"नारियल","te":"కొబ్బరి","kn":"ತೆಂಗಿನಕಾಯಿ","ml":"തേങ്ങ","bn":"নারকেল"},"முட்டை":{"gu":"ઈંડા","raj":"अंडा","te":"గుడ్లు","kn":"ಮೊಟ್ಟೆ","ml":"മുട്ട","bn":"ডিম"},"கொத்தமல்லி":{"gu":"ધાણા","raj":"धनिया","te":"కొత్తిమీర","kn":"ಕೊತ್ತಂಬರಿ","ml":"മല്ലിയില","bn":"ধনেপাতা"},"கொடுத்தது":{"gu":"આપ્યું","raj":"दियो","te":"ఇచ్చింది","kn":"ಕೊಟ್ಟಿದ್ದು","ml":"കൊടുത്തത്","bn":"দেওয়া হয়েছে"},"பெற்றது":{"gu":"મળ્યું","raj":"मिल्यो","te":"వచ్చింది","kn":"ಪಡೆದಿದ್ದು","ml":"ലഭിച്ചത്","bn":"পাওয়া গেছে"},"gas":{"gu":"ગેસ","raj":"गैस","te":"గ్యాస్","kn":"ಗ್ಯಾಸ್","ml":"ഗ്യാಸ್","bn":"গ্যাস"},"வரவு":{"gu":"આવક","raj":"आवक","te":"ఆదాయం","kn":"ಆದಾಯ","ml":"വരുമാനം","bn":"আয়"},"செலவு":{"gu":"ખર્ચ","raj":"खर्चो","te":"ఖర్చు","kn":"ಖರ್ಚು","ml":"ചെലവ്","bn":"খরচ"},"சரிகட்டு":{"gu":"એડજસ્ટ","raj":"एडजस्ट","te":"సర్దుబాటు","kn":"ಸರಿಹೊಂದಿಕೆ","ml":"അഡ്ജസ്റ്റ്","bn":"সমন্বয়"},"பிற":{"gu":"અન્ય","raj":"दूसरो","te":"ఇతర","kn":"ಇತರೆ","ml":"മറ്റുള്ളവ","bn":"অন্যান্য"},"கூலி":{"gu":"મજૂરી","raj":"मजूरी","te":"కూలి","kn":"ಕೂಲಿ","ml":"കൂലി","bn":"মজুরি"},"முன்பணம்":{"gu":"એડવાન્સ","raj":"एडवांस","te":"అడ్వాన్స్","kn":"ಅಡ್ವಾನ್ಸ್","ml":"അഡ്വാൻസ്","bn":"অগ্রিম"}};
  for (const k of Object.keys(ITEM_NAMES_EXTRA)) { if (ITEM_NAMES[k]) Object.assign(ITEM_NAMES[k], ITEM_NAMES_EXTRA[k]); }
  const ITEM_NAMES_BU = {"இட்லி":{"bho":"इडली","awa":"इडली","mai":"इडली"},"தோசை":{"bho":"डोसा","awa":"डोसा","mai":"डोसा"},"மசாலா தோசை":{"bho":"मसाला डोसा","awa":"मसाला डोसा","mai":"मसाला डोसा"},"வடை":{"bho":"वड़ा","awa":"वड़ा","mai":"बड़ा"},"பொங்கல்":{"bho":"पोंगल","awa":"पोंगल","mai":"पोंगल"},"டீ":{"bho":"चाय","awa":"चाय","mai":"चाह"},"காபி":{"bho":"कॉफी","awa":"कॉफी","mai":"कॉफी"},"தக்காளி":{"bho":"टमाटर","awa":"टमाटर","mai":"टमाटर"},"வெங்காயம்":{"bho":"पियाज","awa":"पियाज","mai":"पियाज"},"மாவு":{"bho":"आटा / घोल","awa":"आटा / घोल","mai":"आटा / घोल"},"டீசல்":{"bho":"डीजल","awa":"डीजल","mai":"डीजल"},"பெட்ரோல்":{"bho":"पेट्रोल","awa":"पेट्रोल","mai":"पेट्रोल"},"வாயு சிலிண்டர்":{"bho":"गैस सिलेंडर","awa":"गैस सिलेंडर","mai":"गैस सिलेंडर"},"அரிசி":{"bho":"चाउर","awa":"चाउर","mai":"चाउर"},"உளுந்து":{"bho":"उड़द दाल","awa":"उड़द दाल","mai":"उड़द दाल"},"எண்ணெய்":{"bho":"तेल","awa":"तेल","mai":"तेल"},"சீனி":{"bho":"चीनी","awa":"चीनी","mai":"चीनी"},"சக்கரை":{"bho":"चीनी","awa":"चीनी","mai":"चीनी"},"காய்கறி":{"bho":"तरकारी","awa":"सब्जी","mai":"तरकारी"},"பால்":{"bho":"दूध","awa":"दूध","mai":"दूध"},"வாடகை":{"bho":"किराया","awa":"किराया","mai":"भाड़ा"},"தண்ணீர்":{"bho":"पानी","awa":"पानी","mai":"पान"},"டீ தூள்":{"bho":"चाय पत्ती","awa":"चाय पत्ती","mai":"चाह पत्ती"},"காபி தூள்":{"bho":"कॉफी पाउडर","awa":"कॉफी पाउडर","mai":"कॉफी पाउडर"},"உருளைக்கிழங்கு":{"bho":"आलू","awa":"आलू","mai":"आलू"},"மிளகாய்":{"bho":"मिरचाई","awa":"मिरचा","mai":"मिरचाई"},"தேங்காய்":{"bho":"नारियल","awa":"नारियल","mai":"नारियर"},"முட்டை":{"bho":"अंडा","awa":"अंडा","mai":"अंडा"},"கொத்தமல்லி":{"bho":"धनिया","awa":"धनिया","mai":"धनिया"},"கொடுத்தது":{"bho":"दिहल","awa":"दीन्ह","mai":"देल"},"பெற்றது":{"bho":"मिलल","awa":"मिला","mai":"भेटल"},"gas":{"bho":"गैस","awa":"गैस","mai":"गैस"},"வரவு":{"bho":"आमदनी","awa":"आमदनी","mai":"आय"},"செலவு":{"bho":"खर्च","awa":"खर्च","mai":"खर्च"},"சரிகட்டு":{"bho":"सही करा","awa":"सही करा","mai":"ठीक करू"},"பிற":{"bho":"दूसर","awa":"अउर","mai":"आओर"},"கூலி":{"bho":"मजूरी","awa":"मजूरी","mai":"मजदूरी"},"முன்பணம்":{"bho":"एडवांस","awa":"एडवांस","mai":"अग्रिम"}};
  for (const k of Object.keys(ITEM_NAMES_BU)) { if (ITEM_NAMES[k]) Object.assign(ITEM_NAMES[k], ITEM_NAMES_BU[k]); }
  /** Show a stored Tamil item name in the chosen language (unknown names pass through). */
  function itemLabel(item, lang) {
    const raw = String(item || "");
    if (!lang || lang === "ta") return raw;
    const row = ITEM_NAMES[raw.trim()];
    if (row) return row[lang] || row.en || raw;
    // A wage entry: "கூலி — Murugan"
    const m = raw.match(/^(கூலி|முன்பணம்)(\s*[—:-]\s*.*)$/);
    if (m && ITEM_NAMES[m[1]]) return (ITEM_NAMES[m[1]][lang] || ITEM_NAMES[m[1]].en) + m[2];
    return raw;
  }

  const UNIT_NAMES = {
    "கிலோ": { en: "kg", hi: "किलो", mr: "किलो" },
    "கிராம்": { en: "gram", hi: "ग्राम", mr: "ग्रॅम" },
    "லிட்டர்": { en: "litre", hi: "लीटर", mr: "लिटर" },
    "கிளாஸ்": { en: "glass", hi: "गिलास", mr: "ग्लास" },
    "பொட்டலம்": { en: "packet", hi: "पैकेट", mr: "पाकीट" },
    "எண்ணிக்கை": { en: "pcs", hi: "नग", mr: "नग" },
    "மூட்டை": { en: "bag", hi: "बोरी", mr: "पोते" },
    "சிலிண்டர்": { en: "cylinder", hi: "सिलेंडर", mr: "सिलेंडर" },
    "பிளேட்": { en: "plate", hi: "प्लेट", mr: "प्लेट" },
    "டஜன்": { en: "dozen", hi: "दर्जन", mr: "डझन" },
    "மிலி": { en: "ml", hi: "मिली", mr: "मिली" }
  };
  const UNIT_NAMES_EXTRA = {"கிலோ":{"gu":"કિલો","raj":"किलो","te":"కిలో","kn":"ಕಿಲೋ","ml":"കിലോ","bn":"কেজি"},"கிராம்":{"gu":"ગ્રામ","raj":"ग्राम","te":"గ్రామ్","kn":"ಗ್ರಾಂ","ml":"ഗ്രാം","bn":"গ্রাম"},"லிட்டர்":{"gu":"લિટર","raj":"लीटर","te":"లీటర్","kn":"ಲೀಟರ್","ml":"ലിറ്റർ","bn":"লিটার"},"கிளாஸ்":{"gu":"ગ્લાસ","raj":"गिलास","te":"గ్లాస్","kn":"ಗ್ಲಾಸ್","ml":"ഗ്ലാസ്","bn":"গ্লাস"},"பொட்டலம்":{"gu":"પેકેટ","raj":"पैकेट","te":"ప్యాకెట్","kn":"ಪ್ಯಾಕೆಟ್","ml":"പാക്കറ്റ്","bn":"প্যাকেট"},"எண்ணிக்கை":{"gu":"નંગ","raj":"नग","te":"పీస్","kn":"ನಗ","ml":"എണ്ണം","bn":"পিস"},"மூட்டை":{"gu":"બોરી","raj":"बोरी","te":"బస్తా","kn":"ಚೀಲ","ml":"ചാക്ക്","bn":"বস্তা"},"சிலிண்டர்":{"gu":"સિલિન્ડર","raj":"सिलेंडर","te":"సిలిండర్","kn":"ಸಿಲಿಂಡರ್","ml":"സിലിണ്ടർ","bn":"সিলিন্ডার"},"பிளேட்":{"gu":"પ્લેટ","raj":"प्लेट","te":"ప్లేట్","kn":"ಪ್ಲೇಟ್","ml":"പ്ലേറ്റ്","bn":"প্লেট"},"டஜன்":{"gu":"ડઝન","raj":"दर्जन","te":"డజను","kn":"ಡಜನ್","ml":"ഡസൻ","bn":"ডজন"},"மிலி":{"gu":"મિલી","raj":"मिली","te":"మి.లీ","kn":"ಮಿಲಿ","ml":"മില്ലി","bn":"মিলি"}};
  for (const k of Object.keys(UNIT_NAMES_EXTRA)) { if (UNIT_NAMES[k]) Object.assign(UNIT_NAMES[k], UNIT_NAMES_EXTRA[k]); }
  const UNIT_NAMES_BU = {"கிலோ":{"bho":"किलो","awa":"किलो","mai":"किलो"},"கிராம்":{"bho":"ग्राम","awa":"ग्राम","mai":"ग्राम"},"லிட்டர்":{"bho":"लीटर","awa":"लीटर","mai":"लीटर"},"கிளாஸ்":{"bho":"गिलास","awa":"गिलास","mai":"गिलास"},"பொட்டலம்":{"bho":"पैकेट","awa":"पैकेट","mai":"पैकेट"},"எண்ணிக்கை":{"bho":"नग","awa":"नग","mai":"नग"},"மூட்டை":{"bho":"बोरी","awa":"बोरी","mai":"बोरा"},"சிலிண்டர்":{"bho":"सिलेंडर","awa":"सिलेंडर","mai":"सिलेंडर"},"பிளேட்":{"bho":"प्लेट","awa":"प्लेट","mai":"प्लेट"},"டஜன்":{"bho":"दर्जन","awa":"दर्जन","mai":"दर्जन"},"மிலி":{"bho":"मिली","awa":"मिली","mai":"मिली"}};
  for (const k of Object.keys(UNIT_NAMES_BU)) { if (UNIT_NAMES[k]) Object.assign(UNIT_NAMES[k], UNIT_NAMES_BU[k]); }
  /** Stored Tamil unit → label in the chosen language. */
  function unitLabel(unit, lang) {
    const raw = String(unit || "");
    if (!lang || lang === "ta") return raw;
    const row = UNIT_NAMES[raw.trim()];
    return row ? row[lang] || row.en : raw;
  }

  function normalizeCommandText(raw) {
    let s = groupDigits(normalizeDeva(normalizeDigits(String(raw || ""))));
    s = s.replace(/[।॥]/g, ", ").replace(/[\u200B-\u200D\uFEFF]/g, "");
    s = s.replace(/[“”"]/g, " ").replace(/\s+/g, " ").trim();
    return s;
  }

  function cmdWords(text) {
    const out = [];
    const re = /[^\s,;!?:]+/g;
    let m;
    while ((m = re.exec(text))) {
      let w = m[0];
      let start = m.index;
      // trailing full stop is punctuation ("podu." / "500.")
      while (w.length > 1 && /[.]$/.test(w) && !/\d\.$/.test(w.slice(-2) + "")) { w = w.slice(0, -1); }
      if (/^\d+\.$/.test(w)) w = w.slice(0, -1);
      out.push({ t: w, low: w.toLowerCase(), start, end: start + w.length });
    }
    return out;
  }

  function isLatinWord(w) { return /^[A-Za-z'./]+$/.test(w); }

  // Match a phrase (one or more words) at word index i. Latin = exact (case-insensitive);
  // Tamil/Devanagari single words may be a prefix ("கழிக்க" starts with "கழி").
  function phraseAt(words, i, phrase, allowPrefix) {
    const parts = phrase.toLowerCase().split(" ");
    if (i + parts.length > words.length) return 0;
    for (let k = 0; k < parts.length; k++) {
      const w = words[i + k].low;
      const p = parts[k];
      const last = k === parts.length - 1;
      if (w === p) continue;
      if (allowPrefix && last && !isLatinWord(p) && w.startsWith(p)) continue;
      return 0;
    }
    return parts.length;
  }

  function findPhraseHits(words, list, kind, allowPrefix) {
    const sorted = list.slice().sort((a, b) => b.split(" ").length - a.split(" ").length || b.length - a.length);
    const hits = [];
    const used = new Array(words.length).fill(false);
    for (let i = 0; i < words.length; i++) {
      if (used[i]) continue;
      for (const p of sorted) {
        const n = phraseAt(words, i, p, allowPrefix);
        if (!n) continue;
        if (kind === "expense" && /^கழிவு/.test(words[i].t)) continue; // கழிவு = discount, not "minus"
        if (kind === "income" && /^போட்டி/.test(words[i].t)) continue;
        let clash = false;
        for (let k = i; k < i + n; k++) if (used[k]) clash = true;
        if (clash) continue;
        for (let k = i; k < i + n; k++) used[k] = true;
        hits.push({ i, n, kind, phrase: p, start: words[i].start, end: words[i + n - 1].end });
        break;
      }
    }
    return hits;
  }

  function directionHits(words) {
    const inc = findPhraseHits(words, CMD_INCOME_WORDS, "income", true);
    const exp = findPhraseHits(words, CMD_EXPENSE_WORDS, "expense", true);
    // same word claimed by both lists: keep the longer phrase
    const all = inc.concat(exp).sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
    const out = [];
    for (const h of all) {
      if (out.some((o) => !(h.end <= o.start || h.start >= o.end))) continue;
      out.push(h);
    }
    return out.sort((a, b) => a.start - b.start);
  }

  function isCurrencyWord(w) {
    return CMD_CURRENCY_AFTER_RE.test(w) && w.replace(CMD_CURRENCY_AFTER_RE, "").trim() === "";
  }

  function isDirectionWord(w) {
    const words = cmdWords(w);
    return words.length === 1 && directionHits(words).length === 1;
  }

  function nameish(w, menu) {
    const t = String(w || "").replace(/'s$/i, "").trim();
    if (t.length < 2) return false;
    if (/\d/.test(t)) return false;
    if (!/^[A-Za-z\u0B80-\u0BFF\u0900-\u097F.'-]+$/.test(t)) return false;
    const low = t.toLowerCase();
    if (LEFTOVER_STOP.has(low) || NAME_BLOCK.has(low) || SEPARATOR_WORDS.indexOf(low) !== -1) return false;
    if (WEAK_NAME_MARKERS.indexOf(low) !== -1) return false;
    if (parseTamilNumber(t) != null) return false;
    if (isCurrencyWord(t)) return false;
    if (isDirectionWord(t)) return false;
    if (findAllItemHits(t, menu).length) return false;
    if (findAlias(UNIT_ALIASES, t) && findAlias(UNIT_ALIASES, t).raw.length >= t.length - 1) return false;
    if (CMD_CREDIT_RE.test(t) || CMD_UPI_RE.test(t) || CMD_CASH_RE.test(t) || CMD_ADJ_RE.test(t)) return false;
    if (NAME_MARKERS.indexOf(low) !== -1) return false;
    return true;
  }

  function prettyName(n) {
    return String(n || "").trim().split(/\s+/).map((w) => /^[a-z]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(" ");
  }

  function nameMarkerHits(words) {
    return findPhraseHits(words, NAME_MARKERS, "name", false).filter((h) => {
      // bare English "name"/"account" only counts right after a name-like word
      if (/^(name|account|a\/c|s name)$/.test(h.phrase)) return h.i > 0;
      return true;
    });
  }

  /** Find "X பேருக்கு" / "X ke naam" / "Xच्या नावावर" / "X ka". Returns { name, text } with the phrase removed. */
  function extractName(text, menu) {
    const words = cmdWords(text);
    const strong = nameMarkerHits(words);
    for (const h of strong) {
      let k = h.i - 1;
      if (k < 0) continue;
      let nameWords = [];
      let w = words[k].t;
      if (/^(च्या|chya|che|cha)$/i.test(w) && k - 1 >= 0) { k -= 1; w = words[k].t; }
      if (/^(नावावर|नावाने|खात्यावर|खात्यात|navavar|naavavar|navane|khatyavar)$/i.test(h.phrase)) w = w.replace(MARATHI_POSSESSIVE_RE, "").replace(/(chya|che)$/i, "");
      w = w.replace(/'s$/i, "");
      if (!nameish(w, menu)) continue;
      nameWords.push(w);
      // Typed "Ravi Kumar peruku": a second capitalised latin word
      if (k - 1 >= 0 && /^[A-Z][a-z]+$/.test(words[k - 1].t) && /^[A-Z]/.test(w) && nameish(words[k - 1].t, menu)) {
        nameWords.unshift(words[k - 1].t);
        k -= 1;
      }
      const from = words[k].start;
      const to = h.end;
      // English "on Ravi's name" / "in Ravi name": drop the leading preposition too
      let cutFrom = from;
      if (k - 1 >= 0 && /^(on|in|for|under)$/i.test(words[k - 1].t) && /name|account|a\/c/.test(h.phrase)) cutFrom = words[k - 1].start;
      return { name: prettyName(nameWords.join(" ")), text: text.slice(0, cutFrom) + " " + text.slice(to), start: cutFrom, end: to, strong: true };
    }
    // Weak Hindi: "Ravi ka 100 chai"
    for (let i = 1; i < words.length; i++) {
      if (WEAK_NAME_MARKERS.indexOf(words[i].low) === -1) continue;
      const w = words[i - 1].t;
      if (!nameish(w, menu)) continue;
      return { name: prettyName(w), text: text.slice(0, words[i - 1].start) + " " + text.slice(words[i].end), start: words[i - 1].start, end: words[i].end, strong: false };
    }
    // Weak Marathi: "रवीचे 100"
    for (let i = 0; i < words.length; i++) {
      const w = words[i].t;
      if (!/[\u0900-\u097F]/.test(w) || !/(च्या|चे|चा|ची|ला)$/.test(w)) continue;
      if (isDirectionWord(w) || LEFTOVER_STOP.has(w) || NAME_BLOCK.has(w) || findAllItemHits(w, menu).length) continue;
      const stem = w.replace(/(च्या|चे|चा|ची|ला)$/, "");
      if (stem.replace(/[\u093E-\u094D\u0902\u0903]/g, "").length < 2 || !nameish(stem, menu)) continue;
      if ([...LEFTOVER_STOP, ...NAME_BLOCK].some((s) => s.length >= 2 && /[\u0900-\u097F]/.test(s) && stem.startsWith(s))) continue;
      return { name: stem, text: text.slice(0, words[i].start) + " " + text.slice(words[i].end), start: words[i].start, end: words[i].end, strong: false };
    }
    return { name: "", text };
  }

  function hasNumber(text) {
    return extractNumbersInOrder(text).length > 0;
  }

  function isScaleWordToken(w) {
    const toks = tokenize(stripNoise(w));
    return toks.length >= 1 && /^(hundred|thousand|lakh|crore)$/.test(toks[toks.length - 1].kind);
  }

  /** Split on commas / full stops / "and" / "um" / "aur" / "आणि" … */
  function splitSeparators(text) {
    // punctuation (keep "20,000" and "2.5" together)
    const rough = text.split(/\s*(?:;|\n|,(?!\d{2,3}(?!\d))|\.(?!\d)|!|\?)\s*/).map((x) => x.trim()).filter(Boolean);
    const out = [];
    for (const part of rough) {
      const words = cmdWords(part);
      let from = 0;
      for (let i = 0; i < words.length; i++) {
        if (SEPARATOR_WORDS.indexOf(words[i].low) === -1) continue;
        // "one hundred and fifty" stays one number
        if (i > 0 && i + 1 < words.length && isScaleWordToken(words[i - 1].t) && parseTamilNumber(words[i + 1].t) != null) continue;
        const left = part.slice(from, words[i].start).trim();
        if (left) out.push(left);
        from = words[i].end;
      }
      const tail = part.slice(from).trim();
      if (tail) out.push(tail);
    }
    return out;
  }

  /** Split one clause at add/minus verbs and name markers ("100 டீ ரவி பேருக்கு 50 வடை குமார் பேருக்கு"). */
  function splitAtMarkers(text, menu) {
    const words = cmdWords(text);
    if (words.length < 3) return [text];
    const marks = directionHits(words).map((h) => ({ i: h.i, n: h.n, kind: "dir" }))
      .concat(nameMarkerHits(words).map((h) => ({ i: h.i, n: h.n, kind: "name" })))
      .sort((a, b) => a.i - b.i);
    if (!marks.length) return [text];
    // merge adjacent markers into clusters ("peruku podu")
    const clusters = [];
    for (const m of marks) {
      const last = clusters[clusters.length - 1];
      if (last && m.i <= last.i + last.n) {
        last.n = Math.max(last.i + last.n, m.i + m.n) - last.i;
        if (m.kind === "name") last.hasName = true;
      } else clusters.push({ i: m.i, n: m.n, kind: m.kind, hasName: m.kind === "name" });
    }
    const cuts = [];
    let segStart = 0;
    for (const c of clusters) {
      const mStart = words[c.i].start;
      const mEnd = words[c.i + c.n - 1].end;
      if (mStart < segStart) continue;
      const before = text.slice(segStart, mStart);
      const rest = text.slice(mEnd);
      const nums = extractNumbersInOrder(before);
      if (!nums.length) continue;
      const firstNumAt = segStart + nums[0].start;
      const led = clusters.some((o) => o !== c && words[o.i].start >= segStart && words[o.i + o.n - 1].end <= firstNumAt);
      if (led) {
        if (!hasNumber(text.slice(mStart))) continue;
        let cut = mStart;
        if (c.hasName && c.i - 1 >= 0 && words[c.i - 1].start >= segStart && nameish(words[c.i - 1].t.replace(MARATHI_POSSESSIVE_RE, ""), menu)) cut = words[c.i - 1].start;
        if (cut <= segStart) continue;
        cuts.push(cut);
        segStart = cut;
      } else {
        if (!hasNumber(rest)) continue;
        cuts.push(mEnd);
        segStart = mEnd;
      }
    }
    if (!cuts.length) return [text];
    const parts = [];
    let p = 0;
    for (const c of cuts) { parts.push(text.slice(p, c).trim()); p = c; }
    parts.push(text.slice(p).trim());
    return parts.filter(Boolean);
  }

  /** "5 idli 3 tea" / "idli 5 tea 3" / "3 kg tomato 90 rs 2 kg onion 60 rs" → one piece per item. */
  function splitAtItems(text, menu) {
    const hits = findAllItemHits(text, menu);
    const nums = extractNumbersInOrder(text);
    if (hits.length < 2 || nums.length < 2) return [text];
    const numberFirst = nums[0].start < hits[0].start;
    const starts = [0];
    for (let k = 1; k < hits.length; k++) {
      if (numberFirst) {
        const gap = nums.filter((n) => n.start >= hits[k - 1].end && n.end <= hits[k].start);
        if (!gap.length) continue; // "idli dosa 50": no own number → keep together
        starts.push(gap[gap.length - 1].start);
      } else {
        const gap = nums.filter((n) => n.start >= hits[k - 1].end && n.end <= hits[k].start);
        if (!gap.length) continue;
        starts.push(hits[k].start);
      }
    }
    if (starts.length < 2) return [text];
    const parts = [];
    for (let k = 0; k < starts.length; k++) parts.push(text.slice(starts[k], k + 1 < starts.length ? starts[k + 1] : text.length).trim());
    return parts.filter(Boolean);
  }

  function protectVehicles(text) {
    const vehicles = [];
    let s = text;
    let guard = 0;
    let m;
    while ((m = s.match(CMD_VEHICLE_KEY_RE)) && guard++ < 5) {
      vehicles.push(normalizeVehicle(m[1]));
      s = s.replace(m[0], " §V" + (vehicles.length - 1) + "§ ");
    }
    guard = 0;
    let from = 0;
    while (guard++ < 5) {
      const sub = s.slice(from);
      m = sub.match(CMD_VEHICLE_BARE_RE);
      if (!m) break;
      const whole = m[0].slice(m[1].length);
      const at = from + m.index + m[1].length;
      const okState = INDIAN_STATE_CODES.test(m[2]);
      const looksTyped = /[A-Z]/.test(m[2]) || !/\s/.test(whole);
      if (okState && looksTyped) {
        vehicles.push(normalizeVehicle(whole));
        s = s.slice(0, at) + " §V" + (vehicles.length - 1) + "§ " + s.slice(at + whole.length);
        from = at + 5;
      } else {
        from = at + whole.length;
      }
    }
    return { text: s, vehicles };
  }

  function cleanLeftover(text, menu) {
    const words = cmdWords(text);
    const keep = [];
    for (const w of words) {
      let t = w.t.replace(/^[^\w\u0B80-\u0BFF\u0900-\u097F]+|[^\w\u0B80-\u0BFF\u0900-\u097F]+$/g, "");
      if (!t) continue;
      const low = t.toLowerCase();
      if (/^§V\d+§$/.test(t)) continue;
      if (LEFTOVER_STOP.has(low) || SEPARATOR_WORDS.indexOf(low) !== -1) continue;
      if (!/[A-Za-z\u0B85-\u0BB9\u0905-\u0939]/.test(t)) continue;
      if (/^\d/.test(t)) continue;
      if (parseTamilNumber(t) != null && !/[A-Za-z]{4,}/.test(t.replace(/^(?:hundred|thousand|lakh|crore)/i, ""))) continue;
      if (isCurrencyWord(t)) continue;
      keep.push(t);
    }
    return keep.join(" ").trim();
  }

  function removeSpans(text, spans) {
    let s = text;
    spans.slice().sort((a, b) => b.start - a.start).forEach((sp) => {
      s = s.slice(0, sp.start) + " ".repeat(Math.max(0, sp.end - sp.start)) + s.slice(sp.end);
    });
    return s;
  }

  /** Parse one piece ("100 ரூபா டீக்கு") into an entry draft, using the clause context for name / verb / payment. */
  function parseCommandPiece(pieceText, ctx, menu, options) {
    const raw = pieceText;
    let s = " " + pieceText + " ";
    let vehicleNo = "";
    s = s.replace(/§V(\d+)§/g, (m0, i) => {
      if (!vehicleNo) vehicleNo = (ctx.vehicles || [])[Number(i)] || "";
      return " ".repeat(m0.length);
    });
    if (!vehicleNo && ctx.vehicleNo) vehicleNo = ctx.vehicleNo;

    const adjMatch = s.match(CMD_ADJ_RE);
    let payMode = ctx.payMode || null;
    if (CMD_CREDIT_RE.test(s)) payMode = "credit";
    else if (CMD_UPI_RE.test(s)) payMode = "upi";
    else if (CMD_CASH_RE.test(s)) payMode = payMode || "cash";

    let name = "";
    const nm = extractName(s, menu);
    if (nm.name) { name = nm.name; s = nm.text; }
    if (!name && ctx.name) name = ctx.name;

    let words = cmdWords(s);
    const dHits = directionHits(words);
    let dir = null;
    let dirWord = "";
    if (dHits.length) {
      dir = dHits[dHits.length - 1].kind;
      dirWord = dHits[dHits.length - 1].phrase;
      s = removeSpans(s, dHits);
    }
    if (!dir && ctx.dir) { dir = ctx.dir; dirWord = ctx.dirWord || ""; }

    // Hindi "दो चाय" / "do chai" → qty 2 (but "दे दो" stays a verb)
    words = cmdWords(s);
    for (let k = 0; k + 1 < words.length; k++) {
      if (!/^(दो|do)$/i.test(words[k].t)) continue;
      const next = words[k + 1].t;
      if (findAllItemHits(next, menu).length || findAlias(UNIT_ALIASES, next)) {
        s = s.slice(0, words[k].start) + "2" + " ".repeat(words[k].t.length - 1) + s.slice(words[k].end);
      }
    }

    const nums = extractNumbersInOrder(s);
    const hits = findAllItemHits(s, menu);
    const hit = hits[0] || null;
    const unitHit = findAlias(UNIT_ALIASES, s);
    const menuRow = hit && hit.row.kind === "sale" ? hit.row : null;
    const price = menuRow && menuRow.price != null && Number(menuRow.price) > 0 ? Number(menuRow.price) : null;
    const cur = nums.find((n) => CMD_CURRENCY_AFTER_RE.test(s.slice(n.end)) || CMD_CURRENCY_BEFORE_RE.test(s.slice(0, n.start)));
    const others = nums.filter((n) => n !== cur);
    const adj = !!adjMatch;

    let qty = null;
    let unitPrice = null;
    let amount = null;
    let qtyGuess = false;
    let amountGuess = false;
    let calcText = "";
    let rateUnit = "";
    // v8: per-unit rate ("கிலோ 50 ரூபா", "50 rupay kilo", "₹50 per kg") multiplies the quantity
    const rate = !adj ? findUnitRate(s, nums) : null;
    const qtyUnitNums = nums.filter((n) => unitAtStart(s.slice(n.end)));
    if (rate) {
      const qn = qtyUnitNums.find((n) => n !== rate.num && n !== rate.oneAt && !(rate.oneAt && n.start === rate.oneAt.start));
      unitPrice = rate.num.value;
      rateUnit = rate.unit;
      if (qn) {
        qty = qn.value;
        amount = roundMoney(qty * unitPrice);
        calcText = fmtNum(qty) + " " + unitEnLabel(rate.unit) + " × ₹" + fmtNum(unitPrice) + " = ₹" + fmtNum(amount);
      } else {
        qty = 1;
        amount = unitPrice;
      }
    } else if (cur) {
      if (others.length) {
        // a number right before a unit word is the quantity; the rupee number is the TOTAL
        const un = !menuRow ? (qtyUnitNums.find((n) => n !== cur) || null) : null;
        if (!un && !menuRow && !hit && !qtyBeforeWord(s, others[0], cur.start > others[0].start ? cur : (nums.find((n) => n.start > others[0].start) || cur))) {
          // v17: a bare second number is not a quantity ("× 100 ₹2,000") — keep the rupee number, flag it
          amount = cur.value;
          amountGuess = true;
        } else {
        qty = (un || others[0]).value;
        if (!un && price && qty > 0 && Math.abs(cur.value - price) < Math.abs(cur.value - qty * price)) {
          unitPrice = cur.value;
          amount = roundMoney(qty * cur.value);
        } else {
          amount = cur.value;
          unitPrice = qty ? roundMoney(amount / qty) : null;
        }
        }
      } else {
        amount = cur.value;
        if (price && amount > 0 && Math.abs(amount / price - Math.round(amount / price)) < 1e-9) {
          qty = Math.round(amount / price);
          unitPrice = price;
        }
      }
    } else if (nums.length >= 2) {
      const un = !menuRow ? qtyUnitNums[0] : null;
      if (un) {
        // "20 kg tomato 1000" / "tomato 1000 20 kg": quantity + unit, the other number is the total
        qty = un.value;
        const other = nums.find((n) => n !== un);
        amount = other.value;
        unitPrice = qty ? roundMoney(amount / qty) : null;
      } else if (!menuRow && !hit && !qtyBeforeWord(s, nums[0], nums[1])) {
        // v17: two bare numbers and no quantity pattern: the LAST one is the rupee amount, never a quantity
        amount = nums[nums.length - 1].value;
        amountGuess = true;
      } else {
        qty = nums[0].value;
        if (menuRow && dir !== "expense") {
          unitPrice = nums[1].value;
          amount = roundMoney(qty * unitPrice);
        } else {
          amount = nums[1].value;
          unitPrice = qty ? roundMoney(amount / qty) : null;
        }
      }
    } else if (nums.length === 1) {
      const v = nums[0].value;
      if (!menuRow && !adj && qtyUnitNums.length === 1) {
        // "ஒரு கிலோ தக்காளி" — a quantity with a unit but no price: ask for the amount
        qty = v;
        amount = null;
      } else if (menuRow && price && !adj && dir !== "expense" && (unitHit || (v > 0 && v <= 20))) {
        qty = v;
        unitPrice = price;
        amount = roundMoney(v * price);
        qtyGuess = !unitHit;
      } else {
        amount = v;
        if (price && v > 0 && Math.abs(v / price - Math.round(v / price)) < 1e-9) {
          qty = Math.round(v / price);
          unitPrice = price;
        }
      }
    } else if (menuRow && price && !adj && dir !== "expense") {
      qty = 1;
      unitPrice = price;
      amount = price;
    }
    // v8: spoken arithmetic result ("50 into 3 tea" → ₹150, 3 × ₹50)
    if (amount != null && ctx.calcs && ctx.calcs.length) {
      const c = ctx.calcs.find((x) => !x.used && Math.abs(x.result - amount) < 1e-9);
      if (c) {
        c.used = true;
        calcText = c.text;
        if (c.ops.length === 1 && c.ops[0] === "*" && (hit || unitHit)) {
          qty = Math.min(c.vals[0], c.vals[1]);
          unitPrice = Math.max(c.vals[0], c.vals[1]);
        }
      }
    }

    // Type: spoken verb first, then old keyword hints, then the item, then context.
    let type = dir;
    let typeGuessed = false;
    if (!type) {
      if (TYPE_EXPENSE_RE.test(raw)) type = "expense";
      else if (TYPE_INCOME_RE.test(raw)) type = "income";
    }
    if (!type && hit) type = hit.row.kind === "expense" ? "expense" : "income";
    if (!type && vehicleNo) type = "expense";
    if (!type && unitHit && /^(கிலோ|லிட்டர்|சிலிண்டர்)$/.test(unitHit.row.unit)) type = "expense";
    if (!type && ctx.inheritDir) type = ctx.inheritDir;
    if (!type) { type = "income"; typeGuessed = true; }

    let negative = false;
    let note = "";
    if (adj && amount != null && !/^(selavu|செலவு|kharcha|खर्च|expense)/i.test(dirWord) && !TYPE_EXPENSE_RE.test(raw)) {
      negative = true;
      type = "income";
      amount = -Math.abs(amount);
      qty = null;
      unitPrice = null;
      note = adjMatch[0];
    }

    // Leftover words → item (unknown item) or note (known item) or credit name.
    const spans = nums.map((n) => ({ start: n.start, end: n.end })).concat(hits.map((h) => ({ start: h.start, end: h.end })));
    let rest = removeSpans(s, spans);
    if (unitHit) rest = stripPhrase(rest, unitHit.raw);
    const g = (re) => new RegExp(re.source, "gi");
    rest = rest.replace(g(CMD_CREDIT_RE), " ").replace(g(CMD_UPI_RE), " ").replace(g(CMD_CASH_RE), " ").replace(g(CMD_ADJ_RE), " ");
    rest = rest.replace(g(TYPE_EXPENSE_RE), " ").replace(g(TYPE_INCOME_RE), " ");
    rest = rest.replace(/ரூவா|ரூபாய்|ரூபா|ருபாய்|rupees?|rupaye|rupiya|ruva|ruwa|ruvaa|\brs\b\.?|\binr\b|₹|रुपये|रुपए|रुपया|पैसे/gi, " ");
    let leftover = cleanLeftover(rest, menu);
    if (leftover) leftover = leftover.replace(/(^|\s)(per|prati|प्रति|प्रती|har|हर|each)(?=\s|$)/gi, " ").replace(/\s+/g, " ").trim();

    if (payMode === "credit" && (type === "income" || (type === "expense" && hit)) && !name && leftover) { // v18: an expense on credit ("தக்காளி 500 ரமேஷ் கடன்") also names who it is owed to
      name = prettyName(leftover.split(" ").slice(0, 2).join(" "));
      leftover = "";
    }

    // v17: a whole spoken sentence is never an item name — it goes into the note, the item stays generic
    let longItem = false;
    if (leftover && !hit && !negative && isSentenceItem(leftover)) {
      longItem = true;
      note = (note ? note + " " : "") + clipText(leftover, 80);
      leftover = "";
    }
    let item = "";
    let itemEn = "";
    if (negative) {
      item = "சரிகட்டு";
      itemEn = "Adjustment";
      if (leftover) note = (note + " " + leftover).trim();
    } else if (hit) {
      item = hit.row.nameTa;
      itemEn = hit.row.nameEn;
      if (leftover) note = clipText(leftover, 80);
    } else if (leftover) {
      item = leftover;
    } else if (type === "income" && /profit|லாபம்/i.test(String(dirWord || ctx.dirWord || "") + " " + raw)) {
      item = "லாபம்";
      itemEn = "Profit";
    } else {
      item = type === "income" ? "வரவு" : "செலவு";
      itemEn = type === "income" ? "Income" : "Expense";
    }

    const unit = rateUnit || (qtyUnitNums.length && unitAtStart(s.slice(qtyUnitNums[0].end)).unit) || (unitHit && unitHit.row.unit) || (menuRow && menuRow.unit) || (qty != null && type === "income" ? "எண்ணிக்கை" : "");
    const base = {
      raw: String(raw).trim(),
      type,
      item,
      itemEn,
      qty,
      unit: qty != null ? unit : (unitHit ? unitHit.row.unit : ""),
      calc: calcText,
      category: "",
      unitPrice,
      amount: amount == null ? null : roundMoney(amount),
      vehicleNo: type === "expense" ? vehicleNo : "",
      note,
      payMode: payMode || "cash",
      customerName: name,
      negative,
      direction: dir || null,
      longItem
    };
    if (amount == null) {
      return Object.assign(base, { ok: false, error: "no-amount", needsCheck: true, uncertain: { amount: true }, uncertaintyReasons: ["missing-price"] });
    }
    if (base.payMode === "credit" && (type === "income" || type === "expense") && base.amount > 0 && !name) { // v18: an expense on credit also needs to know who is owed
      return Object.assign(base, { ok: false, error: "customer-required", needsCheck: true, uncertain: { customer: true }, uncertaintyReasons: ["credit-needs-name"] });
    }
    const uncertain = {};
    const reasons = [];
    if (typeGuessed) { uncertain.type = true; reasons.push("type-unstated"); }
    if (!hit && !negative && leftover) { uncertain.item = true; reasons.push("unknown-item"); }
    if (longItem && typeGuessed) { uncertain.item = true; reasons.push("unknown-item"); }
    if (qtyGuess) { uncertain.qty = true; reasons.push("number-ambiguous"); }
    if (amountGuess) { uncertain.amount = true; reasons.push("number-ambiguous"); }
    const sc = options && options.speechConfidence;
    if (sc != null && sc > 0 && sc < 0.7) { uncertain.speech = true; reasons.push("low-speech-confidence"); }
    return Object.assign(base, {
      ok: true,
      confidence: dir || hit ? "high" : "medium",
      uncertain,
      uncertaintyReasons: reasons,
      needsCheck: reasons.length > 0
    });
  }

  /* =====================================================================
   * v17: real-phone fixes — two-word spoken verbs, "வேற", long sentences, quantity guess, due-date words
   * ===================================================================== */
  // Canonical Tamil vowel signs (some keyboards / engines write ொ as ெ + ா)
  function tamilCompose(t) {
    return String(t || "").replace(/\u0BC6\u0BBE/g, "\u0BCA").replace(/\u0BC7\u0BBE/g, "\u0BCB").replace(/\u0BC6\u0BD7/g, "\u0BCC");
  }
  const TA_LINK = "(?:து\\s*இ|தி|துயி)"; // "…த்து இ" / "…த்தி" (spoken compound: கொடுத்து இருக்கேன் = கொடுத்திருக்கேன்)
  const SPOKEN_COMPOUNDS = [
    // I gave / they gave
    [new RegExp("(?:கொடு|குடு)த்" + TA_LINK + "ருக்(?:கேன்|கிறேன்|கோம்|கிறோம்|கேனுங்க)", "g"), "கொடுத்தேன்"],
    [new RegExp("(?:கொடு|குடு)த்" + TA_LINK + "ருக்(?:கான்|கார்|காரு|காங்க|காங்கே|கிறான்|கிறார்|கிறாங்க|கிறாள்|காள்)", "g"), "கொடுத்தான்"],
    // came / arrived (money)
    [new RegExp("வந்" + TA_LINK + "ருக்(?:கு|குது|கிறது|காங்க|காங்கே|கான்|கார்|காரு|காள்|கிறார்|கிறாங்க|கிறான்)", "g"), "வந்தது"],
    // bought / put in / paid in
    [/வாங்கி(?:\s*இ|யி)?ருக்(?:கேன்|கிறேன்|கோம்|கிறோம்)/g, "வாங்கினேன்"],
    [/போட்(?:டு\s*இ|டி|டுயி)ருக்(?:கேன்|கிறேன்|கோம்)/g, "போட்டேன்"],
    [/கட்டி(?:\s*இ|யி)?ருக்(?:கேன்|கிறேன்|கோம்|கிறோம்)/g, "கட்டினேன்"],
    // v18.1: "தந்தேன்" (I gave) / "தந்தான்" (he gave me) and the spoken "-ஆச்சு" endings map to the base verb
    [/(?:கொடு|குடு)த்தாச்சு(?![\u0B80-\u0BFF])/g, "கொடுத்தேன்"],
    [/தந்(?:தேன்|தோம்|துட்டேன்|திட்டேன்|துட்டோம்|திருக்கேன்|திருக்கோம்)(?![\u0B80-\u0BFF])/g, "கொடுத்தேன்"],
    [/தந்(?:தான்|தாள்|தார்|தாரு|தாங்க|தாச்சு|தா|திருக்கான்|திருக்காங்க|திருக்கார்|திருக்காரு|திருக்காள்)(?![\u0B80-\u0BFF])/g, "கொடுத்தான்"],
    [/வந்தாச்சு(?![\u0B80-\u0BFF])/g, "வந்தது"],
    [/வாங்கி(?:யாச்சு|ட்டாச்சு|யாச்சி)(?![\u0B80-\u0BFF])|வாங்குனாச்சு/g, "வாங்கினேன்"],
    [/போட்(?:டாச்சு|டாச்சி)(?![\u0B80-\u0BFF])/g, "போட்டேன்"],
    [/கட்டி(?:யாச்சு|ட்டாச்சு)(?![\u0B80-\u0BFF])/g, "கட்டினேன்"],
    [/(?:வித்|விற்)(?:தாச்சு|றாச்சு|டாச்சு|தாச்சி)(?![\u0B80-\u0BFF])|விற்றாச்சு/g, "விற்றது"],
    // Tanglish
    [/\b(?:kodu|kudu)t{1,2}h?(?:u\s*)?irukk?(?:en|aen|om)\b/gi, "koduthen"],
    [/\b(?:kodu|kudu)t{1,2}h?(?:u\s*)?irukk?(?:an|aan|aanga|ar|aar)\b/gi, "koduthan"],
    [/\bvan(?:d|t)h?(?:u\s*)?irukk?(?:u|kudhu|kuthu|aanga|an|aan|ar)\b/gi, "vandhadhu"],
    [/\bvaang(?:i|ee)\s*irukk?(?:en|aen)\b/gi, "vaanginen"],
    [/\bpott?(?:u\s*)?irukk?(?:en|aen)\b/gi, "pottaen"],
    [/\bkatt?(?:i\s*)?irukk?(?:en|aen)\b/gi, "kattinen"]
  ];
  // "I have to give / I owe" (a payable — no cash moves yet)
  const OWE_FORMS = [
    [/(?:கொடுக்க|குடுக்க|தர)\s*(?:ணும்|னும்|ணுமாம்|வேணும்|வேண்டும்|வேண்டியது|வேண்டி\s*இருக்கு|வேண்டியிருக்கு|ணும|னும|வேண்டி)/g, "கொடுக்கணும்"],
    [/கடன்\s*(?:வாங்கினேன்|வாங்குனேன்|வாங்கிட்டேன்|வாங்கியிருக்கேன்|வாங்கி\s*இருக்கேன்|வாங்கிருக்கேன்)/g, " கடன்வாங்கினேன் "],
    [/\b(?:kodukk?anum|kudukk?anum|tharanum|taranum|tharavendum)\b/gi, "கொடுக்கணும்"],
    [/\bi\s+owe\b/gi, "owe"],
    // v18.1: "रमेश को 500 देना बाकी" / "रमेशला 500 द्यायचे बाकी" = I owe; "रमेश 500 लेना है" / "रमेश 500 घ्यायचे आहेत" = they owe me
    [/(?<![\u0900-\u097F])(?:देना|देने|द्यायचे|द्यायची|द्यायचा)\s*(?:बाकी|बाक़ी)(?![\u0900-\u097F])|\b(?:dena|dene|dyaych[ei])\s*(?:baaki|baki)\b/gi, "देना है"],
    [/(?<![\u0900-\u097F])(?:लेना|लेने|घ्यायचे|घ्यायची|घ्यायचा)\s*(?:है|हैं|आहे|आहेत|बाकी|बाक़ी)(?![\u0900-\u097F])|\b(?:lena|lene|ghyaych[ei])\s*(?:hai|hain|aahe|aahet|baaki|baki)\b/gi, "கடன்"]
  ];
  const OWE_WORDS = ["கொடுக்கணும்", "கடன்வாங்கினேன்", "owe", "owes", "dena hai", "dena h", "denge", "देना है", "देना हैं", "देने हैं", "द्यायचे आहे", "द्यायचे आहेत", "द्यायचेत", "dyaycha ahe", "dyaychet"];
  /* ---- v18.1: spoken halves / quarters ("மூணரை", "साडे तीनशे", "पावणे दोनशे", "पाव किलो") become plain numbers ---- */
  const TA_HALVES = {
    "ஒன்றரை": 1.5, "ஒண்ணரை": 1.5, "ஒன்னரை": 1.5, "இரண்டரை": 2.5, "ரெண்டரை": 2.5, "ரெண்டறை": 2.5,
    "மூன்றரை": 3.5, "மூணரை": 3.5, "மூனரை": 3.5, "மூணறை": 3.5, "நான்கரை": 4.5, "நாலரை": 4.5, "நாலறை": 4.5,
    "ஐந்தரை": 5.5, "அஞ்சரை": 5.5, "அஞ்சறை": 5.5, "ஆறரை": 6.5, "ஏழரை": 7.5, "எட்டரை": 8.5, "ஒன்பதரை": 9.5, "ஒம்பதரை": 9.5, "ஒம்போதரை": 9.5, "பத்தரை": 10.5
  };
  const TA_HALF_RE = new RegExp("(?<![\\u0B80-\\u0BFF])(" + Object.keys(TA_HALVES).sort((a, b) => b.length - a.length).join("|") + ")(?![\\u0B80-\\u0BFF])", "g");
  const DV_NUM = { "दो": 2, "दोन": 2, "तीन": 3, "चार": 4, "पाँच": 5, "पांच": 5, "पाच": 5, "छह": 6, "छः": 6, "सहा": 6, "सात": 7, "आठ": 8, "नौ": 9, "नऊ": 9, "दस": 10, "दहा": 10,
    "do": 2, "don": 2, "teen": 3, "char": 4, "chaar": 4, "paanch": 5, "panch": 5, "paach": 5, "chhe": 6, "chhah": 6, "saha": 6, "saat": 7, "aath": 8, "nau": 9, "das": 10, "daha": 10 };
  const DV_NUM_ALT = Object.keys(DV_NUM).sort((a, b) => b.length - a.length).join("|");
  const DV_B = "(?<![\\u0900-\\u097F\\w])";           // word start
  const DV_E = "(?![\\u0900-\\u097F\\w])";            // word end
  const DV_HUND = "(?:\\s*(सौ|शे|sau|she|shey))?";
  const SADE_RE = new RegExp(DV_B + "(?:साढ़े|साढे|साडे|साड़े|sade|saadhe|saade|sadhe)\\s*(" + DV_NUM_ALT + "|\\d+(?:\\.\\d+)?)" + DV_HUND + DV_E, "gi");
  const PAVNE_RE = new RegExp(DV_B + "(?:पावणे|पावने|पौने|pavne|paavne|paune)\\s*(" + DV_NUM_ALT + "|\\d+)" + DV_HUND + DV_E, "gi");
  const SAVVA_RE = new RegExp(DV_B + "(?:सव्वा|सवा|savva|sawa|sava)\\s*(" + DV_NUM_ALT + ")" + DV_HUND + DV_E, "gi");
  function dvNum(w) { const k = String(w).toLowerCase(); return DV_NUM[k] != null ? DV_NUM[k] : (DV_NUM[w] != null ? DV_NUM[w] : Number(w)); }
  const PAV_UNIT = "(?=\\s*(?:किलो|kilo|kg|किग्रा|लिटर|लीटर|litre|liter|ltr|ग्राम|gram))";
  function normalizeSlangNumbers(t) {
    return t
      .replace(TA_HALF_RE, (m0, w) => " " + TA_HALVES[w] + " ")
      .replace(new RegExp(DV_B + "(?:सव्वाशे|सवाशे|savvashe|sawashe)" + DV_E, "gi"), " 125 ")
      .replace(new RegExp(DV_B + "(?:सव्वा|सवा)\\s*सौ" + DV_E, "g"), " 125 ")
      .replace(SADE_RE, (m0, n, h) => " " + (h ? dvNum(n) * 100 + 50 : dvNum(n) + 0.5) + " ")
      .replace(PAVNE_RE, (m0, n, h) => " " + (h ? dvNum(n) * 100 - 25 : dvNum(n) - 0.25) + " ")
      .replace(SAVVA_RE, (m0, n, h) => " " + (h ? dvNum(n) * 100 + 25 : dvNum(n) + 0.25) + " ")
      .replace(new RegExp(DV_B + "(?:सव्वा|सवा|savva|sawa)" + DV_E + PAV_UNIT, "gi"), " 1.25 ")
      .replace(new RegExp(DV_B + "(?:पौना|पौन|पाऊण|पाउन|pauna|paun|paaun)" + DV_E, "gi"), " 0.75 ")
      .replace(new RegExp(DV_B + "(?:आधा|आधी|आधे|अर्धा|अर्धी|अर्धे|aadha|adha|ardha|aadhaa)" + DV_E, "gi"), " 0.5 ")
      .replace(new RegExp(DV_B + "(?:पाव|पाँव|paav|pav)" + DV_E + PAV_UNIT, "gi"), " 0.25 ");
  }
  // Marathi spoken "-लं" verbs → the written "-ले" forms the parser already knows (out: दिले घेतले भरले गेले केले; in: आले मिळाले विकले टाका)
  const MR_LAM = [
    [/(?<![\u0900-\u097F])दिलं(?:य)?(?![\u0900-\u097F])/g, "दिले"], [/(?<![\u0900-\u097F])घेतलं(?:य)?(?![\u0900-\u097F])/g, "घेतले"],
    [/(?<![\u0900-\u097F])भरलं(?:य)?(?![\u0900-\u097F])/g, "भरले"], [/(?<![\u0900-\u097F])गेलं(?:य)?(?![\u0900-\u097F])/g, "गेले"],
    [/(?<![\u0900-\u097F])केलं(?:य)?(?![\u0900-\u097F])/g, "केले"], [/(?<![\u0900-\u097F])मिळालं(?:य)?(?![\u0900-\u097F])/g, "मिळाले"],
    [/(?<![\u0900-\u097F])विकलं(?:य)?(?![\u0900-\u097F])/g, "विकले"], [/(?<![\u0900-\u097F])टाकलं(?:य)?(?![\u0900-\u097F])/g, "टाका"],
    [/\bdilam(?:ay)?\b/gi, "दिले"], [/\bghetlam(?:ay)?\b/gi, "घेतले"], [/\bbharlam(?:ay)?\b/gi, "भरले"], [/\bgelam(?:ay)?\b/gi, "गेले"],
    [/\bkelam(?:ay)?\b/gi, "केले"], [/\bmilalam(?:ay)?\b/gi, "मिळाले"], [/\bviklam(?:ay)?\b/gi, "विकले"], [/\btaklam(?:ay)?\b/gi, "टाका"], [/\baa?lam(?:ay)?\b/gi, "आले"],
    // "आलं" is also ginger: only a verb when a number comes right before it and none after ("500 आलं")
    [/(\d)\s*आलं(?:य)?(?![\u0900-\u097F])(?!\s*\d)/g, "$1 आले"],
    [/(?<![\u0900-\u097F])(?:धंदा|धंधा|बिक्री|विक्री)\s*(?:झाला|झालं|झाली|हुआ|हुई)(?![\u0900-\u097F])/g, "विक्री"],
    [/(?<![\u0900-\u097F])(?:खर्चा|खर्च)\s*(?:झाला|झालं|झाली|हुआ|हुई)(?![\u0900-\u097F])/g, "खर्च"]
  ];
  // "ரவி 500 தரணும்": with a person-க்கு (or நான்) = I owe him; with எனக்கு or a bare person = he owes ME → a credit ("கடன்") for that person
  const THARANUM_RE = /(?:தர)\s*(?:ணும்|னும்|ணுமாம்|வேணும்|வேண்டும்|வேண்டியது|வேண்டி\s*இருக்கு|வேண்டியிருக்கு|ணும|னும|வேண்டி)(?![\u0B80-\u0BFF])|\b(?:tharanum|taranum|tharavendum)\b/gi;
  function flipTharanum(t) {
    const re = new RegExp(THARANUM_RE.source, "gi");
    if (!re.test(t)) return t;
    re.lastIndex = 0;
    const isMe = (w) => SELF_DATIVE.has(w) || SELF_DATIVE.has(w.toLowerCase());
    let out = "";
    let from = 0;
    let m;
    // each "…தரணும்" clause is decided on its own ("ரவி 500 தரணும் சுரேஷுக்கு 200 தரணும்")
    while ((m = re.exec(t))) {
      const clause = t.slice(from, m.index);
      const words = clause.split(/\s+/).filter(Boolean);
      const hasNaan = /(?:^|\s)(?:நான்|naan|naa|main|mi)(?=\s|$)/i.test(clause);
      const otherDative = words.some((w) => !isMe(w) && (/[\u0B80-\u0BFF]+(?:க்கு|ுக்கு|கிட்ட|கிட்டே)$/.test(w) || /^(?:கிட்ட|கிட்டே|கிட்டயிருந்து)$/.test(w) || /^(?:ku|kku|ukku)$/i.test(w) || /[a-z]{2,}(?:kku|ukku)$/i.test(w)));
      const hasPerson = words.some((w) => w.length > 1 && !/\d/.test(w) && !isMe(w));
      if (hasNaan || otherDative || !hasPerson) out += clause + t.slice(m.index, m.index + m[0].length); // I owe him (normal OWE_FORMS)
      else out += words.filter((w) => !isMe(w)).join(" ") + " கடன் "; // he owes me → credit for that person
      from = m.index + m[0].length;
    }
    return out + t.slice(from);
  }
  /* v19: voice payment words — "Murugan-ku" / "முருகன்கிட்ட" split off the case word, Tanglish "vanginen / vangunen" spellings */
  const V19_PAY_FORMS = [
    [/([A-Za-z\u0B80-\u0BFF]{2,})\s*-\s*(ukku|kku|ku|kitta|kitte|kittae|kittendhu|enakku)(?![A-Za-z])/gi, "$1 $2"],
    [/([\u0B80-\u0BFF]{2,}?)(கிட்டயிருந்து|கிட்டேருந்து|கிட்டே|கிட்ட)(?![\u0B80-\u0BFF])/g, "$1 $2"],
    [/\bva{1,2}ng(?:i|u|e)n{1,2}(?:en|aen|een)\b/gi, "vaanginen"],
    [/\b(?:kudu|kodu)t{1,2}h?en{1,2}\b/gi, "koduthen"]
  ];
  function normalizePayWords(text) {
    let t = String(text || "");
    for (const [re, to] of V19_PAY_FORMS) t = t.replace(re, to);
    return t;
  }
  function normalizeSpokenVerbs(text) {
    let t = tamilCompose(normalizePayWords(text));
    t = normalizeSlangNumbers(t);
    // "paper cup / पेपर कप" is one item, not a "cup" (glass) unit
    t = t.replace(/\bpaper\s*(cups?|plates?)\b/gi, "paperkap").replace(/पेपर\s*(कप|प्लेट)/g, "पेपरकैप");
    for (const [re, to] of MR_LAM) t = t.replace(re, to);
    t = flipTharanum(t);
    for (const [re, to] of SPOKEN_COMPOUNDS) t = t.replace(re, (m0) => (to === "போட்டேன்" && /(?:^|\s)[\u0B80-\u0BFF]+(?:க்கு)(?=\s|$)|(?:ukku|kku)(?=\s|$)/i.test(t)) ? "கொடுத்தேன்" : to);
    for (const [re, to] of OWE_FORMS) t = t.replace(re, to);
    return t.replace(/\s+/g, " ").trim();
  }
  // "நாளைக்கு / tomorrow" — a due-date hint (taken out of the sentence so it never becomes an item name)
  const DUE_RE = /(நாளை\s*மறுநாள்|நாளைக்கு\s*மறுநாள்|day\s+after\s+tomorrow|\bparso\b|परसों)|(நாளைக்கு|நாளைக்கே|நாளை(?![\u0B80-\u0BFF])|\bnaalaikku\b|\bnaalaiku\b|\bnaalai\b|\bnalaikku\b|\btomorrow\b|उद्या|\budya\b)/gi;
  function extractDueHint(text) {
    let hint = "";
    const t = String(text || "").replace(DUE_RE, (m0, a) => { if (!hint || a) hint = a ? "day2" : "tomorrow"; return " "; }).replace(/\s+/g, " ").trim();
    return { text: t, hint };
  }
  /** A whole spoken sentence is never an item name: more than 3 words, more than 25 characters, or a sentence verb. */
  const SENTENCE_VERB_RE = /(இருக்கேன்|இருக்கு|இருக்காங்க|இருக்கான்|இருக்கார்|கொடுத்தேன்|கொடுத்தான்|கொடுத்தது|கொடுத்து|கொடுக்கணும்|வந்தது|வந்து|போச்சு|ஆச்சு|வித்தேன்|வாங்கினேன்|irukken|irukku|koduthen|vandhadhu|vanthathu|pochu|aachu|\bhai\b|\btha\b|\bgave\b|\bpaid\b|\breceived\b)/i;
  function isSentenceItem(text) {
    const t = String(text || "").trim();
    if (!t) return false;
    return t.split(/\s+/).filter(Boolean).length > 3 || t.length > 25 || SENTENCE_VERB_RE.test(t);
  }
  /** Short, safe text for a toast / card: at most n characters, cut at a word and ended with "…". */
  function clipText(text, n) {
    const t = String(text || "").replace(/\s+/g, " ").trim();
    n = n || 40;
    if (t.length <= n) return t;
    const cut = t.slice(0, n - 1);
    const sp = cut.lastIndexOf(" ");
    return (sp > n * 0.5 ? cut.slice(0, sp) : cut).trim() + "…";
  }
  /**
   * Is the first of two numbers really a quantity ("5 banana 50", "banana 5 50", tomato 5 100)?
   * A bare second rupee amount ("ரவிக்கு 100 … ரமேஷ்க்கு 2000") is not.
   */
  function qtyBeforeWord(s, first, second) {
    if (!first || !second) return false;
    const between = cmdWords(s.slice(first.end, second.start)).filter((w) => {
      const t = w.t.replace(/^[^\w\u0B80-\u0BFF\u0900-\u097F]+|[^\w\u0B80-\u0BFF\u0900-\u097F]+$/g, "");
      if (!t) return false;
      return !LEFTOVER_STOP.has(t.toLowerCase()) && !isCurrencyWord(t) && SEPARATOR_WORDS.indexOf(t.toLowerCase()) === -1;
    });
    if (between.length > 2) return false;
    if (between.some((w) => tamilDativeStem(w.t) || /^§V/.test(w.t))) return false;
    if (between.length === 0) return cmdWords(s.slice(0, first.start)).some((w) => /[A-Za-z\u0B85-\u0BB9\u0905-\u0939]/.test(w.t) && !LEFTOVER_STOP.has(w.low));
    return true;
  }

  function parseCommand(text, options) {
    const original = String(text || "");
    const due = extractDueHint(normalizeSpokenVerbs(original));
    const res = parseCommandInner(due.text, options);
    if (res && original.trim()) res.raw = original.trim();
    if (res && due.hint) {
      res.dueHint = due.hint;
      (res.entries || []).concat(res.failed || []).forEach((e) => { e.dueHint = due.hint; });
    }
    return res;
  }

  let VERB_CACHE = null;
  function verbWords() { return VERB_CACHE || (VERB_CACHE = GIVE_OUT_WORDS.concat(GIVE_IN_WORDS, CMD_INCOME_WORDS, CMD_EXPENSE_WORDS, OWE_WORDS)); }
  /**
   * v16: cut a spoken sentence after each verb when more amounts follow; return the pieces only when EVERY
   * piece that has an amount also has its own verb (otherwise the older single-verb logic keeps the sentence).
   */
  function splitByVerbs(segs, menu) {
    const pieces = [];
    let cut = false;
    for (const seg of segs) {
      const words = cmdWords(seg);
      const nums = extractNumbersInOrder(seg);
      if (nums.length < 2) { pieces.push(seg); continue; }
      const pair = parsePairDeal(seg.replace(/§V\d+§/g, " "), { menu });
      if (pair && pair.ok) { pieces.push(seg); continue; }
      if (applySpokenMath(seg).calcs.length) { pieces.push(seg); continue; } // "200 plus 300 podu" is math, not two entries
      const hits = findPhraseHits(words, verbWords(), "v", true);
      let from = 0;
      for (let k = 0; k < hits.length - 1; k++) {
        const end = hits[k].end;
        // adjacent verbs ("போட்டு கொடுத்தேன்") belong together
        if (words.some((w) => w.start >= end && w.end <= hits[k + 1].start) === false) continue;
        const before = extractNumbersInOrder(seg.slice(from, end));
        const after = extractNumbersInOrder(seg.slice(end));
        if (!before.length || !after.length) continue;
        pieces.push(seg.slice(from, end).trim());
        from = end;
        cut = true;
      }
      pieces.push(seg.slice(from).trim());
    }
    const all = pieces.filter(Boolean);
    if (all.length < 2) return null;
    const withNum = all.filter((p) => extractNumbersInOrder(p.replace(/§V\d+§/g, " ")).length > 0);
    if (withNum.length < 2) return null;
    const ok = withNum.every((p) => findPhraseHits(cmdWords(p), verbWords(), "v", true).length > 0);
    if (!ok) return null;
    return withNum;
  }

  /** Parse one clause: name / verb / payment found once, then split per item. */
  function parseCommandClause(text, ctx, menu, options) {
    const out = [];
    const nm = extractName(text, menu);
    let s = nm.name ? nm.text : text;
    const words = cmdWords(s);
    const dHits = directionHits(words);
    const clauseCtx = Object.assign({}, ctx, { name: nm.name || "" });
    if (dHits.length) {
      clauseCtx.dir = dHits[dHits.length - 1].kind;
      clauseCtx.dirWord = dHits[dHits.length - 1].phrase;
      s = removeSpans(s, dHits);
    }
    if (CMD_CREDIT_RE.test(text)) clauseCtx.payMode = "credit";
    else if (CMD_UPI_RE.test(text)) clauseCtx.payMode = "upi";
    let pieces = splitAtItems(s, menu);
    // vehicle placeholders sit in one piece; share with the expense pieces of this clause
    const vm = s.match(/§V(\d+)§/);
    if (vm) clauseCtx.vehicleNo = (ctx.vehicles || [])[Number(vm[1])] || "";
    for (const p of pieces) out.push(parseCommandPiece(p, clauseCtx, menu, options));
    return { entries: out, dir: clauseCtx.dir || null };
  }

  /**
   * One spoken or typed sentence → zero or more ledger drafts, saved without a confirm step.
   * Returns { ok, raw, entries, failed, paired, margin, needsSheet, error }.
   * needsSheet is true only when no amount could be read at all.
   */
  function parseCommandInner(text, options) {
    const raw = String(text || "").trim();
    if (!raw) return { ok: false, error: "empty", raw: "", entries: [], failed: [], needsSheet: true };
    const menu = (options && options.menu) || defaultMenu();
    let norm = normalizeCommandText(raw);
    // v8: speech often splits the Tanglish dative: "murugan ukku" → "muruganukku"
    norm = norm.replace(/([A-Za-z]{2,})\s+(ukku|kku|uku|ku)(?=\s|$)/gi, "$1$2");
    // v16: "அதுக்கு அப்புறம்" / "அதுக்கப்புறம்" / "அதுக்கு பிறகு" = "then"
    norm = norm.replace(/(?:அதுக்கு|அதற்கு)\s*(?:அப்புறம்|அப்பறம்|அப்றம்|பிறகு|அப்புறமா)|அதுக்கப்புறம்|அதுக்கப்றம்|அதுக்குப்\s*பிறகு/g, " அப்புறம் ");
    // v8: misheard item words → nearest menu / purchase word
    let fixes = [];
    if (!options || options.fuzzy !== false) {
      const fz = fuzzyFixItems(norm, menu);
      norm = fz.text;
      fixes = fz.fixes;
    }
    const prot = protectVehicles(norm);
    const calcs = [];
    const ctxBase = { vehicles: prot.vehicles, calcs };

    // 1) separators, then merge pieces that carry neither a number nor an item into a neighbour
    let segs = splitSeparators(prot.text);
    // v8: "tamatar 5 kilo, kilo 40" — a bare per-unit rate belongs to the piece before it
    for (let i = segs.length - 1; i > 0; i--) {
      const sg = segs[i];
      const n = extractNumbersInOrder(sg);
      if (n.length === 1 && !findAllItemHits(sg, menu).length && findUnitRate(sg, n) && unitAtStart(segs[i - 1].slice((extractNumbersInOrder(segs[i - 1]).pop() || { end: 0 }).end))) {
        segs[i - 1] = segs[i - 1] + " " + sg;
        segs.splice(i, 1);
      }
    }
    // v16: several amounts, each with its own verb ("5000 கொடுத்தேன், 2000 கொடுத்தேன், 100 profit") → one entry each
    if (!(options && options._noMulti)) {
      const multi = splitByVerbs(segs, menu);
      if (multi) {
        const entries = [];
        const failed = [];
        let okAll = true;
        for (const sg of multi) {
          const one = parseCommand(sg.replace(/§V(\d+)§/g, (m0, i) => prot.vehicles[Number(i)] || ""), Object.assign({}, options, { fuzzy: false, _noMulti: true }));
          (one.entries || []).forEach((e) => entries.push(e));
          (one.failed || []).forEach((e) => failed.push(e));
          if (!one.ok) okAll = false;
        }
        if (entries.length >= 2) {
          return { fixes, ok: true, raw, entries, failed, paired: false, margin: null, needsSheet: false, needsCheck: entries.some((e) => e.needsCheck), voiceSplit: true, partsOk: okAll, first: entries[0] };
        }
      }
    }
    // v8: spoken arithmetic inside each piece — but a spend/earn pair ("30 kazhi 50 varudhu") is never math
    let mathOnlyAll = segs.length > 0;
    segs = segs.map((sg) => {
      const pairTry = parsePairDeal(sg.replace(/§V\d+§/g, " "), Object.assign({}, options, { menu }));
      if (pairTry && pairTry.ok) { mathOnlyAll = false; return sg; }
      const m = applySpokenMath(sg);
      if (!m.calcs.length) { mathOnlyAll = false; return sg; }
      m.calcs.forEach((c) => calcs.push(c));
      if (!isBareMath(m.text)) mathOnlyAll = false;
      return m.text;
    });
    if (mathOnlyAll && calcs.length) {
      // only numbers and operators: show a calculator card, do not save
      const last = calcs[calcs.length - 1];
      return { ok: false, mathOnly: true, math: { expr: last.expr, result: last.result, text: last.text, all: calcs.map((c) => c.text) }, raw, entries: [], failed: [], needsSheet: false, error: "math-only", first: null };
    }
    // v8: money given to / received from people ("ரவிக்கு 2000, முருகனுக்கு 350 கொடுத்தேன்")
    const joined = segs.join(", ");
    const payEntries = parsePayments(joined, menu, { calcs });
    if (payEntries && payEntries.length && segs.some((sg) => parsePaymentsTouches(sg, menu))) {
      // (v18: only when a piece really names a person — otherwise 'rest' would be the same text and recurse forever)
      // pieces of the sentence without a person keep the normal parse ("100 tea, Ravi ko 400 diye")
      const restSegs = segs.filter((sg) => !parsePaymentsTouches(sg, menu));
      const rest = restSegs.length ? parseCommand(restSegs.join(", "), Object.assign({}, options, { fuzzy: false })) : { entries: [], failed: [] };
      const all = payEntries.concat(rest.entries || []);
      return { ok: true, raw, entries: all, failed: rest.failed || [], paired: false, margin: null, needsSheet: false, needsCheck: all.some((e) => e.needsCheck), payments: true, fixes, first: all[0] };
    }
    const merged = [];
    for (let i = 0; i < segs.length; i++) {
      const sg = segs[i];
      const hasStuff = hasNumber(sg.replace(/§V\d+§/g, " ")) || findAllItemHits(sg, menu).length > 0;
      if (!hasStuff) {
        if (i + 1 < segs.length) { segs[i + 1] = sg + " " + segs[i + 1]; continue; }
        if (merged.length) { merged[merged.length - 1] = merged[merged.length - 1] + " " + sg; continue; }
      }
      merged.push(sg);
    }
    segs = merged;

    const entries = [];
    const failed = [];
    let paired = false;
    let margin = null;
    let prevDir = null;
    for (const seg of segs) {
      // 2) the v6 spend/earn pair ("30 ரூவா கழி 50 ரூவா வருது") stays one unit
      const pair = parsePairDeal(seg.replace(/§V\d+§/g, " "), Object.assign({}, options, { menu }));
      if (pair && pair.ok) {
        paired = true;
        margin = (margin || 0) + pair.margin;
        const nm = extractName(seg, menu);
        pair.entries.forEach((e) => {
          if (nm.name && !e.customerName) e.customerName = nm.name;
          e.ok = true;
          entries.push(e);
        });
        continue;
      }
      // 3) verbs / name markers split one clause into several entries
      const clauses = splitAtMarkers(seg, menu);
      for (const cl of clauses) {
        const res = parseCommandClause(cl, Object.assign({}, ctxBase, { inheritDir: prevDir }), menu, options);
        res.entries.forEach((e) => {
          if (e.ok) entries.push(e);
          else failed.push(e);
        });
        if (res.dir) prevDir = res.dir;
      }
    }
    const onlyPair = paired && entries.length === 2 && entries.every((e) => e.pairRole);
    return {
      fixes,
      ok: entries.length > 0,
      raw,
      entries,
      failed,
      paired: onlyPair,
      margin: onlyPair ? margin : null,
      needsSheet: entries.length === 0,
      needsCheck: entries.some((e) => e.needsCheck),
      error: entries.length ? undefined : (failed[0] && failed[0].error) || "no-amount",
      first: entries[0] || failed[0] || null
    };
  }

  const VOICE_LANG = { ta: "ta-IN", en: "en-IN", hi: "hi-IN", mr: "mr-IN", gu: "gu-IN", raj: "hi-IN", bho: "hi-IN", awa: "hi-IN", mai: "hi-IN", te: "te-IN", kn: "kn-IN", ml: "ml-IN", bn: "bn-IN" };
  function speechLangFor(lang) {
    return VOICE_LANG[lang] || "ta-IN";
  }

  const SUMMARY_TEXT = {
    ta: { acc: "கணக்கு", inc: "வரவு", exp: "செலவு", prof: "லாபம்", cash: "ரொக்கம்", credit: "கடன்", unpaid: "நிலுவைக் கடன்", top: "அதிகம் விற்றவை", shop: "கடை கணக்கு" },
    en: { acc: "Accounts", inc: "Income", exp: "Expense", prof: "Profit", cash: "Cash", credit: "Credit", unpaid: "Unpaid credit", top: "Top items", shop: "Kadai Tracker" },
    hi: { acc: "हिसाब", inc: "आमदनी", exp: "खर्च", prof: "मुनाफा", cash: "नकद", credit: "उधार", unpaid: "बाकी उधार", top: "सबसे ज़्यादा बिके", shop: "दुकान हिसाब" },
    mr: { acc: "हिशोब", inc: "जमा", exp: "खर्च", prof: "नफा", cash: "रोख", credit: "उधारी", unpaid: "बाकी उधारी", top: "सर्वाधिक विकले", shop: "दुकान हिशोब" },
    gu: { acc: "હિસાબ", inc: "આવક", exp: "ખર્ચ", prof: "નફો", cash: "રોકડ", credit: "ઉધાર", unpaid: "બાકી ઉધાર", top: "સૌથી વધુ વેચાયેલું", shop: "દુકાન હિસાબ" },
    raj: { acc: "हिसाब", inc: "आवक", exp: "खर्चो", prof: "मुनाफो", cash: "रोकड़", credit: "उधार", unpaid: "बाकी उधार", top: "घणा बिक्या", shop: "दुकान हिसाब" },
    te: { acc: "లెక్కలు", inc: "ఆదాయం", exp: "ఖర్చు", prof: "లాభం", cash: "నగదు", credit: "అప్పు", unpaid: "బాకీ అప్పు", top: "ఎక్కువగా అమ్ముడైనవి", shop: "దుకాణం లెక్క" },
    kn: { acc: "ಲೆಕ್ಕ", inc: "ಆದಾಯ", exp: "ಖರ್ಚು", prof: "ಲಾಭ", cash: "ನಗದು", credit: "ಸಾಲ", unpaid: "ಬಾಕಿ ಸಾಲ", top: "ಹೆಚ್ಚು ಮಾರಾಟ", shop: "ಅಂಗಡಿ ಲೆಕ್ಕ" },
    ml: { acc: "കണക്ക്", inc: "വരുമാനം", exp: "ചെലവ്", prof: "ലാഭം", cash: "ക്യാഷ്", credit: "കടം", unpaid: "ബാക്കി കടം", top: "കൂടുതൽ വിറ്റത്", shop: "കട കണക്ക്" },
    bn: { acc: "হিসাব", inc: "আয়", exp: "খরচ", prof: "লাভ", cash: "নগদ", credit: "ধার", unpaid: "বাকি ধার", top: "সবচেয়ে বেশি বিক্রি", shop: "দোকান হিসাব" },
    bho: { acc: "हिसाब", inc: "आमदनी", exp: "खर्च", prof: "मुनाफा", cash: "रोकड़", credit: "उधार", unpaid: "बाकी उधार", top: "सबसे बेसी बिकल", shop: "दुकान हिसाब" },
    awa: { acc: "हिसाब", inc: "आमदनी", exp: "खर्च", prof: "मुनाफा", cash: "नगद", credit: "उधार", unpaid: "बाकी उधार", top: "सबसे ज़्यादा बिका", shop: "दुकान हिसाब" },
    mai: { acc: "हिसाब", inc: "आय", exp: "खर्च", prof: "लाभ", cash: "नगद", credit: "उधार", unpaid: "बाकी उधार", top: "सबसँ बेसी बिकेल", shop: "दोकान हिसाब" }
  };

  /** WhatsApp summary in the chosen language (English line kept under Tamil/Hindi/Marathi). */
  const NAMES_HEAD = { ta: "பெயர் வாரியாக / By name", en: "By name", hi: "नाम से / By name", mr: "नावानुसार / By name", gu: "નામ મુજબ / By name", raj: "नाम सूं / By name", te: "పేరు వారీగా / By name", kn: "ಹೆಸರಿನ ಪ್ರಕಾರ / By name", ml: "പേര് അനുസരിച്ച് / By name", bn: "নাম অনুযায়ী / By name", bho: "नाम से / By name", awa: "नाम से / By name", mai: "नाम सँ / By name" };
  const CREDIT_TAG = { ta: "கடன்", en: "credit", hi: "उधार", mr: "उधारी", gu: "ઉધાર", raj: "उधार", te: "అప్పు", kn: "ಸಾಲ", ml: "കടം", bn: "ধার", bho: "उधार", awa: "उधार", mai: "उधार" };

  /** Lines listing entries saved with a person's name ("👤 Ravi: ₹100 — Tea"). */
  function namedSummaryLines(entries, date, lang) {
    const d = normalizeDate(date);
    const named = (entries || []).filter((e) => e && !e.deleted && e.date === d && String(e.customerName || "").trim());
    if (!named.length) return [];
    const out = ["", NAMES_HEAD[lang] || NAMES_HEAD.en + ":"];
    if (out[1].slice(-1) !== ":") out[1] += ":";
    named.forEach((e) => {
      const sign = e.type === "expense" ? "−" : "";
      const qu = qtyUnitLabel(e, lang === "en" ? null : lang);
      const item = e.item ? " — " + itemLabel(e.item, lang || "ta") + (qu && e.unit && e.unit !== "எண்ணிக்கை" ? " " + qu : "") : "";
      const cr = e.payMode === "credit" && !e.creditPaid ? " (" + (CREDIT_TAG[lang] || CREDIT_TAG.en) + ")" : "";
      out.push("👤 " + String(e.customerName).trim() + ": " + sign + "₹" + Math.abs(Number(e.amount) || 0) + item + cr);
    });
    return out;
  }

  const BOUGHT_HEAD = { ta: "வாங்கியவை / Bought", en: "Bought", hi: "खरीदा / Bought", mr: "खरेदी / Bought" };
  /** Purchases with a quantity: "தக்காளி 20 கிலோ (20 kg) — ₹1000". */
  function boughtSummaryLines(entries, date, lang) {
    const d = normalizeDate(date);
    const list = (entries || []).filter((e) => e && !e.deleted && e.date === d && e.type === "expense" && e.qty != null && e.unit && e.unit !== "எண்ணிக்கை");
    if (!list.length) return [];
    const out = ["", (BOUGHT_HEAD[lang] || BOUGHT_HEAD.en) + ":"];
    list.forEach((e) => {
      const local = qtyUnitLabel(e, lang === "en" ? null : lang);
      const en = qtyUnitLabel(e);
      out.push("• " + itemLabel(e.item, lang || "ta") + " " + local + (local !== en ? " (" + en + ")" : "") + " — ₹" + Math.abs(Number(e.amount) || 0));
    });
    return out;
  }

  function daySummaryTextLang(entries, date, shopName, lang, extra) {
    const gl = extra && extra.galla ? (extra.galla.expected != null ? extra.galla : null) : null;
    if (!lang || lang === "ta") return [daySummaryText(entries, date, shopName)].concat(boughtSummaryLines(entries, date, "ta"), namedSummaryLines(entries, date, "ta"), gallaSummaryLines(gl, "ta")).join("\n");
    const L1 = SUMMARY_TEXT[lang] || SUMMARY_TEXT.en;
    const E = SUMMARY_TEXT.en;
    const both = (k) => (lang === "en" ? E[k] : L1[k] + " / " + E[k]);
    const d = normalizeDate(date);
    const t = computeTotals(entries, d);
    const pay = paymentBreakdown(entries, d);
    const top = topSelling(entries, d, d, 5);
    const lines = [
      shopName || L1.shop,
      both("acc") + " — " + d,
      "",
      both("inc") + ": ₹" + t.income,
      both("exp") + ": ₹" + t.expense,
      both("prof") + ": ₹" + t.profit,
      "",
      both("cash") + ": ₹" + pay.cash,
      "UPI: ₹" + pay.upi,
      both("credit") + ": ₹" + pay.credit,
      both("unpaid") + ": ₹" + pay.unpaidCredit
    ];
    if (top.length) {
      lines.push("", both("top") + ":");
      top.forEach((x, i) => {
        lines.push(i + 1 + ". " + itemLabel(x.item, lang) + " — ₹" + x.amount + (x.qty ? " (" + qtyUnitLabel({ qty: x.qty, unit: x.unit }, lang === "en" ? null : lang) + ")" : ""));
      });
    }
    return lines.concat(boughtSummaryLines(entries, date, lang), namedSummaryLines(entries, date, lang), gallaSummaryLines(gl, lang)).join("\n");
  }


  /* =====================================================================
   * v8: units + per-unit rates, spoken arithmetic, payments to people,
   *     fuzzy item / name matching, best speech alternative.
   * ===================================================================== */

  // ---------- units ----------
  function unitWordList() {
    const out = [];
    UNIT_ALIASES.forEach((row) => row.names.forEach((n) => out.push({ n, unit: row.unit, en: row.en })));
    return out.sort((a, b) => b.n.length - a.n.length);
  }
  /** Unit word at the start of str (after spaces). Latin needs a word end; Tamil/Devanagari may carry a suffix. */
  function unitAtStart(str) {
    const m = String(str || "").match(/^\s*/);
    const rest = String(str || "").slice(m[0].length);
    const low = rest.toLowerCase();
    for (const u of unitWordList()) {
      const n = u.n.toLowerCase();
      if (!low.startsWith(n)) continue;
      if (n.charCodeAt(0) < 128 && /^[a-z]/i.test(rest.slice(n.length))) continue;
      let len = n.length;
      const tail = rest.slice(len).match(/^[\u0B80-\u0BFF\u0900-\u097F]*/)[0];
      if (n.charCodeAt(0) >= 128) len += tail.length;
      return { unit: u.unit, en: u.en, raw: rest.slice(0, len), start: m[0].length, end: m[0].length + len };
    }
    return null;
  }
  /** Unit word ending str (optionally followed by ka/ke/ku/க்கு/का/ला …). */
  function unitAtEnd(str) {
    let s = String(str || "").replace(/\s+$/, "");
    s = s.replace(/\s*(?:₹|rs\.?|रु\.?|ரூ\.?)$/i, "").replace(/\s+$/, "");
    s = s.replace(/(?:^|\s)(?:ka|ke|ki|ku|kku|ukku|ko|का|के|की|को|ला|ची|चा|चे|per|ஒன்னுக்கு|ஒண்ணுக்கு)$/i, "").replace(/\s+$/, "");
    const low = s.toLowerCase();
    for (const u of unitWordList()) {
      const n = u.n.toLowerCase();
      const latin = n.charCodeAt(0) < 128;
      let idx = -1;
      if (latin) {
        if (low.endsWith(n) && !/[a-z]$/i.test(low.slice(0, low.length - n.length))) idx = low.length - n.length;
      } else {
        const re = new RegExp(escapeReg(u.n) + "[\\u0B80-\\u0BFF\\u0900-\\u097F]*$");
        const mm = s.match(re);
        if (mm && !/[\u0B80-\u0BFF\u0900-\u097F]$/.test(s.slice(0, mm.index))) idx = mm.index;
      }
      if (idx !== -1) return { unit: u.unit, en: u.en, start: idx, before: s.slice(0, idx) };
    }
    return null;
  }
  const RATE_PER_RE = /^\s*(?:per|\/|प्रति|प्रती|har|हर|each|a|an|one|ஒரு|ek|एक)\s*/i;

  /**
   * "கிலோ 50 ரூபா", "50 rupay kilo", "₹50 per kg", "kilo ka 50", "किलो 50" → { num, unit }.
   * The number right before a unit word with no currency/per in between is a QUANTITY, not a rate.
   */
  function findUnitRate(s, nums) {
    for (const n of nums) {
      const after = s.slice(n.end);
      const cur = after.match(CMD_CURRENCY_AFTER_RE);
      let rest = cur ? after.slice(cur[0].length) : after;
      const per = rest.match(RATE_PER_RE);
      if (per) rest = rest.slice(per[0].length);
      const u = unitAtStart(rest);
      if (u && (cur || per)) return { num: n, unit: u.unit, en: u.en, how: "after" };
    }
    for (const n of nums) {
      const before = s.slice(0, n.start);
      const u = unitAtEnd(before);
      if (!u) continue;
      // "3 கிலோ 50" = 3 kg for ₹50 (quantity, then total) — not a rate
      const prevNum = extractNumbersInOrder(u.before).pop();
      const gapBefore = prevNum ? u.before.slice(prevNum.end).trim() : null;
      if (prevNum && gapBefore === "" && prevNum.value !== 1) continue;
      if (prevNum && gapBefore === "" && prevNum.value === 1) {
        // "ஒரு கிலோ 50" is a rate only when another quantity + unit is said too
        const others = nums.filter((x) => x !== n && x !== prevNum && x.start !== prevNum.start && unitAtStart(s.slice(x.end)));
        if (!others.length) continue;
      }
      return { num: n, unit: u.unit, en: u.en, how: "before", oneAt: prevNum && gapBefore === "" ? prevNum : null };
    }
    return null;
  }
  function unitEnLabel(unit) {
    const row = UNIT_NAMES[String(unit || "")];
    return row ? row.en : String(unit || "");
  }
  function fmtNum(n) {
    const r = Math.round(Number(n) * 100) / 100;
    return String(r);
  }

  // ---------- arithmetic ----------
  const MATH_OPS = [
    { op: "*", sym: "×", words: ["multiplied by", "multiply by", "multiplied", "multiply", "into", "times", "x", "×", "*", "guna", "gune", "gunaa", "गुणा", "गुणे", "गुणिले", "गुणित", "पट", "பெருக்கல்", "பெருக்கு", "பெருக்கி", "பெருக்கினா", "perukku", "perukkal", "perukki", "perukkuna"] },
    { op: "/", sym: "÷", words: ["divided by", "divide by", "divided", "divide", "by", "/", "÷", "bhaag", "bhag", "bhaga", "भाग", "भागा", "भागिले", "बटा", "bata", "வகுத்தல்", "வகுத்து", "வகுத்தா", "வகு", "vagu", "vaguthu", "vagutha", "vaguththu"] },
    { op: "+", sym: "+", words: ["plus", "+", "கூட்டல்", "கூட்டு", "கூட்டி", "கூட்டினா", "சேர்த்து", "சேர்", "பிளஸ்", "koottu", "kootu", "kootti", "koottal", "ser", "serthu", "jodo", "jod", "jodna", "jor", "जोडो", "जोड", "जोडना", "बेरीज", "अधिक", "adhik", "प्लस", "मिलाओ", "milao"] },
    { op: "-", sym: "−", words: ["minus", "−", "-", "கழித்தல்", "கழிச்சா", "கழித்து", "கழி", "மைனஸ்", "kazhi", "kalichu", "kazhichu", "ghatao", "ghata", "घटाओ", "घटा", "वजा", "उणे", "माइनस", "मायनस"] }
  ];
  function mathOpOf(gap) {
    let g = String(gap || "").trim();
    // currency words around the operator are fine: "50 ரூபா into 3"
    for (let k = 0; k < 2; k++) {
      g = g.replace(CMD_CURRENCY_AFTER_RE, "").trim();
      g = g.replace(/\s*(?:ரூவா|ரூபாய்|ரூபா|rupees?|rupay|rupaye|rs\.?|₹|रुपये|रुपए)$/i, "").trim();
    }
    if (!g) return null;
    const low = g.toLowerCase();
    for (const o of MATH_OPS) {
      for (const w of o.words) {
        if (low === w.toLowerCase()) return o;
        // Tamil verb forms: "கழிச்சுடு", "பெருக்கினா" (prefix of one word)
        if (w.charCodeAt(0) >= 0x0B80 && w.charCodeAt(0) <= 0x0BFF && !/\s/.test(g) && g.startsWith(w) && w.length >= 3) return o;
      }
    }
    return null;
  }
  function evalOps(vals, ops) {
    const v = vals.slice();
    const o = ops.slice();
    for (let i = 0; i < o.length; ) {
      if (o[i].op === "*" || o[i].op === "/") {
        if (o[i].op === "/" && v[i + 1] === 0) return null;
        const r = o[i].op === "*" ? v[i] * v[i + 1] : v[i] / v[i + 1];
        v.splice(i, 2, r);
        o.splice(i, 1);
      } else i += 1;
    }
    let r = v[0];
    for (let i = 0; i < o.length; i++) r = o[i].op === "+" ? r + v[i + 1] : r - v[i + 1];
    return roundMoney(r);
  }

  /**
   * Find spoken arithmetic ("50 into 3", "1000 வகு 4", "200 plus 300") and replace each
   * expression with its result marked as rupees. Returns { text, calcs }.
   * Precedence: × and ÷ before + and −; otherwise left to right.
   */
  function applySpokenMath(text) {
    const s = String(text || "");
    const nums = extractNumbersInOrder(s);
    const calcs = [];
    if (nums.length < 2) return { text: s, calcs };
    const groups = [];
    let cur = null;
    for (let i = 0; i + 1 < nums.length; i++) {
      const a = nums[i];
      const b = nums[i + 1];
      let op = null;
      let bVal = b.value;
      if (/^-/.test(b.raw) && s.slice(a.end, b.start).trim() === "") { op = MATH_OPS[3]; bVal = Math.abs(b.value); }
      else op = mathOpOf(s.slice(a.end, b.start));
      if (!op) { cur = null; continue; }
      if (!cur) { cur = { first: i, nums: [a], vals: [Math.abs(a.value)], ops: [] }; groups.push(cur); }
      cur.nums.push(b);
      cur.vals.push(bVal);
      cur.ops.push(op);
    }
    if (!groups.length) return { text: s, calcs };
    let out = s;
    for (let g = groups.length - 1; g >= 0; g--) {
      const gr = groups[g];
      const result = evalOps(gr.vals, gr.ops);
      if (result == null) continue;
      const start = gr.nums[0].start;
      const end = gr.nums[gr.nums.length - 1].end;
      let expr = fmtNum(gr.vals[0]);
      gr.ops.forEach((o, k) => { expr += " " + o.sym + " " + fmtNum(gr.vals[k + 1]); });
      const curAfter = CMD_CURRENCY_AFTER_RE.test(out.slice(end));
      out = out.slice(0, start) + fmtNum(result) + (curAfter ? "" : " rupees") + out.slice(end);
      calcs.unshift({ expr, result, text: expr + " = ₹" + fmtNum(result), ops: gr.ops.map((o) => o.op), vals: gr.vals.slice(), used: false });
    }
    return { text: out, calcs };
  }

  /** Text left after removing numbers, currency and filler — empty means "math only". */
  function isBareMath(text) {
    let t = String(text || "");
    extractNumbersInOrder(t).slice().reverse().forEach((n) => { t = t.slice(0, n.start) + " " + t.slice(n.end); });
    t = t.replace(/ரூவா|ரூபாய்|ரூபா|rupees?|rupay|rupaye|\brs\b\.?|₹|रुपये|रुपए|=|equals?|evvalavu|எவ்வளவு|எத்தனை|kitna|kitne|कितना|कितने|किती|how much|is|what|ennaa|enna|என்ன|ஆகும்|aagum|hota|hai|होता|है|होते|हैं|झाले|होतात|\?/gi, " ");
    return t.trim() === "";
  }

  // ---------- payments to / from people ----------
  const GIVE_OUT_WORDS = [
    "கொடுத்தேன்", "குடுத்தேன்", "கொடுத்தோம்", "குடுத்தோம்", "கொடுத்துட்டேன்", "குடுத்துட்டேன்", "கொடுத்திட்டேன்", "கொடுத்திருக்கேன்", "குடுத்திருக்கேன்", "கொடுத்தது", "குடுத்தது",
    "koduthen", "kuduthen", "kodutten", "kudutten", "koduthom", "kuduthom", "koduthutten", "kuduthutten", "koduthuten", "kuduthuten", "kodutthen", "kudutthen",
    "paid", "gave", "given", "pay", "paying",
    "diye", "diya", "diyе", "de diya", "de diye", "दिए", "दिया", "दिये", "दे दिया", "दे दिए", "दिले", "दिला", "दिली", "दिलेत", "dile", "dila", "dili", "chukaya", "चुकाया", "bhare", "भरले"
  ];
  // Third-person "he/she gave" (to me) — or verbs that mean "received / got".
  const GIVE_IN_WORDS = [
    "கொடுத்தான்", "குடுத்தான்", "கொடுத்தாங்க", "குடுத்தாங்க", "கொடுத்தார்", "குடுத்தார்", "கொடுத்தா", "குடுத்தா", "கொடுத்தாள்", "குடுத்தாள்", "கொடுத்திருக்கான்", "குடுத்திருக்கான்", "கொடுத்திருக்காங்க", "குடுத்திருக்காங்க", "கொடுத்திருக்கார்",
    "koduthan", "kuduthan", "koduthaan", "kuduthaan", "koduthaanga", "kuduthaanga", "kodutthaan", "koduthar", "kuduthar", "koduthirukkan", "kuduthirukkan", "koduthirukkaan", "kuduthirukkaan",
    "received", "got", "receive", "returned",
    "mila", "mile", "mili", "मिला", "मिले", "मिली", "मिळाले", "मिळाला", "मिळाली", "milale", "milala", "lauta", "लौटाए", "लौटाया", "parat", "परत",
    "வாங்கினேன்", "வாங்குனேன்", "vaanginen", "vaangunen"
  ];
  const WAGE_WORDS_RE = /(சம்பளம்|சம்பளம|கூலி|அட்வான்ஸ்|முன்பணம்|sambalam|samBalam|kooli|cooli|advance|salary|wage|wages|pagaar|pagar|पगार|तनख्वाह|तनखा|tankhwah|tankha|majduri|mazdoori|मजदूरी|वेतन|vetan|उचल|uchal|आगाऊ)/i;
  const ADVANCE_RE = /(அட்வான்ஸ்|முன்பணம்|advance|एडवांस|उचल|uchal|आगाऊ|பெருசா முன்)/i;
  const WORKER_WORDS = ["வேலைக்காரன்", "வேலைக்காரர்", "வேலைக்காரி", "வேலையாள்", "வேலையாளு", "velaikaran", "velaikkaran", "velaikaaran", "worker", "helper", "naukar", "नौकर", "kamgar", "कामगार", "कारीगर", "karigar", "staff", "பையன்", "payyan", "chotu", "छोटू", "कर्मचारी", "karmachari", "naukar", "नोकर"];
  const SELF_DATIVE = new Set(["எனக்கு", "எனக்கும்", "நமக்கு", "நமக்கும்", "உனக்கு", "enakku", "ennaku", "enaku", "namakku", "unakku", "mujhe", "मुझे", "मला", "mala", "hame", "हमें", "me", "mujhko"]);

  function tamilDativeStem(w) {
    const t = String(w || "");
    if (SELF_DATIVE.has(t) || SELF_DATIVE.has(t.toLowerCase())) return "";
    if (/[\u0B80-\u0BFF]/.test(t)) {
      if (/வுக்கு$/.test(t)) return t.replace(/வுக்கு$/, "");
      if (/யுக்கு$/.test(t)) return t.replace(/யுக்கு$/, "");
      if (/ுக்கு$/.test(t)) {
        let st = t.replace(/ுக்கு$/, "்");
        // "பில்லுக்கு" → "பில்" (doubled consonant before the case ending)
        const dbl = st.match(/(.)்\1்$/);
        if (dbl) st = st.slice(0, -2);
        return st;
      }
      if (/க்கு$/.test(t)) return t.replace(/க்கு$/, "");
      if (/கிட்ட$|கிட்டே$|கிட்டயிருந்து$|கிட்டேருந்து$|கிட்டஇருந்து$/.test(t)) return "";
      return "";
    }
    const m = t.match(/^([A-Za-z]{2,}?)(ukku|kku|uku|ku)$/i);
    if (m && m[1].length >= 3) return m[1];
    return "";
  }
  // v16: "இவனுக்கு கொடுத்தேன்" — a pronoun, not a name: save the money, leave the name empty and ask
  const UNCLEAR_PERSON = new Set(["இவன்", "அவன்", "இவர்", "அவர்", "இவள்", "அவள்", "இவங்க", "அவங்க", "இவரு", "அவரு", "ivan", "avan", "ivar", "avar", "ival", "aval", "ivanga", "avanga", "ivaru", "avaru"]);
  const GENERIC_PERSON = new Set(["ஒருத்தன்", "ஒருத்தர்", "ஒருத்தி", "ஒருவர்", "ஒருவன்", "ஆள்", "oruthan", "oruthar", "oruthi", "koi", "कोई", "ekala", "एकाला"]);
  function isPersonWord(w, menu) {
    if (!w) return false;
    if (GENERIC_PERSON.has(w) || GENERIC_PERSON.has(String(w).toLowerCase())) return true;
    if (!nameish(w, menu)) return false;
    if (WAGE_WORDS_RE.test(w) && !WORKER_WORDS.some((x) => w.toLowerCase().startsWith(x.toLowerCase()))) return false;
    if (unitAtStart(w)) return false;
    return true;
  }
  function personLabel(w) {
    return prettyName(String(w || "").replace(/'s$/i, ""));
  }

  /**
   * "ரவிக்கு 2000, முருகனுக்கு 350 கொடுத்தேன்" / "Ravi ko 400 diye" / "रवीला 400 दिले" (paid out → expense)
   * "ரவி எனக்கு 500 கொடுத்தான்" / "Ravi ne 500 diya" / "रवीने 500 दिले" / "500 from Ravi" (received → income)
   * Returns null when the sentence is not about giving money to / getting money from people.
   */
  function parsePayments(text, menu, options) {
    const s = String(text || "");
    const words = cmdWords(s);
    if (!words.length) return null;
    const outHits = findPhraseHits(words, GIVE_OUT_WORDS, "out", true);
    const inHits = findPhraseHits(words, GIVE_IN_WORDS, "in", true).filter((h) => !outHits.some((o) => !(h.end <= o.start || h.start >= o.end)));
    // v17: "சுரேஷுக்கு 500 கொடுக்கணும்" / "I owe Ravi 500" — a payable: nothing is paid today
    const oweHits = findPhraseHits(words, OWE_WORDS, "owe", true).filter((h) => !outHits.some((o) => !(h.end <= o.start || h.start >= o.end)));
    const isOwe = oweHits.length > 0 && !outHits.length && !inHits.length;
    if (!outHits.length && !inHits.length && !oweHits.length) return null;
    // a menu item or a purchase item means this is an ordinary sale / purchase ("tea 50 diye")
    const persons = [];
    const usedWord = new Set();
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const low = w.low;
      const prev = words[i - 1];
      const next = words[i + 1];
      // Tamil / Tanglish dative "ரவிக்கு", "Muruganukku"
      const stem = tamilDativeStem(w.t);
      if (stem && isPersonWord(stem, menu) && !findAllItemHits(w.t, menu).length) {
        persons.push({ i, name: personLabel(stem), dir: "out", start: w.start, end: w.end });
        usedWord.add(i);
        continue;
      }
      // "X எனக்கு" (X gave me) / "X kitta" / "X கிட்ட"
      if (/^(எனக்கு|enakku|ennaku|enaku|நமக்கு|namakku)$/i.test(w.t) && prev && !usedWord.has(i - 1) && isPersonWord(prev.t, menu)) {
        persons.push({ i: i - 1, name: personLabel(prev.t), dir: "in", start: prev.start, end: w.end });
        usedWord.add(i - 1); usedWord.add(i);
        continue;
      }
      if (/^(கிட்ட|கிட்டே|கிட்டயிருந்து|கிட்டேருந்து|kitta|kitte|kittendhu|kittaiyirundhu|kadun|कडून|se|से|from)$/i.test(w.t)) {
        // "from Ravi" (English: name after), others: name before
        if (/^from$/i.test(w.t) && next && isPersonWord(next.t, menu)) {
          persons.push({ i: i + 1, name: personLabel(next.t), dir: "in", start: w.start, end: next.end });
          usedWord.add(i); usedWord.add(i + 1);
          i += 1;
          continue;
        }
        if (prev && !usedWord.has(i - 1) && isPersonWord(prev.t, menu)) {
          persons.push({ i: i - 1, name: personLabel(prev.t), dir: "in", start: prev.start, end: w.end });
          usedWord.add(i - 1); usedWord.add(i);
          continue;
        }
      }
      // Marathi "रवीकडून" / "रवीने"
      if (/[\u0900-\u097F]/.test(w.t) && /(कडून|ने)$/.test(w.t)) {
        const st = w.t.replace(/(कडून|ने)$/, "");
        if (st.replace(/[\u093E-\u094D\u0902\u0903]/g, "").length >= 2 && isPersonWord(st, menu)) {
          persons.push({ i, name: st, dir: "in", start: w.start, end: w.end });
          usedWord.add(i);
          continue;
        }
      }
      // Hindi "Ravi ne" (received) / "Ravi ko" (paid)
      if (/^(ne|ने)$/i.test(w.t) && prev && !usedWord.has(i - 1) && isPersonWord(prev.t, menu)) {
        persons.push({ i: i - 1, name: personLabel(prev.t), dir: "in", start: prev.start, end: w.end });
        usedWord.add(i - 1); usedWord.add(i);
        continue;
      }
      if (/^(ko|को)$/i.test(w.t) && prev && !usedWord.has(i - 1) && isPersonWord(prev.t, menu)) {
        persons.push({ i: i - 1, name: personLabel(prev.t), dir: "out", start: prev.start, end: w.end });
        usedWord.add(i - 1); usedWord.add(i);
        continue;
      }
      // Marathi dative "रवीला"
      if (/[\u0900-\u097F]/.test(w.t) && /ला$/.test(w.t) && !/^(मला|आम्हाला|तुला|त्याला|तिला)$/.test(w.t)) {
        const st = w.t.replace(/ला$/, "");
        if (st.replace(/[\u093E-\u094D\u0902\u0903]/g, "").length >= 2 && isPersonWord(st, menu)) {
          persons.push({ i, name: st, dir: "out", start: w.start, end: w.end });
          usedWord.add(i);
          continue;
        }
      }
      // English "to Ravi", "paid Ravi 400", "gave Ravi 400"
      if (/^to$/i.test(w.t) && next && isPersonWord(next.t, menu)) {
        persons.push({ i: i + 1, name: personLabel(next.t), dir: "out", start: w.start, end: next.end });
        usedWord.add(i); usedWord.add(i + 1);
        i += 1;
        continue;
      }
      if (/^owe$/i.test(w.t) && next && /^[A-Za-z]/.test(next.t) && isPersonWord(next.t, menu) && !/^(to|for|the|you|him|her)$/i.test(next.t)) {
        persons.push({ i: i + 1, name: personLabel(next.t), dir: "out", start: next.start, end: next.end });
        usedWord.add(i + 1);
        i += 1;
        continue;
      }
      if (/^(paid|gave|pay)$/i.test(w.t) && next && /^[A-Za-z]/.test(next.t) && isPersonWord(next.t, menu) && !/^(to|for|the)$/i.test(next.t)) {
        persons.push({ i: i + 1, name: personLabel(next.t), dir: "out", start: next.start, end: next.end });
        usedWord.add(i + 1);
        i += 1;
        continue;
      }
    }
    // Nominative + third-person verb: "ரவி 500 கொடுத்தான்", "Ravi gave 500"
    if (!persons.length && (inHits.length || isOwe)) {
      const verbI = (inHits[0] || oweHits[0]).i;
      for (let i = 0; i < words.length; i++) {
        if (i === verbI || usedWord.has(i)) continue;
        if (!/^[A-Za-z\u0B80-\u0BFF\u0900-\u097F]/.test(words[i].t)) continue;
        if (findPhraseHits([words[i]], GIVE_IN_WORDS.concat(GIVE_OUT_WORDS, OWE_WORDS), "v", true).length) continue;
        if (/^(ரூவா|ரூபா|ரூபாய்)/.test(words[i].t)) continue;
        if (isPersonWord(words[i].t, menu) && !hasNumber(words[i].t) && (/[\u0B80-\u0BFF\u0900-\u097F]/.test(words[i].t) || /^[A-Z]/.test(words[i].t) || words.length <= 4)) {
          if (/^(gave|got|received)$/i.test(words[i].t)) continue;
          persons.push({ i, name: personLabel(words[i].t), dir: "in", start: words[i].start, end: words[i].end });
          break;
        }
      }
    }
    if (!persons.length) return null;
    // A sale item in the sentence ("Ravi ko 2 chai diye") is not a money payment.
    const itemHits = findAllItemHits(s, menu).filter((h) => !persons.some((p) => !(h.end <= p.start || h.start >= p.end)));
    if (itemHits.some((h) => h.row.kind === "sale")) return null;

    // Verb decides the default direction: "கொடுத்தேன்" (I gave) = out, "கொடுத்தான்" (he gave) = in.
    const verbDir = outHits.length ? "out" : "in";
    // Group: each person owns the numbers up to the next person (or before it, for "400 to Ravi").
    let blanked = s;
    persons.slice().sort((a, b) => b.start - a.start).forEach((p) => { blanked = blanked.slice(0, p.start) + " ".repeat(p.end - p.start) + blanked.slice(p.end); });
    outHits.concat(inHits, oweHits).forEach((h) => { blanked = blanked.slice(0, h.start) + " ".repeat(h.end - h.start) + blanked.slice(h.end); });
    const nums = extractNumbersInOrder(blanked);
    if (!nums.length) return null;
    persons.sort((a, b) => a.start - b.start);
    const personFirst = persons[0].start < nums[0].start;
    const groups = persons.map((p) => ({ p, nums: [] }));
    for (const n of nums) {
      let g = null;
      if (personFirst) {
        for (const gr of groups) if (gr.p.start <= n.start) g = gr;
      } else {
        for (const gr of groups) { if (gr.p.start >= n.end) { g = gr; break; } }
        if (!g) g = groups[groups.length - 1];
      }
      if (g) g.nums.push(n);
    }
    // one person, several numbers in Tamil verb-final speech: "ரவிக்கு 2000 முருகனுக்கு 350" handled above
    const calcs = (options && options.calcs) || [];
    const payUpi = CMD_UPI_RE.test(s);
    const entries = [];
    for (let gi = 0; gi < groups.length; gi++) {
      const gr = groups[gi];
      if (!gr.nums.length) continue;
      const segEnd = gi + 1 < groups.length ? groups[gi + 1].p.start : s.length;
      const segText = s.slice(personFirst ? gr.p.start : 0, segEnd);
      const curN = gr.nums.find((n) => CMD_CURRENCY_AFTER_RE.test(blanked.slice(n.end)) || CMD_CURRENCY_BEFORE_RE.test(blanked.slice(0, n.start)));
      const n = curN || gr.nums[gr.nums.length - 1];
      let dir = gr.p.dir;
      if (gr.p.dir === "out" && verbDir === "in" && !outHits.length) dir = "out"; // "X-க்கு கொடுத்திருக்கான்": still paid to X
      const isOut = dir === "out";
      if (isOwe) {
        const amountO = roundMoney(Math.abs(n.value));
        const calcO = calcs.find((c) => !c.used && Math.abs(c.result - amountO) < 1e-9);
        if (calcO) calcO.used = true;
        const unclearO = UNCLEAR_PERSON.has(gr.p.name) || UNCLEAR_PERSON.has(String(gr.p.name).toLowerCase());
        entries.push({
          ok: true, raw: segText.trim(), type: "expense", item: "கொடுக்கணும்", itemEn: "To pay", qty: null, unit: "", unitPrice: null, amount: amountO,
          vehicleNo: "", note: "", payMode: "cash", customerName: unclearO ? "" : gr.p.name, negative: false, direction: "expense", category: "owe", ledgerKind: "owe",
          wageKind: "", staffHint: false, calc: calcO ? calcO.text : "", confidence: unclearO ? "medium" : "high",
          uncertain: unclearO ? { customer: true } : {}, uncertaintyReasons: unclearO ? ["person-unclear"] : [], needsCheck: !!unclearO
        });
        continue;
      }
      const isWorker = WORKER_WORDS.some((x) => gr.p.name.toLowerCase().startsWith(x.toLowerCase()));
      const wage = isOut && (WAGE_WORDS_RE.test(segText) || isWorker);
      const advance = wage && ADVANCE_RE.test(segText);
      const amount = roundMoney(Math.abs(n.value));
      const calc = calcs.find((c) => !c.used && Math.abs(c.result - amount) < 1e-9);
      if (calc) calc.used = true;
      const item = wage ? (advance ? "முன்பணம்" : "கூலி") : isOut ? "கொடுத்தது" : "பெற்றது";
      const unclear = UNCLEAR_PERSON.has(gr.p.name) || UNCLEAR_PERSON.has(String(gr.p.name).toLowerCase());
      entries.push({
        ok: true,
        raw: segText.trim(),
        type: isOut ? "expense" : "income",
        item,
        itemEn: wage ? (advance ? "Advance" : "Wages") : isOut ? "Paid to" : "Received from",
        qty: null,
        unit: "",
        unitPrice: null,
        amount,
        vehicleNo: "",
        note: "",
        payMode: payUpi ? "upi" : "cash",
        customerName: unclear ? "" : gr.p.name,
        negative: false,
        direction: isOut ? "expense" : "income",
        category: wage ? "wage" : isOut ? "paid-to" : "received-from",
        wageKind: wage ? (advance ? "advance" : "daily") : "",
        staffHint: wage || isWorker,
        calc: calc ? calc.text : "",
        confidence: unclear ? "medium" : "high",
        uncertain: unclear ? { customer: true } : {},
        uncertaintyReasons: unclear ? ["person-unclear"] : [],
        needsCheck: !!unclear
      });
      if (unclear) entries[entries.length - 1].note = (String(s).slice(gr.p.start, gr.p.end).trim() || gr.p.name);
    }
    return entries.length ? entries : null;
  }

  /** Does this piece carry a person + money-giving pattern of its own (or a bare "name-க்கு 2000")? */
  function parsePaymentsTouches(seg, menu) {
    const words = cmdWords(seg);
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const stem = tamilDativeStem(w.t);
      if (stem && isPersonWord(stem, menu)) return true;
      if (/^(ko|को|ne|ने|से|kitta|கிட்ட|எனக்கு|enakku|to|from)$/i.test(w.t)) return true;
      if (/[\u0900-\u097F]/.test(w.t) && /(ला|ने|कडून)$/.test(w.t) && !/^(मला)$/.test(w.t)) return true;
    }
    return findPhraseHits(words, GIVE_OUT_WORDS.concat(GIVE_IN_WORDS, OWE_WORDS), "v", true).length > 0 && !findAllItemHits(seg, menu).length;
  }

  // ---------- fuzzy matching (noisy speech) ----------
  function editDistance(a, b, cap) {
    const A = Array.from(a);
    const B = Array.from(b);
    if (Math.abs(A.length - B.length) > cap) return cap + 1;
    let prev = new Array(B.length + 1);
    for (let j = 0; j <= B.length; j++) prev[j] = j;
    for (let i = 1; i <= A.length; i++) {
      const curr = [i];
      let best = i;
      for (let j = 1; j <= B.length; j++) {
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
        if (curr[j] < best) best = curr[j];
      }
      if (best > cap) return cap + 1;
      prev = curr;
    }
    return prev[B.length];
  }
  function fuzzyCap(len) {
    return len >= 8 ? 2 : len >= 4 ? 1 : 0;
  }
  /** Known name closest to `name` (one or two letters off), else "". */
  function matchKnownName(name, known) {
    const n = String(name || "").trim();
    if (!n) return "";
    const low = n.toLowerCase();
    let best = "";
    let bestD = 99;
    for (const k of known || []) {
      const kk = String(k || "").trim();
      if (!kk) continue;
      const kl = kk.toLowerCase();
      if (kl === low) return kk;
      if (nameKey(kk) === nameKey(n)) return kk; // v15: same person in another script / spelling
      const cap = fuzzyCap(Math.min(Array.from(kl).length, Array.from(low).length));
      if (!cap) continue;
      const d = editDistance(low, kl, cap);
      if (d <= cap && d < bestD) { best = kk; bestD = d; }
    }
    return best;
  }
  /**
   * Replace misheard item words with the closest menu / purchase word ("tomatto" → "tomato",
   * "தக்காலி" → "தக்காளி"). Only words that mean nothing else are touched.
   */
  function fuzzyFixItems(text, menu) {
    const catalog = allItemCatalog(menu);
    const vocab = [];
    // v18.1: short Mumbai words (kadak, pav, dal, auto, bijli …) are matched exactly only — fuzzy-fixing would turn "kadan" into "kadak"
    const FUZZY_SKIP = new Set(["kadak", "cutting", "கட்டிங்", "कडक", "कड़क", "कटिंग", "कटींग"]);
    catalog.forEach((row) => { if (!row.strict) row.names.forEach((n) => { if (n && !/\s/.test(n) && Array.from(n).length >= 4 && !FUZZY_SKIP.has(n)) vocab.push(n); }); });
    const words = cmdWords(text);
    let out = text;
    const fixes = [];
    for (let k = words.length - 1; k >= 0; k--) {
      const w = words[k].t;
      const len = Array.from(w).length;
      if (len < 4 || /\d/.test(w)) continue;
      if (findAllItemHits(w, menu).length) continue;
      if (parseTamilNumber(w) != null || isCurrencyWord(w) || isDirectionWord(w)) continue;
      if (LEFTOVER_STOP.has(w.toLowerCase()) || SEPARATOR_WORDS.indexOf(w.toLowerCase()) !== -1 || NAME_MARKERS.indexOf(w.toLowerCase()) !== -1) continue;
      if (unitAtStart(w) || mathOpOf(w)) continue;
      if (findPhraseHits([words[k]], GIVE_OUT_WORDS.concat(GIVE_IN_WORDS), "v", true).length) continue;
      if (/^[A-Z]/.test(w)) continue; // typed capitalised word = a name
      const cap = fuzzyCap(len);
      let best = null;
      let bestD = 99;
      for (const v of vocab) {
        if ((v.charCodeAt(0) < 128) !== (w.charCodeAt(0) < 128)) continue;
        const d = editDistance(w.toLowerCase(), v.toLowerCase(), cap);
        if (d <= cap && d < bestD) { best = v; bestD = d; }
      }
      if (best && bestD > 0) {
        fixes.push({ from: w, to: best });
        out = out.slice(0, words[k].start) + best + out.slice(words[k].end);
      }
    }
    return { text: out, fixes };
  }

  /** Several speech alternatives → index of the one that parses best (ties keep the engine's order). */
  function pickBestAlternative(alts, options) {
    let bestI = 0;
    let bestScore = -Infinity;
    (alts || []).forEach((a, i) => {
      const t = String((a && a.transcript) || a || "").trim();
      if (!t) return;
      const r = parseCommand(t, options);
      let score = 0;
      if (r.ok) score += 10 + r.entries.length * 2 - r.entries.filter((e) => e.needsCheck).length * 2;
      if (r.mathOnly) score += 8;
      // v16: a huge single amount is far more likely a mis-heard number than a real one
      if (r.ok) score -= r.entries.filter((e) => Math.abs(Number(e.amount) || 0) > VOICE_CONFIRM_ABOVE).length * 4;
      score -= (r.failed || []).length * 3;
      if (r.failed && r.failed.some((f) => f.qty != null)) score += 3;
      const conf = a && a.confidence != null ? Number(a.confidence) : 0;
      score += conf * 3 - i * 0.5;
      if (score > bestScore) { bestScore = score; bestI = i; }
    });
    return bestI;
  }

  /** Per-person totals for a day (or all dates when date is null): given out, received. */
  function personTotals(entries, date) {
    const map = new Map();
    for (const e of entries || []) {
      if (!e || e.deleted) continue;
      if (date && e.date !== normalizeDate(date)) continue;
      const name = String(e.customerName || "").trim();
      if (!name) continue;
      const key = nameKey(name);
      if (!map.has(key)) map.set(key, { name, given: 0, received: 0, credit: 0, count: 0 });
      const row = map.get(key);
      noteFirst(row, name, firstOrd(e.date, e.createdAt, e.id));
      row.count += 1;
      const amt = Math.abs(Number(e.amount) || 0);
      if (e.type === "expense") row.given = roundMoney(row.given + amt);
      else if (payModeOf(e) === "credit" && !e.creditPaid) row.credit = roundMoney(row.credit + amt);
      else row.received = roundMoney(row.received + amt);
    }
    return Array.from(map.values()).map(cleanGroup).sort((a, b) => (b.given + b.received + b.credit) - (a.given + a.received + a.credit));
  }

  /** "20 kg" / "20 கிலோ" for list, CSV and summary. */
  function qtyUnitLabel(e, lang) {
    if (!e || e.qty == null || e.qty === "") return "";
    const u = String(e.unit || "");
    if (!u || u === "எண்ணிக்கை") return fmtNum(e.qty);
    return fmtNum(e.qty) + " " + (lang ? unitLabel(u, lang) : unitEnLabel(u));
  }

  // v8: "கொடுத்தேன்" (I gave) is money going out; "கொடுத்தான்" (he gave me) is money coming in.
  ["கொடுத்தேன்", "குடுத்தேன்", "கொடுத்தோம்", "குடுத்தோம்", "கொடுத்துட்டேன்", "குடுத்துட்டேன்", "koduthen", "kuduthen", "kodutten", "kudutten", "koduthom", "kuduthom", "paid"].forEach((w) => CMD_EXPENSE_WORDS.push(w));
  ["கொடுத்தான்", "குடுத்தான்", "கொடுத்தாங்க", "குடுத்தாங்க", "கொடுத்தார்", "koduthan", "kuduthan", "koduthaan", "kuduthaan", "koduthaanga", "kuduthaanga"].forEach((w) => CMD_INCOME_WORDS.push(w));
  ["பில்", "பில்லு", "கரண்ட்", "லைட்", "வீடு", "வீட்டு", "ஸ்கூல்", "பஸ்", "ஆட்டோ", "auto", "bus", "school", "ghar", "rent", "bhaade", "maal", "gaadi"].forEach((w) => NAME_BLOCK.add(w));

  /* =====================================================================
   * v10: owner PIN (salted hash), recipes + automatic stock moves, backup reminder
   * ===================================================================== */

  // ---- Small synchronous SHA-256 (no crypto.subtle needed; works on http/file and in Node tests) ----
  const SHA_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  function utf8Bytes(str) {
    const out = [];
    const s = unescape(encodeURIComponent(String(str)));
    for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }
  function sha256Hex(str) {
    const bytes = utf8Bytes(str);
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < bytes.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = ((bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3]) >>> 0;
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA_K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map((x) => ("00000000" + x.toString(16)).slice(-8)).join("");
  }

  const PIN_ITER = 2000;
  const PIN_FREE_FAILS = 5;
  const PIN_RESET_WAIT_MS = 24 * 3600 * 1000;
  const PIN_SESSION_MS = 3 * 60 * 1000;

  function randomSalt() {
    let hex = "";
    try {
      const c = (typeof globalThis !== "undefined" && globalThis.crypto) || null;
      if (c && c.getRandomValues) {
        const a = new Uint8Array(16);
        c.getRandomValues(a);
        for (let i = 0; i < a.length; i++) hex += ("0" + a[i].toString(16)).slice(-2);
        return hex;
      }
    } catch (e) { /* fall through */ }
    for (let i = 0; i < 32; i++) hex += Math.floor(Math.random() * 16).toString(16);
    return hex;
  }
  function hashSecret(secret, salt, iter) {
    let h = sha256Hex(salt + ":" + secret);
    const n = iter || PIN_ITER;
    for (let i = 1; i < n; i++) h = sha256Hex(h + salt);
    return h;
  }
  function safeEqual(a, b) {
    a = String(a); b = String(b);
    if (a.length !== b.length) return false;
    let d = 0;
    for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
  }
  function normalizePin(p) {
    const s = String(p == null ? "" : p).replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966)).replace(/\s+/g, "");
    return /^\d{4}$/.test(s) ? s : null;
  }
  function normalizeAnswer(a) {
    return String(a == null ? "" : a).normalize("NFC").toLowerCase().replace(/[\s.,'’"`\-_]+/g, "");
  }
  const PIN_QUESTIONS = [
    { id: "mother", ta: "அம்மாவின் பெயர்?", en: "Your mother's first name?", hi: "माँ का नाम?", mr: "आईचे नाव?" },
    { id: "village", ta: "பிறந்த ஊர்?", en: "Your native village / town?", hi: "जन्म का गाँव / शहर?", mr: "जन्मगाव / शहर?" },
    { id: "school", ta: "முதல் பள்ளியின் பெயர்?", en: "Name of your first school?", hi: "पहले स्कूल का नाम?", mr: "पहिल्या शाळेचे नाव?" },
    { id: "year", ta: "பிறந்த வருடம்?", en: "Your birth year?", hi: "जन्म का साल?", mr: "जन्म वर्ष?" }
  ];

  /** Build a PIN record. Only salted hashes are kept — never the PIN or the answer. */
  function createPinRecord(pin, questionId, answer, now) {
    const p = normalizePin(pin);
    if (!p) return { ok: false, errors: ["pin-format"] };
    const a = normalizeAnswer(answer);
    if (a.length < 2) return { ok: false, errors: ["answer-short"] };
    if (!PIN_QUESTIONS.some((q) => q.id === questionId)) return { ok: false, errors: ["question"] };
    const salt = randomSalt();
    const qSalt = randomSalt();
    return {
      ok: true,
      pin: {
        v: 1, iter: PIN_ITER, salt, hash: hashSecret(p, salt, PIN_ITER),
        q: questionId, qSalt, qHash: hashSecret(a, qSalt, PIN_ITER),
        setAt: now || Date.now(), failCount: 0, lockUntil: 0, resetAt: 0
      }
    };
  }
  function pinEnabled(settings) {
    const r = settings && settings.pin;
    return !!(r && r.hash && r.salt);
  }
  function lockWaitMs(rec, now) {
    return Math.max(0, Number((rec && rec.lockUntil) || 0) - (now || Date.now()));
  }
  function registerFail(rec, now) {
    const failCount = Number(rec.failCount || 0) + 1;
    let lockUntil = Number(rec.lockUntil || 0);
    if (failCount % PIN_FREE_FAILS === 0) {
      const round = failCount / PIN_FREE_FAILS;
      lockUntil = (now || Date.now()) + Math.min(15 * 60 * 1000, 30 * 1000 * Math.pow(2, round - 1));
    }
    return { ...rec, failCount, lockUntil };
  }
  /** Check a PIN. Returns the (possibly updated) record so the caller can save the fail counter. */
  function verifyPin(rec, pin, now) {
    now = now || Date.now();
    if (!rec || !rec.hash) return { ok: false, rec, error: "no-pin" };
    const wait = lockWaitMs(rec, now);
    if (wait > 0) return { ok: false, rec, locked: true, waitMs: wait };
    const p = normalizePin(pin);
    if (p && safeEqual(hashSecret(p, rec.salt, rec.iter), rec.hash)) {
      return { ok: true, rec: { ...rec, failCount: 0, lockUntil: 0, resetAt: 0 } };
    }
    const next = registerFail(rec, now);
    const w = lockWaitMs(next, now);
    return { ok: false, rec: next, locked: w > 0, waitMs: w, triesLeft: w > 0 ? 0 : PIN_FREE_FAILS - (next.failCount % PIN_FREE_FAILS) };
  }
  function verifyAnswer(rec, answer, now) {
    now = now || Date.now();
    if (!rec || !rec.qHash) return { ok: false, rec, error: "no-pin" };
    const wait = lockWaitMs(rec, now);
    if (wait > 0) return { ok: false, rec, locked: true, waitMs: wait };
    const a = normalizeAnswer(answer);
    if (a && safeEqual(hashSecret(a, rec.qSalt, rec.iter), rec.qHash)) {
      return { ok: true, rec: { ...rec, failCount: 0, lockUntil: 0, resetAt: 0 } };
    }
    const next = registerFail(rec, now);
    const w = lockWaitMs(next, now);
    return { ok: false, rec: next, locked: w > 0, waitMs: w };
  }
  /** New PIN after a correct recovery answer (keeps the same question + answer). */
  function replacePin(rec, newPin) {
    const p = normalizePin(newPin);
    if (!p || !rec) return { ok: false, errors: ["pin-format"] };
    const salt = randomSalt();
    return { ok: true, pin: { ...rec, salt, hash: hashSecret(p, salt, rec.iter || PIN_ITER), failCount: 0, lockUntil: 0, resetAt: 0, setAt: Date.now() } };
  }
  /** No PIN, no answer: start a 24-hour wait. After it the PIN can be removed — entries and settings stay. */
  function startPinReset(rec, now) {
    now = now || Date.now();
    if (!rec) return { ok: false };
    const resetAt = rec.resetAt && now - rec.resetAt < PIN_RESET_WAIT_MS * 7 ? rec.resetAt : now;
    return { ok: true, rec: { ...rec, resetAt }, readyAt: resetAt + PIN_RESET_WAIT_MS };
  }
  function pinResetStatus(rec, now) {
    now = now || Date.now();
    if (!rec || !rec.resetAt) return { started: false, ready: false, remainingMs: PIN_RESET_WAIT_MS };
    const remaining = Math.max(0, rec.resetAt + PIN_RESET_WAIT_MS - now);
    return { started: true, ready: remaining === 0, remainingMs: remaining };
  }
  function pinSessionValid(unlockedAt, now) {
    return !!unlockedAt && (now || Date.now()) - unlockedAt < PIN_SESSION_MS;
  }
  function isoToLocalDay(iso) {
    const t = Date.parse(iso);
    return Number.isNaN(t) ? "" : todayISO(t);
  }
  /** "Today's own new entry": dated today AND created today. Everything else counts as a past entry. */
  function isTodayOwnEntry(entry, today) {
    if (!entry) return false;
    const t = today || todayISO();
    if (normalizeDate(entry.date) !== t) return false;
    if (!entry.createdAt) return true;
    const created = isoToLocalDay(entry.createdAt);
    return !created || created === t;
  }
  const PIN_ALWAYS = ["settings", "restore", "stock", "recipe", "profit", "margins", "wages", "share-summary", "mark-paid", "merge-people"];
  /** Does this action need the owner PIN right now (before the session check)? */
  function pinRequiredFor(settings, action, ctx) {
    if (!pinEnabled(settings)) return false;
    ctx = ctx || {};
    const today = ctx.today || todayISO();
    if (PIN_ALWAYS.indexOf(action) !== -1) return true;
    if (action === "edit-entry" || action === "delete-entry") return !isTodayOwnEntry(ctx.entry, today);
    if (action === "add-entry") return normalizeDate(ctx.date || today) !== today;
    return false;
  }

  // ---- Recipes and automatic stock moves ----
  const UNIT_FAMILY = {
    "கிலோ": ["mass", 1000], "கிராம்": ["mass", 1],
    "லிட்டர்": ["vol", 1], "மிலி": ["vol", 0.001],
    "எண்ணிக்கை": ["count", 1], "சிலிண்டர்": ["count", 1], "கிளாஸ்": ["count", 1], "டஜன்": ["count", 12],
    "பொட்டலம்": ["pack", 1]
  };
  /** Convert qty between compatible units (kg↔gram, dozen→count). null when they can't be compared. */
  function convertQty(qty, from, to) {
    const n = Number(qty);
    if (Number.isNaN(n)) return null;
    const f = String(from || "").trim();
    const t = String(to || "").trim();
    if (!f || f === t) return n;
    const a = UNIT_FAMILY[f];
    const b = UNIT_FAMILY[t];
    if (!a || !b || a[0] !== b[0]) return null;
    return n * a[1] / b[1];
  }
  const STOCK_ALIASES = {
    maavu: ["மாவு", "maavu", "flour", "batter", "atta", "aata", "आटा", "पीठ", "पिठ"],
    paal: ["பால்", "paal", "milk", "दूध"],
    sugar: ["சக்கரை", "சீனி", "சர்க்கரை", "sugar", "cheeni", "चीनी", "साखर"],
    teapowder: ["டீ தூள்", "tea powder", "chai patti", "चाय पत्ती", "चहा पावडर"],
    oil: ["எண்ணெய்", "oil", "tel", "तेल"],
    gas: ["வாயு சிலிண்டர்", "வாயு", "gas", "gas cylinder", "cylinder", "गैस", "सिलेंडर"]
  };
  function stockItemByName(name, stock) {
    const n = String(name || "").trim().toLowerCase();
    if (!n) return null;
    for (const s of stock || []) {
      const names = [s.nameTa, s.nameEn].concat(STOCK_ALIASES[s.id] || []).map((x) => String(x || "").trim().toLowerCase()).filter(Boolean);
      if (names.indexOf(n) !== -1) return s;
    }
    return null;
  }
  function normalizeRecipeLines(lines) {
    return (Array.isArray(lines) ? lines : []).map((l) => ({ stockId: String((l && l.stockId) || ""), qty: roundQty(Number(l && l.qty)) }))
      .filter((l) => l.stockId && l.qty > 0 && !Number.isNaN(l.qty));
  }
  function normalizeRecipes(recipes) {
    const out = {};
    if (!recipes || typeof recipes !== "object") return out;
    for (const k of Object.keys(recipes)) {
      const r = recipes[k] || {};
      const lines = normalizeRecipeLines(r.lines);
      if (lines.length) out[k] = { since: String(r.since || ""), lines };
    }
    return out;
  }
  /** Save one menu item's recipe. `since` (when it started counting sales) is kept if it already had one. */
  function setRecipe(recipes, menuId, lines, today) {
    const next = normalizeRecipes(recipes);
    const clean = normalizeRecipeLines(lines);
    if (!clean.length) {
      delete next[menuId];
    } else {
      const prev = next[menuId];
      next[menuId] = { since: prev && prev.since ? prev.since : normalizeDate(today || todayISO()), lines: clean };
    }
    return next;
  }
  /** Link old stock moves to the expense that created them (their id equals entry.stockMoveId). */
  function linkLegacyStockMoves(entries, moves) {
    const byMove = new Map();
    for (const e of entries || []) if (e && e.stockMoveId) byMove.set(String(e.stockMoveId), e.id);
    let changed = 0;
    const out = (moves || []).map((m) => {
      if (!m.entryId && byMove.has(String(m.id))) { changed += 1; return { ...m, entryId: byMove.get(String(m.id)), source: m.source || "purchase" }; }
      return m;
    });
    return { moves: out, changed };
  }
  function entryQtyOrOne(e) {
    const q = Number(e.qty);
    return q > 0 && !Number.isNaN(q) ? q : 1;
  }
  /** What stock moves should exist for these entries? Map key → {entryId,itemId,type,qty,date,source} */
  function desiredStockMoves(entries, settings) {
    const want = new Map();
    const stock = settings.stock || [];
    const stockById = new Map(stock.map((s) => [s.id, s]));
    const recipes = normalizeRecipes(settings.recipes);
    const menu = settings.menu || [];
    const since = settings.autoStockSince || "";
    const existingByMove = new Map();
    for (const m of settings.stockMoves || []) existingByMove.set(String(m.id), m);
    for (const e of entries || []) {
      if (!e || e.deleted) continue;
      const date = normalizeDate(e.date);
      if (e.type === "income") {
        if (Number(e.amount) < 0) continue;
        const sold = entryQtyOrOne(e);
        if (Array.isArray(e.comboLines) && e.comboLines.length) {
          for (const cl of e.comboLines) {
            const mi = menu.find((x) => x && x.id === cl.menuId);
            const rec = mi && recipes[mi.id];
            if (!rec || (rec.since && date < rec.since)) continue;
            const cSold = roundQty(sold * (Number(cl.qty) || 1));
            if (!(cSold > 0)) continue;
            for (const line of rec.lines) {
              if (!stockById.has(line.stockId)) continue;
              const key = e.id + "|" + line.stockId + "|out";
              const prev = want.get(key);
              const qty = roundQty(cSold * line.qty);
              want.set(key, { entryId: e.id, itemId: line.stockId, type: "out", qty: prev ? roundQty(prev.qty + qty) : qty, date, source: "sale", note: (mi.nameTa || mi.nameEn || "") + " × " + cSold });
            }
          }
          continue;
        }
        const mi = matchMenuItem(e, menu);
        const rec = mi && recipes[mi.id];
        if (!rec || (rec.since && date < rec.since)) continue;
        for (const line of rec.lines) {
          if (!stockById.has(line.stockId)) continue;
          const key = e.id + "|" + line.stockId + "|out";
          const prev = want.get(key);
          const qty = roundQty(sold * line.qty);
          want.set(key, { entryId: e.id, itemId: line.stockId, type: "out", qty: prev ? roundQty(prev.qty + qty) : qty, date, source: "sale", note: (mi.nameTa || mi.nameEn || "") + " × " + sold });
        }
      } else if (e.type === "expense") {
        if (e.stockMoveId && existingByMove.has(String(e.stockMoveId)) && e.stockItemId && stockById.has(e.stockItemId)) {
          // purchase made on the Stock screen: keep its stock move in step with the expense (never create one)
          const q = Number(e.qty);
          const old = existingByMove.get(String(e.stockMoveId));
          want.set(e.id + "|" + e.stockItemId + "|in", { entryId: e.id, itemId: e.stockItemId, type: "in", qty: q > 0 ? roundQty(q) : old.qty, date, source: "purchase", note: old.note || "" });
          continue;
        }
        if (e.stockMoveId || e.source === "waste" || e.source === "supplier" || e.category === "wage" || e.category === "paid-to" || e.category === "received-from") continue;
        if (!since || date < since) continue;
        const q = Number(e.qty);
        if (!(q > 0)) continue;
        const s = stockItemByName(e.item, stock);
        if (!s) continue;
        const conv = convertQty(q, e.unit, s.unit);
        if (conv == null || !(conv > 0)) continue;
        want.set(e.id + "|" + s.id + "|in", { entryId: e.id, itemId: s.id, type: "in", qty: roundQty(conv), date, source: "purchase", note: e.item || "" });
      }
    }
    return want;
  }
  /**
   * Bring stock counts and the managed stock moves in line with the entries.
   * Safe to call after every change: it adds moves for new sales/purchases, adjusts them when an entry is
   * edited, and reverses them when an entry is deleted. Manual "Use stock" moves are never touched.
   */
  function syncAutoStock(entries, settings) {
    const linked = linkLegacyStockMoves(entries, settings.stockMoves || []);
    let moves = linked.moves.map((m) => ({ ...m }));
    let stock = (settings.stock || []).map((s) => ({ ...s }));
    const changes = [];
    const want = desiredStockMoves(entries, { ...settings, stockMoves: moves });
    const idxById = new Map(stock.map((s, i) => [s.id, i]));
    const apply = (itemId, delta) => {
      const i = idxById.get(itemId);
      if (i == null) return;
      stock[i] = { ...stock[i], qty: roundQty(Number(stock[i].qty) + delta) };
    };
    const seen = new Set();
    const kept = [];
    for (const m of moves) {
      if (!m.entryId) { kept.push(m); continue; }
      const key = m.entryId + "|" + m.itemId + "|" + m.type;
      const w = want.get(key);
      if (!w || seen.has(key)) {
        // entry deleted / no longer matches / duplicate → reverse
        if (idxById.has(m.itemId)) apply(m.itemId, m.type === "out" ? Number(m.qty) : -Number(m.qty));
        changes.push({ entryId: m.entryId, itemId: m.itemId, type: m.type, delta: m.type === "out" ? Number(m.qty) : -Number(m.qty), kind: "reverse" });
        continue;
      }
      seen.add(key);
      let cur = m;
      if (Math.abs(Number(m.qty) - w.qty) > 1e-9) {
        const diff = w.qty - Number(m.qty);
        const delta = m.type === "out" ? -diff : diff;
        apply(m.itemId, delta);
        changes.push({ entryId: m.entryId, itemId: m.itemId, type: m.type, delta, kind: "adjust" });
        cur = { ...cur, qty: w.qty };
      }
      if (cur.date !== w.date) cur = { ...cur, date: w.date };
      kept.push(cur);
    }
    for (const [key, w] of want) {
      if (seen.has(key)) continue;
      const delta = w.type === "out" ? -w.qty : w.qty;
      apply(w.itemId, delta);
      kept.push({ id: newId(), type: w.type, itemId: w.itemId, qty: w.qty, date: w.date, note: w.note || "", entryId: w.entryId, source: w.source, auto: true, createdAt: new Date().toISOString() });
      changes.push({ entryId: w.entryId, itemId: w.itemId, type: w.type, delta, kind: "add" });
    }
    const changed = changes.length > 0 || linked.changed > 0;
    return { stock, stockMoves: kept, changes, changed };
  }
  /** entryId → managed stock moves, for the "🥣 மாவு −0.5 கிலோ" line under a row. */
  function stockEffectsByEntry(moves) {
    const map = new Map();
    for (const m of moves || []) {
      if (!m.entryId) continue;
      if (!map.has(m.entryId)) map.set(m.entryId, []);
      map.get(m.entryId).push(m);
    }
    return map;
  }
  /** Stock items that went below zero because sales used more than was counted in. */
  function negativeStock(stock) {
    return (stock || []).filter((s) => Number(s.qty) < 0);
  }

  // ---- Backup reminder ----
  function backupFileName(today) {
    return "kadai-tracker-backup-" + (today || todayISO()) + ".json";
  }
  /** IST HH:MM string for a timestamp (matches todayISO() timezone). */
  function istHHMM(nowMs) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Calcutta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(new Date(nowMs));
    let h = parts.find((p) => p.type === "hour").value;
    if (h === "24") h = "00";
    const m = parts.find((p) => p.type === "minute").value;
    return h + ":" + m;
  }
  /** Minutes elapsed since the shop's business-day cutoff hour (0..1439). */
  function minutesSinceCutoff(hhmm, cutoffHour) {
    const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm || "").trim());
    if (!m) return -1;
    const h = Number(m[1]), min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return -1;
    const cut = cutoffHour === 0 || cutoffHour === "0" ? 0 : normalizeCutoff(cutoffHour);
    return (h * 60 + min - cut * 60 + 1440) % 1440;
  }
  /** True when daily backup reminder is enabled, entries exist, today has no shared backup/dismiss, and IST time >= set time within the shop day. */
  function isDailyBackupRemindDue(settings, entriesCount, nowMs) {
    const s = settings || {};
    const t = String(s.backupRemindTime || "").trim();
    if (!/^\d{2}:\d{2}$/.test(t)) return false;
    if (!entriesCount) return false;
    const ms = nowMs != null ? nowMs : Date.now();
    const cut = s.dayCutoffHour === 0 || s.dayCutoffHour === "0" ? 0 : (s.dayCutoffHour == null ? getDayCutoff() : normalizeCutoff(s.dayCutoffHour));
    const today = calendarDay(ms - cut * 3600000);
    if (s.lastBackupDate === today) return false;
    if (s.backupRemindDismissedDate === today) return false;
    return minutesSinceCutoff(istHHMM(ms), cut) >= minutesSinceCutoff(t, cut);
  }
  /** v20.2: normalize saved custom offline word fixes (max 60 safe pairs). */
  function normalizeWordFixes(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const row of list) {
      const from = String((row && row.from) || "").trim().slice(0, 32);
      const to = String((row && row.to) || "").trim().slice(0, 32);
      if (!from || !to) continue;
      const k = from.toLowerCase();
      if (k === to.toLowerCase() || seen.has(k)) continue;
      seen.add(k);
      out.push({ from, to });
      if (out.length >= 60) break;
    }
    return out;
  }
  /** Replace exact whitespace/punctuation-delimited tokens (works for Tamil, Devanagari, and English) without mangling numbers or substrings. */
  function applyWordFixes(text, list) {
    const src = String(text || "");
    const fixes = normalizeWordFixes(list);
    if (!src || !fixes.length) return src;
    let out = src;
    const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const phrases = fixes.filter((f) => /\s/.test(f.from)).sort((a, b) => b.from.length - a.from.length);
    for (const f of phrases) {
      const re = new RegExp("(^|[\\s,.;:!?/])" + escRe(f.from) + "(?=$|[\\s,.;:!?/])", "gi");
      out = out.replace(re, (_, pre) => pre + f.to);
    }
    const map = new Map(fixes.filter((f) => !/\s/.test(f.from)).map((f) => [f.from.toLowerCase(), f.to]));
    if (!map.size) return out;
    return out.split(/(\s+|[,.;:!?/]+)/).map((tok) => {
      const hit = map.get(tok.toLowerCase());
      return hit != null ? hit : tok;
    }).join("");
  }
  function buildBackupPayload(settings, entries, now) {
    return {
      app: "kadai-tracker",
      version: 5,
      exportedAt: new Date(now || Date.now()).toISOString(),
      settings,
      entries
    };
  }
  /** Is the daily backup reminder due? Not backed up today, there is data, and not snoozed. */
  function backupReminderDue(settings, entryCount, now) {
    now = now || Date.now();
    if (!(entryCount > 0)) return false;
    const last = settings && settings.lastBackup;
    if (last && isoToLocalDay(last) === todayISO(now)) return false;
    const snooze = settings && settings.backupSnoozeUntil;
    if (snooze && Date.parse(snooze) > now) return false;
    return true;
  }
  function daysSinceBackup(settings, now) {
    const last = settings && settings.lastBackup;
    if (!last) return null;
    const a = Date.parse(isoToLocalDay(last) + "T00:00:00Z");
    const b = Date.parse(todayISO(now || Date.now()) + "T00:00:00Z");
    return Math.max(0, Math.round((b - a) / 86400000));
  }
  /** Fill in the v10 settings fields on an existing settings object (migration). */
  function migrateV10(settings, entries, today) {
    const s = { ...settings };
    const t = today || todayISO();
    s.recipes = normalizeRecipes(s.recipes);
    s.autoStockSince = s.autoStockSince || t;
    s.lastBackup = s.lastBackup || null;
    s.backupSnoozeUntil = s.backupSnoozeUntil || null;
    s.pin = s.pin && s.pin.hash ? s.pin : null;
    const linked = linkLegacyStockMoves(entries, s.stockMoves || []);
    s.stockMoves = linked.moves;
    return s;
  }

  /* =====================================================================
   * v11: audit log, galla (cash box) check, supplier due book, wastage,
   *      rolling 7 / 30 day summary, combo tiles.
   * ===================================================================== */
  const AUDIT_MAX = 500;
  const AUDIT_FIELDS = ["type", "date", "item", "qty", "unit", "unitPrice", "amount", "payMode", "customerName", "note"];
  function auditPick(e) {
    const out = {};
    if (!e) return out;
    for (const k of AUDIT_FIELDS) {
      const v = e[k];
      if (v !== undefined && v !== null && v !== "") out[k] = v;
    }
    return out;
  }
  /** Which user-visible fields differ between two versions of an entry (old → new). */
  function auditDiff(oldE, newE) {
    const a = auditPick(oldE);
    const b = auditPick(newE);
    const o = {};
    const n = {};
    const changed = [];
    for (const k of AUDIT_FIELDS) {
      const x = a[k] === undefined ? "" : a[k];
      const y = b[k] === undefined ? "" : b[k];
      if (String(x) !== String(y)) {
        changed.push(k);
        o[k] = x;
        n[k] = y;
      }
    }
    return { changed, old: o, new: n };
  }
  /** One audit record, or null for an edit that changed nothing. `ctx` = {device, now}. */
  function makeAuditRecord(action, oldE, newE, ctx) {
    ctx = ctx || {};
    const at = new Date(ctx.now || Date.now()).toISOString();
    const base = { id: newId(), at, action, by: String(ctx.device || "").trim() };
    if (action === "edit") {
      const d = auditDiff(oldE, newE);
      if (!d.changed.length) return null;
      return { ...base, entryId: oldE && oldE.id, item: (oldE && oldE.item) || "", date: oldE && oldE.date, type: oldE && oldE.type, changed: d.changed, old: d.old, new: d.new };
    }
    if (action === "delete") {
      return { ...base, entryId: oldE && oldE.id, item: (oldE && oldE.item) || "", date: oldE && oldE.date, type: oldE && oldE.type, changed: [], old: auditPick(oldE), new: null };
    }
    if (action === "restore") {
      return { ...base, entryId: newE && newE.id, item: (newE && newE.item) || "", date: newE && newE.date, type: newE && newE.type, changed: [], old: null, new: auditPick(newE) };
    }
    if (action === "paid") {
      return { ...base, entryId: "", item: String((ctx.name) || ""), date: ctx.date || "", type: "income", changed: [], old: { amount: ctx.amount, count: ctx.count }, new: { creditPaid: true, via: ctx.via || "", remaining: ctx.remaining == null ? null : ctx.remaining } };
    }
    if (action === "unpaid") {
      return { ...base, entryId: "", item: String((ctx.name) || ""), date: ctx.date || "", type: "income", changed: [], old: { amount: ctx.amount, via: ctx.via || "" }, new: null };
    }
    if (action === "archive" || action === "restore-merge" || action === "restore-replace" || action === "merge-people" || action === "unmerge-people") {
      return { ...base, entryId: "", item: "", date: ctx.date || "", type: "", changed: [], old: null, new: { count: ctx.count == null ? null : ctx.count, note: ctx.note || "" } };
    }
    return null;
  }
  function addAudit(log, rec) {
    if (!rec) return Array.isArray(log) ? log : [];
    return [rec].concat(Array.isArray(log) ? log : []).slice(0, AUDIT_MAX);
  }

  // ---- Galla (cash box) ----
  function localDayOf(iso) {
    return iso ? isoToLocalDay(iso) : "";
  }
  /**
   * Expected cash in the box for one day = opening + cash sales + credit repaid in cash today
   *   − cash expenses (staff wages, stock purchases, supplier payments paid in cash included).
   * UPI and credit sales/expenses are NOT cash. Wastage cost entries (nonCash) are not cash going out.
   * A supplier payment counts as cash out only when it is not already an expense entry (no double count).
   */
  function gallaFigures(entries, date, opts) {
    opts = opts || {};
    const d = normalizeDate(date);
    let cashSales = 0;
    let cashExpenses = 0;
    let kadanCash = 0;
    const entryIds = new Set();
    for (const e of entries || []) {
      if (!e || e.deleted) continue;
      entryIds.add(e.id);
      const amt = Number(e.amount);
      if (Number.isNaN(amt)) continue;
      if (e.date === d) {
        if (e.type === "income" && payModeOf(e) === "cash") cashSales += amt;
        else if (e.type === "expense" && payModeOf(e) === "cash" && !e.nonCash) cashExpenses += amt;
      }
      if (!Array.isArray(opts.kadanPay) && e.type === "income" && payModeOf(e) === "credit" && e.creditPaid && amt > 0 && localDayOf(e.creditPaidAt) === d && (e.creditPaidVia || "cash") === "cash") {
        kadanCash += amt; // older callers: one flag per sale
      }
    }
    // v12: old customer kadan received in CASH on this business day is cash in the box — but it is not a sale of today
    // (the sale stays on its own date), and UPI repayments never touch the cash box.
    for (const p of Array.isArray(opts.kadanPay) ? normalizeKadanPay(opts.kadanPay) : []) {
      if (p.method === "cash" && p.date === d) kadanCash += p.amount;
    }
    let supplierCash = 0;
    for (const t of opts.supplierTx || []) {
      if (!t || t.type !== "payment" || t.method !== "cash" || normalizeDate(t.date) !== d) continue;
      if (t.entryId && entryIds.has(t.entryId)) continue; // already counted as an expense entry
      supplierCash += Number(t.amount) || 0;
    }
    const opening = opts.opening == null || opts.opening === "" || Number.isNaN(Number(opts.opening)) ? 0 : Number(opts.opening);
    cashSales = roundMoney(cashSales);
    cashExpenses = roundMoney(cashExpenses);
    kadanCash = roundMoney(kadanCash);
    supplierCash = roundMoney(supplierCash);
    const expected = roundMoney(opening + cashSales + kadanCash - cashExpenses - supplierCash);
    return { date: d, opening: roundMoney(opening), cashSales, kadanCash, cashExpenses, supplierCash, expected };
  }
  function gallaDifference(expected, actual) {
    if (actual == null || actual === "" || Number.isNaN(Number(actual))) return { diff: null, status: "none" };
    const diff = roundMoney(Number(actual) - Number(expected));
    return { diff, status: diff === 0 ? "even" : diff < 0 ? "short" : "extra" };
  }
  function gallaGet(galla, date) {
    const r = (galla && galla[normalizeDate(date)]) || null;
    return r ? { opening: r.opening == null ? null : Number(r.opening), actual: r.actual == null ? null : Number(r.actual) } : { opening: null, actual: null };
  }
  /** Save opening and/or actual for a day; keeps the latest 120 days. */
  function gallaSet(galla, date, patch) {
    const next = { ...(galla || {}) };
    const k = normalizeDate(date);
    const cur = next[k] || {};
    const up = { ...cur };
    if (patch && "opening" in patch) up.opening = patch.opening == null || patch.opening === "" ? null : roundMoney(Number(patch.opening));
    if (patch && "actual" in patch) up.actual = patch.actual == null || patch.actual === "" ? null : roundMoney(Number(patch.actual));
    up.updatedAt = new Date().toISOString();
    next[k] = up;
    const keys = Object.keys(next).sort();
    while (keys.length > 120) delete next[keys.shift()];
    return next;
  }
  const GALLA_TEXT = {
    ta: { title: "கல்லா சரிபார்ப்பு", open: "காலைத் தொடக்கப் பணம்", exp: "இருக்க வேண்டிய ரொக்கம்", act: "உண்மையான ரொக்கம்", short: "குறைவு", extra: "கூடுதல்", even: "சரியாக உள்ளது" },
    en: { title: "Cash box check", open: "Opening cash", exp: "Expected cash", act: "Actual cash", short: "Short", extra: "Extra", even: "Matches" },
    hi: { title: "गल्ला जाँच", open: "सुबह की शुरुआती नकदी", exp: "अपेक्षित नकदी", act: "असली नकदी", short: "कम", extra: "ज़्यादा", even: "सही है" },
    mr: { title: "गल्ला तपासणी", open: "सकाळची सुरुवातीची रोकड", exp: "अपेक्षित रोकड", act: "प्रत्यक्ष रोकड", short: "कमी", extra: "जास्त", even: "बरोबर आहे" }
  };
  /** Lines for the WhatsApp daily summary (empty when no opening / actual was entered). */
  function gallaSummaryLines(g, lang) {
    if (!g || (g.opening == null && g.actual == null)) return [];
    const l = GALLA_TEXT[lang] ? lang : "ta";
    const T1 = GALLA_TEXT[l];
    const E = GALLA_TEXT.en;
    const both = (k) => (l === "en" ? E[k] : T1[k] + " / " + E[k]);
    const lines = ["", both("title") + ":"];
    if (g.opening != null) lines.push(both("open") + ": ₹" + g.opening);
    lines.push(both("exp") + ": ₹" + g.expected);
    if (g.actual != null) {
      lines.push(both("act") + ": ₹" + g.actual);
      const df = gallaDifference(g.expected, g.actual);
      lines.push(df.status === "even" ? "✅ " + both("even") : (df.status === "short" ? "⚠️ " + both("short") : "ℹ️ " + both("extra")) + ": ₹" + Math.abs(df.diff));
    }
    return lines;
  }

  // ---- Rolling 7 / 30 day summary ----
  function rollingSummary(entries, endDate, days) {
    const to = normalizeDate(endDate);
    const n = Math.max(1, Number(days) || 7);
    const from = addDaysISO(to, -(n - 1));
    const t = computeTotalsRange(entries, from, to);
    const perDay = [];
    for (let i = 0; i < n; i++) {
      const d = addDaysISO(from, i);
      const day = computeTotals(entries, d);
      perDay.push({ date: d, income: day.income, expense: day.expense, profit: day.profit });
    }
    let wasteCost = 0;
    for (const e of entries || []) {
      if (!e || e.deleted || e.type !== "expense" || e.source !== "waste") continue;
      if (inRange(e.date, from, to)) wasteCost += Number(e.amount) || 0;
    }
    return {
      from, to, days: n,
      income: t.income, expense: t.expense, profit: t.profit,
      wasteCost: roundMoney(wasteCost),
      top: topSelling(entries, from, to, 5),
      perDay
    };
  }

  // ---- Supplier due book ----
  function normalizeSuppliers(list) {
    const out = [];
    const seen = new Set();
    for (const s of Array.isArray(list) ? list : []) {
      const name = String((s && s.name) || "").trim();
      if (!name) continue;
      const k = plainKey(name);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ id: String((s && s.id) || newId()), name, phone: String((s && s.phone) || "").trim() });
    }
    return out;
  }
  function normalizeSupplierTx(list) {
    const out = [];
    for (const t of Array.isArray(list) ? list : []) {
      if (!t || !t.supplierId) continue;
      const amount = roundMoney(Number(t.amount));
      if (!(amount > 0)) continue;
      out.push({
        id: String(t.id || newId()),
        supplierId: String(t.supplierId),
        type: t.type === "payment" ? "payment" : "bill",
        amount,
        date: normalizeDate(t.date),
        note: String(t.note || "").trim(),
        method: t.type === "payment" ? (t.method === "upi" ? "upi" : t.method === "bank" ? "bank" : "cash") : "",
        entryId: t.entryId ? String(t.entryId) : "",
        createdAt: t.createdAt || new Date().toISOString()
      });
    }
    return out;
  }
  function addSupplier(suppliers, input) {
    const name = String((input && input.name) || "").trim();
    if (!name) return { ok: false, errors: ["name"] };
    const list = normalizeSuppliers(suppliers);
    const dupe = list.find((s) => plainKey(s.name) === plainKey(name));
    if (dupe) return { ok: true, suppliers: list, supplier: dupe, existing: true };
    const supplier = { id: newId(), name, phone: String((input && input.phone) || "").trim() };
    return { ok: true, suppliers: list.concat([supplier]), supplier };
  }
  /** bill = we owe more; payment = we owe less. */
  function addSupplierTx(tx, input) {
    input = input || {};
    const amount = roundMoney(Number(input.amount));
    if (!input.supplierId) return { ok: false, errors: ["supplier"] };
    if (!(amount > 0)) return { ok: false, errors: ["amount"] };
    const type = input.type === "payment" ? "payment" : "bill";
    const rec = normalizeSupplierTx([{ ...input, type, amount, id: input.id || newId() }])[0];
    return { ok: true, tx: normalizeSupplierTx(tx).concat([rec]), rec };
  }
  function removeSupplierTx(tx, id) {
    const list = normalizeSupplierTx(tx);
    const rec = list.find((t) => t.id === id);
    if (!rec) return { ok: false, errors: ["not-found"] };
    return { ok: true, tx: list.filter((t) => t.id !== id), rec };
  }
  function removeSupplier(suppliers, tx, id) {
    const sup = normalizeSuppliers(suppliers).find((s) => s.id === id);
    if (!sup) return { ok: false, errors: ["not-found"] };
    return { ok: true, suppliers: normalizeSuppliers(suppliers).filter((s) => s.id !== id), tx: normalizeSupplierTx(tx).filter((t) => t.supplierId !== id), supplier: sup };
  }
  function supplierBalances(suppliers, tx) {
    const list = normalizeSupplierTx(tx);
    return normalizeSuppliers(suppliers).map((s) => {
      let bills = 0;
      let paid = 0;
      let last = "";
      for (const t of list) {
        if (t.supplierId !== s.id) continue;
        if (t.type === "bill") bills += t.amount; else paid += t.amount;
        if (t.date > last) last = t.date;
      }
      bills = roundMoney(bills);
      paid = roundMoney(paid);
      return { id: s.id, name: s.name, phone: s.phone, bills, paid, balance: roundMoney(bills - paid), last };
    }).sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
  }
  function supplierTotalDue(suppliers, tx) {
    return roundMoney(supplierBalances(suppliers, tx).reduce((s, x) => s + Math.max(0, x.balance), 0));
  }
  /** Expense entry for a supplier payment that the user wants in the books (profit). Bills never create expenses. */
  function supplierPaymentExpense(supplier, rec, noteText) {
    return {
      id: rec.entryId,
      type: "expense",
      date: rec.date,
      item: supplier.name,
      amount: rec.amount,
      payMode: rec.method === "cash" ? "cash" : "upi",
      note: String(noteText || rec.note || "").trim() || "Supplier payment",
      category: "supplier",
      source: "supplier",
      refId: rec.id
    };
  }

  // ---- Wastage + min stock ----
  function setMinAlert(stock, itemId, min) {
    const n = Number(min);
    if (Number.isNaN(n) || n < 0) return { ok: false, errors: ["min"] };
    const items = (stock || []).map((s) => ({ ...s }));
    const idx = items.findIndex((s) => s.id === itemId);
    if (idx === -1) return { ok: false, errors: ["not-found"] };
    items[idx].minAlert = n;
    return { ok: true, stock: items };
  }
  function isLowStock(item, moves) {
    if (!item) return false;
    const tracked = Number(item.qty) !== 0 || (moves || []).some((m) => m.itemId === item.id);
    return tracked && Number(item.qty) <= Number(item.minAlert || 0);
  }
  /** Last known purchase price per base unit (from a stock-in move that had an amount). */
  function estimateUnitCost(moves, itemId) {
    const ins = (moves || []).filter((m) => m.itemId === itemId && m.type === "in" && Number(m.amount) > 0 && Number(m.qty) > 0);
    if (!ins.length) return null;
    ins.sort((a, b) => String(a.createdAt || a.date || "").localeCompare(String(b.createdAt || b.date || "")));
    const m = ins[ins.length - 1];
    return roundMoney(Number(m.amount) / Number(m.qty));
  }
  /**
   * Wastage: stock goes down (even below zero — a count may simply be behind) and, when a cost is given,
   * an expense entry flagged nonCash is returned so profit includes the loss without touching the cash box.
   */
  function wasteStock(stock, moves, input) {
    input = input || {};
    const qty = Number(input.qty);
    if (!(qty > 0) || Number.isNaN(qty)) return { ok: false, errors: ["qty"] };
    const items = (stock || []).map((s) => ({ ...s }));
    const idx = items.findIndex((s) => s.id === input.itemId);
    if (idx === -1) return { ok: false, errors: ["not-found"] };
    items[idx] = { ...items[idx], qty: roundQty(Number(items[idx].qty) - qty) };
    const cost = input.cost == null || input.cost === "" ? 0 : roundMoney(Number(input.cost));
    const move = {
      id: input.moveId || newId(),
      type: "out",
      kind: "waste",
      itemId: items[idx].id,
      qty,
      date: normalizeDate(input.date),
      reason: String(input.reason || "other"),
      note: String(input.note || "").trim(),
      cost: cost > 0 ? cost : 0,
      wasteEntryId: cost > 0 ? (input.entryId || newId()) : "",
      createdAt: new Date().toISOString()
    };
    let expense = null;
    if (cost > 0) {
      expense = {
        id: move.wasteEntryId,
        type: "expense",
        date: move.date,
        item: String(input.label || "Wastage") + " — " + (items[idx].nameTa || items[idx].nameEn),
        qty,
        unit: items[idx].unit,
        amount: cost,
        payMode: "cash",
        note: move.note || move.reason,
        category: "wastage",
        source: "waste",
        nonCash: true,
        refId: move.id
      };
    }
    return { ok: true, stock: items, stockMoves: (moves || []).concat([move]), move, expense, item: items[idx] };
  }
  function wasteMoves(moves) {
    return (moves || []).filter((m) => m && m.kind === "waste").slice().sort((a, b) => String(b.createdAt || b.date).localeCompare(String(a.createdAt || a.date)));
  }
  /** Undo a wastage: stock comes back; the caller removes the linked expense (move.wasteEntryId). */
  function removeWasteMove(stock, moves, moveId) {
    const m = (moves || []).find((x) => x.id === moveId && x.kind === "waste");
    if (!m) return { ok: false, errors: ["not-found"] };
    const items = (stock || []).map((s) => ({ ...s }));
    const idx = items.findIndex((s) => s.id === m.itemId);
    if (idx !== -1) items[idx] = { ...items[idx], qty: roundQty(Number(items[idx].qty) + Number(m.qty)) };
    return { ok: true, stock: items, stockMoves: (moves || []).filter((x) => x.id !== moveId), move: m };
  }

  // ---- Combo tiles ----
  const COMBO_MAX = 3;
  function normalizeCombos(list, menu) {
    const ids = new Set((menu || []).map((m) => m.id));
    const out = [];
    for (const c of Array.isArray(list) ? list : []) {
      if (!c) continue;
      const lines = [];
      for (const l of Array.isArray(c.lines) ? c.lines : []) {
        const q = Math.max(1, Math.round(Number(l && l.qty) || 1));
        if (l && ids.has(l.menuId)) lines.push({ menuId: l.menuId, qty: Math.min(99, q) });
      }
      if (!lines.length) continue;
      const disc = c.discount == null || c.discount === "" || Number.isNaN(Number(c.discount)) ? 0 : Math.max(0, Math.min(99999, roundMoney(Number(c.discount))));
      out.push({ id: String(c.id || newId()), name: String(c.name || "").trim(), lines, discount: disc });
      if (out.length >= COMBO_MAX) break;
    }
    return out;
  }
  function comboTotal(combo, menu) {
    let sum = 0;
    for (const l of (combo && combo.lines) || []) {
      const m = (menu || []).find((x) => x.id === l.menuId);
      if (m) sum += Number(m.price || 0) * l.qty;
    }
    const disc = Math.max(0, Number(combo && combo.discount) || 0);
    return Math.max(0, roundMoney(sum - disc));
  }

  /** Parse common Indian PhonePe / GPay / Paytm / BHIM / Bank credit SMS or notification text (offline).
   *  Rejects outgoing/debit/failed/pending SMS so expenses are never logged as income. */
  function parseUpiSms(text) {
    const s = String(text || "").replace(/\s+/g, " ").trim();
    if (!s) return { ok: false, reason: "empty" };
    const isOutgoingWord = /\b(debited|debit|withdrawn|failed|declined|unsuccessful|pending|reversed|cancelled|canceled)\b/i.test(s)
      || /\bnot\s+(?:received|credited|paid)\b/i.test(s)
      || /\byou\s+(?:have\s+)?(?:paid|sent)\b/i.test(s)
      || /\b(?:paid|sent)\s+from\s+(?:your\s+)?(?:account|a\/?c|bank|wallet)\b/i.test(s);
    const paidByThirdParty = /\bpaid\s+by\s+(?!you\b|me\b)[A-Za-z0-9._\-\u0B80-\u0BFF\u0900-\u097F]+/i.test(s);
    const toMatch = /\b(?:paid|sent)\b[^;]{0,40}\bto\b\s+([A-Za-z0-9./' ]{1,25})/i.exec(s);
    const toIsIncoming = paidByThirdParty || (toMatch ? /^(?:you\b|your\b|me\b|my\b)/i.test(toMatch[1].trim()) : false);
    if (isOutgoingWord || (toMatch && !toIsIncoming)) {
      return { ok: false, reason: "outgoing-or-failed" };
    }
    // Prefer explicit currency-prefixed amounts (₹ / Rs. / INR) so dates or counts like "Credited 2026-12-24" or "Received 2 payments" are never misread.
    const amtM = /(?:₹|rs\.?|inr)\s*[:\-]?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i.exec(s)
      || /(?:credited\s+(?:with|by)?|received|paid)\s*[:\-]?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)(?![\d\-\/]|\s*(?:payments?|txns?|transactions?|items?|orders?|times?|entries?|rupees?\s*off)\b)/i.exec(s);
    if (!amtM) return { ok: false, reason: "no-amount" };
    const cleanNum = amtM[1].replace(/,/g, "");
    const amount = roundMoney(Number(cleanNum));
    if (!amount || !Number.isFinite(amount) || amount <= 0 || amount > 10000000) return { ok: false, reason: "bad-amount" };
    let who = "";
    const whoRe = /(?:from|by)\s+(?:vpa\s+)?([A-Za-z0-9._\-\u0B80-\u0BFF\u0900-\u097F ]{2,42}?)(?:\s+(?:via|on|to|at|ref|upi|utr|txn|using|in\s+your|into|avbl|bal)\b|[.,;]|$)/gi;
    let wm;
    while ((wm = whoRe.exec(s)) !== null) {
      const cand = wm[1].replace(/@[A-Za-z0-9]+$/, "").replace(/[.\-_]+/g, " ").trim();
      if (!cand || /^(?:rs|inr|rupees?|your|you|a\/?c|account|bank|upi|₹)$/i.test(cand)) continue;
      who = cand; break;
    }
    if (!who) {
      const vpaM = /([A-Za-z0-9._\-]+)@[A-Za-z0-9]+/.exec(s);
      if (vpaM) who = vpaM[1].replace(/[.\-_]+/g, " ").trim();
    }
    const timeM = /\b(\d{1,2}:\d{2}(?:\s*[AaPp][Mm])?)\b/.exec(s);
    return { ok: true, amount, who: who.slice(0, 48), time: timeM ? timeM[1].toUpperCase() : "" };
  }

  /** Safely plan rolling up UPI entries older than keepDays (default 30) into 1 rollup income entry per day + tombstones. */
  function planUpiClear30(entries, dailyTotals, todayStr, keepDays) {
    const days = Math.max(1, Number(keepDays) || 30);
    const todayMs = Date.parse((todayStr || todayISO()) + "T00:00:00Z");
    const cutoffMs = todayMs - days * 86400000;
    const cutoffDate = new Date(cutoffMs).toISOString().slice(0, 10);
    const nextDaily = {};
    if (dailyTotals && typeof dailyTotals === "object") {
      for (const k of Object.keys(dailyTotals)) {
        const v = dailyTotals[k];
        if (v && typeof v === "object") nextDaily[k] = { count: Number(v.count) || 0, total: roundMoney(Number(v.total) || 0) };
      }
    }
    const removeIds = [];
    const byDate = {};
    let freedBytes = 0;
    for (const e of entries || []) {
      if (!e || e.deleted || e.type !== "income" || e.isUpiRollup || payModeOf(e) !== "upi") continue;
      const d = String(e.date || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d >= cutoffDate) continue;
      removeIds.push(e.id);
      freedBytes += JSON.stringify(e).length;
      const prev = nextDaily[d] || { count: 0, total: 0 };
      nextDaily[d] = { count: prev.count + 1, total: roundMoney(prev.total + (Number(e.amount) || 0)) };
      if (!byDate[d]) byDate[d] = { count: 0, total: 0 };
      byDate[d].count += 1;
      byDate[d].total = roundMoney(byDate[d].total + (Number(e.amount) || 0));
    }
    return { cutoffDate, removeIds, olderCount: removeIds.length, nextDailyTotals: nextDaily, byDate, freedBytes };
  }

  /** Fill in the v11 settings fields (migration). Never touches entries. */
  function migrateV11(settings) {
    const s = { ...settings };
    s.auditLog = Array.isArray(s.auditLog) ? s.auditLog.slice(0, AUDIT_MAX) : [];
    s.deviceName = String(s.deviceName || "").trim().slice(0, 40);
    s.galla = s.galla && typeof s.galla === "object" && !Array.isArray(s.galla) ? s.galla : {};
    s.suppliers = normalizeSuppliers(s.suppliers);
    s.supplierTx = normalizeSupplierTx(s.supplierTx);
    s.combos = normalizeCombos(s.combos, s.menu);
    return s;
  }

  /* =====================================================================
   * v12: business-day cutoff, partial customer-kadan payments (cash / UPI) with history,
   *      storage meter + compaction + archive, merge-restore.
   * ===================================================================== */
  // ---- Business day ----
  /** {biz, cal, shifted}: shifted = it is after midnight but still the previous business day. */
  function businessDayInfo(now) {
    const t = now ? new Date(now).getTime() : Date.now();
    const biz = todayISO(t);
    const cal = calendarDay(t);
    return { biz, cal, shifted: biz !== cal, cutoff: DAY_CUTOFF };
  }
  function addDaysTo(iso, n) {
    return addDaysISO(iso, n);
  }

  // ---- Customer kadan: partial payments ----
  const PAY_METHODS = ["cash", "upi"];
  function normalizeKadanPay(list) {
    const out = [];
    for (const p of Array.isArray(list) ? list : []) {
      if (!p || !String(p.name || "").trim()) continue;
      const amount = roundMoney(Number(p.amount));
      if (!(amount > 0)) continue;
      const at = p.at && !Number.isNaN(Date.parse(p.at)) ? new Date(p.at).toISOString() : new Date().toISOString();
      out.push({
        id: String(p.id || newId()),
        name: String(p.name).trim(),
        amount,
        method: p.method === "upi" ? "upi" : "cash",
        date: p.date ? normalizeDate(p.date) : isoToLocalDay(at),
        at,
        note: String(p.note || "").trim(),
        migrated: !!p.migrated
      });
    }
    return out;
  }
  function creditEntriesOf(entries) {
    const out = [];
    for (const e of entries || []) {
      if (!e || e.deleted || e.type !== "income" || payModeOf(e) !== "credit") continue;
      const amt = Number(e.amount);
      if (Number.isNaN(amt) || amt <= 0) continue;
      out.push(e);
    }
    return out;
  }
  function entryOrder(a, b) {
    return String(a.date).localeCompare(String(b.date)) || String(a.createdAt || "").localeCompare(String(b.createdAt || "")) || String(a.id).localeCompare(String(b.id));
  }
  /**
   * Customer kadan balances. With a payments list (v12): owed = all credit sales − all payments (never below 0).
   * Without it (older callers): the old "creditPaid flag" book.
   */
  function kadanBalances(entries, payments) {
    const pays = normalizeKadanPay(payments);
    const groups = new Map();
    for (const e of creditEntriesOf(entries)) {
      const display = String(e.customerName || "").trim() || "—";
      const key = nameKey(display) || "—";
      if (!groups.has(key)) groups.set(key, { key, name: display, credited: 0, paid: 0, owed: 0, count: 0, entries: [], payments: [] });
      const g = groups.get(key);
      noteFirst(g, display, firstOrd(e.date, e.createdAt, e.id));
      g.credited = roundMoney(g.credited + Number(e.amount));
      g.entries.push({ ...e });
    }
    for (const p of pays) {
      const key = nameKey(p.name);
      if (!groups.has(key)) groups.set(key, { key, name: p.name, credited: 0, paid: 0, owed: 0, count: 0, entries: [], payments: [] });
      const g = groups.get(key);
      noteFirst(g, p.name, firstOrd(p.date, p.at, p.id));
      g.paid = roundMoney(g.paid + p.amount);
      g.payments.push(p);
    }
    const out = [];
    for (const g of groups.values()) {
      g.entries.sort(entryOrder);
      g.payments.sort((a, b) => String(b.at).localeCompare(String(a.at)));
      g.owed = Math.max(0, roundMoney(g.credited - g.paid));
      // entries not fully covered (oldest are covered first)
      let pool = g.paid;
      const open = [];
      for (const e of g.entries) {
        const a = Number(e.amount);
        if (pool + 0.005 >= a) pool = roundMoney(pool - a); else open.push(e);
      }
      g.openEntries = open;
      g.count = open.length;
      cleanGroup(g);
      out.push(g);
    }
    return out;
  }
  function kadanBookV12(entries, payments) {
    return kadanBalances(entries, payments).filter((g) => g.owed > 0.004)
      .map((g) => ({ name: g.name, names: g.names, owed: g.owed, count: g.count, entries: g.openEntries, credited: g.credited, paid: g.paid, payments: g.payments, key: g.key }))
      .sort((a, b) => b.owed - a.owed || a.name.localeCompare(b.name));
  }
  /**
   * Record a payment from a customer. Amount is capped to what they owe (errors "over" when more).
   * input: {name, amount, method: cash|upi, date?, note?, now?}
   */
  function addKadanPayment(entries, payments, input) {
    input = input || {};
    const name = String(input.name || "").trim();
    const amount = roundMoney(Number(input.amount));
    if (!name) return { ok: false, errors: ["name"] };
    if (!(amount > 0)) return { ok: false, errors: ["amount"] };
    const g = kadanBalances(entries, payments).find((x) => x.key === nameKey(name));
    const owed = g ? g.owed : 0;
    if (amount > owed + 0.004) return { ok: false, errors: ["over"], owed };
    const at = new Date(input.now || Date.now()).toISOString();
    const rec = {
      id: newId(), name: g ? g.name : name, amount, method: input.method === "upi" ? "upi" : "cash",
      date: input.date ? normalizeDate(input.date) : todayISO(Date.parse(at)), at, note: String(input.note || "").trim()
    };
    const list = normalizeKadanPay(payments).concat([rec]);
    return { ok: true, rec, payments: list, remaining: roundMoney(owed - amount) };
  }
  function removeKadanPayment(payments, id) {
    const list = normalizeKadanPay(payments);
    const rec = list.find((p) => p.id === id);
    if (!rec) return { ok: false, errors: ["not-found"] };
    return { ok: true, rec, payments: list.filter((p) => p.id !== id) };
  }
  /** Move a payment to another business day (the "Yesterday" tag for a late-night payment). */
  function setKadanPaymentDate(payments, id, date) {
    let found = false;
    const list = normalizeKadanPay(payments).map((p) => { if (p.id === id) { found = true; return { ...p, date: normalizeDate(date) }; } return p; });
    return found ? { ok: true, payments: list } : { ok: false, errors: ["not-found"] };
  }
  /**
   * Keep each credit entry's creditPaid flag in step with the payments (oldest sale is settled first).
   * Idempotent; only touches entries whose flag really changes.
   */
  function syncCreditFlags(entries, payments) {
    const pays = normalizeKadanPay(payments);
    const byKey = new Map();
    for (const p of pays) {
      const k = nameKey(p.name);
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(p);
    }
    const want = new Map(); // entry id -> {paid, at, via}
    const groups = new Map();
    for (const e of creditEntriesOf(entries)) {
      const k = nameKey(String(e.customerName || "").trim() || "—") || "—";
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(e);
    }
    for (const [k, list] of groups) {
      list.sort(entryOrder);
      const ps = (byKey.get(k) || []).slice().sort((a, b) => String(a.at).localeCompare(String(b.at)));
      let pi = 0;
      let left = ps.length ? ps[0].amount : 0;
      let lastAt = null;
      let lastVia = "cash";
      for (const e of list) {
        let need = Number(e.amount);
        let coveredAt = null;
        let via = "cash";
        while (need > 0.004 && pi < ps.length) {
          const take = Math.min(need, left);
          need = roundMoney(need - take);
          left = roundMoney(left - take);
          coveredAt = ps[pi].at;
          via = ps[pi].method;
          if (left <= 0.004) { pi += 1; left = pi < ps.length ? ps[pi].amount : 0; }
        }
        if (need <= 0.004) want.set(e.id, { paid: true, at: coveredAt || lastAt, via: coveredAt ? via : lastVia });
        else want.set(e.id, { paid: false });
        if (coveredAt) { lastAt = coveredAt; lastVia = via; }
      }
    }
    let changed = false;
    const out = (entries || []).map((e) => {
      const w = e && want.get(e.id);
      if (!w) return e;
      if (w.paid && e.creditPaid) return e;
      if (!w.paid && !e.creditPaid) return e;
      changed = true;
      const now = new Date().toISOString();
      return w.paid
        ? { ...e, creditPaid: true, creditPaidAt: w.at || now, creditPaidVia: w.via || "cash", updatedAt: now }
        : { ...e, creditPaid: false, creditPaidAt: null, creditPaidVia: undefined, updatedAt: now };
    });
    return { entries: changed ? out : entries, changed };
  }
  /** One-time: turn the old "paid" flags into payment records (same amounts, same cash/UPI, same moment). */
  function migrateKadanPay(settings, entries) {
    const s = { ...settings };
    if (Array.isArray(s.kadanPay)) { s.kadanPay = normalizeKadanPay(s.kadanPay); return s; }
    const groups = new Map();
    for (const e of creditEntriesOf(entries)) {
      if (!e.creditPaid) continue;
      const at = e.creditPaidAt && !Number.isNaN(Date.parse(e.creditPaidAt)) ? new Date(e.creditPaidAt).toISOString() : (e.updatedAt || e.createdAt || (normalizeDate(e.date) + "T12:00:00.000Z"));
      const via = e.creditPaidVia === "upi" ? "upi" : "cash";
      const display = String(e.customerName || "").trim() || "—";
      const gk = nameKey(display) + "|" + at + "|" + via;
      if (!groups.has(gk)) groups.set(gk, { name: display, amount: 0, method: via, at, migrated: true });
      groups.get(gk).amount = roundMoney(groups.get(gk).amount + Number(e.amount));
    }
    s.kadanPay = normalizeKadanPay(Array.from(groups.values()).map((g, i) => ({ ...g, id: "mig-" + i + "-" + newId().slice(-4) })));
    return s;
  }

  /* =====================================================================
   * v17: people ledger (GPay style), 2-way kadan (they owe me / I owe them), due-date reminders
   *
   * One signed balance per person (positive = they owe me, negative = I owe them):
   *   + credit sale (kadan)            + money I gave (கொடுத்தது, category "paid-to")
   *   − payment they made (kadan pay)  − money I got from them (பெற்றது, "received-from")
   *   − "I have to give" record (settings.owes — nothing paid yet)
   * Nothing here changes today's income / expense: it only READS the entries and the two small lists
   * settings.owes and settings.reminders (plus settings.peoplePhones for the optional WhatsApp number).
   * ===================================================================== */
  function normalizeOwes(list) {
    const out = [];
    for (const o of Array.isArray(list) ? list : []) {
      if (!o || !String(o.name || "").trim()) continue;
      const amount = roundMoney(Number(o.amount));
      if (!(amount > 0)) continue;
      const at = o.at && !Number.isNaN(Date.parse(o.at)) ? new Date(o.at).toISOString() : new Date().toISOString();
      out.push({ id: String(o.id || newId()), name: String(o.name).trim(), amount, date: o.date ? normalizeDate(o.date) : isoToLocalDay(at), at, note: String(o.note || "").trim().slice(0, 200) });
    }
    return out;
  }
  function addOwe(owes, input) {
    input = input || {};
    const name = String(input.name || "").trim();
    const amount = roundMoney(Number(input.amount));
    if (!name) return { ok: false, errors: ["name"] };
    if (!(amount > 0)) return { ok: false, errors: ["amount"] };
    const at = new Date(input.now || Date.now()).toISOString();
    const rec = { id: newId(), name, amount, date: input.date ? normalizeDate(input.date) : todayISO(Date.parse(at)), at, note: String(input.note || "").trim().slice(0, 200) };
    return { ok: true, rec, owes: normalizeOwes(owes).concat([rec]) };
  }
  function removeOwe(owes, id) {
    const list = normalizeOwes(owes);
    const rec = list.find((o) => o.id === id);
    return rec ? { ok: true, rec, owes: list.filter((o) => o.id !== id) } : { ok: false, errors: ["not-found"] };
  }
  /** An entry that is a person-to-person money movement (not a sale, wage or ordinary expense). */
  function personMoveKind(e) {
    if (!e || e.deleted || !String(e.customerName || "").trim()) return "";
    const amt = Number(e.amount);
    if (Number.isNaN(amt) || amt <= 0) return "";
    if (e.staffId || e.category === "wage") return "";
    if (e.type === "income" && payModeOf(e) === "credit") return "credit";
    if (e.type === "expense" && e.category === "paid-to") return "paid-to";
    if (e.type === "income" && e.category === "received-from") return "received-from";
    // v18: a named expense bought on credit ("தக்காளி 500 ரமேஷ் கடன்") is money I owe that person
    if (e.type === "expense" && payModeOf(e) === "credit") return "owe-exp";
    return "";
  }
  function localTimeHM(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  /**
   * Every money movement with a person, newest first: {id, ref, kind, key, name, effect (+ they owe me more / − less), amount,
   * dir ("gave" red − | "got" green +), date, at, time, mode ("cash"|"upi"|"credit"|"owe"), note}.
   */
  function personTimeline(entries, settings) {
    const st = settings || {};
    const out = [];
    for (const e of entries || []) {
      const kind = personMoveKind(e);
      if (!kind) continue;
      const name = String(e.customerName).trim();
      const amount = roundMoney(Number(e.amount));
      const at = e.createdAt && !Number.isNaN(Date.parse(e.createdAt)) ? new Date(e.createdAt).toISOString() : (normalizeDate(e.date) + "T12:00:00.000Z");
      const oweExp = kind === "owe-exp";
      const gave = kind !== "received-from" && !oweExp;
      const noteBits = [];
      if (e.item && (kind === "credit" || oweExp) && !/^(வரவு|செலவு|Income|Expense)$/.test(String(e.item))) noteBits.push(itemLabel(e.item, "ta"));
      if (e.note) noteBits.push(String(e.note));
      out.push({
        id: "e:" + e.id, ref: e.id, kind, key: nameKey(name), name, effect: gave ? amount : -amount, amount, dir: oweExp ? "owe" : gave ? "gave" : "got",
        date: normalizeDate(e.date), at, time: localTimeHM(at), mode: kind === "credit" ? "credit" : oweExp ? "owe" : payModeOf(e) === "upi" ? "upi" : "cash",
        note: noteBits.join(" · ").slice(0, 120)
      });
    }
    for (const p of normalizeKadanPay(st.kadanPay)) {
      out.push({
        id: "p:" + p.id, ref: p.id, kind: "kadan-pay", key: nameKey(p.name), name: p.name, effect: -p.amount, amount: p.amount, dir: "got",
        date: p.date, at: p.at, time: localTimeHM(p.at), mode: p.method === "upi" ? "upi" : "cash", note: p.note || ""
      });
    }
    for (const o of normalizeOwes(st.owes)) {
      out.push({
        id: "o:" + o.id, ref: o.id, kind: "owe", key: nameKey(o.name), name: o.name, effect: -o.amount, amount: o.amount, dir: "owe",
        date: o.date, at: o.at, time: localTimeHM(o.at), mode: "owe", note: o.note || ""
      });
    }
    out.sort((a, b) => String(b.at).localeCompare(String(a.at)) || String(b.id).localeCompare(String(a.id)));
    return out;
  }
  /** One row per person: {key, name, bal (+ they owe me / − I owe them), owedToMe, iOwe, count, lastAt, txs}. */
  function personBalances(entries, settings) {
    const groups = new Map();
    for (const t of personTimeline(entries, settings)) {
      const key = t.key || "—";
      if (!groups.has(key)) groups.set(key, { key, name: t.name, bal: 0, count: 0, lastAt: "", txs: [], _ord: "" });
      const g = groups.get(key);
      noteFirst(g, t.name, firstOrd(t.date, t.at, t.id));
      g.bal = roundMoney(g.bal + t.effect);
      g.count += 1;
      if (t.at > g.lastAt) g.lastAt = t.at;
      g.txs.push(t);
    }
    const out = [];
    for (const g of groups.values()) {
      g.owedToMe = g.bal > 0.004 ? g.bal : 0;
      g.iOwe = g.bal < -0.004 ? roundMoney(-g.bal) : 0;
      g.settled = g.owedToMe === 0 && g.iOwe === 0;
      cleanGroup(g);
      out.push(g);
    }
    out.sort((a, b) => Math.abs(b.bal) - Math.abs(a.bal) || String(b.lastAt).localeCompare(String(a.lastAt)) || a.name.localeCompare(b.name));
    return out;
  }
  /** Totals for the two-way header and the All / They owe me / I owe them pills. */
  function twoWayTotals(people) {
    let receivable = 0, payable = 0, nRec = 0, nPay = 0;
    for (const p of people || []) {
      if (p.owedToMe > 0) { receivable = roundMoney(receivable + p.owedToMe); nRec += 1; }
      if (p.iOwe > 0) { payable = roundMoney(payable + p.iOwe); nPay += 1; }
    }
    return { receivable, payable, net: roundMoney(receivable - payable), receivableCount: nRec, payableCount: nPay, all: (people || []).length };
  }
  function filterPeople(people, filter) {
    if (filter === "owe-me") return (people || []).filter((p) => p.owedToMe > 0);
    if (filter === "i-owe") return (people || []).filter((p) => p.iOwe > 0);
    return people || [];
  }
  function personLedger(entries, settings, name) {
    const key = nameKey(name);
    return personBalances(entries, settings).find((p) => p.key === key) || { key, name: String(name || "").trim(), bal: 0, owedToMe: 0, iOwe: 0, settled: true, count: 0, lastAt: "", txs: [] };
  }
  // ---- reminders (due dates) ----
  function normalizeReminders(list) {
    const out = [];
    for (const r of Array.isArray(list) ? list : []) {
      if (!r || !String(r.name || "").trim()) continue;
      const due = /^\d{4}-\d{2}-\d{2}$/.test(String(r.due || "")) ? String(r.due) : "";
      if (!due) continue;
      const createdAt = r.createdAt && !Number.isNaN(Date.parse(r.createdAt)) ? new Date(r.createdAt).toISOString() : new Date().toISOString();
      out.push({
        id: String(r.id || newId()), name: String(r.name).trim(), due, note: String(r.note || "").trim().slice(0, 120), createdAt,
        doneAt: r.doneAt && !Number.isNaN(Date.parse(r.doneAt)) ? new Date(r.doneAt).toISOString() : ""
      });
    }
    return out;
  }
  /** Spoken / button date: "today" | "tomorrow" | "day2" | "YYYY-MM-DD" → ISO date (null when not understood). */
  function resolveDue(spec, today) {
    const t = today || todayISO();
    if (spec === "today") return t;
    if (spec === "tomorrow") return addDaysISO(t, 1);
    if (spec === "day2") return addDaysISO(t, 2);
    return /^\d{4}-\d{2}-\d{2}$/.test(String(spec || "")) ? String(spec) : null;
  }
  function addReminder(reminders, input) {
    input = input || {};
    const name = String(input.name || "").trim();
    const due = resolveDue(input.due, input.today);
    if (!name) return { ok: false, errors: ["name"] };
    if (!due) return { ok: false, errors: ["due"] };
    const rec = { id: newId(), name, due, note: String(input.note || "").trim().slice(0, 120), createdAt: new Date(input.now || Date.now()).toISOString(), doneAt: "" };
    // one open reminder per person: a new date replaces the old open one
    const key = nameKey(name);
    const list = normalizeReminders(reminders).filter((r) => r.doneAt || nameKey(r.name) !== key).concat([rec]);
    return { ok: true, rec, reminders: list };
  }
  function markReminderDone(reminders, id, now) {
    let found = null;
    const list = normalizeReminders(reminders).map((r) => { if (r.id === id) { found = { ...r, doneAt: new Date(now || Date.now()).toISOString() }; return found; } return r; });
    return found ? { ok: true, rec: found, reminders: list } : { ok: false, errors: ["not-found"] };
  }
  function removeReminder(reminders, id) {
    const list = normalizeReminders(reminders);
    return list.some((r) => r.id === id) ? { ok: true, reminders: list.filter((r) => r.id !== id) } : { ok: false, errors: ["not-found"] };
  }
  function daysBetweenISO(a, b) {
    const pa = String(a).split("-").map(Number), pb = String(b).split("-").map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  /**
   * Open reminders that are due today or overdue, most overdue first. With "people" (personBalances) each row also carries
   * the person's balance now (dir "receive" | "pay"); a person who is settled (balance 0) has nothing left to remind.
   */
  function dueReminders(reminders, today, people) {
    const t = today || todayISO();
    const byKey = new Map((people || []).map((p) => [p.key, p]));
    const out = [];
    for (const r of normalizeReminders(reminders)) {
      if (r.doneAt || r.due > t) continue;
      const p = people ? byKey.get(nameKey(r.name)) : null;
      if (people && (!p || p.settled)) continue;
      const bal = p ? p.bal : 0;
      out.push({ ...r, key: nameKey(r.name), bal, amount: Math.abs(bal), dir: bal < 0 ? "pay" : "receive", overdueDays: daysBetweenISO(r.due, t), status: r.due === t ? "today" : "overdue" });
    }
    out.sort((a, b) => b.overdueDays - a.overdueDays || a.name.localeCompare(b.name));
    return out;
  }
  function openReminderFor(reminders, name) {
    const key = nameKey(name);
    return normalizeReminders(reminders).find((r) => !r.doneAt && nameKey(r.name) === key) || null;
  }
  // ---- WhatsApp reminder text (1 tap → wa.me) ----
  function reminderMessage(lang, o) {
    o = o || {};
    const name = String(o.name || "").trim();
    const shop = String(o.shop || "").trim();
    const amt = "₹" + Number(Math.abs(o.amount || 0)).toLocaleString("en-IN");
    const pay = o.dir === "pay";
    const due = o.due && /^\d{4}-\d{2}-\d{2}$/.test(o.due) ? o.due.split("-").reverse().join("-") : "";
    const M = {
      ta: pay ? "வணக்கம் " + name + " 🙏\nநான் உங்களுக்கு " + amt + " தர வேண்டும். சீக்கிரம் தந்து விடுகிறேன்." + (due ? "\nதேதி: " + due : "") + "\nநன்றி!" + (shop ? " — " + shop : "")
        : "வணக்கம் " + name + " 🙏\n" + (shop ? shop + " கடையில் " : "") + "உங்கள் பாக்கி " + amt + " உள்ளது." + (due ? "\nதேதி: " + due : "") + "\nநேரம் கிடைக்கும்போது தயவுசெய்து தரவும். நன்றி!",
      en: pay ? "Hello " + name + " 🙏\nI owe you " + amt + ". I will pay you soon." + (due ? "\nDue: " + due : "") + "\nThank you!" + (shop ? " — " + shop : "")
        : "Hello " + name + " 🙏\nA gentle reminder: " + amt + " is pending" + (shop ? " at " + shop : "") + "." + (due ? "\nDue: " + due : "") + "\nPlease pay when convenient. Thank you!",
      hi: pay ? "नमस्ते " + name + " 🙏\nमुझे आपको " + amt + " देने हैं। जल्दी दे दूँगा।" + (due ? "\nतारीख: " + due : "") + "\nधन्यवाद!" + (shop ? " — " + shop : "")
        : "नमस्ते " + name + " 🙏\n" + (shop ? shop + " में " : "") + "आपके " + amt + " बाकी हैं।" + (due ? "\nतारीख: " + due : "") + "\nकृपया सुविधा से चुका दें। धन्यवाद!",
      mr: pay ? "नमस्कार " + name + " 🙏\nमला तुम्हाला " + amt + " द्यायचे आहेत. लवकरच देतो." + (due ? "\nतारीख: " + due : "") + "\nधन्यवाद!" + (shop ? " — " + shop : "")
        : "नमस्कार " + name + " 🙏\n" + (shop ? shop + " मध्ये " : "") + "तुमचे " + amt + " बाकी आहेत." + (due ? "\nतारीख: " + due : "") + "\nकृपया सोयीने द्या. धन्यवाद!"
    };
    return M[lang] || M.ta;
  }
  function whatsappUrl(phone, text) {
    let d = String(phone || "").replace(/\D/g, "");
    if (d.length === 10) d = "91" + d;
    if (d.length < 11 || d.length > 15) d = "";
    return "https://wa.me/" + d + "?text=" + encodeURIComponent(String(text || ""));
  }
  function normalizePhones(obj) {
    const out = {};
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      for (const k of Object.keys(obj)) {
        const d = String(obj[k] || "").replace(/\D/g, "");
        if (k && d.length >= 10 && d.length <= 15) out[k] = d;
      }
    }
    return out;
  }
  function migrateV17(settings) {
    const st = { ...settings };
    st.owes = normalizeOwes(st.owes);
    st.reminders = normalizeReminders(st.reminders);
    st.peoplePhones = normalizePhones(st.peoplePhones);
    st.itemKinds = normalizeItemKinds(st.itemKinds);
    return st;
  }

  // ---- Storage meter, compaction, archive ----
  const STORAGE_LIMIT_BYTES = 5 * 1024 * 1024; // Chrome's localStorage is about 5 MB; strings count 2 bytes per character (a safe, early estimate)
  /** pairs: [[key, value], ...] as stored. */
  function storageUsage(pairs, limit) {
    const lim = limit || STORAGE_LIMIT_BYTES;
    let bytes = 0;
    for (const p of pairs || []) bytes += (String(p[0]).length + String(p[1] == null ? "" : p[1]).length) * 2;
    const pct = Math.round((bytes / lim) * 1000) / 10;
    return { bytes, limit: lim, pct, level: storageLevel(pct) };
  }
  function storageLevel(pct) { return pct >= 90 ? "full" : pct >= 75 ? "warn" : "ok"; }
  function formatBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (Math.round(n / 102.4) / 10) + " KB";
    return (Math.round(n / 104857.6) / 10) + " MB";
  }
  /**
   * Safe trimming: keep the newest `auditKeep` edit-log lines and drop MANUAL stock history older than `keepDays`.
   * Automatic stock moves (they belong to an entry) are never touched here — they keep stock in step with sales.
   */
  function compactSettings(settings, opts) {
    opts = opts || {};
    const auditKeep = opts.auditKeep == null ? 200 : opts.auditKeep;
    const keepDays = opts.keepDays == null ? 365 : opts.keepDays;
    const today = opts.today || todayISO();
    const s = { ...settings };
    const audit = Array.isArray(s.auditLog) ? s.auditLog : [];
    const moves = Array.isArray(s.stockMoves) ? s.stockMoves : [];
    const limit = addDaysISO(today, -keepDays);
    const keptMoves = moves.filter((m) => m.entryId || !m.date || String(m.date) >= limit);
    s.auditLog = audit.slice(0, auditKeep);
    s.stockMoves = keptMoves;
    return { settings: s, removed: { audit: Math.max(0, audit.length - s.auditLog.length), moves: moves.length - keptMoves.length } };
  }
  /** First day of the month that is `months` months before the current month: entries before it are "older than N months". */
  function archiveCutoff(today, months) {
    const t = normalizeDate(today || todayISO());
    let y = Number(t.slice(0, 4));
    let m = Number(t.slice(5, 7)) - Math.max(0, Math.round(Number(months) || 0));
    while (m < 1) { m += 12; y -= 1; }
    return y + "-" + String(m).padStart(2, "0") + "-01";
  }
  /**
   * Split entries into {kept, archived} for everything dated before `cutoff`.
   * Safe by design: a customer who still owes money keeps ALL of their credit sales and payments, and a customer
   * with any credit sale on/after the cutoff keeps all theirs (so balances never change). Stock moves of archived
   * entries are removed WITHOUT touching stock counts (stock is a count, not a sum of history).
   */
  function archiveBefore(entries, settings, cutoff) {
    const cut = normalizeDate(cutoff);
    const pays = normalizeKadanPay(settings && settings.kadanPay);
    const balances = kadanBalances(entries, pays);
    const keepCustomer = new Set();
    for (const g of balances) {
      const hasRecent = g.entries.some((e) => String(e.date) >= cut);
      if (g.owed > 0.004 || hasRecent) keepCustomer.add(g.key);
    }
    const kept = [];
    const archived = [];
    for (const e of entries || []) {
      if (!e) continue;
      const old = String(e.date || "") < cut;
      const isCredit = e.type === "income" && payModeOf(e) === "credit";
      const lockedByCredit = isCredit && keepCustomer.has(nameKey(String(e.customerName || "").trim() || "—") || "—");
      if (old && !lockedByCredit) archived.push(e); else kept.push(e);
    }
    const ids = new Set(archived.map((e) => e.id));
    const s = { ...settings };
    const moves = Array.isArray(s.stockMoves) ? s.stockMoves : [];
    s.stockMoves = moves.filter((m) => !(m.entryId && ids.has(m.entryId)) && !(m.wasteEntryId && ids.has(m.wasteEntryId)) && !(!m.entryId && m.date && String(m.date) < cut));
    // payments of customers whose credit sales were all archived go with them
    const archivedCustomers = new Set();
    for (const g of balances) if (!keepCustomer.has(g.key) && g.entries.length) archivedCustomers.add(g.key);
    const archivedPays = pays.filter((p) => archivedCustomers.has(nameKey(p.name)));
    s.kadanPay = pays.filter((p) => !archivedCustomers.has(nameKey(p.name)));
    s.auditLog = (Array.isArray(s.auditLog) ? s.auditLog : []).filter((r) => !(r.date && String(r.date) < cut));
    return { kept, archived, archivedPays, settings: s, cutoff: cut };
  }

  // ---- Restore: merge two phones' backups ----
  function ts(x) { const t = Date.parse(x || ""); return Number.isNaN(t) ? 0 : t; }
  function entryStamp(e) { return Math.max(ts(e && e.updatedAt), ts(e && e.createdAt)); }
  function mergeById(a, b, pick) {
    const map = new Map();
    for (const x of Array.isArray(a) ? a : []) if (x && x.id != null) map.set(x.id, x);
    for (const x of Array.isArray(b) ? b : []) {
      if (!x || x.id == null) continue;
      if (!map.has(x.id)) map.set(x.id, x);
      else if (pick) map.set(x.id, pick(map.get(x.id), x));
    }
    return Array.from(map.values());
  }
  function stockDelta(m) {
    const q = Number(m && m.qty) || 0;
    return m && m.type === "in" ? q : m && m.type === "out" ? -q : 0;
  }
  /**
   * Merge an incoming backup into the phone's data. Entries: same id → the newer edit wins (tie keeps this phone).
   * Lists with ids are united; this phone's PIN, menu prices, recipes, device name and language always stay.
   * Stock counts: this phone's count + the effect of the other phone's manual stock moves (automatic sale moves are
   * recreated from the merged entries). A deleted entry on the other phone can come back (no delete markers).
   */
  // ======================================================================
  // v18: shop templates (first-launch wizard), note counter, worker mode
  // ======================================================================
  const SHOP_TEMPLATES = {
    tea: {
      id: "tea", icon: "☕", ta: "டீ & டிபன் கடை", en: "Tea & Tiffin stall",
      sub: { ta: "இட்லி • தோசை • டீ — Mumbai", en: "Idli • Dosa • Tea — Mumbai" },
      defaultName: null
    },
    kirana: {
      id: "kirana", icon: "🛒", ta: "மளிகை / மினி மார்ட்", en: "Kirana / Mini mart",
      defaultName: { ta: "மளிகைக் கடை", en: "Kirana Store", hi: "किराना दुकान", mr: "किराणा दुकान" },
      menu: [
        { id: "rice", nameTa: "அரிசி 1 கிலோ", nameEn: "Rice 1 kg", price: 60, unit: "பொட்டலம்", costPrice: 52 },
        { id: "dal", nameTa: "பருப்பு 1 கிலோ", nameEn: "Dal 1 kg", price: 130, unit: "பொட்டலம்", costPrice: 115 },
        { id: "oil", nameTa: "எண்ணெய் 1 லிட்டர்", nameEn: "Oil 1 L", price: 150, unit: "பொட்டலம்", costPrice: 135 },
        { id: "sugar1", nameTa: "சக்கரை 1 கிலோ", nameEn: "Sugar 1 kg", price: 45, unit: "பொட்டலம்", costPrice: 40 },
        { id: "milk1", nameTa: "பால் பாக்கெட்", nameEn: "Milk packet", price: 30, unit: "பொட்டலம்", costPrice: 27 },
        { id: "bread", nameTa: "பிரெட் / முட்டை", nameEn: "Bread / Eggs", price: 40, unit: "எண்ணிக்கை", costPrice: 34 }
      ],
      stock: [
        { id: "rice", nameTa: "அரிசி", nameEn: "Rice", qty: 0, unit: "கிலோ", minAlert: 10 },
        { id: "dal", nameTa: "பருப்பு", nameEn: "Dal", qty: 0, unit: "கிலோ", minAlert: 5 },
        { id: "oil", nameTa: "எண்ணெய்", nameEn: "Oil", qty: 0, unit: "லிட்டர்", minAlert: 5 },
        { id: "sugar", nameTa: "சக்கரை", nameEn: "Sugar", qty: 0, unit: "கிலோ", minAlert: 5 },
        { id: "paal", nameTa: "பால்", nameEn: "Milk", qty: 0, unit: "லிட்டர்", minAlert: 4 }
      ]
    },
    snacks: {
      id: "snacks", icon: "🧃", ta: "ஸ்நாக்ஸ் / சாட் / ஜூஸ்", en: "Snacks / Chaat / Juice",
      defaultName: { ta: "ஸ்நாக்ஸ் கடை", en: "Snacks Corner", hi: "स्नैक्स कॉर्नर", mr: "स्नॅक्स कॉर्नर" },
      menu: [
        { id: "samosa", nameTa: "சமோசா", nameEn: "Samosa", price: 15, unit: "எண்ணிக்கை", costPrice: 8 },
        { id: "vadapav", nameTa: "வடா பாவ்", nameEn: "Vada Pav", price: 20, unit: "எண்ணிக்கை", costPrice: 11 },
        { id: "chai", nameTa: "சாய்", nameEn: "Chai", price: 10, unit: "கிளாஸ்", costPrice: 4 },
        { id: "juice", nameTa: "ஜூஸ்", nameEn: "Juice", price: 40, unit: "கிளாஸ்", costPrice: 18 },
        { id: "lassi", nameTa: "லஸ்ஸி", nameEn: "Lassi", price: 30, unit: "கிளாஸ்", costPrice: 14 },
        { id: "colddrink", nameTa: "கூல் டிரிங்க்", nameEn: "Cold drink", price: 20, unit: "எண்ணிக்கை", costPrice: 16 }
      ],
      stock: [
        { id: "oil", nameTa: "எண்ணெய்", nameEn: "Oil", qty: 0, unit: "லிட்டர்", minAlert: 3 },
        { id: "potato", nameTa: "உருளைக்கிழங்கு", nameEn: "Potato", qty: 0, unit: "கிலோ", minAlert: 5 },
        { id: "paal", nameTa: "பால்", nameEn: "Milk", qty: 0, unit: "லிட்டர்", minAlert: 4 },
        { id: "fruit", nameTa: "பழங்கள்", nameEn: "Fruits", qty: 0, unit: "கிலோ", minAlert: 3 }
      ]
    },
    blank: {
      id: "blank", icon: "📝", ta: "வெற்று / என் சொந்தக் கடை", en: "Blank / My own shop",
      defaultName: { ta: "என் கடை", en: "My Shop", hi: "मेरी दुकान", mr: "माझे दुकान" },
      menu: [
        { id: "item1", nameTa: "பொருள் 1", nameEn: "Item 1", price: 10, unit: "எண்ணிக்கை", costPrice: 0 },
        { id: "item2", nameTa: "பொருள் 2", nameEn: "Item 2", price: 20, unit: "எண்ணிக்கை", costPrice: 0 }
      ],
      stock: [
        { id: "stock1", nameTa: "இருப்பு 1", nameEn: "Stock item 1", qty: 0, unit: "எண்ணிக்கை", minAlert: 1 }
      ]
    }
  };
  const SHOP_TEMPLATE_ORDER = ["tea", "kirana", "snacks", "blank"];
  function shopTemplateList() { return SHOP_TEMPLATE_ORDER.map((id) => SHOP_TEMPLATES[id]); }
  function shopTemplate(id) { return SHOP_TEMPLATES[id] || null; }
  /** The wizard is only for a brand-new shop: no entries at all (live or deleted), no earlier wizard run, no menu edits worth keeping. */
  function shopWizardNeeded(settings, entries, firstRun) {
    if (!firstRun) return false;
    if (settings && settings.wizardDone) return false;
    if (Array.isArray(entries) && entries.length) return false;
    return true;
  }
  /** Sub title under the shop name: the shop's own text, else the tea-stall default (unchanged for existing shops). */
  function shopSubText(settings, lang) {
    const own = settings && String(settings.shopSub || "").trim();
    if (own) return own;
    return lang === "ta" ? SHOP_TEMPLATES.tea.sub.ta : null;
  }
  function templateSub(tpl, lang, settingsMenu) {
    if (!tpl || tpl.id === "tea") return "";
    const menu = (tpl.menu || settingsMenu || []).slice(0, 3);
    return menu.map((m) => (lang === "ta" ? (m.nameTa || m.nameEn) : (m.nameEn || m.nameTa))).join(" • ");
  }
  /**
   * Apply a template to (a copy of) the settings: menu, stock, name, sub title. Refuses when the shop already has entries
   * (existing users' menus are never touched). opts: {name, sub, lang, entries}. Returns {ok, settings}.
   */
  function applyShopTemplate(settings, id, opts) {
    opts = opts || {};
    const tpl = SHOP_TEMPLATES[id];
    if (!tpl) return { ok: false, error: "unknown-template" };
    if (Array.isArray(opts.entries) && opts.entries.length) return { ok: false, error: "shop-has-data" };
    const lang = ["ta", "en", "hi", "mr"].indexOf(opts.lang) !== -1 ? opts.lang : "ta";
    const s = { ...(settings || {}) };
    if (id !== "tea") {
      s.menu = tpl.menu.map((m) => ({ ...m }));
      s.stock = tpl.stock.map((x) => ({ ...x }));
      s.stockMoves = [];
    }
    const typedName = String(opts.name || "").trim().slice(0, 80);
    if (typedName) s.shopName = typedName;
    else if (tpl.defaultName) s.shopName = tpl.defaultName[lang] || tpl.defaultName.en;
    const typedSub = String(opts.sub == null ? "" : opts.sub).trim().slice(0, 60);
    s.shopSub = typedSub || (id === "tea" ? "" : templateSub(tpl, lang));
    s.shopTemplate = id;
    s.wizardDone = true;
    return { ok: true, settings: s };
  }
  /** Settings that predate v18: nothing changes (no wizard, tea sub title as before). */
  function migrateV18(settings, entries) {
    const s = { ...(settings || {}) };
    if (typeof s.shopSub !== "string") s.shopSub = "";
    // a shop that already chose a language or has entries is an existing shop: never show it the wizard
    if (s.wizardDone == null) s.wizardDone = !!(s.lang || (Array.isArray(entries) && entries.length));
    return s;
  }

  // ---- night cash: count the notes ----
  const NOTE_DENOMS = [500, 200, 100, 50, 20, 10];
  /** counts: {500: n, 200: n, …, coins: ₹amount}. Returns {total, lines:[{d, n, sub}], coins}. Bad / negative input counts as 0. */
  function countNotes(counts) {
    const c = counts || {};
    let total = 0;
    const lines = [];
    for (const d of NOTE_DENOMS) {
      let n = Math.floor(Number(c[d]));
      if (!(n > 0)) n = 0;
      if (n > 100000) n = 100000;
      lines.push({ d, n, sub: d * n });
      total += d * n;
    }
    let coins = Number(c.coins);
    if (!(coins > 0)) coins = 0;
    coins = roundMoney(coins);
    total = roundMoney(total + coins);
    return { total, lines, coins };
  }

  // ---- worker mode: a PIN is set and the owner has not unlocked this session ----
  function isWorkerMode(settings, sessionOk) {
    return pinEnabled(settings) && !sessionOk;
  }

  // ---- one-tap close day: what the dialog shows ----
  function closeDayPlan(galla, settings, now) {
    const g = galla || {};
    const diff = gallaDifference(g.expected, g.actual);
    return {
      status: diff.status, diff: diff.diff == null ? null : diff.diff, expected: g.expected, actual: g.actual,
      needActual: g.actual == null,
      backupDue: backupReminderDue(settings || {}, 1, now)
    };
  }

  /** Entry lists (live + tombstones): the copy with the newer updatedAt wins; equal stamps → the tombstone wins. */
  function mergeEntryLists(a, b) {
    return mergeById(a, b, (mine, theirs) => {
      const sm = entryStamp(mine); const st = entryStamp(theirs);
      if (st > sm) return theirs;
      if (st === sm && theirs.deleted && !mine.deleted) return theirs;
      return mine;
    });
  }
  /** Drop tombstones older than `days` (default 60). Returns {entries, purged}. */
  function purgeTombstones(entries, now, days, keepIds) {
    const limit = (now == null ? Date.now() : now) - (days == null ? 60 : days) * 86400000;
    const keep = keepIds instanceof Set ? keepIds : (Array.isArray(keepIds) ? new Set(keepIds) : null);
    let purged = 0;
    const out = [];
    for (const e of Array.isArray(entries) ? entries : []) {
      const protectedTomb = e && (e.archivedUpi || e.keepTombstone || (keep && keep.has(e.id)));
      if (e && e.deleted && !protectedTomb && ts(e.deletedAt || e.updatedAt) < limit) { purged += 1; continue; }
      out.push(e);
    }
    return { entries: out, purged };
  }
  /** Split a saved list into live entries and tombstones. */
  function splitTombstones(list) {
    const live = []; const tombs = [];
    for (const e of Array.isArray(list) ? list : []) { if (!e || typeof e !== "object") continue; (e.deleted ? tombs : live).push(e); }
    return { live, tombs };
  }
  /* ---------- v19.5: shop profile (owner name, place, photo) + install offer ---------- */
  const SHOP_PHOTO_MAX = 60000; // characters of the data: URL (≈ 44 KB JPEG); the app makes ≈ 256 px / ≤ 30 KB
  /** Keep only a small JPEG / PNG / WebP data URL; anything else (or too big) is dropped. */
  function cleanShopPhoto(v) {
    const t = typeof v === "string" ? v : "";
    return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(t) && t.length <= SHOP_PHOTO_MAX ? t : "";
  }
  /** Free-text profile line (trimmed, single line, capped). */
  function cleanProfileText(v, max) {
    return String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max || 60);
  }
  /** Round avatar letter: first visible character of the shop name (a Tamil letter keeps its vowel sign). */
  function shopInitial(name) {
    const t = cleanProfileText(name, 80);
    if (!t) return "?";
    const m = /^(\p{L}[\p{M}]*)/u.exec(t);
    return (m ? m[1] : Array.from(t)[0]).toUpperCase();
  }
  /** "வணக்கம் Raja 🙏" — owner name may be empty. */
  function greetText(owner, lang) {
    const o = cleanProfileText(owner, 40);
    const w = { ta: "வணக்கம்", en: "Hello", hi: "नमस्ते", mr: "नमस्कार" }[lang] || "வணக்கம்";
    return (o ? w + " " + o : w) + " 🙏";
  }
  /** Install offer: never inside the installed app; after ✕ it may come back after 7 days. */
  function installOfferDue(dismissedAt, now, standalone) {
    if (standalone) return false;
    const d = Number(dismissedAt) || 0;
    return !d || (Number(now) || Date.now()) - d >= 7 * 86400000;
  }
  /** iPhone / iPad Safari (no install prompt there): show the "Share → Add to Home Screen" steps instead. */
  function isIosSafari(ua, maxTouch) {
    const u = String(ua || "");
    const ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && Number(maxTouch) > 1);
    return ios && /Safari\//.test(u) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(u);
  }
  /** One-time "Add your shop name" card for people who used the app before v19.5. */
  function profileNudgeDue(settings, entryCount, hasOwnShopName) {
    const s = settings || {};
    if (s.profileAsked) return false;
    if (!s.guideSeen && !(Number(entryCount) > 0)) return false;
    return !cleanProfileText(s.ownerName) || !hasOwnShopName;
  }

  function mergeBackups(local, incoming) {
    const lEnt = (local && local.entries) || [];
    const iEnt = (incoming && incoming.entries) || [];
    // older (v11) files only have "paid" flags on the sales: turn them into payment records first so nothing re-opens
    const lSet = migrateKadanPay((local && local.settings) || {}, lEnt);
    const iSet = migrateKadanPay((incoming && incoming.settings) || {}, iEnt);
    const lIds = new Map(lEnt.map((e) => [e.id, e]));
    let added = 0, updated = 0, kept = 0;
    for (const e of iEnt) {
      if (!e || e.id == null) continue;
      const mine = lIds.get(e.id);
      if (!mine) added += 1;
      else if (entryStamp(e) > entryStamp(mine)) updated += 1;
      else kept += 1;
    }
    // v18: a newer delete (tombstone) beats an older live copy and the other way round; on a tie the delete wins
    const rawEntries = mergeEntryLists(lEnt, iEnt);
    // Deduplicate same-date live UPI rollups so two devices archiving the same day never double-count on merge.
    const rollupByDate = new Map();
    const entries = [];
    for (const e of rawEntries) {
      if (e && !e.deleted && e.isUpiRollup && e.date) {
        if (!rollupByDate.has(e.date)) rollupByDate.set(e.date, []);
        rollupByDate.get(e.date).push(e);
      } else {
        entries.push(e);
      }
    }
    for (const [, list] of rollupByDate.entries()) {
      if (list.length === 1) { entries.push(list[0]); continue; }
      list.sort((a, b) => entryStamp(b) - entryStamp(a) || String(a.id).localeCompare(String(b.id)));
      const maxStamp = Math.max(Date.now(), ...list.map((x) => entryStamp(x) || 0));
      const winIso = new Date(maxStamp + 1).toISOString();
      let winner = { ...list[0] };
      let winMap = (winner.coverMap && typeof winner.coverMap === "object") ? { ...winner.coverMap } : null;
      let winCovers = Array.isArray(winner.covers) ? new Set(winner.covers.filter(Boolean)) : null;
      let changed = false;
      for (let idx = 1; idx < list.length; idx++) {
        const other = list[idx];
        const othMap = (other.coverMap && typeof other.coverMap === "object") ? other.coverMap : null;
        const othCovers = Array.isArray(other.covers) ? other.covers.filter(Boolean) : null;
        if (winMap && othMap) {
          // Exact union of { entryId: amount } — handles full overlap, partial overlap & disjoint cleanly!
          const mergedMap = { ...winMap };
          for (const k of Object.keys(othMap)) {
            if (!(k in mergedMap)) mergedMap[k] = roundMoney(Number(othMap[k]) || 0);
          }
          const exactSum = roundMoney(Object.values(mergedMap).reduce((s, v) => s + (Number(v) || 0), 0));
          winMap = mergedMap;
          winner.coverMap = mergedMap;
          winner.covers = Object.keys(mergedMap);
          winCovers = new Set(winner.covers);
          winner.amount = exactSum;
          changed = true;
        } else if (winCovers && othCovers && winCovers.size > 0 && othCovers.length > 0) {
          const overlaps = othCovers.some((id) => winCovers.has(id));
          if (!overlaps) {
            winner.amount = roundMoney((Number(winner.amount) || 0) + (Number(other.amount) || 0));
          } else if ((Number(other.amount) || 0) > (Number(winner.amount) || 0)) {
            winner.amount = roundMoney(Number(other.amount) || 0);
          }
          for (const id of othCovers) winCovers.add(id);
          winner.covers = Array.from(winCovers);
          changed = true;
        } else if ((Number(other.amount) || 0) > (Number(winner.amount) || 0)) {
          winner.amount = roundMoney(Number(other.amount) || 0);
          if (othMap) { winMap = { ...othMap }; winner.coverMap = winMap; winner.covers = Object.keys(winMap); winCovers = new Set(winner.covers); }
          else if (othCovers && othCovers.length > 0) { winCovers = new Set(othCovers); winner.covers = Array.from(winCovers); }
          changed = true;
        }
        // Write a strictly-newer tombstone for every superseded rollup ID so re-merging on the other phone stays exact!
        entries.push({ ...other, deleted: true, deletedAt: winIso, updatedAt: winIso });
        changed = true;
      }
      if (changed) winner.updatedAt = winIso;
      entries.push(winner);
    }
    const s = { ...lSet };
    // v19.5: shop profile — this phone's values first, fill what is missing from the file
    for (const k of ["ownerName", "shopPlace"]) if (!cleanProfileText(s[k]) && cleanProfileText(iSet[k])) s[k] = cleanProfileText(iSet[k]);
    if (!cleanShopPhoto(s.shopPhoto) && cleanShopPhoto(iSet.shopPhoto)) s.shopPhoto = iSet.shopPhoto;
    // suppliers: same name (case-insensitive) = same supplier
    const sups = normalizeSuppliers(lSet.suppliers);
    const remap = new Map();
    for (const sp of normalizeSuppliers(iSet.suppliers)) {
      const same = sups.find((x) => x.id === sp.id) || sups.find((x) => plainKey(x.name) === plainKey(sp.name));
      if (same) remap.set(sp.id, same.id); else sups.push(sp);
    }
    s.suppliers = sups;
    const inTx = normalizeSupplierTx(iSet.supplierTx).map((t) => (remap.has(t.supplierId) ? { ...t, supplierId: remap.get(t.supplierId) } : t));
    s.supplierTx = mergeById(normalizeSupplierTx(lSet.supplierTx), inTx);
    s.kadanPay = mergeById(normalizeKadanPay(lSet.kadanPay), normalizeKadanPay(iSet.kadanPay));
    s.auditLog = mergeById(lSet.auditLog, iSet.auditLog).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, AUDIT_MAX);
    // galla: fill gaps; when both have a value the later update wins
    const gal = { ...(lSet.galla || {}) };
    for (const k of Object.keys(iSet.galla || {})) {
      const a = gal[k]; const b = iSet.galla[k];
      if (!a) gal[k] = b;
      else {
        const win = ts(b.updatedAt) > ts(a.updatedAt) ? b : a;
        const lose = win === a ? b : a;
        gal[k] = { ...win, opening: win.opening != null ? win.opening : lose.opening, actual: win.actual != null ? win.actual : lose.actual };
      }
    }
    s.galla = gal;
    // staffAttendance: merge per staffId + date (this phone wins on conflict)
    const lAtt = normalizeAttendance(lSet.staffAttendance);
    const iAtt = normalizeAttendance(iSet.staffAttendance);
    for (const sid of Object.keys(iAtt)) {
      if (!lAtt[sid]) lAtt[sid] = {};
      for (const dt of Object.keys(iAtt[sid])) {
        if (!lAtt[sid][dt]) lAtt[sid][dt] = iAtt[sid][dt];
      }
    }
    s.staffAttendance = lAtt;
    // upiDailyTotals: merge rolled-up totals safely (keep higher count/total if both exist)
    const lUt = lSet.upiDailyTotals && typeof lSet.upiDailyTotals === "object" ? { ...lSet.upiDailyTotals } : {};
    const iUt = iSet.upiDailyTotals && typeof iSet.upiDailyTotals === "object" ? iSet.upiDailyTotals : {};
    for (const d of Object.keys(iUt)) {
      if (!lUt[d]) lUt[d] = iUt[d];
      else if ((Number(iUt[d].count) || 0) > (Number(lUt[d].count) || 0)) lUt[d] = iUt[d];
    }
    s.upiDailyTotals = lUt;
    // stock: counts + other phone's manual moves
    const stock = (Array.isArray(lSet.stock) ? lSet.stock : []).map((x) => ({ ...x }));
    const lMoveIds = new Set((Array.isArray(lSet.stockMoves) ? lSet.stockMoves : []).map((m) => m.id));
    const newMoves = (Array.isArray(iSet.stockMoves) ? iSet.stockMoves : []).filter((m) => m && !m.entryId && !lMoveIds.has(m.id));
    for (const it of Array.isArray(iSet.stock) ? iSet.stock : []) {
      if (!stock.some((x) => x.id === it.id)) stock.push({ ...it, qty: 0 });
    }
    for (const m of newMoves) {
      const it = stock.find((x) => x.id === m.itemId);
      if (it) it.qty = roundQty(Number(it.qty || 0) + stockDelta(m));
    }
    s.stock = stock;
    s.stockMoves = (Array.isArray(lSet.stockMoves) ? lSet.stockMoves : []).concat(newMoves);
    // menu / recipes / combos: this phone first, add what is missing
    const menu = (Array.isArray(lSet.menu) ? lSet.menu : []).slice();
    for (const m of Array.isArray(iSet.menu) ? iSet.menu : []) if (m && !menu.some((x) => x.id === m.id)) menu.push(m);
    s.menu = menu;
    const rec = { ...(lSet.recipes || {}) };
    for (const k of Object.keys(iSet.recipes || {})) if (!rec[k]) rec[k] = iSet.recipes[k];
    s.recipes = rec;
    if (!(Array.isArray(lSet.combos) && lSet.combos.length)) s.combos = Array.isArray(iSet.combos) ? iSet.combos : [];
    s.staff = mergeById(lSet.staff, iSet.staff);
    s.peopleMerges = mergeById(normalizePeopleMerges(lSet.peopleMerges), normalizePeopleMerges(iSet.peopleMerges));
    s.peopleNotSame = Array.from(new Set((Array.isArray(lSet.peopleNotSame) ? lSet.peopleNotSame : []).concat(Array.isArray(iSet.peopleNotSame) ? iSet.peopleNotSame : [])));
    s.itemKinds = { ...normalizeItemKinds(iSet.itemKinds), ...normalizeItemKinds(lSet.itemKinds) };
    s.owes = mergeById(normalizeOwes(lSet.owes), normalizeOwes(iSet.owes));
    s.reminders = mergeById(normalizeReminders(lSet.reminders), normalizeReminders(iSet.reminders), (mine, theirs) => (theirs.doneAt && !mine.doneAt ? theirs : mine));
    s.peoplePhones = { ...normalizePhones(iSet.peoplePhones), ...normalizePhones(lSet.peoplePhones) };
    s.wages = mergeById(lSet.wages, iSet.wages);
    s.lastBackup = ts(iSet.lastBackup) > ts(lSet.lastBackup) ? iSet.lastBackup : lSet.lastBackup;
    const synced = syncCreditFlags(entries, s.kadanPay);
    return { entries: synced.entries, settings: s, stats: { added, updated, kept, incoming: iEnt.filter((e) => e && !e.deleted).length, total: entries.filter((e) => e && !e.deleted).length, moves: newMoves.length } };
  }
  /** Read a backup file's text: returns {entries, settings} or null. */
  function parseBackupText(text) {
    let data;
    try { data = JSON.parse(String(text || "")); } catch (e) { return null; }
    const entries = Array.isArray(data) ? data : data && data.entries;
    if (!Array.isArray(entries)) return null;
    const rawSet = !Array.isArray(data) && data.settings && typeof data.settings === "object" && !Array.isArray(data.settings) ? data.settings : null;
    return { entries: entries.filter((e) => e && typeof e === "object"), settings: rawSet, exportedAt: (!Array.isArray(data) && data.exportedAt) || null, archive: (!Array.isArray(data) && data.archive) || null };
  }
  function migrateV12(settings, entries) {
    let s = { ...settings };
    s.dayCutoffHour = s.dayCutoffHour == null || s.dayCutoffHour === "" ? 3 : (Number(s.dayCutoffHour) === 0 ? 0 : normalizeCutoff(s.dayCutoffHour));
    s = migrateKadanPay(s, entries);
    s.lastArchive = s.lastArchive || null;
    return s;
  }

  /* v14: which small food picture an item name (Tamil / English / Hindi / Marathi / Tanglish) gets; "" = none */
  const FOOD_RE = [
    ["idli", /idli|idly|இட்லி|इडली|इडल/],
    ["dosa", /dosa|dosai|தோசை|தோசா|दोसा|डोसा/],
    ["vada", /\bvada|vadai|வடை|वडा|वड़ा/],
    ["parotta", /p[ao]r[ao]tt?h?a|பரோட்டா|பரோட்டை|पराठा|परोटा|पराटा|पॅराठा/],
    ["pongal", /pongal|பொங்கல்|पोंगल|पोंगळ/],
    ["appam", /a?appam|ஆப்பம்|அப்பம்|अप्पम|आप्पम/],
    ["poori", /poori|\bpuri\b|பூரி|पूरी|पुरी/],
    ["coffee", /coffee|kaapi|காபி|कॉफी|कॉफ़ी|कॉफ्फी/],
    ["tea", /\btea\b|\bchai\b|\bchaya\b|டீ|चाय|चहा/]
  ];
  function foodKey() {
    const t = Array.prototype.slice.call(arguments).filter(Boolean).join(" ").toLowerCase();
    for (let i = 0; i < FOOD_RE.length; i += 1) if (FOOD_RE[i][1].test(t)) return FOOD_RE[i][0];
    return "";
  }
  const FOOD_KEYS = FOOD_RE.map((r) => r[0]);


  /* =====================================================================
   * v19: voice payment confirm card, shake-to-speak detector, home-screen shortcut routes
   * ===================================================================== */
  const GENERIC_PAY_ITEMS = ["கொடுத்தது", "பெற்றது", "வரவு", "செலவு", "Paid to", "Received from", "Income", "Expense"];
  /** Which of the confirm-card choices a parsed line is: exp (செலவு) · gave (கடன் கொடுத்தேன் — they owe me) · got (வாங்கினேன் — money from them) · inc (வரவு) · credit (கடனில் விற்றது) · owe (நான் கொடுக்கணும்). */
  function payKindOf(p) {
    if (!p) return "exp";
    if (p.ledgerKind === "owe") return "owe";
    if (p.category === "paid-to") return "gave";
    if (p.category === "received-from") return "got";
    if (p.type === "income") return String(p.payMode || "") === "credit" ? "credit" : "inc";
    return "exp";
  }
  /** Turn a parsed line into the chosen kind (keeps qty / price / note; swaps only type, category, pay mode and a generic item word). */
  function applyPayKind(p, kind) {
    const q = Object.assign({}, p || {});
    if (!kind || kind === payKindOf(p) || kind === "owe") return q;
    const generic = !q.item || GENERIC_PAY_ITEMS.indexOf(String(q.item)) >= 0;
    if (q.ledgerKind === "owe") { delete q.ledgerKind; }
    if (q.category === "wage") { q.wageKind = ""; q.staffHint = false; }
    const set = (type, cat, item, itemEn, pay) => {
      q.type = type; q.direction = type; q.category = cat;
      if (pay) q.payMode = pay; else if (q.payMode === "credit") q.payMode = "cash";
      if (generic) { q.item = item; q.itemEn = itemEn; }
    };
    if (kind === "exp") set("expense", "", "செலவு", "Expense");
    else if (kind === "gave") set("expense", "paid-to", "கொடுத்தது", "Paid to");
    else if (kind === "got") set("income", "received-from", "பெற்றது", "Received from");
    else if (kind === "inc") set("income", "", "வரவு", "Income");
    else if (kind === "credit") set("income", "", "வரவு", "Income", "credit");
    return q;
  }
  /** A spoken line that moves money with a person, is an expense, is on credit or is a payable: always show the confirm card (never auto-save). */
  function voiceNeedsConfirm(list) {
    return (list || []).some((p) => p && (p.type === "expense" || String(p.customerName || "").trim() || String(p.payMode || "") === "credit" || p.ledgerKind === "owe" || p.category === "paid-to" || p.category === "received-from" || (p.uncertain && p.uncertain.customer)));
  }
  /**
   * Shake detector (pure, testable): feed(x, y, z, tMs, hasGravity) → true once when two strong shakes land within windowMs.
   * One "shake" = a jolt above `threshold` m/s² (gravity removed); jolts closer than minGapMs are the same shake; after a trigger it rests for cooldownMs.
   */
  function createShakeDetector(opts) {
    const o = Object.assign({ threshold: 12, windowMs: 1500, minGapMs: 300, cooldownMs: 3000, need: 2 }, opts || {});
    let peaks = [];
    let lastPeak = -Infinity;
    let restUntil = -Infinity;
    return {
      opts: o,
      feed(x, y, z, t, hasGravity) {
        x = Number(x) || 0; y = Number(y) || 0; z = Number(z) || 0; t = Number(t) || 0;
        if (t < restUntil) return false;
        let mag = Math.sqrt(x * x + y * y + z * z);
        if (hasGravity) mag = Math.abs(mag - 9.81);
        if (!(mag >= o.threshold)) return false;
        if (t - lastPeak < o.minGapMs) return false;
        lastPeak = t;
        peaks = peaks.filter((p) => t - p <= o.windowMs);
        peaks.push(t);
        if (peaks.length >= o.need) { peaks = []; restUntil = t + o.cooldownMs; return true; }
        return false;
      },
      reset() { peaks = []; lastPeak = -Infinity; restUntil = -Infinity; }
    };
  }
  /** Home-screen shortcut / link: "?go=voice|sale|expense" (also #go=…) → that screen; anything else → "". */
  function shortcutRoute(search, hash) {
    const pick = (str) => { const m = /(?:^|[?&#])go=([a-z]+)/i.exec(String(str || "")); return m ? m[1].toLowerCase() : ""; };
    const g = pick(search) || pick(hash);
    return ({ voice: "voice", speak: "voice", mic: "voice", sale: "sale", income: "sale", varavu: "sale", expense: "expense", selavu: "expense" })[g] || "";
  }

  /* ---------- v19.9 retail upgrade: global search, UPI reconciliation, split payment, WA self-backup ---------- */
  function searchEntries(entries, query) {
    const q = String(query || "").trim().toLowerCase();
    const live = (entries || []).filter((e) => e && !e.deleted);
    const matched = !q ? live.slice() : live.filter((e) => {
      const hay = [
        e.item, e.itemEn, e.customerName, e.note, e.vehicleNo, e.date,
        String(e.amount != null ? e.amount : ""), payModeOf(e), e.type
      ].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
    matched.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    let income = 0, expense = 0;
    for (const e of matched) {
      const amt = Number(e.amount) || 0;
      if (e.type === "income") income += amt;
      else if (e.type === "expense") expense += amt;
    }
    return { rows: matched, income: roundMoney(income), expense: roundMoney(expense), net: roundMoney(income - expense) };
  }

  function upiDifference(expectedUpi, actualUpi) {
    if (actualUpi == null || actualUpi === "") return { status: "none", diff: 0 };
    const act = Number(actualUpi);
    if (!Number.isFinite(act)) return { status: "none", diff: 0 };
    const exp = Number(expectedUpi);
    const diff = roundMoney(act - (Number.isFinite(exp) ? exp : 0));
    if (Math.abs(diff) < 0.01) return { status: "even", diff: 0 };
    return { status: diff < 0 ? "short" : "extra", diff };
  }

  function buildSplitPlan(input) {
    const inp = input || {};
    const safePos = (v) => { const s = normalizeDigits(String(v == null ? "" : v)).replace(/,/g, "").trim(); const n = Number(s); return s !== "" && Number.isFinite(n) && n > 0 ? roundMoney(n) : 0; };
    const cash = safePos(inp.cash);
    const upi = safePos(inp.upi);
    const credit = safePos(inp.credit);
    const customer = String(inp.customer || "").trim();
    const note = String(inp.note || "").trim();
    const date = inp.date || todayISO();
    const total = roundMoney(cash + upi + credit);
    if (total <= 0) return { ok: false, error: "amount" };
    if (credit > 0 && !customer) return { ok: false, error: "customer" };
    const item = note || "விற்பனை";
    const splitNote = note ? note + " (Split)" : "Split bill";
    const entries = [];
    if (cash > 0) entries.push({ type: "income", date, item, amount: cash, payMode: "cash", customerName: customer, note: splitNote });
    if (upi > 0) entries.push({ type: "income", date, item, amount: upi, payMode: "upi", customerName: customer, note: splitNote });
    if (credit > 0) entries.push({ type: "income", date, item, amount: credit, payMode: "credit", customerName: customer, note: splitNote });
    return { ok: true, total, entries };
  }

  function parseUpiAmount(raw) {
    const s = String(raw == null ? "" : raw).trim();
    if (s === "") return { ok: true, empty: true, value: null };
    const norm = normalizeDigits(s);
    if (!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(norm)) {
      return { ok: false, empty: false, value: null };
    }
    const v = Number(norm.replace(/,/g, ""));
    if (!Number.isFinite(v) || v < 0) return { ok: false, empty: false, value: null };
    return { ok: true, empty: false, value: roundMoney(v) };
  }

  function waBackupSummary(entries, settings, date) {
    const d = date || todayISO();
    const live = (entries || []).filter((e) => e && !e.deleted);
    const t = computeTotals(live, d);
    const pay = paymentBreakdown(live, d);
    const shop = (settings && settings.shopName ? String(settings.shopName).trim() : "") || "Galla";
    const lines = [
      "📒 " + shop + " — Summary (" + d + ")",
      "Total entries saved: " + live.length,
      "Today Sales: ₹" + roundMoney(t.income) + " (Cash ₹" + roundMoney(pay.cash) + " · UPI ₹" + roundMoney(pay.upi) + " · Credit ₹" + roundMoney(pay.credit) + ")",
      "Today Expense: ₹" + roundMoney(t.expense),
      "Today's Profit: ₹" + roundMoney(t.profit)
    ];
    try {
      const book = kadanBook(live, settings && settings.kadanPay) || [];
      const owed = book.filter((g) => (Number(g.owed) || 0) > 0).slice(0, 20);
      if (owed.length) {
        const sum = roundMoney(owed.reduce((a, g) => a + (Number(g.owed) || 0), 0));
        lines.push("", "Credit due (₹" + sum + "):");
        owed.forEach((g) => lines.push("- " + g.name + ": ₹" + roundMoney(g.owed)));
      }
    } catch (err) { /* ignore */ }
    return lines.join("\n");
  }

  /** Compute consecutive shop days with >=1 live entry ending today (or yesterday). */
  function dailyStreak(entries, todayStr) {
    const today = todayStr || todayISO();
    const active = new Set();
    for (const e of entries || []) {
      if (e && !e.deleted && e.date && e.type !== "expense") active.add(e.date);
    }
    if (!active.size) return 0;
    let cur = active.has(today) ? today : addDaysISO(today, -1);
    if (!active.has(cur)) return 0;
    let n = 0;
    while (active.has(cur) && n < 3650) { n += 1; cur = addDaysISO(cur, -1); }
    return n;
  }

  /** Build a standard NPCI UPI payment URI with strict VPA validation & safe length fit for QR V1-V5. */
  function buildUpiUri(upiId, shopName, amount) {
    const pa = String(upiId || "").trim();
    if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(pa) || /\s/.test(pa)) return "";
    const rawAm = Number(amount);
    const am = Number.isFinite(rawAm) && rawAm > 0 && rawAm <= 10000000 ? roundMoney(rawAm) : 0;
    const tail = `${am > 0 ? "&am=" + am : ""}&cu=INR`;
    const base = `upi://pay?pa=${encodeURIComponent(pa)}`;
    const rawName = String(shopName || "Shop").trim() || "Shop";
    const cps = Array.from(rawName);
    const sliceCp = (n) => cps.slice(0, n).join("");
    let pn = encodeURIComponent(sliceCp(40));
    let uri = `${base}&pn=${pn}${tail}`;
    if (new TextEncoder().encode(uri).length <= 106) return uri;
    // Shorten non-ASCII/long shop name on whole code points without ever truncating pa/am/cu or splitting surrogate pairs
    for (let len = 20; len >= 4; len -= 4) {
      pn = encodeURIComponent(sliceCp(len));
      uri = `${base}&pn=${pn}${tail}`;
      if (new TextEncoder().encode(uri).length <= 106) return uri;
    }
    return `${base}${tail}`;
  }

  /** Pure-JS offline QR Code SVG generator (Byte mode, ECC Level L, Versions 1-5, up to 106 bytes, 4-module quiet zone). */
  function qrSvg(text) {
    const data = Array.from(new TextEncoder().encode(String(text || "")));
    const VERS = [
      { v: 1, sz: 21, cap: 17, total: 19, ec: 7, align: [] },
      { v: 2, sz: 25, cap: 32, total: 34, ec: 10, align: [18] },
      { v: 3, sz: 29, cap: 53, total: 55, ec: 15, align: [22] },
      { v: 4, sz: 33, cap: 78, total: 80, ec: 20, align: [26] },
      { v: 5, sz: 37, cap: 106, total: 108, ec: 26, align: [30] }
    ];
    const spec = VERS.find((x) => data.length <= x.cap);
    if (!spec) return "";
    const bytes = data;
    const bits = [];
    const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(4, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    const maxBits = spec.total * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const pads = [0xec, 0x11];
    let pi = 0;
    while (bits.length < maxBits) { pushBits(pads[pi % 2], 8); pi++; }
    const cw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      cw.push(v);
    }
    // GF(256) Reed-Solomon ECC
    const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
    for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    const gfMul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
    let gen = [1];
    for (let i = 0; i < spec.ec; i++) {
      const next = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) { next[j] ^= gen[j]; next[j + 1] ^= gfMul(gen[j], EXP[i]); }
      gen = next;
    }
    const rem = cw.concat(new Array(spec.ec).fill(0));
    for (let i = 0; i < cw.length; i++) {
      const f = rem[i];
      if (!f) continue;
      for (let j = 0; j < gen.length; j++) rem[i + j] ^= gfMul(gen[j], f);
    }
    const allBytes = cw.concat(rem.slice(cw.length));
    const N = spec.sz;
    const mat = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
    const res = Array.from({ length: N }, () => new Uint8Array(N));
    const setMod = (r, c, v, lock = 1) => { if (r >= 0 && r < N && c >= 0 && c < N) { mat[r][c] = v ? 1 : 0; if (lock) res[r][c] = 1; } };
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const on = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setMod(r0 + r, c0 + c, on ? 1 : 0, 1);
      }
    };
    finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
    for (let i = 8; i < N - 8; i++) { setMod(6, i, i % 2 === 0 ? 1 : 0, 1); setMod(i, 6, i % 2 === 0 ? 1 : 0, 1); }
    setMod(N - 8, 8, 1, 1); // Mandatory dark module
    for (const a of spec.align) {
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
        setMod(a + r, a + c, Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0) ? 1 : 0, 1);
      }
    }
    // Format info for ECC L (01) + Mask 0 (000) -> 0x77C4 (placed accurately without overwriting dark module)
    const fmt = 0x77c4;
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> (14 - i)) & 1;
      if (i < 6) setMod(8, i, bit, 1); else if (i < 8) setMod(8, i + 1, bit, 1); else setMod(8, N - 15 + i, bit, 1);
      if (i < 7) setMod(N - 1 - i, 8, bit, 1); else if (i === 7) setMod(8, 8, bit, 1); else if (i === 8) setMod(7, 8, bit, 1); else setMod(14 - i, 8, bit, 1);
    }
    setMod(8, N - 8, 1, 1); // reserve format cell (8, N-8); value 1 = bit 7 of 0x77C4
    let bi = 0;
    for (let c = N - 1; c > 0; c -= 2) {
      if (c === 6) c--;
      const up = ((N - 1 - c - (c < 6 ? 1 : 0)) >> 1) % 2 === 0;
      for (let step = 0; step < N; step++) {
        const r = up ? N - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const cc = c - dc;
          if (res[r][cc]) continue;
          const b = bi < allBytes.length * 8 ? (allBytes[bi >> 3] >> (7 - (bi & 7))) & 1 : 0;
          bi++;
          setMod(r, cc, b ^ ((r + cc) % 2 === 0 ? 1 : 0), 0); // Mask 0: (r+c)%2==0
        }
      }
    }
    const pad = 4, vb = N + pad * 2;
    let rects = `<rect width="${vb}" height="${vb}" fill="#fff"/>`;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (mat[r][c] === 1) rects += `<rect x="${c + pad}" y="${r + pad}" width="1" height="1" fill="#000"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges" role="img" aria-label="UPI QR">${rects}</svg>`;
  }

  function tokenizeInput(s) {
    return tokenize(stripNoise(s));
  }


  /* =====================================================================
   * v22: bug report auto-classifier, WA reminder delivery log, 90-day capacity
   * ===================================================================== */
  function classifyBugReport(text) {
    const t = String(text || "").toLowerCase();
    if (!t.trim()) return { category: "other", label: "Other", severity: "low" };
    if (/(upi|qr|gpay|phonepe|paytm|sms|payment|split|ஸ்கேன்)/i.test(t)) {
      return { category: "upi", label: "UPI / QR", severity: "high" };
    }
    if (/(save|சேமி|सेव|entry|பதிவு|record|lost|delete|அழி|crash|blank|freeze|hang|error|fail|save aagala|aagala)/i.test(t)) {
      return { category: "save", label: "Save / Entry", severity: "high" };
    }
    if (/(mic|voice|speak|மைக்|குரல்|பேசு|आवाज़|माइक|सुन)/i.test(t)) {
      return { category: "voice", label: "Voice / Mic", severity: "medium" };
    }
    if (/(lang|language|tamil|hindi|marathi|english|gujarati|telugu|kannada|malayalam|bengali|bhojpuri|awadhi|maithili|மொழி|भाषा|translat|overflow|cut|text)/i.test(t)) {
      return { category: "lang", label: "Language / UI", severity: "medium" };
    }
    if (/(backup|restore|whatsapp|remind|காப்பு|बैकअप|sync|cloud|import|export)/i.test(t)) {
      return { category: "backup", label: "Backup / WhatsApp", severity: "medium" };
    }
    if (/(install|update|offline|refresh|புதுப்ப|अपडेट|ஆஃப்லைன்)/i.test(t)) {
      return { category: "update", label: "Install / Update", severity: "medium" };
    }
    if (/(storage|full|slow|space|நினைவு|जगह|limit|500|90)/i.test(t)) {
      return { category: "storage", label: "Storage / Speed", severity: "high" };
    }
    return { category: "other", label: "Other", severity: "low" };
  }

  function makeBugReportRecord(input) {
    const inp = input || {};
    const text = String(inp.text || "").trim().slice(0, 1200);
    const cls = classifyBugReport(text);
    const errs = Array.isArray(inp.errorLogs) ? inp.errorLogs.slice(-15).map((e) => String(e || "").slice(0, 240)) : [];
    return {
      id: "bug-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
      at: new Date().toISOString(),
      text,
      category: cls.category,
      categoryLabel: cls.label,
      severity: errs.length > 0 && cls.severity === "low" ? "medium" : cls.severity,
      screen: String(inp.screen || "home").slice(0, 60),
      build: String(inp.build || "dev").slice(0, 24),
      lang: String(inp.lang || "ta").slice(0, 8),
      online: inp.online !== false,
      standalone: !!inp.standalone,
      storagePct: Number.isFinite(Number(inp.storagePct)) ? Math.round(Number(inp.storagePct) * 10) / 10 : 0,
      entryCount: Number.isFinite(Number(inp.entryCount)) ? Math.max(0, Math.floor(Number(inp.entryCount))) : 0,
      hasScreenshot: !!inp.hasScreenshot,
      device: String(inp.device || "").slice(0, 180),
      errorLogs: errs,
      status: inp.online === false ? "queued-offline" : "ready"
    };
  }

  function appendWaRemindLog(list, rec) {
    const cur = Array.isArray(list) ? list.filter((x) => x && typeof x === "object") : [];
    if (!rec || typeof rec !== "object") return cur.slice(-14);
    const status = /^(pending|opened|dismissed|failed|blocked)$/.test(String(rec.status || "")) ? String(rec.status) : "pending";
    const row = {
      at: rec.at || new Date().toISOString(),
      date: String(rec.date || todayISO()).slice(0, 10),
      time: String(rec.time || "").slice(0, 5),
      status,
      note: String(rec.note || "").slice(0, 80)
    };
    return cur.concat([row]).slice(-14);
  }

  function estimateRetentionCapacity(entryCount, currentBytes, limitBytes, dailyTarget) {
    const cnt = Number.isFinite(Number(entryCount)) && Number(entryCount) > 0 ? Math.floor(Number(entryCount)) : 0;
    const bytes = Number.isFinite(Number(currentBytes)) && Number(currentBytes) > 0 ? Number(currentBytes) : 0;
    const lim = Number.isFinite(Number(limitBytes)) && Number(limitBytes) > 0 ? Number(limitBytes) : STORAGE_LIMIT_BYTES;
    const perDay = Number.isFinite(Number(dailyTarget)) && Number(dailyTarget) > 0 ? Math.floor(Number(dailyTarget)) : 500;
    const avgBytes = cnt >= 10 ? Math.max(260, Math.min(2000, Math.round(bytes / cnt))) : 480;
    const target90Entries = perDay * 90;
    const est90Bytes = target90Entries * avgBytes;
    const lsSafeEntries = Math.max(0, Math.floor((lim * 0.85) / avgBytes));
    const needsIdbOrCloud = est90Bytes > lim * 0.85;
    return { avgBytes, target90Entries, est90Bytes, lsSafeEntries, needsIdbOrCloud, keepDays: 90 };
  }

  const api = {
    payKindOf, applyPayKind, voiceNeedsConfirm, createShakeDetector, shortcutRoute, normalizePayWords, GENERIC_PAY_ITEMS,
    foodKey,
    FOOD_KEYS,
    sha256Hex, hashSecret, normalizePin, normalizeAnswer, PIN_QUESTIONS, PIN_ITER, PIN_FREE_FAILS, PIN_RESET_WAIT_MS, PIN_SESSION_MS,
    createPinRecord, pinEnabled, verifyPin, verifyAnswer, replacePin, startPinReset, pinResetStatus, pinSessionValid, lockWaitMs,
    isTodayOwnEntry, pinRequiredFor,
    convertQty, stockItemByName, normalizeRecipes, setRecipe, linkLegacyStockMoves, desiredStockMoves, syncAutoStock, stockEffectsByEntry, negativeStock,
    backupFileName, buildBackupPayload, backupReminderDue, daysSinceBackup, isDailyBackupRemindDue, minutesSinceCutoff, normalizeWordFixes, applyWordFixes, migrateV10,
    AUDIT_MAX, auditDiff, makeAuditRecord, addAudit, gallaFigures, gallaDifference, gallaGet, gallaSet, gallaSummaryLines, GALLA_TEXT,
    rollingSummary, normalizeSuppliers, normalizeSupplierTx, addSupplier, addSupplierTx, removeSupplierTx, removeSupplier, supplierBalances,
    supplierTotalDue, supplierPaymentExpense, setMinAlert, isLowStock, estimateUnitCost, wasteStock, wasteMoves, removeWasteMove,
    COMBO_MAX, normalizeCombos, comboTotal,
    normalizeAttendance, nextAttendanceMark, attendanceMonthStats,
    parseUpiSms, planUpiClear30, migrateV11,
    parseTamilNumber,
    VOICE_CONFIRM_ABOVE,
    parseUtterance,
    parseUtterances,
    parsePairDeal,
    parseCommand,
    applySpokenMath,
    parsePayments,
    findUnitRate,
    fuzzyFixItems,
    matchKnownName,
    pickBestAlternative,
    personTotals,
    qtyUnitLabel,
    editDistance,
    itemLabel,
    unitLabel,
    speechLangFor,
    daySummaryTextLang,
    normalizeCommandText,
    parsedToEntry,
    VOICE,
    shouldRestartRecognition,
    voiceErrorCode,
    voiceTimeoutCode,
    shouldStopForInitialTimeout,
    shouldStopForSilence,
    voiceErrorMessage,
    unsupportedVoiceCode,
    computeAmount,
    computeTotals,
    computeTotalsRange,
    paymentBreakdown,
    createLedger,
    validateEntry,
    todayISO,
    calendarDay, setDayCutoff, getDayCutoff, normalizeCutoff, businessDayInfo,
    PAY_METHODS, normalizeKadanPay, kadanBalances, kadanBookV12, addKadanPayment, removeKadanPayment, setKadanPaymentDate, syncCreditFlags, migrateKadanPay,
    STORAGE_LIMIT_BYTES, storageUsage, storageLevel, formatBytes, compactSettings, archiveCutoff, archiveBefore,
    mergeBackups, parseBackupText, migrateV12,
    SHOP_PHOTO_MAX, cleanShopPhoto, cleanProfileText, shopInitial, greetText, installOfferDue, isIosSafari, profileNudgeDue,
    normalizeDate,
    roundMoney,
    newId,
    defaultMenu,
    defaultCostPrice,
    defaultStockItems,
    normalizeMenu,
    normalizeStockList,
    normalizeStaffList,
    loadShopExtras,
    stockIsUninitialized,
    lowStockItems,
    upsertStockItem,
    addStock,
    useStock,
    itemMargins,
    dayItemProfits,
    matchMenuItem,
    addStaff,
    editStaff,
    staffBalance,
    staffSummaries,
    recordWage,
    payWageRecord,
    removeWageRecord,
    normalizePayMode,
    payModeOf,
    nameKey,
    plainKey,
    phoneticKey,
    setPersonMerges,
    normalizePeopleMerges,
    canonicalPersonName,
    peopleIndex,
    suggestMerges,
    mergePeople,
    unmergePeople,
    markNotSame,
    itemWordKey,
    normalizeItemKinds,
    needsKindChoice,
    isSentenceItem,
    clipText,
    mergeEntryLists, purgeTombstones, splitTombstones,
    SHOP_TEMPLATES, shopTemplateList, shopTemplate, shopWizardNeeded, shopSubText, templateSub, applyShopTemplate, migrateV18, NOTE_DENOMS, countNotes, isWorkerMode, closeDayPlan, normalizeOwes, addOwe, removeOwe, personMoveKind, personTimeline, personBalances, twoWayTotals, filterPeople, personLedger,
    normalizeReminders, resolveDue, addReminder, markReminderDone, removeReminder, dueReminders, openReminderFor, daysBetweenISO,
    reminderMessage, whatsappUrl, normalizePhones, migrateV17,
    normalizeSpokenVerbs,
    extractDueHint,
    splitUnknownItems,
    applyKind,
    setItemKind,
    forgetItemKind,
    migrateV15,
    addDaysISO,
    startOfWeek,
    endOfWeek,
    startOfMonth,
    endOfMonth,
    kadanBook,
    saysCash,
    markKadanPaid,
    topSelling,
    toCSV,
    daySummaryText,
    searchEntries,
    parseUpiAmount,
    upiDifference,
    buildSplitPlan,
    waBackupSummary,
    dailyStreak,
    buildUpiUri,
    qrSvg,
    classifyBugReport,
    makeBugReportRecord,
    appendWaRemindLog,
    estimateRetentionCapacity,
    tokenize: function (s) {
      return tokenize(stripNoise(s));
    }
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.KadaiLogic = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
