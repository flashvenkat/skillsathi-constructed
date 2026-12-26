import type { Lesson } from "@/lib/types";

export const pythonValidation01: Lesson = {
  id: "python-validation-01",
  slug: "python-input-validation",
  topic: "Python Secure Coding",
  estimatedMinutes: 8,
  title: {
    en: "Python Input Validation & Safe Parsing",
    hi: "Python इनपुट वैलिडेशन और सुरक्षित पार्सिंग",
    te: "Python ఇన్‌పుట్ వాలిడేషన్ మరియు సురక్షిత పార్సింగ్",
  },
  summary: {
    en: "Validate untrusted user input in Python using explicit type conversion, range checks, allowlists, and safe exception handling instead of eval().",
    hi: "Python में eval() के बजाय स्पष्ट टाइप रूपांतरण, रेंज जाँच, allowlist और सुरक्षित exception handling से अनट्रस्टेड इनपुट की जाँच करें।",
    te: "Python లో eval() బదులు స్పష్టమైన టైప్ మార్పిడి, రేంజ్ తనిఖీలు, allowlist మరియు సురక్షిత exception handling తో యూజర్ ఇన్‌పుట్‌ను ధృవీకరించండి.",
  },
  sections: [
    {
      id: "never-trust-input",
      title: {
        en: "1. Treat All External Input as Untrusted Strings",
        hi: "1. हर बाहरी इनपुट को अनट्रस्टेड स्ट्रिंग मानें",
        te: "1. ప్రతి బాహ్య ఇన్‌పుట్‌ను నమ్మదగని స్ట్రింగ్‌గా భావించండి",
      },
      body: {
        en: "Functions like input() or HTTP query parameters always arrive as strings that may be empty, oversized, or malformed. Always strip whitespace, check length bounds, and parse explicitly (e.g., int(raw) inside try/except ValueError) rather than assuming valid numbers.",
        hi: "input() या HTTP पैरामीटर हमेशा स्ट्रिंग के रूप में आते हैं जो खाली, बहुत बड़े या गलत हो सकते हैं। हमेशा whitespace हटाएँ, लंबाई की सीमा जाँचें और try/except ValueError में int(raw) से सुरक्षित रूपांतरण करें।",
        te: "input() లేదా HTTP పారామీటర్లు ఎల్లప్పుడూ స్ట్రింగ్‌లుగానే వస్తాయి. అవి ఖాళీగా, చాలా పొడవుగా లేదా తప్పు ఫార్మాట్‌లో ఉండవచ్చు. ఎప్పుడూ whitespace తొలగించి, పొడవును తనిఖీ చేసి, try/except ValueError లో int(raw) తో మార్చండి.",
      },
      codeExample: `def parse_age(raw: str) -> int:
    cleaned = raw.strip()
    age = int(cleaned)  # Raises ValueError if non-numeric
    if not (1 <= age <= 120):
        raise ValueError("Age out of valid range")
    return age`,
      codeCaption: {
        en: "Explicit type parsing + domain range check prevents negative or absurd values.",
        hi: "स्पष्ट टाइप पार्सिंग और रेंज जाँच गलत या नकारात्मक मानों को रोकती है।",
        te: "స్పష్టమైన టైప్ పార్సింగ్ మరియు రేంజ్ తనిఖీ తప్పు విలువలను ఆపుతుంది.",
      },
    },
    {
      id: "allowlist-over-blocklist",
      title: {
        en: "2. Prefer Allowlists Over Blocklists",
        hi: "2. Blocklist के बजाय Allowlist को प्राथमिकता दें",
        te: "2. Blocklist కంటే Allowlist ను ఎంచుకోండి",
      },
      body: {
        en: "Trying to block 'bad characters' (blocklist) easily misses edge cases and encodings. Instead, define exactly what is allowed (allowlist): for example, checking role in {'student', 'mentor'} or matching a strict pattern like ^[a-zA-Z0-9_-]{3,20}$.",
        hi: "'खराब अक्षरों' को ब्लॉक करना (blocklist) अक्सर कमज़ोर रहता है। इसके बजाय तय करें कि क्या अनुमति है (allowlist): जैसे role in {'student', 'mentor'} या सख्त पैटर्न ^[a-zA-Z0-9_-]{3,20}$।",
        te: "'చెడు అక్షరాలను' బ్లాక్ చేయడం (blocklist) సులభంగా విఫలమవుతుంది. బదులుగా ఏవి అనుమతించబడతాయో (allowlist) నిర్వచించండి: ఉదా. role in {'student', 'mentor'} లేదా ^[a-zA-Z0-9_-]{3,20}$.",
      },
    },
    {
      id: "never-eval",
      title: {
        en: "3. Never Pass User Input to eval() or exec()",
        hi: "3. यूज़र इनपुट को कभी eval() या exec() में न भेजें",
        te: "3. యూజర్ ఇన్‌పుట్‌ను ఎప్పుడూ eval() లేదా exec() కు పంపకండి",
      },
      body: {
        en: "eval() executes arbitrary Python code, turning simple calculator or JSON input into remote code execution. Use json.loads() for JSON data or ast.literal_eval() only when parsing trusted-format literals with size limits.",
        hi: "eval() मनमाना Python कोड चला देता है, जिससे साधारण इनपुट भी सुरक्षा जोखिम बन जाता है। JSON के लिए json.loads() और सुरक्षित लिटरल के लिए सीमा के साथ ast.literal_eval() उपयोग करें।",
        te: "eval() ఏ Python కోడ్‌నైనా అమలు చేస్తుంది, ఇది పెద్ద భద్రతా ప్రమాదం. JSON కోసం json.loads() లేదా పరిమితులతో ast.literal_eval() మాత్రమే వాడండి.",
      },
    },
  ],
  practicalExamples: [
    {
      id: "py-ex-choice",
      title: {
        en: "Validate a language selection against an allowlist",
        hi: "Allowlist के विरुद्ध भाषा चयन की जाँच करें",
        te: "Allowlist ఆధారంగా భాష ఎంపికను ధృవీకరించండి",
      },
      command: `ALLOWED_LANGS = {"en", "hi", "te"}\nif lang not in ALLOWED_LANGS:\n    raise ValueError("Unsupported language")`,
      explanation: {
        en: "Checking membership in a fixed set rejects unexpected values immediately.",
        hi: "निश्चित सेट में जाँच करने से अनचाहे मान तुरंत अस्वीकार हो जाते हैं।",
        te: "స్థిర సెట్‌లో తనిఖీ చేయడం వల్ల అనవసరమైన విలువలు వెంటనే తిరస్కరించబడతాయి.",
      },
    },
    {
      id: "py-ex-json",
      title: {
        en: "Parse structured input safely with json.loads",
        hi: "json.loads से सुरक्षित रूप से डेटा पार्स करें",
        te: "json.loads తో సురక్షితంగా డేటాను పార్స్ చేయండి",
      },
      command: `try:\n    data = json.loads(raw_body)\nexcept json.JSONDecodeError:\n    return {"error": "Invalid JSON"}`,
      explanation: {
        en: "json.loads() parses data without executing code and raises JSONDecodeError on malformed input.",
        hi: "json.loads() कोड चलाए बिना डेटा पार्स करता है और गलत इनपुट पर JSONDecodeError देता है।",
        te: "json.loads() కోడ్‌ను అమలు చేయకుండా డేటాను పార్స్ చేస్తుంది.",
      },
    },
  ],
  commonMistakes: [
    {
      id: "py-mistake-eval",
      mistake: {
        en: "Using eval(user_input) to parse numbers, lists, or math expressions.",
        hi: "संख्या या लिस्ट पार्स करने के लिए eval(user_input) का उपयोग करना।",
        te: "సంఖ్యలు లేదా లిస్ట్‌లను పార్స్ చేయడానికి eval(user_input) వాడటం.",
      },
      fix: {
        en: "Use int(), float(), or json.loads() with explicit try/except handling.",
        hi: "स्पष्ट try/except के साथ int(), float() या json.loads() का उपयोग करें।",
        te: "స్పష్టమైన try/except తో int(), float() లేదా json.loads() వాడండి.",
      },
    },
    {
      id: "py-mistake-bare-except",
      mistake: {
        en: "Catching bare `except:` and silently continuing with None or default 0.",
        hi: "बिना प्रकार बताए `except:` लगाना और चुपचाप डिफ़ॉल्ट मान से आगे बढ़ना।",
        te: "సాధారణ `except:` వాడి లోపాన్ని దాచి డిఫాల్ట్ విలువతో కొనసాగడం.",
      },
      fix: {
        en: "Catch specific exceptions like `ValueError` and return a clear validation error.",
        hi: "`ValueError` जैसे विशिष्ट अपवाद पकड़ें और स्पष्ट त्रुटि संदेश दें।",
        te: "`ValueError` వంటి నిర్దిష్ట exception ను పట్టుకుని స్పష్టమైన లోప సందేశం ఇవ్వండి.",
      },
    },
  ],
  teachBackPrompt: {
    en: "Explain why all user input should be validated, why allowlists beat blocklists, and why eval() is dangerous in Python.",
    hi: "समझाएँ कि यूज़र इनपुट की जाँच क्यों ज़रूरी है, allowlist blocklist से बेहतर क्यों है, और Python में eval() खतरनाक क्यों है।",
    te: "యూజర్ ఇన్‌పుట్‌ను ఎందుకు తనిఖీ చేయాలి, blocklist కంటే allowlist ఎందుకు మెరుగైనది, మరియు Python లో eval() ఎందుకు ప్రమాదకరమో వివరించండి.",
  },
  rubric: [
    {
      id: "rubric-py-parse",
      title: {
        en: "Explicit Type & Range Validation",
        hi: "स्पष्ट टाइप और रेंज जाँच",
        te: "స్పష్టమైన టైప్ & రేంజ్ తనిఖీ",
      },
      description: {
        en: "Mentions converting strings safely (int/ValueError) and checking bounds.",
        hi: "स्ट्रिंग को सुरक्षित रूप से बदलने (int/ValueError) और सीमा जाँच का उल्लेख।",
        te: "స్ట్రింగ్‌లను సురక్షితంగా మార్చడం (int/ValueError) మరియు పరిమితుల తనిఖీ.",
      },
      conceptStems: [
        "type",
        "int",
        "range",
        "bound",
        "valueerror",
        "try",
        "validate",
        "रेंज",
        "जाँच",
        "सीमा",
        "రేంజ్",
        "తనిఖీ",
      ],
    },
    {
      id: "rubric-py-allowlist",
      title: {
        en: "Allowlist Over Blocklist",
        hi: "Blocklist पर Allowlist की प्राथमिकता",
        te: "Blocklist కంటే Allowlist",
      },
      description: {
        en: "Explains defining valid values explicitly rather than blocking bad characters.",
        hi: "खराब अक्षरों को रोकने के बजाय केवल मान्य मानों की अनुमति देना।",
        te: "చెడు అక్షరాలను ఆపడం కంటే అనుమతించబడిన విలువలను నిర్వచించడం.",
      },
      conceptStems: [
        "allowlist",
        "whitelist",
        "blocklist",
        "blacklist",
        "allowed",
        "अनुमति",
        "అనుమతి",
      ],
    },
    {
      id: "rubric-py-no-eval",
      title: {
        en: "Avoiding eval() / Code Execution",
        hi: "eval() से बचाव",
        te: "eval() ను నివారించడం",
      },
      description: {
        en: "Explains that eval() runs arbitrary code and recommends json.loads or safe parsers.",
        hi: "बताता है कि eval() कोड चला सकता है और json.loads सुरक्षित विकल्प है।",
        te: "eval() కోడ్‌ను అమలు చేస్తుందని మరియు json.loads సురక్షితమని వివరిస్తుంది.",
      },
      conceptStems: [
        "eval",
        "exec",
        "json",
        "code execution",
        "कोड",
        "కోడ్",
      ],
    },
  ],
  quiz: {
    id: "python-validation-01-quiz",
    questions: [
      {
        id: "py-q1-eval",
        prompt: {
          en: "Why should `eval(user_input)` never be used on untrusted input?",
          hi: "अनट्रस्टेड इनपुट पर `eval(user_input)` का उपयोग क्यों नहीं करना चाहिए?",
          te: "నమ్మదగని ఇన్‌పుట్‌పై `eval(user_input)` ఎందుకు వాడకూడదు?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "It executes arbitrary Python code provided by the caller",
              hi: "यह उपयोगकर्ता द्वारा दिया गया कोई भी Python कोड चला सकता है",
              te: "ఇది యూజర్ ఇచ్చిన ఏ Python కోడ్‌నైనా అమలు చేస్తుంది",
            },
          },
          {
            id: "b",
            text: {
              en: "It only works with boolean values",
              hi: "यह केवल boolean मानों के साथ काम करता है",
              te: "ఇది కేవలం boolean విలువలతో మాత్రమే పనిచేస్తుంది",
            },
          },
          {
            id: "c",
            text: {
              en: "It automatically encrypts all strings",
              hi: "यह सभी स्ट्रिंग्स को स्वचालित रूप से एन्क्रिप्ट करता है",
              te: "ఇది అన్ని స్ట్రింగ్‌లను ఆటోమేటిక్‌గా ఎన్‌క్రిప్ట్ చేస్తుంది",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "eval() evaluates Python expressions as executable code, allowing arbitrary code execution.",
          hi: "eval() Python एक्सप्रेशन को कोड के रूप में चलाता है, जिससे मनमाना कोड निष्पादन हो सकता है।",
          te: "eval() Python వ్యక్తీకరణలను కోడ్‌గా అమలు చేస్తుంది.",
        },
      },
      {
        id: "py-q2-int-parse",
        prompt: {
          en: "Which exception does `int('abc')` raise in Python?",
          hi: "Python में `int('abc')` कौन-सा exception उत्पन्न करता है?",
          te: "Python లో `int('abc')` ఏ exception ను ఇస్తుంది?",
        },
        options: [
          {
            id: "a",
            text: { en: "KeyError", hi: "KeyError", te: "KeyError" },
          },
          {
            id: "b",
            text: { en: "ValueError", hi: "ValueError", te: "ValueError" },
          },
          {
            id: "c",
            text: { en: "IndexError", hi: "IndexError", te: "IndexError" },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "int() raises ValueError when a string does not represent a valid integer.",
          hi: "जब स्ट्रिंग मान्य पूर्णांक नहीं होती, तो int() ValueError देता है।",
          te: "స్ట్రింగ్ సరైన పూర్ణాంకం కానప్పుడు int() ValueError ఇస్తుంది.",
        },
      },
      {
        id: "py-q3-allowlist",
        prompt: {
          en: "Why is an allowlist safer than a blocklist for validating roles or languages?",
          hi: "भूमिका या भाषा जाँचने के लिए blocklist से allowlist अधिक सुरक्षित क्यों है?",
          te: "రోల్స్ లేదా భాషలను ధృవీకరించడానికి blocklist కంటే allowlist ఎందుకు సురక్షితం?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Allowlists accept only known valid values and reject everything else by default",
              hi: "Allowlist केवल ज्ञात मान्य मान स्वीकार करता है और बाकी सब अस्वीकार करता है",
              te: "Allowlist తెలిసిన సరైన విలువలను మాత్రమే అనుమతించి మిగిలినవన్నీ తిరస్కరిస్తుంది",
            },
          },
          {
            id: "b",
            text: {
              en: "Blocklists run faster in Python 3",
              hi: "Python 3 में blocklist तेज़ चलता है",
              te: "Python 3 లో blocklist వేగంగా నడుస్తుంది",
            },
          },
          {
            id: "c",
            text: {
              en: "Allowlists skip type checking",
              hi: "Allowlist टाइप जाँच छोड़ देता है",
              te: "Allowlist టైప్ తనిఖీని వదిలేస్తుంది",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "Blocklists easily miss unexpected encodings or edge cases; allowlists enforce a strict known-good set.",
          hi: "Blocklist में नए या छुपे हुए मामले छूट सकते हैं; allowlist केवल तय सही मान स्वीकार करता है।",
          te: "Blocklist లో కొత్త లేదా ఊహించని కేసులు తప్పిపోతాయి; allowlist కచ్చితమైన సరైన సెట్‌ను మాత్రమే అనుమతిస్తుంది.",
        },
      },
      {
        id: "py-q4-json",
        prompt: {
          en: "What is the standard safe function in Python to parse a JSON string from an API request?",
          hi: "API अनुरोध से JSON स्ट्रिंग पार्स करने के लिए Python में सुरक्षित फ़ंक्शन कौन-सा है?",
          te: "API అభ్యర్థన నుండి JSON స్ట్రింగ్‌ను పార్స్ చేయడానికి Python లో సురక్షితమైన ఫంక్షన్ ఏది?",
        },
        options: [
          {
            id: "a",
            text: { en: "eval()", hi: "eval()", te: "eval()" },
          },
          {
            id: "b",
            text: { en: "json.loads()", hi: "json.loads()", te: "json.loads()" },
          },
          {
            id: "c",
            text: { en: "exec()", hi: "exec()", te: "exec()" },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "json.loads() parses JSON data without executing Python code.",
          hi: "json.loads() बिना Python कोड चलाए JSON डेटा पार्स करता है।",
          te: "json.loads() Python కోడ్‌ను అమలు చేయకుండా JSON డేటాను పార్స్ చేస్తుంది.",
        },
      },
      {
        id: "py-q5-bounds",
        prompt: {
          en: "After `age = int(raw.strip())` succeeds, what should you check next?",
          hi: "`age = int(raw.strip())` सफल होने के बाद आगे क्या जाँचना चाहिए?",
          te: "`age = int(raw.strip())` విజయవంతమైన తర్వాత తదుపరి ఏం తనిఖీ చేయాలి?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Domain bounds (for example, `1 <= age <= 120`)",
              hi: "डोमेन सीमा (उदाहरण के लिए, `1 <= age <= 120`)",
              te: "డొమైన్ పరిమితులు (ఉదాహరణకు, `1 <= age <= 120`)",
            },
          },
          {
            id: "b",
            text: {
              en: "Nothing, any integer is always valid",
              hi: "कुछ नहीं, कोई भी पूर्णांक हमेशा मान्य होता है",
              te: "ఏమీ లేదు, ఏ పూర్ణాంకమైనా ఎప్పుడూ చెల్లుబాటు అవుతుంది",
            },
          },
          {
            id: "c",
            text: {
              en: "Convert it back to eval()",
              hi: "इसे वापस eval() में भेजें",
              te: "దీన్ని తిరిగి eval() కు పంపండి",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "Valid integers like -5 or 99999 can still violate domain rules; always enforce min/max bounds.",
          hi: "-5 या 99999 जैसे पूर्णांक भी नियम तोड़ सकते हैं, इसलिए न्यूनतम/अधिकतम सीमा जाँचें।",
          te: "-5 లేదా 99999 వంటి సంఖ్యలు కూడా డొమైన్ నియమాలను ఉల్లంఘించవచ్చు; ఎల్లప్పుడూ కనీస/గరిష్ట పరిమితులు తనిఖీ చేయండి.",
        },
      },
    ],
  },
};
