import type { Lesson } from "@/lib/types";

export const linuxPermissions01: Lesson = {
  id: "linux-permissions-01",
  slug: "linux-file-permissions",
  topic: "Linux Fundamentals",
  estimatedMinutes: 8,
  title: {
    en: "Linux File Permissions & chmod",
    hi: "Linux फ़ाइल अनुमतियाँ (Permissions) और chmod",
    te: "Linux ఫైల్ అనుమతులు (Permissions) మరియు chmod",
  },
  summary: {
    en: "Understand read, write, and execute permissions for owner, group, and others, and safely apply symbolic and numeric chmod notation.",
    hi: "Owner, group और others के लिए read, write और execute अनुमतियाँ समझें, और symbolic व numeric chmod का सही उपयोग सीखें।",
    te: "Owner, group మరియు others కోసం read, write, execute అనుమతులను అర్థం చేసుకోండి, అలాగే symbolic మరియు numeric chmod ను సురక్షితంగా ఉపయోగించండి.",
  },
  sections: [
    {
      id: "rwx-basics",
      title: {
        en: "1. Read (r), Write (w), and Execute (x)",
        hi: "1. Read (r), Write (w), और Execute (x)",
        te: "1. Read (r), Write (w), మరియు Execute (x)",
      },
      body: {
        en: "Every file and directory in Linux tracks three core actions: r (read, value 4) lets you view file contents or list a directory; w (write, value 2) lets you modify a file or add/remove files in a directory (note: directory write permission generally requires execute/search permission x to create or remove entries); x (execute, value 1) lets you run a program/script or enter (cd into) a directory.",
        hi: "Linux में हर फ़ाइल और डायरेक्टरी तीन मुख्य क्रियाएँ नियंत्रित करती है: r (read, मान 4) फ़ाइल पढ़ने या डायरेक्टरी सूची देखने की अनुमति देता है; w (write, मान 2) फ़ाइल बदलने या डायरेक्टरी में फ़ाइलें जोड़ने/हटाने देता है (ध्यान दें: डायरेक्टरी में एंट्री जोड़ने/हटाने के लिए सामान्यतः write के साथ execute/search अनुमति x भी ज़रूरी होती है); x (execute, मान 1) प्रोग्राम/स्क्रिप्ट चलाने या डायरेक्टरी में प्रवेश (cd) करने की अनुमति देता है।",
        te: "Linux లో ప్రతి ఫైల్ మరియు డైరెక్టరీ మూడు ప్రధాన చర్యలను నియంత్రిస్తుంది: r (read, విలువ 4) ఫైల్ కంటెంట్ చూడటానికి లేదా డైరెక్టరీ జాబితా చూడటానికి; w (write, విలువ 2) ఫైల్ మార్చడానికి లేదా డైరెక్టరీలో ఫైళ్లు జోడించడానికి/తొలగించడానికి (గమనిక: డైరెక్టరీలో ఫైళ్లు సృష్టించడానికి లేదా తొలగించడానికి సాధారణంగా write తో పాటు execute/search అనుమతి x కూడా అవసరం); x (execute, విలువ 1) ప్రోగ్రామ్/స్క్రిప్ట్ నడపడానికి లేదా డైరెక్టరీలోకి ప్రవేశించడానికి (cd) అనుమతిస్తుంది.",
      },
      codeExample: "-rw-r----- 1 ravi devteam 2048 Dec 24 10:15 app-config.json",
      codeCaption: {
        en: "Display-only ls -l output for non-secret team config: owner (ravi) has rw-, group (devteam) has r--, others have ---. Secret files (e.g. API keys) should use 600 (rw-------) unless group read is explicitly required.",
        hi: "केवल देखने के लिए ls -l आउटपुट (गैर-गोपनीय टीम कॉन्फ़िग): owner (ravi) के पास rw-, group (devteam) के पास r--, others के पास --- है। गोपनीय फ़ाइलों (जैसे API कुंजी) के लिए 600 (rw-------) रखें जब तक कि ग्रुप रीड स्पष्ट रूप से आवश्यक न हो।",
        te: "చూడటానికి మాత్రమే ls -l అవుట్‌పుట్ (రహస్యం కాని టీమ్ కాన్ఫిగ్): owner (ravi) కు rw-, group (devteam) కు r--, others కు --- ఉన్నాయి. రహస్య ఫైళ్లకు (ఉదా. API కీలు) తప్పనిసరి అయితే తప్ప group చదవకూడదు — వాటికి 600 (rw-------) వాడండి.",
      },
    },
    {
      id: "who-ugo",
      title: {
        en: "2. Owner (u), Group (g), and Others (o)",
        hi: "2. Owner (u), Group (g), और Others (o)",
        te: "2. Owner (u), Group (g), మరియు Others (o)",
      },
      body: {
        en: "The 9 permission characters after the file type are split into three triplets: first 3 for the file Owner (u), middle 3 for the assigned Group (g), and last 3 for Others (o — everyone else on the system). Follow least privilege: grant only the minimum access needed.",
        hi: "फ़ाइल प्रकार के बाद के 9 अक्षर तीन भागों में बँटे होते हैं: पहले 3 अक्षर Owner (u) के लिए, बीच के 3 Group (g) के लिए, और अंतिम 3 Others (o — सिस्टम के बाकी सभी उपयोगकर्ता) के लिए। हमेशा Least Privilege अपनाएँ — केवल ज़रूरी न्यूनतम अनुमति दें।",
        te: "ఫైల్ రకం తర్వాత వచ్చే 9 అక్షరాలు మూడు భాగాలుగా ఉంటాయి: మొదటి 3 Owner (u) కోసం, మధ్య 3 Group (g) కోసం, చివరి 3 Others (o — సిస్టమ్‌లోని ఇతరులందరికీ). ఎల్లప్పుడూ Least Privilege పాటించండి — అవసరమైన కనీస అనుమతి మాత్రమే ఇవ్వండి.",
      },
    },
    {
      id: "chmod-notation",
      title: {
        en: "3. chmod: Symbolic vs Numeric (Octal) Notation",
        hi: "3. chmod: Symbolic बनाम Numeric (Octal) तरीका",
        te: "3. chmod: Symbolic మరియు Numeric (Octal) పద్ధతి",
      },
      body: {
        en: "With symbolic notation, you target u/g/o/a and add (+), remove (-), or set (=) permissions, like chmod u+x deploy.sh or chmod o-rwx secret.key. With numeric (octal) notation, add the values r=4, w=2, x=1 for each triplet: for example, 640 means Owner=6 (4+2, rw-), Group=4 (r--), Others=0 (---).",
        hi: "Symbolic तरीके में आप u/g/o/a पर +, -, या = से बदलाव करते हैं, जैसे chmod u+x deploy.sh या chmod o-rwx secret.key। Numeric (octal) तरीके में हर हिस्से के लिए r=4, w=2, x=1 जोड़ते हैं: उदाहरण के लिए 640 का अर्थ है Owner=6 (4+2, rw-), Group=4 (r--), Others=0 (---)।",
        te: "Symbolic పద్ధతిలో u/g/o/a కు +, -, లేదా = తో మారుస్తారు, ఉదాహరణకు chmod u+x deploy.sh లేదా chmod o-rwx secret.key. Numeric (octal) పద్ధతిలో ప్రతి భాగానికి r=4, w=2, x=1 కూడతారు: ఉదాహరణకు 640 అంటే Owner=6 (4+2, rw-), Group=4 (r--), Others=0 (---).",
      },
      codeExample: "chmod 640 config.json   # Owner: rw- (6), Group: r-- (4), Others: --- (0)",
      codeCaption: {
        en: "Display-only example: 640 protects sensitive config from other users while letting the group read it.",
        hi: "केवल उदाहरण: 640 अन्य उपयोगकर्ताओं से संवेदनशील फ़ाइल को सुरक्षित रखता है और ग्रुप को पढ़ने देता है।",
        te: "ఉదాహరణ మాత్రమే: 640 ఇతరుల నుండి సున్నితమైన ఫైల్‌ను రక్షిస్తూ group కు చదివే అనుమతి ఇస్తుంది.",
      },
    },
  ],
  practicalExamples: [
    {
      id: "ex-script-exec",
      title: {
        en: "Make a backup script executable only for yourself",
        hi: "बैकअप स्क्रिप्ट को केवल अपने लिए चलाने योग्य बनाएँ",
        te: "బ్యాకప్ స్క్రిప్ట్‌ను మీకు మాత్రమే అమలు చేసేలా (executable) మార్చండి",
      },
      command: "chmod 700 backup.sh",
      explanation: {
        en: "7 (4+2+1) gives the owner rwx; 0 gives group and others no access at all.",
        hi: "7 (4+2+1) owner को rwx देता है; 0 group और others को कोई अनुमति नहीं देता।",
        te: "7 (4+2+1) owner కు rwx ఇస్తుంది; 0 group మరియు others కు ఎలాంటి అనుమతి ఇవ్వదు.",
      },
    },
    {
      id: "ex-shared-doc",
      title: {
        en: "Allow team group to read a non-secret config, block everyone else (use 600 for secrets)",
        hi: "गैर-गोपनीय कॉन्फ़िग को टीम ग्रुप को पढ़ने दें, बाकी को रोकें (गोपनीय फ़ाइल के लिए 600 रखें)",
        te: "రహస్యం కాని కాన్ఫిగ్‌ను టీమ్ group చదవనివ్వండి, ఇతరులను నిరోధించండి (రహస్య ఫైళ్లకు 600 వాడండి)",
      },
      command: "chmod 640 notes.txt",
      explanation: {
        en: "Owner can read and write (6), group can read (4), others have no access (0). Files containing secrets (API keys, private keys) should use 600 so even the group cannot read them unless explicitly required.",
        hi: "Owner पढ़ और लिख सकता है (6), group पढ़ सकता है (4), others को कोई पहुँच नहीं (0)। गोपनीय फ़ाइलों (API कुंजी आदि) के लिए 600 रखें ताकि ज़रूरत के बिना ग्रुप भी न पढ़ सके।",
        te: "Owner చదవగలరు మరియు రాయగలరు (6), group చదవగలరు (4), others కు అనుమతి లేదు (0). రహస్యాలు ఉన్న ఫైళ్లకు తప్పనిసరి అయితే తప్ప group కు కూడా అనుమతి ఇవ్వకుండా 600 వాడండి.",
      },
    },
    {
      id: "ex-symbolic-remove",
      title: {
        en: "Quickly remove write access from group and others",
        hi: "ग्रुप और अन्य से write अनुमति तुरंत हटाएँ",
        te: "group మరియు others నుండి write అనుమతిని త్వరగా తొలగించండి",
      },
      command: "chmod go-w report.csv",
      explanation: {
        en: "Symbolic notation updates only the write bit for group (g) and others (o) without changing existing read or execute bits.",
        hi: "Symbolic तरीका बिना बाकी अनुमतियाँ बदले केवल group (g) और others (o) से write हटाता है।",
        te: "Symbolic పద్ధతి ఇతర అనుమతులను మార్చకుండా group (g), others (o) నుండి write ను మాత్రమే తొలగిస్తుంది.",
      },
    },
  ],
  commonMistakes: [
    {
      id: "mistake-777",
      mistake: {
        en: "Running chmod 777 when something fails with 'Permission denied'.",
        hi: "'Permission denied' आने पर सीधे chmod 777 चला देना।",
        te: "'Permission denied' వచ్చినప్పుడు వెంటనే chmod 777 వాడటం.",
      },
      fix: {
        en: "777 lets every user on the machine modify or run the file. Identify whether owner, group, or execute bit is missing and grant only what is needed (e.g., 750 or u+x).",
        hi: "777 मशीन के हर उपयोगकर्ता को फ़ाइल बदलने या चलाने देता है। जाँचें कि किस अनुमति की कमी है और न्यूनतम आवश्यक अधिकार (जैसे 750 या u+x) दें।",
        te: "777 సిస్టమ్‌లోని ప్రతి ఒక్కరికీ ఫైల్ మార్చే/నడిపే అవకాశం ఇస్తుంది. ఏ అనుమతి తక్కువైందో చూసి కనీస అనుమతి (ఉదా. 750 లేదా u+x) మాత్రమే ఇవ్వండి.",
      },
    },
    {
      id: "mistake-dir-x",
      mistake: {
        en: "Giving a directory r (4) without x (1) and wondering why cd fails.",
        hi: "डायरेक्टरी को x (1) के बिना केवल r (4) देना और सोचना कि cd क्यों नहीं चल रहा।",
        te: "డైరెక్టరీకి x (1) లేకుండా కేవలం r (4) ఇచ్చి, cd ఎందుకు పనిచేయడం లేదో అనుకోవడం.",
      },
      fix: {
        en: "For directories, r lists filenames, while x (search/traverse) is required to enter (cd) and is generally required alongside w to create or remove entries inside. Standard private directories use 700 or 750.",
        hi: "डायरेक्टरी के लिए r फ़ाइलों के नाम दिखाता है, जबकि अंदर जाने (cd) और w के साथ नई एंट्री बनाने/हटाने के लिए x (search) ज़रूरी है। सामान्यतः 700 या 750 उपयोग करें।",
        te: "డైరెక్టరీలో r ఫైళ్ల పేర్లను చూపిస్తుంది, కానీ లోపలికి వెళ్లడానికి (cd) మరియు w తో పాటు ఫైళ్లను సృష్టించడానికి/తొలగించడానికి x (search) అవసరం. సాధారణంగా 700 లేదా 750 వాడండి.",
      },
    },
  ],
  teachBackPrompt: {
    en: "In your own words (English, Hindi, Telugu, or mixed), explain what r, w, x mean, who u/g/o are, and what chmod 640 does.",
    hi: "अपने शब्दों में (हिन्दी, अंग्रेज़ी, तेलुगु या मिले-जुले रूप में) समझाएँ कि r, w, x क्या हैं, u/g/o कौन हैं, और chmod 640 क्या करता है।",
    te: "మీ స్వంత మాటల్లో (తెలుగు, ఇంగ్లీష్, హిందీ లేదా కలిపి) r, w, x అంటే ఏమిటి, u/g/o ఎవరు, మరియు chmod 640 ఏం చేస్తుందో వివరించండి.",
  },
  rubric: [
    {
      id: "rubric-rwx",
      title: {
        en: "Explains Read, Write, and Execute (4, 2, 1)",
        hi: "Read, Write, और Execute (4, 2, 1) की व्याख्या",
        te: "Read, Write, మరియు Execute (4, 2, 1) వివరణ",
      },
      description: {
        en: "Identifies what r (read), w (write), and x (execute) allow.",
        hi: "बताता है कि r (पढ़ना), w (लिखना), और x (चलाना) क्या अनुमति देते हैं।",
        te: "r (చదవడం), w (రాయడం), మరియు x (నడపడం) ఏమి అనుమతిస్తాయో చెబుతుంది.",
      },
      conceptStems: [
        "read",
        "write",
        "execute",
        "rwx",
        "4",
        "2",
        "1",
        "पढ़",
        "लिख",
        "चला",
        "చదవ",
        "రాయ",
        "నడప",
        "అమలు",
      ],
    },
    {
      id: "rubric-ugo",
      title: {
        en: "Distinguishes Owner, Group, and Others",
        hi: "Owner, Group, और Others का अंतर",
        te: "Owner, Group, మరియు Others మధ్య తేడా",
      },
      description: {
        en: "Separates permissions for the file owner (u), group (g), and others (o).",
        hi: "Owner (u), group (g), और others (o) की अलग-अलग भूमिका स्पष्ट करता है।",
        te: "Owner (u), group (g), మరియు others (o) అనుమతులను వేరు చేసి చూపిస్తుంది.",
      },
      conceptStems: [
        "owner",
        "user",
        "group",
        "other",
        "ugo",
        "मालिक",
        "समूह",
        "अन्य",
        "యజమాని",
        "సమూహం",
        "ఇతరులు",
      ],
    },
    {
      id: "rubric-chmod-640",
      title: {
        en: "Explains chmod / 640 Least Privilege",
        hi: "chmod / 640 और न्यूनतम अनुमति की समझ",
        te: "chmod / 640 మరియు కనీస అనుమతి వివరణ",
      },
      description: {
        en: "Explains how numeric or symbolic chmod sets permissions (e.g. 640 = owner rw, group r, others none).",
        hi: "बताता है कि chmod (जैसे 640: owner rw, group r, others कोई नहीं) अनुमति कैसे तय करता है।",
        te: "chmod (ఉదా. 640: owner rw, group r, others కు ఏమీ లేదు) ఎలా పనిచేస్తుందో వివరిస్తుంది.",
      },
      conceptStems: [
        "chmod",
        "640",
        "6",
        "4",
        "0",
        "rw",
        "symbolic",
        "numeric",
        "octal",
        "least privilege",
        "न्यूनतम",
        "కనీస",
      ],
    },
  ],
  quiz: {
    id: "linux-permissions-01-quiz",
    questions: [
      {
        id: "q1-numeric-640",
        prompt: {
          en: "What permissions does `chmod 640 config.env` set?",
          hi: "`chmod 640 config.env` कौन-सी अनुमतियाँ सेट करता है?",
          te: "`chmod 640 config.env` ఏ అనుమతులను సెట్ చేస్తుంది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Owner: read & write; Group: read; Others: no access",
              hi: "Owner: read व write; Group: read; Others: कोई पहुँच नहीं",
              te: "Owner: read & write; Group: read; Others: అనుమతి లేదు",
            },
          },
          {
            id: "b",
            text: {
              en: "Owner: read & execute; Group: write; Others: no access",
              hi: "Owner: read व execute; Group: write; Others: कोई पहुँच नहीं",
              te: "Owner: read & execute; Group: write; Others: అనుమతి లేదు",
            },
          },
          {
            id: "c",
            text: {
              en: "Owner: full access; Group: read & write; Others: read",
              hi: "Owner: पूर्ण पहुँच; Group: read व write; Others: read",
              te: "Owner: పూర్తి అనుమతి; Group: read & write; Others: read",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "6 = 4+2 (read + write) for owner, 4 = read for group, and 0 = no permissions for others.",
          hi: "6 = 4+2 (read + write) owner के लिए, 4 = read group के लिए, और 0 = others के लिए कोई अनुमति नहीं।",
          te: "6 = 4+2 (read + write) owner కు, 4 = read group కు, మరియు 0 = others కు ఎలాంటి అనుమతి లేదు.",
        },
      },
      {
        id: "q2-rwx-values",
        prompt: {
          en: "In numeric (octal) chmod notation, what are the values of read (r), write (w), and execute (x)?",
          hi: "Numeric (octal) chmod में read (r), write (w), और execute (x) के मान क्या होते हैं?",
          te: "Numeric (octal) chmod లో read (r), write (w), మరియు execute (x) విలువలు ఏవి?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "r = 1, w = 2, x = 4",
              hi: "r = 1, w = 2, x = 4",
              te: "r = 1, w = 2, x = 4",
            },
          },
          {
            id: "b",
            text: {
              en: "r = 4, w = 2, x = 1",
              hi: "r = 4, w = 2, x = 1",
              te: "r = 4, w = 2, x = 1",
            },
          },
          {
            id: "c",
            text: {
              en: "r = 4, w = 3, x = 2",
              hi: "r = 4, w = 3, x = 2",
              te: "r = 4, w = 3, x = 2",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "Read is 4, write is 2, and execute is 1. Adding them produces any combination from 0 to 7.",
          hi: "Read का मान 4, write का 2, और execute का 1 होता है। इन्हें जोड़कर 0 से 7 तक कोई भी संयोजन बनता है।",
          te: "Read విలువ 4, write విలువ 2, execute విలువ 1. వీటిని కూడితే 0 నుండి 7 వరకు ఏ కలయికైనా వస్తుంది.",
        },
      },
      {
        id: "q3-symbolic-exec",
        prompt: {
          en: "Which symbolic command adds execute permission only for the file owner?",
          hi: "कौन-सा symbolic कमांड केवल फ़ाइल owner के लिए execute अनुमति जोड़ता है?",
          te: "ఫైల్ owner కు మాత్రమే execute అనుమతిని జోడించే symbolic కమాండ్ ఏది?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "chmod a+x script.sh",
              hi: "chmod a+x script.sh",
              te: "chmod a+x script.sh",
            },
          },
          {
            id: "b",
            text: {
              en: "chmod o+x script.sh",
              hi: "chmod o+x script.sh",
              te: "chmod o+x script.sh",
            },
          },
          {
            id: "c",
            text: {
              en: "chmod u+x script.sh",
              hi: "chmod u+x script.sh",
              te: "chmod u+x script.sh",
            },
          },
        ],
        correctOptionId: "c",
        explanation: {
          en: "`u` targets the user/owner, `o` targets others, and `a` targets all three.",
          hi: "`u` उपयोगकर्ता/owner के लिए है, `o` others के लिए, और `a` सभी तीनों के लिए।",
          te: "`u` అంటే user/owner, `o` అంటే others, మరియు `a` అంటే ముగ్గురికీ.",
        },
      },
      {
        id: "q4-directory-x",
        prompt: {
          en: "Why might a user get 'Permission denied' when running `cd` into a directory that has `r--` (4) permission?",
          hi: "जिस डायरेक्टरी में `r--` (4) अनुमति है, उसमें `cd` करने पर 'Permission denied' क्यों आ सकता है?",
          te: "`r--` (4) అనుమతి ఉన్న డైరెక్టరీలోకి `cd` చేసేటప్పుడు 'Permission denied' ఎందుకు రావచ్చు?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "Entering a directory requires execute (x) permission",
              hi: "डायरेक्टरी में प्रवेश करने के लिए execute (x) अनुमति आवश्यक है",
              te: "డైరెక్టరీలోకి ప్రవేశించడానికి execute (x) అనుమతి అవసరం",
            },
          },
          {
            id: "b",
            text: {
              en: "Entering a directory requires write (w) permission",
              hi: "डायरेक्टरी में प्रवेश करने के लिए write (w) अनुमति आवश्यक है",
              te: "డైరెక్టరీలోకి ప్రవేశించడానికి write (w) అనుమతి అవసరం",
            },
          },
          {
            id: "c",
            text: {
              en: "Directories cannot use numeric permissions",
              hi: "डायरेक्टरी में numeric अनुमतियाँ काम नहीं करतीं",
              te: "డైరెక్టరీలకు numeric అనుమతులు పనిచేయవు",
            },
          },
        ],
        correctOptionId: "a",
        explanation: {
          en: "On directories, `x` controls traversal (using `cd` and accessing entries inside), while `r` only lists filenames.",
          hi: "डायरेक्टरी पर `x` अंदर जाने (`cd`) को नियंत्रित करता है, जबकि `r` केवल नामों की सूची दिखाता है।",
          te: "డైరెక్టరీలపై `x` లోపలికి వెళ్లడాన్ని (`cd`) నియంత్రిస్తుంది, `r` కేవలం ఫైళ్ల పేర్లను చూపిస్తుంది.",
        },
      },
      {
        id: "q5-least-privilege",
        prompt: {
          en: "Why is `chmod 777` discouraged for application files?",
          hi: "एप्लिकेशन फ़ाइलों के लिए `chmod 777` क्यों हतोत्साहित किया जाता है?",
          te: "అప్లికేషన్ ఫైళ్ల కోసం `chmod 777` ఎందుకు సిఫారసు చేయబడదు?",
        },
        options: [
          {
            id: "a",
            text: {
              en: "It removes read access from the owner",
              hi: "यह owner से read अनुमति हटा देता है",
              te: "ఇది owner నుండి read అనుమతిని తొలగిస్తుంది",
            },
          },
          {
            id: "b",
            text: {
              en: "It grants read, write, and execute to every user on the system, violating least privilege",
              hi: "यह सिस्टम के हर उपयोगकर्ता को read, write और execute दे देता है, जो least privilege के विरुद्ध है",
              te: "ఇది సిస్టమ్‌లోని ప్రతి ఒక్కరికీ read, write, execute ఇస్తుంది, ఇది least privilege కు విరుద్ధం",
            },
          },
          {
            id: "c",
            text: {
              en: "It converts a file into a directory",
              hi: "यह फ़ाइल को डायरेक्टरी में बदल देता है",
              te: "ఇది ఫైల్‌ను డైరెక్టరీగా మారుస్తుంది",
            },
          },
        ],
        correctOptionId: "b",
        explanation: {
          en: "777 gives full rwx access to owner, group, and others, exposing files to unintended modification or execution.",
          hi: "777 owner, group और others सभी को पूरा rwx अधिकार देता है, जिससे फ़ाइल में अनचाहा बदलाव या निष्पादन हो सकता है।",
          te: "777 owner, group, మరియు others అందరికీ పూర్తి rwx ఇస్తుంది, దీనివల్ల అనవసరమైన మార్పులు లేదా అమలు జరిగే ప్రమాదం ఉంది.",
        },
      },
    ],
  },
};
