import type { Lesson } from "@/lib/types";

export const phishingUrls01: Lesson = {
  id: "phishing-urls-01",
  slug: "phishing-url-recognition",
  topic: "Cyber Hygiene",
  estimatedMinutes: 7,
  title: {
    en: "Phishing URL Recognition",
    hi: "फ़िशिंग URL की पहचान",
    te: "ఫిషింగ్ URL గుర్తింపు",
  },
  summary: {
    en: "Inspect URL structure — scheme, registrable domain, subdomains, lookalike characters, and redirects — to spot phishing links before clicking.",
    hi: "क्लिक करने से पहले फ़िशिंग लिंक पहचानने के लिए URL की संरचना — scheme, मुख्य डोमेन, सबडोमेन, मिलते-जुलते अक्षर और रीडायरेक्ट — की जाँच करना सीखें।",
    te: "క్లిక్ చేసే ముందు ఫిషింగ్ లింక్‌లను గుర్తించడానికి URL నిర్మాణం — scheme, ప్రధాన డొమైన్, సబ్‌డొమైన్, ఒకేలా కనిపించే అక్షరాలు మరియు రీడైరెక్ట్‌లను పరిశీలించడం నేర్చుకోండి.",
  },
  sections: [
    {
      id: "anatomy-of-url",
      title: {
        en: "1. Read the Registrable Domain Right Before the First `/`",
        hi: "1. पहले `/` से ठीक पहले वाले मुख्य डोमेन को पढ़ें",
        te: "1. మొదటి `/` కు ముందు ఉన్న ప్రధాన డొమైన్‌ను చదవండి",
      },
      body: {
        en: "In `https://login.bank-alerts.example.com/verify`, the actual owner is `example.com`, NOT `login` or `bank-alerts`. Attackers put trusted brand names into subdomains to trick readers who scan only the left side of a URL.",
        hi: "`https://login.bank-alerts.example.com/verify` में असली डोमेन `example.com` है, न कि `login` या `bank-alerts`। हमलावर केवल बायाँ हिस्सा पढ़ने वालों को धोखा देने के लिए सबडोमेन में भरोसेमंद नाम डालते हैं।",
        te: "`https://login.bank-alerts.example.com/verify` లో అసలు డొమైన్ `example.com`, అంతేకానీ `login` లేదా `bank-alerts` కాదు. మోసగాళ్లు ఎడమవైపు మాత్రమే చూసేవారిని మోసం చేయడానికి సబ్‌డొమైన్‌లలో నమ్మకమైన పేర్లు పెడతారు.",
      },
      codeExample: `https://support.mybank.verify-session.example/login
        └── subdomains ──┘└── real domain ─┘`,
      codeCaption: {
        en: "Fictional non-clickable example: the real domain is verify-session.example, not mybank.",
        hi: "काल्पनिक उदाहरण: असली डोमेन verify-session.example है, mybank नहीं।",
        te: "కల్పిత ఉదాహరణ: అసలు డొమైన్ verify-session.example, mybank కాదు.",
      },
    },
    {
      id: "lookalikes-and-at",
      title: {
        en: "2. Spot Lookalike Domains (Typosquatting) & `@` Tricks",
        hi: "2. मिलते-जुलते डोमेन और `@` चाल की पहचान",
        te: "2. ఒకేలా కనిపించే డొమైన్లు మరియు `@` ట్రిక్స్ గుర్తించడం",
      },
      body: {
        en: "Watch for swapped characters like `rn` vs `m`, `0` vs `O`, or `paypa1.example`. Also watch for `@` in a URL: in `https://trusted.example@phish.example/home`, browsers treat everything before `@` as userinfo and actually connect to `phish.example`.",
        hi: "`rn` बनाम `m`, `0` बनाम `O`, या `paypa1.example` जैसे बदलाव देखें। साथ ही `@` से सावधान रहें: `https://trusted.example@phish.example/home` में ब्राउज़र `@` के बाद वाले डोमेन `phish.example` से जुड़ता है।",
        te: "`rn` vs `m`, `0` vs `O`, లేదా `paypa1.example` వంటి మార్పులను గమనించండి. అలాగే URL లో `@` ఉంటే: `https://trusted.example@phish.example/home` లో బ్రౌజర్ `@` తర్వాత ఉన్న `phish.example` కు కనెక్ట్ అవుతుంది.",
      },
    },
    {
      id: "urgency-and-shorteners",
      title: {
        en: "3. Verify Independently Instead of Clicking Urgent Links",
        hi: "3. जल्दबाज़ी वाले लिंक पर क्लिक करने के बजाय अलग से सत्यापित करें",
        te: "3. అత్యవసర లింక్‌లపై క్లిక్ చేయకుండా స్వతంత్రంగా తనిఖీ చేయండి",
      },
      body: {
        en: "Phishing messages create fake urgency ('account suspended in 2 hours') and hide behind URL shorteners or open-redirect parameters. Always open your saved bookmark or type the official domain directly.",
        hi: "फ़िशिंग संदेश नकली जल्दबाज़ी ('2 घंटे में खाता बंद') बनाते हैं और शॉर्टनर या रीडायरेक्ट लिंक छिपाते हैं। हमेशा अपना सेव किया बुकमार्क खोलें या आधिकारिक डोमेन स्वयं टाइप करें।",
        te: "ఫిషింగ్ సందేశాలు నకిలీ అత్యవసరాన్ని ('2 గంటల్లో ఖాతా బంద్') సృష్టిస్తాయి. ఎల్లప్పుడూ మీ సేవ్ చేసిన బుక్‌మార్క్ ద్వారా లేదా అధికారిక డొమైన్‌ను నేరుగా టైప్ చేసి తెరవండి.",
      },
    },
  ],
  practicalExamples: [
    {
      id: "phish-ex-subdomain",
      title: {
        en: "Subdomain deception (fictional domain)",
        hi: "सबडोमेन धोखाधड़ी (काल्पनिक डोमेन)",
        te: "సబ్‌డొమైన్ మోసం (కల్పిత డొమైన్)",
      },
      command: "https://accounts.gov-portal.rewards-claim.example/kyc",
      explanation: {
        en: "The registrable domain is `rewards-claim.example`, not `gov-portal`. Safe action: close and visit the official portal via bookmark.",
        hi: "असली डोमेन `rewards-claim.example` है, `gov-portal` नहीं। बुकमार्क से आधिकारिक पोर्टल खोलें।",
        te: "అసలు డొమైన్ `rewards-claim.example`, `gov-portal` కాదు. బుక్‌మార్క్ ద్వారా అధికారిక పోర్టల్‌కు వెళ్లండి.",
      },
    },
    {
      id: "phish-ex-at",
      title: {
        en: "Userinfo `@` redirection trick (fictional domain)",
        hi: "Userinfo `@` रीडायरेक्ट चाल (काल्पनिक डोमेन)",
        te: "Userinfo `@` రీడైరెక్ట్ ట్రిక్ (కల్పిత డొమైన్)",
      },
      command: "https://bank-login.example@evil-host.example/signin",
      explanation: {
        en: "The destination host is `evil-host.example` after the `@` symbol, not `bank-login.example`.",
        hi: "`@` चिह्न के बाद वाला `evil-host.example` ही असली गंतव्य होस्ट है।",
        te: "`@` గుర్తు తర్వాత ఉన్న `evil-host.example` అసలు హోస్ట్.",
      },
    },
  ],
  commonMistakes: [
    {
      id: "phish-mistake-padlock",
      mistake: {
        en: "Assuming `https://` (the padlock icon) means a website is trustworthy and official.",
        hi: "यह मान लेना कि `https://` (ताला आइकन) होने से वेबसाइट सुरक्षित और आधिकारिक है।",
        te: "`https://` (తాళం గుర్తు) ఉంటే వెబ్‌సైట్ నమ్మకమైనదని భావించడం.",
      },
      fix: {
        en: "HTTPS only encrypts traffic between you and the server; phishing sites also use HTTPS. Always verify the exact registrable domain.",
        hi: "HTTPS केवल ट्रैफ़िक एन्क्रिप्ट करता है; फ़िशिंग साइटें भी HTTPS उपयोग करती हैं। हमेशा सटीक मुख्य डोमेन जाँचें।",
        te: "HTTPS కేవలం ట్రాఫిక్‌ను ఎన్‌క్రిప్ట్ చేస్తుంది; ఫిషింగ్ సైట్లు కూడా HTTPS వాడతాయి. ఎల్లప్పుడూ ప్రధాన డొమైన్‌ను తనిఖీ చేయండి.",
      },
    },
    {
      id: "phish-mistake-left",
      mistake: {
        en: "Reading only the start of a long URL on a mobile screen.",
        hi: "मोबाइल स्क्रीन पर लंबे URL का केवल शुरुआती हिस्सा पढ़ना।",
        te: "మొబైల్ స్క్రీన్‌పై పొడవైన URL యొక్క మొదటి భాగాన్ని మాత్రమే చదవడం.",
      },
      fix: {
        en: "Scroll or inspect the domain immediately before the first single `/` (after `https://`).",
        hi: "`https://` के बाद पहले `/` से ठीक पहले वाला मुख्य डोमेन ध्यान से देखें।",
        te: "`https://` తర్వాత వచ్చే మొదటి `/` కు ముందు ఉన్న ప్రధాన డొమైన్‌ను పరిశీలించండి.",
      },
    },
  ],
  teachBackPrompt: {
    en: "Explain how to find the real domain in a URL, why HTTPS alone does not guarantee safety, and what the `@` trick does.",
    hi: "समझाएँ कि URL में असली डोमेन कैसे पहचानें, केवल HTTPS सुरक्षा की गारंटी क्यों नहीं देता, और `@` चाल क्या करती है।",
    te: "URL లో అసలు డొమైన్‌ను ఎలా గుర్తించాలి, కేవలం HTTPS ఎందుకు భద్రతకు హామీ ఇవ్వదు, మరియు `@` ట్రిక్ ఏం చేస్తుందో వివరించండి.",
  },
  rubric: [
    {
      id: "rubric-phish-domain",
      title: {
        en: "Identifies Real Registrable Domain vs Subdomains",
        hi: "असली डोमेन और सबडोमेन का अंतर",
        te: "అసలు డొమైన్ మరియు సబ్‌డొమైన్ల తేడా",
      },
      description: {
        en: "Explains checking the domain right before the first `/` rather than trusting left-side subdomains.",
        hi: "बाएँ सबडोमेन के बजाय पहले `/` से ठीक पहले का मुख्य डोमेन जाँचना।",
        te: "ఎడమవైపు సబ్‌డొమైన్ల కంటే మొదటి `/` కు ముందు ఉన్న డొమైన్‌ను తనిఖీ చేయడం.",
      },
      conceptStems: [
        "domain",
        "subdomain",
        "slash",
        "/",
        "डोमेन",
        "सबडोमेन",
        "డొమైన్",
        "సబ్",
      ],
    },
    {
      id: "rubric-phish-https",
      title: {
        en: "Understands HTTPS Does Not Prove Legitimacy",
        hi: "HTTPS का अर्थ आधिकारिक होना नहीं है",
        te: "HTTPS అంటే అధికారికం అని కాదు",
      },
      description: {
        en: "Notes that HTTPS only encrypts transit and phishing sites can also have padlocks.",
        hi: "बताता है कि HTTPS केवल एन्क्रिप्शन देता है और फ़िशिंग साइटें भी HTTPS रख सकती हैं।",
        te: "HTTPS కేవలం ఎన్‌క్రిప్షన్ ఇస్తుందని, ఫిషింగ్ సైట్లు కూడా HTTPS వాడతాయని చెబుతుంది.",
      },
      conceptStems: [
        "https",
        "padlock",
        "ssl",
        "tls",
        "encrypt",
        "ताला",
        "एन्क्रिप्ट",
        "తాళం",
      ],
    },
    {
      id: "rubric-phish-tricks",
      title: {
        en: "Recognizes Lookalikes, `@` Redirects, or Urgency",
        hi: "मिलते-जुलते अक्षर, `@` या जल्दबाज़ी की पहचान",
        te: "ఒకేలా కనిపించే అక్షరాలు, `@` లేదా అత్యవసరాన్ని గుర్తించడం",
      },
      description: {
        en: "Mentions typosquatting, `@` userinfo host redirection, or verifying via bookmarks.",
        hi: "गलत वर्तनी, `@` होस्ट रीडायरेक्ट या बुकमार्क से सत्यापन का उल्लेख।",
        te: "టైపోలు, `@` హోస్ట్ రీడైరెక్ట్ లేదా బుక్‌మార్క్ ద్వారా తనిఖీ గురించి చెబుతుంది.",
      },
      conceptStems: [
        "@",
        "lookalike",
        "typo",
        "bookmark",
        "urgent",
        "redirect",
        "बुकमार्क",
        "जल्दबाज़ी",
        "రీడైరెక్ట్",
      ],
    },
  ],
  quiz: {
    id: "phishing-urls-01-quiz",
    questions: [
      {
        id: "ph-q1-domain",
        prompt: {
          en: "In `https://secure-login.mybank.verify-now.example/auth`, which organization controls the destination?",
          hi: "`https://secure-login.mybank.verify-now.example/auth` में असली गंतव्य किस डोमेन के पास है?",
          te: "`https://secure-login.mybank.verify-now.example/auth` లో అసలు గమ్యం ఏ డొమైన్ నియంత్రణలో ఉంది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "`verify-now.example`",
              hi: "`verify-now.example`",
              te: "`verify-now.example`",
            },
          },
          {
            id: "b",
            text: {
              en: "`mybank`",
              hi: "`mybank`",
              te: "`mybank`",
            },
          },
          {
            id: "c",
            text: {
              en: "`secure-login`",
              hi: "`secure-login`",
              te: "`secure-login`",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "The registrable domain immediately precedes the first `/auth`; `secure-login` and `mybank` are just subdomains.",
          hi: "पहले `/auth` से ठीक पहले `verify-now.example` मुख्य डोमेन है; बाकी केवल सबडोमेन हैं।",
          te: "మొదటి `/auth` కు ముందు ఉన్న `verify-now.example` అసలు డొమైన్; మిగిలినవి సబ్‌డొమైన్లు మాత్రమే.",
        },
      },
      {
        id: "ph-q2-at-sign",
        prompt: {
          en: "In `https://official.example@trap.example/login`, which host does the browser actually connect to?",
          hi: "`https://official.example@trap.example/login` में ब्राउज़र वास्तव में किस होस्ट से जुड़ता है?",
          te: "`https://official.example@trap.example/login` లో బ్రౌజర్ నిజానికి ఏ హోస్ట్‌కు కనెక్ట్ అవుతుంది?",
        },
        options: [
          {
            id: "a",
            text: { en: "`official.example`", hi: "`official.example`", te: "`official.example`" },
          },
          {
            id: "b",
            text: { en: "`trap.example`", hi: "`trap.example`", te: "`trap.example`" },
          },
          {
            id: "c",
            text: { en: "Both simultaneously", hi: "दोनों से एक साथ", te: "రెండింటికీ ఒకేసారి" },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Text before `@` is treated as userinfo; the actual host is `trap.example` after `@`.",
          hi: "`@` से पहले का हिस्सा userinfo माना जाता है; असली होस्ट `@` के बाद वाला `trap.example` है।",
          te: "`@` ముందు భాగం userinfo గా పరిగణించబడుతుంది; అసలు హోస్ట్ `@` తర్వాత ఉన్న `trap.example`.",
        },
      },
      {
        id: "ph-q3-https",
        prompt: {
          en: "Does seeing `https://` and a browser padlock guarantee that a site is not a phishing page?",
          hi: "क्या `https://` और ताला आइकन दिखने का मतलब है कि साइट फ़िशिंग नहीं हो सकती?",
          te: "`https://` మరియు తాళం గుర్తు కనిపిస్తే ఆ సైట్ ఫిషింగ్ కాదని ఖచ్చితంగా చెప్పవచ్చా?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "No — HTTPS only encrypts transit; attackers can also obtain TLS certificates",
              hi: "नहीं — HTTPS केवल डेटा एन्क्रिप्ट करता है; हमलावर भी TLS प्रमाणपत्र ले सकते हैं",
              te: "కాదు — HTTPS కేవలం డేటాను ఎన్‌క్రిప్ట్ చేస్తుంది; మోసగాళ్లు కూడా TLS సర్టిఫికెట్లు పొందగలరు",
            },
          },
          {
            id: "b",
            text: {
              en: "Yes — browsers block all phishing sites from using HTTPS",
              hi: "हाँ — ब्राउज़र सभी फ़िशिंग साइटों को HTTPS से रोकते हैं",
              te: "అవును — బ్రౌజర్లు అన్ని ఫిషింగ్ సైట్లను HTTPS నుండి ఆపుతాయి",
            },
          },
          {
            id: "c",
            text: {
              en: "Yes — only banks can get HTTPS certificates",
              hi: "हाँ — केवल बैंक ही HTTPS प्रमाणपत्र ले सकते हैं",
              te: "అవును — బ్యాంకులు మాత్రమే HTTPS సర్టిఫికెట్లు పొందగలవు",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "HTTPS secures the connection in transit, not the trustworthiness of the domain owner.",
          hi: "HTTPS कनेक्शन को एन्क्रिप्ट करता है, डोमेन मालिक की विश्वसनीयता साबित नहीं करता।",
          te: "HTTPS కనెక్షన్‌ను ఎన్‌క్రిప్ట్ చేస్తుంది, డొమైన్ యజమాని నమ్మదగినవారని నిర్ధారించదు.",
        },
      },
      {
        id: "ph-q4-typosquat",
        prompt: {
          en: "Which URL shows a classic lookalike (typosquatting) trick for `portal.example`?",
          hi: "`portal.example` के लिए कौन-सा URL मिलते-जुलते अक्षरों (typosquatting) की चाल दिखाता है?",
          te: "`portal.example` కోసం ఏ URL ఒకేలా కనిపించే అక్షరాల (typosquatting) మోసాన్ని చూపిస్తుంది?",
        },
        options: [
          {
            id: "a",
            text: { en: "`https://portal.example/help`", hi: "`https://portal.example/help`", te: "`https://portal.example/help`" },
          },
          {
            id: "b",
            text: { en: "`https://p0rtal.example/help`", hi: "`https://p0rtal.example/help`", te: "`https://p0rtal.example/help`" },
          },
          {
            id: "c",
            text: { en: "`https://portal.example/settings`", hi: "`https://portal.example/settings`", te: "`https://portal.example/settings`" },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "`p0rtal.example` replaces the letter `o` with the digit `0` to impersonate `portal.example`.",
          hi: "`p0rtal.example` में `o` की जगह अंक `0` रखा गया है।",
          te: "`p0rtal.example` లో `o` బదులు `0` వాడి మోసం చేశారు.",
        },
      },
      {
        id: "ph-q5-action",
        prompt: {
          en: "You receive an urgent SMS saying your scholarship account will close in 1 hour with a shortened link. What is the safest response?",
          hi: "एक ज़रूरी SMS में शॉर्ट लिंक के साथ कहा जाता है कि आपका खाता 1 घंटे में बंद हो जाएगा। सबसे सुरक्षित कदम क्या है?",
          te: "మీ ఖాతా 1 గంటలో మూసివేయబడుతుందని షార్ట్ లింక్‌తో అత్యవసర SMS వస్తే సురక్షితమైన చర్య ఏది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Click the link quickly and log in",
              hi: "जल्दी से लिंक पर क्लिक करके लॉग इन करें",
              te: "వెంటనే లింక్‌పై క్లిక్ చేసి లాగిన్ అవ్వండి",
            },
          },
          {
            id: "b",
            text: {
              en: "Ignore the link and check your account using your own saved bookmark or official app",
              hi: "लिंक को अनदेखा करें और अपने सेव किए बुकमार्क या आधिकारिक ऐप से जाँचें",
              te: "లింక్‌ను పట్టించుకోకుండా మీ సేవ్ చేసిన బుక్‌మార్క్ లేదా అధికారిక యాప్ ద్వారా తనిఖీ చేయండి",
            },
          },
          {
            id: "c",
            text: {
              en: "Forward the link to classmates to test it",
              hi: "जाँचने के लिए लिंक सहपाठियों को भेजें",
              te: "పరీక్షించడానికి లింక్‌ను స్నేహితులకు పంపండి",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Never act on urgent shortened links; always navigate independently via trusted bookmarks.",
          hi: "जल्दबाज़ी वाले शॉर्ट लिंक पर भरोसा न करें; हमेशा भरोसेमंद बुकमार्क से जाँचें।",
          te: "అత్యవసర షార్ట్ లింక్‌లను నమ్మకండి; ఎప్పుడూ నమ్మకమైన బుక్‌మార్క్ ద్వారానే తనిఖీ చేయండి.",
        },
      },
    ],
  },
};
