import type { Lesson } from "@/lib/types";

export const ohmsLaw01: Lesson = {
  id: "ohms-law-01",
  slug: "ohms-law-circuits",
  topic: "ECE — Electrical Circuits",
  estimatedMinutes: 10,
  title: {
    en: "Ohm's Law & Circuit Causality (V, I, R)",
    hi: "ओम का नियम (Ohm's Law) और सर्किट कार्य-कारण (V, I, R)",
    te: "ఓమ్ నియమం (Ohm's Law) మరియు సర్క్యూట్ కారణ-ఫలితాలు (V, I, R)",
  },
  summary: {
    en: "Move beyond memorizing V = IR: understand how voltage drives current, how resistance opposes flow, why current is conserved in series, and how units and power limits work in real circuits.",
    hi: "केवल V = IR रटने से आगे बढ़ें: समझें कि वोल्टेज धारा को कैसे चलाता है, प्रतिरोध प्रवाह को कैसे रोकता है, श्रेणी परिपथ में धारा क्यों नहीं घटती, और इकाइयाँ व शक्ति सीमाएँ कैसे काम करती हैं।",
    te: "కేవలం V = IR కంఠస్థం చేయకుండా: వోల్టేజ్ కరెంట్‌ను ఎలా నడుపుతుందో, రెసిస్టెన్స్ ప్రవాహాన్ని ఎలా నిరోధిస్తుందో, సిరీస్ సర్క్యూట్‌లో కరెంట్ ఎందుకు తగ్గదో, మరియు యూనిట్లు, పవర్ పరిమితులు ఎలా పనిచేస్తాయో అర్థం చేసుకోండి.",
  },
  sections: [
    {
      id: "vir-fundamentals",
      title: {
        en: "1. Voltage (V), Current (I), and Resistance (R) Roles",
        hi: "1. वोल्टेज (V), धारा (I) और प्रतिरोध (R) की भूमिकाएँ",
        te: "1. వోల్టేజ్ (V), కరెంట్ (I), మరియు రెసిస్టెన్స్ (R) పాత్రలు",
      },
      body: {
        en: "Voltage (V, in Volts) is the electrical potential difference that pushes charge through a circuit. Current (I, in Amperes) is the rate of charge flow. Resistance (R, in Ohms, Ω) opposes that flow. Voltage and current are distinct: a battery can hold 12 V with 0 A flowing when the switch is open.",
        hi: "वोल्टेज (V, वोल्ट में) वह विद्युत विभवांतर है जो आवेश को परिपथ में धकेलता है। धारा (I, एम्पियर में) आवेश प्रवाह की दर है। प्रतिरोध (R, ओम Ω में) उस प्रवाह का विरोध करता है। वोल्टेज और धारा अलग हैं: खुला स्विच होने पर बैटरी में 12 V हो सकता है जबकि धारा 0 A होती है।",
        te: "వోల్టేజ్ (V, వోల్ట్లలో) అనేది సర్క్యూట్‌లో ఆవేశాన్ని నెట్టే విద్యుత్ పొటెన్షియల్ తేడా. కరెంట్ (I, ఆంపియర్లలో) అనేది ఆవేశ ప్రవాహ రేటు. రెసిస్టెన్స్ (R, ఓమ్‌లు Ω లో) ఆ ప్రవాహాన్ని నిరోధిస్తుంది. వోల్టేజ్ మరియు కరెంట్ వేర్వేరు: స్విచ్ తెరిచి ఉన్నప్పుడు బ్యాటరీలో 12 V ఉన్నా కరెంట్ 0 A ఉంటుంది.",
      },
      codeExample: "V = 12 V,  R = 100 Ω  =>  I = V / R = 12 / 100 = 0.12 A (120 mA)",
      codeCaption: {
        en: "Voltage is the cause (potential difference), resistance is the opposition, and current is the resulting flow rate.",
        hi: "वोल्टेज कारण है (विभवांतर), प्रतिरोध विरोध है, और धारा परिणामी प्रवाह दर है।",
        te: "వోల్టేజ్ కారణం (పొటెన్షియల్ తేడా), రెసిస్టెన్స్ నిరోధం, మరియు కరెంట్ ఫలితంగా వచ్చే ప్రవాహ రేటు.",
      },
    },
    {
      id: "causality-inverse",
      title: {
        en: "2. Physical Causality (I = V / R) & Current Conservation",
        hi: "2. भौतिक कार्य-कारण (I = V / R) और धारा संरक्षण",
        te: "2. భౌతిక కారణ-ఫలితాలు (I = V / R) మరియు కరెంట్ సంరక్షణ",
      },
      body: {
        en: "Writing V = IR is algebraically valid, but physically I = V / R shows causality: for a fixed voltage source, increasing resistance R decreases current I inversely (doubling R halves I). Furthermore, a resistor does NOT consume current—the exact same current entering a resistor leaves it; electrical energy (not charge) is dissipated as heat.",
        hi: "V = IR लिखना गणितीय रूप से सही है, पर भौतिक रूप से I = V / R कारण दर्शाता है: स्थिर वोल्टेज पर प्रतिरोध R बढ़ाने से धारा I व्युत्क्रमानुपाती रूप से घटती है (R दोगुना करने पर I आधी हो जाती है)। साथ ही, प्रतिरोध धारा को 'खर्च' नहीं करता—जितनी धारा प्रवेश करती है उतनी ही बाहर निकलती है; केवल ऊर्जा ऊष्मा के रूप में व्यय होती है।",
        te: "V = IR అనేది గణితపరంగా సరైనదే, కానీ భౌతికంగా I = V / R కారణాన్ని చూపుతుంది: స్థిర వోల్టేజ్ వద్ద రెసిస్టెన్స్ R పెంచితే కరెంట్ I విలోమానుపాతంలో తగ్గుతుంది (R రెట్టింపు అయితే I సగం అవుతుంది). అలాగే, రెసిస్టర్ కరెంట్‌ను 'వినియోగించదు'—లోపలికి వెళ్లే కరెంట్ అంతే బయటకు వస్తుంది; విద్యుత్ శక్తి మాత్రమే వేడిగా మారుతుంది.",
      },
      codeExample: "Constant V = 12 V:  R: 100 Ω -> 200 Ω  =>  I: 120 mA -> 60 mA (halved)",
      codeCaption: {
        en: "At constant voltage, current and resistance are inversely proportional. Series current stays identical before and after the resistor.",
        hi: "स्थिर वोल्टेज पर धारा और प्रतिरोध व्युत्क्रमानुपाती होते हैं। श्रेणी में प्रतिरोध के पहले और बाद धारा समान रहती है।",
        te: "స్థిర వోల్టేజ్ వద్ద కరెంట్ మరియు రెసిస్టెన్స్ విలోమానుపాతంలో ఉంటాయి. సిరీస్‌లో రెసిస్టర్ ముందు మరియు తర్వాత కరెంట్ సమానంగా ఉంటుంది.",
      },
    },
    {
      id: "power-units-safety",
      title: {
        en: "3. Units, Power Dissipation (P = VI), and Short-Circuit Limits",
        hi: "3. इकाइयाँ, शक्ति क्षय (P = VI) और शॉर्ट-सर्किट सीमाएँ",
        te: "3. యూనిట్లు, పవర్ డిసిపేషన్ (P = VI) మరియు షార్ట్-సర్క్యూట్ పరిమితులు",
      },
      body: {
        en: "Always convert units to base SI (Volts, Amperes, Ohms) before computing: 1 kΩ = 1000 Ω and 1 mA = 0.001 A. Power dissipated in a resistor is P = V × I = I²R = V² / R (in Watts). If R approaches 0 Ω across a voltage source, current spikes dangerously (short circuit), exceeding component power ratings.",
        hi: "गणना से पहले इकाइयों को मूल SI (वोल्ट, एम्पियर, ओम) में बदलें: 1 kΩ = 1000 Ω और 1 mA = 0.001 A। प्रतिरोध में क्षय शक्ति P = V × I = I²R = V² / R (वाट में) होती है। यदि वोल्टेज स्रोत पर R लगभग 0 Ω हो जाए, तो धारा खतरनाक रूप से बढ़ जाती है (शॉर्ट सर्किट)।",
        te: "లెక్కించే ముందు యూనిట్లను SI (వోల్ట్లు, ఆంపియర్లు, ఓమ్‌లు) లోకి మార్చండి: 1 kΩ = 1000 Ω మరియు 1 mA = 0.001 A. రెసిస్టర్‌లో ఖర్చయ్యే పవర్ P = V × I = I²R = V² / R (వాట్లలో). వోల్టేజ్ సోర్స్ వద్ద R దాదాపు 0 Ω అయితే కరెంట్ ప్రమాదకరంగా పెరుగుతుంది (షార్ట్ సర్క్యూట్).",
      },
      codeExample: "V = 12 V, R = 100 Ω => I = 0.12 A, P = V × I = 1.44 W (> 0.25 W standard resistor!)",
      codeCaption: {
        en: "Even when V = IR math is easy, checking P = VI prevents burning a standard 0.25 W lab resistor.",
        hi: "V = IR गणना आसान होने पर भी P = VI जाँचना मानक 0.25 W लैब प्रतिरोध को जलने से बचाता है।",
        te: "V = IR లెక్క సులभమే అయినా P = VI తనిఖీ చేయడం వల్ల సాధారణ 0.25 W ల్యాబ్ రెసిస్టర్ కాలిపోకుండా ఉంటుంది.",
      },
    },
  ],
  practicalExamples: [
    {
      id: "ex-led-resistor",
      title: {
        en: "Current-limiting calculation with unit conversion (kΩ to Ω)",
        hi: "इकाई रूपांतरण (kΩ से Ω) के साथ धारा-सीमित गणना",
        te: "యూనిట్ మార్పిడితో (kΩ నుండి Ω) కరెంట్-లిమిటింగ్ లెక్కింపు",
      },
      command: "V = 9 V,  R = 1.5 kΩ = 1500 Ω  =>  I = 9 / 1500 = 0.006 A = 6 mA",
      explanation: {
        en: "Converting 1.5 kΩ to 1500 Ω avoids a 1000x unit error (6 A vs 6 mA).",
        hi: "1.5 kΩ को 1500 Ω में बदलने से 1000 गुना इकाई त्रुटि (6 A बनाम 6 mA) टलती है।",
        te: "1.5 kΩ ను 1500 Ω గా మార్చడం వల్ల 1000 రెట్లు యూనిట్ తప్పు (6 A బదులు 6 mA) నివారించబడుతుంది.",
      },
    },
    {
      id: "ex-resistor-power",
      title: {
        en: "Checking resistor wattage rating before powering a 5 V rail",
        hi: "5 V रेल चालू करने से पहले प्रतिरोध की वाट क्षमता जाँचना",
        te: "5 V రైల్ ఆన్ చేసే ముందు రెసిస్టర్ వాటేజ్ రేటింగ్ తనిఖీ చేయడం",
      },
      command: "V = 5 V,  R = 47 Ω  =>  I = 106.4 mA,  P = 5² / 47 ≈ 0.53 W",
      explanation: {
        en: "0.53 W exceeds a standard 0.25 W resistor rating; use at least a 1 W resistor or higher resistance.",
        hi: "0.53 W मानक 0.25 W प्रतिरोध सीमा से अधिक है; कम से कम 1 W प्रतिरोध या अधिक R उपयोग करें।",
        te: "0.53 W అనేది సాధారణ 0.25 W రెసిస్టర్ రేటింగ్ కంటే ఎక్కువ; కనీసం 1 W రెసిస్టర్ లేదా ఎక్కువ R వాడండి.",
      },
    },
    {
      id: "ex-series-current",
      title: {
        en: "Verifying series current conservation across a resistor",
        hi: "प्रतिरोध के आर-पार श्रेणी धारा संरक्षण की पुष्टि",
        te: "రెసిస్టర్ అడ్డంగా సిరీస్ కరెంట్ సంరక్షణను నిర్ధారించడం",
      },
      command: "I_before_resistor = 0.12 A  ===  I_after_resistor = 0.12 A  (Energy drops, not charge)",
      explanation: {
        en: "Voltage drops across the resistor (energy per charge), while current (charge per second) remains identical everywhere in a single loop.",
        hi: "प्रतिरोध पर वोल्टेज (प्रति आवेश ऊर्जा) गिरती है, जबकि एक ही लूप में हर जगह धारा (प्रति सेकंड आवेश) समान रहती है।",
        te: "రెసిస్టర్ వద్ద వోల్టేజ్ (ఆవేశానికి శక్తి) తగ్గుతుంది, కానీ ఒకే లూప్‌లో ప్రతి చోటా కరెంట్ (సెకనుకు ఆవేశం) సమానంగా ఉంటుంది.",
      },
    },
  ],
  commonMistakes: [
    {
      id: "mistake-r-increases-i",
      mistake: {
        en: "Thinking 'V = IR means increasing R increases V or increases I.'",
        hi: "यह सोचना कि 'V = IR का अर्थ है R बढ़ाने से V या I बढ़ता है।'",
        te: "'V = IR అంటే R పెంచితే V లేదా I పెరుగుతుంది' అని అనుకోవడం.",
      },
      fix: {
        en: "With a fixed voltage source, V is held constant by the supply; therefore I = V / R decreases when R increases.",
        hi: "स्थिर वोल्टेज स्रोत के साथ V नियत रहता है; इसलिए R बढ़ने पर I = V / R घटती है।",
        te: "స్థిర వోల్టేజ్ సోర్స్‌తో V స్థిరంగా ఉంటుంది; కాబట్టి R పెరిగితే I = V / R తగ్గుతుంది.",
      },
    },
    {
      id: "mistake-current-consumed",
      mistake: {
        en: "Believing a resistor 'consumes' or 'uses up' electric current.",
        hi: "यह मानना कि प्रतिरोध विद्युत धारा को 'खा जाता' या समाप्त कर देता है।",
        te: "రెసిస్టర్ విద్యుత్ కరెంట్‌ను 'వినియోగించేస్తుంది' లేదా తగ్గించేస్తుందని నమ్మడం.",
      },
      fix: {
        en: "Charge is conserved: the same current enters and exits the resistor. The resistor converts electrical potential energy into heat (P = I²R).",
        hi: "आवेश संरक्षित रहता है: जितनी धारा प्रवेश करती है उतनी ही बाहर निकलती है। प्रतिरोध विद्युत ऊर्जा को ऊष्मा में बदलता है।",
        te: "ఆవేశం సంరక్షించబడుతుంది: లోపలికి వెళ్లే కరెంట్ అంతే బయటకు వస్తుంది. రెసిస్టర్ విద్యుత్ శక్తిని వేడిగా మారుస్తుంది.",
      },
    },
    {
      id: "mistake-unit-prefix",
      mistake: {
        en: "Dividing Volts directly by kΩ without converting to Ω, reporting Amperes instead of milliamperes.",
        hi: "kΩ को Ω में बदले बिना सीधे वोल्ट से भाग देना और mA के बजाय A लिखना।",
        te: "kΩ ను Ω లోకి మార్చకుండా నేరుగా వోల్ట్లతో భాగించి mA బదులు A అని రాయడం.",
      },
      fix: {
        en: "Volts divided by kΩ yields milliamperes (mA), or convert kΩ × 1000 to Ω first to get Amperes (A).",
        hi: "वोल्ट को kΩ से भाग देने पर मिलीएम्पियर (mA) मिलता है, या पहले kΩ × 1000 करके Ω में बदलें।",
        te: "వోల్ట్లను kΩ తో భాగిస్తే మిల్లీఆంపియర్లు (mA) వస్తాయి, లేదా ముందుగా kΩ × 1000 చేసి Ω లోకి మార్చండి.",
      },
    },
  ],
  teachBackPrompt: {
    en: "In your own words (3–5 sentences), explain what happens to current and power when you double resistance at a constant voltage, why a resistor does not consume current, and why unit conversion matters.",
    hi: "अपने शब्दों में (3–5 वाक्य) समझाएँ कि स्थिर वोल्टेज पर प्रतिरोध दोगुना करने से धारा और शक्ति पर क्या प्रभाव पड़ता है, प्रतिरोध धारा क्यों नहीं खर्च करता, और इकाई रूपांतरण क्यों ज़रूरी है।",
    te: "మీ స్వంత మాటల్లో (3–5 వాక్యాలు) స్థిర వోల్టేజ్ వద్ద రెసిస్టెన్స్ రెట్టింపు చేస్తే కరెంట్ మరియు పవర్ ఏమవుతాయో, రెసిస్టర్ కరెంట్‌ను ఎందుకు వినియోగించదో, మరియు యూనిట్ మార్పిడి ఎందుకు ముఖ్యమో వివరించండి.",
  },
  rubric: [
    {
      id: "rubric-ohms-formula",
      title: {
        en: "Distinguishes Voltage (cause), Current (flow), and Resistance (opposition)",
        hi: "वोल्टेज (कारण), धारा (प्रवाह) और प्रतिरोध (विरोध) में अंतर",
        te: "వోల్టేజ్ (కారణం), కరెంట్ (ప్రవాహం), రెసిస్టెన్స్ (నిరోధం) తేడా",
      },
      description: {
        en: "Explains that voltage is potential difference, current is charge flow rate, and resistance opposes flow (not interchangeable).",
        hi: "समझाता है कि वोल्टेज विभवांतर है, धारा आवेश प्रवाह की दर है, और प्रतिरोध प्रवाह का विरोध करता है।",
        te: "వోల్టేజ్ పొటెన్షియల్ తేడా అని, కరెంట్ ఆవేశ ప్రవాహ రేటు అని, రెసిస్టెన్స్ ప్రవాహాన్ని నిరోధిస్తుందని వివరిస్తుంది.",
      },
      conceptStems: [
        "voltage",
        "potential",
        "current",
        "charge",
        "resistance",
        "oppos",
        "वोल्टेज",
        "विभवांतर",
        "धारा",
        "प्रतिरोध",
        "వోల్టేజ్",
        "కరెంట్",
        "రెసిస్టెన్స్",
      ],
    },
    {
      id: "rubric-ohms-causality",
      title: {
        en: "Explains inverse I = V / R causality & series current conservation",
        hi: "व्युत्क्रम I = V / R कार्य-कारण और धारा संरक्षण की व्याख्या",
        te: "విలోమ I = V / R కారణం మరియు కరెంట్ సంరక్షణ వివరణ",
      },
      description: {
        en: "States that at constant voltage, increasing R decreases I (halves when R doubles) and that resistors dissipate energy, not current.",
        hi: "बताता है कि स्थिर वोल्टेज पर R बढ़ाने से I घटती है और प्रतिरोध धारा नहीं बल्कि ऊर्जा क्षय करता है।",
        te: "స్థిర వోల్టేజ్ వద్ద R పెంచితే I తగ్గుతుందని మరియు రెసిస్టర్ కరెంట్‌ను కాకుండా శక్తిని వేడిగా మారుస్తుందని వివరిస్తుంది.",
      },
      conceptStems: [
        "inverse",
        "decreas",
        "halv",
        "half",
        "v / r",
        "v/r",
        "conserved",
        "not consumed",
        "energy",
        "heat",
        "व्युत्क्रम",
        "घट",
        "आधी",
        "ऊर्जा",
        "తగ్గు",
        "సగం",
        "విలోమ",
        "శక్తి",
      ],
    },
    {
      id: "rubric-ohms-units-power",
      title: {
        en: "Applies SI units (V, A, Ω, kΩ/mA) and power/short-circuit safety",
        hi: "SI इकाइयों (V, A, Ω, kΩ/mA) और शक्ति/शॉर्ट-सर्किट सुरक्षा का उपयोग",
        te: "SI యూనిట్లు (V, A, Ω, kΩ/mA) మరియు పవర్/షార్ట్-సర్క్యూట్ భద్రత",
      },
      description: {
        en: "Converts prefixes like kΩ or mA to SI units and connects P = VI (or I²R) and R → 0 short-circuit hazard.",
        hi: "kΩ या mA को SI इकाइयों में बदलता है और P = VI तथा R → 0 शॉर्ट-सर्किट जोखिम को जोड़ता है।",
        te: "kΩ లేదా mA ను SI యూనిట్లలోకి మార్చి P = VI మరియు R → 0 షార్ట్-సర్క్యూట్ ప్రమాదాన్ని వివరిస్తుంది.",
      },
      conceptStems: [
        "ohm",
        "amp",
        "milliamp",
        "ma",
        "kohm",
        "power",
        "watt",
        "short",
        "unit",
        "convert",
        "शक्ति",
        "वाट",
        "इकाई",
        "పవర్",
        "వాట్",
        "యూనిట్",
      ],
    },
  ],
  quiz: {
    id: "quiz-ohms-law-01",
    questions: [
      {
        id: "ohm-q1-inverse",
        prompt: {
          en: "A circuit has a fixed 12 V supply and a 100 Ω resistor. If you replace the resistor with 200 Ω, what happens to the current?",
          hi: "एक परिपथ में स्थिर 12 V स्रोत और 100 Ω प्रतिरोध है। यदि आप 200 Ω प्रतिरोध लगा दें, तो धारा पर क्या प्रभाव पड़ेगा?",
          te: "ఒక సర్క్యూట్‌లో స్థిర 12 V సోర్స్ మరియు 100 Ω రెసిస్టర్ ఉన్నాయి. రెసిస్టర్‌ను 200 Ω తో మారిస్తే కరెంట్ ఏమవుతుంది?",
        },
        options: [
          { id: "a", text: { en: "Current doubles from 0.12 A to 0.24 A", hi: "धारा 0.12 A से दोगुनी होकर 0.24 A हो जाएगी", te: "కరెంట్ 0.12 A నుండి రెట్టింపై 0.24 A అవుతుంది" } },
          { id: "b", text: { en: "Current halves from 0.12 A to 0.06 A", hi: "धारा 0.12 A से आधी होकर 0.06 A हो जाएगी", te: "కరెంట్ 0.12 A నుండి సగమై 0.06 A అవుతుంది" } },
          { id: "c", text: { en: "Current stays 0.12 A because voltage is unchanged", hi: "धारा 0.12 A ही रहेगी क्योंकि वोल्टेज नहीं बदला", te: "వోల్టేజ్ మారలేదు కాబట్టి కరెంట్ 0.12 A గానే ఉంటుంది" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "By I = V / R, doubling resistance at constant voltage halves current: 12 V / 200 Ω = 0.06 A (60 mA).",
          hi: "I = V / R के अनुसार स्थिर वोल्टेज पर प्रतिरोध दोगुना करने से धारा आधी हो जाती है: 12 V / 200 Ω = 0.06 A।",
          te: "I = V / R ప్రకారం స్థిర వోల్టేజ్ వద్ద రెసిస్టెన్స్ రెట్టింపు అయితే కరెంట్ సగం అవుతుంది: 12 V / 200 Ω = 0.06 A.",
        },
      },
      {
        id: "ohm-q2-conservation",
        prompt: {
          en: "In a single closed series loop with a battery and one resistor, how does the current leaving the resistor compare to the current entering it?",
          hi: "बैटरी और एक प्रतिरोध वाले एकल बंद श्रेणी लूप में, प्रतिरोध से निकलने वाली धारा प्रवेश करने वाली धारा से कैसी होती है?",
          te: "బ్యాటరీ మరియు ఒక రెసిస్టర్ ఉన్న ఒకే క్లోజ్డ్ సిరీస్ లూప్‌లో, రెసిస్టర్ నుండి బయటకు వచ్చే కరెంట్ లోపలికి వెళ్లే కరెంట్‌తో పోలిస్తే ఎలా ఉంటుంది?",
        },
        options: [
          { id: "a", text: { en: "Smaller, because the resistor consumes part of the current", hi: "कम, क्योंकि प्रतिरोध धारा का कुछ हिस्सा खर्च कर देता है", te: "తక్కువ, ఎందుకంటే రెసిస్టర్ కొంత కరెంట్‌ను వినియోగిస్తుంది" } },
          { id: "b", text: { en: "Identical, because charge is conserved and energy (not current) is dissipated", hi: "समान, क्योंकि आवेश संरक्षित है और धारा नहीं बल्कि ऊर्जा क्षय होती है", te: "సమానం, ఎందుకంటే ఆవేశం సంరక్షించబడుతుంది మరియు కరెంట్ కాదు శక్తి మాత్రమే ఖర్చవుతుంది" } },
          { id: "c", text: { en: "Zero, because all current stops inside the resistor", hi: "शून्य, क्योंकि पूरी धारा प्रतिरोध में रुक जाती है", te: "సున్నా, ఎందుకంటే మొత్తం కరెంట్ రెసిస్టర్ లోపల ఆగిపోతుంది" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Current is conserved in a series loop; the resistor drops voltage and converts electrical energy into heat.",
          hi: "श्रेणी लूप में धारा संरक्षित रहती है; प्रतिरोध वोल्टेज गिराता है और ऊर्जा को ऊष्मा में बदलता है।",
          te: "సిరీస్ లూప్‌లో కరెంట్ సంరక్షించబడుతుంది; రెసిస్టర్ వోల్టేజ్‌ను తగ్గించి శక్తిని వేడిగా మారుస్తుంది.",
        },
      },
      {
        id: "ohm-q3-units",
        prompt: {
          en: "A 5 V microcontroller pin drives a 2 kΩ resistor. What is the resulting current?",
          hi: "एक 5 V माइक्रोकंट्रोलर पिन 2 kΩ प्रतिरोध को चलाती है। परिणामी धारा क्या होगी?",
          te: "5 V మైక్రోకంట్రోలర్ పిన్ 2 kΩ రెసిస్టర్‌ను నడుపుతుంది. వచ్చే కరెంట్ ఎంత?",
        },
        options: [
          { id: "a", text: { en: "2.5 A", hi: "2.5 A", te: "2.5 A" } },
          { id: "b", text: { en: "2.5 mA (0.0025 A)", hi: "2.5 mA (0.0025 A)", te: "2.5 mA (0.0025 A)" } },
          { id: "c", text: { en: "10 mA", hi: "10 mA", te: "10 mA" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "2 kΩ = 2000 Ω, so I = 5 V / 2000 Ω = 0.0025 A = 2.5 mA.",
          hi: "2 kΩ = 2000 Ω, इसलिए I = 5 V / 2000 Ω = 0.0025 A = 2.5 mA।",
          te: "2 kΩ = 2000 Ω, కాబట్టి I = 5 V / 2000 Ω = 0.0025 A = 2.5 mA.",
        },
      },
      {
        id: "ohm-q4-power",
        prompt: {
          en: "A 10 V source is connected across a 100 Ω resistor rated at 0.25 W. Is this safe for continuous operation?",
          hi: "10 V स्रोत को 0.25 W रेटेड 100 Ω प्रतिरोध से जोड़ा गया है। क्या यह निरंतर संचालन के लिए सुरक्षित है?",
          te: "10 V సోర్స్‌ను 0.25 W రేటింగ్ ఉన్న 100 Ω రెసిస్టర్‌కు కలిపారు. ఇది నిరంతర వినియోగానికి సురక్షితమా?",
        },
        options: [
          { id: "a", text: { en: "Yes, because I = 0.1 A is small", hi: "हाँ, क्योंकि I = 0.1 A कम है", te: "అవును, ఎందుకంటే I = 0.1 A తక్కువ" } },
          { id: "b", text: { en: "No, because P = V² / R = 1.0 W, which is 4× the 0.25 W rating", hi: "नहीं, क्योंकि P = V² / R = 1.0 W है, जो 0.25 W रेटिंग से 4 गुना है", te: "కాదు, ఎందుకంటే P = V² / R = 1.0 W, ఇది 0.25 W రేటింగ్ కంటే 4 రెట్లు ఎక్కువ" } },
          { id: "c", text: { en: "Yes, because resistors cannot overheat below 12 V", hi: "हाँ, क्योंकि 12 V से नीचे प्रतिरोध गर्म नहीं होते", te: "అవును, ఎందుకంటే 12 V కంటే తక్కువ వద్ద రెసిస్టర్లు వేడెక్కవు" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Power is P = V² / R = 100 / 100 = 1.0 W, exceeding the 0.25 W limit and overheating the resistor.",
          hi: "शक्ति P = V² / R = 100 / 100 = 1.0 W है, जो 0.25 W सीमा से अधिक होकर प्रतिरोध को अधिक गर्म कर देगी।",
          te: "పవర్ P = V² / R = 100 / 100 = 1.0 W, ఇది 0.25 W పరిమితిని మించి రెసిస్టర్‌ను వేడెక్కిస్తుంది.",
        },
      },
      {
        id: "ohm-q5-open-circuit",
        prompt: {
          en: "A 9 V battery sits on a bench with an open switch (no load connected). What are the voltage across the terminals and the current?",
          hi: "एक 9 V बैटरी खुले स्विच के साथ बेंच पर रखी है (कोई लोड नहीं जुड़ा)। टर्मिनलों पर वोल्टेज और धारा क्या हैं?",
          te: "ఒక 9 V బ్యాటరీ ఓపెన్ స్విచ్‌తో బెంచ్‌పై ఉంది (లోడ్ లేదు). టెర్మినల్స్ వద్ద వోల్టేజ్ మరియు కరెంట్ ఎంత?",
        },
        options: [
          { id: "a", text: { en: "Voltage = 9 V, Current = 0 A", hi: "वोल्टेज = 9 V, धारा = 0 A", te: "వోల్టేజ్ = 9 V, కరెంట్ = 0 A" } },
          { id: "b", text: { en: "Voltage = 0 V, Current = 9 A", hi: "वोल्टेज = 0 V, धारा = 9 A", te: "వోల్టేజ్ = 0 V, కరెంట్ = 9 A" } },
          { id: "c", text: { en: "Voltage = 9 V, Current = 9 A", hi: "वोल्टेज = 9 V, धारा = 9 A", te: "వోల్టేజ్ = 9 V, కరెంట్ = 9 A" } },
        ],
        correctOptionId: "a",
        explanation: {
          en: "An open circuit has infinite resistance (R → ∞), so potential difference (9 V) remains present while current I = 0 A.",
          hi: "खुले परिपथ में प्रतिरोध अनंत होता है, इसलिए विभवांतर (9 V) बना रहता है जबकि धारा I = 0 A होती है।",
          te: "ఓపెన్ సర్క్యూట్‌లో రెసిస్టెన్స్ అనంతం, కాబట్టి పొటెన్షియల్ తేడా (9 V) ఉంటుంది కానీ కరెంట్ I = 0 A.",
        },
      },
    ],
  },
};
