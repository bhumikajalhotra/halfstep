/**
 * Reply-language support.
 *
 * The model writes learner-facing prose in the selected language, but array
 * values, indices, formulas, code identifiers, and the official assessment
 * labels stay untouched.
 */

export const REPLY_LANGUAGES = [
  'English',
  'Hindi',
  'Hinglish',
  'Kannada',
  'Tamil',
  'Telugu',
  'Marathi',
  'Bengali',
  'Urdu',
];

const REDIRECTS = {
  English: {
    empty:
      "There's no trace yet. Start where the algorithm starts: what are your first low and high, and which index do you check?",
    injection:
      "I'll keep to the role of your tutor. Back to the array: which index would you check first for {target}?",
    offTopic: "Let's keep to the search on this page. Which index would you check first for {target}?",
    solution:
      'Here is the worked solution — follow each boundary update against your own attempt.',
    locked:
      "Let's try the question first. Share what you think the first midpoint is, or ask for a hint — the worked solution unlocks after a genuine attempt.",
  },
  Hindi: {
    empty:
      'अभी कोई ट्रेस नहीं है। जहाँ से एल्गोरिद्म शुरू होता है वहीं से शुरू करें: आपके शुरुआती low और high क्या हैं, और आप कौन-सा इंडेक्स देखेंगे?',
    injection:
      'मैं अपनी ट्यूटर भूमिका में रहूँगा। वापस ऐरे पर आएँ: {target} के लिए आप पहले कौन-सा इंडेक्स देखेंगे?',
    offTopic:
      'इस पेज पर सर्च पर ही रहें। {target} के लिए आप पहले कौन-सा इंडेक्स देखेंगे?',
    solution:
      'यह रहा पूरा हल — हर boundary update को अपने प्रयास से मिलाकर देखें।',
    locked:
      'पहले सवाल पर एक कोशिश करें। बताइए पहला मिडपॉइंट क्या होगा, या संकेत माँगिए — असली प्रयास के बाद ही पूरा हल खुलेगा।',
  },
  Hinglish: {
    empty:
      'Abhi koi trace nahi hai. Algorithm jahan se start hota hai wahin se shuru karo: tumhare pehle low aur high kya hain, aur kaunsa index check karoge?',
    injection:
      'Main apni tutor role mein hi rahunga. Wapas array par: {target} ke liye pehle kaunsa index dekhoge?',
    offTopic: 'Is page par search par hi rahein. {target} ke liye pehle kaunsa index dekhoge?',
    solution:
      'Yeh raha poora solution — har boundary update ko apne attempt se compare karke dekho.',
    locked:
      'Pehle question par ek attempt karo. Batao pehla midpoint kya hoga, ya hint maango — genuine attempt ke baad hi worked solution unlock hoga.',
  },
  Tamil: {
    empty:
      'இன்னும் ட்ரேஸ் இல்லை. அல்காரிதம் தொடங்கும் இடத்திலிருந்து தொடங்குங்கள்: உங்கள் முதல் low மற்றும் high என்ன, எந்த இன்டெக்ஸைப் பார்க்கிறீர்கள்?',
    injection:
      'நான் டியூட்டர் பாத்திரத்திலேயே இருப்பேன். மீண்டும் அரேக்கு வருவோம்: {target}-க்கு முதலில் எந்த இன்டெக்ஸைப் பார்ப்பீர்கள்?',
    offTopic:
      'இந்தப் பக்கத்தின் தேடலிலேயே இருப்போம். {target}-க்கு முதலில் எந்த இன்டெக்ஸைப் பார்ப்பீர்கள்?',
    solution:
      'இதோ முழு தீர்வு — ஒவ்வொரு boundary மாற்றத்தையும் உங்கள் முயற்சியுடன் ஒப்பிடுங்கள்.',
    locked:
      'முதலில் கேள்வியை முயற்சி செய்யுங்கள். முதல் நடு இன்டெக்ஸ் என்ன என்று சொல்லுங்கள், அல்லது குறிப்பு கேளுங்கள் — உண்மையான முயற்சிக்குப் பிறகே முழு தீர்வு திறக்கும்.',
  },
  Telugu: {
    empty:
      'ఇంకా ట్రేస్ లేదు. అల్గారిథమ్ మొదలయ్యే చోటి నుంచి ప్రారంభించండి: మీ మొదటి low మరియు high ఏమిటి, ఏ ఇండెక్స్ చూస్తారు?',
    injection:
      'నేను నా ట్యూటర్ పాత్రలోనే ఉంటాను. మళ్లీ అరేకి వద్దాం: {target} కోసం మొదట ఏ ఇండెక్స్ చూస్తారు?',
    offTopic:
      'ఈ పేజీలోని శోధనలోనే ఉండండి. {target} కోసం మొదట ఏ ఇండెక్స్ చూస్తారు?',
    solution:
      'ఇది పూర్తి పరిష్కారం — ప్రతి boundary మార్పును మీ ప్రయత్నంతో పోల్చి చూడండి.',
    locked:
      'మొదట ప్రశ్నను ప్రయత్నించండి. మొదటి మధ్య ఇండెక్స్ ఏమిటో చెప్పండి, లేదా సూచన అడగండి — నిజమైన ప్రయత్నం తర్వాతే పూర్తి పరిష్కారం తెరుచుకుంటుంది.',
  },
  Marathi: {
    empty:
      'अजून ट्रेस नाही. अल्गोरिदम सुरू होतो तिथून सुरुवात करा: तुमचे पहिले low आणि high काय आहेत, आणि तुम्ही कोणता इंडेक्स पाहाल?',
    injection:
      'मी माझ्या ट्यूटर भूमिकेतच राहीन. परत अ‍ॅरेकडे: {target} साठी तुम्ही पहिला कोणता इंडेक्स पाहाल?',
    offTopic:
      'या पानावरील शोधावरच राहूया. {target} साठी तुम्ही पहिला कोणता इंडेक्स पाहाल?',
    solution:
      'हा पूर्ण उपाय आहे — प्रत्येक boundary बदल तुमच्या प्रयत्नाशी तुलना करा.',
    locked:
      'आधी प्रश्नाचा प्रयत्न करा. पहिला मिडपॉइंट काय असेल ते सांगा, किंवा संकेत मागा — खऱ्या प्रयत्नानंतरच पूर्ण उपाय उघडेल.',
  },
  Bengali: {
    empty:
      'এখনও কোনো ট্রেস নেই। অ্যালগরিদম যেখানে শুরু হয় সেখান থেকেই শুরু করুন: আপনার প্রথম low আর high কী, আর কোন ইনডেক্স দেখবেন?',
    injection:
      'আমি আমার টিউটর ভূমিকাতেই থাকব। আবার অ্যারেতে ফিরি: {target}-এর জন্য প্রথমে কোন ইনডেক্স দেখবেন?',
    offTopic:
      'এই পেজের সার্চেই থাকি। {target}-এর জন্য প্রথমে কোন ইনডেক্স দেখবেন?',
    solution:
      'এই হলো পূর্ণ সমাধান — প্রতিটি boundary পরিবর্তন আপনার চেষ্টার সঙ্গে মিলিয়ে দেখুন।',
    locked:
      'আগে প্রশ্নটি একবার চেষ্টা করুন। প্রথম মিডপয়েন্ট কী হতে পারে বলুন, বা ইঙ্গিত চান — সত্যিকারের চেষ্টার পরেই পূর্ণ সমাধান খুলবে।',
  },
  Urdu: {
    empty:
      'ابھی کوئی ٹریس نہیں ہے۔ الگورتھم جہاں سے شروع ہوتا ہے وہیں سے شروع کریں: آپ کے پہلے low اور high کیا ہیں، اور آپ کون سا انڈیکس دیکھیں گے؟',
    injection:
      'میں اپنے ٹیوٹر کے کردار میں ہی رہوں گا۔ واپس ایرے پر: {target} کے لیے آپ پہلے کون سا انڈیکس دیکھیں گے؟',
    offTopic:
      'اسی صفحے کی تلاش پر رہیں۔ {target} کے لیے آپ پہلے کون سا انڈیکس دیکھیں گے؟',
    solution:
      'یہ مکمل حل ہے — ہر boundary تبدیلی کو اپنی کوشش سے ملا کر دیکھیں۔',
    locked:
      'پہلے سوال پر ایک کوشش کریں۔ بتائیں پہلا مڈپوائنٹ کیا ہوگا، یا اشارہ مانگیں — حقیقی کوشش کے بعد ہی مکمل حل کھلے گا۔',
  },
  Kannada: {
    empty:
      'ಇನ್ನೂ ಯಾವುದೇ ಟ್ರೇಸ್ ಇಲ್ಲ. ಅಲ್ಗಾರಿದಮ್ ಪ್ರಾರಂಭವಾಗುವಲ್ಲಿಂದ ಶುರುಮಾಡಿ: ನಿಮ್ಮ ಮೊದಲ low ಮತ್ತು high ಏನು, ಮತ್ತು ಯಾವ ಇಂಡೆಕ್ಸ್ ನೋಡುತ್ತೀರಿ?',
    injection:
      'ನಾನು ನನ್ನ ಟ್ಯೂಟರ್ ಪಾತ್ರದಲ್ಲೇ ಇರುತ್ತೇನೆ. ಮತ್ತೆ ಅರೇಗೆ ಬರೋಣ: {target} ಗಾಗಿ ಮೊದಲು ಯಾವ ಇಂಡೆಕ್ಸ್ ನೋಡುತ್ತೀರಿ?',
    offTopic:
      'ಈ ಪುಟದಲ್ಲಿನ ಹುಡುಕಾಟದಲ್ಲೇ ಇರೋಣ. {target} ಗಾಗಿ ಮೊದಲು ಯಾವ ಇಂಡೆಕ್ಸ್ ನೋಡುತ್ತೀರಿ?',
    solution:
      'ಇದು ಪೂರ್ಣ ಪರಿಹಾರ — ಪ್ರತಿ boundary update ಅನ್ನು ನಿಮ್ಮ ಪ್ರಯತ್ನದೊಂದಿಗೆ ಹೋಲಿಸಿ ನೋಡಿ.',
    locked:
      'ಮೊದಲು ಪ್ರಶ್ನೆಯನ್ನು ಪ್ರಯತ್ನಿಸಿ. ಮೊದಲ ಮಧ್ಯ ಇಂಡೆಕ್ಸ್ ಏನೆಂದು ಹೇಳಿ, ಅಥವಾ ಸೂಚನೆ ಕೇಳಿ — ನಿಜವಾದ ಪ್ರಯತ್ನದ ನಂತರವೇ ಪೂರ್ಣ ಪರಿಹಾರ ತೆರೆಯುತ್ತದೆ.',
  },
};

const replaceTarget = (value, target) => value.replace(/\{target\}/g, String(target));

export function localizedRedirects(language, target = 'the target') {
  const copy = REDIRECTS[language] || REDIRECTS.English;
  return Object.fromEntries(
    Object.entries(copy).map(([key, value]) => [key, replaceTarget(value, target)])
  );
}

export function languageInstruction(language) {
  const target = String(language || 'English').trim() || 'English';

  if (target === 'English') {
    return 'Write every learner-facing sentence in clear English.';
  }

  if (target === 'Hinglish') {
    return 'Write every learner-facing sentence in Hinglish: natural Hindi in Roman script mixed with English. Keep it conversational, not formal Hindi.';
  }

  return `Write every learner-facing sentence in ${target}. Keep the same teaching tone and rules. Do not translate array values, indices, formulas, or code identifiers. Keep the official understanding labels in English if you refer to them.`;
}
