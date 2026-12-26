import type { Language, ReviewBand } from "@/lib/types";

export interface UiStrings {
  appTagline: string;
  hackathonBadge: string;
  languageLabel: string;
  lessonsHeading: string;
  steps: {
    learn: string;
    teachBack: string;
    quiz: string;
    progress: string;
  };
  lesson: {
    estimatedMinutes: (mins: number) => string;
    displayOnlyNote: string;
    practicalExamples: string;
    commonMistakes: string;
    fixLabel: string;
    nextToTeachBack: string;
  };
  teachBack: {
    heading: string;
    privacyNotice: string;
    placeholder: string;
    charCount: (count: number) => string;
    submitButton: string;
    evaluating: string;
    demoBadge: string;
    rubricHeading: string;
    scoreLabel: string;
    voiceNoticeTitle: string;
    voiceNoticeBody: string;
    ttsButton: string;
    ttsDemoNote: string;
    nextToQuiz: string;
  };
  quiz: {
    heading: string;
    instructions: string;
    submitButton: string;
    resultHeading: string;
    scoreSummary: (correct: number, total: number) => string;
    statusLabels: {
      correct: string;
      incorrect: string;
      missing: string;
      unknown_choice: string;
    };
    viewProgress: string;
  };
  progress: {
    heading: string;
    noProgress: string;
    bandLabel: string;
    bands: Record<ReviewBand, string>;
    nextReviewLabel: string;
    immediateReview: string;
    stepLabel: (step: number) => string;
    lastScoreLabel: string;
    quizScoreLabel: string;
    defaultIntervalsNote: string;
    resetButton: string;
    resetConfirm: string;
  };
}

export const UI_STRINGS: Record<Language, UiStrings> = {
  en: {
    appTagline: "Multilingual Technical Learning Coach",
    hackathonBadge: "Demo Prototype • Sarvam Hackathon 2026",
    languageLabel: "Language",
    lessonsHeading: "Lessons",
    steps: {
      learn: "1. Micro-Lesson",
      teachBack: "2. Teach-Back",
      quiz: "3. Quiz",
      progress: "4. Mastery",
    },
    lesson: {
      estimatedMinutes: (mins) => `${mins} min read`,
      displayOnlyNote:
        "Display-only examples: SkillSathi never executes learner-entered shell commands.",
      practicalExamples: "Practical Examples",
      commonMistakes: "Common Mistakes",
      fixLabel: "Better approach:",
      nextToTeachBack: "Continue to Teach-Back →",
    },
    teachBack: {
      heading: "Explain in Your Own Words",
      privacyNotice:
        "Please do not enter personal data. Your typed explanation is evaluated locally in demo mode and is not stored.",
      placeholder:
        "Explain r/w/x, owner/group/others, and chmod 640 in English, Hindi, Telugu, or mixed...",
      charCount: (count) => `${count} characters`,
      submitButton: "Check My Explanation (Demo)",
      evaluating: "Checking...",
      demoBadge: "Demo Heuristic Feedback (Not Live Sarvam AI)",
      rubricHeading: "3-Part Concept Rubric",
      scoreLabel: "Demo Score",
      voiceNoticeTitle: "Voice (STT / TTS) Status",
      voiceNoticeBody:
        "Public Demo Mode: Live Sarvam voice is disabled to protect API credits. Audio files are never fabricated into transcripts — please use the typed input below.",
      ttsButton: "Listen to Summary (TTS Boundary Check)",
      ttsDemoNote:
        "TTS endpoint checked in demo mode — live Sarvam audio playback is pending API activation.",
      nextToQuiz: "Continue to 5-Question Quiz →",
    },
    quiz: {
      heading: "5-Question Mastery Check",
      instructions:
        "Deterministic grading: answer all 5 questions accurately to advance your review interval.",
      submitButton: "Grade Quiz",
      resultHeading: "Quiz Results",
      scoreSummary: (correct, total) => `${correct} / ${total} correct`,
      statusLabels: {
        correct: "Correct",
        incorrect: "Incorrect",
        missing: "Not answered",
        unknown_choice: "Unknown choice",
      },
      viewProgress: "Update Mastery & View Schedule →",
    },
    progress: {
      heading: "Mastery & Review Schedule",
      noProgress:
        "Complete a teach-back and quiz to generate your local review schedule.",
      bandLabel: "Mastery Band",
      bands: {
        relearn: "Relearn (Immediate Review)",
        consolidate: "Consolidate (1 → 3 → 7 days)",
        mastered: "Mastered (5 → 14 → 30 days)",
      },
      nextReviewLabel: "Next Scheduled Review",
      immediateReview: "Due immediately",
      stepLabel: (step) => `Interval step ${step + 1}`,
      lastScoreLabel: "Last Combined Score",
      quizScoreLabel: "Last Quiz",
      defaultIntervalsNote:
        "Note: Review intervals (0d / 1-3-7d / 5-14-30d) are proposed product defaults, not scientifically validated outcomes.",
      resetButton: "Reset Local Progress",
      resetConfirm: "Local progress cleared.",
    },
  },
  hi: {
    appTagline: "बहुभाषी तकनीकी लर्निंग कोच",
    hackathonBadge: "डेमो प्रोटोटाइप • Sarvam हैकाथॉन 2026",
    languageLabel: "भाषा",
    lessonsHeading: "पाठ",
    steps: {
      learn: "1. माइक्रो-पाठ",
      teachBack: "2. अपने शब्दों में समझाएँ",
      quiz: "3. क्विज़",
      progress: "4. प्रगति",
    },
    lesson: {
      estimatedMinutes: (mins) => `${mins} मिनट का पाठ`,
      displayOnlyNote:
        "केवल देखने के लिए उदाहरण: SkillSathi कोई भी शेल कमांड नहीं चलाता।",
      practicalExamples: "व्यावहारिक उदाहरण",
      commonMistakes: "सामान्य गलतियाँ",
      fixLabel: "सही तरीका:",
      nextToTeachBack: "टीच-बैक पर जाएँ →",
    },
    teachBack: {
      heading: "अपने शब्दों में समझाएँ",
      privacyNotice:
        "कृपया व्यक्तिगत जानकारी न लिखें। आपका उत्तर डेमो मोड में जाँचा जाता है और सेव नहीं होता।",
      placeholder:
        "हिन्दी, अंग्रेज़ी, तेलुगु या मिले-जुले शब्दों में r/w/x, u/g/o और chmod 640 समझाएँ...",
      charCount: (count) => `${count} अक्षर`,
      submitButton: "उत्तर जाँचें (डेमो)",
      evaluating: "जाँच हो रही है...",
      demoBadge: "डेमो फ़ीडबैक (लाइव Sarvam AI नहीं)",
      rubricHeading: "3-भाग मूल्यांकन रूब्रिक",
      scoreLabel: "डेमो स्कोर",
      voiceNoticeTitle: "वॉइस (STT / TTS) स्थिति",
      voiceNoticeBody:
        "इस प्रोटोटाइप में लाइव Sarvam वॉइस जुड़ा नहीं है। ऑडियो से नकली ट्रांसक्रिप्ट नहीं बनाया जाता — कृपया ऊपर टाइप करें।",
      ttsButton: "सारांश सुनें (TTS जाँच)",
      ttsDemoNote:
        "TTS एंडपॉइंट डेमो मोड में है — लाइव ऑडियो प्लेबैक API सक्रिय होने पर चलेगा।",
      nextToQuiz: "5-प्रश्न क्विज़ पर जाएँ →",
    },
    quiz: {
      heading: "5-प्रश्न दक्षता जाँच",
      instructions:
        "नियतात्मक जाँच: रिव्यू अंतराल बढ़ाने के लिए सभी 5 प्रश्नों के सही उत्तर दें।",
      submitButton: "क्विज़ जाँचें",
      resultHeading: "क्विज़ परिणाम",
      scoreSummary: (correct, total) => `${correct} / ${total} सही`,
      statusLabels: {
        correct: "सही",
        incorrect: "गलत",
        missing: "उत्तर नहीं दिया",
        unknown_choice: "अमान्य विकल्प",
      },
      viewProgress: "प्रगति और रिव्यू शेड्यूल देखें →",
    },
    progress: {
      heading: "दक्षता और रिव्यू शेड्यूल",
      noProgress:
        "रिव्यू शेड्यूल देखने के लिए टीच-बैक और क्विज़ पूरा करें।",
      bandLabel: "दक्षता स्तर",
      bands: {
        relearn: "पुनः सीखें (तुरंत रिव्यू)",
        consolidate: "मज़बूत करें (1 → 3 → 7 दिन)",
        mastered: "दक्ष (5 → 14 → 30 दिन)",
      },
      nextReviewLabel: "अगला निर्धारित रिव्यू",
      immediateReview: "तुरंत रिव्यू आवश्यक",
      stepLabel: (step) => `चरण ${step + 1}`,
      lastScoreLabel: "अंतिम स्कोर",
      quizScoreLabel: "अंतिम क्विज़",
      defaultIntervalsNote:
        "नोट: रिव्यू अंतराल (0 दिन / 1-3-7 दिन / 5-14-30 दिन) प्रस्तावित उत्पाद डिफ़ॉल्ट हैं, वैज्ञानिक रूप से प्रमाणित नहीं।",
      resetButton: "लोकल प्रगति रीसेट करें",
      resetConfirm: "लोकल प्रगति साफ़ कर दी गई।",
    },
  },
  te: {
    appTagline: "బహుభాషా టెక్నికల్ లెర్నింగ్ కోచ్",
    hackathonBadge: "డెమో ప్రోటోటైప్ • Sarvam హ్యాకథాన్ 2026",
    languageLabel: "భాష",
    lessonsHeading: "పాఠాలు",
    steps: {
      learn: "1. మైక్రో-పాఠం",
      teachBack: "2. మీ మాటల్లో వివరించండి",
      quiz: "3. క్విజ్",
      progress: "4. పురోగతి",
    },
    lesson: {
      estimatedMinutes: (mins) => `${mins} నిమిషాల పాఠం`,
      displayOnlyNote:
        "చూడటానికి మాత్రమే ఉదాహరణలు: SkillSathi ఏ షెల్ కమాండ్‌నూ అమలు చేయదు.",
      practicalExamples: "ప్రాక్టికల్ ఉదాహరణలు",
      commonMistakes: "సాధారణ తప్పులు",
      fixLabel: "సరైన పద్ధతి:",
      nextToTeachBack: "టీచ్-బ్యాక్‌కు వెళ్లండి →",
    },
    teachBack: {
      heading: "మీ స్వంత మాటల్లో వివరించండి",
      privacyNotice:
        "దయచేసి వ్యక్తిగత సమాచారం రాయకండి. మీ సమాధానం డెమో మోడ్‌లో మాత్రమే తనిఖీ చేయబడుతుంది మరియు సేవ్ చేయబడదు.",
      placeholder:
        "తెలుగు, ఇంగ్లీష్, హిందీ లేదా కలిపి r/w/x, u/g/o మరియు chmod 640 గురించి వివరించండి...",
      charCount: (count) => `${count} అక్షరాలు`,
      submitButton: "సమాధానం తనిఖీ చేయండి (డెమో)",
      evaluating: "తనిఖీ చేస్తోంది...",
      demoBadge: "డెమో ఫీడ్‌బ్యాక్ (లైవ్ Sarvam AI కాదు)",
      rubricHeading: "3-భాగాల రూబ్రిక్",
      scoreLabel: "డెమో స్కోర్",
      voiceNoticeTitle: "వాయిస్ (STT / TTS) స్థితి",
      voiceNoticeBody:
        "ఈ ప్రోటోటైప్‌లో లైవ్ Sarvam వాయిస్ కనెక్ట్ కాలేదు. ఆడియో నుండి నకిలీ ట్రాన్స్‌క్రిప్ట్ తయారు చేయబడదు — దయచేసి పైన టైప్ చేయండి.",
      ttsButton: "సారాంశం వినండి (TTS తనిఖీ)",
      ttsDemoNote:
        "TTS ఎండ్‌పాయింట్ డెమో మోడ్‌లో ఉంది — లైవ్ ఆడియో ప్లేబ్యాక్ API యాక్టివేషన్ తర్వాత అందుబాటులో ఉంటుంది.",
      nextToQuiz: "5-ప్రశ్నల క్విజ్‌కు వెళ్లండి →",
    },
    quiz: {
      heading: "5-ప్రశ్నల నైపుణ్య పరీక్ష",
      instructions:
        "నిర్దిష్ట గ్రేడింగ్: మీ రివ్యూ విరామాన్ని పెంచడానికి మొత్తం 5 ప్రశ్నలకు సరైన సమాధానం ఇవ్వండి.",
      submitButton: "క్విజ్ గ్రేడ్ చేయండి",
      resultHeading: "క్విజ్ ఫలితాలు",
      scoreSummary: (correct, total) => `${correct} / ${total} సరైనవి`,
      statusLabels: {
        correct: "సరైనది",
        incorrect: "తప్పు",
        missing: "సమాధానం ఇవ్వలేదు",
        unknown_choice: "చెల్లని ఎంపిక",
      },
      viewProgress: "పురోగతి & రివ్యూ షెడ్యూల్ చూడండి →",
    },
    progress: {
      heading: "నైపుణ్యం & రివ్యూ షెడ్యూల్",
      noProgress:
        "రివ్యూ షెడ్యూల్ చూడటానికి టీచ్-బ్యాక్ మరియు క్విజ్ పూర్తి చేయండి.",
      bandLabel: "నైపుణ్య స్థాయి",
      bands: {
        relearn: "మళ్లీ నేర్చుకోండి (తక్షణ రివ్యూ)",
        consolidate: "బలపరచండి (1 → 3 → 7 రోజులు)",
        mastered: "నైపుణ్యం (5 → 14 → 30 రోజులు)",
      },
      nextReviewLabel: "తదుపరి రివ్యూ సమయం",
      immediateReview: "వెంటనే రివ్యూ అవసరం",
      stepLabel: (step) => `దశ ${step + 1}`,
      lastScoreLabel: "చివరి స్కోర్",
      quizScoreLabel: "చివరి క్విజ్",
      defaultIntervalsNote:
        "గమనిక: రివ్యూ విరామాలు (0 రోజులు / 1-3-7 రోజులు / 5-14-30 రోజులు) ప్రతిపాదిత డిఫాల్ట్‌లు మాత్రమే, శాస్త్రీయంగా నిర్ధారించినవి కావు.",
      resetButton: "లోకల్ పురోగతిని రీసెట్ చేయండి",
      resetConfirm: "లోకల్ పురోగతి తొలగించబడింది.",
    },
  },
};
