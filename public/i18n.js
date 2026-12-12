// Shared language strings for Raise. Loaded by the browser and by the Node server.
// Written in everyday spoken language (with common English words like "complaint", "button"),
// not formal literary language, so anyone can understand it.
(function (root) {
  const LANGS = {
    "en": {
      "label": "English",
      "short": "EN",
      "speech": "en-IN"
    },
    "hi": {
      "label": "हिन्दी",
      "short": "हिं",
      "speech": "hi-IN"
    },
    "ta": {
      "label": "தமிழ்",
      "short": "த",
      "speech": "ta-IN"
    },
    "bn": {
      "label": "বাংলা",
      "short": "বাং",
      "speech": "bn-IN"
    }
  };

  const CATEGORY_ICONS = {
    "water": "💧",
    "roads": "🚧",
    "electricity": "⚡",
    "streetlight": "💡",
    "drainage": "🌊",
    "garbage": "🗑️",
    "pension": "👵",
    "ration": "🍚",
    "other": "📢"
  };

  const CATEGORIES = {
    "water": {
      "en": "Water supply",
      "hi": "पानी",
      "ta": "குடிநீர்",
      "bn": "জল"
    },
    "roads": {
      "en": "Roads",
      "hi": "सड़क",
      "ta": "சாலை",
      "bn": "রাস্তা"
    },
    "electricity": {
      "en": "Electricity",
      "hi": "बिजली",
      "ta": "மின்சாரம்",
      "bn": "বিদ্যুৎ"
    },
    "streetlight": {
      "en": "Street lights",
      "hi": "स्ट्रीट लाइट",
      "ta": "தெரு விளக்கு",
      "bn": "রাস্তার আলো"
    },
    "drainage": {
      "en": "Drainage",
      "hi": "नाली",
      "ta": "கழிவுநீர்",
      "bn": "নর্দমা"
    },
    "garbage": {
      "en": "Garbage",
      "hi": "कचरा",
      "ta": "குப்பை",
      "bn": "আবর্জনা"
    },
    "pension": {
      "en": "Pension",
      "hi": "पेंशन",
      "ta": "பென்ஷன்",
      "bn": "পেনশন"
    },
    "ration": {
      "en": "Ration",
      "hi": "राशन",
      "ta": "ரேஷன்",
      "bn": "রেশন"
    },
    "other": {
      "en": "General",
      "hi": "सामान्य",
      "ta": "பொது",
      "bn": "সাধারণ"
    }
  };

  const DEPARTMENTS = {
    "water": {
      "en": "Water Supply Department",
      "hi": "पानी सप्लाई विभाग",
      "ta": "குடிநீர் வழங்கல் துறை",
      "bn": "জল সরবরাহ বিভাগ"
    },
    "roads_gcc": { "en": "Greater Chennai Corporation – Roads", "ta": "பெருநகர சென்னை மாநகராட்சி – சாலைகள்", "hi": "ग्रेटर चेन्नई कॉर्पोरेशन – सड़कें", "bn": "গ্রেটার চেন্নাই কর্পোরেশন – রাস্তা" },
    "roads_hwy": { "en": "Highways Department, Tamil Nadu", "ta": "நெடுஞ்சாலைத் துறை, தமிழ்நாடு", "hi": "राजमार्ग विभाग, तमिलनाडु", "bn": "মহাসড়ক বিভাগ, তামিলনাড়ু" },
    "roads_nhai": { "en": "National Highways Authority of India (NHAI)", "ta": "இந்திய தேசிய நெடுஞ்சாலை ஆணையம் (NHAI)", "hi": "भारतीय राष्ट्रीय राजमार्ग प्राधिकरण (NHAI)", "bn": "ভারতের জাতীয় মহাসড়ক কর্তৃপক্ষ (NHAI)" },
    "roads_tnrdc": { "en": "Tamil Nadu Road Development Company (TNRDC)", "ta": "தமிழ்நாடு சாலை மேம்பாட்டு நிறுவனம் (TNRDC)", "hi": "तमिलनाडु सड़क विकास कंपनी (TNRDC)", "bn": "তামিলনাড়ু সড়ক উন্নয়ন কোম্পানি (TNRDC)" },
    "roads": {
      "en": "Roads Department",
      "hi": "सड़क विभाग",
      "ta": "சாலைத் துறை",
      "bn": "সড়ক বিভাগ"
    },
    "electricity": {
      "en": "Electricity Board",
      "hi": "बिजली विभाग",
      "ta": "மின்சார வாரியம்",
      "bn": "বিদ্যুৎ দপ্তর"
    },
    "streetlight": {
      "en": "Street Lighting Department",
      "hi": "स्ट्रीट लाइट विभाग",
      "ta": "தெரு விளக்கு பிரிவு",
      "bn": "রাস্তার আলো বিভাগ"
    },
    "drainage": {
      "en": "Drainage Department",
      "hi": "नाली-सीवर विभाग",
      "ta": "கழிவுநீர் அகற்றல் பிரிவு",
      "bn": "নিকাশি বিভাগ"
    },
    "garbage": {
      "en": "Solid Waste Department",
      "hi": "सफ़ाई विभाग",
      "ta": "சுகாதாரப் பிரிவு",
      "bn": "বর্জ্য ব্যবস্থাপনা বিভাগ"
    },
    "pension": {
      "en": "Social Welfare Department",
      "hi": "पेंशन ऑफिस",
      "ta": "பென்ஷன் அலுவலகம்",
      "bn": "সমাজকল্যাণ দপ্তর"
    },
    "ration": {
      "en": "Civil Supplies Department",
      "hi": "राशन ऑफिस",
      "ta": "ரேஷன் அலுவலகம்",
      "bn": "খাদ্য সরবরাহ দপ্তর"
    },
    "other": {
      "en": "Public Grievance Cell",
      "hi": "शिकायत सेल",
      "ta": "பொது குறைதீர் பிரிவு",
      "bn": "জনঅভিযোগ সেল"
    }
  };

  const STATUS = {
    "received": {
      "en": "Received",
      "hi": "मिल गई",
      "ta": "பெறப்பட்டது",
      "bn": "পাওয়া গেছে"
    },
    "in_progress": {
      "en": "In progress",
      "hi": "काम चल रहा है",
      "ta": "பணி நடக்கிறது",
      "bn": "কাজ চলছে"
    },
    "awaiting_citizen": {
      "en": "Waiting for your answer",
      "hi": "आपके जवाब का इंतज़ार",
      "ta": "உங்கள் பதிலுக்காகக் காத்திருக்கிறது",
      "bn": "আপনার উত্তরের অপেক্ষা"
    },
    "resolved": {
      "en": "Resolved",
      "hi": "समाधान हो गया",
      "ta": "சரிசெய்யப்பட்டது",
      "bn": "সমাধান হয়েছে"
    }
  };

  // Who a complaint sits with. It moves up one level when it runs past its time limit, or when the citizen says "not fixed".
  const LEVELS = [
    { en: 'Ward officer', hi: 'वार्ड अधिकारी', ta: 'வார்டு அலுவலர்', bn: 'ওয়ার্ড আধিকারিক' },
    { en: 'Zonal officer', hi: 'ज़ोनल अधिकारी', ta: 'மண்டல அலுவலர்', bn: 'জোনাল আধিকারিক' },
    { en: 'Head of department', hi: 'विभाग प्रमुख', ta: 'துறைத் தலைவர்', bn: 'বিভাগীয় প্রধান' }
  ];
  const level = (n, lang) => { const x = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, n || 0))]; return x[lang] || x.en; };

  // Yes / no in any of our languages ("not fixed" and "சரியாகவில்லை" count as no).
  const YES_WORDS = ['yes', 'yeah', 'yep', 'yup', 'correct', 'right', 'ok', 'okay', 'fixed', 'done', 'haan', 'han', 'ha', 'sahi', 'ji', 'theek', 'aama', 'aamaa', 'amam', 'sari', 'seri',
    'हाँ', 'हां', 'हा', 'जी', 'सही', 'ठीक', 'ஆமா', 'ஆமாம்', 'ஆம்', 'சரி', 'ஓகே', 'சரியாகிவிட்டது', 'சரியாச்சு', 'হ্যাঁ', 'হ্যা', 'হাঁ', 'ঠিক', 'হুম'];
  const NO_WORDS = ['no', 'not', 'nope', 'wrong', 'nahi', 'nahin', 'nai', 'galat', 'illa', 'illai', 'thappu',
    'नहीं', 'नही', 'ना', 'गलत', 'ग़लत', 'இல்லை', 'இல்ல', 'தப்பு', 'வேண்டாம்', 'না', 'ভুল', 'নাহ', 'হয়নি'];
  function yesNo(text) {
    const tokens = String(text || '').toLowerCase().replace(/[.,!?।]/g, ' ').split(/\s+/).filter(Boolean);
    if (tokens.some(w => NO_WORDS.includes(w) || /(வில்லை|இல்லை)$/.test(w))) return 'no';
    if (tokens.some(w => YES_WORDS.includes(w))) return 'yes';
    return null;
  }

  const T = {
    "tagline": {
      "en": "Just say your problem.",
      "hi": "बस अपनी समस्या बोलिए।",
      "ta": "உங்கள் பிரச்சனையைச் சொல்லுங்கள்.",
      "bn": "শুধু আপনার সমস্যাটা বলুন।"
    },
    "tapToSpeak": {
      "en": "Tap and speak",
      "hi": "बटन दबाइए और बोलिए",
      "ta": "பட்டன்-ஐ அழுத்தி பேசுங்கள்",
      "bn": "বোতাম চেপে বলুন"
    },
    "tapToStop": {
      "en": "Tap when done",
      "hi": "बोलकर दबाइए",
      "ta": "பேசி முடித்ததும் அழுத்துங்கள்",
      "bn": "শেষ হলে চাপুন"
    },
    "listening": {
      "en": "Listening…",
      "hi": "सुन रहे हैं…",
      "ta": "கேட்கிறோம்…",
      "bn": "শুনছি…"
    },
    "thinking": {
      "en": "Understanding…",
      "hi": "समझ रहे हैं…",
      "ta": "புரிந்துகொள்கிறோம்…",
      "bn": "বুঝছি…"
    },
    "youSaid": {
      "en": "We heard",
      "hi": "हमने सुना",
      "ta": "நீங்கள் சொன்னது",
      "bn": "আমরা শুনলাম"
    },
    "noSpeech": {
      "en": "I didn't hear anything. Press the button and tell me your problem.",
      "hi": "कुछ सुनाई नहीं दिया। बटन दबाकर अपनी समस्या बताइए।",
      "ta": "எதுவும் கேட்கவில்லை. பட்டன்-ஐ அழுத்தி உங்கள் பிரச்சனையைச் சொல்லுங்கள்.",
      "bn": "কিছু শুনতে পেলাম না। বোতাম চেপে আপনার সমস্যাটা বলুন।"
    },
    "unclear": {
      "en": "I couldn't hear that clearly. Can you hold the phone a bit closer and say it again?",
      "hi": "ठीक से सुनाई नहीं दिया। फ़ोन थोड़ा पास रखकर फिर से बोलिए।",
      "ta": "சரியாகக் கேட்கவில்லை. போனை அருகில் வைத்து மீண்டும் சொல்லுங்கள்.",
      "bn": "পরিষ্কার শুনতে পেলাম না। ফোনটা একটু কাছে ধরে আবার বলুন।"
    },
    "notComplaint": {
      "en": "I can help you file complaints about water, roads, electricity, street lights, drainage, garbage, pension or ration. Please tell me your problem.",
      "hi": "मैं पानी, सड़क, बिजली, स्ट्रीट लाइट, नाली, कचरा, पेंशन या राशन की शिकायत दर्ज करने में आपकी मदद कर सकता हूँ। अपनी समस्या बताइए।",
      "ta": "குடிநீர், சாலை, மின்சாரம், தெரு விளக்கு, கழிவுநீர், குப்பை, பென்ஷன், ரேஷன் தொடர்பான புகார்களைப் பதிவு செய்ய உதவுகிறோம். உங்கள் பிரச்சனையைச் சொல்லுங்கள்.",
      "bn": "জল, রাস্তা, বিদ্যুৎ, রাস্তার আলো, নর্দমা, আবর্জনা, পেনশন বা রেশন নিয়ে অভিযোগ জানাতে আমি সাহায্য করতে পারি। আপনার সমস্যাটা বলুন।"
    },
    "askLocation": {
      "en": "Which street or area is this?",
      "hi": "यह किस गली या मोहल्ले में है?",
      "ta": "இது எந்தத் தெரு அல்லது பகுதியில் உள்ளது?",
      "bn": "এটা কোন রাস্তা বা এলাকায়?"
    },
    "askChange": {
      "en": "What should I change?",
      "hi": "क्या बदलना है?",
      "ta": "என்ன மாற்ற வேண்டும்? சொல்லுங்கள்.",
      "bn": "কী বদলাতে হবে?"
    },
    "isCorrect": {
      "en": "Is this correct?",
      "hi": "क्या यह सही है?",
      "ta": "இது சரியா?",
      "bn": "এটা কি ঠিক?"
    },
    "sayYesNo": {
      "en": "Tap Yes to register, or No to change.",
      "hi": "दर्ज करने के लिए \"हाँ\", बदलने के लिए \"नहीं\" दबाइए।",
      "ta": "பதிவு செய்ய \"ஆம்\", மாற்ற \"இல்லை\" அழுத்துங்கள்.",
      "bn": "নথিভুক্ত করতে \"হ্যাঁ\", বদলাতে \"না\" চাপুন।"
    },
    "summary": {
      "en": "{cat} problem at {loc}",
      "hi": "{loc} में {cat} की समस्या",
      "ta": "{loc}-ல் {cat} பிரச்சனை",
      "bn": "{loc} এলাকায় {cat} সমস্যা"
    },
    "twoIssues": {
      "en": "I heard {n} different problems. I will file them separately.",
      "hi": "आपने {n} अलग-अलग समस्याएँ बताईं। हम सबकी अलग शिकायत दर्ज कर रहे हैं।",
      "ta": "நீங்கள் {n} தனித்தனி பிரச்சனைகளைச் சொல்லியுள்ளீர்கள். ஒவ்வொன்றையும் தனியாகப் பதிவு செய்கிறோம்.",
      "bn": "আমি {n}টি আলাদা সমস্যা শুনলাম। আলাদাভাবে নথিভুক্ত করছি।"
    },
    "filed": {
      "en": "Your complaint is registered. Department: {dept}. Your number: {id}.",
      "hi": "आपकी शिकायत दर्ज हो गई है। विभाग: {dept}। आपका नंबर: {id}।",
      "ta": "உங்கள் புகார் பதிவு செய்யப்பட்டது. துறை: {dept}. உங்கள் எண்: {id}.",
      "bn": "আপনার অভিযোগ নথিভুক্ত হয়েছে। বিভাগ: {dept}। আপনার নম্বর: {id}।"
    },
    "duplicate": {
      "en": "Others have also reported this. I have added your voice to it.",
      "hi": "यह समस्या और लोगों ने भी बताई है। आपकी आवाज़ भी इसमें जोड़ दी गई है।",
      "ta": "இதே பிரச்சனையை வேறு சிலரும் தெரிவித்துள்ளனர். உங்கள் குரலும் அதில் சேர்க்கப்பட்டது.",
      "bn": "অন্যরাও এটা জানিয়েছেন। আপনার কণ্ঠও এতে যোগ করা হলো।"
    },
    "callbackOffer": {
      "en": "Shall someone from our team call you?",
      "hi": "क्या हमारी टीम से कोई आपको कॉल करे?",
      "ta": "எங்கள் குழுவிலிருந்து ஒருவர் உங்களை அழைக்கலாமா?",
      "bn": "আমাদের দল থেকে কেউ কি আপনাকে ফোন করবে?"
    },
    "callbackDone": {
      "en": "Done. Someone will call you soon.",
      "hi": "ठीक है। जल्द ही कोई आपको कॉल करेगा।",
      "ta": "சரி. விரைவில் உங்களுக்கு அழைப்பு வரும்.",
      "bn": "ঠিক আছে। শিগগিরই কেউ আপনাকে ফোন করবে।"
    },
    "noForms": {
      "en": "No forms",
      "hi": "फ़ॉर्म नहीं",
      "ta": "ஃபார்ம் இல்லை",
      "bn": "ফর্ম নেই"
    },
    "noLogin": {
      "en": "No login",
      "hi": "लॉगिन नहीं",
      "ta": "லாகின் இல்லை",
      "bn": "লগইন নেই"
    },
    "noQueue": {
      "en": "No queue",
      "hi": "लाइन नहीं",
      "ta": "வரிசை இல்லை",
      "bn": "লাইন নেই"
    },
    "step1": {
      "en": "Speak",
      "hi": "बोलिए",
      "ta": "பேசுங்க",
      "bn": "বলুন"
    },
    "step2": {
      "en": "Confirm",
      "hi": "पुष्टि करें",
      "ta": "சரிபாருங்க",
      "bn": "নিশ্চিত করুন"
    },
    "step3": {
      "en": "Hear back",
      "hi": "जवाब सुनिए",
      "ta": "பதில் கேளுங்க",
      "bn": "উত্তর শুনুন"
    },
    "yes": {
      "en": "Yes",
      "hi": "हाँ",
      "ta": "ஆம்",
      "bn": "হ্যাঁ"
    },
    "no": {
      "en": "No",
      "hi": "नहीं",
      "ta": "இல்லை",
      "bn": "না"
    },
    "myComplaints": {
      "en": "My complaints",
      "hi": "मेरी शिकायतें",
      "ta": "என் புகார்கள்",
      "bn": "আমার অভিযোগ"
    },
    "noComplaints": {
      "en": "No complaints yet.",
      "hi": "अभी कोई शिकायत नहीं।",
      "ta": "இன்னும் புகார்கள் எதுவும் இல்லை.",
      "bn": "এখনও কোনো অভিযোগ নেই।"
    },
    "phone": {
      "en": "Phone number",
      "hi": "फ़ोन नंबर",
      "ta": "மொபைல் எண்",
      "bn": "ফোন নম্বর"
    },
    "city": {
      "en": "City",
      "hi": "शहर",
      "ta": "நகரம்",
      "bn": "শহর"
    },
    "typeInstead": {
      "en": "Can't speak right now? Type instead",
      "hi": "बोल नहीं सकते? टाइप कीजिए",
      "ta": "பேச முடியவில்லையா? டைப் செய்யுங்கள்",
      "bn": "বলতে পারছেন না? টাইপ করুন"
    },
    "send": {
      "en": "Send",
      "hi": "भेजें",
      "ta": "அனுப்புங்கள்",
      "bn": "পাঠান"
    },
    "newComplaint": {
      "en": "Raise another",
      "hi": "नई शिकायत",
      "ta": "புதிய புகார்",
      "bn": "নতুন অভিযোগ"
    },
    "listen": {
      "en": "Listen",
      "hi": "सुनिए",
      "ta": "கேளுங்கள்",
      "bn": "শুনুন"
    },
    "micBlocked": {
      "en": "Microphone is blocked. Please allow microphone access, or type your problem below.",
      "hi": "माइक बंद है। माइक को Allow कीजिए, या नीचे टाइप कीजिए।",
      "ta": "மைக் அனுமதி இல்லை. மைக்கை அனுமதியுங்கள், அல்லது கீழே டைப் செய்யுங்கள்.",
      "bn": "মাইক বন্ধ আছে। মাইকের অনুমতি দিন, অথবা নিচে টাইপ করুন।"
    },
    "noVoiceSupport": {
      "en": "Voice input is not supported in this browser. Please use Chrome, or type your problem below.",
      "hi": "इस ब्राउज़र में वॉइस नहीं चलता। Chrome खोलिए, या नीचे टाइप कीजिए।",
      "ta": "இந்த பிரவுசரில் குரல் வசதி இல்லை. Chrome-இல் திறந்து பாருங்கள், அல்லது கீழே டைப் செய்யுங்கள்.",
      "bn": "এই ব্রাউজারে ভয়েস চলে না। Chrome ব্যবহার করুন, অথবা নিচে লিখুন।"
    },
    "update_awaiting_citizen": {
      "en": "The {dept} says complaint {id} is fixed. Is it really fixed? Please tell us yes or no. {note}",
      "hi": "{dept} के अनुसार शिकायत {id} ठीक हो गई है। क्या सच में ठीक हो गई? हाँ या नहीं बताइए। {note}",
      "ta": "புகார் {id} சரிசெய்யப்பட்டதாக {dept} தெரிவித்துள்ளது. உண்மையில் சரியாகிவிட்டதா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள். {note}",
      "bn": "{dept} জানিয়েছে অভিযোগ {id} ঠিক হয়েছে। সত্যিই কি ঠিক হয়েছে? হ্যাঁ বা না বলুন। {note}"
    },
    "update_confirmed": {
      "en": "Thank you. Complaint {id} is closed because you confirmed it is fixed.",
      "hi": "धन्यवाद। आपकी पुष्टि के बाद शिकायत {id} बंद कर दी गई है।",
      "ta": "நன்றி. சரியாகிவிட்டது என்று நீங்கள் உறுதிப்படுத்தியதால் புகார் {id} முடிக்கப்பட்டது.",
      "bn": "ধন্যবাদ। আপনি নিশ্চিত করায় অভিযোগ {id} বন্ধ করা হয়েছে।"
    },
    "update_reopened": {
      "en": "You said it is not fixed. Complaint {id} is open again and has moved up to the {level}.",
      "hi": "आपने बताया कि यह ठीक नहीं हुआ। शिकायत {id} फिर से खोली गई है और {level} को भेजी गई है।",
      "ta": "சரியாகவில்லை என்று நீங்கள் சொன்னீர்கள். புகார் {id} மீண்டும் திறக்கப்பட்டு {level} அவர்களுக்கு அனுப்பப்பட்டது.",
      "bn": "আপনি বলেছেন ঠিক হয়নি। অভিযোগ {id} আবার খোলা হয়েছে এবং {level}-এর কাছে পাঠানো হয়েছে।"
    },
    "update_forwarded": {
      "en": "Complaint {id} has been passed to the {dept}. Same complaint number, no need to complain again.",
      "hi": "शिकायत {id} अब {dept} को भेजी गई है। नंबर वही है, दोबारा शिकायत करने की ज़रूरत नहीं।",
      "ta": "புகார் {id} இப்போது {dept} வசம் அனுப்பப்பட்டுள்ளது. அதே புகார் எண் தான்; மீண்டும் புகார் செய்ய வேண்டியதில்லை.",
      "bn": "অভিযোগ {id} এখন {dept}-এর কাছে পাঠানো হয়েছে। নম্বর একই, আবার অভিযোগ করতে হবে না।"
    },
    "update_escalated": {
      "en": "Complaint {id} was not fixed in time, so it has moved up to the {level}.",
      "hi": "शिकायत {id} समय पर ठीक नहीं हुई, इसलिए {level} को भेजी गई है।",
      "ta": "புகார் {id} குறித்த நேரத்தில் சரிசெய்யப்படாததால் {level} அவர்களுக்கு அனுப்பப்பட்டது.",
      "bn": "অভিযোগ {id} সময়মতো ঠিক হয়নি, তাই {level}-এর কাছে পাঠানো হয়েছে।"
    },
    "update_noreply": {
      "en": "Complaint {id} is closed. We did not hear back from you after it was marked fixed. If it is still a problem, just call again.",
      "hi": "ठीक होने की सूचना के बाद आपका जवाब नहीं आया, इसलिए शिकायत {id} बंद कर दी गई है। समस्या बनी हो तो फिर से कॉल कीजिए।",
      "ta": "சரிசெய்யப்பட்டதாகக் குறிக்கப்பட்ட பிறகு உங்களிடமிருந்து பதில் வரவில்லை; எனவே புகார் {id} முடிக்கப்பட்டது. பிரச்சனை இன்னும் இருந்தால், மீண்டும் அழையுங்கள்.",
      "bn": "ঠিক হওয়ার পরে আপনার উত্তর পাওয়া যায়নি, তাই অভিযোগ {id} বন্ধ করা হয়েছে। সমস্যা থাকলে আবার ফোন করুন।"
    },
    "fixAsk": {
      "en": "One thing first. The {dept} says your complaint {id} about {cat} in {area} is fixed. Is it really fixed? Say yes or no.",
      "hi": "पहले एक बात। {dept} के अनुसार {area} में {cat} की आपकी शिकायत {id} ठीक हो गई है। क्या सच में ठीक हो गई? हाँ या नहीं कहिए।",
      "ta": "முதலில் ஒரு கேள்வி. {area} பகுதியில் {cat} தொடர்பான உங்கள் புகார் {id} சரிசெய்யப்பட்டதாக {dept} தெரிவித்துள்ளது. உண்மையில் சரியாகிவிட்டதா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
      "bn": "প্রথমে একটা কথা। {dept} জানিয়েছে {area}-এ {cat} নিয়ে আপনার অভিযোগ {id} ঠিক হয়েছে। সত্যিই কি ঠিক হয়েছে? হ্যাঁ বা না বলুন।"
    },
    "fixSms": {
      "en": "Raise: the {dept} says complaint {id} is fixed. Is it? Answer here: {link} or call Raise and say yes or no.",
      "hi": "Raise: {dept} के अनुसार शिकायत {id} ठीक हो गई है। क्या सच में? जवाब दें: {link} या Raise पर कॉल करके हाँ/नहीं कहें।",
      "ta": "Raise: புகார் {id} சரிசெய்யப்பட்டதாக {dept} தெரிவித்துள்ளது. உண்மையா? இங்கே பதில் சொல்லுங்கள்: {link} அல்லது Raise-ஐ அழைத்து ஆம்/இல்லை என்று சொல்லுங்கள்.",
      "bn": "Raise: {dept} জানিয়েছে অভিযোগ {id} ঠিক হয়েছে। সত্যিই? উত্তর দিন: {link} অথবা Raise-এ ফোন করে হ্যাঁ/না বলুন।"
    },
    "fixQuestion": {
      "en": "Is it really fixed?",
      "hi": "क्या सच में ठीक हो गया?",
      "ta": "உண்மையில் சரியாகிவிட்டதா?",
      "bn": "সত্যিই কি ঠিক হয়েছে?"
    },
    "fixYes": {
      "en": "Yes, it's fixed",
      "hi": "हाँ, ठीक हो गया",
      "ta": "ஆம், சரியாகிவிட்டது",
      "bn": "হ্যাঁ, ঠিক হয়েছে"
    },
    "fixNo": {
      "en": "No, not fixed",
      "hi": "नहीं, ठीक नहीं हुआ",
      "ta": "இல்லை, சரியாகவில்லை",
      "bn": "না, ঠিক হয়নি"
    },
    "fixThanksYes": {
      "en": "Thank you. The complaint is closed.",
      "hi": "धन्यवाद। शिकायत बंद कर दी गई है।",
      "ta": "நன்றி. புகார் முடிக்கப்பட்டது.",
      "bn": "ধন্যবাদ। অভিযোগ বন্ধ করা হয়েছে।"
    },
    "fixThanksNo": {
      "en": "Sorry about that. The complaint is open again and has gone to a senior officer.",
      "hi": "माफ़ कीजिए। शिकायत फिर से खोली गई है और वरिष्ठ अधिकारी को भेजी गई है।",
      "ta": "மன்னிக்கவும். புகார் மீண்டும் திறக்கப்பட்டு மூத்த அலுவலருக்கு அனுப்பப்பட்டது.",
      "bn": "দুঃখিত। অভিযোগ আবার খোলা হয়েছে এবং ঊর্ধ্বতন আধিকারিকের কাছে পাঠানো হয়েছে।"
    },
    "fixLinkGone": {
      "en": "This link has expired or the complaint is already closed.",
      "hi": "यह लिंक पुराना हो गया है या शिकायत पहले ही बंद हो चुकी है।",
      "ta": "இந்த இணைப்பு காலாவதியாகிவிட்டது அல்லது புகார் ஏற்கனவே முடிக்கப்பட்டது.",
      "bn": "এই লিংকের মেয়াদ শেষ, অথবা অভিযোগ আগেই বন্ধ হয়েছে।"
    },
    "firstTimeQ": {
      "en": "Is this the first time you have ever filed a civic complaint?",
      "hi": "क्या यह आपकी पहली नागरिक शिकायत है?",
      "ta": "நீங்கள் செய்யும் முதல் குடிமைப் புகார் இதுவா?",
      "bn": "এটাই কি আপনার প্রথম নাগরিক অভিযোগ?"
    },
    "thanksShort": {
      "en": "Thank you.",
      "hi": "धन्यवाद।",
      "ta": "நன்றி.",
      "bn": "ধন্যবাদ।"
    },
    "update_received": {
      "en": "Complaint {id} has been received by the {dept}. {note}",
      "hi": "शिकायत {id} {dept} तक पहुँच गई है। {note}",
      "ta": "புகார் {id} பெறப்பட்டது. துறை: {dept}. {note}",
      "bn": "অভিযোগ {id} {dept} পেয়েছে। {note}"
    },
    "update_in_progress": {
      "en": "Update on complaint {id}: work has started. {note}",
      "hi": "शिकायत {id}: काम शुरू हो गया है। {note}",
      "ta": "புகார் {id}: பணி தொடங்கப்பட்டது. {note}",
      "bn": "অভিযোগ {id}: কাজ শুরু হয়েছে। {note}"
    },
    "update_resolved": {
      "en": "Good news. Complaint {id} has been resolved. {note}",
      "hi": "अच्छी खबर! शिकायत {id} का समाधान हो गया है। {note}",
      "ta": "நல்ல செய்தி! புகார் {id} சரிசெய்யப்பட்டது. {note}",
      "bn": "সুখবর। অভিযোগ {id}-এর সমাধান হয়েছে। {note}"
    },
    "a11y": {
      "en": "Easy mode",
      "hi": "आसान मोड",
      "ta": "எளிய முறை",
      "bn": "সহজ মোড"
    },
    "largeText": {
      "en": "Big letters",
      "hi": "बड़े अक्षर",
      "ta": "பெரிய எழுத்து",
      "bn": "বড় লেখা"
    },
    "highContrast": {
      "en": "Strong colours",
      "hi": "गहरे रंग",
      "ta": "அடர் நிறம்",
      "bn": "গাঢ় রং"
    },
    "slowVoice": {
      "en": "Slow voice",
      "hi": "धीमी आवाज़",
      "ta": "மெதுவான குரல்",
      "bn": "ধীরে বলো"
    },
    "tapAnywhere": {
      "en": "Tap anywhere to speak",
      "hi": "कहीं भी दबाकर बोलिए",
      "ta": "திரையில் எங்கு தொட்டாலும் பேசலாம்",
      "bn": "যেকোনো জায়গায় চেপে বলুন"
    },
    "readAloud": {
      "en": "Read the screen aloud",
      "hi": "स्क्रीन पढ़कर सुनाओ",
      "ta": "திரையை வாசித்துக் காட்டவும்",
      "bn": "স্ক্রিন পড়ে শোনাও"
    },
    "welcome": {
      "en": "Welcome to Raise. Tap the button and tell me your problem.",
      "hi": "Raise में आपका स्वागत है। बटन दबाइए और अपनी समस्या बताइए।",
      "ta": "Raise-க்கு வரவேற்கிறோம். பட்டன்-ஐ அழுத்தி உங்கள் பிரச்சனையைச் சொல்லுங்கள்.",
      "bn": "Raise-এ স্বাগতম। বোতাম চেপে আপনার সমস্যাটা বলুন।"
    },
    "fCity": {
      "en": "City",
      "hi": "शहर",
      "ta": "நகரம்",
      "bn": "শহর"
    },
    "fArea": {
      "en": "Area",
      "hi": "इलाका",
      "ta": "பகுதி",
      "bn": "এলাকা"
    },
    "fWard": {
      "en": "Ward",
      "hi": "वार्ड",
      "ta": "வார்டு",
      "bn": "ওয়ার্ড"
    },
    "fIssue": {
      "en": "Issue",
      "hi": "समस्या",
      "ta": "பிரச்சனை",
      "bn": "সমস্যা"
    },
    "fPhoto": {
      "en": "Photo",
      "hi": "फ़ोटो",
      "ta": "புகைப்படம்",
      "bn": "ছবি"
    },
    "photoYes": {
      "en": "Uploaded",
      "hi": "अपलोड हो गई",
      "ta": "பதிவேற்றப்பட்டது",
      "bn": "আপলোড হয়েছে"
    },
    "photoNo": {
      "en": "Not uploaded",
      "hi": "अपलोड नहीं हुई",
      "ta": "பதிவேற்றப்படவில்லை",
      "bn": "আপলোড হয়নি"
    },
    "addPhoto": {
      "en": "Add photo (optional)",
      "hi": "फ़ोटो जोड़िए (चाहें तो)",
      "ta": "புகைப்படம் சேர்க்கவும் (விருப்பம்)",
      "bn": "ছবি যোগ করুন (চাইলে)"
    },
    "changePhoto": {
      "en": "Change photo",
      "hi": "फ़ोटो बदलिए",
      "ta": "புகைப்படத்தை மாற்றுங்கள்",
      "bn": "ছবি বদলান"
    },
    "removePhoto": {
      "en": "Remove",
      "hi": "हटाइए",
      "ta": "நீக்குங்கள்",
      "bn": "সরান"
    },
    "photoAdded": {
      "en": "Photo added.",
      "hi": "फ़ोटो जुड़ गई।",
      "ta": "புகைப்படம் சேர்க்கப்பட்டது.",
      "bn": "ছবি যোগ হয়েছে।"
    },
    "addPhotoLater": {
      "en": "Add photo",
      "hi": "फ़ोटो जोड़ें",
      "ta": "புகைப்படம் சேர்க்கவும்",
      "bn": "ছবি দিন"
    },
    "confirmPrompt": {
      "en": "Please check your screen and confirm your problem.",
      "hi": "कृपया स्क्रीन देखिए और अपनी समस्या की पुष्टि कीजिए।",
      "ta": "திரையைப் பார்த்து உங்கள் பிரச்சனையை உறுதி செய்யுங்கள்.",
      "bn": "স্ক্রিনটা দেখে আপনার সমস্যাটা কনফার্ম করুন।"
    },
    "loginTitle": {
      "ta": "உள்நுழையுங்கள்",
      "hi": "लॉग इन कीजिए",
      "bn": "লগ ইন করুন",
      "en": "Sign in"
    },
    "loginSub": {
      "ta": "புகார் பதிவு செய்ய உங்கள் அடையாளத்தை உறுதிப்படுத்துங்கள்.",
      "hi": "शिकायत दर्ज करने के लिए अपनी पहचान की पुष्टि कीजिए।",
      "bn": "অভিযোগ জানাতে আপনার পরিচয় নিশ্চিত করুন।",
      "en": "Confirm who you are to register a complaint."
    },
    "digilocker": {
      "ta": "DigiLocker மூலம் தொடருங்கள்",
      "hi": "DigiLocker से जारी रखें",
      "bn": "DigiLocker দিয়ে চালিয়ে যান",
      "en": "Continue with DigiLocker"
    },
    "or": {
      "ta": "அல்லது",
      "hi": "या",
      "bn": "অথবা",
      "en": "or"
    },
    "verifiedUpdate": {
      "ta": "உங்கள் அடையாளம் சரிபார்க்கப்பட்டது. உங்கள் புகாருக்கு இனி முன்னுரிமை வழங்கப்படும்.",
      "hi": "आपका सत्यापन पूरा हो गया। अब आपकी शिकायत को प्राथमिकता दी जाएगी।",
      "bn": "আপনার যাচাই সম্পূর্ণ হয়েছে। এখন আপনার অভিযোগকে অগ্রাধিকার দেওয়া হবে।",
      "en": "Your identity is verified. Your complaint will now be prioritized."
    },
    "mobile": {
      "ta": "மொபைல் எண்",
      "hi": "मोबाइल नंबर",
      "bn": "মোবাইল নম্বর",
      "en": "Mobile number"
    },
    "comingSoon": {
      "ta": "இப்போது Raise சென்னையில் மட்டும் செயல்படுகிறது. {city} விரைவில் வரும்.",
      "hi": "Raise अभी सिर्फ़ चेन्नई में चालू है। {city} जल्द आ रहा है।",
      "bn": "Raise এখন শুধু চেন্নাইয়ে চালু। {city} শীঘ্রই আসছে।",
      "en": "Raise is live in Chennai for now. {city} is coming soon."
    },
    "verifiedToast": {
      "ta": "சரிபார்க்கப்பட்டது. உங்கள் புகார்களுக்கு முன்னுரிமை வழங்கப்படும்.",
      "hi": "सत्यापित हो गया। आपकी शिकायतों को प्राथमिकता दी जाएगी।",
      "bn": "যাচাই হয়েছে। আপনার অভিযোগগুলোকে অগ্রাধিকার দেওয়া হবে।",
      "en": "Verified. Your complaints will be prioritized."
    },
    "aadhaar": {
      "ta": "ஆதார் எண்",
      "hi": "आधार नंबर",
      "bn": "আধার নম্বর",
      "en": "Aadhaar number"
    },
    "sendOtp": {
      "ta": "OTP அனுப்புங்கள்",
      "hi": "OTP भेजें",
      "bn": "OTP পাঠান",
      "en": "Send OTP"
    },
    "otpSent": {
      "ta": "உங்கள் ஆதாருடன் இணைக்கப்பட்ட மொபைல் எண்ணுக்கு OTP அனுப்பப்பட்டது.",
      "hi": "आपके आधार से जुड़े मोबाइल नंबर पर OTP भेजा गया है।",
      "bn": "আপনার আধারের সঙ্গে যুক্ত মোবাইল নম্বরে OTP পাঠানো হয়েছে।",
      "en": "OTP sent to the mobile number linked to your Aadhaar."
    },
    "otp": {
      "ta": "OTP",
      "hi": "OTP",
      "bn": "OTP",
      "en": "OTP"
    },
    "verify": {
      "ta": "சரிபார்த்துத் தொடருங்கள்",
      "hi": "सत्यापित करें और आगे बढ़ें",
      "bn": "যাচাই করে এগিয়ে যান",
      "en": "Verify and continue"
    },
    "badLogin": {
      "ta": "ஆதார் எண் அல்லது OTP தவறு. மீண்டும் முயற்சி செய்யுங்கள்.",
      "hi": "आधार नंबर या OTP गलत है। कृपया फिर से कोशिश कीजिए।",
      "bn": "আধার নম্বর বা OTP ভুল। আবার চেষ্টা করুন।",
      "en": "Wrong Aadhaar number or OTP. Please try again."
    },
    "statActive": { "ta": "நிலுவையில்", "hi": "लंबित", "bn": "অপেক্ষায়", "en": "Active" },
    "statInProgress": { "ta": "பணியில்", "hi": "काम जारी", "bn": "কাজ চলছে", "en": "In progress" },
    "statResolved": { "ta": "தீர்ந்தவை", "hi": "हल हुईं", "bn": "সমাধান হয়েছে", "en": "Resolved" },
    "verifiedVia": { "ta": "ஆதார் மூலம் சரிபார்க்கப்பட்டது", "hi": "आधार से सत्यापित", "bn": "আধার দিয়ে যাচাই করা", "en": "Aadhaar verified" },
    "notVerified": { "ta": "இன்னும் சரிபார்க்கப்படவில்லை", "hi": "अभी सत्यापित नहीं", "bn": "এখনও যাচাই হয়নি", "en": "Not verified yet" },
    "verifyBtn": { "ta": "சரிபார்க்கவும்", "hi": "सत्यापित करें", "bn": "যাচাই করুন", "en": "Verify" },
    "deleteAccount": { "ta": "என் கணக்கை நீக்கவும்", "hi": "मेरा खाता हटाएँ", "bn": "আমার অ্যাকাউন্ট মুছুন", "en": "Delete my account" },
    "deleteExplain": { "ta": "இது தங்கள் பெயர், கைபேசி எண், புகைப்படங்கள் மற்றும் SMS விவரங்களை Raise-இலிருந்து நீக்கும். தங்கள் புகார்கள் துறையிடம் தொடரும், அதனால் பணி நிற்காது, ஆனால் தங்கள் விவரங்கள் இருக்காது. இதைத் திரும்பப் பெற முடியாது.", "hi": "इससे आपका नाम, मोबाइल नंबर, फ़ोटो और SMS रिकॉर्ड Raise से हट जाएँगे। आपकी शिकायतें विभाग के पास रहेंगी ताकि काम होता रहे, पर आपकी जानकारी के बिना। इसे वापस नहीं किया जा सकता।", "bn": "এতে আপনার নাম, মোবাইল নম্বর, ছবি ও SMS রেকর্ড Raise থেকে মুছে যাবে। আপনার অভিযোগ বিভাগের কাছে থাকবে যাতে কাজ চলে, কিন্তু আপনার তথ্য ছাড়া। এটি ফেরানো যাবে না।", "en": "This removes your name, mobile number, photos and SMS history from Raise. Your complaints stay with the department so the work still gets done, but without your details. This cannot be undone." },
    "deleteConfirm": { "ta": "நிரந்தரமாக நீக்கவும்", "hi": "हमेशा के लिए हटाएँ", "bn": "স্থায়ীভাবে মুছুন", "en": "Delete permanently" },
    "deleted": { "ta": "தங்கள் கணக்கு நீக்கப்பட்டது.", "hi": "आपका खाता हटा दिया गया।", "bn": "আপনার অ্যাকাউন্ট মুছে ফেলা হয়েছে।", "en": "Your account has been deleted." },
    "cancel": { "ta": "ரத்து செய்", "hi": "रद्द करें", "bn": "বাতিল", "en": "Cancel" },
    "lgWelcome": { "ta": "வணக்கம்!", "hi": "स्वागत है।", "bn": "স্বাগতম।", "en": "Welcome." },
    "lgVoice": { "ta": "உங்கள் குரலுக்கு மதிப்புண்டு.", "hi": "आपकी आवाज़ मायने रखती है।", "bn": "আপনার কণ্ঠস্বর গুরুত্বপূর্ণ।", "en": "Your voice matters." },
    "lgIntro": { "ta": "உங்கள் குறைகளைப் பதிவு செய்யவும், புகாரின் நிலையை அறியவும் உள்நுழையுங்கள்.", "hi": "अपनी शिकायत दर्ज करने और उसकी स्थिति जानने के लिए साइन इन करें।", "bn": "অভিযোগ জানাতে ও তার অগ্রগতি দেখতে সাইন ইন করুন।", "en": "Sign in to register your grievances and track their resolution." },
    "lgSpeak": { "ta": "உங்கள் குறையைக் கூறுங்கள்.", "hi": "बोलिए।", "bn": "বলুন।", "en": "Speak up." },
    "lgHeard": { "ta": "உங்கள் குரல் கேட்கப்படும்.", "hi": "आपकी बात सुनी जाएगी।", "bn": "আপনার কথা শোনা হবে।", "en": "Be heard." },
    "lgSimpler": { "ta": "குறைகளைத் தெரிவிக்க ஓர் எளிய வழி.", "hi": "शिकायत करने का आसान तरीका।", "bn": "অভিযোগ জানানোর সহজ উপায়।", "en": "A simpler way to raise concerns." },
    "lgPrivacy": { "ta": "உங்கள் தனியுரிமை முக்கியம்.", "hi": "आपकी निजता महत्वपूर्ण है।", "bn": "আপনার গোপনীয়তা গুরুত্বপূর্ণ।", "en": "Your privacy matters." },
    "lgOfficial": { "ta": "அலுவலர் உள்நுழைவு", "hi": "सरकारी अधिकारी लॉगिन", "bn": "সরকারি কর্মকর্তা লগইন", "en": "Government official login" },
    "useLocation": { "ta": "என் இருப்பிடத்தைப் பயன்படுத்தவும் (தோராயமாக)", "hi": "मेरी लोकेशन लें (लगभग)", "bn": "আমার লোকেশন নিন (আনুমানিক)", "en": "Use my location (approximate)" },
    "addLocation": { "ta": "இருப்பிடம் சேர்க்கவும் (விருப்பம்)", "hi": "लोकेशन जोड़िए (चाहें तो)", "bn": "লোকেশন যোগ করুন (চাইলে)", "en": "Add location (optional)" },
    "locating": { "ta": "இருப்பிடம் கண்டறியப்படுகிறது…", "hi": "लोकेशन ढूँढ रहे हैं…", "bn": "লোকেশন খোঁজা হচ্ছে…", "en": "Finding your location…" },
    "locFound": { "ta": "📍 {place} அருகில்{road} · சுமார் {m} மீ. சுற்றளவில்", "hi": "📍 {place} के पास{road} · लगभग {m} मी. के दायरे में", "bn": "📍 {place}-এর কাছে{road} · প্রায় {m} মি. এর মধ্যে", "en": "📍 Near {place}{road} · within about {m} m" },
    "locDenied": { "ta": "இருப்பிட அனுமதி வழங்கப்படவில்லை. பகுதியின் பெயரைச் சொன்னால் போதும்.", "hi": "लोकेशन की अनुमति नहीं मिली। इलाके का नाम बताना काफ़ी है।", "bn": "লোকেশনের অনুমতি দেওয়া হয়নি। এলাকার নাম বললেই হবে।", "en": "Location permission was not given. Saying the area name is enough." },
    "locFailed": { "ta": "இருப்பிடத்தைக் கண்டறிய முடியவில்லை. பகுதியின் பெயரைச் சொன்னால் போதும்.", "hi": "लोकेशन नहीं मिली। इलाके का नाम बताना काफ़ी है।", "bn": "লোকেশন পাওয়া যায়নি। এলাকার নাম বললেই হবে।", "en": "Couldn't find your location. Saying the area name is enough." },
    "navHome": { "ta": "முகப்பு", "hi": "होम", "bn": "হোম", "en": "Home" },
    "navCases": { "ta": "என் புகார்கள்", "hi": "मेरी शिकायतें", "bn": "আমার অভিযোগ", "en": "Cases" },
    "navProfile": { "ta": "என் கணக்கு", "hi": "प्रोफ़ाइल", "bn": "প্রোফাইল", "en": "Profile" },
    "seeAll": { "ta": "அனைத்தும்", "hi": "सभी", "bn": "সব", "en": "All" },
    "detailTitle": { "ta": "புகார் விவரங்கள்", "hi": "शिकायत का विवरण", "bn": "অভিযোগের বিবরণ", "en": "Complaint details" },
    "complaintNo": { "ta": "புகார் எண்", "hi": "शिकायत संख्या", "bn": "অভিযোগ নম্বর", "en": "Complaint no." },
    "respDept": { "ta": "சம்பந்தப்பட்ட துறை", "hi": "ज़िम्मेदार विभाग", "bn": "দায়িত্বপ্রাপ্ত বিভাগ", "en": "Responsible department" },
    "journey": { "ta": "புகாரின் தற்போதைய நிலை", "hi": "शिकायत की स्थिति", "bn": "অভিযোগের অগ্রগতি", "en": "Complaint journey" },
    "jReceived": { "ta": "புகார் பெறப்பட்டது", "hi": "शिकायत मिली", "bn": "অভিযোগ গৃহীত", "en": "Complaint received" },
    "jRouted": { "ta": "உரிய துறைக்கு அனுப்பப்பட்டது", "hi": "विभाग को भेजी गई", "bn": "বিভাগে পাঠানো হয়েছে", "en": "Department identified" },
    "jRoutedSub": { "ta": "தானியங்கி முறையில்", "hi": "अपने-आप", "bn": "স্বয়ংক্রিয়ভাবে", "en": "Automatically routed" },
    "jForwarded": { "ta": "{dept}-க்கு மாற்றப்பட்டது", "hi": "{dept} को भेजी गई", "bn": "{dept}-এ পাঠানো হয়েছে", "en": "Forwarded to {dept}" },
    "jProgress": { "ta": "நடவடிக்கை மேற்கொள்ளப்படுகிறது", "hi": "समाधान जारी है", "bn": "সমাধান চলছে", "en": "Resolution in progress" },
    "jProgressSub": { "ta": "அலுவலர் நியமிக்கப்பட்டுள்ளார்", "hi": "अधिकारी नियुक्त", "bn": "কর্মকর্তা নিযুক্ত", "en": "Officer assigned" },
    "jProgressWait": { "ta": "அலுவலர் நியமனத்துக்காகக் காத்திருக்கிறது", "hi": "अधिकारी का इंतज़ार", "bn": "কর্মকর্তার অপেক্ষায়", "en": "Waiting for an officer" },
    "jEscalated": { "ta": "{level} நிலைக்கு உயர்த்தப்பட்டது", "hi": "{level} तक बढ़ाई गई", "bn": "{level}-এ পাঠানো হয়েছে", "en": "Escalated to {level}" },
    "jDue": { "ta": "{time}-க்குள் சரிசெய்ய வேண்டும்", "hi": "{time} तक ठीक होनी चाहिए", "bn": "{time}-এর মধ্যে ঠিক হওয়ার কথা", "en": "Due by {time}" },
    "jConfirm": { "ta": "தங்கள் உறுதிப்படுத்தல்", "hi": "आपकी पुष्टि", "bn": "আপনার নিশ্চিতকরণ", "en": "Citizen confirmation" },
    "jConfirmWait": { "ta": "தீர்வுக்காகக் காத்திருக்கிறது", "hi": "समाधान का इंतज़ार", "bn": "সমাধানের অপেক্ষায়", "en": "Awaiting resolution" },
    "jConfirmAsk": { "ta": "தங்கள் பதிலுக்காகக் காத்திருக்கிறது", "hi": "आपके जवाब का इंतज़ार", "bn": "আপনার উত্তরের অপেক্ষায়", "en": "Waiting for your answer" },
    "jConfirmDone": { "ta": "சரியானதை உறுதிசெய்தீர்கள்", "hi": "आपने पुष्टि की", "bn": "আপনি নিশ্চিত করেছেন", "en": "You confirmed it is fixed" },
    "jClosedNoReply": { "ta": "பதில் இல்லாததால் மூடப்பட்டது", "hi": "जवाब न मिलने पर बंद", "bn": "উত্তর না পাওয়ায় বন্ধ", "en": "Closed (no reply)" },
    "getUpdate": { "ta": "புகாரின் நிலையைக் கேளுங்கள்", "hi": "ताज़ा जानकारी सुनें", "bn": "আপডেট শুনুন", "en": "Get complaint update" },
    "notifTitle": { "ta": "அறிவிப்புகள்", "hi": "सूचनाएँ", "bn": "বিজ্ঞপ্তি", "en": "Notifications" },
    "noNotif": { "ta": "புதிய தகவல்கள் எதுவும் இல்லை", "hi": "कोई नई जानकारी नहीं", "bn": "নতুন কোনো আপডেট নেই", "en": "No updates yet" },
    "photoUploading": { "ta": "பதிவேற்றப்படுகிறது…", "hi": "अपलोड हो रही है…", "bn": "আপলোড হচ্ছে…", "en": "Uploading…" },
    "photoFailed": { "ta": "புகைப்படத்தைப் பதிவேற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.", "hi": "फ़ोटो अपलोड नहीं हुई। फिर से कोशिश करें।", "bn": "ছবি আপলোড হয়নি। আবার চেষ্টা করুন।", "en": "Couldn't upload the photo. Please try again." },
    "photoMissing": { "ta": "இந்தப் புகைப்படம் கிடைக்கவில்லை. மீண்டும் சேர்க்கவும்.", "hi": "यह फ़ोटो उपलब्ध नहीं है। फिर से जोड़ें।", "bn": "ছবিটি পাওয়া যাচ্ছে না। আবার যোগ করুন।", "en": "This photo is no longer available. Please add it again." },
    "photoLocked": { "ta": "புகாரைச் சமர்ப்பித்த பிறகு புகைப்படம் சேர்க்க முடியாது. பணி முடிந்ததாகக் குறிக்கப்பட்டு உண்மையில் முடியவில்லை என்றால், \"இல்லை, சரியாகவில்லை\" என்பதைத் தட்டி மேல்முறையீடு செய்யுங்கள். அப்போது புகைப்படம் சேர்க்கலாம்.", "hi": "शिकायत जमा करने के बाद फ़ोटो नहीं जोड़ी जा सकती। अगर काम पूरा बताया गया पर हुआ नहीं, तो \"नहीं, ठीक नहीं हुआ\" दबाकर अपील करें। तब फ़ोटो जोड़ सकते हैं।", "bn": "অভিযোগ জমা দেওয়ার পর ছবি যোগ করা যায় না। কাজ শেষ বলা হলেও না হয়ে থাকলে \"না, ঠিক হয়নি\" চেপে আপিল করুন। তখন ছবি যোগ করতে পারবেন।", "en": "You can't add a photo after submitting your complaint. If it's marked fixed but the work isn't done, tap \"No, not fixed\" to appeal. You can then add a photo." },
    "appealPhotoAdd": { "ta": "மேல்முறையீட்டுக்குப் புகைப்படம் சேர்க்கவும்", "hi": "अपील के लिए फ़ोटो जोड़ें", "bn": "আপিলের জন্য ছবি যোগ করুন", "en": "Add a photo for your appeal" },
    "appealPhotoReplace": { "ta": "மேல்முறையீட்டுப் புகைப்படத்தை மாற்றவும்", "hi": "अपील की फ़ोटो बदलें", "bn": "আপিলের ছবি বদলান", "en": "Change your appeal photo" },
    "appealPhotoLabel": { "ta": "மேல்முறையீட்டுப் புகைப்படம்", "hi": "अपील की फ़ोटो", "bn": "আপিলের ছবি", "en": "Appeal photo" },
    "appealPhotoAdded": { "ta": "மேல்முறையீட்டுப் புகைப்படம் சேர்க்கப்பட்டது.", "hi": "अपील की फ़ोटो जुड़ गई।", "bn": "আপিলের ছবি যোগ হয়েছে।", "en": "Appeal photo added." },
    "photoLabel": { "ta": "புகைப்படம்", "hi": "फ़ोटो", "bn": "ছবি", "en": "Photo" },
    "signOut": {
      "ta": "வெளியேறு",
      "hi": "लॉग आउट",
      "bn": "লগ আউট",
      "en": "Sign out"
    },
    "hello": {
      "ta": "வணக்கம், {name}",
      "hi": "नमस्ते, {name}",
      "bn": "নমস্কার, {name}",
      "en": "Hello, {name}"
    },
    "demoHint": {
      "en": "Demo: Aadhaar \"test\", OTP \"60\""
    },
    "getOtp": {
      "ta": "OTP பெறுங்கள்",
      "hi": "OTP पाएँ",
      "bn": "OTP নিন",
      "en": "Get OTP"
    },
    "cont": {
      "ta": "தொடருங்கள்",
      "hi": "आगे बढ़ें",
      "bn": "এগিয়ে যান",
      "en": "Continue"
    },
    "yourName": { "ta": "உங்கள் பெயர் (விருப்பம்)", "hi": "आपका नाम (चाहें तो)", "bn": "আপনার নাম (চাইলে)", "en": "Your name (optional)" },
    "namePh": { "ta": "எ.கா. பிரியா", "hi": "जैसे प्रिया", "bn": "যেমন প্রিয়া", "en": "e.g. Priya" },
    "otpHint": { "ta": "டெமோ: OTP 000000 என்பதைப் பயன்படுத்துங்கள்", "hi": "डेमो: OTP 000000 डालिए", "bn": "ডেমো: OTP 000000 দিন", "en": "Demo: please use OTP 000000" },
    "badMobile": { "ta": "10 இலக்க மொபைல் எண்ணை உள்ளிடுங்கள்.", "hi": "10 अंकों का मोबाइल नंबर डालिए।", "bn": "১০ সংখ্যার মোবাইল নম্বর দিন।", "en": "Please enter a 10-digit mobile number." },
    "badOtp": { "ta": "OTP தவறு. 000000 என்பதைப் பயன்படுத்துங்கள்.", "hi": "OTP गलत है। 000000 डालिए।", "bn": "OTP ভুল। 000000 দিন।", "en": "Wrong OTP. Please use 000000." },
    "otpToast": {
      "ta": "OTP அனுப்பப்பட்டது",
      "hi": "OTP भेज दिया गया",
      "bn": "OTP পাঠানো হয়েছে",
      "en": "OTP sent"
    },
    "done": {
      "ta": "முடிந்தது",
      "hi": "हो गया",
      "bn": "হয়ে গেছে",
      "en": "Done"
    },
    "change": {
      "ta": "மாற்று",
      "hi": "बदलें",
      "bn": "বদলান",
      "en": "Change"
    },
    "filedTitle": {
      "en": "Your complaint is registered",
      "hi": "आपकी शिकायत दर्ज हो गई है",
      "ta": "உங்கள் புகார் பதிவு செய்யப்பட்டது",
      "bn": "আপনার অভিযোগ নথিভুক্ত হয়েছে"
    },
    "deptLabel": {
      "en": "Department",
      "hi": "विभाग",
      "ta": "துறை",
      "bn": "বিভাগ"
    },
    "numLabel": {
      "en": "Complaint number",
      "hi": "शिकायत नंबर",
      "ta": "புகார் எண்",
      "bn": "অভিযোগ নম্বর"
    },
    "stop": {
      "en": "Stop",
      "hi": "रोकें",
      "ta": "நிறுத்துங்கள்",
      "bn": "থামান"
    }
  };

  function t(key, lang, vars) {
    const entry = T[key];
    let s = entry ? (entry[lang] || entry.en) : key;
    if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(vars[k] == null ? '' : vars[k]);
    return s.replace(/\s+/g, ' ').trim();
  }
  const cat = (key, lang) => (CATEGORIES[key] || CATEGORIES.other)[lang] || CATEGORIES.other.en;
  const dept = (key, lang) => (DEPARTMENTS[key] || DEPARTMENTS.other)[lang] || DEPARTMENTS.other.en;
  const status = (key, lang) => (STATUS[key] || STATUS.received)[lang] || key;

  // "RA-1042" -> "R A, 1 0 4 2" so text-to-speech reads it digit by digit.
  const spellId = id => String(id).replace('-', '').replace(/^([A-Z]+)(\d+)$/, (_, a, d) => a.split('').join(' ') + ', ' + d.split('').join(' '));

  // Which script is the text mostly written in?
  function detectLang(text) {
    const counts = { hi: 0, ta: 0, bn: 0, en: 0 };
    for (const ch of text || '') {
      const c = ch.codePointAt(0);
      if (c >= 0x0900 && c <= 0x097f) counts.hi++;
      else if (c >= 0x0b80 && c <= 0x0bff) counts.ta++;
      else if (c >= 0x0980 && c <= 0x09ff) counts.bn++;
      else if (/[a-z]/i.test(ch)) counts.en++;
    }
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return best[1] > 0 ? best[0] : null;
  }

  // "Change language to English", "இங்கிலீஷுக்கு மாற்று", "हिंदी में बदलो" ... -> 'en' | 'ta' | 'hi' | 'bn' | null.
  // Pure keyword matching (no AI call, no cost). Only short sentences count, so a real complaint is never mistaken for a command.
  const LANG_WORDS = {
    en: ['english', 'இங்கிலீஷ்', 'இங்கிலிஷ்', 'ஆங்கிலம்', 'ஆங்கிலத்தி', 'इंग्लिश', 'अंग्रेजी', 'अंग्रेज़ी', 'ইংরেজি', 'ইংলিশ'],
    ta: ['tamil', 'தமிழ்', 'தமிழ', 'தமில்', 'तमिल', 'তামিল'],
    hi: ['hindi', 'हिंदी', 'हिन्दी', 'ஹிந்தி', 'இந்தி', 'হিন্দি'],
    bn: ['bengali', 'bangla', 'বাংলা', 'बांग्ला', 'பெங்காலி', 'வங்காள']
  };
  const SWITCH_SIGNS = ['change', 'switch', 'convert', 'set ', 'speak', 'talk', 'language', 'use ', 'make it', 'மாற்று', 'மாத்து', 'மாற்ற', 'மொழி', 'பேசு', 'பேச', 'बदल', 'भाषा', 'बोल', 'में चलाओ', 'বদল', 'পাল্ট', 'ভাষা', 'বল'];
  function languageCommand(text) {
    const t = String(text || '').toLowerCase().replace(/[.,!?।]/g, ' ').trim();
    if (!t || t.split(/\s+/).length > 12) return null;
    let best = null;
    for (const [l, words] of Object.entries(LANG_WORDS)) for (const w of words) {
      const i = t.indexOf(w.toLowerCase());
      if (i >= 0 && (!best || i < best.i)) best = { l, i };
    }
    if (!best) return null;
    const bare = t.split(/\s+/).length <= 2;           // just "English" / "தமிழ்"
    return bare || SWITCH_SIGNS.some(x => t.includes(x)) ? best.l : null;
  }
  const LANG_CHANGED = {
    en: 'Language changed to English.',
    ta: 'மொழி தமிழுக்கு மாற்றப்பட்டது.',
    hi: 'भाषा हिंदी में बदल दी गई है।',
    bn: 'ভাষা বাংলায় বদলানো হয়েছে।'
  };

  const API = { LEVELS, level, yesNo, languageCommand, LANG_CHANGED, LANGS, CATEGORIES, CATEGORY_ICONS, DEPARTMENTS, STATUS, T, t, cat, dept, status, spellId, detectLang };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.I18N = API;
})(typeof self !== 'undefined' ? self : this);
