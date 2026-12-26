import type { PlatformLanguage } from "@/lib/languages";
import { SECONDARY_UI } from "@/lib/locales/secondary-ui";
import type { Language, ReviewBand } from "@/lib/types";
import { UI_STRINGS, type UiStrings } from "@/lib/ui-strings";

export interface PlatformUiStrings extends UiStrings {
  dashboardTab: string;
  studioTab: string;
  aiTranslatedBadge: string;
  customUnverifiedBadge: string;
  customExcludedNote: string;
  moreLanguagesLabel: string;
  dashboard: {
    heroTitle: string;
    heroSubtitle: string;
    statsLessons: string;
    statsStarted: string;
    statsMastered: string;
    startLesson: string;
    continueLesson: string;
    notStarted: string;
    scorePrefix: string;
    bands: Record<ReviewBand, string>;
  };
  lessonVoice: {
    listenBtn: string;
    explainVoiceBtn: string;
    demoTtsNote: string;
  };
  voice: {
    consentText: string;
    recordBtn: string;
    processingBtn: string;
    stopBtn: string;
    cancelBtn: string;
    cancelledMsg: string;
    micDeniedMsg: string;
    liveBadge: string;
  };
  masteryBreakdown: {
    skillOverview: string;
    demoDerived: string;
    liveEvaluated: string;
    notStarted: string;
  };
  playgrounds: {
    linuxTitle: string;
    linuxSubtitle: string;
    linuxDisplayOnly: string;
    linuxScopeHeader: string;
    linuxOctalLabel: string;
    linuxSymbolicLabel: string;
    linuxPreviewLabel: string;
    linuxPresetsLabel: string;
    linuxWarning777: string;
    linuxWarningSecretGroup: string;
    linuxSafeNote: string;
    pythonTitle: string;
    pythonSubtitle: string;
    pythonBadge: string;
    phishTitle: string;
    phishSubtitle: string;
    phishBadge: string;
    phishSafeBtn: string;
    phishPhishBtn: string;
    phishDomainLabel: string;
    phishCorrectMsg: string;
    phishWrongMsg: string;
  };
}

export function toCoreLanguage(lang: PlatformLanguage): Language {
  if (lang === "hi" || lang === "te") return lang;
  return "en";
}

export function isAiTranslatedLanguage(lang: PlatformLanguage): boolean {
  return lang !== "en" && lang !== "hi" && lang !== "te";
}

export function toIntlLocale(lang: PlatformLanguage): string {
  const map: Record<PlatformLanguage, string> = {
    en: "en-IN",
    hi: "hi-IN",
    te: "te-IN",
    ta: "ta-IN",
    kn: "kn-IN",
    ml: "ml-IN",
    mr: "mr-IN",
    bn: "bn-IN",
    gu: "gu-IN",
    pa: "pa-IN",
    or: "or-IN",
  };
  return map[lang];
}

const EXTRA_CORE: Record<Language, Omit<PlatformUiStrings, keyof UiStrings>> = {
  en: {
    dashboardTab: "Overview",
    studioTab: "Study Studio",
    aiTranslatedBadge: "Verified",
    customUnverifiedBadge: "Custom / Unverified Rubric",
    customExcludedNote:
      "Custom Study Studio lessons are tracked separately and excluded from verified built-in mastery counts.",
    moreLanguagesLabel: "All 11 Languages",
    dashboard: {
      heroTitle: "Learn core technical skills in your own language.",
      heroSubtitle:
        "Read a focused micro-lesson, practice in an interactive lab, explain it back in any of 11 languages, and lock in retention with a 5-question quiz.",
      statsLessons: "Built-in Skills",
      statsStarted: "In Progress",
      statsMastered: "Verified Mastered",
      startLesson: "Start Skill",
      continueLesson: "Continue Learning",
      notStarted: "Not started yet",
      scorePrefix: "Last score:",
      bands: {
        relearn: "Needs Review",
        consolidate: "Consolidating",
        mastered: "Mastered",
      },
    },
    lessonVoice: {
      listenBtn: "Listen to Lesson",
      explainVoiceBtn: "Explain Using Voice",
      demoTtsNote:
        "TTS boundary checked in demo mode (Sarvam's latest TTS model, 500-char limit). Live audio is pending API activation.",
    },
    voice: {
      consentText:
        "I consent to send recorded audio to Sarvam AI for transcription when live voice is enabled (up to 30s; never stored by SkillSathi).",
      recordBtn: "Explain Using Voice (Max 30s)",
      processingBtn: "Processing...",
      stopBtn: "Stop & Transcribe",
      cancelBtn: "Cancel",
      cancelledMsg: "Recording cancelled.",
      micDeniedMsg:
        "Microphone permission denied or unavailable. Please type your explanation below.",
      liveBadge: "Live Sarvam AI",
    },
    masteryBreakdown: {
      skillOverview: "Skill Mastery Breakdown",
      demoDerived: "Demo-derived",
      liveEvaluated: "Live Sarvam AI",
      notStarted: "Not started",
    },
    playgrounds: {
      linuxTitle: "Interactive Linux Permission Playground",
      linuxSubtitle:
        "Toggle permissions to see real-time octal and symbolic notation.",
      linuxDisplayOnly: "Display-only simulator — no shell commands are executed.",
      linuxScopeHeader: "Scope",
      linuxOctalLabel: "Octal Mode",
      linuxSymbolicLabel: "Symbolic",
      linuxPreviewLabel: "Safe Command Preview",
      linuxPresetsLabel: "Presets",
      linuxWarning777:
        "Caution: 777 grants read, write, and execute to everyone on the system, violating least privilege.",
      linuxWarningSecretGroup:
        "Note: 640 allows group read. For secret files (API keys, private keys), prefer 600 unless group read is explicitly required.",
      linuxSafeNote:
        "Least-privilege check: directory write (w) generally also requires execute/search (x) to create or remove entries.",
      pythonTitle: "Interactive Python Input Validation Simulator",
      pythonSubtitle:
        "Select a predefined safe test input to trace how explicit parsing and range checks handle it.",
      pythonBadge: "Safe deterministic trace — no code execution",
      phishTitle: "Phishing URL Inspection Lab",
      phishSubtitle:
        "Inspect each fictional non-clickable URL and classify it before clicking.",
      phishBadge: "Fictional domains • Non-clickable",
      phishSafeBtn: "Looks Safe",
      phishPhishBtn: "Suspicious / Phishing",
      phishDomainLabel: "Registrable domain:",
      phishCorrectMsg: "Spot on!",
      phishWrongMsg: "Look closer at the domain:",
    },
  },
  hi: {
    dashboardTab: "डैशबोर्ड",
    studioTab: "स्टडी स्टूडियो",
    aiTranslatedBadge: "सत्यापित",
    customUnverifiedBadge: "कस्टम / असत्यापित रूब्रिक",
    customExcludedNote:
      "कस्टम स्टडी स्टूडियो पाठ अलग से ट्रैक किए जाते हैं और सत्यापित बिल्ट-इन दक्षता गणना में शामिल नहीं होते।",
    moreLanguagesLabel: "सभी 11 भाषाएँ",
    dashboard: {
      heroTitle: "अपनी भाषा में मुख्य तकनीकी कौशल सीखें।",
      heroSubtitle:
        "माइक्रो-पाठ पढ़ें, इंटरैक्टिव लैब में अभ्यास करें, 11 भाषाओं में से किसी में भी सीखें, और 5-प्रश्न क्विज़ से दक्षता पक्की करें।",
      statsLessons: "बिल्ट-इन कौशल",
      statsStarted: "जारी पाठ",
      statsMastered: "सत्यापित दक्ष",
      startLesson: "शुरू करें",
      continueLesson: "सीखना जारी रखें",
      notStarted: "अभी शुरू नहीं हुआ",
      scorePrefix: "अंतिम स्कोर:",
      bands: {
        relearn: "रिव्यू आवश्यक",
        consolidate: "मज़बूत हो रहा है",
        mastered: "दक्ष",
      },
    },
    lessonVoice: {
      listenBtn: "पाठ सुनें",
      explainVoiceBtn: "आवाज़ से समझाएँ",
      demoTtsNote:
        "TTS डेमो मोड में जाँचा गया (500-अक्षर सीमा)। लाइव ऑडियो API सक्रिय होने पर चलेगा।",
    },
    voice: {
      consentText:
        "लाइव वॉइस सक्रिय होने पर मैं रिकॉर्ड किए गए ऑडियो को Sarvam AI पर भेजने की सहमति देता/देती हूँ (अधिकतम 30 सेकंड; SkillSathi इसे सेव नहीं करता)।",
      recordBtn: "आवाज़ से समझाएँ (अधिकतम 30s)",
      processingBtn: "प्रोसेस हो रहा है...",
      stopBtn: "रोकें और लिखें",
      cancelBtn: "रद्द करें",
      cancelledMsg: "रिकॉर्डिंग रद्द कर दी गई।",
      micDeniedMsg:
        "माइक्रोफ़ोन अनुमति नहीं मिली या उपलब्ध नहीं है। कृपया नीचे टाइप करें।",
      liveBadge: "लाइव Sarvam AI",
    },
    masteryBreakdown: {
      skillOverview: "कौशल दक्षता विवरण",
      demoDerived: "डेमो-आधारित",
      liveEvaluated: "लाइव Sarvam AI",
      notStarted: "शुरू नहीं हुआ",
    },
    playgrounds: {
      linuxTitle: "इंटरैक्टिव Linux अनुमति प्लेग्राउंड",
      linuxSubtitle:
        "रियल-टाइम octal और symbolic मान देखने के लिए अनुमतियाँ बदलें।",
      linuxDisplayOnly: "केवल सिम्युलेटर — कोई भी शेल कमांड नहीं चलाया जाता।",
      linuxScopeHeader: "दायरा",
      linuxOctalLabel: "Octal मान",
      linuxSymbolicLabel: "Symbolic",
      linuxPreviewLabel: "सुरक्षित कमांड प्रीव्यू",
      linuxPresetsLabel: "प्रीसेट",
      linuxWarning777:
        "सावधानी: 777 सिस्टम के हर उपयोगकर्ता को पढ़ना, लिखना और चलाना दे देता है।",
      linuxWarningSecretGroup:
        "नोट: 640 ग्रुप को पढ़ने देता है। गोपनीय फ़ाइलों (API कुंजी) के लिए 600 बेहतर है जब तक ग्रुप रीड ज़रूरी न हो।",
      linuxSafeNote:
        "न्यूनतम अधिकार जाँच: डायरेक्टरी में एंट्री जोड़ने/हटाने के लिए write (w) के साथ execute (x) भी ज़रूरी होता है।",
      pythonTitle: "इंटरैक्टिव Python इनपुट वैलिडेशन सिम्युलेटर",
      pythonSubtitle:
        "यह देखने के लिए पूर्व-निर्धारित इनपुट चुनें कि स्पष्ट पार्सिंग और रेंज जाँच कैसे काम करती है।",
      pythonBadge: "सुरक्षित सिम्युलेटर — कोई कोड नहीं चलता",
      phishTitle: "फ़िशिंग URL जाँच लैब",
      phishSubtitle:
        "हर काल्पनिक नॉन-क्लिकेबल URL की जाँच करें और बताएं कि वह सुरक्षित है या संदिग्ध।",
      phishBadge: "काल्पनिक डोमेन • क्लिक करने योग्य नहीं",
      phishSafeBtn: "सुरक्षित",
      phishPhishBtn: "संदिग्ध / फ़िशिंग",
      phishDomainLabel: "असली डोमेन:",
      phishCorrectMsg: "बिल्कुल सही!",
      phishWrongMsg: "डोमेन को ध्यान से देखें:",
    },
  },
  te: {
    dashboardTab: "డ్యాష్‌బోర్డ్",
    studioTab: "స్టడీ స్టూడియో",
    aiTranslatedBadge: "ధృవీకరించబడింది",
    customUnverifiedBadge: "కస్టమ్ / ధృవీకరించని రూబ్రిక్",
    customExcludedNote:
      "కస్టమ్ స్టడీ స్టూడియో పాఠాలు విడిగా ట్రాక్ చేయబడతాయి మరియు ధృవీకరించబడిన అంతర్నిర్మిత నైపుణ్య గణనలో చేర్చబడవు.",
    moreLanguagesLabel: "మొత్తం 11 భాషలు",
    dashboard: {
      heroTitle: "మీ స్వంత భాషలో కీలక టెక్నికల్ నైపుణ్యాలను నేర్చుకోండి.",
      heroSubtitle:
        "మైక్రో-పాఠం చదవండి, ఇంటరాక్టివ్ ల్యాబ్‌లో సాధన చేయండి, 11 భాషల్లో ఏదైనా భాషలో నేర్చుకోండి మరియు 5-ప్రశ్నల క్విజ్‌తో నైపుణ్యాన్ని నిర్ధారించుకోండి.",
      statsLessons: "అంతర్నిర్మిత నైపుణ్యాలు",
      statsStarted: "కొనసాగుతున్నవి",
      statsMastered: "ధృవీకరించబడినవి",
      startLesson: "ప్రారంభించండి",
      continueLesson: "నేర్చుకోవడం కొనసాగించండి",
      notStarted: "ఇంకా ప్రారంభించలేదు",
      scorePrefix: "చివరి స్కోర్:",
      bands: {
        relearn: "రివ్యూ అవసరం",
        consolidate: "బలపడుతోంది",
        mastered: "నైపుణ్యం",
      },
    },
    lessonVoice: {
      listenBtn: "పాఠం వినండి",
      explainVoiceBtn: "వాయిస్‌తో వివరించండి",
      demoTtsNote:
        "TTS డెమో మోడ్‌లో తనిఖీ చేయబడింది (500-అక్షరాల పరిమితి). లైవ్ ఆడియో API యాక్టివేషన్ తర్వాత వస్తుంది.",
    },
    voice: {
      consentText:
        "లైవ్ వాయిస్ ఆన్‌లో ఉన్నప్పుడు రికార్డ్ చేసిన ఆడియోను Sarvam AI కు పంపడానికి నేను అంగీకరిస్తున్నాను (గరిష్టంగా 30 సెకన్లు; SkillSathi సేవ్ చేయదు).",
      recordBtn: "వాయిస్‌తో వివరించండి (గరిష్టం 30s)",
      processingBtn: "ప్రాసెస్ చేస్తోంది...",
      stopBtn: "ఆపి ట్రాన్స్‌క్రైబ్ చేయండి",
      cancelBtn: "రద్దు చేయండి",
      cancelledMsg: "రికార్డింగ్ రద్దు చేయబడింది.",
      micDeniedMsg:
        "మైక్రోఫోన్ అనుమతి నిరాకరించబడింది లేదా అందుబాటులో లేదు. దయచేసి క్రింద టైప్ చేయండి.",
      liveBadge: "లైవ్ Sarvam AI",
    },
    masteryBreakdown: {
      skillOverview: "నైపుణ్య పురోగతి వివరాలు",
      demoDerived: "డెమో ఆధారితం",
      liveEvaluated: "లైవ్ Sarvam AI",
      notStarted: "ప్రారంభించలేదు",
    },
    playgrounds: {
      linuxTitle: "ఇంటరాక్టివ్ Linux అనుమతుల ప్లేగ్రౌండ్",
      linuxSubtitle:
        "రియల్-టైమ్ octal మరియు symbolic విలువలను చూడటానికి అనుమతులను మార్చండి.",
      linuxDisplayOnly: "కేవలం సిమ్యులేటర్ — ఏ షెల్ కమాండ్ అమలు కాదు.",
      linuxScopeHeader: "పరిధి",
      linuxOctalLabel: "Octal విలువ",
      linuxSymbolicLabel: "Symbolic",
      linuxPreviewLabel: "సురక్షిత కమాండ్ ప్రివ్యూ",
      linuxPresetsLabel: "ప్రీసెట్స్",
      linuxWarning777:
        "హెచ్చరిక: 777 సిస్టమ్‌లోని ప్రతి ఒక్కరికీ read, write, execute ఇస్తుంది.",
      linuxWarningSecretGroup:
        "గమనిక: 640 group కు చదివే అనుమతి ఇస్తుంది. రహస్య ఫైళ్లకు తప్పనిసరి అయితే తప్ప 600 వాడండి.",
      linuxSafeNote:
        "డైరెక్టరీలో ఫైళ్లు సృష్టించడానికి/తొలగించడానికి write (w) తో పాటు execute (x) కూడా అవసరం.",
      pythonTitle: "ఇంటరాక్టివ్ Python ఇన్‌పుట్ వాలిడేషన్ సిమ్యులేటర్",
      pythonSubtitle:
        "స్పష్టమైన పార్సింగ్ మరియు రేంజ్ తనిఖీలు ఎలా పనిచేస్తాయో చూడటానికి ఒక ఉదాహరణ ఎంచుకోండి.",
      pythonBadge: "సురక్షిత సిమ్యులేటర్ — కోడ్ అమలు కాదు",
      phishTitle: "ఫిషింగ్ URL తనిఖీ ల్యాబ్",
      phishSubtitle:
        "ప్రతి కల్పిత నాన్-క్లిక్కబుల్ URL ను పరిశీలించి అది సురక్షితమా లేక అనుమానాస్పదమా ఎంచుకోండి.",
      phishBadge: "కల్పిత డొమైన్లు • క్లిక్ చేయలేనివి",
      phishSafeBtn: "సురక్షితం",
      phishPhishBtn: "అనుమానాస్పదం / ఫిషింగ్",
      phishDomainLabel: "అసలు డొమైన్:",
      phishCorrectMsg: "సరిగ్గా చెప్పారు!",
      phishWrongMsg: "డొమైన్‌ను జాగ్రత్తగా చూడండి:",
    },
  },
};

type TranslatedPackChrome = {
  appTagline: string;
  languageLabel: string;
  lessonsHeading: string;
  dashboardTab: string;
  studioTab: string;
  aiTranslatedBadge: string;
  steps: { learn: string; teachBack: string; quiz: string; progress: string };
  heroTitle: string;
  heroSubtitle: string;
  statsLessons: string;
  statsStarted: string;
  statsMastered: string;
  startLesson: string;
  continueLesson: string;
  notStarted: string;
  nextToTeachBack: string;
  nextToQuiz: string;
  submitQuiz: string;
  viewProgress: string;
  practicalExamples: string;
  commonMistakes: string;
  fixLabel: string;
  teachBackHeading: string;
  submitTeachBack: string;
  rubricHeading: string;
  quizHeading: string;
  progressHeading: string;
  resetButton: string;
  listenBtn: string;
  explainVoiceBtn: string;
  statusCorrect: string;
  statusIncorrect: string;
  statusMissing: string;
  statusUnknown: string;
};

const TRANSLATED_CHROME: Record<Exclude<PlatformLanguage, Language>, TranslatedPackChrome> = {
  ta: {
    appTagline: "பன்மொழி தொழில்நுட்ப கற்றல் பயிற்சியாளர்",
    languageLabel: "மொழி",
    lessonsHeading: "பாடங்கள்",
    dashboardTab: "மேலோட்டம்",
    studioTab: "ஸ்டடி ஸ்டுடியோ",
    aiTranslatedBadge: "Sarvam Translate மூலம் AI மொழிபெயர்ப்பு",
    steps: { learn: "1. பாடம்", teachBack: "2. விளக்கம்", quiz: "3. வினாடி-வினா", progress: "4. தேர்ச்சி" },
    heroTitle: "உங்கள் மொழியில் முக்கிய தொழில்நுட்பத் திறன்களைக் கற்றுக்கொள்ளுங்கள்.",
    heroSubtitle: "சுருக்கமான பாடத்தைப் படியுங்கள், பயிற்சி ஆய்வகத்தில் பழகுங்கள், 5-கேள்வி வினாடி-வினாவுடன் தேர்ச்சியை உறுதிப்படுத்துங்கள்.",
    statsLessons: "பாடங்கள்",
    statsStarted: "நடைபெறுபவை",
    statsMastered: "தேர்ச்சி பெற்றவை",
    startLesson: "தொடங்கு",
    continueLesson: "தொடர்ந்து கற்கவும்",
    notStarted: "இன்னும் தொடங்கவில்லை",
    nextToTeachBack: "விளக்கத்திற்குச் செல்லவும் →",
    nextToQuiz: "5-கேள்வி வினாடி-வினாவுக்குச் செல்லவும் →",
    submitQuiz: "வினாடி-வினாவை மதிப்பிடு",
    viewProgress: "தேர்ச்சி மற்றும் அட்டவணையைக் காண்க →",
    practicalExamples: "நடைமுறை எடுத்துக்காட்டுகள்",
    commonMistakes: "பொதுவான தவறுகள்",
    fixLabel: "சிறந்த முறை:",
    teachBackHeading: "உங்கள் சொந்த வார்த்தைகளில் விளக்குங்கள்",
    submitTeachBack: "பதிலைச் சரிபார்க்கவும் (டெமோ)",
    rubricHeading: "3-பகுதி மதிப்பீட்டு அளவுகோல்",
    quizHeading: "5-கேள்வி தேர்ச்சி சோதனை",
    progressHeading: "தேர்ச்சி & மீள்பார்வை அட்டவணை",
    resetButton: "உள்ளூர் முன்னேற்றத்தை மீட்டமை",
    listenBtn: "பாடத்தைக் கேளுங்கள்",
    explainVoiceBtn: "குரலில் விளக்குங்கள்",
    statusCorrect: "சரி",
    statusIncorrect: "தவறு",
    statusMissing: "பதில் இல்லை",
    statusUnknown: "தவறான தேர்வு",
  },
  kn: {
    appTagline: "ಬಹುಭಾಷಾ ತಾಂತ್ರಿಕ ಕಲಿಕಾ ತರಬೇತುದಾರ",
    languageLabel: "ಭಾಷೆ",
    lessonsHeading: "ಪಾಠಗಳು",
    dashboardTab: "ಸಾರಾಂಶ",
    studioTab: "ಸ್ಟಡಿ ಸ್ಟುಡಿಯೋ",
    aiTranslatedBadge: "Sarvam Translate ಮೂಲಕ AI ಅನುವಾದ",
    steps: { learn: "1. ಪಾಠ", teachBack: "2. ವಿವರಣೆ", quiz: "3. ಕ್ವಿಜ್", progress: "4. ಪರಿಣತಿ" },
    heroTitle: "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮುಖ್ಯ ತಾಂತ್ರಿಕ ಕೌಶಲ್ಯಗಳನ್ನು ಕಲಿಯಿರಿ.",
    heroSubtitle: "ಸಂಕ್ಷಿಪ್ತ ಪಾಠವನ್ನು ಓದಿ, ಪ್ರಯೋಗಾಲಯದಲ್ಲಿ ಅಭ್ಯಾಸ ಮಾಡಿ ಮತ್ತು 5-ಪ್ರಶ್ನೆಗಳ ಕ್ವಿಜ್‌ನೊಂದಿಗೆ ನಿಮ್ಮ ಪರಿಣತಿಯನ್ನು ಖಚಿತಪಡಿಸಿ.",
    statsLessons: "ಪಾಠಗಳು",
    statsStarted: "ಪ್ರಗತಿಯಲ್ಲಿವೆ",
    statsMastered: "ಪರಿಣತಿ ಪಡೆದವು",
    startLesson: "ಪ್ರಾರಂಭಿಸಿ",
    continueLesson: "ಕಲಿಕೆ ಮುಂದುವರಿಸಿ",
    notStarted: "ಇನ್ನೂ ಪ್ರಾರಂಭವಾಗಿಲ್ಲ",
    nextToTeachBack: "ವಿವರಣೆಗೆ ಮುಂದುವರಿಯಿರಿ →",
    nextToQuiz: "5-ಪ್ರಶ್ನೆಗಳ ಕ್ವಿಜ್‌ಗೆ ಮುಂದುವರಿಯಿರಿ →",
    submitQuiz: "ಕ್ವಿಜ್ ಮೌಲ್ಯಮಾಪನ",
    viewProgress: "ಪರಿಣತಿ & ವೇಳಾಪಟ್ಟಿ ನೋಡಿ →",
    practicalExamples: "ಪ್ರಾಯೋಗಿಕ ಉದಾಹರಣೆಗಳು",
    commonMistakes: "ಸಾಮಾನ್ಯ ತಪ್ಪುಗಳು",
    fixLabel: "ಉತ್ತಮ ವಿಧಾನ:",
    teachBackHeading: "ನಿಮ್ಮ ಸ್ವಂತ ಮಾತುಗಳಲ್ಲಿ ವಿವರಿಸಿ",
    submitTeachBack: "ನನ್ನ ವಿವರಣೆಯನ್ನು ಪರಿಶೀಲಿಸಿ (ಡೆಮೊ)",
    rubricHeading: "3-ಭಾಗಗಳ ಮೌಲ್ಯಮಾಪನ ಮಾನದಂಡ",
    quizHeading: "5-ಪ್ರಶ್ನೆಗಳ ಪರಿಣತಿ ಪರೀಕ್ಷೆ",
    progressHeading: "ಪರಿಣತಿ & ಪುನರಾವರ್ತನೆ ವೇಳಾಪಟ್ಟಿ",
    resetButton: "ಸ್ಥಳೀಯ ಪ್ರಗತಿ ಮರುಹೊಂದಿಸಿ",
    listenBtn: "ಪಾಠ ಕೇಳಿ",
    explainVoiceBtn: "ಧ್ವನಿಯಲ್ಲಿ ವಿವರಿಸಿ",
    statusCorrect: "ಸರಿ",
    statusIncorrect: "ತಪ್ಪು",
    statusMissing: "ಉತ್ತರಿಸಿಲ್ಲ",
    statusUnknown: "ಅಮಾನ್ಯ ಆಯ್ಕೆ",
  },
  ml: {
    appTagline: "ബഹുഭാഷാ സാങ്കേതിക പഠന പരിശീലകൻ",
    languageLabel: "ഭാഷ",
    lessonsHeading: "പാഠങ്ങൾ",
    dashboardTab: "അവലോകനം",
    studioTab: "സ്റ്റഡി സ്റ്റുഡിയോ",
    aiTranslatedBadge: "Sarvam Translate വഴിയുള്ള AI വിവർത്തനം",
    steps: { learn: "1. പാഠം", teachBack: "2. വിശദീകരണം", quiz: "3. ക്വിസ്", progress: "4. പ്രാവീണ്യം" },
    heroTitle: "നിങ്ങളുടെ ഭാഷയിൽ പ്രധാന സാങ്കേതിക നൈപുണ്യങ്ങൾ പഠിക്കൂ.",
    heroSubtitle: "ലഘു പാഠം വായിക്കുക, ലാബിൽ പരിശീലിക്കുക, 5-ചോദ്യ ക്വിസ് ഉപയോഗിച്ച് പ്രാവീണ്യം ഉറപ്പാക്കുക.",
    statsLessons: "പാഠങ്ങൾ",
    statsStarted: "പുരോഗതിയിൽ",
    statsMastered: "പ്രാവീണ്യം നേടിയവ",
    startLesson: "ആരംഭിക്കുക",
    continueLesson: "പഠനം തുടരുക",
    notStarted: "ഇതുവരെ ആരംഭിച്ചിട്ടില്ല",
    nextToTeachBack: "വിശദീകരണത്തിലേക്ക് →",
    nextToQuiz: "5-ചോദ്യ ക്വിസിലേക്ക് →",
    submitQuiz: "ക്വിസ് പരിശോധിക്കുക",
    viewProgress: "പ്രാവീണ്യവും ഷെഡ്യൂളും കാണുക →",
    practicalExamples: "പ്രായോഗിക ഉദാഹരണങ്ങൾ",
    commonMistakes: "സാധാരണ തെറ്റുകൾ",
    fixLabel: "മികച്ച രീതി:",
    teachBackHeading: "നിങ്ങളുടെ സ്വന്തം വാക്കുകളിൽ വിശദീകരിക്കുക",
    submitTeachBack: "വിശദീകരണം പരിശോധിക്കുക (ഡെമോ)",
    rubricHeading: "3-ഭാഗ മൂല്യനിർണ്ണയ റൂബ്രിക്",
    quizHeading: "5-ചോദ്യ പ്രാവീണ്യ പരിശോധന",
    progressHeading: "പ്രാവീണ്യവും റിവ്യൂ ഷെഡ്യൂളും",
    resetButton: "പ്രോഗ്രസ് റീസെറ്റ് ചെയ്യുക",
    listenBtn: "പാഠം കേൾക്കുക",
    explainVoiceBtn: "ശബ്ദത്തിൽ വിശദീകരിക്കുക",
    statusCorrect: "ശരി",
    statusIncorrect: "തെറ്റ്",
    statusMissing: "ഉത്തരമില്ല",
    statusUnknown: "അസാധുവായ തിരഞ്ഞെടുപ്പ്",
  },
  mr: {
    appTagline: "बहुभाषिक तांत्रिक शिक्षण प्रशिक्षक",
    languageLabel: "भाषा",
    lessonsHeading: "धडे",
    dashboardTab: "आढावा",
    studioTab: "स्टडी स्टुडिओ",
    aiTranslatedBadge: "Sarvam Translate द्वारे AI भाषांतर",
    steps: { learn: "1. धडा", teachBack: "2. स्पष्टीकरण", quiz: "3. क्विझ", progress: "4. प्रावीण्य" },
    heroTitle: "तुमच्या भाषेत मुख्य तांत्रिक कौशल्ये शिका.",
    heroSubtitle: "संक्षिप्त धडा वाचा, इंटरॅक्टिव्ह लॅबमध्ये सराव करा आणि 5-प्रश्नांच्या क्विझने कौशल्य पक्के करा.",
    statsLessons: "धडे",
    statsStarted: "सुरू असलेले",
    statsMastered: "प्रावीण्य मिळवलेले",
    startLesson: "सुरू करा",
    continueLesson: "शिकणे सुरू ठेवा",
    notStarted: "अजून सुरू केलेले नाही",
    nextToTeachBack: "स्पष्टीकरणाकडे जा →",
    nextToQuiz: "5-प्रश्नांच्या क्विझकडे जा →",
    submitQuiz: "क्विझ तपासा",
    viewProgress: "प्रावीण्य आणि वेळापत्रक पहा →",
    practicalExamples: "व्यावहारिक उदाहरणे",
    commonMistakes: "सामान्य चुका",
    fixLabel: "योग्य पद्धत:",
    teachBackHeading: "तुमच्या स्वतःच्या शब्दांत समजावून सांगा",
    submitTeachBack: "उत्तर तपासा (डेमो)",
    rubricHeading: "3-भागांचे मूल्यमापन रूब्रिक",
    quizHeading: "5-प्रश्नांची प्रावीण्य चाचणी",
    progressHeading: "प्रावीण्य आणि पुनरावृत्ती वेळापत्रक",
    resetButton: "स्थानिक प्रगती रीसेट करा",
    listenBtn: "धडा ऐका",
    explainVoiceBtn: "आवाजाने समजावा",
    statusCorrect: "बरोबर",
    statusIncorrect: "चूक",
    statusMissing: "उत्तर नाही",
    statusUnknown: "अवैध पर्याय",
  },
  bn: {
    appTagline: "বহুভাষিক প্রযুক্তিগত শিক্ষা প্রশিক্ষক",
    languageLabel: "ভাষা",
    lessonsHeading: "পাঠসমূহ",
    dashboardTab: "সারসংক্ষেপ",
    studioTab: "স্টাডি স্টুডিও",
    aiTranslatedBadge: "Sarvam Translate দ্বারা AI অনুবাদ",
    steps: { learn: "1. পাঠ", teachBack: "2. ব্যাখ্যা", quiz: "3. কুইজ", progress: "4. দক্ষতা" },
    heroTitle: "আপনার নিজের ভাষায় মূল প্রযুক্তিগত দক্ষতা শিখুন।",
    heroSubtitle: "সংক্ষিপ্ত পাঠ পড়ুন, ল্যাবে অনুশীলন করুন এবং ৫-প্রশ্নের কুইজ দিয়ে দক্ষতা নিশ্চিত করুন।",
    statsLessons: "পাঠসমূহ",
    statsStarted: "চলমান",
    statsMastered: "আয়ত্ত",
    startLesson: "শুরু করুন",
    continueLesson: "শেখা চালিয়ে যান",
    notStarted: "এখনও শুরু হয়নি",
    nextToTeachBack: "ব্যাখ্যায় যান →",
    nextToQuiz: "৫-প্রশ্নের কুইজে যান →",
    submitQuiz: "কুইজ মূল্যায়ন",
    viewProgress: "দক্ষতা ও সময়সূচি দেখুন →",
    practicalExamples: "ব্যবহারিক উদাহরণ",
    commonMistakes: "সাধারণ ভুল",
    fixLabel: "সঠিক পদ্ধতি:",
    teachBackHeading: "আপনার নিজের ভাষায় ব্যাখ্যা করুন",
    submitTeachBack: "ব্যাখ্যা যাচাই করুন (ডেমো)",
    rubricHeading: "৩-অংশের মূল্যায়ন রুব্রিক",
    quizHeading: "৫-প্রশ্নের দক্ষতা পরীক্ষা",
    progressHeading: "দক্ষতা ও রিভিশন সময়সূচি",
    resetButton: "স্থানীয় অগ্রগতি রিসেট করুন",
    listenBtn: "পাঠ শুনুন",
    explainVoiceBtn: "কণ্ঠে ব্যাখ্যা করুন",
    statusCorrect: "সঠিক",
    statusIncorrect: "ভুল",
    statusMissing: "উত্তর দেওয়া হয়নি",
    statusUnknown: "অবৈধ বিকল্প",
  },
  gu: {
    appTagline: "બહુભાષી તકનીકી શિક્ષણ કોચ",
    languageLabel: "ભાષા",
    lessonsHeading: "પાઠો",
    dashboardTab: "ઝાંખી",
    studioTab: "સ્ટડી સ્ટુડિયો",
    aiTranslatedBadge: "Sarvam Translate દ્વારા AI અનુવાદ",
    steps: { learn: "1. પાઠ", teachBack: "2. સમજૂતી", quiz: "3. ક્વિઝ", progress: "4. નિપુણતા" },
    heroTitle: "તમારી ભાષામાં મુખ્ય તકનીકી કૌશલ્યો શીખો.",
    heroSubtitle: "ટૂંકો પાઠ વાંચો, લેબમાં પ્રેક્ટિસ કરો અને 5-પ્રશ્નોની ક્વિઝથી નિપુણતા પાક્કી કરો.",
    statsLessons: "પાઠો",
    statsStarted: "ચાલુ",
    statsMastered: "નિપુણ",
    startLesson: "શરૂ કરો",
    continueLesson: "શીખવાનું ચાલુ રાખો",
    notStarted: "હજી શરૂ નથી થયું",
    nextToTeachBack: "સમજૂતી પર જાઓ →",
    nextToQuiz: "5-પ્રશ્નોની ક્વિઝ પર જાઓ →",
    submitQuiz: "ક્વિઝ તપાસો",
    viewProgress: "નિપુણતા અને શેડ્યૂલ જુઓ →",
    practicalExamples: "વ્યવહારુ ઉદાહરણો",
    commonMistakes: "સામાન્ય ભૂલો",
    fixLabel: "યોગ્ય રીત:",
    teachBackHeading: "તમારા પોતાના શબ્દોમાં સમજાવો",
    submitTeachBack: "જવાબ તપાસો (ડેમો)",
    rubricHeading: "3-ભાગ મૂલ્યાંકન રૂબ્રિક",
    quizHeading: "5-પ્રશ્નોની નિપુણતા કસોટી",
    progressHeading: "નિપુણતા અને રિવિઝન શેડ્યૂલ",
    resetButton: "લોકલ પ્રગતિ રીસેટ કરો",
    listenBtn: "પાઠ સાંભળો",
    explainVoiceBtn: "અવાજથી સમજાવો",
    statusCorrect: "સાચું",
    statusIncorrect: "ખોટું",
    statusMissing: "જવાબ આપ્યો નથી",
    statusUnknown: "અમાન્ય વિકલ્પ",
  },
  pa: {
    appTagline: "ਬਹੁਭਾਸ਼ਾਈ ਤਕਨੀਕੀ ਸਿਖਲਾਈ ਕੋਚ",
    languageLabel: "ਭਾਸ਼ਾ",
    lessonsHeading: "ਪਾਠ",
    dashboardTab: "ਸਾਰ",
    studioTab: "ਸਟੱਡੀ ਸਟੂਡੀਓ",
    aiTranslatedBadge: "Sarvam Translate ਰਾਹੀਂ AI ਅਨੁਵਾਦ",
    steps: { learn: "1. ਪਾਠ", teachBack: "2. ਵਿਆਖਿਆ", quiz: "3. ਕੁਇਜ਼", progress: "4. ਮਹਾਰਤ" },
    heroTitle: "ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਮੁੱਖ ਤਕਨੀਕੀ ਹੁਨਰ ਸਿੱਖੋ।",
    heroSubtitle: "ਛੋਟਾ ਪਾਠ ਪੜ੍ਹੋ, ਲੈਬ ਵਿੱਚ ਅਭਿਆਸ ਕਰੋ ਅਤੇ 5-ਸਵਾਲਾਂ ਦੇ ਕੁਇਜ਼ ਨਾਲ ਮਹਾਰਤ ਪੱਕੀ ਕਰੋ।",
    statsLessons: "ਪਾਠ",
    statsStarted: "ਜਾਰੀ",
    statsMastered: "ਮਹਾਰਤ ਪ੍ਰਾਪਤ",
    startLesson: "ਸ਼ੁਰੂ ਕਰੋ",
    continueLesson: "ਸਿੱਖਣਾ ਜਾਰੀ ਰੱਖੋ",
    notStarted: "ਅਜੇ ਸ਼ੁਰੂ ਨਹੀਂ ਹੋਇਆ",
    nextToTeachBack: "ਵਿਆਖਿਆ 'ਤੇ ਜਾਓ →",
    nextToQuiz: "5-ਸਵਾਲਾਂ ਦੇ ਕੁਇਜ਼ 'ਤੇ ਜਾਓ →",
    submitQuiz: "ਕੁਇਜ਼ ਜਾਂਚੋ",
    viewProgress: "ਮਹਾਰਤ ਅਤੇ ਸ਼ੈਡਿਊਲ ਵੇਖੋ →",
    practicalExamples: "ਵਿਵਹਾਰਕ ਉਦਾਹਰਨਾਂ",
    commonMistakes: "ਆਮ ਗਲਤੀਆਂ",
    fixLabel: "ਬਿਹਤਰ ਤਰੀਕਾ:",
    teachBackHeading: "ਆਪਣੇ ਸ਼ਬਦਾਂ ਵਿੱਚ ਸਮਝਾਓ",
    submitTeachBack: "ਜਵਾਬ ਜਾਂਚੋ (ਡੈਮੋ)",
    rubricHeading: "3-ਭਾਗ ਮੁਲਾਂਕਣ ਰੂਬਰਿਕ",
    quizHeading: "5-ਸਵਾਲਾਂ ਦੀ ਮਹਾਰਤ ਜਾਂਚ",
    progressHeading: "ਮਹਾਰਤ ਅਤੇ ਰਿਵੀਜ਼ਨ ਸ਼ੈਡਿਊਲ",
    resetButton: "ਲੋਕਲ ਪ੍ਰਗਤੀ ਰੀਸੈਟ ਕਰੋ",
    listenBtn: "ਪਾਠ ਸੁਣੋ",
    explainVoiceBtn: "ਆਵਾਜ਼ ਨਾਲ ਸਮਝਾਓ",
    statusCorrect: "ਸਹੀ",
    statusIncorrect: "ਗਲਤ",
    statusMissing: "ਜਵਾਬ ਨਹੀਂ ਦਿੱਤਾ",
    statusUnknown: "ਗਲਤ ਚੋਣ",
  },
  or: {
    appTagline: "ବହୁଭାଷୀ ବୈଷୟିକ ଶିକ୍ଷା ପ୍ରଶିକ୍ଷକ",
    languageLabel: "ଭାଷା",
    lessonsHeading: "ପାଠଗୁଡ଼ିକ",
    dashboardTab: "ସାରାଂଶ",
    studioTab: "ଷ୍ଟଡି ଷ୍ଟୁଡିଓ",
    aiTranslatedBadge: "Sarvam Translate ଦ୍ୱାରା AI ଅନୁବାଦ",
    steps: { learn: "1. ପାଠ", teachBack: "2. ବ୍ୟାଖ୍ୟା", quiz: "3. କ୍ୱିଜ୍", progress: "4. ଦକ୍ଷତା" },
    heroTitle: "ଆପଣଙ୍କ ନିଜ ଭାଷାରେ ମୁଖ୍ୟ ବୈଷୟିକ ଦକ୍ଷତା ଶିଖନ୍ତୁ।",
    heroSubtitle: "ସଂକ୍ଷିପ୍ତ ପାଠ ପଢ଼ନ୍ତୁ, ଲ୍ୟାବରେ ଅଭ୍ୟାସ କରନ୍ତୁ ଏବଂ ୫-ପ୍ରଶ୍ନର କ୍ୱିଜ୍ ସହିତ ଦକ୍ଷତା ନିଶ୍ଚିତ କରନ୍ତୁ।",
    statsLessons: "ପାଠଗୁଡ଼ିକ",
    statsStarted: "ଚାଲିଛି",
    statsMastered: "ଦକ୍ଷ",
    startLesson: "ଆରମ୍ଭ କରନ୍ତୁ",
    continueLesson: "ଶିଖିବା ଜାରି ରଖନ୍ତୁ",
    notStarted: "ଏପର୍ଯ୍ୟନ୍ତ ଆରମ୍ଭ ହୋଇନାହିଁ",
    nextToTeachBack: "ବ୍ୟାଖ୍ୟାକୁ ଯାଆନ୍ତୁ →",
    nextToQuiz: "୫-ପ୍ରଶ୍ନର କ୍ୱିଜ୍‌କୁ ଯାଆନ୍ତୁ →",
    submitQuiz: "କ୍ୱିଜ୍ ମୂଲ୍ୟାୟନ",
    viewProgress: "ଦକ୍ଷତା ଓ ସୂଚୀ ଦେଖନ୍ତୁ →",
    practicalExamples: "ବ୍ୟାବହାରିକ ଉଦାହରଣ",
    commonMistakes: "ସାଧାରଣ ଭୁଲ",
    fixLabel: "ଉତ୍ତମ ଉପାୟ:",
    teachBackHeading: "ଆପଣଙ୍କ ନିଜ ଶବ୍ଦରେ ବୁଝାନ୍ତୁ",
    submitTeachBack: "ଉତ୍ତର ଯାଞ୍ଚ କରନ୍ତୁ (ଡେମୋ)",
    rubricHeading: "୩-ଭାଗ ମୂଲ୍ୟାୟନ ରୁବ୍ରିକ୍",
    quizHeading: "୫-ପ୍ରଶ୍ନର ଦକ୍ଷତା ପରୀକ୍ଷା",
    progressHeading: "ଦକ୍ଷତା ଓ ରିଭିଜନ୍ ସୂଚୀ",
    resetButton: "ସ୍ଥାନୀୟ ପ୍ରଗତି ରିସେଟ୍ କରନ୍ତୁ",
    listenBtn: "ପାଠ ଶୁଣନ୍ତୁ",
    explainVoiceBtn: "ଆୱାଜରେ ବୁଝାନ୍ତୁ",
    statusCorrect: "ଠିକ୍",
    statusIncorrect: "ଭୁଲ୍",
    statusMissing: "ଉତ୍ତର ନାହିଁ",
    statusUnknown: "ଅବୈଧ ବିକଳ୍ପ",
  },
};

export function getPlatformUiStrings(lang: PlatformLanguage): PlatformUiStrings {
  if (lang === "en" || lang === "hi" || lang === "te") {
    return {
      ...UI_STRINGS[lang],
      ...EXTRA_CORE[lang],
    };
  }

  const base = UI_STRINGS.en;
  const extra = EXTRA_CORE.en;
  const c = TRANSLATED_CHROME[lang];
  const s = SECONDARY_UI[lang];

  return {
    ...base,
    ...extra,
    hackathonBadge: s.hackathonBadge,
    appTagline: c.appTagline,
    languageLabel: c.languageLabel,
    lessonsHeading: c.lessonsHeading,
    dashboardTab: c.dashboardTab,
    studioTab: c.studioTab,
    aiTranslatedBadge: c.aiTranslatedBadge,
    customUnverifiedBadge: s.customUnverifiedBadge,
    steps: c.steps,
    lesson: {
      ...base.lesson,
      estimatedMinutes: (mins) => `${mins} ${s.estimatedMinutesSuffix}`,
      displayOnlyNote: s.displayOnlyNote,
      practicalExamples: c.practicalExamples,
      commonMistakes: c.commonMistakes,
      fixLabel: c.fixLabel,
      nextToTeachBack: c.nextToTeachBack,
    },
    teachBack: {
      ...base.teachBack,
      heading: c.teachBackHeading,
      submitButton: c.submitTeachBack,
      demoBadge: s.demoBadge,
      scoreLabel: s.scoreLabel,
      ttsButton: s.ttsButton,
      rubricHeading: c.rubricHeading,
      nextToQuiz: c.nextToQuiz,
    },
    quiz: {
      ...base.quiz,
      heading: c.quizHeading,
      instructions: s.quizInstructions,
      submitButton: c.submitQuiz,
      scoreSummary: (correct, total) => `${correct} / ${total} ${s.correctWord}`,
      statusLabels: {
        correct: c.statusCorrect,
        incorrect: c.statusIncorrect,
        missing: c.statusMissing,
        unknown_choice: c.statusUnknown,
      },
      viewProgress: c.viewProgress,
    },
    progress: {
      ...base.progress,
      heading: c.progressHeading,
      noProgress: s.noProgress,
      bandLabel: s.bandLabel,
      bands: s.bands,
      nextReviewLabel: s.nextReviewLabel,
      immediateReview: s.immediateReview,
      lastScoreLabel: s.lastScoreLabel,
      quizScoreLabel: s.quizScoreLabel,
      resetButton: c.resetButton,
      resetConfirm: s.resetConfirm,
      defaultIntervalsNote: s.defaultIntervalsNote,
    },
    dashboard: {
      ...extra.dashboard,
      heroTitle: c.heroTitle,
      heroSubtitle: c.heroSubtitle,
      statsLessons: c.statsLessons,
      statsStarted: c.statsStarted,
      statsMastered: c.statsMastered,
      startLesson: c.startLesson,
      continueLesson: c.continueLesson,
      notStarted: c.notStarted,
      scorePrefix: s.scorePrefix,
      bands: s.bands,
    },
    lessonVoice: {
      ...extra.lessonVoice,
      listenBtn: c.listenBtn,
      explainVoiceBtn: c.explainVoiceBtn,
    },
    voice: {
      ...extra.voice,
      consentText: s.consentText,
      recordBtn: s.recordBtn,
      processingBtn: s.processingBtn,
      stopBtn: s.stopBtn,
      cancelBtn: s.cancelBtn,
      micDeniedMsg: s.micDeniedMsg,
      liveBadge: s.liveBadge,
    },
    masteryBreakdown: {
      skillOverview: s.skillOverview,
      demoDerived: s.demoDerived,
      liveEvaluated: s.liveEvaluated,
      notStarted: c.notStarted,
    },
    playgrounds: s.playgrounds,
  };
}
