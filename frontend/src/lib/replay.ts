import type { Exercise, Solution } from '../types';

export type ReplayKind =
  | 'init-low'
  | 'init-high'
  | 'condition'
  | 'mid'
  | 'lookup'
  | 'compare'
  | 'action-low'
  | 'action-high'
  | 'found'
  | 'absent';

export interface ReplayStep {
  id: string;
  kind: ReplayKind;
  iteration: number;
  title: string;
  calculation: string;
  low: number | null;
  high: number | null;
  mid: number | null;
  value: number | null;
  inspected: number;
  liveLow: number;
  liveHigh: number;
  comparison?: 'less' | 'greater' | 'equal';
  found: boolean;
}

interface TextParams {
  low: number | null;
  high: number | null;
  mid: number | null;
  value: number | null;
  target: number;
  inspected: number;
}

type TextFn = (params: TextParams) => string;

interface Templates {
  initLow: TextFn;
  initHigh: TextFn;
  condition: TextFn;
  mid: TextFn;
  lookup: TextFn;
  less: TextFn;
  greater: TextFn;
  equal: TextFn;
  actionLow: TextFn;
  actionHigh: TextFn;
  found: TextFn;
}

const ENGLISH: Templates = {
  initLow: ({ low }) => `Start at the first index: low = ${low}.`,
  initHigh: ({ high }) =>
    `The last index is high = ${high}, so the search begins with the whole array.`,
  condition: ({ low, high }) =>
    `The range is still valid because low is not greater than high: ${low} ≤ ${high}.`,
  mid: ({ low, high, mid }) =>
    `Take the middle of the current range, rounding down: floor((${low} + ${high}) / 2) = ${mid}.`,
  lookup: ({ mid, value, inspected }) =>
    `Read the midpoint: A[${mid}] = ${value}. This is middle element ${inspected} of the trace.`,
  less: ({ value, target }) =>
    `${value} is smaller than ${target}, so everything up to the midpoint can be discarded.`,
  greater: ({ value, target }) =>
    `${value} is larger than ${target}, so everything from the midpoint onward can be discarded.`,
  equal: ({ value, target }) =>
    `${value} equals ${target}, so the search stops here.`,
  actionLow: ({ mid, low, high }) =>
    `Move low past the midpoint: low = ${mid} + 1 = ${low}. The new range is [${low}, ${high}].`,
  actionHigh: ({ mid, low, high }) =>
    `Move high before the midpoint: high = ${mid} − 1 = ${high}. The new range is [${low}, ${high}].`,
  found: ({ mid, inspected }) =>
    `The target is at index ${mid}, after ${inspected} middle elements were inspected.`,
};

const HINDI: Templates = {
  initLow: ({ low }) => `पहले इंडेक्स से शुरू करें: low = ${low}।`,
  initHigh: ({ high }) =>
    `आखिरी इंडेक्स high = ${high} है, इसलिए खोज पूरे ऐरे से शुरू होती है।`,
  condition: ({ low, high }) =>
    `रेंज अभी मान्य है क्योंकि low, high से बड़ा नहीं है: ${low} ≤ ${high}।`,
  mid: ({ low, high, mid }) =>
    `मौजूदा रेंज का बीच लें, नीचे की ओर पूर्णांक करें: floor((${low} + ${high}) / 2) = ${mid}।`,
  lookup: ({ mid, value, inspected }) =>
    `मिड पर वैल्यू पढ़ें: A[${mid}] = ${value}। यह ट्रेस का ${inspected}वाँ मिड एलिमेंट है।`,
  less: ({ value, target }) =>
    `${value}, ${target} से छोटा है, इसलिए मिड तक के सभी इंडेक्स छोड़े जा सकते हैं।`,
  greater: ({ value, target }) =>
    `${value}, ${target} से बड़ा है, इसलिए मिड से आगे के सभी इंडेक्स छोड़े जा सकते हैं।`,
  equal: ({ value, target }) => `${value} और ${target} बराबर हैं, इसलिए खोज यहीं रुक जाती है।`,
  actionLow: ({ mid, low, high }) =>
    `low को मिड के आगे बढ़ाएँ: low = ${mid} + 1 = ${low}। नई रेंज [${low}, ${high}] है।`,
  actionHigh: ({ mid, low, high }) =>
    `high को मिड से पहले लाएँ: high = ${mid} − 1 = ${high}। नई रेंज [${low}, ${high}] है।`,
  found: ({ mid, inspected }) =>
    `टारगेट इंडेक्स ${mid} पर मिला, ${inspected} मिड एलिमेंट देखने के बाद।`,
};

const HINGLISH: Templates = {
  initLow: ({ low }) => `Pehle index se shuru karo: low = ${low}.`,
  initHigh: ({ high }) =>
    `Aakhri index high = ${high} hai, isliye search poore array se shuru hoti hai.`,
  condition: ({ low, high }) =>
    `Range abhi valid hai kyunki low high se bada nahi hai: ${low} ≤ ${high}.`,
  mid: ({ low, high, mid }) =>
    `Current range ka middle lo, floor karke: floor((${low} + ${high}) / 2) = ${mid}.`,
  lookup: ({ mid, value, inspected }) =>
    `Mid par value padho: A[${mid}] = ${value}. Yeh trace ka ${inspected}vaan middle element hai.`,
  less: ({ value, target }) =>
    `${value}, ${target} se chhota hai, isliye mid tak ke saare index discard kar sakte ho.`,
  greater: ({ value, target }) =>
    `${value}, ${target} se bada hai, isliye mid se aage ke saare index discard kar sakte ho.`,
  equal: ({ value, target }) => `${value} aur ${target} equal hain, isliye search yahin ruk jaati hai.`,
  actionLow: ({ mid, low, high }) =>
    `low ko mid ke aage badhao: low = ${mid} + 1 = ${low}. Nayi range [${low}, ${high}] hai.`,
  actionHigh: ({ mid, low, high }) =>
    `high ko mid se pehle lao: high = ${mid} − 1 = ${high}. Nayi range [${low}, ${high}] hai.`,
  found: ({ mid, inspected }) =>
    `Target index ${mid} par mila, ${inspected} middle elements dekhne ke baad.`,
};

const KANNADA: Templates = {
  initLow: ({ low }) => `ಮೊದಲ ಇಂಡೆಕ್ಸ್‌ನಿಂದ ಪ್ರಾರಂಭಿಸಿ: low = ${low}.`,
  initHigh: ({ high }) =>
    `ಕೊನೆಯ ಇಂಡೆಕ್ಸ್ high = ${high}, ಆದ್ದರಿಂದ ಹುಡುಕಾಟ ಇಡೀ ಅರೇಯಿಂದ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ.`,
  condition: ({ low, high }) =>
    `low, high ಗಿಂತ ದೊಡ್ಡದಲ್ಲದ ಕಾರಣ ವ್ಯಾಪ್ತಿ ಇನ್ನೂ ಮಾನ್ಯವಾಗಿದೆ: ${low} ≤ ${high}.`,
  mid: ({ low, high, mid }) =>
    `ಪ್ರಸ್ತುತ ವ್ಯಾಪ್ತಿಯ ಮಧ್ಯ ತೆಗೆದುಕೊಳ್ಳಿ, ಕೆಳಕ್ಕೆ ಪೂರ್ಣಾಂಕ ಮಾಡಿ: floor((${low} + ${high}) / 2) = ${mid}.`,
  lookup: ({ mid, value, inspected }) =>
    `ಮಧ್ಯದ ಮೌಲ್ಯ ಓದಿ: A[${mid}] = ${value}. ಇದು ಟ್ರೇಸ್‌ನ ${inspected}ನೇ ಮಧ್ಯ ಅಂಶ.`,
  less: ({ value, target }) =>
    `${value}, ${target} ಗಿಂತ ಚಿಕ್ಕದು, ಆದ್ದರಿಂದ ಮಧ್ಯದವರೆಗಿನ ಎಲ್ಲಾ ಇಂಡೆಕ್ಸ್‌ಗಳನ್ನು ತ್ಯಜಿಸಬಹುದು.`,
  greater: ({ value, target }) =>
    `${value}, ${target} ಗಿಂತ ದೊಡ್ಡದು, ಆದ್ದರಿಂದ ಮಧ್ಯದಿಂದ ಮುಂದಿನ ಎಲ್ಲಾ ಇಂಡೆಕ್ಸ್‌ಗಳನ್ನು ತ್ಯಜಿಸಬಹುದು.`,
  equal: ({ value, target }) =>
    `${value} ಮತ್ತು ${target} ಸಮವಾಗಿವೆ, ಆದ್ದರಿಂದ ಹುಡುಕಾಟ ಇಲ್ಲೇ ನಿಲ್ಲುತ್ತದೆ.`,
  actionLow: ({ mid, low, high }) =>
    `low ಅನ್ನು ಮಧ್ಯದ ಆಚೆಗೆ ಸರಿಸಿ: low = ${mid} + 1 = ${low}. ಹೊಸ ವ್ಯಾಪ್ತಿ [${low}, ${high}].`,
  actionHigh: ({ mid, low, high }) =>
    `high ಅನ್ನು ಮಧ್ಯದ ಮೊದಲು ಸರಿಸಿ: high = ${mid} − 1 = ${high}. ಹೊಸ ವ್ಯಾಪ್ತಿ [${low}, ${high}].`,
  found: ({ mid, inspected }) =>
    `ಗುರಿ ಇಂಡೆಕ್ಸ್ ${mid} ನಲ್ಲಿ ಸಿಕ್ಕಿತು, ${inspected} ಮಧ್ಯ ಅಂಶಗಳ ನಂತರ.`,
};

const TAMIL: Templates = {
  initLow: ({ low }) => `முதல் இன்டெக்ஸில் தொடங்குங்கள்: low = ${low}.`,
  initHigh: ({ high }) =>
    `கடைசி இன்டெக்ஸ் high = ${high}, எனவே தேடல் முழு அரேயிலிருந்து தொடங்குகிறது.`,
  condition: ({ low, high }) =>
    `low, high-ஐ விட பெரியதல்ல, எனவே வரம்பு இன்னும் செல்லுபடியாகும்: ${low} ≤ ${high}.`,
  mid: ({ low, high, mid }) =>
    `தற்போதைய வரம்பின் நடுவை எடுத்து கீழே முழு எண்ணாக்குங்கள்: floor((${low} + ${high}) / 2) = ${mid}.`,
  lookup: ({ mid, value, inspected }) =>
    `நடுவில் உள்ள மதிப்பைப் படியுங்கள்: A[${mid}] = ${value}. இது ட்ரேஸின் ${inspected}வது நடு உறுப்பு.`,
  less: ({ value, target }) =>
    `${value}, ${target}-ஐ விட சிறியது, எனவே நடு வரை உள்ள இன்டெக்ஸ்களை நீக்கலாம்.`,
  greater: ({ value, target }) =>
    `${value}, ${target}-ஐ விட பெரியது, எனவே நடுவிலிருந்து மேல் உள்ள இன்டெக்ஸ்களை நீக்கலாம்.`,
  equal: ({ value, target }) =>
    `${value} மற்றும் ${target} சமம், எனவே தேடல் இங்கே நிற்கிறது.`,
  actionLow: ({ mid, low, high }) =>
    `low-ஐ நடுவுக்கு அப்பால் நகர்த்துங்கள்: low = ${mid} + 1 = ${low}. புதிய வரம்பு [${low}, ${high}].`,
  actionHigh: ({ mid, low, high }) =>
    `high-ஐ நடுவுக்கு முன் நகர்த்துங்கள்: high = ${mid} − 1 = ${high}. புதிய வரம்பு [${low}, ${high}].`,
  found: ({ mid, inspected }) =>
    `இலக்கு இன்டெக்ஸ் ${mid} இல் கிடைத்தது, ${inspected} நடு உறுப்புகளுக்குப் பிறகு.`,
};

const TELUGU: Templates = {
  initLow: ({ low }) => `మొదటి ఇండెక్స్ నుంచి ప్రారంభించండి: low = ${low}.`,
  initHigh: ({ high }) =>
    `చివరి ఇండెక్స్ high = ${high}, కాబట్టి శోధన మొత్తం అరే నుంచి ప్రారంభమవుతుంది.`,
  condition: ({ low, high }) =>
    `low, high కంటే పెద్దది కాదు, కాబట్టి పరిధి ఇంకా చెల్లుబాటు అవుతుంది: ${low} ≤ ${high}.`,
  mid: ({ low, high, mid }) =>
    `ప్రస్తుత పరిధి మధ్యను తీసుకోండి, క్రిందికి పూర్ణాంకం చేయండి: floor((${low} + ${high}) / 2) = ${mid}.`,
  lookup: ({ mid, value, inspected }) =>
    `మధ్య విలువను చదవండి: A[${mid}] = ${value}. ఇది ట్రేస్‌లో ${inspected}వ మధ్య మూలకం.`,
  less: ({ value, target }) =>
    `${value}, ${target} కంటే చిన్నది, కాబట్టి మధ్య వరకు ఉన్న ఇండెక్స్‌లను తొలగించవచ్చు.`,
  greater: ({ value, target }) =>
    `${value}, ${target} కంటే పెద్దది, కాబట్టి మధ్య నుంచి ముందు ఉన్న ఇండెక్స్‌లను తొలగించవచ్చు.`,
  equal: ({ value, target }) =>
    `${value} మరియు ${target} సమానం, కాబట్టి శోధన ఇక్కడే ఆగుతుంది.`,
  actionLow: ({ mid, low, high }) =>
    `low ను మధ్య దాటి కదిలించండి: low = ${mid} + 1 = ${low}. కొత్త పరిధి [${low}, ${high}].`,
  actionHigh: ({ mid, low, high }) =>
    `high ను మధ్య ముందు కదిలించండి: high = ${mid} − 1 = ${high}. కొత్త పరిధి [${low}, ${high}].`,
  found: ({ mid, inspected }) =>
    `లక్ష్యం ఇండెక్స్ ${mid} వద్ద దొరికింది, ${inspected} మధ్య మూలకాల తర్వాత.`,
};

const MARATHI: Templates = {
  initLow: ({ low }) => `पहिल्या इंडेक्सपासून सुरुवात करा: low = ${low}.`,
  initHigh: ({ high }) =>
    `शेवटचा इंडेक्स high = ${high} आहे, म्हणून शोध संपूर्ण अ‍ॅरेपासून सुरू होतो.`,
  condition: ({ low, high }) =>
    `low हा high पेक्षा मोठा नाही, म्हणून रेंज अजून वैध आहे: ${low} ≤ ${high}.`,
  mid: ({ low, high, mid }) =>
    `सध्याच्या रेंजचा मध्यभाग घ्या, खाली पूर्णांक करा: floor((${low} + ${high}) / 2) = ${mid}.`,
  lookup: ({ mid, value, inspected }) =>
    `मध्यभागी असलेली व्हॅल्यू वाचा: A[${mid}] = ${value}. हा ट्रेसचा ${inspected}वा मधला घटक आहे.`,
  less: ({ value, target }) =>
    `${value} हे ${target} पेक्षा लहान आहे, म्हणून मध्यापर्यंतचे सर्व इंडेक्स वगळता येतात.`,
  greater: ({ value, target }) =>
    `${value} हे ${target} पेक्षा मोठे आहे, म्हणून मध्यापासून पुढचे सर्व इंडेक्स वगळता येतात.`,
  equal: ({ value, target }) =>
    `${value} आणि ${target} समान आहेत, म्हणून शोध इथेच थांबतो.`,
  actionLow: ({ mid, low, high }) =>
    `low मध्याच्या पुढे न्या: low = ${mid} + 1 = ${low}. नवीन रेंज [${low}, ${high}].`,
  actionHigh: ({ mid, low, high }) =>
    `high मध्याच्या आधी आणा: high = ${mid} − 1 = ${high}. नवीन रेंज [${low}, ${high}].`,
  found: ({ mid, inspected }) =>
    `टार्गेट इंडेक्स ${mid} वर सापडले, ${inspected} मधल्या घटकांनंतर.`,
};

const BENGALI: Templates = {
  initLow: ({ low }) => `প্রথম ইনডেক্স থেকে শুরু করুন: low = ${low}.`,
  initHigh: ({ high }) =>
    `শেষ ইনডেক্স high = ${high}, তাই খোঁজ পুরো অ্যারে থেকে শুরু হয়।`,
  condition: ({ low, high }) =>
    `low, high-এর চেয়ে বড় নয়, তাই রেঞ্জ এখনও বৈধ: ${low} ≤ ${high}.`,
  mid: ({ low, high, mid }) =>
    `বর্তমান রেঞ্জের মাঝখান নিন, নিচের দিকে পূর্ণসংখ্যা করুন: floor((${low} + ${high}) / 2) = ${mid}.`,
  lookup: ({ mid, value, inspected }) =>
    `মাঝখানের মান পড়ুন: A[${mid}] = ${value}. এটি ট্রেসের ${inspected}তম মধ্যভাগের উপাদান।`,
  less: ({ value, target }) =>
    `${value}, ${target}-এর চেয়ে ছোট, তাই মাঝ পর্যন্ত সব ইনডেক্স বাদ দেওয়া যায়।`,
  greater: ({ value, target }) =>
    `${value}, ${target}-এর চেয়ে বড়, তাই মাঝ থেকে পরের সব ইনডেক্স বাদ দেওয়া যায়।`,
  equal: ({ value, target }) => `${value} ও ${target} সমান, তাই খোঁজ এখানেই থামে।`,
  actionLow: ({ mid, low, high }) =>
    `low-কে মাঝের পরে সরান: low = ${mid} + 1 = ${low}. নতুন রেঞ্জ [${low}, ${high}].`,
  actionHigh: ({ mid, low, high }) =>
    `high-কে মাঝের আগে আনুন: high = ${mid} − 1 = ${high}. নতুন রেঞ্জ [${low}, ${high}].`,
  found: ({ mid, inspected }) =>
    `লক্ষ্য ইনডেক্স ${mid}-এ পাওয়া গেল, ${inspected}টি মধ্যভাগের উপাদান দেখার পরে।`,
};

const URDU: Templates = {
  initLow: ({ low }) => `پہلے انڈیکس سے شروع کریں: low = ${low}۔`,
  initHigh: ({ high }) =>
    `آخری انڈیکس high = ${high} ہے، اس لیے تلاش پورے ایرے سے شروع ہوتی ہے۔`,
  condition: ({ low, high }) =>
    `low، high سے بڑا نہیں، اس لیے رینج اب بھی درست ہے: ${low} ≤ ${high}۔`,
  mid: ({ low, high, mid }) =>
    `موجودہ رینج کا درمیان لیں، نیچے پورے عدد میں لائیں: floor((${low} + ${high}) / 2) = ${mid}۔`,
  lookup: ({ mid, value, inspected }) =>
    `درمیان کی ویلیو پڑھیں: A[${mid}] = ${value}۔ یہ ٹریس کا ${inspected}واں درمیانی عنصر ہے۔`,
  less: ({ value, target }) =>
    `${value}، ${target} سے چھوٹی ہے، اس لیے درمیان تک کے سب انڈیکس چھوڑ سکتے ہیں۔`,
  greater: ({ value, target }) =>
    `${value}، ${target} سے بڑی ہے، اس لیے درمیان سے آگے کے سب انڈیکس چھوڑ سکتے ہیں۔`,
  equal: ({ value, target }) => `${value} اور ${target} برابر ہیں، اس لیے تلاش یہیں رک جاتی ہے۔`,
  actionLow: ({ mid, low, high }) =>
    `low کو درمیان سے آگے بڑھائیں: low = ${mid} + 1 = ${low}۔ نئی رینج [${low}, ${high}]۔`,
  actionHigh: ({ mid, low, high }) =>
    `high کو درمیان سے پہلے لائیں: high = ${mid} − 1 = ${high}۔ نئی رینج [${low}, ${high}]۔`,
  found: ({ mid, inspected }) =>
    `ہدف انڈیکس ${mid} پر ملا، ${inspected} درمیانی عناصر کے بعد۔`,
};

const TEMPLATES: Record<string, Templates> = {
  English: ENGLISH,
  Hindi: HINDI,
  Hinglish: HINGLISH,
  Kannada: KANNADA,
  Tamil: TAMIL,
  Telugu: TELUGU,
  Marathi: MARATHI,
  Bengali: BENGALI,
  Urdu: URDU,
};

const ABSENT: Record<string, TextFn> = {
  English: ({ low, high, inspected }) =>
    `The range is empty because low (${low}) is greater than high (${high}). The loop stops and the target is absent after ${inspected} middle ${
      inspected === 1 ? 'element was' : 'elements were'
    } inspected.`,
  Hindi: ({ low, high, inspected }) =>
    `रेंज खाली है क्योंकि low (${low}) high (${high}) से बड़ा है। लूप रुक जाता है और ${inspected} मिड एलिमेंट देखने के बाद टारगेट अनुपस्थित है।`,
  Hinglish: ({ low, high, inspected }) =>
    `Range khaali hai kyunki low (${low}) high (${high}) se bada hai. Loop ruk jaata hai aur ${inspected} middle elements dekhne ke baad target absent hai.`,
  Kannada: ({ low, high, inspected }) =>
    `low (${low}) high (${high}) ಗಿಂತ ದೊಡ್ಡದಾಗಿರುವುದರಿಂದ ವ್ಯಾಪ್ತಿ ಖಾಲಿಯಾಗಿದೆ. ಲೂಪ್ ನಿಲ್ಲುತ್ತದೆ ಮತ್ತು ${inspected} ಮಧ್ಯ ಅಂಶಗಳ ನಂತರ ಗುರಿ ಇಲ್ಲ.`,
  Tamil: ({ low, high, inspected }) =>
    `low (${low}) high (${high})-ஐ விட பெரியதால் வரம்பு காலியாக உள்ளது. லூப் நிற்கிறது; ${inspected} நடு உறுப்புகளுக்குப் பிறகு இலக்கு இல்லை.`,
  Telugu: ({ low, high, inspected }) =>
    `low (${low}) high (${high}) కంటే పెద్దది కాబట్టి పరిధి ఖాళీగా ఉంది. లూప్ ఆగుతుంది; ${inspected} మధ్య మూలకాల తర్వాత లక్ష్యం లేదు.`,
  Marathi: ({ low, high, inspected }) =>
    `low (${low}) high (${high}) पेक्षा मोठा असल्याने रेंज रिकामी आहे. लूप थांबतो आणि ${inspected} मधल्या घटकांनंतर टार्गेट नाही.`,
  Bengali: ({ low, high, inspected }) =>
    `low (${low}) high (${high})-এর চেয়ে বড় হওয়ায় রেঞ্জ খালি। লুপ থামে এবং ${inspected}টি মধ্যভাগের উপাদান দেখার পরে লক্ষ্য অনুপস্থিত।`,
  Urdu: ({ low, high, inspected }) =>
    `low (${low}) high (${high}) سے بڑا ہے، اس لیے رینج خالی ہے۔ لوپ رک جاتا ہے اور ${inspected} درمیانی عناصر کے بعد ہدف موجود نہیں۔`,
};

export function replayExplanation(
  step: ReplayStep,
  language: string,
  target: number
): string {
  const templates = TEMPLATES[language] ?? ENGLISH;
  const params: TextParams = {
    low: step.low,
    high: step.high,
    mid: step.mid,
    value: step.value,
    target,
    inspected: step.inspected,
  };

  switch (step.kind) {
    case 'init-low':
      return templates.initLow(params);
    case 'init-high':
      return templates.initHigh(params);
    case 'condition':
      return templates.condition(params);
    case 'mid':
      return templates.mid(params);
    case 'lookup':
      return templates.lookup(params);
    case 'compare':
      return step.comparison === 'less'
        ? templates.less(params)
        : step.comparison === 'greater'
          ? templates.greater(params)
          : templates.equal(params);
    case 'action-low':
      return templates.actionLow(params);
    case 'action-high':
      return templates.actionHigh(params);
    case 'found':
      return templates.found(params);
    case 'absent':
      return (ABSENT[language] ?? ABSENT.English)(params);
    default:
      return '';
  }
}

export function buildReplaySteps(practice: Exercise, solution: Solution): ReplayStep[] {
  const n = practice.array.length;
  const target = practice.target;
  const last = n - 1;
  const steps: ReplayStep[] = [];

  steps.push({
    id: 'init-low',
    kind: 'init-low',
    iteration: 0,
    title: 'Initialize low',
    calculation: 'low = 0',
    low: 0,
    high: null,
    mid: null,
    value: null,
    inspected: 0,
    liveLow: 0,
    liveHigh: last,
    found: false,
  });

  steps.push({
    id: 'init-high',
    kind: 'init-high',
    iteration: 0,
    title: 'Initialize high',
    calculation: `high = n − 1 = ${n} − 1 = ${last}`,
    low: 0,
    high: last,
    mid: null,
    value: null,
    inspected: 0,
    liveLow: 0,
    liveHigh: last,
    found: false,
  });

  let inspected = 0;

  for (const row of solution.iterations) {
    const { low, high, mid, value } = row;
    const base = { iteration: row.iteration, low, high, value };

    steps.push({
      ...base,
      id: `iter-${row.iteration}-condition`,
      kind: 'condition',
      title: 'Loop condition',
      calculation: `low ≤ high → ${low} ≤ ${high}`,
      mid: null,
      inspected,
      liveLow: low,
      liveHigh: high,
      found: false,
    });

    steps.push({
      ...base,
      id: `iter-${row.iteration}-mid`,
      kind: 'mid',
      title: 'Midpoint',
      calculation: `mid = floor((low + high) / 2) = floor((${low} + ${high}) / 2) = floor(${
        low + high
      } / 2) = ${mid}`,
      mid,
      value: null,
      inspected,
      liveLow: low,
      liveHigh: high,
      found: false,
    });

    inspected += 1;

    steps.push({
      ...base,
      id: `iter-${row.iteration}-lookup`,
      kind: 'lookup',
      title: 'Array lookup',
      calculation: `A[${mid}] = ${value}`,
      mid,
      inspected,
      liveLow: low,
      liveHigh: high,
      found: false,
    });

    const comparison: 'less' | 'greater' | 'equal' =
      value < target ? 'less' : value > target ? 'greater' : 'equal';

    steps.push({
      ...base,
      id: `iter-${row.iteration}-compare`,
      kind: 'compare',
      title: 'Compare',
      calculation:
        comparison === 'less'
          ? `A[mid] < target → ${value} < ${target}`
          : comparison === 'greater'
            ? `A[mid] > target → ${value} > ${target}`
            : `A[mid] = target → ${value} = ${target}`,
      mid,
      inspected,
      liveLow: low,
      liveHigh: high,
      comparison,
      found: false,
    });

    if (comparison === 'less') {
      const newLow = mid + 1;
      steps.push({
        ...base,
        id: `iter-${row.iteration}-action-low`,
        kind: 'action-low',
        title: 'Boundary update',
        calculation: `low = mid + 1 = ${mid} + 1 = ${newLow}`,
        low: newLow,
        high,
        mid: null,
        value: null,
        inspected,
        liveLow: newLow,
        liveHigh: high,
        found: false,
      });
    } else if (comparison === 'greater') {
      const newHigh = mid - 1;
      steps.push({
        ...base,
        id: `iter-${row.iteration}-action-high`,
        kind: 'action-high',
        title: 'Boundary update',
        calculation: `high = mid − 1 = ${mid} − 1 = ${newHigh}`,
        low,
        high: newHigh,
        mid: null,
        value: null,
        inspected,
        liveLow: low,
        liveHigh: newHigh,
        found: false,
      });
    } else {
      steps.push({
        ...base,
        id: `iter-${row.iteration}-found`,
        kind: 'found',
        title: 'Found',
        calculation: `A[${mid}] = ${value} = target`,
        mid,
        inspected,
        liveLow: low,
        liveHigh: high,
        found: true,
      });
    }
  }

  if (!solution.final.successful) {
    steps.push({
      id: 'absent',
      kind: 'absent',
      iteration: solution.iterations.length + 1,
      title: 'Final loop check',
      calculation: `low > high → ${solution.final.low} > ${solution.final.high}`,
      low: solution.final.low,
      high: solution.final.high,
      mid: null,
      value: null,
      inspected: solution.final.inspected,
      liveLow: solution.final.low,
      liveHigh: solution.final.high,
      found: false,
    });
  }

  return steps;
}
