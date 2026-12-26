import { validateAndScoreRubric } from "@/lib/rubric-scoring";
import type {
  Lesson,
  LocalizedText,
  RubricCriterionFeedback,
  TeachBackEvaluation,
} from "@/lib/types";

const CONNECTORS_OR_VERBS = [
  "is",
  "are",
  "means",
  "gives",
  "lets",
  "allows",
  "sets",
  "checks",
  "control",
  "controls",
  "follow",
  "follows",
  "protect",
  "protects",
  "restrict",
  "restricts",
  "limit",
  "limits",
  "prevent",
  "prevents",
  "use",
  "uses",
  "should",
  "never",
  "because",
  "only",
  "and",
  "for",
  "to",
  "है",
  "हैं",
  "करता",
  "देता",
  "मतलब",
  "लिए",
  "के",
  "को",
  "से",
  "అంటే",
  "ఇస్తుంది",
  "కోసం",
  "వల్ల",
  "చదవ",
  "రాయ",
  "నడప",
  "ఎందుకంటే",
  "మారుస్తుంది",
  "పెంచితే",
  "తగ్గుతుంది",
  "వివరిస్తుంది",
  "కాబట్టి",
  "అయితే",
  "ఉంటుంది",
  "vaddu",
  "hai",
  "hain",
  "karte",
  "ka",
  "ki",
  "ke",
  "kosam",
  "untayi",
  "untundi",
  "valla",
];

function detectContradiction(lessonId: string, normalized: string): LocalizedText | null {
  if (lessonId === "linux-permissions-01") {
    if (
      /640[^.!?]*others[^.!?]*(read|write|execute|full|access|all)/i.test(normalized) &&
      !/\bno\s+access\b|\bnone\b|\bnothing\b|\b0\b|नहीं|లేద/i.test(normalized)
    ) {
      return {
        en: "Check chmod 640: the final digit `0` means `others` get no access, not read/write.",
        hi: "chmod 640 की जाँच करें: अंतिम अंक `0` का अर्थ है `others` को कोई पहुँच नहीं।",
        te: "chmod 640 ను తనిఖీ చేయండి: చివరి అంకె `0` అంటే `others` కు ఎలాంటి అనుమతి లేదు.",
      };
    }
    if (
      /777[^.!?]*(safe|best|least privilege|recommended)/i.test(normalized) &&
      !/\b(never|not|avoid|don't|do not|unsafe|bad|instead)\b|नहीं|వద్దు/i.test(normalized)
    ) {
      return {
        en: "Caution: chmod 777 is unsafe and violates least privilege.",
        hi: "सावधानी: chmod 777 असुरक्षित है और न्यूनतम अधिकार का उल्लंघन करता है।",
        te: "హెచ్చరిక: chmod 777 సురక్షితం కాదు మరియు least privilege కు విరుద్ధం.",
      };
    }
    if (/directory|folder/i.test(normalized) && /only write|without x|no execute/i.test(normalized)) {
      return {
        en: "Correction: Directories require execute (x) permission alongside write (w) to enter and create/remove entries.",
        hi: "सुधार: डायरेक्टरी में प्रवेश करने और एंट्री बनाने/हटाने के लिए write (w) के साथ execute (x) भी आवश्यक है।",
        te: "సవరణ: డైరెక్టరీలో ప్రవేశించడానికి మరియు ఫైళ్లు సృష్టించడానికి write (w) తో పాటు execute (x) కూడా అవసరం.",
      };
    }
  }

  if (lessonId === "python-validation-01") {
    if (
      /eval\s*\(?\)?[^.!?]*(safe|recommended|best|use\s+eval)/i.test(normalized) &&
      !/\b(never|not|avoid|danger|mat|vaddu)\b|नहीं|వద్దు/i.test(normalized)
    ) {
      return {
        en: "Correction: eval() executes arbitrary code and is unsafe on untrusted input.",
        hi: "सुधार: eval() मनमाना कोड चलाता है और अनट्रस्टेड इनपुट पर असुरक्षित है।",
        te: "సవరణ: eval() కోడ్‌ను అమలు చేస్తుంది మరియు నమ్మదగని ఇన్‌పుట్‌పై సురక్షితం కాదు.",
      };
    }
  }

  if (lessonId === "phishing-urls-01") {
    if (
      /https[^.!?]*(guarantee|proves|always safe|never phishing)/i.test(normalized) &&
      !/not|does not|doesn't|नहीं|కాదు/i.test(normalized)
    ) {
      return {
        en: "Correction: HTTPS only encrypts traffic; phishing sites can also use HTTPS.",
        hi: "सुधार: HTTPS केवल डेटा एन्क्रिप्ट करता है; फ़िशिंग साइटें भी HTTPS उपयोग कर सकती हैं।",
        te: "సవరణ: HTTPS కేవలం ట్రాఫిక్‌ను ఎన్‌క్రిప్ట్ చేస్తుంది; ఫిషింగ్ సైట్లు కూడా HTTPS వాడతాయి.",
      };
    }
  }

  if (lessonId === "ohms-law-01") {
    if (
      /(increas\w*\s+resistance|higher\s+resistance|more\s+resistance|r\s+increases)[^.!?]*(increas\w*\s+current|more\s+current|higher\s+current|i\s+increases)/i.test(
        normalized
      ) &&
      !/not|never|decreas|reduc|halv|drop|नहीं|కాదు/i.test(normalized)
    ) {
      return {
        en: "Correction: At constant voltage, increasing resistance decreases current (I = V / R), not increases it.",
        hi: "सुधार: स्थिर वोल्टेज पर प्रतिरोध बढ़ाने से धारा घटती है (I = V / R), बढ़ती नहीं।",
        te: "సవరణ: స్థిర వోల్టేజ్ వద్ద రెసిస్టెన్స్ పెంచితే కరెంట్ తగ్గుతుంది (I = V / R), పెరగదు.",
      };
    }
    if (
      /(resistor|resistance)[^.!?]*(consum\w+|uses?\s+up|eats?\s+up|destroys?)[^.!?]*current/i.test(
        normalized
      ) &&
      !/not|never|doesn't|does not|conserved|energy|नहीं|కాదు/i.test(normalized)
    ) {
      return {
        en: "Correction: A resistor does not consume current; series current is conserved while energy is dissipated as heat (P = I²R).",
        hi: "सुधार: प्रतिरोध धारा खर्च नहीं करता; श्रेणी धारा संरक्षित रहती है और ऊर्जा ऊष्मा के रूप में क्षय होती है।",
        te: "సవరణ: రెసిస్టర్ కరెంట్‌ను వినియోగించదు; సిరీస్ కరెంట్ సంరక్షించబడుతుంది, శక్తి మాత్రమే వేడిగా మారుతుంది.",
      };
    }
    if (
      (/(voltage|volt)[^.!?]*(same as|interchangeable with|equal to)[^.!?]*current/i.test(normalized) ||
        /voltage\s+and\s+current\s+are\s+(the\s+same|interchangeable|equal)/i.test(normalized)) &&
      !/not|distinct|different|नहीं|కాదు/i.test(normalized)
    ) {
      return {
        en: "Correction: Voltage (potential difference, V) and Current (charge flow, A) are distinct physical quantities.",
        hi: "सुधार: वोल्टेज (विभवांतर, V) और धारा (आवेश प्रवाह, A) अलग-अलग भौतिक राशियाँ हैं।",
        te: "సవరణ: వోల్టేజ్ (పొటెన్షియల్ తేడా, V) మరియు కరెంట్ (ఆవేశ ప్రవాహం, A) వేర్వేరు భౌతిక రాశులు.",
      };
    }
  }

  return null;
}

function looksLikeKeywordStuffing(normalized: string): boolean {
  const words = normalized.split(/[\s,;:|.!?]+/).filter(Boolean);
  if (words.length < 4) return true;
  const hasExplanatoryConnector = CONNECTORS_OR_VERBS.some((c) => {
    if (/^[a-z]+$/i.test(c)) {
      return words.includes(c);
    }
    return normalized.includes(c);
  });
  return !hasExplanatoryConnector;
}

/**
 * Clearly labelled demonstration-only teach-back evaluator.
 * Evaluates conceptual rubric coverage without penalizing concise correct answers
 * or multilingual code-mixing, while guarding against keyword stuffing and contradictions.
 */
export function evaluateTeachBackDemo(
  lesson: Lesson,
  explanation: string
): TeachBackEvaluation {
  const normalized = explanation.trim().toLowerCase();
  const contradiction = detectContradiction(lesson.id, normalized);
  const stuffed = looksLikeKeywordStuffing(normalized);

  const rubricResults: RubricCriterionFeedback[] = lesson.rubric.map((item) => {
    // Ignore bare single-character numeric stems unless length > 1 to avoid accidental digit hits
    const meaningfulStems = item.conceptStems.filter(
      (s) => s.length > 1 || s === "@" || s === "/"
    );
    const matchedStems = meaningfulStems.filter((stem) =>
      normalized.includes(stem.toLowerCase())
    );
    // For multi-part Linux criteria, require at least 2 distinct concept hits (or shorthand rwx/ugo)
    // so mentioning only "owner" cannot earn full credit for Owner/Group/Others.
    let matched = matchedStems.length > 0;
    if (item.id === "rubric-ugo") {
      const hasShorthand = /\bugo\b/i.test(normalized);
      const distinctRoles = [
        /\b(owner|user)\b|मालिक|యజమాని/i.test(normalized),
        /\bgroup\b|समूह|సమూహం/i.test(normalized),
        /\bothers?\b|अन्य|ఇతరులు/i.test(normalized),
      ].filter(Boolean).length;
      matched = hasShorthand || distinctRoles >= 2;
    } else if (item.id === "rubric-rwx") {
      const hasShorthand = /\brwx\b/i.test(normalized);
      const distinctBits = [
        /\bread\b|पढ़|చదవ/i.test(normalized),
        /\bwrite\b|लिख|రాయ/i.test(normalized),
        /\bexecute\b|चला|నడప|అమలు/i.test(normalized),
      ].filter(Boolean).length;
      matched = hasShorthand || distinctBits >= 2;
    } else if (item.id === "rubric-chmod-640") {
      matched =
        /\b(640|600|750|least privilege|minimal|no access)\b|न्यूनतम|కనీస/i.test(normalized) ||
        matchedStems.length >= 2;
    } else if (item.id === "rubric-ohms-formula") {
      const distinctRoles = [
        /\bvoltage\b|potential|वोल्टेज|विभवांतर|వోల్టేజ్/i.test(normalized),
        /\bcurrent\b|charge flow|धारा|కరెంట్/i.test(normalized),
        /\bresistance\b|oppos|प्रतिरोध|రెసిస్టెన్స్/i.test(normalized),
      ].filter(Boolean).length;
      matched = distinctRoles >= 2;
    } else if (item.id === "rubric-ohms-causality") {
      matched =
        /\b(inverse|halv|half|decreas\w*|conserved|not\s+consum\w*|i\s*=\s*v\s*\/\s*r)\b|व्युत्क्रम|घट|आधी|విలోమ|తగ్గు|సగం/i.test(
          normalized
        ) && matchedStems.length >= 1;
    } else if (item.id === "rubric-ohms-units-power") {
      matched =
        /\b(kohm|kω|milliamp|ma|watt|power|p\s*=\s*vi|short|unit|convert)\b|शक्ति|वाट|इकाई|పవర్|వాట్|యూనిట్/i.test(
          normalized
        );
    }

    return {
      criterionId: item.id,
      met: matched && !stuffed,
      note: matched && !stuffed
        ? {
            en: `Covered: ${item.title.en}`,
            hi: `शामिल किया गया: ${item.title.hi}`,
            te: `కవర్ చేయబడింది: ${item.title.te}`,
          }
        : {
            en: `Consider adding: ${item.description.en}`,
            hi: `जोड़ने पर विचार करें: ${item.description.hi}`,
            te: `దీన్ని కూడా చేర్చండి: ${item.description.te}`,
          },
    };
  });

  const expectedIds = lesson.rubric.map((r) => r.id);
  const scored = validateAndScoreRubric(expectedIds, rubricResults);
  const metCount = scored.valid ? scored.metCount : 0;

  let score = scored.valid ? scored.score : 0;
  if (stuffed) {
    score = 0;
  }

  if (contradiction) {
    score = Math.min(score, 33);
  }

  let summary: LocalizedText;
  if (contradiction) {
    summary = contradiction;
  } else if (stuffed) {
    summary = {
      en: "Please write a brief explanation in complete thoughts rather than a list of keywords.",
      hi: "कृपया केवल शब्दों की सूची के बजाय छोटे वाक्यों में समझाएँ।",
      te: "దయచేసి కేవలం పదాల జాబితా కాకుండా చిన్న వాక్యాలలో వివరించండి.",
    };
  } else if (metCount === 3) {
    summary = {
      en: "Strong concise explanation covering all three rubric concepts.",
      hi: "बहुत बढ़िया! आपने सभी तीनों मुख्य बिंदुओं को स्पष्ट रूप से समझाया।",
      te: "చాలా బాగుంది! మీరు మూడు ముఖ్య అంశాలను స్పష్టంగా వివరించారు.",
    };
  } else if (metCount >= 1) {
    summary = {
      en: `Good start (${metCount}/3 rubric concepts detected). Review the missing point(s) below and try the quiz.`,
      hi: `अच्छी शुरुआत (${metCount}/3 बिंदु मिले)। नीचे दिए गए छूटे बिंदु देखें और क्विज़ आज़माएँ।`,
      te: `మంచి ప్రయత్నం (${metCount}/3 అంశాలు ఉన్నాయి). మిగిలిన అంశాన్ని చూసి క్విజ్ ప్రయత్నించండి.`,
    };
  } else {
    summary = {
      en: "Try explaining each key concept from the lesson in your own words.",
      hi: "कृपया पाठ के मुख्य बिंदुओं को अपने शब्दों में समझाएँ।",
      te: "దయచేసి పాఠంలోని ముఖ్య అంశాలను మీ స్వంత మాటల్లో వివరించండి.",
    };
  }

  return {
    mode: "demo",
    isLive: false,
    score,
    rubricResults,
    summary,
    disclaimer: {
      en: "Demonstration heuristic feedback only — not live Sarvam AI evaluation.",
      hi: "यह केवल डेमो फ़ीडबैक है — लाइव Sarvam AI मूल्यांकन नहीं है।",
      te: "ఇది కేవలం డెమో ఫీడ్‌బ్యాక్ మాత్రమే — లైవ్ Sarvam AI మూల్యాంకనం కాదు.",
    },
  };
}
