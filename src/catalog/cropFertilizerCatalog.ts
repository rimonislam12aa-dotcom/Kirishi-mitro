import {
  AppLanguage,
  CropFertilizerCatalogEntry,
  FertilizerAiAdviceRecord,
  FertilizerLandUnit,
  FertilizerWeatherStatus,
  WeatherCacheRecord,
} from '../types/agri';

export interface BangladeshAgroZoneInfo {
  zoneId: 'haor-acidic' | 'barind-dry' | 'northern-alluvial' | 'coastal-saline' | 'central-floodplain';
  zoneName: Record<AppLanguage, string>;
  soilTrait: Record<AppLanguage, string>;
  fertilizerAdjustmentTip: Record<AppLanguage, string>;
  ureaMultiplier: number;
  organicMultiplier: number;
}

const NUTRIENT_LABELS = {
  cowdung: {
    bn: 'পচা গোবর / খামারজাত জৈব সার',
    hi: 'सड़ी गोबर खाद / जैविक खाद',
    en: 'Well-rotted Cowdung / Compost',
  },
  vermicompost: {
    bn: 'ভার্মিকম্পোস্ট (কেঁচো সার)',
    hi: 'वर्मीकम्पोस्ट (केंचुआ खाद)',
    en: 'Vermicompost',
  },
  mustard_cake: {
    bn: 'সরিষার খৈল (পচানো)',
    hi: 'सरसों की खली',
    en: 'Decomposed Mustard Oil Cake',
  },
  urea: {
    bn: 'ইউরিয়া',
    hi: 'यूरिया',
    en: 'Urea (Nitrogen)',
  },
  tsp: {
    bn: 'টিএসপি (ফসফরাস)',
    hi: 'टीएसपी / सिंगल सुपर फॉस्फेट',
    en: 'TSP (Phosphate)',
  },
  dap: {
    bn: 'ডিএপি',
    hi: 'डीएपी',
    en: 'DAP',
  },
  mop: {
    bn: 'এমওপি (পটাশ)',
    hi: 'एमओपी (पोटाश)',
    en: 'MoP (Potash)',
  },
  gypsum: {
    bn: 'জিপসাম (সালফার)',
    hi: 'जिप्सम (सल्फर)',
    en: 'Gypsum (Sulphur)',
  },
  zinc: {
    bn: 'জিংক সালফেট (দস্তা)',
    hi: 'जिंक सल्फेट',
    en: 'Zinc Sulphate',
  },
  boron: {
    bn: 'বরিক অ্যাসিড / সলুবোর বোরন',
    hi: 'बोरॉन (बोरिक एसिड)',
    en: 'Boron (Boric Acid / Solubor)',
  },
} as const;

export const CROP_FERTILIZER_CATALOG: Record<string, CropFertilizerCatalogEntry> = {
  'cal-boro-rice': {
    cropId: 'cal-boro-rice',
    organicSummary: {
      bn: 'চারা রোপণের ৭–১০ দিন আগে শেষ চাষে বিঘাপ্রতি ৫০০ কেজি পচা গোবর বা ২০০ কেজি কেঁচো সার মাটিতে মিশিয়ে দিলে রাসায়নিক সারের কার্যকারিতা ২০% বাড়ে।',
      hi: 'रोपाई से 7-10 दिन पहले प्रति बीघा 500 किग्रा सड़ी गोबर खाद या 200 किग्रा वर्मीकम्पोस्ट मिलाने से उर्वरक क्षमता बढ़ती है।',
      en: 'Incorporate 500 kg well-rotted cowdung or 200 kg vermicompost per bigha 7–10 days before transplanting to boost nutrient retention.',
    },
    chemicalSummary: {
      bn: 'মোট ইউরিয়া ৩ কিস্তিতে (১৫, ৩৫ ও ৫০ দিনে), এবং টিএসপি, এমওপি, জিপসাম ও দস্তা শেষ চাষে দিন।',
      hi: 'यूरिया 3 किस्तों में (15, 35 व 50 दिन) और टीएसपी, पोटाश, जिप्सम व जिंक अंतिम जुताई में डालें।',
      en: 'Split Urea across 3 top-dressings (days 15, 35, 50); apply TSP, MoP, Gypsum & Zinc basally during puddling.',
    },
    weatherSensitivityNote: {
      bn: 'জমিতে বৃষ্টির পানি থইথই করলে বা ভারী বৃষ্টির পূর্বাভাস থাকলে ইউরিয়া উপরি প্রয়োগ ১–৩ দিন পেছান।',
      hi: 'खेत में अधिक पानी या भारी बारिश के अनुमान पर यूरिया की टॉप-ड्रेसिंग 1-3 दिन टालें।',
      en: 'Delay Urea top-dressing by 1–3 days if heavy rain (>15 mm) is forecast or water exceeds 4 inches.',
    },
    nutrients: [
      {
        nutrientKey: 'cowdung',
        category: 'organic',
        name: NUTRIENT_LABELS.cowdung,
        amountPerBighaKg: 500,
        timingNote: {
          bn: 'রোপণের ৭ দিন আগে শেষ চাষে পুরোটা',
          hi: 'रोपाई से 7 दिन पहले पूरी मात्रा',
          en: 'Full dose 7 days before transplanting',
        },
      },
      {
        nutrientKey: 'vermicompost',
        category: 'organic',
        name: NUTRIENT_LABELS.vermicompost,
        amountPerBighaKg: 180,
        timingNote: {
          bn: 'গোবর না থাকলে বিকল্প হিসেবে শেষ চাষে',
          hi: 'गोबर न मिलने पर अंतिम जुताई में',
          en: 'Alternative to cowdung at final puddling',
        },
      },
      {
        nutrientKey: 'urea',
        category: 'chemical',
        name: NUTRIENT_LABELS.urea,
        amountPerBighaKg: 36,
        timingNote: {
          bn: '১৫, ৩৫ ও ৫০ দিনে সমান ৩ কিস্তি (১২ কেজি করে)',
          hi: '15, 35 व 50 दिन पर 3 बराबर किस्त (12 किग्रा)',
          en: '3 equal splits at days 15, 35 & 50 (12 kg each)',
        },
      },
      {
        nutrientKey: 'tsp',
        category: 'chemical',
        name: NUTRIENT_LABELS.tsp,
        amountPerBighaKg: 14,
        timingNote: {
          bn: 'শেষ চাষে পুরোটা',
          hi: 'अंतिम जुताई में पूरा',
          en: '100% basal at final puddling',
        },
      },
      {
        nutrientKey: 'mop',
        category: 'chemical',
        name: NUTRIENT_LABELS.mop,
        amountPerBighaKg: 18,
        timingNote: {
          bn: '১২ কেজি শেষ চাষে + ৬ কেজি ৫০ দিনে',
          hi: '12 किग्रा जुताई में + 6 किग्रा 50 दिन पर',
          en: '12 kg basal + 6 kg at day 50 panicle stage',
        },
      },
      {
        nutrientKey: 'gypsum',
        category: 'chemical',
        name: NUTRIENT_LABELS.gypsum,
        amountPerBighaKg: 12,
        timingNote: {
          bn: 'শেষ চাষে মাটির সাথে',
          hi: 'अंतिम जुताई में',
          en: 'Basal during land preparation',
        },
      },
      {
        nutrientKey: 'zinc',
        category: 'chemical',
        name: NUTRIENT_LABELS.zinc,
        amountPerBighaKg: 1.5,
        timingNote: {
          bn: 'শেষ চাষে (টিএসপির আলাদা করে ছিটান)',
          hi: 'अंतिम जुताई में टीएसपी से अलग डालें',
          en: 'Basal (broadcast separately from TSP)',
        },
      },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: {
          bn: 'ধাপ ১: মূল জমি তৈরি ও শেষ চাষ',
          hi: 'चरण 1: खेत तैयारी व अंतिम जुताई',
          en: 'Stage 1: Basal Land Preparation',
        },
        organicItems: [{ name: NUTRIENT_LABELS.cowdung, kgPerBigha: 500 }],
        chemicalItems: [
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 14 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 12 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 12 },
          { name: NUTRIENT_LABELS.zinc, kgPerBigha: 1.5 },
        ],
        applicationMethod: {
          bn: 'কাদাময় জমিতে সমানভাবে ছিটিয়ে মই দিয়ে মাটির সাথে মিশিয়ে দিন।',
          hi: 'गीली मिट्टी में समान रूप से बिखेरकर पाटा चलाएं।',
          en: 'Broadcast evenly over puddled soil and level before transplanting.',
        },
      },
      {
        stageKey: 'split1',
        dayOffset: 15,
        stageTitle: {
          bn: 'ধাপ ২: ১ম উপরি প্রয়োগ (শিকড় ও কুশি)',
          hi: 'चरण 2: पहली टॉप-ड्रेसिंग (कल्ले फूटने पर)',
          en: 'Stage 2: 1st Top-Dress (Early Tillering)',
        },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 12 }],
        applicationMethod: {
          bn: 'আগাছা পরিষ্কার করে ১–২ ইঞ্চি ছিপছিপে পানিতে বিকেলে প্রয়োগ করুন।',
          hi: 'निराई के बाद 1-2 इंच हल्के पानी में शाम के समय डालें।',
          en: 'Weed first and broadcast in 1–2 inches standing water in afternoon.',
        },
      },
      {
        stageKey: 'split2',
        dayOffset: 35,
        stageTitle: {
          bn: 'ধাপ ৩: ২য় উপরি প্রয়োগ (সর্বোচ্চ কুশি)',
          hi: 'चरण 3: दूसरी टॉप-ड्रेसिंग (अधिकतम कल्ले)',
          en: 'Stage 3: 2nd Top-Dress (Active Tillering)',
        },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 12 }],
        applicationMethod: {
          bn: 'পাতার রঙ এলসিসি চার্ট দেখে হালকা সবুজ হলে তবেই পুরো কিস্তি দিন।',
          hi: 'पत्ती का रंग देखकर शाम के समय समान रूप से छिड़कें।',
          en: 'Check leaf greenness (LCC) and top-dress evenly in late afternoon.',
        },
      },
      {
        stageKey: 'split3',
        dayOffset: 52,
        stageTitle: {
          bn: 'ধাপ ৪: ৩য় উপরি প্রয়োগ (কাইচ থোড় পর্যায়)',
          hi: 'चरण 4: तीसरी टॉप-ड्रेसिंग (गभोट अवस्था)',
          en: 'Stage 4: 3rd Top-Dress (Panicle Initiation)',
        },
        organicItems: [],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 12 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 6 },
        ],
        applicationMethod: {
          bn: 'থোড় বের হওয়ার ৫–৭ দিন আগে ইউরিয়া ও বাকি পটাশ দিলে দানা পুষ্ট হয়।',
          hi: 'बाली निकलने से पहले यूरिया व शेष पोटाश डालने से दाने मजबूत भरते हैं।',
          en: 'Apply remaining Urea + MoP 5–7 days before panicle emergence for full grain fill.',
        },
      },
    ],
  },

  'cal-aman-rice': {
    cropId: 'cal-aman-rice',
    organicSummary: {
      bn: 'বর্ষাকালের আমন ধানে শেষ চাষে বিঘাপ্রতি ৪০০ কেজি পচা গোবর বা ১৫০ কেজি ভার্মিকম্পোস্ট দিলে রাসায়নিক সার ধুয়ে যাওয়া কমে।',
      hi: 'अमन धान में अंतिम जुताई पर 400 किग्रा गोबर या 150 किग्रा वर्मीकम्पोस्ट डालने से खाद बहती नहीं है।',
      en: 'Apply 400 kg rotted cowdung or 150 kg vermicompost at puddling to reduce monsoon nutrient leaching.',
    },
    chemicalSummary: {
      bn: 'ইউরিয়া ২৬ কেজি ৩ কিস্তিতে (১৫, ৩০ ও ৪৫ দিনে) এবং টিএসপি, এমওপি, জিপসাম ও দস্তা জমি তৈরিতে দিন।',
      hi: 'यूरिया 26 किग्रा 3 किस्तों में (15, 30 व 45 दिन) और फास्फोरस, पोटाश, जिप्सम अंतिम जुताई में दें।',
      en: 'Apply 26 kg Urea in 3 splits (days 15, 30, 45) with basal TSP, MoP, Gypsum & Zinc.',
    },
    weatherSensitivityNote: {
      bn: 'বর্ষায় ভারী বৃষ্টি বা জলাবদ্ধতা থাকলে পানি না সরা পর্যন্ত ইউরিয়া ছিটাবে না।',
      hi: 'भारी बारिश या जलभराव की स्थिति में पानी निकलने तक यूरिया न डालें।',
      en: 'Hold Urea during monsoon downpours until plot water level stabilizes.',
    },
    nutrients: [
      {
        nutrientKey: 'cowdung',
        category: 'organic',
        name: NUTRIENT_LABELS.cowdung,
        amountPerBighaKg: 400,
        timingNote: { bn: 'শেষ চাষে পুরোটা', hi: 'अंतिम जुताई में', en: 'Full dose at final puddling' },
      },
      {
        nutrientKey: 'urea',
        category: 'chemical',
        name: NUTRIENT_LABELS.urea,
        amountPerBighaKg: 26,
        timingNote: {
          bn: '১৫, ৩০ ও ৪৫ দিনে (৯ + ৯ + ৮ কেজি)',
          hi: '15, 30 व 45 दिन पर (9+9+8 किग्रा)',
          en: '3 splits at days 15, 30 & 45 (9 + 9 + 8 kg)',
        },
      },
      {
        nutrientKey: 'tsp',
        category: 'chemical',
        name: NUTRIENT_LABELS.tsp,
        amountPerBighaKg: 10,
        timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' },
      },
      {
        nutrientKey: 'mop',
        category: 'chemical',
        name: NUTRIENT_LABELS.mop,
        amountPerBighaKg: 13,
        timingNote: {
          bn: '৮ কেজি শেষ চাষে + ৫ কেজি ৪৫ দিনে',
          hi: '8 किग्रा जुताई + 5 किग्रा 45 दिन पर',
          en: '8 kg basal + 5 kg at day 45',
        },
      },
      {
        nutrientKey: 'gypsum',
        category: 'chemical',
        name: NUTRIENT_LABELS.gypsum,
        amountPerBighaKg: 8,
        timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' },
      },
      {
        nutrientKey: 'zinc',
        category: 'chemical',
        name: NUTRIENT_LABELS.zinc,
        amountPerBighaKg: 1.2,
        timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' },
      },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: মূল জমি তৈরি', hi: 'चरण 1: खेत तैयारी', en: 'Stage 1: Basal Preparation' },
        organicItems: [{ name: NUTRIENT_LABELS.cowdung, kgPerBigha: 400 }],
        chemicalItems: [
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 10 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 8 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 8 },
          { name: NUTRIENT_LABELS.zinc, kgPerBigha: 1.2 },
        ],
        applicationMethod: {
          bn: 'শেষ চাষের সময় জমির আইল ঠিক রেখে সার মাটিতে মিশান।',
          hi: 'मेड़ मजबूत कर अंतिम जुताई में खाद मिलाएं।',
          en: 'Reinforce field bunds and incorporate basal fertilizers into puddle.',
        },
      },
      {
        stageKey: 'split1',
        dayOffset: 15,
        stageTitle: { bn: 'ধাপ ২: ১ম উপরি প্রয়োগ', hi: 'चरण 2: पहली किस्त', en: 'Stage 2: 1st Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 9 }],
        applicationMethod: {
          bn: 'আগাছা পরিষ্কার করে ১ ইঞ্চি পানিতে প্রয়োগ করুন।',
          hi: 'निराई कर हल्के पानी में डालें।',
          en: 'Weed field and apply Urea over shallow water.',
        },
      },
      {
        stageKey: 'split2',
        dayOffset: 30,
        stageTitle: { bn: 'ধাপ ৩: ২য় উপরি প্রয়োগ (কুশি)', hi: 'चरण 3: दूसरी किस्त (कल्ले)', en: 'Stage 3: 2nd Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 9 }],
        applicationMethod: {
          bn: 'ঝড়-বৃষ্টি না থাকলে বিকেলে ছিটান।',
          hi: 'साफ मौसम में शाम को छिड़कें।',
          en: 'Apply evenly in clear afternoon weather.',
        },
      },
      {
        stageKey: 'split3',
        dayOffset: 45,
        stageTitle: { bn: 'ধাপ ৪: কাইচ থোড় কিস্তি', hi: 'चरण 4: गभोट किस्त', en: 'Stage 4: Panicle Top-Dress' },
        organicItems: [],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 8 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 5 },
        ],
        applicationMethod: {
          bn: 'বাকি ইউরিয়া ও পটাশ একসাথে ছিটিয়ে দিন।',
          hi: 'शेष यूरिया व पोटाश एक साथ डालें।',
          en: 'Top-dress remaining Urea and MoP together.',
        },
      },
    ],
  },

  'cal-aus-rice': {
    cropId: 'cal-aus-rice',
    organicSummary: {
      bn: 'গ্রীষ্মকালীন আউশ ধানে বিঘাপ্রতি ৩৫০ কেজি জৈব সার মাটিতে রস ধরে রাখতে সাহায্য করে।',
      hi: 'औस धान में 350 किग्रा जैविक खाद मिट्टी में नमी बनाए रखने में मदद करती है।',
      en: 'Apply 350 kg compost per bigha at land preparation to hold summer soil moisture.',
    },
    chemicalSummary: {
      bn: 'আউশে ইউরিয়া ২৪ কেজি ২–৩ কিস্তিতে এবং টিএসপি, এমওপি, জিপসাম শেষ চাষে দিন।',
      hi: 'यूरिया 24 किग्रा 2-3 किस्तों में और टीएसपी, पोटाश, जिप्सम बुवाई समय दें।',
      en: 'Apply 24 kg Urea across 3 quick splits (days 15, 30, 42) and basal TSP/MoP/Gypsum.',
    },
    weatherSensitivityNote: {
      bn: 'প্রচণ্ড খরা বা দুপুরের রোদে ইউরিয়া দেবেন না; কালবৈশাখীর আগে সার ছিটানো এড়িয়ে চলুন।',
      hi: 'तेज धूप या आंधी-बारिश से ठीक पहले यूरिया न डालें।',
      en: 'Avoid Urea during midday heat or right before Kalboishakhi squalls.',
    },
    nutrients: [
      {
        nutrientKey: 'cowdung',
        category: 'organic',
        name: NUTRIENT_LABELS.cowdung,
        amountPerBighaKg: 350,
        timingNote: { bn: 'জমি তৈরিতে', hi: 'खेत तैयारी में', en: 'At land prep' },
      },
      {
        nutrientKey: 'urea',
        category: 'chemical',
        name: NUTRIENT_LABELS.urea,
        amountPerBighaKg: 24,
        timingNote: { bn: '১৫, ৩০ ও ৪২ দিনে (৮ কেজি করে)', hi: '15, 30 व 42 दिन (8 किग्रा)', en: '8 kg each at days 15, 30, 42' },
      },
      {
        nutrientKey: 'tsp',
        category: 'chemical',
        name: NUTRIENT_LABELS.tsp,
        amountPerBighaKg: 9,
        timingNote: { bn: 'শেষ চাষে', hi: 'अंतिम जुताई में', en: 'Basal' },
      },
      {
        nutrientKey: 'mop',
        category: 'chemical',
        name: NUTRIENT_LABELS.mop,
        amountPerBighaKg: 10,
        timingNote: { bn: 'শেষ চাষে', hi: 'अंतिम जुताई में', en: 'Basal' },
      },
      {
        nutrientKey: 'gypsum',
        category: 'chemical',
        name: NUTRIENT_LABELS.gypsum,
        amountPerBighaKg: 7,
        timingNote: { bn: 'শেষ চাষে', hi: 'अंतिम जुताई में', en: 'Basal' },
      },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: জমি তৈরি', hi: 'चरण 1: बुवाई तैयारी', en: 'Stage 1: Basal Land Prep' },
        organicItems: [{ name: NUTRIENT_LABELS.cowdung, kgPerBigha: 350 }],
        chemicalItems: [
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 9 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 10 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 7 },
        ],
        applicationMethod: {
          bn: 'জমিতে হালকা রস থাকা অবস্থায় চাষ দিয়ে মিশিয়ে দিন।',
          hi: 'हल्की नमी में जुताई के साथ मिलाएं।',
          en: 'Incorporate into moist soil at final tillage.',
        },
      },
      {
        stageKey: 'split1',
        dayOffset: 15,
        stageTitle: { bn: 'ধাপ ২: ১ম উপরি কিস্তি', hi: 'चरण 2: पहली किस्त', en: 'Stage 2: 1st Split' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 8 }],
        applicationMethod: { bn: 'আগাছা দমনের পর বিকেলে দিন।', hi: 'निराई के बाद शाम को डालें।', en: 'Apply after weeding in late afternoon.' },
      },
      {
        stageKey: 'split2',
        dayOffset: 30,
        stageTitle: { bn: 'ধাপ ৩: ২য় উপরি কিস্তি', hi: 'चरण 3: दूसरी किस्त', en: 'Stage 3: 2nd Split' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 8 }],
        applicationMethod: { bn: 'মাটিতে পর্যাপ্ত রস রেখে ছিটান।', hi: 'पर्याप्त नमी में छिड़कें।', en: 'Apply when soil has light moisture.' },
      },
      {
        stageKey: 'split3',
        dayOffset: 42,
        stageTitle: { bn: 'ধাপ ৪: ৩য় উপরি কিস্তি', hi: 'चरण 4: तीसरी किस्त', en: 'Stage 4: 3rd Split' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 8 }],
        applicationMethod: { bn: 'থোড় পর্যায়ের আগে শেষ কিস্তি দিন।', hi: 'गभोट से पहले अंतिम किस्त डालें।', en: 'Apply final split before booting.' },
      },
    ],
  },

  'cal-potato': {
    cropId: 'cal-potato',
    organicSummary: {
      bn: 'আলু চাষে বিঘাপ্রতি ১,৩০০ কেজি পচা গোবর ও ৪০ কেজি সরিষার খৈল মাটি ঝুরঝুরে রাখে ও দাদ/খোস রোগ কমায়।',
      hi: 'आलू में प्रति बीघा 1,300 किग्रा गोबर खाद और 40 किग्रा सरसों खली से कंद चमकदार व बड़े बनते हैं।',
      en: 'Apply 1,300 kg rotted cowdung + 40 kg mustard oil cake per bigha so soil stays friable for tuber bulking.',
    },
    chemicalSummary: {
      bn: 'রোপণের সময় অর্ধেক ইউরিয়া ও সম্পূর্ণ টিএসপি, এমওপি, জিপসাম, দস্তা ও বোরন দিন; ৩০ দিনে বাকি ইউরিয়া দিয়ে মাটি তুলে দিন।',
      hi: 'रोपाई समय आधा यूरिया व पूरा टीएसपी, पोटाश, जिप्सम, जिंक, बोरॉन दें; 30 दिन बाद शेष यूरिया डालकर मिट्टी चढ़ाएं।',
      en: 'Apply half Urea + all TSP, MoP, Gypsum, Zinc & Boron at planting; top-dress remaining Urea at day 30 before earthing up.',
    },
    weatherSensitivityNote: {
      bn: 'শীতকালে আর্দ্রতা ৮৫% এর বেশি হলে বাড়তি ইউরিয়া দেবেন না—নাবী ধসা (লেট ব্লাইট) ছড়াতে পারে।',
      hi: 'अधिक नमी (85%+) व कोहरे में अतिरिक्त यूरिया न डालें वरना झुलसा रोग बढ़ सकता है।',
      en: 'Avoid excess Urea if humidity exceeds 85% to prevent Late Blight outbreak.',
    },
    nutrients: [
      {
        nutrientKey: 'cowdung',
        category: 'organic',
        name: NUTRIENT_LABELS.cowdung,
        amountPerBighaKg: 1300,
        timingNote: { bn: 'জমি তৈরির ৭ দিন আগে', hi: 'बुवाई से 7 दिन पहले', en: '7 days before planting' },
      },
      {
        nutrientKey: 'mustard_cake',
        category: 'organic',
        name: NUTRIENT_LABELS.mustard_cake,
        amountPerBighaKg: 40,
        timingNote: { bn: 'শেষ চাষে পচিয়ে মাটিতে', hi: 'अंतिम जुताई में', en: 'Decomposed at final tillage' },
      },
      {
        nutrientKey: 'urea',
        category: 'chemical',
        name: NUTRIENT_LABELS.urea,
        amountPerBighaKg: 35,
        timingNote: {
          bn: '১৭.৫ কেজি রোপণে + ১৭.৫ কেজি ৩০ দিনে',
          hi: '17.5 किग्रा बुवाई पर + 17.5 किग्रा 30 दिन पर',
          en: '17.5 kg at planting + 17.5 kg at day 30 earthing-up',
        },
      },
      {
        nutrientKey: 'tsp',
        category: 'chemical',
        name: NUTRIENT_LABELS.tsp,
        amountPerBighaKg: 26,
        timingNote: { bn: 'রোপণের আগে নালায়', hi: 'बुवाई समय नाली में', en: '100% at planting furrows' },
      },
      {
        nutrientKey: 'mop',
        category: 'chemical',
        name: NUTRIENT_LABELS.mop,
        amountPerBighaKg: 32,
        timingNote: { bn: 'রোপণের সময় নালায় (আলু বড় করে)', hi: 'बुवाई पर (कंद वजन बढ़ाता है)', en: '100% at planting for tuber size' },
      },
      {
        nutrientKey: 'gypsum',
        category: 'chemical',
        name: NUTRIENT_LABELS.gypsum,
        amountPerBighaKg: 14,
        timingNote: { bn: 'শেষ চাষে', hi: 'अंतिम जुताई में', en: 'Basal' },
      },
      {
        nutrientKey: 'zinc',
        category: 'chemical',
        name: NUTRIENT_LABELS.zinc,
        amountPerBighaKg: 1.5,
        timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' },
      },
      {
        nutrientKey: 'boron',
        category: 'chemical',
        name: NUTRIENT_LABELS.boron,
        amountPerBighaKg: 1.0,
        timingNote: { bn: 'শেষ চাষে (আলু ফাটা রোধ করে)', hi: 'जुताई में (आलू फटने से बचाए)', en: 'Basal (prevents tuber cracking)' },
      },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: বীজ বপন ও মূল সার', hi: 'चरण 1: बुवाई व आधार खाद', en: 'Stage 1: Planting Basal Application' },
        organicItems: [
          { name: NUTRIENT_LABELS.cowdung, kgPerBigha: 1300 },
          { name: NUTRIENT_LABELS.mustard_cake, kgPerBigha: 40 },
        ],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 17.5 },
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 26 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 32 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 14 },
          { name: NUTRIENT_LABELS.zinc, kgPerBigha: 1.5 },
          { name: NUTRIENT_LABELS.boron, kgPerBigha: 1.0 },
        ],
        applicationMethod: {
          bn: 'সরিষার খৈল ও গোবর চাষে মিশিয়ে নালায় রাসায়নিক সার দিয়ে মাটি হালকা ঢেকে বীজ বসান (সার যেন বীজে না লাগে)।',
          hi: 'नाली में खाद डालकर हल्की मिट्टी से ढकें फिर कंद रोपें।',
          en: 'Mix compost in tillage; place chemical fertilizers in furrows under a thin soil layer before placing seed tubers.',
        },
      },
      {
        stageKey: 'split1',
        dayOffset: 30,
        stageTitle: { bn: 'ধাপ ২: ভেলি বাঁধা ও ইউরিয়া উপরি প্রয়োগ', hi: 'चरण 2: मिट्टी चढ़ाना व यूरिया', en: 'Stage 2: Earthing-Up & Urea Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 17.5 }],
        applicationMethod: {
          bn: 'সারি দুই পাশে ইউরিয়া দিয়ে গোড়ায় উঁচু করে মাটি তুলে ভেলি বেঁধে দিন ও হালকা সেচ দিন।',
          hi: 'पौधों के किनारे यूरिया डालकर मिट्टी चढ़ाएं व हल्की सिंचाई करें।',
          en: 'Side-dress Urea along ridges, earth up soil cleanly, and follow with light irrigation.',
        },
      },
    ],
  },

  'cal-wheat': {
    cropId: 'cal-wheat',
    organicSummary: {
      bn: 'গম চাষে বিঘাপ্রতি ৮০০ কেজি পচা গোবর বা ২৫০ কেজি ভার্মিকম্পোস্ট শেষ চাষে দিলে দানা পুষ্ট হয়।',
      hi: 'गेहूं में 800 किग्रा गोबर खाद बुवाई से पहले मिलाने से बालियां लंबी व दाने भरते हैं।',
      en: 'Incorporate 800 kg rotted cowdung or 250 kg vermicompost at land preparation.',
    },
    chemicalSummary: {
      bn: 'বপনের সময় দুই-তৃতীয়াংশ ইউরিয়া ও সম্পূর্ণ টিএসপি, এমওপি, জিপসাম, বোরন; ১৭–২১ দিনে ১ম সেচের পর বাকি ইউরিয়া দিন।',
      hi: 'बुवाई पर 2/3 यूरिया व संपूर्ण फास्फोरस-पोटाश-बोरॉन; 17-21 दिन पर पहली सिंचाई बाद शेष यूरिया दें।',
      en: 'Apply 2/3 Urea + full TSP/MoP/Gypsum/Boron at sowing; remaining 1/3 Urea after 1st CRI irrigation (days 17–21).',
    },
    weatherSensitivityNote: {
      bn: 'সেচের আগে ইউরিয়া দেবেন না—হালকা সেচের ৩ দিন পর জো এলে তবেই দিন।',
      hi: 'सिंचाई से पहले यूरिया न डालें; पहली सिंचाई के 3 दिन बाद हल्की नमी में डालें।',
      en: 'Apply split Urea 2–3 days after first irrigation when soil reaches moist field capacity.',
    },
    nutrients: [
      { nutrientKey: 'cowdung', category: 'organic', name: NUTRIENT_LABELS.cowdung, amountPerBighaKg: 800, timingNote: { bn: 'শেষ চাষে', hi: 'अंतिम जुताई में', en: 'Basal' } },
      { nutrientKey: 'urea', category: 'chemical', name: NUTRIENT_LABELS.urea, amountPerBighaKg: 27, timingNote: { bn: '১৮ কেজি বপনে + ৯ কেজি ২০ দিনে', hi: '18 किग्रा बुवाई + 9 किग्रा 20 दिन पर', en: '18 kg basal + 9 kg after CRI irrigation' } },
      { nutrientKey: 'tsp', category: 'chemical', name: NUTRIENT_LABELS.tsp, amountPerBighaKg: 19, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'mop', category: 'chemical', name: NUTRIENT_LABELS.mop, amountPerBighaKg: 14, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'gypsum', category: 'chemical', name: NUTRIENT_LABELS.gypsum, amountPerBighaKg: 14, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'boron', category: 'chemical', name: NUTRIENT_LABELS.boron, amountPerBighaKg: 0.9, timingNote: { bn: 'বপনের সময় (শীষে দানা বাড়ায়)', hi: 'बुवाई समय (दाने खाली नहीं रहते)', en: 'Basal (prevents sterile spikes)' } },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: বীজ বপন ও মূল সার', hi: 'चरण 1: बुवाई आधार खाद', en: 'Stage 1: Sowing Basal' },
        organicItems: [{ name: NUTRIENT_LABELS.cowdung, kgPerBigha: 800 }],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 18 },
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 19 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 14 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 14 },
          { name: NUTRIENT_LABELS.boron, kgPerBigha: 0.9 },
        ],
        applicationMethod: { bn: 'শেষ চাষে সমানভাবে মিশিয়ে বীজ বপন করুন।', hi: 'जुताई में मिलाकर बुवाई करें।', en: 'Incorporate evenly into soil before sowing seed.' },
      },
      {
        stageKey: 'split1',
        dayOffset: 20,
        stageTitle: { bn: 'ধাপ ২: ১ম সেচের পর উপরি প্রয়োগ', hi: 'चरण 2: पहली सिंचाई के बाद यूरिया', en: 'Stage 2: Post-CRI Urea Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 9 }],
        applicationMethod: { bn: 'সিআরআই (১৭–২১ দিনে) হালকা সেচের ২–৩ দিন পর ছিটান।', hi: 'पहली सिंचाई के 2-3 दिन बाद छिड़कें।', en: 'Broadcast 2–3 days after first CRI irrigation.' },
      },
    ],
  },

  'cal-mustard': {
    cropId: 'cal-mustard',
    organicSummary: { bn: 'সরিষায় বিঘাপ্রতি ৭০০ কেজি পচা গোবর শুঁটি ও তেলের পরিমাণ বাড়ায়।', hi: 'सरसों में 700 किग्रा गोबर खाद से फलियां व तेल की मात्रा बढ़ती है।', en: 'Apply 700 kg compost per bigha at tillage to raise pod fill and oil content.' },
    chemicalSummary: { bn: 'অর্ধেক ইউরিয়া ও বাকি সব সার বপনে; ২৫–৩০ দিনে ফুল আসার আগে বাকি ইউরিয়া দিন।', hi: 'आधा यूरिया व शेष सभी खाद बुवाई में; 25-30 दिन पर फूल से पहले शेष यूरिया दें।', en: 'Half Urea + all P/K/S/Zn/B at sowing; remaining Urea at days 25–30 before flowering.' },
    weatherSensitivityNote: { bn: 'কুয়াশা ও মেঘলা আবহাওয়ায় বোরন ও জিপসাম দিলে পরাগায়ন ভালো হয়।', hi: 'ठंड व कोहरे में सल्फर व बोरॉन देने से दाने अच्छे बनते हैं।', en: 'Sulphur (Gypsum) and Boron protect pod formation during foggy winter days.' },
    nutrients: [
      { nutrientKey: 'cowdung', category: 'organic', name: NUTRIENT_LABELS.cowdung, amountPerBighaKg: 700, timingNote: { bn: 'শেষ চাষে', hi: 'अंतिम जुताई में', en: 'Basal' } },
      { nutrientKey: 'urea', category: 'chemical', name: NUTRIENT_LABELS.urea, amountPerBighaKg: 28, timingNote: { bn: '১৪ কেজি বপনে + ১৪ কেজি ২৫ দিনে', hi: '14 किग्रा बुवाई + 14 किग्रा 25 दिन पर', en: '14 kg basal + 14 kg at day 25' } },
      { nutrientKey: 'tsp', category: 'chemical', name: NUTRIENT_LABELS.tsp, amountPerBighaKg: 20, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'mop', category: 'chemical', name: NUTRIENT_LABELS.mop, amountPerBighaKg: 11, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'gypsum', category: 'chemical', name: NUTRIENT_LABELS.gypsum, amountPerBighaKg: 18, timingNote: { bn: 'সরিষায় তেলের জন্য অত্যন্ত জরুরি', hi: 'तेल मात्रा बढ़ाने हेतु आवश्यक', en: 'Essential for mustard oil percentage' } },
      { nutrientKey: 'zinc', category: 'chemical', name: NUTRIENT_LABELS.zinc, amountPerBighaKg: 0.7, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'boron', category: 'chemical', name: NUTRIENT_LABELS.boron, amountPerBighaKg: 1.0, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: বপনের আগে মূল সার', hi: 'चरण 1: बुवाई आधार खाद', en: 'Stage 1: Basal Fertilizer' },
        organicItems: [{ name: NUTRIENT_LABELS.cowdung, kgPerBigha: 700 }],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 14 },
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 20 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 11 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 18 },
          { name: NUTRIENT_LABELS.zinc, kgPerBigha: 0.7 },
          { name: NUTRIENT_LABELS.boron, kgPerBigha: 1.0 },
        ],
        applicationMethod: { bn: 'মাটিতে মিশিয়ে বীজ ছিটিয়ে দিন।', hi: 'मिट्टी में मिलाकर बुवाई करें।', en: 'Mix well into soil before broadcasting seed.' },
      },
      {
        stageKey: 'split1',
        dayOffset: 25,
        stageTitle: { bn: 'ধাপ ২: ফুল ফোটার আগে উপরি প্রয়োগ', hi: 'चरण 2: फूल आने से पहले यूरिया', en: 'Stage 2: Pre-Flowering Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 14 }],
        applicationMethod: { bn: 'হালকা সেচের পর মাটিতে জো এলে ছিটান।', hi: 'हल्की सिंचाई के बाद छिड़कें।', en: 'Apply after 1st light irrigation.' },
      },
    ],
  },

  'cal-maize': {
    cropId: 'cal-maize',
    organicSummary: { bn: 'হাইব্রিড ভুট্টায় বেশি ফলনের জন্য বিঘাপ্রতি ৮০০ কেজি পচা গোবর বা ৩০০ কেজি ভার্মিকম্পোস্ট অত্যন্ত জরুরি।', hi: 'हाइब्रिड मक्का में 800 किग्रा गोबर खाद से भुट्टे बड़े व वजनदार होते हैं।', en: 'Apply 800 kg rotted cowdung or 300 kg vermicompost at tillage for heavy cob development.' },
    chemicalSummary: { bn: 'ভুট্টায় ইউরিয়া ৬৬ কেজি ৩ কিস্তিতে (বপনে, ২৫–৩০ দিনে ও ৪০–৪৫ দিনে) দিতে হয়।', hi: 'मक्का में 66 किग्रा यूरिया 3 किस्तों में (बुवाई, 25-30 दिन व 45 दिन) दें।', en: 'Split 66 kg Urea across sowing, knee-high stage (day 28), and pre-tasseling (day 45).' },
    weatherSensitivityNote: { bn: 'শুষ্ক দিনে ইউরিয়া দেওয়ার সাথে সাথে সেচ বা গোড়ায় মাটি তুলে দিন।', hi: 'यूरिया देने के तुरंत बाद हल्की सिंचाई या मिट्टी चढ़ाएं।', en: 'Follow split Urea immediately with light irrigation or earthing-up on dry days.' },
    nutrients: [
      { nutrientKey: 'cowdung', category: 'organic', name: NUTRIENT_LABELS.cowdung, amountPerBighaKg: 800, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'urea', category: 'chemical', name: NUTRIENT_LABELS.urea, amountPerBighaKg: 66, timingNote: { bn: '২২ কেজি বপনে + ২২ কেজি ২৮ দিনে + ২২ কেজি ৪৫ দিনে', hi: '22 किग्रा प्रत्येक (बुवाई, 28, 45 दिन)', en: '22 kg each at sowing, day 28 & day 45' } },
      { nutrientKey: 'tsp', category: 'chemical', name: NUTRIENT_LABELS.tsp, amountPerBighaKg: 30, timingNote: { bn: 'বপনের সময়', hi: 'बुवाई में', en: 'Basal' } },
      { nutrientKey: 'mop', category: 'chemical', name: NUTRIENT_LABELS.mop, amountPerBighaKg: 26, timingNote: { bn: 'বপনের সময়', hi: 'बुवाई में', en: 'Basal' } },
      { nutrientKey: 'gypsum', category: 'chemical', name: NUTRIENT_LABELS.gypsum, amountPerBighaKg: 22, timingNote: { bn: 'বপনের সময়', hi: 'बुवाई में', en: 'Basal' } },
      { nutrientKey: 'zinc', category: 'chemical', name: NUTRIENT_LABELS.zinc, amountPerBighaKg: 1.8, timingNote: { bn: 'বপনের সময়', hi: 'बुवाई में', en: 'Basal' } },
      { nutrientKey: 'boron', category: 'chemical', name: NUTRIENT_LABELS.boron, amountPerBighaKg: 1.0, timingNote: { bn: 'বপনের সময় (মোচায় দানা পুরো ভরে)', hi: 'बुवाई में (भुट्टे में पूरे दाने भरते हैं)', en: 'Basal (ensures complete cob grain fill)' } },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: বীজ বপন ও মূল সার', hi: 'चरण 1: बुवाई आधार खाद', en: 'Stage 1: Planting Basal' },
        organicItems: [{ name: NUTRIENT_LABELS.cowdung, kgPerBigha: 800 }],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 22 },
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 30 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 26 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 22 },
          { name: NUTRIENT_LABELS.zinc, kgPerBigha: 1.8 },
          { name: NUTRIENT_LABELS.boron, kgPerBigha: 1.0 },
        ],
        applicationMethod: { bn: 'সারিতে মাটির ৫–৭ সে.মি. নিচে সার দিয়ে বীজ পুঁতে দিন।', hi: 'कतार में मिट्टी के नीचे खाद डालकर बीज लगाएं।', en: 'Place basal fertilizers below seed furrow and cover.' },
      },
      {
        stageKey: 'split1',
        dayOffset: 28,
        stageTitle: { bn: 'ধাপ ২: হাঁটু সমান উঁচু পর্যায় (৮–১০ পাতা)', hi: 'चरण 2: घुटने तक की ऊंचाई (8-10 पत्ती)', en: 'Stage 2: Knee-High Stage' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 22 }],
        applicationMethod: { bn: 'গাছের গোড়ায় সার দিয়ে মাটি তুলে সেচ দিন।', hi: 'पौधे के पास यूरिया डालकर मिट्टी चढ़ाएं व सिंचाई करें।', en: 'Side-dress Urea, earth up soil ridges, and irrigate.' },
      },
      {
        stageKey: 'split2',
        dayOffset: 45,
        stageTitle: { bn: 'ধাপ ৩: ফুল ও মোচা আসার আগে', hi: 'चरण 3: नर मंजरी आने से पहले', en: 'Stage 3: Pre-Tasseling Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 22 }],
        applicationMethod: { bn: 'মোচার গুটি আসার আগে শেষ কিস্তি দিয়ে হালকা সেচ দিন।', hi: 'फूल आने से पहले अंतिम यूरिया देकर सिंचाई करें।', en: 'Apply final Urea split and maintain steady moisture.' },
      },
    ],
  },

  'cal-tomato': {
    cropId: 'cal-tomato',
    organicSummary: { bn: 'টমেটোয় বিঘাপ্রতি ১,২০০ কেজি গোবর, ২৫০ কেজি ভার্মিকম্পোস্ট ও ৩০ কেজি সরিষার খৈল গর্তে ও বেডে দিলে ঢলে পড়া রোগ কমে।', hi: 'टमाटर में 1,200 किग्रा गोबर, 250 किग्रा वर्मीकम्पोस्ट व 30 किग्रा खली से उकठा रोग कम होता है।', en: 'Mix 1,200 kg cowdung, 250 kg vermicompost & 30 kg mustard cake to reduce wilt and boost fruiting.' },
    chemicalSummary: { bn: 'টিএসপি ও অর্ধেক পটাশ গর্তে; ইউরিয়া ও বাকি পটাশ চারা রোপণের ২১ ও ৩৫ দিনে ২ কিস্তিতে দিন।', hi: 'टीएसपी व आधा पोटाश रोपाई समय; यूरिया व शेष पोटाश 21 और 35 दिन में दें।', en: 'Basal TSP + half MoP at planting; split Urea & remaining MoP at days 21 & 35.' },
    weatherSensitivityNote: { bn: 'বৃষ্টি বা মেঘলা দিনে পাতায় বা ফুলের গোড়ায় পানি জমতে দেবেন না—ভেলি উঁচু রাখুন।', hi: 'बारिश में मेड़ ऊंची रखें और जलभराव से बचाएं।', en: 'Keep raised beds well-drained before rain; avoid Urea excess during humid nights.' },
    nutrients: [
      { nutrientKey: 'cowdung', category: 'organic', name: NUTRIENT_LABELS.cowdung, amountPerBighaKg: 1200, timingNote: { bn: 'জমি ও বেড তৈরিতে', hi: 'बेड तैयारी में', en: 'Bed preparation' } },
      { nutrientKey: 'vermicompost', category: 'organic', name: NUTRIENT_LABELS.vermicompost, amountPerBighaKg: 250, timingNote: { bn: 'চারা রোপণের গর্তে', hi: 'रोपाई गड्ढे में', en: 'In planting pits' } },
      { nutrientKey: 'mustard_cake', category: 'organic', name: NUTRIENT_LABELS.mustard_cake, amountPerBighaKg: 30, timingNote: { bn: '১৫ দিন আগে পচিয়ে বেডে', hi: 'बेड में मिलाकर', en: 'Composted in bed' } },
      { nutrientKey: 'urea', category: 'chemical', name: NUTRIENT_LABELS.urea, amountPerBighaKg: 40, timingNote: { bn: '২১ ও ৩৫ দিনে সমান ২ কিস্তি', hi: '21 व 35 दिन पर 2 किस्त', en: '20 kg each at days 21 & 35' } },
      { nutrientKey: 'tsp', category: 'chemical', name: NUTRIENT_LABELS.tsp, amountPerBighaKg: 30, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'mop', category: 'chemical', name: NUTRIENT_LABELS.mop, amountPerBighaKg: 26, timingNote: { bn: '১৩ কেজি বেডে + ১৩ কেজি ৩৫ দিনে', hi: '13 किग्रा बुवाई + 13 किग्रा 35 दिन', en: '13 kg basal + 13 kg at day 35' } },
      { nutrientKey: 'gypsum', category: 'chemical', name: NUTRIENT_LABELS.gypsum, amountPerBighaKg: 10, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'boron', category: 'chemical', name: NUTRIENT_LABELS.boron, amountPerBighaKg: 1.0, timingNote: { bn: 'বেডে (ফল ফেটে যাওয়া ও গোড়া পচা রোধে)', hi: 'फल फटने से बचाव हेतु', en: 'Basal (prevents fruit cracking)' } },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: বেড তৈরি ও চারা রোপণ', hi: 'चरण 1: बेड तैयारी व रोपाई', en: 'Stage 1: Bed Prep & Transplanting' },
        organicItems: [
          { name: NUTRIENT_LABELS.cowdung, kgPerBigha: 1200 },
          { name: NUTRIENT_LABELS.vermicompost, kgPerBigha: 250 },
          { name: NUTRIENT_LABELS.mustard_cake, kgPerBigha: 30 },
        ],
        chemicalItems: [
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 30 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 13 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 10 },
          { name: NUTRIENT_LABELS.boron, kgPerBigha: 1.0 },
        ],
        applicationMethod: { bn: 'রোপণের ৫–৭ দিন আগে গর্তে সার মিশিয়ে চারা বসান।', hi: 'रोपाई से पहले बेड में मिलाएं।', en: 'Blend thoroughly into raised beds 5 days prior to planting.' },
      },
      {
        stageKey: 'split1',
        dayOffset: 21,
        stageTitle: { bn: 'ধাপ ২: ১ম উপরি প্রয়োগ (গাছ বাড়ানো)', hi: 'चरण 2: पहली किस्त (वानस्पतिक वृद्धि)', en: 'Stage 2: 1st Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 20 }],
        applicationMethod: { bn: 'গাছের গোড়া থেকে ৪–৫ ইঞ্চি দূরে রিং পদ্ধতিতে দিয়ে মাটি ঢেকে সেচ দিন।', hi: 'पौधे से 4-5 इंच दूर रिंग बनाकर डालें व सिंचाई करें।', en: 'Ring-apply 4–5 inches from stem, cover with soil, and irrigate lightly.' },
      },
      {
        stageKey: 'split2',
        dayOffset: 35,
        stageTitle: { bn: 'ধাপ ৩: ২য় উপরি প্রয়োগ (ফুল ও ফল ধরা)', hi: 'चरण 3: दूसरी किस्त (फूल व फल)', en: 'Stage 3: Flowering & Fruit Set' },
        organicItems: [],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 20 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 13 },
        ],
        applicationMethod: { bn: 'গোড়ায় মাটি তুলে ইউরিয়া ও পটাশ একসাথে দিন।', hi: 'यूरिया व पोटाश मिलाकर मिट्टी चढ़ाएं।', en: 'Side-dress Urea + MoP together and earth up slightly.' },
      },
    ],
  },

  'cal-onion': {
    cropId: 'cal-onion',
    organicSummary: { bn: 'পেঁয়াজের কন্দ বড় ও সংরক্ষণযোগ্য করতে বিঘাপ্রতি ১,০০০ কেজি পচা গোবর ও ১৫০ কেজি ভার্মিকম্পোস্ট শেষ চাষে দিন।', hi: 'प्याज में 1,000 किग्रा गोबर व 150 किग्रा वर्मीकम्पोस्ट से कंद मजबूत व टिकाऊ बनते हैं।', en: 'Mix 1,000 kg cowdung + 150 kg vermicompost at land prep for dense, storable bulbs.' },
    chemicalSummary: { bn: 'শেষ চাষে অর্ধেক ইউরিয়া ও সব পি-কে-এস; ২৫ ও ৪৫ দিনে বাকি ইউরিয়া ও পটাশ দিন।', hi: 'आधा यूरिया व शेष खाद बुवाई में; 25 व 45 दिन पर शेष यूरिया और पोटाश दें।', en: 'Half Urea + basal P/S/Zn at planting; remaining Urea + MoP splits at days 25 & 45.' },
    weatherSensitivityNote: { bn: 'অতিরিক্ত বৃষ্টি বা কন্দ পরিপক্ব হওয়ার সময় (৫৫+ দিনে) ইউরিয়া দেবেন না—পেঁয়াজ পচে যাবে।', hi: 'कंद पकने समय (55+ दिन) और बारिश में यूरिया न डालें वरना भंडारण में प्याज सड़ सकता है।', en: 'Never apply Nitrogen after day 50 or before rain—causes soft neck rot in storage.' },
    nutrients: [
      { nutrientKey: 'cowdung', category: 'organic', name: NUTRIENT_LABELS.cowdung, amountPerBighaKg: 1000, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'vermicompost', category: 'organic', name: NUTRIENT_LABELS.vermicompost, amountPerBighaKg: 150, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'urea', category: 'chemical', name: NUTRIENT_LABELS.urea, amountPerBighaKg: 26, timingNote: { bn: '১০ কেজি বপনে + ৮ কেজি ২৫ দিনে + ৮ কেজি ৪৫ দিনে', hi: '10 किग्रा बुवाई + 8 किग्रा (25, 45 दिन)', en: '10 kg basal + 8 kg day 25 + 8 kg day 45' } },
      { nutrientKey: 'tsp', category: 'chemical', name: NUTRIENT_LABELS.tsp, amountPerBighaKg: 24, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'mop', category: 'chemical', name: NUTRIENT_LABELS.mop, amountPerBighaKg: 20, timingNote: { bn: '১০ কেজি বপনে + ১০ কেজি ৪৫ দিনে', hi: '10 किग्रा बुवाई + 10 किग्रा 45 दिन', en: '10 kg basal + 10 kg day 45' } },
      { nutrientKey: 'gypsum', category: 'chemical', name: NUTRIENT_LABELS.gypsum, amountPerBighaKg: 14, timingNote: { bn: 'পেঁয়াজের ঝাঁঝ ও সংরক্ষণ ক্ষমতা বাড়ায়', hi: 'प्याज की गुणवत्ता व भंडारण बढ़ाता है', en: 'Improves bulb pungency & shelf life' } },
      { nutrientKey: 'zinc', category: 'chemical', name: NUTRIENT_LABELS.zinc, amountPerBighaKg: 1.5, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: চারা রোপণ / বপন', hi: 'चरण 1: रोपाई आधार खाद', en: 'Stage 1: Planting Basal' },
        organicItems: [
          { name: NUTRIENT_LABELS.cowdung, kgPerBigha: 1000 },
          { name: NUTRIENT_LABELS.vermicompost, kgPerBigha: 150 },
        ],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 10 },
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 24 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 10 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 14 },
          { name: NUTRIENT_LABELS.zinc, kgPerBigha: 1.5 },
        ],
        applicationMethod: { bn: 'মিহি চাষে মাটির সাথে মিশিয়ে চারা লাগান।', hi: 'जुताई में मिलाकर रोपाई करें।', en: 'Mix into fine tilth before transplanting seedlings.' },
      },
      {
        stageKey: 'split1',
        dayOffset: 25,
        stageTitle: { bn: 'ধাপ ২: ১ম উপরি প্রয়োগ', hi: 'चरण 2: पहली किस्त', en: 'Stage 2: 1st Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 8 }],
        applicationMethod: { bn: 'নিড়ানির পর ছিটান ও হালকা সেচ দিন।', hi: 'निराई के बाद छिड़ककर हल्की सिंचाई करें।', en: 'Weed lightly, broadcast Urea, and irrigate.' },
      },
      {
        stageKey: 'split2',
        dayOffset: 45,
        stageTitle: { bn: 'ধাপ ৩: ২য় উপরি প্রয়োগ (কন্দ গঠন)', hi: 'चरण 3: कंद बनते समय खाद', en: 'Stage 3: Bulb Formation Split' },
        organicItems: [],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 8 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 10 },
        ],
        applicationMethod: { bn: 'বাকি ইউরিয়া ও পটাশ ছিটিয়ে মাটি আলগা করে দিন।', hi: 'शेष यूरिया व पोटाश डालकर हल्की गुड़ाई करें।', en: 'Apply final Urea + MoP for firm bulb expansion.' },
      },
    ],
  },

  'cal-jute': {
    cropId: 'cal-jute',
    organicSummary: { bn: 'পাট চাষে বিঘাপ্রতি ৪০০ কেজি পচা গোবর শুকনো চাষে মিশিয়ে দিলে চারা দ্রুত সবল হয়।', hi: 'जूट में 400 किग्रा गोबर खाद बुवाई से पहले मिलाने से पौध तेजी से बढ़ते हैं।', en: 'Incorporate 400 kg rotted cowdung at land prep for vigorous early fiber growth.' },
    chemicalSummary: { bn: 'বীজ বপনের দিন ১ম ভাগ ইউরিয়া ও টিএসপি-এমওপি-জিপসাম; বপনের ৪৫ দিনে বাকি ইউরিয়া দিন।', hi: 'बुवाई पर 1/2 यूरिया व शेष खाद; 45 दिन पर बाकी यूरिया डालें।', en: 'Half Urea + all P/K/S at sowing; top-dress remaining Urea at day 45.' },
    weatherSensitivityNote: { bn: 'গ্রীষ্মের ঝড় বা বৃষ্টির আগে ইউরিয়া দেবেন না; আগাছা তুলে মাটিতে জো অবস্থায় দিন।', hi: 'निराई के बाद हल्की नमी होने पर ही यूरिया डालें।', en: 'Apply split Urea only after weeding when soil is moist (not flooded).' },
    nutrients: [
      { nutrientKey: 'cowdung', category: 'organic', name: NUTRIENT_LABELS.cowdung, amountPerBighaKg: 400, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'urea', category: 'chemical', name: NUTRIENT_LABELS.urea, amountPerBighaKg: 24, timingNote: { bn: '১২ কেজি বপনে + ১২ কেজি ৪৫ দিনে', hi: '12 किग्रा बुवाई + 12 किग्रा 45 दिन पर', en: '12 kg basal + 12 kg at day 45' } },
      { nutrientKey: 'tsp', category: 'chemical', name: NUTRIENT_LABELS.tsp, amountPerBighaKg: 7, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'mop', category: 'chemical', name: NUTRIENT_LABELS.mop, amountPerBighaKg: 8, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'gypsum', category: 'chemical', name: NUTRIENT_LABELS.gypsum, amountPerBighaKg: 10, timingNote: { bn: 'আঁশের মান ও উজ্জ্বলতা বাড়ায়', hi: 'रेशे की चमक व मजबूती बढ़ाता है', en: 'Strengthens fiber luster and weight' } },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: বীজ বপনের সময়', hi: 'चरण 1: बुवाई समय', en: 'Stage 1: Sowing Basal' },
        organicItems: [{ name: NUTRIENT_LABELS.cowdung, kgPerBigha: 400 }],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 12 },
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 7 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 8 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 10 },
        ],
        applicationMethod: { bn: 'শেষ চাষে মাটির সাথে মিশিয়ে বীজ বপন করুন।', hi: 'जुताई में मिलाकर बुवाई करें।', en: 'Mix well into soil before sowing seed.' },
      },
      {
        stageKey: 'split1',
        dayOffset: 45,
        stageTitle: { bn: 'ধাপ ২: চারা পাতলা ও আগাছা পরিষ্কারের পর', hi: 'चरण 2: 45 दिन पर टॉप-ड्रेसिंग', en: 'Stage 2: Day 45 Urea Top-Dress' },
        organicItems: [],
        chemicalItems: [{ name: NUTRIENT_LABELS.urea, kgPerBigha: 12 }],
        applicationMethod: { bn: 'মাটিতে রস থাকলে চারা পাতলা করার পর ছিটান।', hi: 'पौधे छांटने व निराई के बाद छिड़कें।', en: 'Top-dress after thinning and weeding on moist soil.' },
      },
    ],
  },

  'cal-lentil': {
    cropId: 'cal-lentil',
    organicSummary: { bn: 'মসুর ডাল নিজেই বাতাস থেকে নাইট্রোজেন নেয়; বিঘাপ্রতি ৪০০ কেজি পচা গোবর বা ১০০ কেজি ভার্মিকম্পোস্ট দিলে শিকড়ে গুটি (নডিউল) বাড়ে।', hi: 'मसूर में 400 किग्रा गोबर खाद से जड़ों में नाइट्रोजन गांठें अच्छी बनती हैं।', en: '400 kg rotted cowdung or 100 kg vermicompost stimulates root Rhizobium nodulation.' },
    chemicalSummary: { bn: 'ডাল ফসলে ইউরিয়া খুব কম (মাত্র ৫ কেজি/বিঘা) শুধু শুরুতে দিন; টিএসপি, পটাশ ও বোরন বপনে দিন।', hi: 'दलहन में बुवाई पर केवल 5 किग्रा यूरिया व टीएसपी, पोटाश, बोरॉन दें।', en: 'Small starter Urea (5 kg/bigha) + TSP, MoP & Boron all at sowing—never top-dress Nitrogen later.' },
    weatherSensitivityNote: { bn: 'অতিরিক্ত নাইট্রোজেন বা মেঘলা ভেজা দিনে ইউরিয়া দিলে কেবল ডালপালা বাড়ে, শুঁটি কমে ও স্টেমফাইলিয়াম ব্লাইট হয়।', hi: 'अधिक नमी या बाद में यूरिया न दें वरना फलियां कम लगेंगी व झुलसा लगेगा।', en: 'Never add Nitrogen after sowing or during damp fog—causes excessive foliage and blight.' },
    nutrients: [
      { nutrientKey: 'cowdung', category: 'organic', name: NUTRIENT_LABELS.cowdung, amountPerBighaKg: 400, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'urea', category: 'chemical', name: NUTRIENT_LABELS.urea, amountPerBighaKg: 5, timingNote: { bn: 'শুধুমাত্র বপনের সময় স্টার্টার ডোজ', hi: 'केवल बुवाई के समय स्टार्टर डोज', en: 'Starter dose at sowing only' } },
      { nutrientKey: 'tsp', category: 'chemical', name: NUTRIENT_LABELS.tsp, amountPerBighaKg: 12, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'mop', category: 'chemical', name: NUTRIENT_LABELS.mop, amountPerBighaKg: 7, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'boron', category: 'chemical', name: NUTRIENT_LABELS.boron, amountPerBighaKg: 0.7, timingNote: { bn: 'শেষ চাষে (ফুল ও ফল ধারণ বাড়ায়)', hi: 'फूल-फली बढ़ाने हेतु बुवाई में', en: 'Basal (improves pod setting)' } },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: বপনের আগে সম্পূর্ণ সার (একবারেই)', hi: 'चरण 1: बुवाई के समय पूर्ण खाद', en: 'Stage 1: Complete Basal Application' },
        organicItems: [{ name: NUTRIENT_LABELS.cowdung, kgPerBigha: 400 }],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 5 },
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 12 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 7 },
          { name: NUTRIENT_LABELS.boron, kgPerBigha: 0.7 },
        ],
        applicationMethod: { bn: 'বীজ বপনের আগে মাটিতে মিশিয়ে দিন; পরবর্তীতে আর ইউরিয়া লাগবে না।', hi: 'बुवाई में मिला दें; बाद में यूरिया की जरूरत नहीं होती।', en: 'Mix once at sowing; avoid post-emergence Urea.' },
      },
    ],
  },

  'cal-chili': {
    cropId: 'cal-chili',
    organicSummary: { bn: 'মরিচে বিঘাপ্রতি ১,১০০ কেজি পচা গোবর ও ১৫০ কেজি ভার্মিকম্পোস্ট দিলে দীর্ঘদিন ঝাল ও ফলন ভালো থাকে।', hi: 'मिर्च में 1,100 किग्रा गोबर व 150 किग्रा वर्मीकम्पोस्ट लंबे समय तक फलन देता है।', en: '1,100 kg rotted cowdung + 150 kg vermicompost sustains multiple chili harvests.' },
    chemicalSummary: { bn: 'মূল জমি তৈরিতে টিএসপি, জিপসাম, দস্তা ও অর্ধেক পটাশ; ইউরিয়া ও বাকি পটাশ রোপণের ২৫ ও ৫০ দিনে দিন।', hi: 'बुवाई में टीएसपी, जिप्सम व आधा पोटाश; 25 व 50 दिन पर यूरिया व शेष पोटाश दें।', en: 'Basal TSP/Gypsum/Zinc + half MoP; split Urea + remaining MoP at days 25 & 50.' },
    weatherSensitivityNote: { bn: 'জলাবদ্ধতা বা অতিবৃষ্টির পূর্বাভাসে সার দেওয়া স্থগিত রেখে পানি সরানোর নালা পরিষ্কার করুন।', hi: 'जलभराव या बारिश के अनुमान में खाद न डालें व जल निकासी साफ रखें।', en: 'Pause fertilizer ahead of rain and clear field drainage furrows immediately.' },
    nutrients: [
      { nutrientKey: 'cowdung', category: 'organic', name: NUTRIENT_LABELS.cowdung, amountPerBighaKg: 1100, timingNote: { bn: 'জমি তৈরিতে', hi: 'खेत तैयारी में', en: 'Basal' } },
      { nutrientKey: 'vermicompost', category: 'organic', name: NUTRIENT_LABELS.vermicompost, amountPerBighaKg: 150, timingNote: { bn: 'বেড ও গর্তে', hi: 'रोपाई बेड में', en: 'In planting bed' } },
      { nutrientKey: 'urea', category: 'chemical', name: NUTRIENT_LABELS.urea, amountPerBighaKg: 30, timingNote: { bn: '২৫ ও ৫০ দিনে ১৫ কেজি করে', hi: '25 व 50 दिन पर 15-15 किग्रा', en: '15 kg at day 25 + 15 kg at day 50' } },
      { nutrientKey: 'tsp', category: 'chemical', name: NUTRIENT_LABELS.tsp, amountPerBighaKg: 25, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'mop', category: 'chemical', name: NUTRIENT_LABELS.mop, amountPerBighaKg: 24, timingNote: { bn: '১২ কেজি বেডে + ৬ কেজি ২৫ দিনে + ৬ কেজি ৫০ দিনে', hi: '12 बुवाई + 6 (25 व 50 दिन)', en: '12 kg basal + 6 kg day 25 + 6 kg day 50' } },
      { nutrientKey: 'gypsum', category: 'chemical', name: NUTRIENT_LABELS.gypsum, amountPerBighaKg: 12, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
      { nutrientKey: 'zinc', category: 'chemical', name: NUTRIENT_LABELS.zinc, amountPerBighaKg: 1.5, timingNote: { bn: 'শেষ চাষে', hi: 'जुताई में', en: 'Basal' } },
    ],
    stageSplits: [
      {
        stageKey: 'basal',
        dayOffset: 0,
        stageTitle: { bn: 'ধাপ ১: বেড ও গর্ত প্রস্তুতি', hi: 'चरण 1: बेड तैयारी व रोपाई', en: 'Stage 1: Bed Prep & Planting' },
        organicItems: [
          { name: NUTRIENT_LABELS.cowdung, kgPerBigha: 1100 },
          { name: NUTRIENT_LABELS.vermicompost, kgPerBigha: 150 },
        ],
        chemicalItems: [
          { name: NUTRIENT_LABELS.tsp, kgPerBigha: 25 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 12 },
          { name: NUTRIENT_LABELS.gypsum, kgPerBigha: 12 },
          { name: NUTRIENT_LABELS.zinc, kgPerBigha: 1.5 },
        ],
        applicationMethod: { bn: 'বেডের মাটির সাথে মিশিয়ে চারা রোপণ করুন।', hi: 'बेड की मिट्टी में मिलाकर रोपाई करें।', en: 'Blend into raised soil beds before transplanting.' },
      },
      {
        stageKey: 'split1',
        dayOffset: 25,
        stageTitle: { bn: 'ধাপ ২: ১ম উপরি প্রয়োগ (কুঁড়ি ও শাখা)', hi: 'चरण 2: पहली किस्त (शाखा व कलियां)', en: 'Stage 2: 1st Top-Dress' },
        organicItems: [],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 15 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 6 },
        ],
        applicationMethod: { bn: 'গাছের গোড়ায় রিং করে দিয়ে মাটি তুলে সেচ দিন।', hi: 'पौधे के पास रिंग में डालकर मिट्टी चढ़ाएं।', en: 'Ring-apply around plant base and irrigate lightly.' },
      },
      {
        stageKey: 'split2',
        dayOffset: 50,
        stageTitle: { bn: 'ধাপ ৩: ২য় উপরি প্রয়োগ (ফল সংগ্রহের মাঝে)', hi: 'चरण 3: दूसरी किस्त (फलन चरण)', en: 'Stage 3: 2nd Top-Dress' },
        organicItems: [],
        chemicalItems: [
          { name: NUTRIENT_LABELS.urea, kgPerBigha: 15 },
          { name: NUTRIENT_LABELS.mop, kgPerBigha: 6 },
        ],
        applicationMethod: { bn: 'প্রথম দফা মরিচ তোলার পর দিয়ে হালকা সেচ দিন।', hi: 'पहली तुड़ाई के बाद डालकर सिंचाई करें।', en: 'Apply after first picking to sustain continuous fruiting.' },
      },
    ],
  },
};

export function detectBangladeshAgroZone(lat?: number, lon?: number): BangladeshAgroZoneInfo {
  const safeLat = typeof lat === 'number' && Number.isFinite(lat) ? lat : 23.81;
  const safeLon = typeof lon === 'number' && Number.isFinite(lon) ? lon : 90.41;

  // Haor & Sylhet Basin (North-East: Sylhet, Sunamganj, Habiganj, Netrokona, Kishoreganj)
  if (safeLon >= 90.75 && safeLat >= 24.15) {
    return {
      zoneId: 'haor-acidic',
      zoneName: {
        bn: 'হাওর ও সিলেট অম্লীয় অববাহিকা',
        hi: 'हाओर व सिलहट अम्लीय क्षेत्र',
        en: 'Haor & Sylhet Acidic Basin',
      },
      soilTrait: {
        bn: 'অম্লীয় এঁটেল মাটি ও বৃষ্টির প্রবণতা বেশি',
        hi: 'हल्की अम्लीय चिकनी मिट्टी और अधिक बारिश',
        en: 'Moderately acidic clay-loam with flash-rain runoff risk',
      },
      fertilizerAdjustmentTip: {
        bn: 'জিপিএস অবস্থান হাওর অঞ্চলে—ইউরিয়া একসাথে না দিয়ে ছোট কিস্তিতে দিন এবং অম্লত্ব কমাতে জৈব সার ও ফসফরাস (টিএসপি) সম্পূর্ণ পরিমাণে প্রয়োগ করুন।',
        hi: 'इस क्षेत्र में यूरिया छोटी किस्तों में डालें और अम्लीयता कम करने हेतु जैविक खाद व टीएसपी पूरी मात्रा में दें।',
        en: 'Apply Urea in smaller split doses to prevent runoff, and keep full organic compost + TSP to buffer soil acidity.',
      },
      ureaMultiplier: 0.95,
      organicMultiplier: 1.1,
    };
  }

  // Barind Drought-Prone High Tract (West/Mid-West: Rajshahi, Chapainawabganj, Naogaon, Natore)
  if (safeLon <= 89.05 && safeLat >= 23.95 && safeLat <= 25.15) {
    return {
      zoneId: 'barind-dry',
      zoneName: {
        bn: 'বরেন্দ্র খরাপ্রবণ ও কম জৈব পদার্থ অঞ্চল',
        hi: 'बरेंद्र सूखा व कम जैविक तत्व क्षेत्र',
        en: 'Barind Drought-Prone Clay Tract',
      },
      soilTrait: {
        bn: 'শক্ত খরাপ্রবণ মাটি ও জৈব পদার্থ কম',
        hi: 'कम जैविक पदार्थ वाली सूखी मिट्टी',
        en: 'Low organic matter & dry compact subsoil',
      },
      fertilizerAdjustmentTip: {
        bn: 'জিপিএস অবস্থান বরেন্দ্র অঞ্চলে—জৈব সার (গোবর/ভার্মিকম্পোস্ট) ১৫% বাড়িয়ে দিন ও মাটিতে হালকা সেচের পর বিকেলে সার প্রয়োগ করুন।',
        hi: 'बरेंद्र क्षेत्र में जैविक खाद 15% बढ़ाकर दें और हल्की सिंचाई के बाद शाम को खाद डालें।',
        en: 'Boost organic compost by +15% to retain soil moisture, and always follow top-dressing with light irrigation.',
      },
      ureaMultiplier: 1.0,
      organicMultiplier: 1.15,
    };
  }

  // Northern Alluvial / Tista & Karatoya Belt (Rangpur, Dinajpur, Bogura, Panchagarh, Thakurgaon)
  if (safeLat >= 25.15) {
    return {
      zoneId: 'northern-alluvial',
      zoneName: {
        bn: 'উত্তরাঞ্চল তিস্তা-ব্রহ্মপুত্র বেলে-দোআঁশ অঞ্চল',
        hi: 'उत्तरी बलुई-दोमट कृषि क्षेत्र',
        en: 'Northern Tista Sandy-Loam Belt',
      },
      soilTrait: {
        bn: 'হালকা বেলে-দোআঁশ মাটি; বোরন ও জিংকের ঘাটতি প্রবণ',
        hi: 'बलुई-दोमट मिट्टी, बोरॉन व जिंक की कमी संभावित',
        en: 'Light sandy-loam prone to Boron, Zinc & Potassium leaching',
      },
      fertilizerAdjustmentTip: {
        bn: 'উত্তরাঞ্চলের হালকা মাটিতে বোরন ও দস্তা (জিংক) বাদ দেবেন না এবং পটাশ ও ইউরিয়া ভাগ করে প্রয়োগ করলে ফলন সর্বোচ্চ হয়।',
        hi: 'हल्की मिट्टी में बोरॉन व जिंक जरूर डालें और यूरिया-पोटाश किस्तों में बांटकर दें।',
        en: 'Do not skip Boron & Zinc in northern sandy-loam soil; split Potash & Urea to prevent leaching.',
      },
      ureaMultiplier: 1.0,
      organicMultiplier: 1.1,
    };
  }

  // Coastal Saline / Tidal Belt (Khulna, Satkhira, Barishal, Patuakhali, Cox's Bazar, Noakhali)
  if (safeLat <= 22.85) {
    return {
      zoneId: 'coastal-saline',
      zoneName: {
        bn: 'উপকূলীয় লবণাক্ত ও জোয়ার-ভাটা অঞ্চল',
        hi: 'तटीय खारी व ज्वारीय मिट्टी क्षेत्र',
        en: 'Coastal Tidal & Saline Soil Belt',
      },
      soilTrait: {
        bn: 'হালকা লবণাক্ত ও জিপসাম-পটাশ চাহিদাপূর্ণ মাটি',
        hi: 'हल्की खारी मिट्टी जिसमें जिप्सम व पोटाश की अधिक आवश्यकता है',
        en: 'Tidal soil benefiting from extra organic matter, Gypsum & Potash',
      },
      fertilizerAdjustmentTip: {
        bn: 'উপকূলীয় মাটিতে জৈব সার (২০% বেশি) ও জিপসাম-পটাশ লবণাক্ততার চাপ কমাতে সাহায্য করে; বৃষ্টির পর লবণ ধুয়ে গেলে সার দিন।',
        hi: 'तटीय क्षेत्रों में 20% अधिक जैविक खाद और जिप्सम-पोटाश खारेपन का असर कम करता है।',
        en: 'Add +20% organic compost and full Gypsum + Potash to buffer soil salinity.',
      },
      ureaMultiplier: 0.95,
      organicMultiplier: 1.2,
    };
  }

  // Central Ganges-Brahmaputra Floodplain
  return {
    zoneId: 'central-floodplain',
    zoneName: {
      bn: 'মধ্যাঞ্চল পলি ও দোআঁশ সমভূমি',
      hi: 'केंद्रीय उपजाऊ दोमट मैदान',
      en: 'Central Alluvial Loam Floodplain',
    },
    soilTrait: {
      bn: 'উর্বর দোআঁশ ও পলিমাটি — সুষম এনপিকে প্রয়োগে আদর্শ',
      hi: 'उपजाऊ दोमट मिट्टी, संतुलित खाद के लिए उपयुक्त',
      en: 'Fertile alluvial loam suited for standard balanced BARC dosing',
    },
    fertilizerAdjustmentTip: {
      bn: 'মধ্যাঞ্চলের দোআঁশ মাটিতে পচা গোবর বা ভার্মিকম্পোস্টের সাথে সুষম রাসায়নিক সার নির্ধারিত কিস্তিতে দিলে সর্বোচ্চ ফলন মিলবে।',
      hi: 'सड़ी गोबर खाद के साथ संतुलित रासायनिक खाद समय पर देने से सर्वाधिक उपज मिलेगी।',
      en: 'Combine rotted compost with exact BARC chemical splits on fertile alluvial soil.',
    },
    ureaMultiplier: 1.0,
    organicMultiplier: 1.0,
  };
}

export function getAreaBighaFactor(landArea: number, landUnit: FertilizerLandUnit): number {
  const safeArea = Number.isFinite(landArea) && landArea > 0 ? landArea : 1;
  if (landUnit === 'bigha') return safeArea;
  if (landUnit === 'decimal') return safeArea / 33;
  // 1 acre = 100 decimal = 100 / 33 bigha
  return (safeArea * 100) / 33;
}

export function formatFertilizerQuantity(kgAmount: number, lang: AppLanguage): string {
  if (!Number.isFinite(kgAmount) || kgAmount <= 0) return '—';
  if (kgAmount < 1) {
    const grams = Math.round(kgAmount * 1000);
    return lang === 'bn'
      ? `${grams} গ্রাম`
      : lang === 'hi'
      ? `${grams} ग्राम`
      : `${grams} g`;
  }
  const rounded = kgAmount >= 10 ? Math.round(kgAmount * 10) / 10 : Math.round(kgAmount * 100) / 100;
  return lang === 'bn'
    ? `${rounded} কেজি`
    : lang === 'hi'
    ? `${rounded} किग्रा`
    : `${rounded} kg`;
}

export interface EvaluatedFertilizerWeatherDecision {
  status: FertilizerWeatherStatus;
  headline: string;
  actionDetail: string;
  bestTimeWindow: string;
  rain48hMm: number;
  maxRainProb: number;
  ureaWeatherFactor: number;
  agroZone: BangladeshAgroZoneInfo;
}

export function evaluateFertilizerWeatherDecision(
  weather: WeatherCacheRecord | null,
  cropEntry: CropFertilizerCatalogEntry,
  lang: AppLanguage
): EvaluatedFertilizerWeatherDecision {
  const agroZone = detectBangladeshAgroZone(weather?.location.lat, weather?.location.lon);
  const temp = weather?.temperature ?? 27;
  const humidity = weather?.humidity ?? 72;
  const wind = weather?.windSpeed ?? 8;
  const currentRain = weather?.precipitation ?? 0;
  const rain48hMm = weather
    ? Math.round(weather.forecast.slice(0, 2).reduce((sum, d) => sum + d.rainMm, 0) * 10) / 10
    : 0;
  const maxRainProb = weather
    ? Math.max(0, ...weather.forecast.slice(0, 2).map((d) => d.rainProb))
    : 15;

  // Rule 1: Heavy rain or imminent downpour -> Delay Urea / Potash top-dressing
  if (currentRain >= 3 || rain48hMm >= 15 || maxRainProb >= 65) {
    return {
      status: 'delay',
      headline:
        lang === 'bn'
          ? 'বৃষ্টির ঝুঁকি — রাসায়নিক সার ১–৩ দিন স্থগিত রাখুন'
          : lang === 'hi'
          ? 'बारिश का खतरा — रासायनिक खाद 1-3 दिन टालें'
          : 'Rain Risk — Hold Chemical Top-Dress 1–3 Days',
      actionDetail:
        lang === 'bn'
          ? `আগামী ৪৮ ঘণ্টায় ~${rain48hMm} মি.মি. বৃষ্টির সম্ভাবনা (${maxRainProb}%)। এখন ইউরিয়া বা পটাশ ছিটালে পানিতে ধুয়ে অপচয় হবে। বৃষ্টি থেমে মাটিতে জো এলে প্রয়োগ করুন।`
          : lang === 'hi'
          ? `अगले 48 घंटे में ~${rain48hMm} मिमी बारिश (${maxRainProb}%) की संभावना है। अभी यूरिया या पोटाश बह जाएगा; बारिश रुकने पर डालें।`
          : `Expected ~${rain48hMm} mm rain (${maxRainProb}% chance) in 48h. Hold Urea/MoP so nutrients do not leach out.`,
      bestTimeWindow:
        lang === 'bn'
          ? 'বৃষ্টি থামার পর মাটিতে জো এলে'
          : lang === 'hi'
          ? 'बारिश रुकने के बाद'
          : 'After rain stops & water drains',
      rain48hMm,
      maxRainProb,
      ureaWeatherFactor: 1.0,
      agroZone,
    };
  }

  // Rule 2: Extreme daytime heat -> Apply late afternoon with irrigation
  if (temp >= 34) {
    return {
      status: 'caution',
      headline:
        lang === 'bn'
          ? `তীব্র রোদ (${Math.round(temp)}°C) — শুধু বিকেলে সেচের পর ইউরিয়া দিন`
          : lang === 'hi'
          ? `तेज धूप (${Math.round(temp)}°C) — केवल शाम को सिंचाई बाद खाद दें`
          : `High Heat (${Math.round(temp)}°C) — Apply Only After 4 PM`,
      actionDetail:
        lang === 'bn'
          ? `বর্তমান তাপমাত্রা ${temp}°সে.। রোদের মধ্যে ইউরিয়া দিলে গ্যাস হয়ে উড়ে যায়। বিকেল ৪টার পর হালকা সেচ দিয়ে মাটিতে মিশিয়ে দিন।`
          : lang === 'hi'
          ? `तापमान ${temp}°C है। दोपहर में यूरिया उड़ जाता है; शाम 4 बजे के बाद हल्की सिंचाई कर डालें।`
          : `At ${temp}°C, daytime Urea volatilizes. Irrigate lightly and broadcast after 4:00 PM.`,
      bestTimeWindow:
        lang === 'bn'
          ? 'বিকাল ৪:০০ – সন্ধ্যা ৬:০০ টা'
          : lang === 'hi'
          ? 'शाम 4:00 – 6:00 बजे'
          : '4:00 PM – 6:00 PM',
      rain48hMm,
      maxRainProb,
      ureaWeatherFactor: 1.0,
      agroZone,
    };
  }

  // Rule 3: High humidity fungal risk -> Trim Urea by 15%
  if (humidity >= 85 && temp >= 14 && temp <= 28) {
    return {
      status: 'caution',
      headline:
        lang === 'bn'
          ? 'উচ্চ আর্দ্রতা — ইউরিয়া ১৫% কমিয়ে ও পটাশসহ দিন'
          : lang === 'hi'
          ? 'अधिक नमी — यूरिया 15% कम करें'
          : 'High Humidity — Reduce Urea Split by 15%',
      actionDetail:
        lang === 'bn'
          ? `বাতাসে আর্দ্রতা ${humidity}%। এখন বেশি ইউরিয়া দিলে গাছ নরম হয়ে ব্লাইট/ধ্বসা রোগ হতে পারে, তাই নির্ধারিত ইউরিয়া ১৫% কমিয়ে দিন। ${cropEntry.weatherSensitivityNote.bn}`
          : lang === 'hi'
          ? `हवा में नमी ${humidity}% है। अधिक यूरिया से रोग फैल सकते हैं, इसलिए 15% कम यूरिया डालें।`
          : `Humidity is ${humidity}%. Trim Urea top-dress by 15% to keep stems resilient against fungal blight.`,
      bestTimeWindow:
        lang === 'bn'
          ? 'সকাল ৮:৩০ – ১০:০০ টা (শিশির শুকালে)'
          : lang === 'hi'
          ? 'सुबह 8:30 – 10:00 बजे'
          : '8:30 AM – 10:00 AM (once dew dries)',
      rain48hMm,
      maxRainProb,
      ureaWeatherFactor: 0.85,
      agroZone,
    };
  }

  // Rule 4: Gusty wind -> Avoid foliar spray
  if (wind >= 20) {
    return {
      status: 'caution',
      headline:
        lang === 'bn'
          ? 'দমকা বাতাস — পাতার স্প্রে স্থগিত, মাটিতে সার দিন'
          : lang === 'hi'
          ? 'तेज हवा — पत्ती पर स्प्रे रोकें, जड़ में खाद दें'
          : 'Windy — Skip Foliar Spray, Soil-Apply Safely',
      actionDetail:
        lang === 'bn'
          ? `বাতাসের গতি ${wind} কি.মি./ঘণ্টা। দানাদার জৈব সার বা ইউরিয়া মাটিতে মিশিয়ে দিতে পারেন, তবে জিংক/বোরন তরল স্প্রে এখন করবেন না।`
          : lang === 'hi'
          ? `हवा ${wind} किमी/घंटा है। तरल स्प्रे टालें, दानेदार खाद जड़ों के पास डालें।`
          : `Wind at ${wind} km/h causes spray drift. Incorporate granular fertilizers into soil; skip foliar sprays.`,
      bestTimeWindow:
        lang === 'bn'
          ? 'বাতাস কমলে বিকেল ৪:৩০ এর পর'
          : lang === 'hi'
          ? 'हवा शांत होने पर शाम को'
          : 'After wind calms (<15 km/h)',
      rain48hMm,
      maxRainProb,
      ureaWeatherFactor: 1.0,
      agroZone,
    };
  }

  // Optimal weather
  return {
    status: 'safe',
    headline:
      lang === 'bn'
        ? 'সার প্রয়োগের আদর্শ আবহাওয়া (সবুজ সংকেত)'
        : lang === 'hi'
        ? 'खाद डालने के लिए अनुकूल मौसम (सुरक्षित)'
        : 'Ideal Weather for Fertilizer Application',
    actionDetail:
      lang === 'bn'
        ? `${weather?.location.districtName ?? 'এলাকায়'} তাপমাত্রা ${temp}°সে., আর্দ্রতা ${humidity}% এবং ভারী বৃষ্টির ঝুঁকি নেই—নির্ধারিত সূচি অনুযায়ী জৈব ও রাসায়নিক সার প্রয়োগ করা নিরাপদ।`
        : lang === 'hi'
        ? `${weather?.location.districtName ?? 'आपके क्षेत्र'} में तापमान ${temp}°C व नमी ${humidity}% है—खाद डालना पूरी तरह सुरक्षित है।`
        : `${weather?.location.districtName ?? 'Local area'} is ${temp}°C with ${humidity}% humidity and low rain risk—safe to apply scheduled fertilizers.`,
    bestTimeWindow:
      lang === 'bn'
        ? 'সকাল ৭:০০–৯:৩০ বা বিকাল ৩:৩০–৫:৩০'
        : lang === 'hi'
        ? 'सुबह 7-9:30 या शाम 3:30-5:30'
        : '7:00–9:30 AM or 3:30–5:30 PM',
    rain48hMm,
    maxRainProb,
    ureaWeatherFactor: 1.0,
    agroZone,
  };
}

export function buildOfflineFertilizerAiAdvice(
  cropId: string,
  cropName: string,
  weather: WeatherCacheRecord | null,
  lang: AppLanguage
): FertilizerAiAdviceRecord {
  const entry = CROP_FERTILIZER_CATALOG[cropId] ?? CROP_FERTILIZER_CATALOG['cal-boro-rice'];
  const decision = evaluateFertilizerWeatherDecision(weather, entry, lang);
  const district = weather?.location.districtName ?? (lang === 'bn' ? 'আপনার এলাকা' : lang === 'hi' ? 'आपका क्षेत्र' : 'Your Location');

  return {
    cropId,
    districtName: district,
    weatherReadiness: decision.status,
    readinessHeadline: decision.headline,
    weatherAdjustmentAdvice: decision.actionDetail,
    organicTip: entry.organicSummary[lang],
    chemicalTip: entry.chemicalSummary[lang],
    regionalSoilTip: decision.agroZone.fertilizerAdjustmentTip[lang],
    audioSummary:
      lang === 'bn'
        ? `${district} এলাকার আবহাওয়া অনুযায়ী ${cropName} ফসলের সার নির্দেশিকা: ${decision.headline}। ${entry.organicSummary.bn} ${decision.agroZone.fertilizerAdjustmentTip.bn}`
        : lang === 'hi'
        ? `${district} के मौसम के अनुसार ${cropName} खाद सलाह: ${decision.headline}। ${entry.organicSummary.hi}`
        : `${district} local weather fertilizer plan for ${cropName}: ${decision.headline}. ${entry.organicSummary.en}`,
    generatedAt: new Date().toISOString(),
    language: lang,
    source: 'offline-guide',
  };
}
