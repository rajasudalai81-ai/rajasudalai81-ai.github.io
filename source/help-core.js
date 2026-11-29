/* Kadai Tracker — user manual (v13).
 * ONE file used by (a) the Help screen inside the app (help-core.js is loaded only when Help is opened),
 * (b) the printable manual help.html, (c) the guided demo ("Watch"), which drives a practice copy of the app
 * (index.html?demo=1) that keeps its data in memory only — real shop data is never touched.
 * Languages: ta / en / hi / mr. Non-English pages show the language big and a small English line under it. */
(function (root) {
  "use strict";
  var LANGS = ["ta", "en", "hi", "mr"];
  function t(ta, en, hi, mr) { return { ta: ta, en: en, hi: hi, mr: mr }; }

  /* Typed examples used by the demo (all of them are checked by the unit tests against the real parser). */
  var EX = {
    basic: t("தோசை 2 40", "dosa 2 40", "डोसा 2 40", "डोसा 2 40"),
    podu: t("500 போடு", "500 add", "500 डालो", "500 टाका"),
    kazhi: t("300 கழி", "300 minus", "300 खर्च", "300 वजा"),
    multi: t("டீ 10 ரூபாய், வடை 15 ரூபாய்", "tea 10 rupees, vada 15 rupees", "चाय 10 रुपये, वड़ा 15 रुपये", "चहा 10 रुपये, वडा 15 रुपये"),
    name: t("100 டீ Ravi பேருக்கு", "100 tea Ravi peruku", "100 चाय Ravi ke naam", "100 चहा Ravi च्या नावावर"),
    credit: t("கடன் Ravi தோசை 2 40", "kadan Ravi dosa 2 40", "उधार Ravi dosa 2 40", "उधारी Ravi dosa 2 40"),
    kg: t("தக்காளி 3 கிலோ 90 ரூபாய்", "tomato 3 kg 90 rupees", "टमाटर 3 किलो 90 रुपये", "टोमॅटो 3 किलो 90 रुपये"),
    math: t("50 பெருக்கு 3 டீ", "50 into 3 tea", "50 गुणा 3 चाय", "50 गुणा 3 चहा")
  };
  /* what each example must parse to (unit-tested): [number of entries, total amount, type of first entry] */
  var EX_EXPECT = {
    basic: [1, 80, "income"], podu: [1, 500, "income"], kazhi: [1, 300, "expense"], multi: [2, 25, "income"],
    name: [1, 100, "income"], credit: [1, 80, "income"], kg: [1, 90, "expense"], math: [1, 150, "income"]
  };

  var SECTIONS = [
    /* ------------------------------------------------------------ 1 */
    { id: "setup", icon: "🛠️", demo: true,
      title: t("முதல் அமைப்பு", "First setup", "पहली सेटिंग", "पहिली सेटिंग"),
      lead: t("ஒரு முறை மட்டும் செய்யுங்கள். 5 நிமிடம் போதும்.", "Do this once. It takes 5 minutes.", "बस एक बार करें। 5 मिनट काफी हैं।", "फक्त एकदाच करा. ५ मिनिटे पुरेशी आहेत."),
      shot: { at: 1, marks: [1, 4] },
      steps: [
        { x: t("மேலே ⚙ பொத்தானைத் தட்டுங்கள். அமைப்புகள் திறக்கும்.", "Tap the ⚙ button at the top. Settings open.", "ऊपर ⚙ बटन दबाएँ। सेटिंग्स खुलेंगी।", "वरचे ⚙ बटण दाबा. सेटिंग्ज उघडतील."),
          sel: "#btnSettings", "do": ["click", "#btnSettings"] },
        { x: t("மொழியைத் தேர்ந்தெடுங்கள். முழு ஆப்பும் அந்த மொழியில் மாறும்.", "Pick your language. The whole app changes to it.", "अपनी भाषा चुनें। पूरा ऐप उसी भाषा में बदल जाएगा।", "तुमची भाषा निवडा. संपूर्ण ॲप त्या भाषेत बदलेल."),
          sel: "#setLangGrid" },
        { x: t("PIN: 4 இலக்க PIN வையுங்கள். அப்போது பழைய பதிவு, இருப்பு, அமைப்புகளை நீங்கள் மட்டுமே மாற்றலாம். மறந்தால் உதவ ஒரு ரகசிய பதிலும் வையுங்கள்.",
                "PIN: set a 4-digit PIN. Then only you can change old entries, stock and settings. Also give a secret answer, to help if you forget the PIN.",
                "PIN: 4 अंकों का PIN लगाएँ। तब पुरानी एंट्री, स्टॉक और सेटिंग्स सिर्फ आप बदल सकेंगे। PIN भूल जाएँ तो काम आने के लिए एक गुप्त जवाब भी रखें।",
                "PIN: ४ अंकी PIN लावा. मग जुन्या नोंदी, साठा आणि सेटिंग्ज फक्त तुम्हीच बदलू शकता. PIN विसरलात तर उपयोगी पडण्यासाठी एक गुप्त उत्तरही ठेवा."),
          sel: "#btnPinSet" },
        { x: t("கடை நாள் முடியும் நேரம்: இரவு 12 மணிக்குப் பிறகும் வேலை செய்தால் 3:00 AM வையுங்கள். அதுவரை போடும் விற்பனை முந்தைய நாளிலேயே சேரும்.",
                "Business day ends at: if you work after 12 midnight, keep 3:00 AM. Sales until then stay on the same day.",
                "दिन खत्म होने का समय: आप रात 12 बजे के बाद भी काम करते हैं तो 3:00 AM रखें। तब तक की बिक्री उसी दिन में जुड़ेगी।",
                "दिवस संपण्याची वेळ: रात्री १२ नंतरही काम करत असाल तर ३:०० AM ठेवा. तोपर्यंतची विक्री त्याच दिवशी जमा होईल."),
          sel: "#setCutoff" },
        { x: t("தீம்: மேலே 🌙 / ☀️ தட்டினால் இருட்டு / வெளிச்சம் மாறும். இங்கே 'வெளிச்சம் / இருட்டு / தானியங்கி' (போன் அமைப்பு) மற்றும் ஒரு நிறம் (பழுப்பு, பச்சை, நீலம், மெரூன்) தேர்ந்தெடுக்கலாம். இந்த போனில் நினைவில் இருக்கும்.",
                "Theme: tap 🌙 / ☀️ at the top to switch dark and light. Here you can pick Light, Dark or Auto (follows the phone) and a colour (Brown, Green, Blue or Maroon). It is remembered on this phone.",
                "थीम: ऊपर 🌙 / ☀️ दबाने से गहरा/हल्का बदलता है। यहाँ 'हल्का / गहरा / ऑटो' (फ़ोन सेटिंग) और एक रंग (भूरा, हरा, नीला, मैरून) चुन सकते हैं। यह इस फ़ोन में याद रहता है।",
                "थीम: वर 🌙 / ☀️ दाबल्यास गडद/उजळ बदलते. इथे 'उजळ / गडद / ऑटो' (फोन सेटिंग) आणि एक रंग (तपकिरी, हिरवा, निळा, मरून) निवडता येतो. हे या फोनमध्ये लक्षात राहते."),
          sel: "#themeBox", "do": ["click", '[data-theme-mode="dark"]'] },
        { x: t("மெனு விலைகள்: ஒவ்வொரு பொருளின் விலையையும் மாற்றலாம். படப் பொத்தான்கள் இந்த விலையைப் பயன்படுத்தும்.",
                "Menu prices: change the price of each item. The picture buttons use these prices.",
                "मेन्यू के दाम: हर चीज़ का दाम बदल सकते हैं। फोटो वाले बटन यही दाम इस्तेमाल करते हैं।",
                "मेनू दर: प्रत्येक पदार्थाची किंमत बदलू शकता. चित्र बटणे हीच किंमत वापरतात."),
          sel: "#menuEditor" },
        { x: t("காம்போ பொத்தான் (விரும்பினால்): 3 வரை வைக்கலாம், எ.கா. '2 இட்லி + டீ'. ஒரு தட்டலில் எல்லாம் பதிவாகும்.",
                "Combo buttons (optional): make up to 3, like '2 Idli + Tea'. One tap adds everything.",
                "कॉम्बो बटन (चाहें तो): 3 तक बनाएँ, जैसे '2 इडली + चाय'। एक टैप में सब जुड़ जाएगा।",
                "कॉम्बो बटण (हवे तर): ३ पर्यंत बनवा, उदा. '२ इडली + चहा'. एका टॅपमध्ये सर्व नोंदवले जाईल."),
          sel: "#addCombo" },
        { x: t("கடைசியில் 'சேமி' தட்டுங்கள்.", "At the end, tap Save.", "आख़िर में 'सेव' दबाएँ।", "शेवटी 'जतन' दाबा."),
          sel: "#saveSettings", "do": ["click", "#saveSettings"] },
        { x: t("கீழே 'கடை' தாவல்: இருப்பு, செய்முறை, லாபம், ஊழியர், சப்ளையர் எல்லாம் இங்கே.", "The 'Shop' tab at the bottom: stock, recipes, profit, staff and suppliers are all here.", "नीचे 'दुकान' टैब: स्टॉक, रेसिपी, मुनाफा, स्टाफ और सप्लायर सब यहीं हैं।", "खाली 'दुकान' टॅब: साठा, कृती, नफा, कर्मचारी आणि पुरवठादार सर्व इथे आहेत."),
          sel: "#navShop", "do": ["click", "#navShop"] },
        { x: t("செய்முறை: ஒரு இட்லி / டீக்கு எவ்வளவு மாவு, பால் ஆகும் என்று சொல்லுங்கள். அப்போது இருப்பு தானாகக் குறையும்.",
                "Recipes: tell the app how much batter or milk one idli or tea uses. Then stock goes down by itself.",
                "रेसिपी: एक इडली या चाय में कितना आटा/दूध लगता है, बताएँ। फिर स्टॉक अपने-आप घटेगा।",
                "कृती: एक इडली किंवा चहाला किती पीठ/दूध लागते ते सांगा. मग साठा आपोआप कमी होईल."),
          sel: '#shopSub [data-shop="recipes"]', "do": ["click", '#shopSub [data-shop="recipes"]'] },
        { x: t("இருப்பு: ஒவ்வொரு பொருளுக்கும் 'குறைந்தபட்சம்' வையுங்கள் (✏️). அதற்குக் கீழே போனால் சிவப்பு LOW தெரியும்.",
                "Stock: set a 'minimum' for each item (✏️). Below it you see a red LOW sign.",
                "स्टॉक: हर चीज़ का 'कम से कम' लेवल रखें (✏️)। उससे नीचे जाने पर लाल LOW दिखेगा।",
                "साठा: प्रत्येक वस्तूची 'किमान' पातळी ठेवा (✏️). त्याखाली गेल्यास लाल LOW दिसेल."),
          sel: '#shopSub [data-shop="stock"]', "do": ["click", '#shopSub [data-shop="stock"]'] }
      ],
      tips: [t("எல்லாவற்றையும் பின்னாலும் மாற்றலாம்.", "You can change all of this later.", "यह सब बाद में भी बदल सकते हैं।", "हे सर्व नंतरही बदलता येते."),
        t("படங்கள்: இட்லி, தோசை, வடை, பரோட்டா, பொங்கல், ஆப்பம், பூரி, டீ, காபி — பெயர் எழுதினால் சிறு படம் தானாக வரும்; படம் இல்லாத பொருளுக்கு சாதாரண தட்டு / கூடை ஐகான் வரும்.",
          "Pictures: idli, dosa, vada, parotta, pongal, appam, poori, tea and coffee get a small picture by name; other items get a plain plate / basket icon.",
          "तस्वीरें: इडली, डोसा, वड़ा, पराठा, पोंगल, अप्पम, पूरी, चाय, कॉफ़ी — नाम लिखते ही छोटी तस्वीर आ जाती है; बाकी चीज़ों के लिए सादा थाली / टोकरी का आइकन।",
          "चित्रे: इडली, डोसा, वडा, पराठा, पोंगल, आप्पम, पुरी, चहा, कॉफी — नाव लिहिताच लहान चित्र येते; इतर वस्तूंसाठी साधा ताट / टोपलीचा आयकॉन.")]
    },
    /* ------------------------------------------------------------ 2 */
    { id: "typing", icon: "⌨️", demo: true,
      title: t("டைப் செய்து பதிவு", "Add a sale or expense", "टाइप करके एंट्री", "टाइप करून नोंद"),
      lead: t("பொத்தானைத் தட்டுங்கள் அல்லது ஒரு வரி எழுதுங்கள்.", "Tap a button, or type one line.", "बटन दबाएँ, या एक लाइन लिखें।", "बटण दाबा किंवा एक ओळ लिहा."),
      shot: { at: 0, marks: [0, 1, 2] },
      steps: [
        { x: t("எளிய வழி: படப் பொத்தானைத் தட்டுங்கள். ஒரு தட்டல் = ஒன்று விற்பனை.", "Easiest way: tap a picture button. One tap = one sold.", "सबसे आसान: फोटो वाला बटन दबाएँ। एक टैप = एक बिका।", "सर्वात सोपे: चित्र बटण दाबा. एक टॅप = एक विकले."),
          sel: "#menuGrid", "do": ["click", '[data-menu="idli"]'] },
        { x: t("மேலே வரவு உடனே கூடும். வரவு − செலவு = லாபம்.", "The Income at the top goes up at once. Income − Expense = Profit.", "ऊपर आय तुरंत बढ़ती है। आय − खर्च = मुनाफा।", "वर जमा लगेच वाढते. जमा − खर्च = नफा."),
          sel: ".totals" },
        { x: t("அல்லது இந்தப் பெட்டியில் ஒரு வரி எழுதுங்கள். எ.கா: 'தோசை 2 40' = 2 தோசை, ஒன்று ₹40.", "Or type one line in this box. Example: 'dosa 2 40' = 2 dosa, ₹40 each.", "या इस बॉक्स में एक लाइन लिखें। जैसे: 'डोसा 2 40' = 2 डोसा, ₹40 एक।", "किंवा या बॉक्समध्ये एक ओळ लिहा. उदा: 'डोसा 2 40' = २ डोसा, प्रत्येकी ₹४०."),
          sel: "#quickEntry", "do": [["type", "#quickEntry", EX.basic], ["click", "#quickBtn"]] },
        { x: t("சேமிக்கப்பட்டது! கீழே 'செயல்தவிர்' (Undo) 5 வினாடி தெரியும். தவறு என்றால் தட்டுங்கள்.", "Saved! An Undo button shows for 5 seconds. Tap it if it was a mistake.", "सेव हो गया! नीचे 5 सेकंड 'वापस' (Undo) दिखता है। गलती हो तो दबाएँ।", "जतन झाले! खाली ५ सेकंद 'परत' (Undo) दिसते. चूक असेल तर दाबा."),
          sel: "#toast" },
        { x: t("செலவு எழுத 'கழி' சேர்க்கவும். எ.கா: '300 கழி' = ₹300 செலவு.", "For a spend, add the word 'minus'. Example: '300 minus' = ₹300 expense.", "खर्च के लिए 'खर्च' शब्द जोड़ें। जैसे: '300 खर्च' = ₹300 का खर्च।", "खर्चासाठी 'वजा' शब्द जोडा. उदा: '300 वजा' = ₹३०० खर्च."),
          sel: "#quickEntry", "do": [["closeAll"], ["type", "#quickEntry", EX.kazhi], ["click", "#quickBtn"]] },
        { x: t("செலவு மொத்தம் கூடும்; லாபம் குறையும்.", "The Expense total goes up and Profit comes down.", "खर्च का जोड़ बढ़ता है और मुनाफा घटता है।", "खर्चाचा एकूण वाढतो आणि नफा कमी होतो."),
          sel: ".totals" },
        { x: t("வேறு விவரம் வேண்டுமா (UPI, கடன், பெயர், குறிப்பு)? '+' தட்டி முழு படிவத்தைத் திறக்கவும்.", "Need more details (UPI, credit, name, note)? Tap '+' to open the full form.", "और जानकारी चाहिए (UPI, उधार, नाम, नोट)? '+' दबाकर पूरा फ़ॉर्म खोलें।", "अधिक तपशील हवा (UPI, उधारी, नाव, टीप)? '+' दाबून पूर्ण फॉर्म उघडा."),
          sel: "#btnAdd", "do": [["closeAll"]] }
      ],
      tips: [t("எந்த வழியிலும் பதிவு உடனே சேமிக்கப்படும்.", "Whichever way you use, the entry is saved at once.", "जिस भी तरीके से लिखें, एंट्री तुरंत सेव हो जाती है।", "कोणत्याही मार्गाने नोंद लगेच जतन होते.")]
    },
    /* ------------------------------------------------------------ 3 */
    { id: "voice", icon: "🎤", demo: true,
      title: t("குரலில் பதிவு", "Voice entry", "आवाज़ से एंट्री", "आवाजाने नोंद"),
      lead: t("பேசுங்கள், ஆப் எழுதிக்கொள்ளும். (Android Chrome)", "Speak and the app writes it. (Android Chrome)", "बोलें, ऐप लिख लेगा। (Android Chrome)", "बोला, ॲप लिहून घेईल. (Android Chrome)"),
      shot: { at: 0, marks: [0, 8] },
      steps: [
        { x: t("பெரிய நீல மைக்கைத் தட்டுங்கள். பிறகு ஒரு வாக்கியம் பேசுங்கள்.", "Tap the big blue mic. Then say one sentence.", "बड़ा नीला माइक दबाएँ। फिर एक वाक्य बोलें।", "मोठा निळा माइक दाबा. मग एक वाक्य बोला."),
          sel: "#micBig" },
        { x: t("முதல் முறை: 'மைக்கை அனுமதிக்கவா?' என்று கேட்கும் → 'Allow' தட்டுங்கள். தவறி 'Block' தட்டினால்: முகவரிப் பட்டியில் 🔒 → அனுமதிகள் → மைக்ரோஃபோன் → Allow.",
                "First time: Chrome asks 'Allow microphone?' → tap Allow. If you tapped Block by mistake: tap 🔒 next to the address → Permissions → Microphone → Allow.",
                "पहली बार: 'माइक की अनुमति दें?' पूछेगा → Allow दबाएँ। गलती से Block दब गया: पते के पास 🔒 → अनुमतियाँ → माइक्रोफ़ोन → Allow।",
                "पहिल्यांदा: 'माइकला परवानगी द्यायची?' विचारेल → Allow दाबा. चुकून Block दाबले तर: पत्त्याजवळ 🔒 → परवानग्या → मायक्रोफोन → Allow."),
          sel: "#micBig" },
        { x: t("வரவு: எண் + 'போடு'. '500 போடு' = ₹500 வரவு.", "Income: a number + 'add'. '500 add' = ₹500 income.", "आय: संख्या + 'डालो'। '500 डालो' = ₹500 की आय।", "जमा: संख्या + 'टाका'. '500 टाका' = ₹५०० जमा."),
          sel: "#quickEntry", "do": [["type", "#quickEntry", EX.podu], ["click", "#quickBtn"]] },
        { x: t("செலவு: எண் + 'கழி'. '300 கழி' = ₹300 செலவு.", "Expense: a number + 'minus'. '300 minus' = ₹300 expense.", "खर्च: संख्या + 'खर्च'। '300 खर्च' = ₹300 का खर्च।", "खर्च: संख्या + 'वजा'. '300 वजा' = ₹३०० खर्च."),
          sel: "#quickEntry", "do": [["closeAll"], ["type", "#quickEntry", EX.kazhi], ["click", "#quickBtn"]] },
        { x: t("ஒரே வாக்கியத்தில் பல பதிவு: காற்புள்ளியால் பிரியுங்கள். 'டீ 10 ரூபாய், வடை 15 ரூபாய்' = 2 பதிவு.", "Many entries in one sentence: separate with commas. 'tea 10 rupees, vada 15 rupees' = 2 entries.", "एक वाक्य में कई एंट्री: कॉमा से अलग करें। 'चाय 10 रुपये, वड़ा 15 रुपये' = 2 एंट्री।", "एका वाक्यात अनेक नोंदी: स्वल्पविरामाने वेगळे करा. 'चहा 10 रुपये, वडा 15 रुपये' = २ नोंदी."),
          sel: "#quickEntry", "do": [["closeAll"], ["type", "#quickEntry", EX.multi], ["click", "#quickBtn"]] },
        { x: t("பெயர்: '100 டீ Ravi பேருக்கு' — Ravi பெயரில் பதிவாகும். 'கடன்' சொன்னால் கடன் புத்தகத்தில் சேரும்.", "Names: '100 tea Ravi peruku' saves Ravi's name. Say 'kadan' to put it in the credit book.", "नाम: '100 चाय Ravi ke naam' — Ravi के नाम से दर्ज होगा। 'उधार' कहें तो उधार खाते में जाएगा।", "नाव: '100 चहा Ravi च्या नावावर' — Ravi च्या नावे नोंद होईल. 'उधारी' म्हटले तर उधारी वहीत जाईल."),
          sel: "#quickEntry", "do": [["closeAll"], ["type", "#quickEntry", EX.name], ["click", "#quickBtn"]] },
        { x: t("கிலோ: 'தக்காளி 3 கிலோ 90 ரூபாய்' = 3 கிலோ தக்காளி, ₹90 செலவு.", "Kilos: 'tomato 3 kg 90 rupees' = 3 kg tomato, ₹90 expense.", "किलो: 'टमाटर 3 किलो 90 रुपये' = 3 किलो टमाटर, ₹90 खर्च।", "किलो: 'टोमॅटो 3 किलो 90 रुपये' = ३ किलो टोमॅटो, ₹९० खर्च."),
          sel: "#quickEntry", "do": [["closeAll"], ["type", "#quickEntry", EX.kg], ["click", "#quickBtn"]] },
        { x: t("கணக்கு: '50 பெருக்கு 3 டீ' = 50 × 3 = ₹150. (கூட்டு, கழி, வகு-வும் சொல்லலாம்.)", "Maths: '50 into 3 tea' = 50 × 3 = ₹150. (You can also say plus, minus, divide.)", "गणित: '50 गुणा 3 चाय' = 50 × 3 = ₹150। (जोड़, घटा, भाग भी बोल सकते हैं।)", "गणित: '50 गुणा 3 चहा' = 50 × 3 = ₹१५०. (बेरीज, वजाबाकी, भागाकारही बोलता येतो.)"),
          sel: "#quickEntry", "do": [["closeAll"], ["type", "#quickEntry", EX.math], ["click", "#quickBtn"]] },
        { x: t("குரல் சரியாக வரவில்லையா? அதே வாக்கியத்தை இந்தப் பெட்டியில் டைப் செய்யுங்கள். 'சரிபாருங்கள்' என்று வந்தால் ✏️ தட்டிப் பாருங்கள்.", "Voice not working? Type the same sentence in this box. If it says 'Please check', tap ✏️ and look.", "आवाज़ ठीक नहीं आ रही? वही वाक्य इस बॉक्स में टाइप करें। 'कृपया देखें' आए तो ✏️ दबाकर जाँचें।", "आवाज नीट येत नाही? तेच वाक्य या बॉक्समध्ये टाइप करा. 'कृपया तपासा' आले तर ✏️ दाबून पाहा."),
          sel: "#quickEntry", "do": [["closeAll"]] }
      ],
      tips: [t("சத்தமான இடத்தில் 'அழுத்திப் பிடித்துப் பேசு' (Settings) பயன்படுத்துங்கள்; போனை வாய்க்கு அருகில் வையுங்கள்.", "In a noisy place use 'Hold to talk' (Settings) and keep the phone close to your mouth.", "शोर वाली जगह 'दबाकर बोलें' (सेटिंग्स) इस्तेमाल करें और फोन मुँह के पास रखें।", "गोंगाटात 'दाबून बोला' (सेटिंग्ज) वापरा आणि फोन तोंडाजवळ धरा."),
              t("இந்த டெமோவில் மைக் இல்லை; அதே வாக்கியங்களை டைப் செய்து காட்டுகிறோம்.", "The demo has no mic; it types the same sentences for you.", "इस डेमो में माइक नहीं है; यही वाक्य टाइप करके दिखाए जाते हैं।", "या डेमोमध्ये माइक नाही; तीच वाक्ये टाइप करून दाखवतो.")]
    },
    /* ------------------------------------------------------------ 4 */
    { id: "undo", icon: "↩️", demo: true,
      title: t("செயல்தவிர், திருத்து, நீக்கு", "Undo, edit, delete", "वापस, बदलें, हटाएँ", "परत, बदला, काढा"),
      lead: t("தவறு நடந்தால் பயப்பட வேண்டாம். எல்லாவற்றையும் சரி செய்யலாம்.", "Made a mistake? No problem. Everything can be fixed.", "गलती हो गई? कोई बात नहीं। सब ठीक हो सकता है।", "चूक झाली? हरकत नाही. सर्व दुरुस्त करता येते."),
      shot: { at: 3, marks: [3, 5], scroll: "#entryList .row" },
      steps: [
        { x: t("ஒவ்வொரு பதிவுக்குப் பிறகும் கீழே 'செயல்தவிர்' 5 வினாடி தெரியும்.", "After every save, an Undo button shows at the bottom for 5 seconds.", "हर एंट्री के बाद नीचे 5 सेकंड 'वापस' (Undo) दिखता है।", "प्रत्येक नोंदीनंतर खाली ५ सेकंद 'परत' (Undo) दिसते."),
          sel: "#menuGrid", "do": [["click", '[data-menu="vada"]']] },
        { x: t("'செயல்தவிர்' தட்டினால் அந்தப் பதிவு முழுதும் போகும் (பல வரி பதிவும் ஒன்றாக).", "Tap Undo and that whole save goes away (even a many-line one).", "'वापस' दबाने पर वह पूरी एंट्री हट जाती है (कई लाइन वाली भी एक साथ)।", "'परत' दाबल्यास ती संपूर्ण नोंद जाते (अनेक ओळींची सुद्धा एकत्र)."),
          sel: "#toastUndo", "do": [["click", "#toastUndo"]] },
        { x: t("பழைய பதிவுகள் கீழே பட்டியலில் இருக்கும்.", "Older entries are in the list below.", "पुरानी एंट्री नीचे सूची में हैं।", "जुन्या नोंदी खाली यादीत आहेत."),
          sel: "#entryList .row" },
        { x: t("✏️ தட்டி மாற்றுங்கள்: தொகை, பொருள், கட்டண முறை, நாள்.", "Tap ✏️ to change: amount, item, payment type, day.", "✏️ दबाकर बदलें: रकम, चीज़, भुगतान का तरीका, दिन।", "✏️ दाबून बदला: रक्कम, वस्तू, पेमेंट प्रकार, दिवस."),
          sel: "#entryList .btn-edit", "do": [["click", "#entryList .btn-edit"]] },
        { x: t("மாற்றி 'சேமி' தட்டுங்கள்.", "Change it, then tap Save.", "बदलकर 'सेव' दबाएँ।", "बदलून 'जतन' दाबा."),
          sel: "#saveBtn", "do": [["type", "#fldAmount", "120"], ["click", "#saveBtn"]] },
        { x: t("🗑️ தட்டினால் 'நிச்சயமா?' என்று கேட்கும். PIN இருந்தால் பழைய பதிவுக்கு PIN கேட்கும்.", "🗑️ asks 'Are you sure?' first. With a PIN set, old entries ask for the PIN.", "🗑️ दबाने पर पहले 'पक्का?' पूछता है। PIN हो तो पुरानी एंट्री के लिए PIN माँगेगा।", "🗑️ दाबल्यावर आधी 'नक्की?' विचारते. PIN असेल तर जुन्या नोंदीला PIN विचारतो."),
          sel: "#entryList .btn-del", "do": [["click", "#entryList .btn-del"]] },
        { x: t("'ஆம்' என்றால் மட்டுமே நீங்கும். இல்லை என்றால் ஒன்றும் ஆகாது.", "Only 'Yes' deletes it. If you say no, nothing happens.", "सिर्फ 'हाँ' दबाने पर ही हटेगा। नहीं कहें तो कुछ नहीं होगा।", "फक्त 'हो' म्हटले तरच काढले जाते. नाही म्हटले तर काही होत नाही."),
          sel: "#cancelDelete", "do": [["click", "#cancelDelete"]] }
      ],
      tips: [t("அமைப்புகள் → 'திருத்தம் / நீக்கம் வரலாறு' — யார், எப்போது எதை மாற்றினார் என்று பார்க்கலாம்.", "Settings → 'Edit & delete log' shows who changed what, and when.", "सेटिंग्स → 'बदलाव और हटाने का लॉग' — किसने कब क्या बदला, दिखता है।", "सेटिंग्ज → 'बदल आणि काढण्याची नोंद' — कोणी कधी काय बदलले ते दिसते.")]
    },
    /* ------------------------------------------------------------ 5 */
    { id: "kadan", icon: "📒", demo: true,
      title: t("கடன் (கடன் புத்தகம்)", "Customer credit (kadan)", "ग्राहक उधार", "ग्राहक उधारी"),
      lead: t("வாடிக்கையாளர் பிறகு தருவார்? கடன் புத்தகத்தில் எழுதுங்கள்; கொஞ்சம் கொஞ்சமாக வாங்கலாம்.", "Customer will pay later? Write it in the credit book. You can take the money in parts.", "ग्राहक बाद में देगा? उधार खाते में लिखें। पैसे थोड़ा-थोड़ा करके ले सकते हैं।", "ग्राहक नंतर देणार? उधारी वहीत लिहा. पैसे थोडे थोडे करून घेता येतात."),
      shot: { at: 4, marks: [4, 5, 6] },
      steps: [
        { x: t("'கடன்' + பெயர் + பொருள் எழுதுங்கள். எ.கா: 'கடன் Ravi தோசை 2 40' = ₹80 கடன்.", "Type 'kadan' + name + item. Example: 'kadan Ravi dosa 2 40' = ₹80 credit.", "'उधार' + नाम + चीज़ लिखें। जैसे: 'उधार Ravi dosa 2 40' = ₹80 उधार।", "'उधारी' + नाव + वस्तू लिहा. उदा: 'उधारी Ravi dosa 2 40' = ₹८० उधारी."),
          sel: "#quickEntry", "do": [["type", "#quickEntry", EX.credit], ["click", "#quickBtn"], ["closeAll"]] },
        { x: t("கீழே 'கடன்' தாவலைத் திறங்கள்.", "Open the 'Credit' tab at the bottom.", "नीचे 'उधार' टैब खोलें।", "खाली 'उधारी' टॅब उघडा."),
          sel: "#navKadan", "do": [["click", "#navKadan"]] },
        { x: t("ஒவ்வொரு வாடிக்கையாளருக்கும் எவ்வளவு பாக்கி என்று தெரியும்.", "You see how much each customer still owes.", "हर ग्राहक का बाकी पैसा यहाँ दिखता है।", "प्रत्येक ग्राहकाचे बाकी पैसे इथे दिसतात."),
          sel: "#kadanList .card" },
        { x: t("பணம் வாங்கினீர்களா? 'பணம் பெற்றது' தட்டுங்கள்.", "Got some money? Tap 'Receive payment'.", "पैसे मिले? 'पैसा मिला' दबाएँ।", "पैसे मिळाले? 'पैसे मिळाले' दाबा."),
          sel: '[data-paid="Ravi"]', "do": [["click", '[data-paid="Ravi"]']] },
        { x: t("இப்போது கிடைத்த தொகையை எழுதுங்கள். மொத்தத்தை விடக் குறைவாகவும் இருக்கலாம்.", "Type the amount you got now. It can be less than the total.", "अभी जितना मिला वह रकम लिखें। कुल से कम भी हो सकती है।", "आता मिळालेली रक्कम लिहा. एकूणपेक्षा कमी असली तरी चालते."),
          sel: "#payAmt", "do": [["type", "#payAmt", "50"]] },
        { x: t("ரொக்கமா, UPI-யா என்று தேர்ந்தெடுங்கள். ரொக்கம் மட்டுமே கல்லாவில் சேரும்.", "Choose Cash or UPI. Only cash goes into the cash box (galla).", "नकद या UPI चुनें। सिर्फ नकद गल्ले में जुड़ता है।", "रोख की UPI निवडा. फक्त रोख गल्ल्यात जमा होते."),
          sel: "#payViaSeg" },
        { x: t("'பணத்தைச் சேமி' தட்டுங்கள். பாக்கி குறையும் (₹80 − ₹50 = ₹30).", "Tap 'Save payment'. The balance goes down (₹80 − ₹50 = ₹30).", "'पैसे सेव करें' दबाएँ। बाकी घट जाएगा (₹80 − ₹50 = ₹30)।", "'पैसे जतन करा' दाबा. बाकी कमी होईल (₹८० − ₹५० = ₹३०)."),
          sel: '#dlgActions [data-dlgact="1"]', "do": [["click", '#dlgActions [data-dlgact="1"]']] },
        { x: t("பெயருக்குக் கீழே பணம் வாங்கிய வரலாறு தெரியும். பாக்கி ₹0 ஆனதும் பெயர் மறையும்.", "The payment history shows under the name. When the balance is ₹0, the name goes away.", "नाम के नीचे पैसे मिलने का इतिहास दिखता है। बाकी ₹0 होते ही नाम हट जाता है।", "नावाखाली पैसे मिळाल्याचा इतिहास दिसतो. बाकी ₹० झाले की नाव निघून जाते."),
          sel: "#kadanList .pay-hist" }
      ],
      tips: [t("கடன் விற்பனை அன்றே வரவில் சேரும்; ஆனால் கல்லாவில் பணம் வரும்போதுதான் சேரும்.", "A credit sale counts as income on its day, but it goes into the cash box only when the money comes.", "उधार की बिक्री उसी दिन आय में गिनी जाती है, पर गल्ले में तभी जुड़ती है जब पैसे आते हैं।", "उधारीची विक्री त्याच दिवशी जमेत धरली जाते, पण गल्ल्यात पैसे आले तरच जमा होते.")]
    },
    /* ------------------------------------------------------------ 6 */
    { id: "suppliers", icon: "🚚", demo: true,
      title: t("சப்ளையர் பாக்கி", "Suppliers (what you owe)", "सप्लायर का बकाया", "पुरवठादाराची बाकी"),
      lead: t("பால்காரர், காய்கறிக்காரருக்குத் தர வேண்டிய பணம். பகுதியாகவும் கொடுக்கலாம்.", "Money you owe the milk man or vegetable man. You can pay in parts.", "दूधवाले, सब्ज़ीवाले को देना बाकी पैसा। थोड़ा-थोड़ा देकर भी चुका सकते हैं।", "दूधवाला, भाजीवाल्याला देणे असलेले पैसे. थोडे थोडे देऊनही फेडता येतात."),
      shot: { at: 3, marks: [3, 4] },
      steps: [
        { x: t("'கடை' தாவலைத் திறங்கள்.", "Open the 'Shop' tab.", "'दुकान' टैब खोलें।", "'दुकान' टॅब उघडा."),
          sel: "#navShop", "do": [["click", "#navShop"]] },
        { x: t("'சப்ளையர்' தட்டுங்கள். புதியவரைச் சேர்க்க '+' தட்டுங்கள் (பெயர், போன்).", "Tap 'Suppliers'. To add a new one, tap '+' (name, phone).", "'सप्लायर' दबाएँ। नया जोड़ने के लिए '+' दबाएँ (नाम, फोन)।", "'पुरवठादार' दाबा. नवीन जोडण्यासाठी '+' दाबा (नाव, फोन)."),
          sel: '#shopSub [data-shop="suppliers"]', "do": [["click", '#shopSub [data-shop="suppliers"]']] },
        { x: t("ஒருவரைத் தட்டித் திறங்கள். எவ்வளவு பாக்கி என்று தெரியும்.", "Tap a supplier to open. You see how much you still owe.", "किसी सप्लायर को दबाकर खोलें। कितना बाकी है, दिखेगा।", "एखाद्या पुरवठादाराला दाबून उघडा. किती बाकी आहे ते दिसेल."),
          sel: '[data-sup="s1"]', "do": [["click", '[data-sup="s1"]']] },
        { x: t("'+ பில்': பொருள் வாங்கினீர்கள், பணம் பிறகு. பாக்கி கூடும்.", "'+ Bill': you took goods and will pay later. The balance goes up.", "'+ बिल': माल लिया, पैसे बाद में। बकाया बढ़ता है।", "'+ बिल': माल घेतला, पैसे नंतर. बाकी वाढते."),
          sel: "#btnSupBill" },
        { x: t("'+ கொடுத்தது': பணம் கொடுத்தீர்கள். கொஞ்சமாகவும் கொடுக்கலாம்; பாக்கி குறையும்.", "'+ Paid': you gave money. A part is fine; the balance goes down.", "'+ दिया': पैसे दिए। थोड़े भी चलेंगे; बकाया घटेगा।", "'+ दिले': पैसे दिले. थोडे दिले तरी चालेल; बाकी कमी होईल."),
          sel: "#btnSupPay", "do": [["click", "#btnSupPay"], ["type", "#supTxAmount", "200"]] },
        { x: t("ரொக்கமா, UPI-யா என்று தேர்ந்தெடுங்கள். ரொக்கம் கல்லாவிலிருந்து கழியும்.", "Choose Cash or UPI. Cash comes out of the cash box (galla).", "नकद या UPI चुनें। नकद गल्ले से घटता है।", "रोख की UPI निवडा. रोख गल्ल्यातून वजा होते."),
          sel: "#supTxMethod" },
        { x: t("'செலவாகவும் பதிவு செய்' — இந்தச் செலவை இன்னும் எழுதவில்லை என்றால் மட்டும் டிக் செய்யுங்கள்; இல்லையென்றால் இருமுறை கணக்காகும்.", "'Also log as expense' — tick it only if you have not already entered this spend; otherwise it is counted twice.", "'खर्च में भी दर्ज करें' — तभी टिक करें जब यह खर्च अभी तक नहीं लिखा हो; वरना दो बार गिना जाएगा।", "'खर्च म्हणूनही नोंदवा' — हा खर्च अजून लिहिला नसेल तरच टिक करा; नाहीतर दोनदा मोजला जाईल."),
          sel: "#supAsExpense" },
        { x: t("'சேமி' தட்டுங்கள். மேலே பாக்கி ₹0 ஆனால் 'முடிந்தது' என்று வரும்.", "Tap Save. When the balance at the top reaches ₹0 it shows 'Settled'.", "'सेव' दबाएँ। ऊपर बकाया ₹0 हो जाए तो 'चुकता' दिखेगा।", "'जतन' दाबा. वर बाकी ₹० झाले की 'फेडले' दिसेल."),
          sel: "#supDetailHead" }
      ],
      tips: [t("'முழுத் தொகை' பொத்தான் மொத்த பாக்கியையும் நிரப்பும்.", "The 'Pay full balance' button fills in the whole balance for you.", "'पूरी रकम' बटन पूरा बकाया भर देता है।", "'पूर्ण रक्कम' बटण संपूर्ण बाकी भरते.")]
    },
    /* ------------------------------------------------------------ 7 */
    { id: "stock", icon: "📦", demo: true,
      title: t("இருப்பு & வீணானது", "Stock and wastage", "स्टॉक और बर्बादी", "साठा आणि वाया गेलेले"),
      lead: t("மாவு, பால், கேஸ் எவ்வளவு மீதம் என்று பாருங்கள்.", "See how much batter, milk and gas is left.", "आटा, दूध, गैस कितना बचा है, देखें।", "पीठ, दूध, गॅस किती उरले ते पाहा."),
      shot: { at: 1, marks: [1, 2, 4] },
      steps: [
        { x: t("'கடை' தாவலைத் திறங்கள்.", "Open the 'Shop' tab.", "'दुकान' टैब खोलें।", "'दुकान' टॅब उघडा."),
          sel: "#navShop", "do": [["click", "#navShop"]] },
        { x: t("ஒவ்வொரு பொருளிலும் எவ்வளவு மீதம் என்று தெரியும். சிவப்பு LOW = குறைவாக உள்ளது, வாங்க வேண்டும்.", "Each item shows how much is left. Red LOW = running low, time to buy.", "हर चीज़ में कितना बचा है, दिखता है। लाल LOW = कम है, खरीदना है।", "प्रत्येक वस्तूचा किती साठा उरला ते दिसते. लाल LOW = कमी आहे, घ्यायला हवे."),
          sel: "#stockList" },
        { x: t("வாங்கினீர்களா? '+ இருப்பு' தட்டி அளவை எழுதுங்கள்.", "Bought some? Tap '+ Add stock' and type the quantity.", "खरीदा? '+ स्टॉक' दबाकर मात्रा लिखें।", "घेतले? '+ साठा' दाबून प्रमाण लिहा."),
          sel: "#btnStockIn", "do": [["click", "#btnStockIn"]] },
        { x: t("எந்தப் பொருள், எவ்வளவு என்று எழுதி 'சேமி' தட்டுங்கள். விலையும் எழுதினால் செலவிலும் சேரும்.", "Pick the item and quantity, then Save. If you also type the price it is added to expenses.", "चीज़ और मात्रा चुनकर 'सेव' दबाएँ। दाम भी लिखें तो खर्च में भी जुड़ता है।", "वस्तू आणि प्रमाण निवडून 'जतन' दाबा. किंमतही लिहिली तर खर्चातही जमा होते."),
          sel: "#stockMoveForm", "do": [["type", "#stockQty", "5"], ["click", "#stockMoveCancel"]] },
        { x: t("பால் கெட்டுப்போனதா? மாவு புளித்ததா? '🗑 வீணானது' தட்டி எவ்வளவு என்று எழுதுங்கள். இருப்பு குறையும்; விற்பனையோடு கலக்காது.", "Milk spoiled? Batter went sour? Tap '🗑 Wastage' and type how much. Stock goes down; it is not mixed with sales.", "दूध खराब हुआ? आटा खट्टा हो गया? '🗑 बर्बादी' दबाकर मात्रा लिखें। स्टॉक घटेगा; बिक्री से नहीं मिलता।", "दूध खराब झाले? पीठ आंबले? '🗑 वाया गेलेले' दाबून प्रमाण लिहा. साठा कमी होईल; विक्रीत मिसळत नाही."),
          sel: "#btnWaste" },
        { x: t("முதல் திரையில் மஞ்சள் எச்சரிக்கை வரும்: 'இந்தப் பொருள் குறைவு'. அதைப் பார்த்தால் போதும்.", "The Today screen shows a yellow warning when something is low. Just watch for it.", "पहली स्क्रीन पर पीली चेतावनी आती है: 'यह चीज़ कम है'। बस उसे देखते रहें।", "पहिल्या स्क्रीनवर पिवळी सूचना येते: 'ही वस्तू कमी आहे'. तिकडे लक्ष ठेवा.")  ,
          sel: "#navToday", "do": [["click", "#navToday"]] }
      ],
      tips: [t("செய்முறை அமைத்தால் விற்கும்போது இருப்பு தானாகக் குறையும்.", "If you set recipes, stock goes down by itself when you sell.", "रेसिपी सेट हो तो बिक्री के साथ स्टॉक अपने-आप घटता है।", "कृती सेट केली तर विक्रीबरोबर साठा आपोआप कमी होतो.")]
    },
    /* ------------------------------------------------------------ 8 */
    { id: "galla", icon: "💰", demo: true,
      title: t("கல்லா சரிபார்ப்பு", "Cash box (galla) check", "गल्ला जाँच", "गल्ला तपासणी"),
      lead: t("இரவு கல்லாவில் இருக்க வேண்டிய பணம் = ஆப் சொல்லும். உண்மையான பணத்தோடு ஒப்பிடுங்கள்.", "At night the app tells you how much cash should be in the box. Compare it with the real cash.", "रात को गल्ले में कितना नकद होना चाहिए, ऐप बताता है। असली नकद से मिलाएँ।", "रात्री गल्ल्यात किती रोख असायला हवी ते ॲप सांगते. खऱ्या रोखीशी जुळवा."),
      shot: { at: 2, marks: [2, 3, 4] },
      steps: [
        { x: t("கீழே 'சுருக்கம்' தாவலைத் திறங்கள்.", "Open the 'Summary' tab at the bottom.", "नीचे 'हिसाब' टैब खोलें।", "खाली 'हिशोब' टॅब उघडा."),
          sel: "#navSummary", "do": [["click", "#navSummary"]] },
        { x: t("'கல்லா சரிபார்ப்பு' அட்டையைப் பாருங்கள்.", "Find the 'Cash box check' card.", "'गल्ला जाँच' कार्ड देखें।", "'गल्ला तपासणी' कार्ड पाहा."),
          sel: "#gallaCard" },
        { x: t("காலையில்: கல்லாவில் எவ்வளவு பணத்தோடு தொடங்குகிறீர்கள் என்று எழுதி சேமியுங்கள்.", "Morning: type how much cash you start with, and save.", "सुबह: गल्ले में कितने नकद से शुरू कर रहे हैं, लिखकर सेव करें।", "सकाळी: गल्ल्यात किती रोख घेऊन सुरुवात करता ते लिहून जतन करा."),
          sel: "#gallaOpening", "do": [["type", "#gallaOpening", "500"], ["click", "#gallaOpeningSave"]] },
        { x: t("ஆப் கணக்கிடும்: தொடக்கப் பணம் + ரொக்க விற்பனை + ரொக்கமாக வந்த கடன் − ரொக்கச் செலவு − சப்ளையருக்கு ரொக்கம். UPI, கடன் விற்பனை கணக்கில் இல்லை.",
                "The app adds: opening cash + cash sales + old credit received in cash − cash expenses − cash paid to suppliers. UPI and credit sales are not cash.",
                "ऐप जोड़ता है: शुरुआती नकद + नकद बिक्री + नकद में मिला पुराना उधार − नकद खर्च − सप्लायर को दिया नकद। UPI और उधार की बिक्री नकद नहीं है।",
                "ॲप हिशोब करते: सुरुवातीची रोख + रोख विक्री + रोखीने मिळालेली जुनी उधारी − रोख खर्च − पुरवठादाराला दिलेली रोख. UPI आणि उधारी विक्री रोख नाही."),
          sel: "#gallaBreakdown" },
        { x: t("இரவு: கல்லாவில் உள்ள உண்மையான பணத்தை எண்ணி இங்கே எழுதுங்கள்.", "Night: count the real cash in the box and type it here.", "रात को: गल्ले का असली नकद गिनकर यहाँ लिखें।", "रात्री: गल्ल्यातील खरी रोख मोजून इथे लिहा."),
          sel: "#gallaActual", "do": [["type", "#gallaActual", "900"], ["click", "#gallaActualSave"]] },
        { x: t("'சரியாக உள்ளது', 'குறைவு' அல்லது 'கூடுதல்' என்று காட்டும். குறைவு என்றால் செலவு எழுத மறந்தீர்களா என்று பாருங்கள்.", "It shows 'Matches', 'Short' or 'Extra'. If Short, check whether you forgot to enter an expense.", "'सही है', 'कम' या 'ज़्यादा' दिखाएगा। 'कम' हो तो देखें कि कोई खर्च लिखना तो नहीं भूले।", "'बरोबर', 'कमी' किंवा 'जास्त' दाखवेल. 'कमी' असेल तर एखादा खर्च लिहायचा राहिला का ते पाहा."),
          sel: "#gallaResult" },
        { x: t("இரவு 12 மணிக்குப் பிறகு வேலை செய்தீர்களா? 'இன்று / நேற்று' தட்டி நாளைத் தேர்ந்தெடுங்கள்.", "Worked after midnight? Tap 'Today / Yesterday' to pick the right day.", "रात 12 के बाद काम किया? 'आज / कल' दबाकर सही दिन चुनें।", "रात्री १२ नंतर काम केले? 'आज / काल' दाबून योग्य दिवस निवडा."),
          sel: "#gallaDays" }
      ],
      tips: [t("நேற்றைய இறுதிப் பணத்தை இன்றைய தொடக்கமாக ஒரே தட்டலில் எடுக்கலாம்.", "Yesterday's closing cash can be used as today's opening with one tap.", "कल का अंतिम नकद एक टैप में आज की शुरुआत बन सकता है।", "कालची शेवटची रोख एका टॅपने आजची सुरुवात करता येते.")]
    },
    /* ------------------------------------------------------------ 9 */
    { id: "summary", icon: "📊", demo: true,
      title: t("சுருக்கம் & WhatsApp", "Summaries and WhatsApp", "हिसाब और WhatsApp", "हिशोब आणि WhatsApp"),
      lead: t("இன்றைய, வாரத்தின், மாதத்தின் கணக்கு ஒரே இடத்தில்.", "Today's, this week's and this month's totals in one place.", "आज, इस हफ्ते और इस महीने का हिसाब एक जगह।", "आज, या आठवड्याचा आणि या महिन्याचा हिशोब एकाच ठिकाणी."),
      shot: { at: 2, marks: [1, 2] },
      steps: [
        { x: t("'சுருக்கம்' தாவலைத் திறங்கள்.", "Open the 'Summary' tab.", "'हिसाब' टैब खोलें।", "'हिशोब' टॅब उघडा."),
          sel: "#navSummary", "do": [["click", "#navSummary"]] },
        { x: t("இன்றைய முடிவு: வரவு, செலவு, லாபம், ரொக்கம் / UPI / கடன்.", "Today's result: income, expense, profit, and cash / UPI / credit.", "आज का नतीजा: आय, खर्च, मुनाफा, और नकद / UPI / उधार।", "आजचा निकाल: जमा, खर्च, नफा, आणि रोख / UPI / उधारी."),
          sel: "#eodCard" },
        { x: t("'வாட்ஸ்அப்பில் பகிர்' தட்டினால் இன்றைய கணக்கு எழுத்தாக WhatsApp-இல் தயாராக வரும். யாருக்கு அனுப்ப வேண்டும் என்று நீங்கள் தேர்ந்தெடுப்பீர்கள்.", "Tap 'Share to WhatsApp' and today's summary opens in WhatsApp as text, ready to send. You choose who gets it.", "'WhatsApp पर शेयर' दबाने पर आज का हिसाब WhatsApp में लिखा हुआ तैयार मिलता है। किसे भेजना है, आप चुनते हैं।", "'WhatsApp वर शेअर' दाबल्यावर आजचा हिशोब WhatsApp मध्ये लिहिलेला तयार येतो. कोणाला पाठवायचा ते तुम्ही निवडता."),
          sel: "#btnWhatsApp" },
        { x: t("7 நாள் / 30 நாள் கணக்கு, எது அதிகம் விற்கிறது என்றும் இங்கே பார்க்கலாம்.", "Here you also see the last 7 / 30 days and what sells the most.", "यहाँ पिछले 7 / 30 दिन और सबसे ज़्यादा बिकने वाली चीज़ें भी दिखती हैं।", "इथे गेले ७ / ३० दिवस आणि सर्वाधिक विकली जाणारी वस्तूही दिसते."),
          sel: "#rollCard" },
        { x: t("Excel வேண்டுமா? 'CSV பதிவிறக்கம்' தட்டுங்கள்.", "Want Excel? Tap 'Download CSV'.", "Excel चाहिए? 'CSV डाउनलोड' दबाएँ।", "Excel हवे? 'CSV डाउनलोड' दाबा."),
          sel: "#btnCsv" }
      ],
      tips: [t("லாபம் PIN-ஆல் மறைக்கப்படும் (PIN வைத்திருந்தால்).", "Profit is hidden behind the PIN (if you set one).", "PIN लगा हो तो मुनाफा PIN के पीछे छिपा रहता है।", "PIN लावला असेल तर नफा PIN मागे लपवला जातो.")]
    },
    /* ------------------------------------------------------------ 10 */
    { id: "backup", icon: "💾", demo: true,
      title: t("காப்பு & மீட்பு", "Backup and restore", "बैकअप और रिस्टोर", "बॅकअप आणि रिस्टोर"),
      lead: t("உங்கள் கணக்கு இந்த போனில் மட்டுமே இருக்கிறது. தினமும் காப்பு எடுங்கள்.", "Your records live only on this phone. Make a backup every day.", "आपका हिसाब सिर्फ इस फोन में है। रोज़ बैकअप लें।", "तुमचा हिशोब फक्त या फोनमध्ये आहे. रोज बॅकअप घ्या."),
      shot: { at: 1, marks: [1, 2, 3], scroll: "#btnShareBackup" },
      steps: [
        { x: t("⚙ அமைப்புகளைத் திறங்கள்; கீழே 'காப்பு' பகுதி.", "Open ⚙ Settings; the 'Backup' part is lower down.", "⚙ सेटिंग्स खोलें; नीचे 'बैकअप' हिस्सा है।", "⚙ सेटिंग्ज उघडा; खाली 'बॅकअप' भाग आहे."),
          sel: "#btnSettings", "do": [["click", "#btnSettings"]] },
        { x: t("'காப்பைப் பகிர் / சேமி' — WhatsApp அல்லது Drive-க்கு அனுப்புங்கள். தினமும் செய்யுங்கள்.", "'Share or save backup' — send it to WhatsApp or Drive. Do it every day.", "'बैकअप शेयर / सेव करें' — WhatsApp या Drive में भेजें। रोज़ करें।", "'बॅकअप शेअर / जतन करा' — WhatsApp किंवा Drive वर पाठवा. रोज करा."),
          sel: "#btnShareBackup" },
        { x: t("அல்லது கோப்பாகப் பதிவிறக்கலாம்.", "Or download it as a file.", "या फ़ाइल के रूप में डाउनलोड करें।", "किंवा फाइल म्हणून डाउनलोड करा."),
          sel: "#btnExport" },
        { x: t("'காப்பை மீட்டெடு / இணை': கோப்பைத் தேர்ந்தெடுத்தால் 2 வழி வரும். 'இணை' (பரிந்துரை): இந்த போனில் உள்ளது அழியாது; புதியவை சேரும்; ஒரே பதிவு இருந்தால் புதிய திருத்தம் வெல்லும். 'எல்லாவற்றையும் மாற்று' ஆபத்தானது: இந்த போனில் உள்ளதை அழித்துவிடும்.",
                "'Restore or merge a backup': after you pick the file you get 2 choices. 'Merge' (recommended): nothing on this phone is lost; new entries are added; if both have the same entry, the newer edit wins. 'Replace everything' is dangerous: it erases what is on this phone.",
                "'बैकअप रिस्टोर या मर्ज': फ़ाइल चुनने पर 2 रास्ते मिलते हैं। 'मर्ज' (सुझाया गया): इस फोन का कुछ नहीं मिटता; नई एंट्री जुड़ती हैं; एक ही एंट्री दोनों में हो तो नया बदलाव जीतता है। 'सब कुछ बदलें' खतरनाक है: इस फोन का सब मिट जाएगा।",
                "'बॅकअप रिस्टोर किंवा मर्ज': फाइल निवडल्यावर २ पर्याय येतात. 'मर्ज' (शिफारस): या फोनमधील काही जात नाही; नवीन नोंदी जोडल्या जातात; दोन्हीत तीच नोंद असेल तर नवीन बदल जिंकतो. 'सर्व बदला' धोकादायक आहे: या फोनमधील सर्व पुसले जाईल."),
          sel: "#lblImport" },
        { x: t("இரண்டு போன்கள்? ஒவ்வொன்றிலும் காப்பு எடுத்து, ஒன்றில் 'இணை' செய்யுங்கள். மீட்புக்கு முன் பாதுகாப்புக் காப்பு தானாக சேமிக்கப்படும்; 'கடைசி மீட்பைத் திரும்பப் பெறு' உள்ளது.",
                "Two phones? Back up each, then 'Merge' into one. A safety backup is saved automatically before any restore, and there is 'Undo last restore'.",
                "दो फोन हैं? दोनों का बैकअप लें, फिर एक में 'मर्ज' करें। रिस्टोर से पहले सुरक्षा बैकअप अपने-आप बनता है, और 'पिछला रिस्टोर वापस' भी है।",
                "दोन फोन? दोन्हींचा बॅकअप घ्या, मग एकात 'मर्ज' करा. रिस्टोरपूर्वी सुरक्षा बॅकअप आपोआप जतन होतो, आणि 'मागील रिस्टोर परत' पर्यायही आहे."),
          sel: "#importHelp" },
        { x: t("'போன் நினைவு' கோடு 75%-ஐத் தாண்டினால் எச்சரிக்கும். அப்போது பழைய மாதங்களைக் 'காப்பகப்படுத்து' — முதலில் கோப்பாகச் சேமித்து, பிறகே போனிலிருந்து நீக்கும் (PIN வேண்டும்).",
                "The 'Phone storage' bar warns above 75%. Then 'Archive' old months — it first saves a file, and only then removes them from the phone (needs the PIN).",
                "'फोन स्टोरेज' बार 75% से ऊपर जाने पर चेतावनी देता है। तब पुराने महीने 'आर्काइव' करें — पहले फ़ाइल सेव होती है, उसके बाद ही फोन से हटते हैं (PIN चाहिए)।",
                "'फोन स्टोरेज' पट्टी ७५% च्या वर गेल्यावर इशारा देते. तेव्हा जुने महिने 'आर्काइव्ह' करा — आधी फाइल जतन होते, मगच फोनमधून काढले जातात (PIN लागतो)."),
          sel: "#storageBox" }
      ],
      tips: [t("போனை மாற்றுகிறீர்களா? பழைய போனில் காப்பு → புதிய போனில் 'மீட்டெடு'.", "Changing phone? Back up on the old phone → Restore on the new one.", "फोन बदल रहे हैं? पुराने फोन पर बैकअप → नए फोन पर रिस्टोर।", "फोन बदलताय? जुन्या फोनवर बॅकअप → नव्या फोनवर रिस्टोर.")]
    },
    /* ------------------------------------------------------------ 11 */
    { id: "install", icon: "📲", demo: false,
      title: t("ஆப்பை நிறுவுதல்", "Install the app", "ऐप इंस्टॉल करना", "ॲप इन्स्टॉल करणे"),
      lead: t("ஹோம் ஸ்கிரீனில் ஐகான்; இணையம் இல்லாமலும் திறக்கும்.", "An icon on your home screen; it opens even without internet.", "होम स्क्रीन पर आइकन; बिना इंटरनेट भी खुलता है।", "होम स्क्रीनवर आयकॉन; इंटरनेटशिवायही उघडते."),
      shot: { custom: "install", marks: [] },
      steps: [
        { x: t("Android-இல் Chrome-இல் இந்த இணைப்பைத் திறங்கள்: rajasudalai81-ai.github.io", "On Android, open this link in Chrome: rajasudalai81-ai.github.io", "Android पर Chrome में यह लिंक खोलें: rajasudalai81-ai.github.io", "Android वर Chrome मध्ये ही लिंक उघडा: rajasudalai81-ai.github.io") },
        { x: t("மேலே வலது மூலையில் ⋮ (மூன்று புள்ளி) தட்டுங்கள்.", "Tap ⋮ (three dots) at the top right.", "ऊपर दाएँ कोने में ⋮ (तीन बिंदु) दबाएँ।", "वर उजव्या कोपऱ्यात ⋮ (तीन ठिपके) दाबा.") },
        { x: t("'ஆப்பை நிறுவு' அல்லது 'முகப்புத் திரையில் சேர்' தட்டுங்கள். பிறகு 'நிறுவு' தட்டுங்கள்.", "Tap 'Install app' or 'Add to Home screen'. Then tap 'Install'.", "'ऐप इंस्टॉल करें' या 'होम स्क्रीन पर जोड़ें' दबाएँ। फिर 'इंस्टॉल' दबाएँ।", "'ॲप इन्स्टॉल करा' किंवा 'होम स्क्रीनवर जोडा' दाबा. मग 'इन्स्टॉल' दाबा.") },
        { x: t("இனி ஹோம் ஸ்கிரீனில் உள்ள 'கடை கணக்கு' ஐகானைத் தட்டினால் முழுத் திரையில் திறக்கும்.", "From now on, tap the 'Kadai Tracker' icon on your home screen. It opens full screen.", "अब से होम स्क्रीन पर 'कडई ट्रैकर' आइकन दबाएँ। पूरी स्क्रीन पर खुलेगा।", "यापुढे होम स्क्रीनवरील 'कडई ट्रॅकर' आयकॉन दाबा. पूर्ण स्क्रीनवर उघडेल.") },
        { x: t("புதிய பதிப்பு வந்தால் மேலே பச்சை 'புதுப்பிக்க தட்டவும்' பட்டி வரும். அதைத் தட்டுங்கள்.", "When a new version is ready, a green 'tap to update' bar shows at the top. Tap it.", "नया वर्शन आने पर ऊपर हरा 'अपडेट के लिए दबाएँ' बार आता है। उसे दबाएँ।", "नवीन आवृत्ती आली की वर हिरवी 'अपडेटसाठी दाबा' पट्टी येते. ती दाबा.") },
        { x: t("Android 'Back' பொத்தான்: திறந்த திரையை மூடும். முதல் திரையில் இரண்டு முறை அழுத்தினால் மட்டுமே ஆப் மூடும்.", "The Android 'Back' button closes the open screen. On the first screen, press it twice to leave the app.", "Android का 'Back' बटन खुली स्क्रीन बंद करता है। पहली स्क्रीन पर दो बार दबाने पर ही ऐप बंद होता है।", "Android चे 'Back' बटण उघडलेली स्क्रीन बंद करते. पहिल्या स्क्रीनवर दोनदा दाबल्यावरच ॲप बंद होते.") }
      ],
      tips: [t("iPhone-இல் குரல் வேலை செய்யாது; டைப் செய்யுங்கள். Safari-இல் 'பகிர்' → 'முகப்புத் திரையில் சேர்'.", "On iPhone voice does not work; type instead. In Safari use 'Share' → 'Add to Home Screen'.", "iPhone पर आवाज़ काम नहीं करती; टाइप करें। Safari में 'शेयर' → 'होम स्क्रीन पर जोड़ें'।", "iPhone वर आवाज चालत नाही; टाइप करा. Safari मध्ये 'शेअर' → 'होम स्क्रीनवर जोडा'.")]
    },
    /* ------------------------------------------------------------ 12 */
    { id: "faq", icon: "❓", demo: false,
      title: t("கேள்வி – பதில்", "FAQ and troubleshooting", "सवाल-जवाब और समस्या", "प्रश्नोत्तरे आणि अडचणी"),
      lead: t("ஏதாவது சரியாக வேலை செய்யவில்லையா? முதலில் இங்கே பாருங்கள்.", "Something not working? Look here first.", "कुछ ठीक काम नहीं कर रहा? पहले यहाँ देखें।", "काही नीट चालत नाही? आधी इथे पाहा."),
      shot: { at: 0, marks: [0], custom: "faq" },
      steps: [],
      qa: [
        { q: t("ஒரே ஆள் வெவ்வேறு எழுத்தில் (Ravi / ரவி / रवि) தனித்தனியாகத் தெரிகிறார்.", "The same person shows up twice in different spellings (Ravi / रवि).", "एक ही व्यक्ति अलग-अलग लिखावट (Ravi / रवि) में दो बार दिख रहा है।", "एकच व्यक्ती वेगवेगळ्या लिहिण्यात (Ravi / रवि) दोनदा दिसते."),
          a: t("Ravi / ரவி / रवि / Ravii போன்றவை தானாகவே ஒரே நபராகக் கணக்கிடப்படும் (கடன், கூலி, பெயர் வாரியாக, சுருக்கம்). முதலில் பயன்படுத்திய பெயரே காட்டப்படும். தானாக இணையாவிட்டால்: ⚙ அமைப்புகள் → '👥 ஆட்கள்' → இரண்டு பெயரைத் தேர்ந்து 'இந்த இருவரையும் இணை' (PIN கேட்கும்). எதுவும் அழியாது; அங்கேயே 'பிரி' தட்டினால் பிரிந்துவிடும்.",
               "Ravi / रवि / Ravii and similar spellings are counted as ONE person automatically (credit, wages, by-person, summaries), shown under the name used first. If two names did not join: ⚙ Settings → '👥 People' → pick the two names → 'Merge these two' (asks the PIN). Nothing is deleted; tap 'Unmerge' there to undo.",
               "Ravi / रवि / Ravii जैसी वर्तनी अपने आप एक ही व्यक्ति गिनी जाती हैं (उधार, मज़दूरी, नाम के अनुसार, सारांश), और सबसे पहले इस्तेमाल हुआ नाम दिखता है। अगर दो नाम न जुड़ें: ⚙ सेटिंग → '👥 लोग' → दो नाम चुनें → 'इन दोनों को जोड़ें' (PIN पूछेगा)। कुछ नहीं मिटता; वहीं 'अलग करें' दबाकर वापस कर सकते हैं।",
               "Ravi / रवि / Ravii अशा स्पेलिंग आपोआप एकच व्यक्ती मानल्या जातात (उधारी, मजुरी, नावानुसार, सारांश), आणि सर्वात आधी वापरलेले नाव दिसते. दोन नावे जोडली गेली नाहीत तर: ⚙ सेटिंग्ज → '👥 माणसे' → दोन नावे निवडा → 'या दोघांना जोडा' (PIN विचारेल). काहीही पुसले जात नाही; तिथेच 'वेगळे करा' दाबून परत करता येते.") },
        { q: t("'banana 50' என்று சொன்னால் வரவா செலவா என்று ஏன் கேட்கிறது?", "Why does it ask Income or Expense when I say 'banana 50'?", "'banana 50' बोलने पर आय या खर्च क्यों पूछता है?", "'banana 50' म्हटल्यावर जमा की खर्च असे का विचारते?"),
          a: t("மெனுவிலோ தெரிந்த செலவுச் சொற்களிலோ இல்லாத பொருளை வரவு என்று யூகித்துப் போட்டால் கணக்கு தவறும். அதனால் 'வரவு (Varavu)' / 'செலவு (Selavu)' என்ற இரண்டு பெரிய பொத்தான்கள் வரும் — ஒன்றைத் தட்டுங்கள். 'ஞாபகம் வை' டிக் இருந்தால் அடுத்த முறை கேட்காது. 'போடு' (podu) அல்லது 'கழி' (kazhi) சொன்னால் எப்போதும் கேட்காது. பல பொருள் சொன்னால் தெரிந்தவை உடனே சேமிக்கப்படும்; தெரியாதவற்றுக்கு மட்டும் தனித்தனியாகக் கேட்கும். தவறான பதிலை ⚙ அமைப்புகள் → '🧠 நினைவில் உள்ள பொருட்கள்' → 'மறந்துவிடு'.",
               "Guessing 'income' for an item that is not on the menu or in the known expense words would spoil the books. So two big buttons appear — 'Income (Varavu)' / 'Expense (Selavu)'. Tap one; with 'Remember this item' ticked it will not ask again. Saying 'podu' or 'kazhi' never asks. With several items, the known ones are saved at once and only the unknown ones are asked, one by one. Fix a wrong answer in ⚙ Settings → '🧠 Remembered items' → 'Forget'.",
               "मेनू या जाने-पहचाने खर्च के शब्दों में न होने वाली चीज़ को अंदाज़े से आय लिख देने पर हिसाब बिगड़ता है। इसलिए दो बड़े बटन आते हैं — 'आय (Varavu)' / 'खर्च (Selavu)'। एक दबाएँ; 'इस चीज़ को याद रखें' टिक हो तो अगली बार नहीं पूछेगा। 'podu' या 'kazhi' बोलने पर कभी नहीं पूछता। कई चीज़ें बोलें तो जानी-पहचानी तुरंत सेव होती हैं और अनजानी के लिए अलग-अलग पूछता है। गलत जवाब ⚙ सेटिंग → '🧠 याद रखी चीज़ें' → 'भूल जाएँ' से सुधारें।",
               "मेनूमध्ये किंवा ओळखीच्या खर्चाच्या शब्दांत नसलेली वस्तू अंदाजाने जमा लिहिली तर हिशोब चुकतो. म्हणून दोन मोठी बटणे येतात — 'जमा (Varavu)' / 'खर्च (Selavu)'. एक दाबा; 'ही वस्तू लक्षात ठेवा' टिक असेल तर पुन्हा विचारणार नाही. 'podu' किंवा 'kazhi' म्हटल्यास कधीच विचारत नाही. अनेक वस्तू म्हटल्या तर ओळखीच्या लगेच जतन होतात आणि अनोळखींसाठी वेगवेगळे विचारते. चुकीचे उत्तर ⚙ सेटिंग्ज → '🧠 लक्षात ठेवलेल्या वस्तू' → 'विसरा' मधून दुरुस्त करा.") },
        { q: t("இருட்டு தீம் அல்லது நிறத்தை எப்படி மாற்றுவது?", "How do I change to dark mode or another colour?", "गहरा थीम या रंग कैसे बदलें?", "गडद थीम किंवा रंग कसा बदलायचा?"),
          a: t("மேலே 🌙 தட்டுங்கள் (☀️ = மீண்டும் வெளிச்சம்). அல்லது ⚙ அமைப்புகள் → 'தீம்': வெளிச்சம் / இருட்டு / தானியங்கி, மற்றும் நிறம் (பழுப்பு, பச்சை, நீலம், மெரூன்). இது இந்த போனில் மட்டும்; காப்பில் சேராது.",
               "Tap 🌙 at the top (☀️ = back to light). Or ⚙ Settings → 'Theme': Light / Dark / Auto, and a colour (Brown, Green, Blue, Maroon). It is kept on this phone only and is not part of the backup.",
               "ऊपर 🌙 दबाएँ (☀️ = वापस हल्का)। या ⚙ सेटिंग → 'थीम': हल्का / गहरा / ऑटो, और रंग (भूरा, हरा, नीला, मैरून)। यह सिर्फ़ इसी फ़ोन में रहता है, बैकअप में नहीं जाता।",
               "वर 🌙 दाबा (☀️ = पुन्हा उजळ). किंवा ⚙ सेटिंग्ज → 'थीम': उजळ / गडद / ऑटो, आणि रंग (तपकिरी, हिरवा, निळा, मरून). हे फक्त याच फोनमध्ये राहते, बॅकअपमध्ये जात नाही.") },
        { q: t("என் பொருளுக்கு படம் வரவில்லை.", "My item has no picture.", "मेरी चीज़ की तस्वीर नहीं आई।", "माझ्या वस्तूचे चित्र आले नाही."),
          a: t("படம் இட்லி, தோசை, வடை, பரோட்டா, பொங்கல், ஆப்பம், பூரி, டீ, காபி-க்கு மட்டும் உண்டு (பெயரைப் பார்த்து). மற்றவற்றுக்கு சாதாரண ஐகான் வரும்; வேலை செய்வதில் வித்தியாசம் இல்லை.",
               "Pictures exist only for idli, dosa, vada, parotta, pongal, appam, poori, tea and coffee (matched by name). Other items show a plain icon; everything still works the same.",
               "तस्वीरें सिर्फ़ इडली, डोसा, वड़ा, पराठा, पोंगल, अप्पम, पूरी, चाय, कॉफ़ी की हैं (नाम से पहचान)। बाकी चीज़ों के लिए सादा आइकन आता है; काम पहले जैसा ही रहता है।",
               "चित्रे फक्त इडली, डोसा, वडा, पराठा, पोंगल, आप्पम, पुरी, चहा, कॉफीसाठी आहेत (नावावरून ओळख). इतर वस्तूंसाठी साधा आयकॉन येतो; काम पूर्वीसारखेच चालते.") },
        { q: t("மைக் வேலை செய்யவில்லை.", "The mic does not work.", "माइक काम नहीं कर रहा।", "माइक चालत नाही."),
          a: t("Chrome-இல் திறங்கள் (Android). 🔒 → அனுமதிகள் → மைக்ரோஃபோன் → Allow. இணையம் வேண்டும். iPhone-இல் குரல் இல்லை. எதுவும் வேலை செய்யாவிட்டால் அதே வாக்கியத்தை டைப் செய்யுங்கள்.", "Use Chrome on Android. Tap 🔒 → Permissions → Microphone → Allow. Voice needs internet. iPhone has no voice. If nothing helps, type the same sentence.", "Android पर Chrome में खोलें। 🔒 → अनुमतियाँ → माइक्रोफ़ोन → Allow। आवाज़ के लिए इंटरनेट चाहिए। iPhone पर आवाज़ नहीं। कुछ न चले तो वही वाक्य टाइप करें।", "Android वर Chrome मध्ये उघडा. 🔒 → परवानग्या → मायक्रोफोन → Allow. आवाजासाठी इंटरनेट लागते. iPhone वर आवाज नाही. काही चालले नाही तर तेच वाक्य टाइप करा.") },
        { q: t("இரவு 12-க்குப் பிறகு போட்ட பதிவு அடுத்த நாளில் போனது.", "An entry made after midnight went to the next day.", "रात 12 के बाद की एंट्री अगले दिन में चली गई।", "रात्री १२ नंतरची नोंद पुढच्या दिवशी गेली."),
          a: t("அமைப்புகள் → 'கடை நாள் முடியும் நேரம்' → 3:00 AM வையுங்கள். பழைய பதிவு என்றால் ✏️ தட்டி 'நேற்று' தேர்ந்தெடுங்கள்.", "Settings → 'Business day ends at' → 3:00 AM. For an old entry, tap ✏️ and choose 'Yesterday'.", "सेटिंग्स → 'दिन खत्म होने का समय' → 3:00 AM रखें। पुरानी एंट्री हो तो ✏️ दबाकर 'कल' चुनें।", "सेटिंग्ज → 'दिवस संपण्याची वेळ' → ३:०० AM ठेवा. जुनी नोंद असेल तर ✏️ दाबून 'काल' निवडा.") },
        { q: t("கல்லாவில் 'குறைவு' என்று வருகிறது.", "The cash box says 'Short'.", "गल्ला 'कम' दिखा रहा है।", "गल्ला 'कमी' दाखवतो."),
          a: t("ஏதாவது செலவை எழுத மறந்திருப்பீர்கள், அல்லது ரொக்க விற்பனையை UPI என்று போட்டிருப்பீர்கள். இன்றைய பட்டியலைச் சரிபாருங்கள். கல்லாவில் இருந்து பணம் எடுத்தாலும் அதையும் செலவாக எழுதுங்கள்.", "Maybe a spend was not entered, or a cash sale was marked UPI. Check today's list. If you took money out of the box, enter it as an expense too.", "शायद कोई खर्च लिखना रह गया, या नकद बिक्री UPI लिख दी। आज की सूची जाँचें। गल्ले से पैसे निकाले हों तो उन्हें भी खर्च में लिखें।", "कदाचित एखादा खर्च लिहायचा राहिला किंवा रोख विक्री UPI म्हणून लिहिली. आजची यादी तपासा. गल्ल्यातून पैसे काढले असतील तर तेही खर्च म्हणून लिहा.") },
        { q: t("PIN மறந்துவிட்டேன்.", "I forgot my PIN.", "मैं PIN भूल गया।", "मी PIN विसरलो."),
          a: t("PIN திரையில் 'PIN மறந்துவிட்டதா?' தட்டி நீங்கள் வைத்த ரகசிய பதிலைச் சொல்லுங்கள். பதிலும் மறந்தால் 24 மணி நேரம் காத்திருந்து PIN-ஐ நீக்கலாம்; பதிவுகள் அழியாது.", "On the PIN screen tap 'Forgot PIN?' and give your secret answer. If you forgot that too, wait 24 hours and then remove the PIN; your entries are not deleted.", "PIN स्क्रीन पर 'PIN भूल गए?' दबाकर अपना गुप्त जवाब बताएँ। वह भी भूल गए तो 24 घंटे रुककर PIN हटा सकते हैं; एंट्री नहीं मिटतीं।", "PIN स्क्रीनवर 'PIN विसरलात?' दाबून तुमचे गुप्त उत्तर सांगा. तेही विसरलात तर २४ तास थांबून PIN काढता येतो; नोंदी पुसल्या जात नाहीत.") },
        { q: t("'போன் நினைவு நிரம்பியது' என்று வருகிறது.", "It says 'Phone storage is full'.", "'फोन स्टोरेज भर गया' दिख रहा है।", "'फोन स्टोरेज भरले' दिसते."),
          a: t("உடனே காப்பு எடுங்கள். பிறகு அமைப்புகள் → 'போன் நினைவு' → 'பழையதைக் காப்பகப்படுத்து'. சேமிக்க முடியாத பதிவு ஆப் திறந்திருக்கும்வரை நினைவில் இருக்கும்; ஆப்பை மூடாதீர்கள்.", "Back up at once. Then Settings → 'Phone storage' → 'Archive older months'. An entry that could not be saved stays in memory while the app is open, so do not close the app.", "तुरंत बैकअप लें। फिर सेटिंग्स → 'फोन स्टोरेज' → 'पुराने महीने आर्काइव करें'। जो एंट्री सेव नहीं हो पाई वह ऐप खुला रहने तक याद में रहती है; ऐप बंद न करें।", "लगेच बॅकअप घ्या. मग सेटिंग्ज → 'फोन स्टोरेज' → 'जुने महिने आर्काइव्ह करा'. जतन न झालेली नोंद ॲप उघडे असेपर्यंत स्मृतीत राहते; ॲप बंद करू नका.") },
        { q: t("போன் மாற்றினேன் / இரண்டு போனில் கணக்கு இருக்கிறது.", "I changed phones / I have records on two phones.", "फोन बदला / दो फोन में हिसाब है।", "फोन बदलला / दोन फोनमध्ये हिशोब आहे."),
          a: t("ஒவ்வொரு போனிலும் காப்பு எடுங்கள். ஒரு போனில் 'காப்பை மீட்டெடு / இணை' → 'இணை'. இரண்டும் ஒன்றாகும்.", "Back up on each phone. On one phone use 'Restore or merge a backup' → 'Merge'. Both become one.", "हर फोन पर बैकअप लें। एक फोन में 'बैकअप रिस्टोर या मर्ज' → 'मर्ज'। दोनों एक हो जाएँगे।", "प्रत्येक फोनवर बॅकअप घ्या. एका फोनमध्ये 'बॅकअप रिस्टोर किंवा मर्ज' → 'मर्ज'. दोन्ही एक होतील.") },
        { q: t("Back பொத்தான் ஆப்பை மூடுகிறது.", "The Back button closes the app.", "Back बटन ऐप बंद कर देता है।", "Back बटण ॲप बंद करते."),
          a: t("முதல் திரையில் மட்டுமே இப்படி: ஒருமுறை அழுத்தினால் 'மீண்டும் Back' என்று சொல்லும்; இரண்டாம் முறை அழுத்தினால் மூடும். வேறு திரைகளில் Back அந்தத் திரையை மூடும்.", "Only on the first screen: the first press says 'Press Back again'; the second press leaves. On other screens Back just closes that screen.", "सिर्फ पहली स्क्रीन पर: पहली बार दबाने पर 'फिर Back दबाएँ' लिखा आता है; दूसरी बार में बंद। दूसरी स्क्रीनों पर Back सिर्फ वह स्क्रीन बंद करता है।", "फक्त पहिल्या स्क्रीनवर: पहिल्यांदा दाबल्यावर 'पुन्हा Back दाबा' येते; दुसऱ्यांदा बंद. इतर स्क्रीनवर Back फक्त ती स्क्रीन बंद करते.") },
        { q: t("மொத்தம் தவறாகத் தெரிகிறது.", "The total looks wrong.", "जोड़ गलत दिख रहा है।", "बेरीज चुकीची दिसते."),
          a: t("மேலே உள்ள தேதியைப் பாருங்கள்; வேறு நாளில் இருக்கலாம். பட்டியலில் தவறான பதிவை ✏️ தட்டித் திருத்துங்கள். கடன் விற்பனை வரவில் சேரும், ஆனால் ரொக்கத்தில் சேராது.", "Check the date at the top; you may be on another day. Fix a wrong entry with ✏️ in the list. Credit sales count in Income but not in cash.", "ऊपर की तारीख देखें; आप दूसरे दिन पर हो सकते हैं। सूची में गलत एंट्री को ✏️ दबाकर ठीक करें। उधार की बिक्री आय में गिनी जाती है, नकद में नहीं।", "वरची तारीख पाहा; तुम्ही दुसऱ्या दिवशी असू शकता. यादीतील चुकीची नोंद ✏️ दाबून दुरुस्त करा. उधारी विक्री जमेत धरली जाते, रोखीत नाही.") }
      ],
      tips: []
    }
  ];

  var UI = {
    title: t("உதவி — கையேடு", "Help — user manual", "मदद — यूज़र मैनुअल", "मदत — वापर मार्गदर्शिका"),
    intro: t("படியுங்கள், அல்லது டெமோ பாருங்கள். டெமோவில் நடப்பது உங்கள் உண்மையான கணக்கைத் தொடாது.", "Read the steps, or watch a demo. What happens in the demo never touches your real records.", "स्टेप पढ़ें, या डेमो देखें। डेमो में जो होता है वह आपके असली हिसाब को नहीं छूता।", "पायऱ्या वाचा किंवा डेमो पाहा. डेमोत जे होते ते तुमच्या खऱ्या हिशोबाला स्पर्श करत नाही."),
    read: t("📖 படி", "📖 Read", "📖 पढ़ें", "📖 वाचा"),
    watch: t("▶ டெமோ பார்", "▶ Watch demo", "▶ डेमो देखें", "▶ डेमो पाहा"),
    back: t("← பின்", "← Back", "← वापस", "← मागे"),
    close: t("✕ மூடு", "✕ Close", "✕ बंद", "✕ बंद"),
    tip: t("💡 குறிப்பு", "💡 Tip", "💡 टिप", "💡 टीप"),
    steps: t("படிகள்", "Steps", "स्टेप", "पायऱ्या"),
    prev: t("முந்தையது", "Previous", "पिछला", "मागील"),
    next: t("அடுத்தது", "Next", "अगला", "पुढील"),
    play: t("இயக்கு", "Play", "चलाएँ", "चालवा"),
    pause: t("நிறுத்து", "Pause", "रोकें", "थांबवा"),
    soundOn: t("குரல் ஒலி: இயக்கத்தில்", "Voice narration: on", "आवाज़ में बताना: चालू", "आवाजात सांगणे: चालू"),
    soundOff: t("குரல் ஒலி: நிறுத்தம்", "Voice narration: off", "आवाज़ में बताना: बंद", "आवाजात सांगणे: बंद"),
    noVoice: t("இந்த போனில் இந்த மொழிக் குரல் இல்லை — எழுத்து மட்டும் காட்டுகிறோம்.", "This phone has no voice for this language — showing captions only.", "इस फोन में इस भाषा की आवाज़ नहीं है — सिर्फ लिखा हुआ दिखा रहे हैं।", "या फोनमध्ये या भाषेचा आवाज नाही — फक्त मजकूर दाखवत आहोत."),
    practice: t("பயிற்சிக் கடை — இங்கே எதுவும் சேமிக்கப்படாது", "Practice shop — nothing here is saved", "प्रैक्टिस दुकान — यहाँ कुछ सेव नहीं होता", "सराव दुकान — इथे काही जतन होत नाही"),
    finished: t("டெமோ முடிந்தது 🎉", "Demo finished 🎉", "डेमो पूरा हुआ 🎉", "डेमो संपला 🎉"),
    replay: t("↻ மீண்டும் பார்", "↻ Watch again", "↻ फिर देखें", "↻ पुन्हा पाहा"),
    demoFail: t("டெமோ திறக்கவில்லை. ஒருமுறை இணையத்தில் திறந்துவிட்டு மீண்டும் முயலுங்கள்.", "The demo could not open. Open it once with internet, then try again.", "डेमो नहीं खुला। एक बार इंटरनेट के साथ खोलें, फिर कोशिश करें।", "डेमो उघडला नाही. एकदा इंटरनेटसह उघडा, मग पुन्हा प्रयत्न करा."),
    print: t("🖨 அச்சிடு / PDF", "🖨 Print / save PDF", "🖨 प्रिंट / PDF", "🖨 प्रिंट / PDF"),
    share: t("🔗 இணைப்பைப் பகிர்", "🔗 Share link", "🔗 लिंक शेयर करें", "🔗 लिंक शेअर करा"),
    copied: t("இணைப்பு நகலெடுக்கப்பட்டது", "Link copied", "लिंक कॉपी हुआ", "लिंक कॉपी झाली"),
    printable: t("🖨 அச்சிடக்கூடிய கையேடு (புதிய தாவல்)", "🖨 Printable manual (new tab)", "🖨 प्रिंट करने लायक मैनुअल (नया टैब)", "🖨 प्रिंट करता येणारी मार्गदर्शिका (नवीन टॅब)"),
    openApp: t("📲 ஆப்பைத் திற", "📲 Open the app", "📲 ऐप खोलें", "📲 ॲप उघडा"),
    contents: t("உள்ளடக்கம்", "Contents", "विषय-सूची", "अनुक्रमणिका"),
    pageTitle: t("கடை கணக்கு — பயன்பாட்டு கையேடு", "Kadai Tracker — user manual", "कडई ट्रैकर — यूज़र मैनुअल", "कडई ट्रॅकर — वापर मार्गदर्शिका"),
    pageSub: t("எளிய வார்த்தைகளில், படங்களுடன்.", "In simple words, with pictures.", "आसान शब्दों में, तस्वीरों के साथ।", "सोप्या शब्दांत, चित्रांसह."),
    langName: { ta: "தமிழ்", en: "English", hi: "हिंदी", mr: "मराठी" },
    shotAlt: t("திரைப்படம்", "Screenshot", "स्क्रीनशॉट", "स्क्रीनशॉट")
  };
  var VOICE = { ta: "ta-IN", en: "en-IN", hi: "hi-IN", mr: "mr-IN" };

  /* ------------------------------------------------------------------ practice-shop data (in memory only) */
  function demoSeed(lang) {
    var biz = new Date(Date.now() + 2.5 * 3600 * 1000).toISOString().slice(0, 10); // IST minus the default 3 AM cutoff
    function day(n) { return new Date(Date.parse(biz + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10); }
    var now = new Date().toISOString();
    var seq = 0;
    function E(o) {
      seq++;
      var e = { id: "demo-" + seq, type: "income", item: "", qty: null, unit: "", unitPrice: null, amount: 0, note: "", date: biz, payMode: "cash", customerName: "", creditPaid: false, createdAt: now, updatedAt: now };
      for (var k in o) e[k] = o[k];
      return e;
    }
    var nos = "எண்ணிக்கை", glass = "கிளாஸ்", kilo = "கிலோ";
    var entries = [
      E({ item: "இட்லி", qty: 10, unit: nos, unitPrice: 10, amount: 100 }),
      E({ item: "தோசை", qty: 4, unit: nos, unitPrice: 40, amount: 160, payMode: "upi" }),
      E({ item: "டீ", qty: 12, unit: glass, unitPrice: 10, amount: 120 }),
      E({ item: "வடை", qty: 6, unit: nos, unitPrice: 15, amount: 90 }),
      E({ item: "தோசை", qty: 2, unit: nos, unitPrice: 40, amount: 80, payMode: "credit", customerName: "Suresh" }),
      E({ type: "expense", item: "பால்", qty: 4, unit: "லிட்டர்", unitPrice: 30, amount: 120 }),
      E({ type: "expense", item: "தக்காளி", qty: 3, unit: kilo, unitPrice: 30, amount: 90 }),
      E({ date: day(-1), item: "இட்லி", qty: 30, unit: nos, unitPrice: 10, amount: 300 }),
      E({ date: day(-1), item: "டீ", qty: 20, unit: glass, unitPrice: 10, amount: 200 }),
      E({ date: day(-1), type: "expense", item: "எண்ணெய்", qty: 2, unit: "லிட்டர்", unitPrice: 100, amount: 200 }),
      E({ date: day(-2), item: "தோசை", qty: 5, unit: nos, unitPrice: 50, amount: 250, payMode: "credit", customerName: "Sam" })
    ];
    var settings = {
      lang: LANGS.indexOf(lang) < 0 ? "ta" : lang,
      lastBackup: now, dayCutoffHour: 3, voiceFixV9: true,
      stock: [
        { id: "maavu", nameTa: "மாவு", nameEn: "Batter / Flour", qty: 12, unit: "கிலோ", minAlert: 8 },
        { id: "paal", nameTa: "பால்", nameEn: "Milk", qty: 3, unit: "லிட்டர்", minAlert: 4 },
        { id: "gas", nameTa: "வாயு சிலிண்டர்", nameEn: "Gas / LPG", qty: 2, unit: "எண்ணிக்கை", minAlert: 1 },
        { id: "sugar", nameTa: "சக்கரை", nameEn: "Sugar", qty: 5, unit: "கிலோ", minAlert: 2 },
        { id: "teapowder", nameTa: "டீ தூள்", nameEn: "Tea powder", qty: 2, unit: "கிலோ", minAlert: 1 },
        { id: "oil", nameTa: "எண்ணெய்", nameEn: "Oil", qty: 1, unit: "லிட்டர்", minAlert: 2 }
      ],
      suppliers: [{ id: "s1", name: "Milk man", phone: "" }],
      supplierTx: [
        { id: "t1", supplierId: "s1", type: "bill", amount: 1000, date: day(-1), note: "", method: "", entryId: "" },
        { id: "t2", supplierId: "s1", type: "payment", amount: 400, date: day(-1), note: "", method: "cash", entryId: "" }
      ]
    };
    var out = {};
    out["kadai-tracker-v3"] = JSON.stringify(entries);
    out["kadai-tracker-settings-v3"] = JSON.stringify(settings);
    return out;
  }

  /* ------------------------------------------------------------------ helpers */
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function tx(o, lang, cls) {
    if (!o) return "";
    var h = '<div class="kh-m' + (cls ? " " + cls : "") + '">' + esc(o[lang] || o.en) + "</div>";
    if (lang !== "en") h += '<div class="kh-e">' + esc(o.en) + "</div>";
    return h;
  }
  function plain(o, lang) { return (o && (o[lang] || o.en)) || ""; }
  function byId(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return null; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function pickLang(l) { return LANGS.indexOf(l) >= 0 ? l : "ta"; }
  function storedLang() {
    try { var s = JSON.parse(localStorage.getItem("kadai-tracker-settings-v3") || "null"); if (s && LANGS.indexOf(s.lang) >= 0) return s.lang; } catch (e) { /* ignore */ }
    return null;
  }
  function helpUrl() { try { return new URL("help.html", location.href).href; } catch (e) { return "help.html"; } }
  function demoUrl(lang) {
    var u = new URL("index.html", location.href), th = "";
    try { if (root.KadaiTheme) { var c = root.KadaiTheme.read(); th = "&theme=" + c.mode + "." + c.accent; } } catch (e) { th = ""; }
    u.search = "?demo=1&lang=" + lang + th; u.hash = ""; return u.href;
  }

  var CSS = [
    ":root{--kh-bg:#F3E6D0;--kh-ink:#1C120C;--kh-paper:#FFFBF4;--kh-line:#E2CDB6;--kh-line2:#C9AD8E;--kh-warn:#FFF4DB;--kh-warnline:#F0C36B;--kh-muted:#6B5242;--kh-tip:#E7F7EE;--kh-imgbg:#EFE3D1;--kh-green-t:#0A6B3C;--kh-red-t:#B91C1C;--kh-head:#3A2416;--kh-head2:#5A3822}",
    "html[data-theme=\"dark\"]{color-scheme:dark;--kh-bg:#17110D;--kh-ink:#F4EADC;--kh-paper:#231A14;--kh-line:#4A3B2E;--kh-line2:#6A5645;--kh-warn:#3D3014;--kh-warnline:#7A5A1A;--kh-muted:#CBB9A6;--kh-tip:#14301F;--kh-imgbg:#2C2219;--kh-green-t:#5BD68E;--kh-red-t:#FF8A80}",
    ".kh-langs button{color:var(--kh-ink)}",
    ".kh{font-family:'Noto Sans Tamil','Noto Sans Tamil UI','Hind Madurai','Catamaran','Mukta Malar','Noto Sans Devanagari','Noto Sans Devanagari UI','Mukta','Hind','Nirmala UI','Latha','Mangal',system-ui,sans-serif;color:var(--kh-ink);background:var(--kh-bg);min-height:100%;box-sizing:border-box;padding:0 0 40px}",
    ".kh *{box-sizing:border-box}",
    ".kh-top{position:sticky;top:0;z-index:5;background:var(--kh-head);color:#fff;display:flex;align-items:center;gap:8px;padding:10px 12px}",
    ".kh-top h2{margin:0;font-size:19px;flex:1;line-height:1.2}",
    ".kh-top .kh-e{color:#E8D2BC}",
    ".kh button{font:inherit;cursor:pointer}",
    ".kh-btn{min-height:48px;border-radius:14px;border:2px solid var(--kh-head);background:var(--kh-paper);color:var(--kh-ink);font-weight:800;font-size:17px;padding:8px 14px}",
    ".kh-btn.pri{background:#0A6B3C;border-color:#0A6B3C;color:#fff}",
    ".kh-btn.sm{min-height:40px;font-size:15px;padding:6px 10px}",
    ".kh-top .kh-btn{min-height:42px;font-size:15px;background:var(--kh-head2);border-color:var(--kh-head2);color:#fff}",
    ".kh-langs{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px 0}",
    ".kh-langs button{min-height:44px;padding:6px 14px;border-radius:22px;border:2px solid var(--kh-line2);background:var(--kh-paper);font-size:16px;font-weight:700}",
    ".kh-langs button.on{background:var(--kh-head);color:#fff;border-color:var(--kh-head)}",
    ".kh-wrap{padding:12px;max-width:760px;margin:0 auto}",
    ".kh-intro{background:var(--kh-warn);border:2px solid var(--kh-warnline);border-radius:16px;padding:12px;margin:12px 0}",
    ".kh-m{font-size:20px;line-height:1.5;font-weight:700}",
    ".kh-e{font-size:13.5px;line-height:1.4;color:var(--kh-muted);font-weight:500;margin-top:1px}",
    ".kh-card{background:var(--kh-paper);border:2px solid var(--kh-line);border-radius:18px;padding:12px;margin:10px 0;display:flex;gap:12px;align-items:center}",
    ".kh-ic{font-size:34px;width:46px;text-align:center;flex:none}",
    ".kh-card .kh-body{flex:1;min-width:0}",
    ".kh-card .kh-m{font-size:20px}",
    ".kh-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}",
    ".kh-sec{background:var(--kh-paper);border:2px solid var(--kh-line);border-radius:20px;padding:14px;margin:14px 0}",
    ".kh-sec h3{margin:0;display:flex;gap:10px;align-items:center}",
    ".kh-sec h3 .kh-m{font-size:25px}",
    ".kh-lead{margin:8px 0 10px}",
    ".kh-fig{margin:10px 0;text-align:center}",
    ".kh-fig img{width:100%;max-width:340px;height:auto;border:2px solid var(--kh-line2);border-radius:16px;background:var(--kh-imgbg);aspect-ratio:390/844;object-fit:cover}",
    ".kh-steps{list-style:none;margin:10px 0 0;padding:0}",
    ".kh-steps li{display:flex;gap:10px;align-items:flex-start;margin:0 0 12px;padding-bottom:12px;border-bottom:1px dashed var(--kh-line)}",
    ".kh-steps li:last-child{border-bottom:0}",
    ".kh-n{flex:none;width:34px;height:34px;border-radius:50%;background:#E11D48;color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:17px;margin-top:2px}",
    ".kh-tip{background:var(--kh-tip);border-radius:14px;padding:10px 12px;margin:10px 0}",
    ".kh-tip .kh-m{font-size:18px}",
    ".kh-tag{font-weight:800;color:var(--kh-green-t);font-size:15px}",
    ".kh-qa{border-bottom:1px dashed var(--kh-line);padding:10px 0}",
    ".kh-q .kh-m{color:var(--kh-red-t)}",
    ".kh-a{margin-top:4px}",
    ".kh-a .kh-m{font-size:18px;font-weight:600}",
    ".kh-toc a{display:block;padding:8px 4px;color:var(--kh-ink);text-decoration:none;font-weight:700;font-size:18px}",
    ".kh-note{font-size:14px;color:var(--kh-muted);margin:8px 0}",
    /* player */
    ".kh-pl{position:fixed;inset:0;z-index:2000;background:#1C120C;display:flex;flex-direction:column;color:#fff}",
    ".kh-pl-h{display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--kh-head)}",
    ".kh-pl-h .kh-pt{flex:1;min-width:0;font-weight:800;font-size:17px;line-height:1.2}",
    ".kh-pl-h .kh-btn{min-height:42px;background:var(--kh-head2);border-color:var(--kh-head2);color:#fff;font-size:15px}",
    ".kh-badge{font-size:11px;background:#C2610A;border-radius:10px;padding:2px 8px;display:inline-block;margin-top:2px;font-weight:700}",
    ".kh-pl-f{flex:1;min-height:200px;display:flex;justify-content:center;background:#2B1A10;padding:6px}",
    ".kh-pl-f iframe{width:100%;max-width:430px;height:100%;border:0;border-radius:12px;background:var(--kh-bg)}",
    ".kh-pl-c{background:var(--kh-paper);color:var(--kh-ink);padding:10px 14px;max-height:36vh;overflow-y:auto;min-height:92px}",
    ".kh-pl-c .kh-m{font-size:20px}",
    ".kh-pl-b{background:var(--kh-head);padding:8px 10px 12px}",
    ".kh-prog{height:6px;background:var(--kh-head2);border-radius:3px;overflow:hidden;margin-bottom:8px}",
    ".kh-prog i{display:block;height:100%;background:#FFC83D;width:0;transition:width .3s}",
    ".kh-ctl{display:flex;align-items:center;justify-content:center;gap:8px}",
    ".kh-ctl .kh-btn{min-width:58px;font-size:22px;background:var(--kh-head2);border-color:var(--kh-head2);color:#fff}",
    ".kh-ctl .kh-btn.pri{background:#0A6B3C;border-color:#0A6B3C}",
    ".kh-ctl .kh-cnt{min-width:64px;text-align:center;font-weight:800}",
    ".kh-pl-n{font-size:13px;color:#FFD9A8;text-align:center;margin-top:4px;min-height:16px}",
    "@media print{.kh{background:#fff;--kh-ink:#1C120C;--kh-paper:#fff;--kh-muted:#444;--kh-line:#999;--kh-line2:#999;--kh-tip:#fff;--kh-warn:#fff;--kh-warnline:#999;--kh-imgbg:#fff;--kh-green-t:#0A6B3C;--kh-red-t:#B91C1C}.kh-top,.kh-langs,.kh-btns,.kh-noprint{display:none!important}.kh-sec{page-break-inside:avoid;break-inside:avoid;border:1px solid #999;margin:0 0 10px}.kh-sec:not(:first-of-type){page-break-before:always}.kh-fig img{max-width:240px}.kh-pl{display:none!important}}"
  ].join("\n");
  function injectCss() {
    if (document.getElementById("kh-css")) return;
    var s = document.createElement("style");
    s.id = "kh-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ screenshots (lazy, one small text file per language) */
  var imgLoading = {};
  function ensureImgs(lang, cb) {
    var bag = (root.KadaiHelpImg = root.KadaiHelpImg || {});
    if (bag[lang]) { cb(bag[lang]); return; }
    if (imgLoading[lang]) { imgLoading[lang].push(cb); return; }
    imgLoading[lang] = [cb];
    var sc = document.createElement("script");
    var v = root.KADAI_BUILD ? "?v=" + encodeURIComponent(root.KADAI_BUILD) : "";
    sc.src = "help-img-" + lang + ".js" + v;
    var done = function (ok) { var q = imgLoading[lang]; delete imgLoading[lang]; (q || []).forEach(function (f) { try { f(ok ? bag[lang] : null); } catch (e) { /* ignore */ } }); };
    sc.onload = function () { done(true); };
    sc.onerror = function () { done(false); };
    document.head.appendChild(sc);
  }
  function fillImgs(container, lang) {
    var imgs = container.querySelectorAll("img[data-img]");
    if (!imgs.length) return;
    ensureImgs(lang, function (bag) {
      if (!bag) return;
      Array.prototype.forEach.call(container.querySelectorAll("img[data-img]"), function (im) {
        var src = bag[im.getAttribute("data-img")];
        if (src && im.getAttribute("data-lang") === lang) im.src = src;
      });
    });
  }

  /* ------------------------------------------------------------------ section HTML (used by the app and by help.html) */
  function sectionHtml(sec, lang, o) {
    o = o || {};
    var h = '<article class="kh-sec" id="kh-s-' + sec.id + '" data-sec="' + sec.id + '">';
    h += '<h3><span class="kh-ic">' + sec.icon + "</span><div>" + tx(sec.title, lang) + "</div></h3>";
    h += '<div class="kh-lead">' + tx(sec.lead, lang) + "</div>";
    h += '<figure class="kh-fig"><img data-img="' + sec.id + '" data-lang="' + lang + '" alt="' + esc(plain(UI.shotAlt, lang) + " — " + plain(sec.title, lang)) + '" width="390" height="844" decoding="async"></figure>';
    if (sec.steps && sec.steps.length) {
      h += '<ol class="kh-steps">';
      sec.steps.forEach(function (s, i) { h += '<li><span class="kh-n">' + (i + 1) + "</span><div>" + tx(s.x, lang) + "</div></li>"; });
      h += "</ol>";
    }
    if (sec.qa) sec.qa.forEach(function (q) { h += '<div class="kh-qa"><div class="kh-q">' + tx(q.q, lang) + '</div><div class="kh-a">' + tx(q.a, lang) + "</div></div>"; });
    (sec.tips || []).forEach(function (tp) { h += '<div class="kh-tip"><div class="kh-tag">' + esc(plain(UI.tip, lang)) + "</div>" + tx(tp, lang) + "</div>"; });
    if (sec.demo && !o.noWatch) h += '<div class="kh-btns kh-noprint"><button type="button" class="kh-btn pri" data-watch="' + sec.id + '">' + esc(plain(UI.watch, lang)) + "</button></div>";
    return h + "</article>";
  }

  function langsHtml(lang) {
    return '<div class="kh-langs" role="group" aria-label="Language">' + LANGS.map(function (l) {
      return '<button type="button" data-hl="' + l + '"' + (l === lang ? ' class="on"' : "") + ">" + esc(UI.langName[l]) + "</button>";
    }).join("") + "</div>";
  }

  function shareLink(lang, done) {
    var url = helpUrl() + "?lang=" + lang;
    var data = { title: plain(UI.pageTitle, lang), text: plain(UI.pageTitle, lang), url: url };
    function copy() {
      var ok = false;
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url); ok = true; } } catch (e) { ok = false; }
      done(ok ? plain(UI.copied, lang) : url);
    }
    if (navigator.share) { navigator.share(data).then(function () { done(""); }).catch(function (e) { if (!e || e.name !== "AbortError") copy(); else done(""); }); }
    else copy();
  }

  /* ------------------------------------------------------------------ in-app / page mount */
  var ctx = null;
  function render() {
    if (!ctx) return;
    var el = ctx.el, lang = ctx.lang, v = ctx.view, h = "";
    injectCss();
    h += '<div class="kh">';
    var inApp = ctx.mode === "app";
    if (inApp) {
      var back = v.name === "read" ? UI.back : UI.close;
      h += '<div class="kh-top"><button type="button" class="kh-btn" data-act="' + (v.name === "read" ? "home" : "close") + '">' + esc(plain(back, lang)) + "</button><h2>" + tx(v.name === "read" ? byId(v.id).title : UI.title, lang) + "</h2></div>";
      h += langsHtml(lang);
      h += '<div class="kh-wrap">';
      if (v.name === "home") {
        h += '<div class="kh-intro">' + tx(UI.intro, lang) + "</div>";
        SECTIONS.forEach(function (sec, i) {
          h += '<div class="kh-card"><div class="kh-ic">' + sec.icon + '</div><div class="kh-body"><div class="kh-m">' + (i + 1) + ". " + esc(plain(sec.title, lang)) + "</div>" + (lang !== "en" ? '<div class="kh-e">' + esc(sec.title.en) + "</div>" : "") +
            '<div class="kh-btns"><button type="button" class="kh-btn sm" data-read="' + sec.id + '">' + esc(plain(UI.read, lang)) + "</button>" +
            (sec.demo ? '<button type="button" class="kh-btn sm pri" data-watch="' + sec.id + '">' + esc(plain(UI.watch, lang)) + "</button>" : "") + "</div></div></div>";
        });
        h += '<div class="kh-btns"><a class="kh-btn" style="text-decoration:none;display:inline-flex;align-items:center" target="_blank" rel="noopener" href="' + esc(helpUrl() + "?lang=" + lang) + '">' + esc(plain(UI.printable, lang)) + '</a><button type="button" class="kh-btn" data-act="share">' + esc(plain(UI.share, lang)) + '</button></div><div class="kh-note" id="kh-msg" role="status"></div>';
      } else {
        var sec = byId(v.id);
        h += sectionHtml(sec, lang, {});
        h += '<div class="kh-btns"><button type="button" class="kh-btn" data-act="home">' + esc(plain(UI.back, lang)) + "</button></div>";
      }
      h += "</div>";
    } else {
      h += '<div class="kh-top"><h2>' + tx(UI.pageTitle, lang) + '</h2><button type="button" class="kh-btn" data-act="print">' + esc(plain(UI.print, lang)) + '</button><button type="button" class="kh-btn" data-act="share">' + esc(plain(UI.share, lang)) + "</button></div>";
      h += langsHtml(lang);
      h += '<div class="kh-wrap"><div class="kh-note" id="kh-msg" role="status">' + esc(plain(UI.pageSub, lang)) + "</div>";
      h += '<div class="kh-intro">' + tx(UI.intro, lang) + "</div>";
      h += '<div class="kh-toc kh-noprint"><div class="kh-tag">' + esc(plain(UI.contents, lang)) + "</div>" + SECTIONS.map(function (s, i) { return '<a href="#kh-s-' + s.id + '">' + s.icon + " " + (i + 1) + ". " + esc(plain(s.title, lang)) + "</a>"; }).join("") + "</div>";
      h += '<a class="kh-btn kh-noprint" style="text-decoration:none;display:inline-flex;align-items:center" href="index.html">' + esc(plain(UI.openApp, lang)) + "</a>";
      SECTIONS.forEach(function (sec) { h += sectionHtml(sec, lang, {}); });
      h += "</div>";
    }
    h += "</div>";
    el.innerHTML = h;
    fillImgs(el, lang);
    if (inApp) el.scrollTop = 0;
  }
  function onClick(e) {
    if (!ctx) return;
    var b = e.target.closest ? e.target.closest("[data-hl],[data-read],[data-watch],[data-act]") : null;
    if (!b || !ctx.el.contains(b)) return;
    if (b.hasAttribute("data-hl")) {
      ctx.lang = b.getAttribute("data-hl");
      var y = window.scrollY || 0;
      try { if (ctx.mode === "page") { history.replaceState(null, "", "?lang=" + ctx.lang + location.hash); document.documentElement.lang = ctx.lang; } } catch (x) { /* ignore */ }
      render();
      if (ctx.mode === "page") window.scrollTo(0, y);
      return;
    }
    if (b.hasAttribute("data-read")) { ctx.view = { name: "read", id: b.getAttribute("data-read") }; render(); return; }
    if (b.hasAttribute("data-watch")) { play(b.getAttribute("data-watch"), ctx.lang); return; }
    var a = b.getAttribute("data-act");
    if (a === "home") { ctx.view = { name: "home" }; render(); }
    else if (a === "close") { if (ctx.onClose) ctx.onClose(); }
    else if (a === "print") { window.print && printAll(); }
    else if (a === "share") {
      shareLink(ctx.lang, function (m) { var n = document.getElementById("kh-msg"); if (n && m) n.textContent = m; });
    }
  }
  function printAll() {
    if (!ctx) return;
    // make sure every picture of this language is in before the print dialog opens
    ensureImgs(ctx.lang, function () { fillImgs(ctx.el, ctx.lang); setTimeout(function () { window.print(); }, 250); });
  }
  function mount(el, o) {
    o = o || {};
    if (ctx && ctx.el && ctx.el !== el) ctx.el.removeEventListener("click", ctx.handler);
    ctx = { el: el, lang: pickLang(o.lang || storedLang() || "ta"), mode: o.mode === "page" ? "page" : "app", onClose: o.onClose || null, view: { name: "home" } };
    ctx.handler = onClick;
    el.addEventListener("click", onClick);
    if (o.section && byId(o.section) && ctx.mode === "app") ctx.view = { name: "read", id: o.section };
    render();
  }
  function unmount(el) {
    closePlayer();
    if (ctx && (!el || ctx.el === el)) { ctx.el.removeEventListener("click", onClick); ctx = null; }
  }
  function back() {
    if (player) { closePlayer(); return true; }
    if (ctx && ctx.mode === "app" && ctx.view.name === "read") { ctx.view = { name: "home" }; render(); return true; }
    return false;
  }

  /* ------------------------------------------------------------------ guided demo player */
  var player = null;

  function resolve(v, lang) { return v && typeof v === "object" && !Array.isArray(v) ? (v[lang] || v.en) : v; }
  function actList(d) { if (!d) return []; return typeof d[0] === "string" ? [d] : d; }

  /* run one action inside the practice shop (win = iframe window) */
  function doAct(win, a, lang) {
    var doc = win.document, kind = a[0], el;
    if (kind === "closeAll") { if (win.__kadaiDemoApi) win.__kadaiDemoApi.closeAll(); return true; }
    el = doc.querySelector(a[1]);
    if (!el) return false;
    if (kind === "click") { el.click(); return true; }
    if (kind === "type") {
      el.value = String(resolve(a[2], lang));
      el.dispatchEvent(new win.Event("input", { bubbles: true }));
      el.dispatchEvent(new win.Event("change", { bubbles: true }));
      return true;
    }
    if (kind === "submit") { el.dispatchEvent(new win.Event("submit", { cancelable: true, bubbles: true })); return true; }
    return false;
  }
  function runDo(win, d, lang) {
    var ok = true;
    actList(d).forEach(function (a) { try { if (!doAct(win, a, lang)) ok = false; } catch (e) { ok = false; } });
    return ok;
  }

  function visibleRect(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  }
  function ensureHlStyle(doc) {
    if (doc.getElementById("__khs")) return;
    var s = doc.createElement("style");
    s.id = "__khs";
    s.textContent = "@keyframes __khp{0%,100%{box-shadow:0 0 0 100vmax rgba(20,10,5,.5),0 0 0 0 rgba(255,200,61,.9)}50%{box-shadow:0 0 0 100vmax rgba(20,10,5,.5),0 0 0 10px rgba(255,200,61,0)}}" +
      "#__khhl{position:fixed;z-index:2147483000;pointer-events:none;border:4px solid #FFC83D;border-radius:14px;animation:__khp 1.4s infinite}" +
      "#__khhl b{position:absolute;right:-6px;bottom:-30px;font-size:30px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5));font-weight:400}";
    doc.head.appendChild(s);
  }
  function clearHl(doc) { var o = doc.getElementById("__khhl"); if (o && o.parentNode) o.parentNode.removeChild(o); }
  /* spotlight one element in the practice shop; returns true when found */
  function highlight(win, sel) {
    var doc = win.document;
    clearHl(doc);
    if (!sel) return false;
    var el = doc.querySelector(sel);
    if (!el) return false;
    ensureHlStyle(doc);
    try { el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" }); } catch (e) { try { el.scrollIntoView(); } catch (e2) { /* ignore */ } }
    var r = visibleRect(el);
    if (!r) return false;
    var vw = doc.documentElement.clientWidth, vh = doc.documentElement.clientHeight;
    var top = Math.max(2, r.top - 4), left = Math.max(2, r.left - 4);
    var w = Math.min(r.width + 8, vw - left - 2), hh = Math.min(r.height + 8, vh - top - 2);
    var o = doc.createElement("div");
    o.id = "__khhl";
    o.style.cssText = "left:" + left + "px;top:" + top + "px;width:" + w + "px;height:" + hh + "px";
    var hand = doc.createElement("b");
    hand.textContent = "👆";
    if (top + hh > vh - 40) { hand.style.bottom = "auto"; hand.style.top = "-34px"; hand.textContent = "👇"; }
    o.appendChild(hand);
    doc.body.appendChild(o);
    return true;
  }
  /* numbered red boxes for the screenshots: marks = [{sel, n}] */
  function annotate(win, marks) {
    var doc = win.document, found = [];
    clearHl(doc);
    var st = doc.createElement("style");
    st.textContent = ".__kha{position:fixed;z-index:2147483000;pointer-events:none;border:4px solid #E11D48;border-radius:14px;box-shadow:0 0 0 3px rgba(255,255,255,.85)}.__kha i{position:absolute;left:-4px;top:-16px;min-width:34px;height:34px;border-radius:17px;background:#E11D48;color:#fff;font:800 20px/34px system-ui,sans-serif;text-align:center;font-style:normal;border:3px solid #fff;padding:0 4px}";
    doc.head.appendChild(st);
    marks.forEach(function (m) {
      var el = doc.querySelector(m.sel);
      var r = el && visibleRect(el);
      if (!r) { found.push({ n: m.n, found: false }); return; }
      var vw = doc.documentElement.clientWidth, vh = doc.documentElement.clientHeight;
      var top = Math.max(18, r.top - 3), left = Math.max(8, r.left - 3);
      var w = Math.min(r.width + 6, vw - left - 4), hh = Math.min(r.height + 6, vh - top - 4);
      if (hh < 10 || top > vh) { found.push({ n: m.n, found: false }); return; }
      var d = doc.createElement("div");
      d.className = "__kha";
      d.style.cssText = "left:" + left + "px;top:" + top + "px;width:" + w + "px;height:" + hh + "px";
      d.innerHTML = "<i>" + m.n + "</i>";
      doc.body.appendChild(d);
      found.push({ n: m.n, found: true });
    });
    return found;
  }

  function canSpeak() { return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function"; }
  function voiceFor(lang) {
    try {
      var vs = window.speechSynthesis.getVoices() || [];
      if (!vs.length) return { ok: true, voice: null }; // Android often lists none but still speaks by language code
      var base = VOICE[lang].slice(0, 2);
      for (var i = 0; i < vs.length; i++) if (String(vs[i].lang).toLowerCase().replace("_", "-").indexOf(base) === 0) return { ok: true, voice: vs[i] };
      return { ok: false, voice: null };
    } catch (e) { return { ok: false, voice: null }; }
  }

  function play(secId, lang) {
    closePlayer();
    var sec = byId(secId);
    if (!sec || !sec.demo) return;
    injectCss();
    var L = pickLang(lang);
    var n = sec.steps.length;
    var ov = document.createElement("div");
    ov.className = "kh-pl kh";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.innerHTML = '<div class="kh-pl-h"><button type="button" class="kh-btn" data-pl="close" aria-label="' + esc(plain(UI.close, L)) + '">✕</button><div class="kh-pt">' + esc(plain(sec.title, L)) + '<br><span class="kh-badge">' + esc(plain(UI.practice, L)) + "</span></div></div>" +
      '<div class="kh-pl-f"><iframe title="demo" allow=""></iframe></div><div class="kh-pl-c" id="kh-cap" aria-live="polite"></div>' +
      '<div class="kh-pl-b"><div class="kh-prog"><i></i></div><div class="kh-ctl"><button type="button" class="kh-btn" data-pl="prev" aria-label="' + esc(plain(UI.prev, L)) + '">⏮</button>' +
      '<button type="button" class="kh-btn pri" data-pl="play" aria-label="' + esc(plain(UI.pause, L)) + '">⏸</button><button type="button" class="kh-btn" data-pl="next" aria-label="' + esc(plain(UI.next, L)) + '">⏭</button>' +
      '<button type="button" class="kh-btn" data-pl="snd" aria-label="' + esc(plain(UI.soundOn, L)) + '">🔊</button><span class="kh-cnt"></span></div><div class="kh-pl-n" id="kh-pln"></div></div>';
    document.body.appendChild(ov);
    var frame = ov.querySelector("iframe");
    var P = { ov: ov, frame: frame, sec: sec, lang: L, idx: 0, applied: 0, playing: true, speak: canSpeak(), token: 0, dead: false };
    player = P;
    var cap = ov.querySelector("#kh-cap"), cnt = ov.querySelector(".kh-cnt"), bar = ov.querySelector(".kh-prog i"), note = ov.querySelector("#kh-pln");
    var btnPlay = ov.querySelector('[data-pl="play"]'), btnSnd = ov.querySelector('[data-pl="snd"]');

    function win() { try { return frame.contentWindow; } catch (e) { return null; } }
    function setPlayBtn() { btnPlay.textContent = P.playing ? "⏸" : "▶"; btnPlay.setAttribute("aria-label", plain(P.playing ? UI.pause : UI.play, L)); }
    function setSndBtn() { btnSnd.textContent = P.speak ? "🔊" : "🔇"; btnSnd.setAttribute("aria-label", plain(P.speak ? UI.soundOn : UI.soundOff, L)); btnSnd.style.opacity = P.speak ? "1" : ".6"; }
    function stopSpeech() { try { if (canSpeak()) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    function showCaption(i) {
      cap.innerHTML = tx(sec.steps[i].x, L);
      cnt.textContent = (i + 1) + " / " + n;
      bar.style.width = Math.round(((i + 1) / n) * 100) + "%";
    }
    function ready() {
      return new Promise(function (resolveReady) {
        var t0 = Date.now();
        (function poll() {
          var w = win();
          if (P.dead) { resolveReady(false); return; }
          if (w && w.__kadaiDemoApi && w.__kadaiDemoApi.ready) { resolveReady(true); return; }
          if (Date.now() - t0 > 9000) { resolveReady(false); return; }
          setTimeout(poll, 150);
        })();
      });
    }
    function load() {
      return new Promise(function (res) {
        frame.onload = function () { res(); };
        frame.src = demoUrl(L);
      }).then(ready);
    }
    function hold(ms, tok) { // wait ms, abort when the token changes
      return new Promise(function (res) {
        var t0 = Date.now();
        (function tick() { if (tok !== P.token || P.dead) { res(false); return; } if (Date.now() - t0 >= ms) { res(true); return; } setTimeout(tick, 80); })();
      });
    }
    function narrate(text, tok) {
      var est = Math.min(15000, 2400 + text.length * 55);
      if (!P.speak || !canSpeak()) return hold(est, tok);
      return new Promise(function (res) {
        var done = false;
        function fin(ok) { if (done) return; done = true; res(ok); }
        try {
          window.speechSynthesis.cancel();
          var u = new window.SpeechSynthesisUtterance(text);
          u.lang = VOICE[L];
          var v = voiceFor(L);
          if (v.voice) u.voice = v.voice;
          u.rate = 0.92;
          u.onend = function () { setTimeout(function () { fin(tok === P.token); }, 500); };
          u.onerror = function () { hold(est, tok).then(fin); };
          window.speechSynthesis.speak(u);
          setTimeout(function () { hold(est * 2.5 + 3000, tok).then(function () { if (tok === P.token) fin(true); }); }, 0);
        } catch (e) { hold(est, tok).then(fin); }
      });
    }
    function show(i) {
      P.idx = i;
      showCaption(i);
      var s = sec.steps[i];
      var tries = 0;
      (function tryHl() {
        var w = win();
        if (!w || P.dead || P.idx !== i) return;
        var ok = false;
        try { ok = highlight(w, s.sel); } catch (e) { ok = false; }
        if (!ok && s.sel && tries++ < 4) setTimeout(tryHl, 350);
      })();
    }
    function applyStep(i) {
      if (P.applied > i) return;
      var w = win();
      var d = sec.steps[i]["do"];
      if (w && d) runDo(w, d, L);
      P.applied = i + 1;
    }
    function finish() {
      P.playing = false; setPlayBtn();
      var w = win(); if (w) try { clearHl(w.document); } catch (e) { /* ignore */ }
      cap.innerHTML = '<div class="kh-m">' + esc(plain(UI.finished, L)) + '</div><div style="margin-top:8px"><button type="button" class="kh-btn pri" data-pl="replay">' + esc(plain(UI.replay, L)) + "</button></div>";
      note.textContent = "";
    }
    async function run(from) {
      var tok = ++P.token;
      for (var i = from; i < n; i++) {
        if (tok !== P.token || P.dead) return;
        show(i);
        if (!(await hold(900, tok))) return;
        var okN = await narrate(plain(sec.steps[i].x, L), tok);
        if (!okN || tok !== P.token) return;
        applyStep(i);
        if (i === n - 1) break;
        if (!(await hold(900, tok))) return;
      }
      if (tok === P.token) finish();
    }
    async function restartAt(i, autoplay) {
      P.token++; stopSpeech();
      note.textContent = "";
      cap.innerHTML = "";
      P.applied = 0;
      var ok = await load();
      if (P.dead) return;
      if (!ok) { cap.innerHTML = '<div class="kh-m">' + esc(plain(UI.demoFail, L)) + "</div>"; P.playing = false; setPlayBtn(); return; }
      var w = win();
      for (var k = 0; k < i; k++) { runDo(w, sec.steps[k]["do"], L); P.applied = k + 1; await sleep(60); }
      await sleep(250);
      if (autoplay) { P.playing = true; setPlayBtn(); run(i); } else { show(i); }
    }
    P.restartAt = restartAt;
    function pause() { P.playing = false; P.token++; stopSpeech(); setPlayBtn(); }
    function resume() { P.playing = true; setPlayBtn(); run(P.idx); }
    function next() {
      if (P.idx >= n - 1) return;
      var wasPlaying = P.playing;
      P.token++; stopSpeech();
      applyStep(P.idx);
      if (wasPlaying) { P.playing = true; setPlayBtn(); setTimeout(function () { run(P.idx + 1); }, 400); }
      else setTimeout(function () { show(P.idx + 1); }, 400);
    }
    function prev() {
      var wasPlaying = P.playing;
      restartAt(Math.max(0, P.idx - 1), wasPlaying);
    }
    ov.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pl]");
      if (!b) return;
      var k = b.getAttribute("data-pl");
      if (k === "close") closePlayer();
      else if (k === "play") { if (P.playing) pause(); else resume(); }
      else if (k === "next") next();
      else if (k === "prev") prev();
      else if (k === "replay") restartAt(0, true);
      else if (k === "snd") {
        P.speak = canSpeak() ? !P.speak : false; setSndBtn();
        if (!P.speak) stopSpeech();
        else { var v = voiceFor(L); note.textContent = v.ok ? "" : plain(UI.noVoice, L); }
      }
    });
    if (!canSpeak()) btnSnd.style.display = "none";
    else { var v0 = voiceFor(L); if (!v0.ok) { P.speak = false; note.textContent = plain(UI.noVoice, L); } }
    setPlayBtn(); setSndBtn();
    showCaption(0);
    restartAt(0, true);
  }
  function closePlayer() {
    if (!player) return;
    var P = player;
    player = null;
    P.dead = true; P.token++;
    try { if (canSpeak()) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    try { P.frame.src = "about:blank"; } catch (e) { /* ignore */ }
    if (P.ov && P.ov.parentNode) P.ov.parentNode.removeChild(P.ov);
  }

  /* used by the tests and by tools/make-help-shots.js: run a section's steps on a practice-shop window without delays */
  async function walk(win, sec, lang, onStep) {
    var report = [];
    for (var i = 0; i < sec.steps.length; i++) {
      var s = sec.steps[i];
      var info = { i: i, sel: s.sel || null, found: !s.sel, visible: !s.sel };
      if (s.sel) {
        var el = win.document.querySelector(s.sel);
        info.found = !!el;
        if (el) { try { el.scrollIntoView({ block: "center", behavior: "instant" }); } catch (e) { /* ignore */ } info.visible = !!visibleRect(el); }
      }
      if (onStep) await onStep(i, info);
      report.push(info);
      if (s["do"]) runDo(win, s["do"], lang);
      await sleep(120);
    }
    return report;
  }

  var api = {
    LANGS: LANGS, SECTIONS: SECTIONS, UI: UI, EX: EX, EX_EXPECT: EX_EXPECT, VOICE: VOICE,
    demoSeed: demoSeed, mount: mount, unmount: unmount, back: back, play: play, closePlayer: closePlayer,
    sectionHtml: sectionHtml, annotate: annotate, highlight: highlight, runDo: runDo, walk: walk, plain: plain, byId: byId,
    helpUrl: helpUrl, demoUrl: demoUrl, injectCss: injectCss, tx: tx, currentLang: function () { return ctx ? ctx.lang : null; }
  };
  root.KadaiHelp = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
