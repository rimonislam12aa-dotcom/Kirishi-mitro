import { AppLanguage } from '../types/agri';

export type VoiceCommandIntent =
  | 'read-weather'
  | 'read-fertilizer'
  | 'read-crop'
  | 'read-points'
  | 'open-scanner'
  | 'open-tips'
  | 'open-calendar'
  | 'open-yield'
  | 'open-field-assistant'
  | 'open-news'
  | 'open-crops'
  | 'open-profile'
  | 'open-home'
  | 'stop-audio'
  | 'unknown';

export interface VoiceQuickCommandItem {
  intent: Exclude<VoiceCommandIntent, 'unknown'>;
  domain: 'crops' | 'weather' | 'alert' | 'yield' | 'voice';
  spokenExample: Record<AppLanguage, string>;
  label: Record<AppLanguage, string>;
  description: Record<AppLanguage, string>;
}

export const VOICE_QUICK_COMMANDS: VoiceQuickCommandItem[] = [
  {
    intent: 'read-weather',
    domain: 'weather',
    spokenExample: {
      bn: 'আবহাওয়া বলো',
      hi: 'मौसम बताओ',
      en: 'Tell weather',
    },
    label: {
      bn: 'আবহাওয়া ও বৃষ্টি শুনুন',
      hi: 'मौसम व बारिश सुनें',
      en: 'Hear Weather & Rain',
    },
    description: {
      bn: 'আজকের তাপমাত্রা, আর্দ্রতা ও সতর্কতা পড়ে শোনাবে',
      hi: 'आज का तापमान, नमी और अलर्ट पढ़कर सुनाएगा',
      en: 'Speaks today’s temperature, rain risk, and alerts',
    },
  },
  {
    intent: 'read-fertilizer',
    domain: 'crops',
    spokenExample: {
      bn: 'সারের সময়সূচি বলো',
      hi: 'खाद समय बताओ',
      en: 'Fertilizer schedule',
    },
    label: {
      bn: 'জিপিএস সার সময়সূচি শুনুন',
      hi: 'GPS खाद शेड्यूल सुनें',
      en: 'Hear GPS Fertilizer Plan',
    },
    description: {
      bn: 'স্থানীয় আবহাওয়া অনুযায়ী জৈব ও রাসায়নিক সারের পরিমাণ শোনাবে',
      hi: 'मौसम के अनुसार जैविक व रासायनिक खाद मात्रा सुनाएगा',
      en: 'Speaks GPS-weather organic and chemical fertilizer doses',
    },
  },
  {
    intent: 'open-scanner',
    domain: 'alert',
    spokenExample: {
      bn: 'রোগ স্ক্যান খোলো',
      hi: 'रोग स्कैन खोलो',
      en: 'Open disease scanner',
    },
    label: {
      bn: 'পাতার রোগ স্ক্যানার',
      hi: 'रोग स्कैनर खोलें',
      en: 'Open Leaf Scanner',
    },
    description: {
      bn: 'ক্যামেরা দিয়ে পাতার রোগ পরীক্ষার পেজে নিয়ে যাবে',
      hi: 'कैमरे से पत्ती की जांच पेज खोलेगा',
      en: 'Opens camera leaf diagnosis tool',
    },
  },
  {
    intent: 'open-tips',
    domain: 'crops',
    spokenExample: {
      bn: 'চাষের টিপস খোলো',
      hi: 'खेती टिप्स खोलो',
      en: 'Open crop tips',
    },
    label: {
      bn: 'ফসল চাষের টিপস ও সার',
      hi: 'फसल खेती टिप्स व खाद',
      en: 'Crop Tips & Fertilizer',
    },
    description: {
      bn: 'মৌসুমি ফসলের চাষ পদ্ধতি ও সার নির্দেশিকা খুলবে',
      hi: 'मौसमी खेती सलाह व खाद गाइड खोलेगा',
      en: 'Opens cultivation guides and fertilizer notes',
    },
  },
  {
    intent: 'open-calendar',
    domain: 'crops',
    spokenExample: {
      bn: 'ফসল পঞ্জিকা দেখাও',
      hi: 'फसल कैलेंडर दिखाओ',
      en: 'Open crop calendar',
    },
    label: {
      bn: 'ফসল পঞ্জিকা ও ধাপ',
      hi: 'फसल कैलेंडर व चरण',
      en: 'Crop Calendar & Stages',
    },
    description: {
      bn: 'রোপণ ও ফসল কাটার তারিখ ও ধাপভিত্তিক তালিকা খুলবে',
      hi: 'बुवाई व कटाई का समय और चरण दिखाएगा',
      en: 'Opens sowing schedule and growth stage checklist',
    },
  },
  {
    intent: 'open-yield',
    domain: 'yield',
    spokenExample: {
      bn: 'ফলন ও বালাই রাডার',
      hi: 'उपज व कीट रडार',
      en: 'Open yield radar',
    },
    label: {
      bn: 'ফলন পূর্বাভাস ও বালাই রাডার',
      hi: 'उपज व कीट रडार',
      en: 'Yield & Pest Radar',
    },
    description: {
      bn: 'জমির সম্ভাব্য ফলন হিসাব ও পোকার পূর্বাভাস খুলবে',
      hi: 'अनुमानित उपज व कीट खतरा रडार खोलेगा',
      en: 'Opens AI yield forecaster and regional pest radar',
    },
  },
  {
    intent: 'read-points',
    domain: 'yield',
    spokenExample: {
      bn: 'আমার পয়েন্ট ও ব্যাজ বলো',
      hi: 'मेरे अंक व बैज बताओ',
      en: 'My points and badges',
    },
    label: {
      bn: 'পয়েন্ট, পদবি ও ব্যাজ শুনুন',
      hi: 'अंक, स्तर व बैज सुनें',
      en: 'Hear Points & Badges',
    },
    description: {
      bn: 'আপনার বর্তমান কৃষক পদবি ও অর্জিত ব্যাজ পড়ে শোনাবে',
      hi: 'आपका किसान स्तर और अनलॉक बैज सुनाएगा',
      en: 'Speaks your current farmer rank, points, and badges',
    },
  },
  {
    intent: 'open-field-assistant',
    domain: 'voice',
    spokenExample: {
      bn: 'কৃষি হেল্পলাইন খোলো',
      hi: 'हेल्पलाइन खोलो',
      en: 'Open helpline assistant',
    },
    label: {
      bn: 'মাঠ সহায়ক ও ১৬১২৩ কল',
      hi: 'खेत सहायक व हेल्पलाइन',
      en: 'Field Assistant & Helpline',
    },
    description: {
      bn: 'সেচের সংকটকাল ও সরকারি কৃষি হেল্পলাইন খুলবে',
      hi: 'सिंचाई सलाह और सरकारी किसान हेल्पलाइन खोलेगा',
      en: 'Opens irrigation stages and farmer extension helplines',
    },
  },
];

const INTENT_RULES: { intent: Exclude<VoiceCommandIntent, 'unknown'>; keywords: string[] }[] = [
  {
    intent: 'stop-audio',
    keywords: ['চুপ', 'থামো', 'থামাও', 'বন্ধ', 'অডিও বন্ধ', 'बंद करो', 'रोको', 'चुप', 'stop', 'mute', 'silence', 'pause'],
  },
  {
    intent: 'read-weather',
    keywords: ['আবহাওয়া', 'আবহাওয়া', 'বৃষ্টি', 'তাপমাত্রা', 'বাতাস', 'abohawa', 'bristi', 'weather', 'rain', 'forecast', 'मौसम', 'बारिश', 'तापमान'],
  },
  {
    intent: 'read-crop',
    keywords: ['আমার ফসল', 'পরবর্তী ধাপ', 'বর্তমান ফসল', 'আমার খামার', 'amar fosol', 'active crop', 'my crop', 'next stage', 'मेरी फसल', 'अगला चरण'],
  },
  {
    intent: 'read-points',
    keywords: ['পয়েন্ট', 'পয়েন্ট', 'ব্যাজ', 'অর্জন', 'পুরস্কার', 'পদবি', 'লেভেল', 'point', 'points', 'badge', 'badges', 'level', 'score', 'अंक', 'बैज', 'पुरस्कार'],
  },
  {
    intent: 'open-scanner',
    keywords: ['রোগ', 'স্ক্যান', 'স্ক্যানার', 'পাতা', 'ছবি', 'পরীক্ষা', 'বিষ', 'স্প্রে', 'বালাইনাশক', 'rog', 'scan', 'scanner', 'disease', 'leaf', 'camera', 'spray', 'pesticide', 'रोग', 'स्कैन', 'पत्ती', 'स्प्रे', 'छिड़काव'],
  },
  {
    intent: 'read-fertilizer',
    keywords: [
      'সারের সময়',
      'সারের সময়',
      'সারের হিসাব',
      'জৈব সার',
      'রাসায়নিক সার',
      'রাসায়নিক সার',
      'সার প্রয়োগ',
      'সার প্রয়োগ',
      'সার দাও',
      'fertilizer',
      'urea',
      'compost',
      'organic',
      'खाद',
      'यूरिया',
    ],
  },
  {
    intent: 'open-calendar',
    keywords: ['পঞ্জিকা', 'সময়সূচি', 'সময়সূচি', 'ক্যালেন্ডার', 'রোপণ', 'ponjika', 'calendar', 'schedule', 'sowing', 'कैलेंडर', 'शेड्यूल'],
  },
  {
    intent: 'open-tips',
    keywords: ['টিপস', 'চাষ', 'পরামর্শ', 'tips', 'cultivation', 'tips kholo', 'खेती', 'सलाह'],
  },
  {
    intent: 'open-yield',
    keywords: ['ফলন', 'বালাই', 'রাডার', 'পোকা', 'folon', 'radar', 'yield', 'pest', 'outbreak', 'उपज', 'रडार', 'कीट'],
  },
  {
    intent: 'open-field-assistant',
    keywords: ['মাঠ সহায়ক', 'সহায়ক', 'সেচ', 'হেল্পলাইন', '১৬১২৩', 'কল', 'helpline', 'irrigation', 'assistant', 'सिंचाई', 'हेल्पलाइन'],
  },
  {
    intent: 'open-news',
    keywords: ['খবর', 'সংবাদ', 'বুলেটিন', 'নিউজ', 'khobor', 'news', 'bulletin', 'खबर', 'समाचार'],
  },
  {
    intent: 'open-crops',
    keywords: ['ফসলের পরামর্শ', 'সব ফসল', 'ফসল পেজ', 'crops', 'advisory', 'फसल पेज'],
  },
  {
    intent: 'open-profile',
    keywords: ['প্রোফাইল', 'অ্যাকাউন্ট', 'লগইন', 'গুগল', 'সেটিংস', 'profile', 'account', 'settings', 'login', 'प्रोफ़ाइल', 'लॉगिन'],
  },
  {
    intent: 'open-home',
    keywords: ['হোম', 'মূল পাতা', 'প্রথম পাতা', 'বাড়ি', 'home', 'main page', 'होम'],
  },
];

export function matchVoiceCommand(transcript: string): VoiceCommandIntent {
  const cleaned = transcript.trim().normalize('NFC').toLowerCase();
  if (!cleaned) return 'unknown';

  for (const rule of INTENT_RULES) {
    for (const kw of rule.keywords) {
      if (cleaned.includes(kw.normalize('NFC').toLowerCase())) {
        return rule.intent;
      }
    }
  }
  return 'unknown';
}

export function getSpeechRecognitionLang(lang: AppLanguage): string {
  if (lang === 'bn') return 'bn-BD';
  if (lang === 'hi') return 'hi-IN';
  return 'en-US';
}
