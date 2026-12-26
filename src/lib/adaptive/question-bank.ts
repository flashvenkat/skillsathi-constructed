import { z } from "zod";
import { LocalizedTextSchema, type LocalizedText } from "@/lib/types";

export const AdaptiveDifficultySchema = z.enum(["foundational", "applied", "transfer"]);
export type AdaptiveDifficulty = z.infer<typeof AdaptiveDifficultySchema>;

export const AdaptiveStageModeSchema = z.enum(["diagnostic", "transfer"]);
export type AdaptiveStageMode = z.infer<typeof AdaptiveStageModeSchema>;

export const AdaptiveQuestionSchema = z.object({
  id: z.string().min(1),
  lessonId: z.string().min(1),
  stage: AdaptiveStageModeSchema,
  conceptId: z.string().min(1),
  linkedSectionId: z.string().min(1),
  conceptLabel: LocalizedTextSchema,
  difficulty: AdaptiveDifficultySchema,
  prompt: LocalizedTextSchema,
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        text: LocalizedTextSchema,
      })
    )
    .length(3),
  correctOptionId: z.string().min(1),
  explanation: LocalizedTextSchema,
  remediationHint: LocalizedTextSchema,
});
export type AdaptiveQuestion = z.infer<typeof AdaptiveQuestionSchema>;

export const LessonAdaptiveBankSchema = z.object({
  lessonId: z.string().min(1),
  diagnostic: z.array(AdaptiveQuestionSchema).length(3),
  transfer: z.array(AdaptiveQuestionSchema).length(3),
});
export type LessonAdaptiveBank = z.infer<typeof LessonAdaptiveBankSchema>;

const RAW_ADAPTIVE_BANKS: Record<string, LessonAdaptiveBank> = {
  "linux-permissions-01": {
    lessonId: "linux-permissions-01",
    diagnostic: [
      {
        id: "dx-linux-1-bits",
        lessonId: "linux-permissions-01",
        stage: "diagnostic",
        conceptId: "rubric-rwx",
        linkedSectionId: "rwx-basics",
        conceptLabel: {
          en: "Read / Write / Execute bits",
          hi: "Read / Write / Execute बिट्स",
          te: "Read / Write / Execute బిట్లు",
        },
        difficulty: "foundational",
        prompt: {
          en: "Which permission value lets a user only run a compiled tool or script without modifying it?",
          hi: "कौन-सा अनुमति मान उपयोगकर्ता को फ़ाइल बदले बिना उसे चलाने देता है?",
          te: "ఫైల్‌ను మార్చకుండా కేవలం రన్ చేయడానికి ఏ అనుమతి విలువ అనుమతిస్తుంది?",
        },
        options: [
          { id: "a", text: { en: "Write (2)", hi: "Write (2)", te: "Write (2)" } },
          { id: "b", text: { en: "Execute (1)", hi: "Execute (1)", te: "Execute (1)" } },
          { id: "c", text: { en: "Read (4)", hi: "Read (4)", te: "Read (4)" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Execute (x = 1) permits running a file (and entering/searching a directory).",
          hi: "Execute (x = 1) फ़ाइल चलाने (और डायरेक्टरी में प्रवेश/खोज) की अनुमति देता है।",
          te: "Execute (x = 1) ఫైల్‌ను రన్ చేయడానికి (మరియు డైరెక్టరీలో ప్రవేశించడానికి) అనుమతిస్తుంది.",
        },
        remediationHint: {
          en: "Review the r=4, w=2, x=1 table in the Micro-Lesson and test the checkboxes in the Linux Lab.",
          hi: "माइक्रो-लेसन में r=4, w=2, x=1 तालिका देखें और Linux लैब में चेकबॉक्स आज़माएँ।",
          te: "మైక్రో-లెసన్‌లో r=4, w=2, x=1 పట్టికను చూసి Linux ల్యాబ్‌లో చెక్‌బాక్స్‌లను ప్రయత్నించండి.",
        },
      },
      {
        id: "dx-linux-2-ugo",
        lessonId: "linux-permissions-01",
        stage: "diagnostic",
        conceptId: "rubric-ugo",
        linkedSectionId: "who-ugo",
        conceptLabel: {
          en: "Owner / Group / Others scope",
          hi: "Owner / Group / Others स्तर",
          te: "Owner / Group / Others స్థాయి",
        },
        difficulty: "foundational",
        prompt: {
          en: "In a mode string like `-rw-r-----`, which audience gets zero permissions?",
          hi: "`-rw-r-----` में किस वर्ग को शून्य अनुमतियाँ मिलती हैं?",
          te: "`-rw-r-----` లో ఏ వర్గానికి ఏ అనుమతులూ ఉండవు?",
        },
        options: [
          { id: "a", text: { en: "Owner (u)", hi: "Owner (u)", te: "Owner (u)" } },
          { id: "b", text: { en: "Group (g)", hi: "Group (g)", te: "Group (g)" } },
          { id: "c", text: { en: "Others (o)", hi: "Others (o)", te: "Others (o)" } },
        ],
        correctOptionId: "c",
        explanation: {
          en: "The last three characters `---` belong to others (everyone outside owner and group).",
          hi: "अंतिम तीन अक्षर `---` others (मालिक और समूह के बाहर सभी) के लिए हैं।",
          te: "చివరి మూడు అక్షరాలు `---` others (యజమాని, సమూహం వెలుపలి వారు) కోసం ఉంటాయి.",
        },
        remediationHint: {
          en: "Practice toggling Owner, Group, and Others rows separately inside the Linux Permission Playground.",
          hi: "Linux Permission Playground में Owner, Group और Others पंक्तियों को अलग-अलग बदलकर देखें।",
          te: "Linux Permission Playground లో Owner, Group, Others వరుసలను విడివిడిగా మార్చి చూడండి.",
        },
      },
      {
        id: "dx-linux-3-chmod",
        lessonId: "linux-permissions-01",
        stage: "diagnostic",
        conceptId: "rubric-chmod-640",
        linkedSectionId: "chmod-notation",
        conceptLabel: {
          en: "Least-privilege chmod choice",
          hi: "न्यूनतम अधिकार (chmod) चयन",
          te: "కనీస హక్కుల chmod ఎంపిక",
        },
        difficulty: "applied",
        prompt: {
          en: "You store a personal API key file on a shared lab machine. Which mode is safest?",
          hi: "साझा लैब मशीन पर निजी API कुंजी फ़ाइल के लिए कौन-सा मोड सबसे सुरक्षित है?",
          te: "షేర్డ్ ల్యాబ్ మెషీన్‌లో ప్రైవేట్ API కీ ఫైల్‌కు ఏ మోడ్ అత్యంత సురక్షితం?",
        },
        options: [
          { id: "a", text: { en: "chmod 600 secrets.env", hi: "chmod 600 secrets.env", te: "chmod 600 secrets.env" } },
          { id: "b", text: { en: "chmod 644 secrets.env", hi: "chmod 644 secrets.env", te: "chmod 644 secrets.env" } },
          { id: "c", text: { en: "chmod 777 secrets.env", hi: "chmod 777 secrets.env", te: "chmod 777 secrets.env" } },
        ],
        correctOptionId: "a",
        explanation: {
          en: "Mode `600` restricts read and write strictly to the owner — no group or public exposure.",
          hi: "मोड `600` केवल मालिक को पढ़ने/लिखने देता है — समूह या अन्य को कोई पहुँच नहीं।",
          te: "మోడ్ `600` కేవలం యజమానికే చదవడం/రాయడం ఇస్తుంది — సమూహం లేదా ఇతరులకు అనుమతి లేదు.",
        },
        remediationHint: {
          en: "Click the `600` vs `777` presets in the Linux Lab to compare exposure across all 3 scopes.",
          hi: "सभी 3 स्तरों पर जोखिम देखने के लिए Linux लैब में `600` और `777` प्रीसेट की तुलना करें।",
          te: "Linux ల్యాబ్‌లో `600`, `777` ప్రీసెట్‌లను పోల్చి తేడాను గమనించండి.",
        },
      },
    ],
    transfer: [
      {
        id: "tr-linux-1-dir",
        lessonId: "linux-permissions-01",
        stage: "transfer",
        conceptId: "rubric-rwx",
        linkedSectionId: "rwx-basics",
        conceptLabel: {
          en: "Read / Write / Execute bits",
          hi: "Read / Write / Execute बिट्स",
          te: "Read / Write / Execute బిట్లు",
        },
        difficulty: "transfer",
        prompt: {
          en: "A student gives a team folder `rw-` (no `x`) so teammates can create files. Why does creating a file still fail?",
          hi: "एक छात्र फ़ोल्डर पर `rw-` (`x` के बिना) देता है। फिर भी नई फ़ाइल बनाना क्यों असफल होता है?",
          te: "ఒక విద్యార్థి ఫోల్డర్‌కు `rw-` (`x` లేకుండా) ఇచ్చారు. అయినా కొత్త ఫైల్ సృష్టించడం ఎందుకు విఫలమవుతుంది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Directories need execute (`x`) permission to traverse/search entries before write (`w`) works.",
              hi: "डायरेक्टरी में `w` काम करने से पहले प्रवेश/खोज के लिए `x` (execute) आवश्यक है।",
              te: "డైరెక్టరీలో `w` పనిచేయాలంటే ప్రవేశించడానికి/వెతకడానికి `x` (execute) అవసరం.",
            },
          },
          {
            id: "b",
            text: {
              en: "Files can only be created when `chmod 777` is enabled.",
              hi: "फ़ाइलें केवल `chmod 777` चालू होने पर ही बनाई जा सकती हैं।",
              te: "`chmod 777` పెట్టినప్పుడే ఫైళ్లు సృష్టించగలము.",
            },
          },
          {
            id: "c",
            text: {
              en: "Read permission must always be removed before writing.",
              hi: "लिखने से पहले हमेशा read अनुमति हटानी पड़ती है।",
              te: "రాసే ముందు ఎప్పుడూ read అనుమతి తొలగించాలి.",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "On Linux directories, `x` controls traversal/search; without `x`, `w` cannot create or remove entries.",
          hi: "Linux डायरेक्टरी में `x` प्रवेश/खोज नियंत्रित करता है; बिना `x` के `w` प्रविष्टि नहीं जोड़/हटा सकता।",
          te: "Linux డైరెక్టరీలో `x` ప్రవేశాన్ని నియంత్రిస్తుంది; `x` లేకుండా `w` ఫైళ్లను సృష్టించలేదు.",
        },
        remediationHint: {
          en: "Re-read the Common Mistakes card about directory write vs. execute (`x`).",
          hi: "डायरेक्टरी में write बनाम execute (`x`) से जुड़ी Common Mistakes कार्ड फिर से पढ़ें।",
          te: "డైరెక్టరీలో write vs execute (`x`) గురించి Common Mistakes కార్డ్‌ను మళ్లీ చదవండి.",
        },
      },
      {
        id: "tr-linux-2-scope",
        lessonId: "linux-permissions-01",
        stage: "transfer",
        conceptId: "rubric-ugo",
        linkedSectionId: "who-ugo",
        conceptLabel: {
          en: "Owner / Group / Others scope",
          hi: "Owner / Group / Others स्तर",
          te: "Owner / Group / Others స్థాయి",
        },
        difficulty: "transfer",
        prompt: {
          en: "A deployment log belongs to `app:ops` and needs the `ops` team to read it without exposing it to other server users. What octal mode fits best?",
          hi: "`app:ops` की लॉग फ़ाइल केवल `ops` समूह को पढ़ने देनी है, अन्य उपयोगकर्ताओं को नहीं। सबसे उपयुक्त मोड क्या है?",
          te: "`app:ops` లాగ్ ఫైల్‌ను `ops` సమూహానికే చదవనివ్వాలి, ఇతరులకు కాదు. ఏ ఆక్టల్ మోడ్ సరైనది?",
        },
        options: [
          { id: "a", text: { en: "644", hi: "644", te: "644" } },
          { id: "b", text: { en: "640", hi: "640", te: "640" } },
          { id: "c", text: { en: "606", hi: "606", te: "606" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "`640` gives owner `rw-` (6), `ops` group `r--` (4), and others `---` (0).",
          hi: "`640` मालिक को `rw-` (6), `ops` समूह को `r--` (4), और अन्य को `---` (0) देता है।",
          te: "`640` యజమానికి `rw-` (6), `ops` సమూహానికి `r--` (4), ఇతరులకు `---` (0) ఇస్తుంది.",
        },
        remediationHint: {
          en: "Build `640` in the Linux Lab and verify Group is `r--` while Others is `---`.",
          hi: "Linux लैब में `640` बनाकर जाँचें कि Group `r--` और Others `---` है।",
          te: "Linux ల్యాబ్‌లో `640` సెట్ చేసి Group `r--`, Others `---` అని నిర్ధారించండి.",
        },
      },
      {
        id: "tr-linux-3-harden",
        lessonId: "linux-permissions-01",
        stage: "transfer",
        conceptId: "rubric-chmod-640",
        linkedSectionId: "chmod-notation",
        conceptLabel: {
          en: "Least-privilege chmod choice",
          hi: "न्यूनतम अधिकार (chmod) चयन",
          te: "కనీస హక్కుల chmod ఎంపిక",
        },
        difficulty: "transfer",
        prompt: {
          en: "A teammate suggests fixing a `Permission denied` error on a config file by running `chmod 777 config.yaml`. What should you do instead?",
          hi: "`Permission denied` हटाने के लिए साथी `chmod 777 config.yaml` कहता है। आपको क्या करना चाहिए?",
          te: "`Permission denied` లోపానికి సహోద్యోగి `chmod 777 config.yaml` అంటున్నారు. మీరు ఏమి చేయాలి?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Run `chmod 777` temporarily and leave it until the sprint ends.",
              hi: "स्प्रिंट खत्म होने तक अस्थायी रूप से `chmod 777` चला दें।",
              te: "స్ప్రింట్ ముగిసే వరకు తాత్కాలికంగా `chmod 777` వాడండి.",
            },
          },
          {
            id: "b",
            text: {
              en: "Check who actually needs access and grant only the minimum required bits (e.g., `640` or `600`).",
              hi: "जाँचें कि किसे वास्तव में पहुँच चाहिए और केवल न्यूनतम आवश्यक बिट्स (`640` या `600`) दें।",
              te: "నిజంగా ఎవరికి అనుమతి కావాలో చూసి కనీస అవసరమైన బిట్లే (`640` లేదా `600`) ఇవ్వండి.",
            },
          },
          {
            id: "c",
            text: {
              en: "Add execute permission (`+x`) to every config file.",
              hi: "हर कॉन्फ़िग फ़ाइल में execute (`+x`) अनुमति जोड़ दें।",
              te: "ప్రతి కాన్ఫిగ్ ఫైల్‌కు execute (`+x`) అనుమతి కలపండి.",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Least privilege solves permission errors safely without opening global write/execute risk.",
          hi: "न्यूनतम अधिकार बिना वैश्विक जोखिम खोले अनुमति त्रुटि को सुरक्षित रूप से ठीक करता है।",
          te: "కనీస హక్కుల విధానం ప్రపంచవ్యాప్త ప్రమాదం లేకుండా అనుమతి లోపాన్ని సురక్షితంగా పరిష్కరిస్తుంది.",
        },
        remediationHint: {
          en: "Try Teach-Back again and explain why least privilege (`600`/`640`) beats `777`.",
          hi: "Teach-Back दोबारा आज़माएँ और समझाएँ कि न्यूनतम अधिकार (`600`/`640`) `777` से बेहतर क्यों है।",
          te: "Teach-Back మళ్లీ ప్రయత్నించి `777` కంటే `600`/`640` ఎందుకు సురక్షితమో వివరించండి.",
        },
      },
    ],
  },
  "python-validation-01": {
    lessonId: "python-validation-01",
    diagnostic: [
      {
        id: "dx-py-1-parse",
        lessonId: "python-validation-01",
        stage: "diagnostic",
        conceptId: "rubric-py-parse",
        linkedSectionId: "never-trust-input",
        conceptLabel: {
          en: "Safe type parsing",
          hi: "सुरक्षित टाइप पार्सिंग",
          te: "సురక్షిత టైప్ పార్సింగ్",
        },
        difficulty: "foundational",
        prompt: {
          en: "What type does Python's `input()` function always return?",
          hi: "Python का `input()` फ़ंक्शन हमेशा किस प्रकार का मान लौटाता है?",
          te: "Python `input()` ఫంక్షన్ ఎప్పుడూ ఏ డేటా టైప్‌ను తిరిగి ఇస్తుంది?",
        },
        options: [
          { id: "a", text: { en: "str (string)", hi: "str (स्ट्रिंग)", te: "str (స్ట్రింగ్)" } },
          { id: "b", text: { en: "int if the user types digits", hi: "अंक टाइप करने पर int", te: "అంకెలు టైప్ చేస్తే int" } },
          { id: "c", text: { en: "Automatically inferred JSON", hi: "अपने-आप पहचाना गया JSON", te: "ఆటోమేటిక్‌గా గుర్తించిన JSON" } },
        ],
        correctOptionId: "a",
        explanation: {
          en: "`input()` always returns `str`; convert explicitly with `int()`/`float()` inside `try/except ValueError`.",
          hi: "`input()` हमेशा `str` देता है; `try/except ValueError` में `int()`/`float()` से सुरक्षित बदलें।",
          te: "`input()` ఎప్పుడూ `str` ఇస్తుంది; `try/except ValueError` లో `int()`/`float()` తో మార్చాలి.",
        },
        remediationHint: {
          en: "Test non-numeric strings in the Python Input Validation Simulator.",
          hi: "Python Input Validation Simulator में गैर-संख्यात्मक स्ट्रिंग आज़माएँ।",
          te: "Python Input Validation Simulator లో సంఖ్యేతర స్ట్రింగ్‌లను పరీక్షించండి.",
        },
      },
      {
        id: "dx-py-2-allowlist",
        lessonId: "python-validation-01",
        stage: "diagnostic",
        conceptId: "rubric-py-allowlist",
        linkedSectionId: "allowlist-over-blocklist",
        conceptLabel: {
          en: "Allowlist over blocklist",
          hi: "ब्लॉकलिस्ट से बेहतर अलाउलिस्ट",
          te: "బ్లాక్‌లిస్ట్ కంటే అలౌలిస్ట్",
        },
        difficulty: "foundational",
        prompt: {
          en: "Why is checking `role in {'student', 'mentor'}` safer than blocking `'admin'`?",
          hi: "`'admin'` को ब्लॉक करने से `role in {'student', 'mentor'}` जाँचना क्यों सुरक्षित है?",
          te: "`'admin'` ను బ్లాక్ చేయడం కంటే `role in {'student', 'mentor'}` తనిఖీ చేయడం ఎందుకు సురక్షితం?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Allowlists accept only known valid values and reject unexpected inputs automatically.",
              hi: "अलाउलिस्ट केवल ज्ञात मान्य मान स्वीकार करती है और अनपेक्षित इनपुट अपने-आप अस्वीकार करती है।",
              te: "అలౌలిస్ట్ తెలిసిన సరైన విలువల్నే అనుమతిస్తుంది మరియు ఊహించని ఇన్‌పుట్‌లను తిరస్కరిస్తుంది.",
            },
          },
          {
            id: "b",
            text: {
              en: "Sets run only on Linux servers.",
              hi: "Sets केवल Linux सर्वर पर चलते हैं।",
              te: "Sets కేవలం Linux సర్వర్లలోనే పనిచేస్తాయి.",
            },
          },
          {
            id: "c",
            text: {
              en: "Blocklists are impossible to write in Python.",
              hi: "Python में ब्लॉकलिस्ट लिखना असंभव है।",
              te: "Python లో బ్లాక్‌లిస్ట్ రాయడం అసాధ్యం.",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "Attackers bypass blocklists with synonyms or casing (`ADMIN`, `superuser`), whereas allowlists fail closed.",
          hi: "हमलावर पर्यायवाची या केस बदलकर (`ADMIN`, `superuser`) ब्लॉकलिस्ट को पार कर सकते हैं।",
          te: "దాడి చేసేవారు `ADMIN`, `superuser` వంటి వాటితో బ్లాక్‌లిస్ట్‌ను దాటేస్తారు; అలౌలిస్ట్ సురక్షితం.",
        },
        remediationHint: {
          en: "Review the Allowlist vs Blocklist section in the Micro-Lesson.",
          hi: "माइक्रो-लेसन में Allowlist बनाम Blocklist अनुभाग पढ़ें।",
          te: "మైక్రో-లెసన్‌లో Allowlist vs Blocklist విభాగాన్ని చూడండి.",
        },
      },
      {
        id: "dx-py-3-eval",
        lessonId: "python-validation-01",
        stage: "diagnostic",
        conceptId: "rubric-py-no-eval",
        linkedSectionId: "never-eval",
        conceptLabel: {
          en: "Reject eval() on untrusted input",
          hi: "अनट्रस्टेड इनपुट पर eval() से बचाव",
          te: "నమ్మదగని ఇన్‌పుట్‌పై eval() నిషేధం",
        },
        difficulty: "applied",
        prompt: {
          en: "What should replace `eval(user_payload)` when parsing structured data from a form?",
          hi: "फ़ॉर्म से संरचित डेटा पढ़ने के लिए `eval(user_payload)` के बजाय क्या उपयोग करें?",
          te: "ఫారమ్ నుండి వచ్చిన డేటాను చదవడానికి `eval(user_payload)` బదులు ఏమి వాడాలి?",
        },
        options: [
          { id: "a", text: { en: "exec(user_payload)", hi: "exec(user_payload)", te: "exec(user_payload)" } },
          { id: "b", text: { en: "json.loads() + schema validation", hi: "json.loads() + स्कीमा सत्यापन", te: "json.loads() + స్కీమా ధృవీకరణ" } },
          { id: "c", text: { en: "os.system(user_payload)", hi: "os.system(user_payload)", te: "os.system(user_payload)" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "`json.loads()` parses pure data without executing arbitrary Python code.",
          hi: "`json.loads()` बिना मनमाना Python कोड चलाए शुद्ध डेटा पार्स करता है।",
          te: "`json.loads()` కోడ్‌ను అమలు చేయకుండా కేవలం డేటాను మాత్రమే పార్స్ చేస్తుంది.",
        },
        remediationHint: {
          en: "Run the `eval()` injection case in the Python Validation Simulator to see why it is blocked.",
          hi: "Python Validation Simulator में `eval()` उदाहरण चलाकर देखें कि यह क्यों अवरुद्ध होता है।",
          te: "Python Validation Simulator లో `eval()` ఉదాహరణను చూసి అది ఎందుకు ప్రమాదకరమో తెలుసుకోండి.",
        },
      },
    ],
    transfer: [
      {
        id: "tr-py-1-range",
        lessonId: "python-validation-01",
        stage: "transfer",
        conceptId: "rubric-py-parse",
        linkedSectionId: "never-trust-input",
        conceptLabel: {
          en: "Safe type parsing",
          hi: "सुरक्षित टाइप पार्सिंग",
          te: "సురక్షిత టైప్ పార్సింగ్",
        },
        difficulty: "transfer",
        prompt: {
          en: "A hostel fee form receives `months = \"-3\"`. `int(months)` succeeds! What validation step is still missing?",
          hi: "हॉस्टल फ़ीस फ़ॉर्म में `months = \"-3\"` आता है और `int(months)` सफल होता है। क्या कमी रह गई?",
          te: "హాస్టల్ ఫీజు ఫారమ్‌కు `months = \"-3\"` వచ్చి `int(months)` సఫలమైంది. ఇంకా ఏ తనిఖీ లోపించింది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Domain range checking (e.g., `1 <= n <= 12`).",
              hi: "सीमा जाँच (जैसे `1 <= n <= 12`)।",
              te: "పరిధి తనిఖీ (ఉదా. `1 <= n <= 12`).",
            },
          },
          {
            id: "b",
            text: {
              en: "Catching bare `except:` silently.",
              hi: "खाली `except:` लगाकर त्रुटि छुपाना।",
              te: "ఖాళీ `except:` తో లోపాన్ని దాచిపెట్టడం.",
            },
          },
          {
            id: "c",
            text: {
              en: "Converting the integer back to `eval()`.",
              hi: "संख्या को फिर से `eval()` में भेजना।",
              te: "సంఖ్యను మళ్లీ `eval()` కు పంపడం.",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "Type parsing only guarantees format; business range checks (`1 <= n <= 12`) prevent negative-fee logic bugs.",
          hi: "टाइप पार्सिंग केवल प्रारूप जाँचती है; सीमा जाँच (`1 <= n <= 12`) नकारात्मक फ़ीस बग रोकती है।",
          te: "టైప్ పార్సింగ్ ఫార్మాట్‌నే చూస్తుంది; పరిధి తనిఖీ (`1 <= n <= 12`) నెగటివ్ ఫీజు బగ్స్‌ను ఆపుతుంది.",
        },
        remediationHint: {
          en: "Add both parsing (`ValueError`) and explicit range checks when teaching back.",
          hi: "Teach-Back में पार्सिंग (`ValueError`) और सीमा जाँच दोनों का उल्लेख करें।",
          te: "Teach-Back లో పార్సింగ్ (`ValueError`), పరిధి తనిఖీ రెండింటినీ వివరించండి.",
        },
      },
      {
        id: "tr-py-2-allow",
        lessonId: "python-validation-01",
        stage: "transfer",
        conceptId: "rubric-py-allowlist",
        linkedSectionId: "allowlist-over-blocklist",
        conceptLabel: {
          en: "Allowlist over blocklist",
          hi: "ब्लॉकलिस्ट से बेहतर अलाउलिस्ट",
          te: "బ్లాక్‌లిస్ట్ కంటే అలౌలిస్ట్",
        },
        difficulty: "transfer",
        prompt: {
          en: "A CSV export route takes a `sort_col` query string. How should you validate it before building a query?",
          hi: "CSV एक्सपोर्ट रूट `sort_col` पैरामीटर लेता है। क्वेरी बनाने से पहले इसे कैसे सत्यापित करें?",
          te: "CSV ఎక్స్‌పోర్ట్ రూట్ `sort_col` పారామీటర్ తీసుకుంటుంది. క్వెరీకి ముందు ఎలా ధృవీకరించాలి?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Strip semicolons and pass the raw string through.",
              hi: "अर्धविराम हटाकर कच्ची स्ट्रिंग आगे भेज दें।",
              te: "సెమికోలన్లు తీసివేసి నేరుగా పంపండి.",
            },
          },
          {
            id: "b",
            text: {
              en: "Match against a fixed allowlist of permitted column names (`{'date', 'amount', 'name'}`).",
              hi: "अनुमत कॉलम नामों की निश्चित अलाउलिस्ट (`{'date', 'amount', 'name'}`) से मिलान करें।",
              te: "అనుమతించిన కాలమ్ పేర్ల అలౌలిస్ట్ (`{'date', 'amount', 'name'}`) తో సరిపోల్చండి.",
            },
          },
          {
            id: "c",
            text: {
              en: "Check only that `len(sort_col) < 30`.",
              hi: "केवल यह जाँचें कि `len(sort_col) < 30` है।",
              te: "కేవలం `len(sort_col) < 30` అని మాత్రమే చూడండి.",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Identifiers like column names cannot be parameterized safely in most SQL engines — strict allowlisting is essential.",
          hi: "कॉलम नामों को अधिकतर SQL इंजन में पैरामीटराइज़ नहीं किया जा सकता, इसलिए सख्त अलाउलिस्ट ज़रूरी है।",
          te: "కాలమ్ పేర్లను ఎక్కువ SQL ఇంజిన్లలో పారామీటరైజ్ చేయలేము కాబట్టి ఖచ్చితమైన అలౌలిస్ట్ అవసరం.",
        },
        remediationHint: {
          en: "Revisit the allowlist code snippet in the Micro-Lesson.",
          hi: "माइक्रो-लेसन में अलाउलिस्ट कोड उदाहरण दोबारा देखें।",
          te: "మైక్రో-లెసన్‌లోని అలౌలిస్ట్ కోడ్ ఉదాహరణను మళ్లీ చూడండి.",
        },
      },
      {
        id: "tr-py-3-safe-calc",
        lessonId: "python-validation-01",
        stage: "transfer",
        conceptId: "rubric-py-no-eval",
        linkedSectionId: "never-eval",
        conceptLabel: {
          en: "Reject eval() on untrusted input",
          hi: "अनट्रस्टेड इनपुट पर eval() से बचाव",
          te: "నమ్మదగని ఇన్‌పుట్‌పై eval() నిషేధం",
        },
        difficulty: "transfer",
        prompt: {
          en: "A calculator app wants to evaluate `" + "2 + 3" + "` from user text safely. Which approach prevents code execution?",
          hi: "कैलकुलेटर ऐप को उपयोगकर्ता टेक्स्ट सुरक्षित गणना करनी है। कौन-सा तरीका कोड निष्पादन रोकता है?",
          te: "కాలిక్యులేటర్ యాప్ యూజర్ టెక్స్ట్ నుండి సురక్షితంగా గణన చేయాలి. ఏ విధానం కోడ్ అమలును ఆపుతుంది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Use `eval()` after blocking the word `import`.",
              hi: "`import` शब्द ब्लॉक करके `eval()` चलाएँ।",
              te: "`import` పదాన్ని బ్లాక్ చేసి `eval()` వాడండి.",
            },
          },
          {
            id: "b",
            text: {
              en: "Parse numbers and an operator explicitly via an allowlisted operator map (never `eval()`).",
              hi: "संख्याओं और ऑपरेटर को स्पष्ट रूप से अलाउलिस्ट मैप से पार्स करें (कभी `eval()` नहीं)।",
              te: "సంఖ్యలను, ఆపరేటర్‌ను అలౌలిస్ట్ మ్యాప్ ద్వారా స్పష్టంగా పార్స్ చేయండి (`eval()` వద్దు).",
            },
          },
          {
            id: "c",
            text: {
              en: "Wrap `eval()` inside `try/except Exception`.",
              hi: "`eval()` को `try/except Exception` में लपेट दें।",
              te: "`eval()` ను `try/except Exception` లో ఉంచండి.",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "`try/except` and keyword filters cannot sandbox `eval()`. Explicit parsing + an operator map prevents RCE.",
          hi: "`try/except` या शब्द फ़िल्टर `eval()` को सुरक्षित नहीं करते। स्पष्ट पार्सिंग + ऑपरेटर मैप सुरक्षित है।",
          te: "`try/except` లేదా పదాల ఫిల్టర్ `eval()` ను ఆపలేవు. స్పష్టమైన పార్సింగ్ మాత్రమే సురక్షితం.",
        },
        remediationHint: {
          en: "Remember: never wrap `eval()` in `try/except` — remove `eval()` completely.",
          hi: "याद रखें: `eval()` को `try/except` में न लपेटें — `eval()` को पूरी तरह हटाएँ।",
          te: "గుర్తుంచుకోండి: `eval()` ను `try/except` లో పెట్టకండి — పూర్తిగా తొలగించండి.",
        },
      },
    ],
  },
  "phishing-urls-01": {
    lessonId: "phishing-urls-01",
    diagnostic: [
      {
        id: "dx-ph-1-host",
        lessonId: "phishing-urls-01",
        stage: "diagnostic",
        conceptId: "rubric-phish-domain",
        linkedSectionId: "anatomy-of-url",
        conceptLabel: {
          en: "Real registrable domain",
          hi: "असली रजिस्टर किया गया डोमेन",
          te: "అసలైన రిజిస్టర్డ్ డొమైన్",
        },
        difficulty: "foundational",
        prompt: {
          en: "In `https://bank.example.security-check.invalid/login`, which domain actually owns the server?",
          hi: "`https://bank.example.security-check.invalid/login` में सर्वर किस डोमेन का है?",
          te: "`https://bank.example.security-check.invalid/login` లో సర్వర్ నిజంగా ఏ డొమైన్‌కు చెందినది?",
        },
        options: [
          { id: "a", text: { en: "bank.example", hi: "bank.example", te: "bank.example" } },
          { id: "b", text: { en: "security-check.invalid", hi: "security-check.invalid", te: "security-check.invalid" } },
          { id: "c", text: { en: "/login", hi: "/login", te: "/login" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Always read the host right before the first single `/` — `security-check.invalid` is the real owner.",
          hi: "पहले एकल `/` से ठीक पहले वाला भाग असली मालिक है — यहाँ `security-check.invalid`।",
          te: "మొదటి సింగిల్ `/` కి ముందున్నదే అసలు యజమాని — ఇక్కడ `security-check.invalid`.",
        },
        remediationHint: {
          en: "Practice dissecting subdomains in the Phishing URL Lab inside the Micro-Lesson.",
          hi: "माइक्रो-लेसन के Phishing URL Lab में सबडोमेन पहचानने का अभ्यास करें।",
          te: "మైక్రో-లెసన్‌లోని Phishing URL Lab లో సబ్‌డొమైన్‌లను విడదీసి చూడండి.",
        },
      },
      {
        id: "dx-ph-2-https",
        lessonId: "phishing-urls-01",
        stage: "diagnostic",
        conceptId: "rubric-phish-https",
        linkedSectionId: "lookalikes-and-at",
        conceptLabel: {
          en: "HTTPS padlock myth",
          hi: "HTTPS लॉक भ्रम",
          te: "HTTPS తాళం అపోహ",
        },
        difficulty: "foundational",
        prompt: {
          en: "What does the browser HTTPS padlock guarantee?",
          hi: "ब्राउज़र का HTTPS लॉक क्या गारंटी देता है?",
          te: "బ్రౌజర్ HTTPS తాళం గుర్తు ఏమి హామీ ఇస్తుంది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "That the website belongs to a trusted bank or college.",
              hi: "कि वेबसाइट किसी विश्वसनीय बैंक या कॉलेज की है।",
              te: "వెబ్‌సైట్ నమ్మకమైన బ్యాంకు లేదా కళాశాలదని.",
            },
          },
          {
            id: "b",
            text: {
              en: "Only that traffic in transit is encrypted — phishing sites also use HTTPS.",
              hi: "केवल यह कि डेटा एन्क्रिप्टेड है — फ़िशिंग साइटें भी HTTPS उपयोग करती हैं।",
              te: "కేవలం డేటా ఎన్‌క్రిప్ట్ అయిందని మాత్రమే — ఫిషింగ్ సైట్లు కూడా HTTPS వాడతాయి.",
            },
          },
          {
            id: "c",
            text: {
              en: "That downloads from the site are malware-free.",
              hi: "कि साइट के डाउनलोड मैलवेयर-मुक्त हैं।",
              te: "సైట్ నుండి వచ్చే డౌన్‌లోడ్‌లు వైరస్ లేకుండా ఉంటాయని.",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Free TLS certificates make HTTPS trivial for attackers; always verify the domain itself.",
          hi: "मुफ़्त TLS सर्टिफ़िकेट के कारण हमलावर भी HTTPS लगाते हैं; हमेशा असली डोमेन जाँचें।",
          te: "ఉచిత TLS సర్టిఫికెట్ల వల్ల దాడి చేసేవారూ HTTPS వాడతారు; ఎప్పుడూ అసలు డొమైన్‌ను తనిఖీ చేయండి.",
        },
        remediationHint: {
          en: "Remember: HTTPS encrypts the *pipe*, it does not vouch for the *sender*.",
          hi: "याद रखें: HTTPS *रास्ते* को सुरक्षित करता है, *भेजने वाले* की पहचान नहीं।",
          te: "గుర్తుంచుకోండి: HTTPS *మార్గాన్ని* ఎన్‌క్రిప్ట్ చేస్తుంది, *పంపిన వారిని* కాదు.",
        },
      },
      {
        id: "dx-ph-3-trick",
        lessonId: "phishing-urls-01",
        stage: "diagnostic",
        conceptId: "rubric-phish-tricks",
        linkedSectionId: "urgency-and-shorteners",
        conceptLabel: {
          en: "Urgency & URL tricks",
          hi: "जल्दबाज़ी व URL चालें",
          te: "తొందరపాటు & URL మోసాలు",
        },
        difficulty: "applied",
        prompt: {
          en: "An SMS warns: 'Scholarship cancelled in 15 min! Click shortened link now.' What is the safest step?",
          hi: "SMS चेतावनी: '15 मिनट में छात्रवृत्ति रद्द! अभी छोटे लिंक पर क्लिक करें।' सबसे सुरक्षित कदम क्या है?",
          te: "SMS హెచ్చరిక: '15 నిమిషాల్లో స్కాలర్‌షిప్ రద్దు! వెంటనే షార్ట్ లింక్ క్లిక్ చేయండి.' సురక్షితమైన పని ఏది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Click fast so you do not miss the deadline.",
              hi: "समयसीमा न छूटे इसलिए तुरंत क्लिक करें।",
              te: "సమయం మించిపోకుండా వెంటనే క్లిక్ చేయండి.",
            },
          },
          {
            id: "b",
            text: {
              en: "Close the SMS and open the official scholarship portal via your bookmark or typed address.",
              hi: "SMS बंद करें और बुकमार्क या सीधे पते से आधिकारिक पोर्टल खोलें।",
              te: "SMS మూసివేసి బుక్‌మార్క్ లేదా అధికారిక అడ్రస్ ద్వారా పోర్టల్ తెరవండి.",
            },
          },
          {
            id: "c",
            text: {
              en: "Reply with your OTP to verify your account.",
              hi: "खाता सत्यापित करने के लिए OTP भेज दें।",
              te: "ఖాతా నిర్ధారించడానికి OTP పంపండి.",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Artificial urgency + shortened links hide the destination domain. Verify independently via official channels.",
          hi: "कृत्रिम जल्दबाज़ी और छोटे लिंक असली पता छुपाते हैं। आधिकारिक चैनल से अलग से जाँचें।",
          te: "కృత్రిమ తొందరపాటు, షార్ట్ లింకులు అసలు డొమైన్‌ను దాస్తాయి. అధికారిక ఛానెల్‌లో తనిఖీ చేయండి.",
        },
        remediationHint: {
          en: "Inspect the non-clickable phishing examples in the Micro-Lesson lab.",
          hi: "माइक्रो-लेसन लैब में गैर-क्लिक करने योग्य फ़िशिंग उदाहरणों की जाँच करें।",
          te: "మైక్రో-లెసన్ ల్యాబ్‌లో నాన్-క్లికబుల్ ఫిషింగ్ ఉదాహరణలను పరిశీలించండి.",
        },
      },
    ],
    transfer: [
      {
        id: "tr-ph-1-at",
        lessonId: "phishing-urls-01",
        stage: "transfer",
        conceptId: "rubric-phish-domain",
        linkedSectionId: "anatomy-of-url",
        conceptLabel: {
          en: "Real registrable domain",
          hi: "असली रजिस्टर किया गया डोमेन",
          te: "అసలైన రిజిస్టర్డ్ డొమైన్",
        },
        difficulty: "transfer",
        prompt: {
          en: "Where would a browser actually connect for `https://portal.college.edu@verify-id.invalid/reset`?",
          hi: "`https://portal.college.edu@verify-id.invalid/reset` में ब्राउज़र वास्तव में कहाँ जुड़ेगा?",
          te: "`https://portal.college.edu@verify-id.invalid/reset` లో బ్రౌజర్ నిజంగా ఎక్కడ కనెక్ట్ అవుతుంది?",
        },
        options: [
          { id: "a", text: { en: "portal.college.edu", hi: "portal.college.edu", te: "portal.college.edu" } },
          { id: "b", text: { en: "verify-id.invalid", hi: "verify-id.invalid", te: "verify-id.invalid" } },
          { id: "c", text: { en: "Both servers at once", hi: "दोनों सर्वर पर एक साथ", te: "రెండు సర్వర్లకు ఒకేసారి" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Everything before `@` is treated as user-info; the actual host is after `@` (`verify-id.invalid`).",
          hi: "`@` से पहले का भाग यूज़र-इन्फ़ो माना जाता है; असली होस्ट `@` के बाद (`verify-id.invalid`) है।",
          te: "`@` ముందు భాగం యూజర్-ఇన్ఫో మాత్రమే; అసలు హోస్ట్ `@` తర్వాత (`verify-id.invalid`) ఉంటుంది.",
        },
        remediationHint: {
          en: "Review the `@` symbol trick in the Phishing URL Lab.",
          hi: "Phishing URL Lab में `@` चिह्न वाली चाल फिर से देखें।",
          te: "Phishing URL Lab లో `@` చిహ్నం ట్రిక్‌ను మళ్లీ చూడండి.",
        },
      },
      {
        id: "tr-ph-2-homo",
        lessonId: "phishing-urls-01",
        stage: "transfer",
        conceptId: "rubric-phish-https",
        linkedSectionId: "lookalikes-and-at",
        conceptLabel: {
          en: "HTTPS padlock myth",
          hi: "HTTPS लॉक भ्रम",
          te: "HTTPS తాళం అపోహ",
        },
        difficulty: "transfer",
        prompt: {
          en: "A friend sends `https://exarnple.invalid` (with `rn` mimicking `m`) saying 'It has a lock icon so it is safe!' What is the flaw?",
          hi: "दोस्त `https://exarnple.invalid` (`m` जैसा `rn`) भेजकर कहता है 'लॉक है, सुरक्षित है!' गलती क्या है?",
          te: "స్నేహితుడు `https://exarnple.invalid` (`m` లాంటి `rn`) పంపి 'తాళం ఉంది కదా, సురక్షితం!' అన్నారు. లోపం ఏమిటి?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Visual typosquatting plus HTTPS still leads to an attacker-controlled domain.",
              hi: "मिलती-जुलती स्पेलिंग और HTTPS होने पर भी यह हमलावर का डोमेन हो सकता है।",
              te: "అక్షరాల మోసం (typosquatting) + HTTPS ఉన్నా అది దాడి చేసేవారి డొమైనే కావచ్చు.",
            },
          },
          {
            id: "b",
            text: {
              en: "HTTPS blocks all typosquatted domains automatically.",
              hi: "HTTPS सभी नकली स्पेलिंग वाले डोमेन अपने-आप रोक देता है।",
              te: "HTTPS అన్ని నకిలీ డొమైన్‌లను ఆటోమేటిక్‌గా ఆపేస్తుంది.",
            },
          },
          {
            id: "c",
            text: {
              en: "Domains cannot contain the letters `r` and `n` together.",
              hi: "डोमेन में `r` और `n` एक साथ नहीं हो सकते।",
              te: "డొమైన్‌లో `r`, `n` కలిసి ఉండలేవు.",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "HTTPS never checks whether a domain visually imitates another brand (`rn` vs `m`, `0` vs `O`).",
          hi: "HTTPS कभी नहीं जाँचता कि डोमेन किसी और ब्रांड की नकल (`rn` बनाम `m`) करता है या नहीं।",
          te: "HTTPS డొమైన్ మరొక బ్రాండ్‌ను అనుకరిస్తుందో లేదో (`rn` vs `m`) ఎప్పుడూ తనిఖీ చేయదు.",
        },
        remediationHint: {
          en: "Spell out suspect domains character-by-character before entering any credentials.",
          hi: "लॉगिन से पहले संदिग्ध डोमेन के अक्षर एक-एक करके जाँचें।",
          te: "లాగిన్ అయ్యే ముందు అనుమానాస్పద డొమైన్ అక్షరాలను ఒక్కొక్కటిగా చూడండి.",
        },
      },
      {
        id: "tr-ph-3-action",
        lessonId: "phishing-urls-01",
        stage: "transfer",
        conceptId: "rubric-phish-tricks",
        linkedSectionId: "urgency-and-shorteners",
        conceptLabel: {
          en: "Urgency & URL tricks",
          hi: "जल्दबाज़ी व URL चालें",
          te: "తొందరపాటు & URL మోసాలు",
        },
        difficulty: "transfer",
        prompt: {
          en: "You accidentally opened a suspicious login page from a short link before typing your password. What should you do next?",
          hi: "पासवर्ड टाइप किए बिना आप गलती से संदिग्ध लॉगिन पेज पर पहुँच गए। अगला सही कदम क्या है?",
          te: "పాస్‌వర్డ్ టైప్ చేయకముందే అనుమానాస్పద లాగిన్ పేజీ తెరిచారు. తదుపరి సరైన పని ఏమిటి?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Enter a fake password to test if it accepts it.",
              hi: "यह जाँचने के लिए नकली पासवर्ड डालें कि स्वीकार होता है या नहीं।",
              te: "అది పనిచేస్తుందో లేదో చూడటానికి నకిలీ పాస్‌వర్డ్ ఇవ్వండి.",
            },
          },
          {
            id: "b",
            text: {
              en: "Close the tab immediately without interacting, then report or verify via the official app/site.",
              hi: "बिना कुछ किए टैब तुरंत बंद करें, फिर आधिकारिक ऐप/साइट से रिपोर्ट या जाँच करें।",
              te: "ఏమీ టైప్ చేయకుండా ట్యాబ్ మూసివేసి, అధికారిక యాప్/సైట్ ద్వారా నిర్ధారించండి.",
            },
          },
          {
            id: "c",
            text: {
              en: "Forward the link to friends to ask if it looks real.",
              hi: "पूछने के लिए लिंक दोस्तों को फ़ॉरवर्ड कर दें।",
              te: "అసలైనదో కాదో అడగడానికి లింక్‌ను స్నేహితులకు ఫార్వర్డ్ చేయండి.",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Closing without interacting avoids submitting credentials or spreading the lure to classmates.",
          hi: "बिना कुछ किए बंद करने से क्रेडेंशियल सुरक्षित रहते हैं और लिंक आगे नहीं फैलता।",
          te: "ఏమీ చేయకుండా మూసివేస్తే పాస్‌వర్డ్ సురక్షితంగా ఉండి లింక్ ఇతరులకు వ్యాపించదు.",
        },
        remediationHint: {
          en: "Use Teach-Back to explain all 3 checks: real host, HTTPS myth, and urgency/shorteners.",
          hi: "Teach-Back में तीनों जाँचें समझाएँ: असली होस्ट, HTTPS भ्रम, और जल्दबाज़ी/शॉर्टनर।",
          te: "Teach-Back లో మూడు తనిఖీలనూ వివరించండి: అసలు హోస్ట్, HTTPS అపోహ, తొందరపాటు/షార్టనర్.",
        },
      },
    ],
  },
  "ohms-law-01": {
    lessonId: "ohms-law-01",
    diagnostic: [
      {
        id: "dx-ohm-1-roles",
        lessonId: "ohms-law-01",
        stage: "diagnostic",
        conceptId: "rubric-ohms-formula",
        linkedSectionId: "vir-fundamentals",
        conceptLabel: {
          en: "Voltage vs Current roles",
          hi: "वोल्टेज बनाम धारा की भूमिका",
          te: "వోల్టేజ్ vs కరెంట్ పాత్రలు",
        },
        difficulty: "foundational",
        prompt: {
          en: "A 12 V battery sits disconnected on a lab bench (open circuit). What is true about its voltage and current?",
          hi: "एक 12 V बैटरी लैब बेंच पर बिना जुड़े रखी है (खुला परिपथ)। इसके वोल्टेज और धारा के बारे में क्या सही है?",
          te: "12 V బ్యాటరీ ల్యాబ్ బెంచ్‌పై కనెక్ట్ చేయకుండా ఉంది (ఓపెన్ సర్క్యూట్). దీని వోల్టేజ్ మరియు కరెంట్ గురించి ఏది నిజం?",
        },
        options: [
          { id: "a", text: { en: "Voltage is 12 V across terminals, current is 0 A", hi: "टर्मिनलों पर वोल्टेज 12 V है, धारा 0 A है", te: "టెర్మినల్స్ వద్ద వోల్టేజ్ 12 V, కరెంట్ 0 A" } },
          { id: "b", text: { en: "Both voltage and current are 12", hi: "वोल्टेज और धारा दोनों 12 हैं", te: "వోల్టేజ్ మరియు కరెంట్ రెండూ 12" } },
          { id: "c", text: { en: "Voltage drops to 0 V whenever current is 0 A", hi: "जब धारा 0 A होती है तो वोल्टेज भी 0 V हो जाता है", te: "కరెంట్ 0 A అయినప్పుడల్లా వోల్టేజ్ 0 V అవుతుంది" } },
        ],
        correctOptionId: "a",
        explanation: {
          en: "Voltage is potential difference waiting to push charge; without a closed path, current is 0 A.",
          hi: "वोल्टेज विभवांतर है; बंद पथ के बिना धारा 0 A रहती है।",
          te: "వోల్టేజ్ అనేది పొటెన్షియల్ తేడా; క్లోజ్డ్ పాత్ లేకుండా కరెంట్ 0 A ఉంటుంది.",
        },
        remediationHint: {
          en: "Review Section 1 to separate electrical potential (V) from charge flow rate (I).",
          hi: "विभवांतर (V) और आवेश प्रवाह (I) में अंतर के लिए अनुभाग 1 पढ़ें।",
          te: "వోల్టేజ్ (V) మరియు కరెంట్ (I) తేడా కోసం విభాగం 1 చదవండి.",
        },
      },
      {
        id: "dx-ohm-2-causality",
        lessonId: "ohms-law-01",
        stage: "diagnostic",
        conceptId: "rubric-ohms-causality",
        linkedSectionId: "causality-inverse",
        conceptLabel: {
          en: "Inverse I = V/R causality",
          hi: "व्युत्क्रम I = V/R कार्य-कारण",
          te: "విలోమ I = V/R కారణం",
        },
        difficulty: "applied",
        prompt: {
          en: "You keep a DC power supply fixed at 10 V and increase the load resistor from 50 Ω to 250 Ω. What happens to the current?",
          hi: "आप DC स्रोत को 10 V पर स्थिर रखकर प्रतिरोध को 50 Ω से बढ़ाकर 250 Ω कर देते हैं। धारा पर क्या असर होगा?",
          te: "DC సప్లైని 10 V వద్ద స్థిరంగా ఉంచి రెసిస్టర్‌ను 50 Ω నుండి 250 Ω కు పెంచితే కరెంట్ ఏమవుతుంది?",
        },
        options: [
          { id: "a", text: { en: "Current increases 5× because V = IR", hi: "धारा 5 गुना बढ़ जाती है क्योंकि V = IR", te: "V = IR కాబట్టి కరెంట్ 5 రెట్లు పెరుగుతుంది" } },
          { id: "b", text: { en: "Current decreases 5× (from 200 mA to 40 mA)", hi: "धारा 5 गुना घटती है (200 mA से 40 mA)", te: "కరెంట్ 5 రెట్లు తగ్గుతుంది (200 mA నుండి 40 mA)" } },
          { id: "c", text: { en: "Current stays 200 mA until the resistor consumes it", hi: "धारा 200 mA रहती है जब तक प्रतिरोध उसे खर्च न कर दे", te: "రెసిస్టర్ వినియోగించే వరకు కరెంట్ 200 mA గానే ఉంటుంది" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "At constant V = 10 V, I = V / R drops inversely from 10/50 = 0.2 A (200 mA) to 10/250 = 0.04 A (40 mA).",
          hi: "स्थिर V = 10 V पर I = V / R घटकर 200 mA से 40 mA हो जाती है।",
          te: "స్థిర V = 10 V వద్ద I = V / R 200 mA నుండి 40 mA కు తగ్గుతుంది.",
        },
        remediationHint: {
          en: "Use the Ohm's Law Circuit Lab sliders: keep V fixed and raise R to observe I drop inversely.",
          hi: "Ohm's Law Circuit Lab में V स्थिर रखकर R बढ़ाएँ और I को घटते देखें।",
          te: "Ohm's Law Circuit Lab లో V స్థిరంగా ఉంచి R పెంచితే I తగ్గడం గమనించండి.",
        },
      },
      {
        id: "dx-ohm-3-units",
        lessonId: "ohms-law-01",
        stage: "diagnostic",
        conceptId: "rubric-ohms-units-power",
        linkedSectionId: "power-units-safety",
        conceptLabel: {
          en: "Units (kΩ/mA) & power safety",
          hi: "इकाइयाँ (kΩ/mA) व शक्ति सुरक्षा",
          te: "యూనిట్లు (kΩ/mA) & పవర్ భద్రత",
        },
        difficulty: "applied",
        prompt: {
          en: "A student calculates I = 12 V / 3 kΩ = 4 A. What mistake did they make?",
          hi: "एक छात्र I = 12 V / 3 kΩ = 4 A निकालता है। उसने क्या गलती की?",
          te: "ఒక విద్యార్థి I = 12 V / 3 kΩ = 4 A అని లెక్కించాడు. అతను చేసిన తప్పు ఏమిటి?",
        },
        options: [
          { id: "a", text: { en: "Forgot to convert 3 kΩ to 3000 Ω; the real current is 4 mA (0.004 A)", hi: "3 kΩ को 3000 Ω में बदलना भूल गया; सही धारा 4 mA (0.004 A) है", te: "3 kΩ ను 3000 Ω లోకి మార్చలేదు; అసలు కరెంట్ 4 mA (0.004 A)" } },
          { id: "b", text: { en: "Should have multiplied 12 × 3 = 36 A", hi: "12 × 3 = 36 A गुणा करना चाहिए था", te: "12 × 3 = 36 A గుణించాలి" } },
          { id: "c", text: { en: "No mistake; kΩ and Ω give the same Amperes", hi: "कोई गलती नहीं; kΩ और Ω एक ही एम्पियर देते हैं", te: "తప్పు లేదు; kΩ మరియు Ω ఒకే ఆంపియర్లు ఇస్తాయి" } },
        ],
        correctOptionId: "a",
        explanation: {
          en: "1 kΩ = 1000 Ω, so 12 V / 3000 Ω = 0.004 A = 4 mA.",
          hi: "1 kΩ = 1000 Ω, इसलिए 12 V / 3000 Ω = 0.004 A = 4 mA।",
          te: "1 kΩ = 1000 Ω, కాబట్టి 12 V / 3000 Ω = 0.004 A = 4 mA.",
        },
        remediationHint: {
          en: "Review Section 3 on converting kΩ/mA to SI units before applying I = V / R.",
          hi: "I = V / R लगाने से पहले kΩ/mA को SI इकाइयों में बदलने के लिए अनुभाग 3 देखें।",
          te: "I = V / R వాడే ముందు kΩ/mA ను SI లోకి మార్చడానికి విభాగం 3 చూడండి.",
        },
      },
    ],
    transfer: [
      {
        id: "tr-ohm-1-ammeter",
        lessonId: "ohms-law-01",
        stage: "transfer",
        conceptId: "rubric-ohms-causality",
        linkedSectionId: "causality-inverse",
        conceptLabel: {
          en: "Inverse I = V/R causality",
          hi: "व्युत्क्रम I = V/R कार्य-कारण",
          te: "విలోమ I = V/R కారణం",
        },
        difficulty: "transfer",
        prompt: {
          en: "Ammeter A1 before a 150 Ω resistor reads 80 mA in a single series loop. What will Ammeter A2 placed immediately after the resistor read?",
          hi: "एकल श्रेणी लूप में 150 Ω प्रतिरोध से पहले एमीटर A1 80 mA दिखाता है। प्रतिरोध के ठीक बाद एमीटर A2 क्या दिखाएगा?",
          te: "ఒకే సిరీస్ లూప్‌లో 150 Ω రెసిస్టర్ ముందు అమ్మీటర్ A1 80 mA చూపుతుంది. రెసిస్టర్ తర్వాత ఉన్న అమ్మీటర్ A2 ఎంత చూపుతుంది?",
        },
        options: [
          { id: "a", text: { en: "Less than 80 mA because the resistor uses up current", hi: "80 mA से कम क्योंकि प्रतिरोध धारा खर्च कर देता है", te: "80 mA కంటే తక్కువ ఎందుకంటే రెసిస్టర్ కరెంట్‌ను వాడుకుంటుంది" } },
          { id: "b", text: { en: "80 mA — current is conserved in series while energy is dissipated as heat", hi: "80 mA — श्रेणी में धारा संरक्षित रहती है जबकि ऊर्जा ऊष्मा बनती है", te: "80 mA — సిరీస్‌లో కరెంట్ సంరక్షించబడుతుంది, శక్తి మాత్రమే వేడిగా మారుతుంది" } },
          { id: "c", text: { en: "0 mA because voltage dropped to zero", hi: "0 mA क्योंकि वोल्टेज शून्य हो गया", te: "0 mA ఎందుకంటే వోల్టేజ్ సున్నా అయింది" } },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Charge cannot accumulate or vanish in a steady series loop: A2 reads the exact same 80 mA.",
          hi: "स्थिर श्रेणी लूप में आवेश नष्ट नहीं होता: A2 भी ठीक 80 mA ही दिखाएगा।",
          te: "స్థిర సిరీస్ లూప్‌లో ఆవేశం నశించదు: A2 కూడా ఖచ్చితంగా 80 mA నే చూపుతుంది.",
        },
        remediationHint: {
          en: "Check the I_in = I_out readout in the Ohm's Law Circuit Lab.",
          hi: "Ohm's Law Circuit Lab में I_in = I_out रीडआउट देखें।",
          te: "Ohm's Law Circuit Lab లో I_in = I_out రీడౌట్ చూడండి.",
        },
      },
      {
        id: "tr-ohm-2-led-safety",
        lessonId: "ohms-law-01",
        stage: "transfer",
        conceptId: "rubric-ohms-units-power",
        linkedSectionId: "power-units-safety",
        conceptLabel: {
          en: "Units (kΩ/mA) & power safety",
          hi: "इकाइयाँ (kΩ/mA) व शक्ति सुरक्षा",
          te: "యూనిట్లు (kΩ/mA) & పవర్ భద్రత",
        },
        difficulty: "transfer",
        prompt: {
          en: "You accidentally short a 12 V bench power rail with a 0 Ω jumper wire instead of a 1.2 kΩ load. Why does the fuse trip immediately?",
          hi: "आप 1.2 kΩ लोड के बजाय गलती से 0 Ω जंपर तार से 12 V रेल को शॉर्ट कर देते हैं। फ़्यूज़ तुरंत क्यों उड़ जाता है?",
          te: "1.2 kΩ లోడ్ బదులు పొరపాటున 0 Ω జంపర్ వైర్‌తో 12 V రైల్‌ను షార్ట్ చేస్తే ఫ్యూజ్ వెంటనే ఎందుకు ట్రిప్ అవుతుంది?",
        },
        options: [
          { id: "a", text: { en: "Because R → 0 Ω drives I = V / R toward a massive spike, exceeding safe current/power limits", hi: "क्योंकि R → 0 Ω से I = V / R बहुत अधिक बढ़ जाती है और सुरक्षा सीमा पार हो जाती है", te: "ఎందుకంటే R → 0 Ω వల్ల I = V / R భారీగా పెరిగి సురక్షిత పరిమితిని మించుతుంది" } },
          { id: "b", text: { en: "Because 0 Ω makes voltage drop to 0 V so no current flows", hi: "क्योंकि 0 Ω से वोल्टेज 0 V हो जाता है और धारा नहीं बहती", te: "ఎందుకంటే 0 Ω వల్ల వోల్టేజ్ 0 V అయి కరెంట్ ప్రవహించదు" } },
          { id: "c", text: { en: "Because 1.2 kΩ and 0 Ω draw the same current at 12 V", hi: "क्योंकि 12 V पर 1.2 kΩ और 0 Ω समान धारा खींचते हैं", te: "ఎందుకంటే 12 V వద్ద 1.2 kΩ మరియు 0 Ω ఒకే కరెంట్ తీసుకుంటాయి" } },
        ],
        correctOptionId: "a",
        explanation: {
          en: "With near-zero resistance across a 12 V source, I = V / R spikes dangerously, tripping overcurrent protection.",
          hi: "12 V स्रोत पर लगभग शून्य प्रतिरोध होने से धारा खतरनाक रूप से बढ़ जाती है और फ़्यूज़ ट्रिप हो जाता है।",
          te: "12 V సోర్స్ వద్ద దాదాపు సున్నా రెసిస్టెన్స్ ఉంటే కరెంట్ ప్రమాదకరంగా పెరిగి ఫ్యూజ్ ట్రిప్ అవుతుంది.",
        },
        remediationHint: {
          en: "Test the 'Short Test (0 Ω)' preset in the Circuit Lab to see the hazard guard.",
          hi: "Circuit Lab में 'Short Test (0 Ω)' प्रीसेट आज़माएँ।",
          te: "Circuit Lab లో 'Short Test (0 Ω)' ప్రీసెట్‌ను పరీక్షించండి.",
        },
      },
      {
        id: "tr-ohm-3-design",
        lessonId: "ohms-law-01",
        stage: "transfer",
        conceptId: "rubric-ohms-formula",
        linkedSectionId: "vir-fundamentals",
        conceptLabel: {
          en: "Voltage vs Current roles",
          hi: "वोल्टेज बनाम धारा की भूमिका",
          te: "వోల్టేజ్ vs కరెంట్ పాత్రలు",
        },
        difficulty: "transfer",
        prompt: {
          en: "A sensor module needs 15 mA from a 6 V supply. Which resistor value sets this current without exceeding 0.25 W?",
          hi: "एक सेंसर मॉड्यूल को 6 V स्रोत से 15 mA चाहिए। 0.25 W से कम रखते हुए यह धारा कौन-सा प्रतिरोध देगा?",
          te: "ఒక సెన్సార్ మాడ్యూల్‌కు 6 V సప్లై నుండి 15 mA అవసరం. 0.25 W లోపు ఉంచుతూ ఈ కరెంట్ ఇచ్చే రెసిస్టర్ ఏది?",
        },
        options: [
          { id: "a", text: { en: "400 Ω (P = 6 V × 0.015 A = 0.09 W)", hi: "400 Ω (P = 6 V × 0.015 A = 0.09 W)", te: "400 Ω (P = 6 V × 0.015 A = 0.09 W)" } },
          { id: "b", text: { en: "90 Ω (P = 0.40 W)", hi: "90 Ω (P = 0.40 W)", te: "90 Ω (P = 0.40 W)" } },
          { id: "c", text: { en: "2.5 Ω (P = 14.4 W)", hi: "2.5 Ω (P = 14.4 W)", te: "2.5 Ω (P = 14.4 W)" } },
        ],
        correctOptionId: "a",
        explanation: {
          en: "R = V / I = 6 V / 0.015 A = 400 Ω, and P = 6 × 0.015 = 0.09 W (safely under 0.25 W).",
          hi: "R = V / I = 6 V / 0.015 A = 400 Ω, और P = 6 × 0.015 = 0.09 W (0.25 W से सुरक्षित रूप से कम)।",
          te: "R = V / I = 6 V / 0.015 A = 400 Ω, మరియు P = 6 × 0.015 = 0.09 W (0.25 W కంటే సురక్షితం).",
        },
        remediationHint: {
          en: "Use Teach-Back to explain how V, I, R, and P = VI connect in circuit design.",
          hi: "Teach-Back में समझाएँ कि सर्किट डिज़ाइन में V, I, R और P = VI कैसे जुड़ते हैं।",
          te: "సర్క్యూట్ డిజైన్‌లో V, I, R మరియు P = VI ఎలా కలుస్తాయో Teach-Back లో వివరించండి.",
        },
      },
    ],
  },
};

export const ADAPTIVE_BANKS: Record<string, LessonAdaptiveBank> = Object.fromEntries(
  Object.entries(RAW_ADAPTIVE_BANKS).map(([k, v]) => [k, LessonAdaptiveBankSchema.parse(v)])
);

export function getAdaptiveBank(lessonId: string): LessonAdaptiveBank | null {
  return ADAPTIVE_BANKS[lessonId] ?? null;
}

export function getLocalizedAdaptiveText(text: LocalizedText, lang: string): string {
  if (lang === "hi") return text.hi;
  if (lang === "te") return text.te;
  return text.en;
}
