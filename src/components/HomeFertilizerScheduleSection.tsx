import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  CloudRain,
  Compass,
  Droplets,
  FlaskConical,
  Leaf,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
  Sun,
  Volume2,
  Wind,
} from 'lucide-react';
import { CROP_CALENDAR_DATA } from '../catalog/cropCalendarData';
import {
  buildOfflineFertilizerAiAdvice,
  CROP_FERTILIZER_CATALOG,
  evaluateFertilizerWeatherDecision,
  formatFertilizerQuantity,
  getAreaBighaFactor,
} from '../catalog/cropFertilizerCatalog';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { detectDeviceGps } from '../lib/weatherService';
import {
  AppLanguage,
  FertilizerAiAdviceRecord,
  FertilizerLandUnit,
  GeoLocationInfo,
  WeatherCacheRecord,
} from '../types/agri';

const FERTILIZER_AI_CACHE_KEY = 'krishi_mitra_fert_ai_cache_v1';

interface HomeFertilizerScheduleSectionProps {
  lang: AppLanguage;
  isOnline: boolean;
  weather: WeatherCacheRecord | null;
  selectedCropId: string;
  onSelectCropId: (cropId: string) => void;
  plantingDate: string;
  onPlantingDateChange: (dateStr: string) => void;
  defaultFarmArea: string;
  defaultFarmUnit: FertilizerLandUnit;
  onUpdateLocation: (loc: GeoLocationInfo) => Promise<void>;
}

const COPY: Record<
  AppLanguage,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    gpsBtn: string;
    gpsLoading: string;
    gpsLockedLabel: string;
    gpsFallbackWarn: string;
    listenBtn: string;
    aiAnalyzeBtn: string;
    aiAnalyzing: string;
    cropSelectLabel: string;
    landAreaLabel: string;
    landUnitLabel: string;
    sowDateLabel: string;
    units: Record<FertilizerLandUnit, string>;
    organicTitle: string;
    organicSubtitle: string;
    chemicalTitle: string;
    chemicalSubtitle: string;
    scheduleTitle: string;
    scheduleSubtitle: string;
    dayPrefix: string;
    stageDone: string;
    stageDueNow: string;
    stageUpcoming: string;
    weatherDelayedNote: string;
    bestTimeLabel: string;
    agroZoneLabel: string;
    aiBoxTitle: string;
    aiSourceLive: string;
    aiSourceOffline: string;
    noOrganicForStage: string;
    noChemicalForStage: string;
    tempLabel: string;
    humidityLabel: string;
    windLabel: string;
    rain48hLabel: string;
  }
> = {
  bn: {
    eyebrow: 'ডিভাইস জিপিএস ও স্থানীয় আবহাওয়া ভিত্তিক সার নির্দেশিকা',
    title: 'প্রতিটি ফসলের জৈব ও রাসায়নিক সার প্রয়োগ সময়সূচি',
    subtitle:
      'আপনার ফোনের জিপিএস অবস্থান, এলাকার মাটি এবং আগামী ৪৮ ঘণ্টার বৃষ্টি-তাপমাত্রা অনুযায়ী প্রতিটি ফসলের নির্দিষ্ট সার ও সময় নির্ধারিত হয়।',
    gpsBtn: 'ডিভাইসের জিপিএস দিয়ে লোকেশন নিন',
    gpsLoading: 'জিপিএস খোঁজা হচ্ছে...',
    gpsLockedLabel: 'সক্রিয় জিপিএস অবস্থান',
    gpsFallbackWarn: 'ডিভাইসে জিপিএস পাওয়া যায়নি; ব্রাউজার লোকেশন অনুমতি চালু করে আবার চেষ্টা করুন।',
    listenBtn: 'সারের সময়সূচি শুনুন',
    aiAnalyzeBtn: 'এআই আবহাওয়া ও সার বিশ্লেষণ',
    aiAnalyzing: 'বিশ্লেষণ হচ্ছে...',
    cropSelectLabel: 'ফসল নির্বাচন করুন',
    landAreaLabel: 'জমির পরিমাণ',
    landUnitLabel: 'একক',
    sowDateLabel: 'রোপণ / বপন তারিখ',
    units: { bigha: 'বিঘা (৩৩ শতক)', decimal: 'শতাংশ', acre: 'একর' },
    organicTitle: 'জৈব সার ও পরিমাণ',
    organicSubtitle: 'মাটির উর্বরতা বাড়ায় এবং রাসায়নিক সারের অপচয় কমায়',
    chemicalTitle: 'রাসায়নিক সার ও পরিমাণ',
    chemicalSubtitle: 'আবহাওয়া ও আঞ্চলিক মাটি অনুযায়ী সমন্বিত মাত্রা',
    scheduleTitle: 'রোপণ থেকে ধাপভিত্তিক সার প্রয়োগ সময়সূচি',
    scheduleSubtitle: 'আবহাওয়া ও রোপণের তারিখ অনুযায়ী প্রতিটি কিস্তির তারিখ ও পদ্ধতি',
    dayPrefix: 'দিন',
    stageDone: 'সময় অতিক্রান্ত',
    stageDueNow: 'এখন প্রয়োগযোগ্য',
    stageUpcoming: 'আসন্ন ধাপ',
    weatherDelayedNote: 'বৃষ্টির পূর্বাভাসে কিস্তি ১–৩ দিন পিছিয়ে দিন',
    bestTimeLabel: 'উপযুক্ত সময়',
    agroZoneLabel: 'জিপিএস কৃষি অঞ্চল',
    aiBoxTitle: 'কৃষি বিশেষজ্ঞের স্থানীয় সার ও আবহাওয়া পরামর্শ',
    aiSourceLive: 'লাইভ এআই ও জিপিএস বিশ্লেষণ',
    aiSourceOffline: 'অফলাইন আঞ্চলিক নির্দেশিকা',
    noOrganicForStage: 'এই ধাপে আলাদা জৈব সার লাগবে না',
    noChemicalForStage: 'এই ধাপে আলাদা রাসায়নিক সার নেই',
    tempLabel: 'তাপমাত্রা',
    humidityLabel: 'আর্দ্রতা',
    windLabel: 'বাতাস',
    rain48hLabel: '৪৮ঘণ্টা বৃষ্টি',
  },
  hi: {
    eyebrow: 'डिवाइस जीपीएस व स्थानीय मौसम आधारित खाद मार्गदर्शिका',
    title: 'प्रत्येक फसल के लिए जैविक व रासायनिक खाद समय-सारणी',
    subtitle:
      'आपके डिवाइस के GPS स्थान, स्थानीय मिट्टी और अगले 48 घंटे की बारिश व तापमान के अनुसार हर फसल की सटीक खाद मात्रा व समय तय होता है।',
    gpsBtn: 'डिवाइस GPS से लोकेशन लें',
    gpsLoading: 'GPS खोजा जा रहा है...',
    gpsLockedLabel: 'सक्रिय GPS स्थान',
    gpsFallbackWarn: 'डिवाइस GPS नहीं मिल सका; कृपया ब्राउज़र लोकेशन अनुमति दें।',
    listenBtn: 'खाद शेड्यूल सुनें',
    aiAnalyzeBtn: 'AI मौसम व खाद विश्लेषण',
    aiAnalyzing: 'विश्लेषण जारी...',
    cropSelectLabel: 'फसल चुनें',
    landAreaLabel: 'खेत का क्षेत्रफल',
    landUnitLabel: 'इकाई',
    sowDateLabel: 'बुवाई / रोपाई तिथि',
    units: { bigha: 'बीघा (33 डिसमिल)', decimal: 'डिसमिल', acre: 'एकड़' },
    organicTitle: 'जैविक खाद व मात्रा',
    organicSubtitle: 'मिट्टी की उर्वरता बढ़ाती है और रासायनिक खाद की बचत करती है',
    chemicalTitle: 'रासायनिक खाद व मात्रा',
    chemicalSubtitle: 'मौसम व क्षेत्रीय मिट्टी के अनुसार संतुलित मात्रा',
    scheduleTitle: 'चरणबद्ध खाद प्रयोग समय-सारणी',
    scheduleSubtitle: 'रोपाई तिथि और स्थानीय मौसम के अनुसार हर किस्त की तारीख व विधि',
    dayPrefix: 'दिन',
    stageDone: 'समय पूर्ण',
    stageDueNow: 'अभी डालने योग्य',
    stageUpcoming: 'आगामी चरण',
    weatherDelayedNote: 'बारिश के अनुमान से किस्त 1-3 दिन टालें',
    bestTimeLabel: 'उचित समय',
    agroZoneLabel: 'GPS कृषि क्षेत्र',
    aiBoxTitle: 'कृषि विशेषज्ञ की स्थानीय मौसम व खाद सलाह',
    aiSourceLive: 'लाइव AI व GPS विश्लेषण',
    aiSourceOffline: 'ऑफलाइन क्षेत्रीय गाइड',
    noOrganicForStage: 'इस चरण में अलग जैविक खाद नहीं',
    noChemicalForStage: 'इस चरण में रासायनिक खाद नहीं',
    tempLabel: 'तापमान',
    humidityLabel: 'नमी',
    windLabel: 'हवा',
    rain48hLabel: '48घं बारिश',
  },
  en: {
    eyebrow: 'Device GPS & Local Weather Fertilizer Scheduler',
    title: 'Crop-Specific Organic & Chemical Fertilizer Schedule',
    subtitle:
      'Calculates exact organic and chemical dosages and application dates for every crop from your live device GPS location and 48-hour forecast.',
    gpsBtn: 'Use Device GPS Location',
    gpsLoading: 'Locking GPS...',
    gpsLockedLabel: 'Active GPS Location',
    gpsFallbackWarn: 'Device GPS unavailable; allow location permission and retry.',
    listenBtn: 'Listen Schedule',
    aiAnalyzeBtn: 'Analyze Weather & Soil (AI)',
    aiAnalyzing: 'Analyzing...',
    cropSelectLabel: 'Select Crop',
    landAreaLabel: 'Farm Area',
    landUnitLabel: 'Unit',
    sowDateLabel: 'Sowing / Planting Date',
    units: { bigha: 'Bigha (33 dec)', decimal: 'Decimal', acre: 'Acre' },
    organicTitle: 'Organic Fertilizers & Dose',
    organicSubtitle: 'Builds soil carbon and prevents nutrient leaching',
    chemicalTitle: 'Chemical Fertilizers & Dose',
    chemicalSubtitle: 'Adjusted for your GPS soil zone and weather conditions',
    scheduleTitle: 'Stage-by-Stage Application Timeline',
    scheduleSubtitle: 'Exact application dates and field method from sowing day',
    dayPrefix: 'Day',
    stageDone: 'Window Passed',
    stageDueNow: 'Due Now',
    stageUpcoming: 'Upcoming',
    weatherDelayedNote: 'Delay chemical split 1–3 days due to forecast rain',
    bestTimeLabel: 'Best Window',
    agroZoneLabel: 'GPS Agro Zone',
    aiBoxTitle: 'Local Weather & Soil Fertilizer Advisory',
    aiSourceLive: 'Live AI & GPS Analysis',
    aiSourceOffline: 'Offline Regional Guide',
    noOrganicForStage: 'No extra organic dose at this stage',
    noChemicalForStage: 'No chemical dose at this stage',
    tempLabel: 'Temp',
    humidityLabel: 'Humidity',
    windLabel: 'Wind',
    rain48hLabel: '48h Rain',
  },
};

function readAiCacheMap(): Record<string, FertilizerAiAdviceRecord> {
  try {
    const raw = window.localStorage.getItem(FERTILIZER_AI_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, FertilizerAiAdviceRecord>) : {};
  } catch {
    return {};
  }
}

function writeAiCacheEntry(key: string, value: FertilizerAiAdviceRecord): void {
  try {
    const current = readAiCacheMap();
    const keys = Object.keys(current);
    if (keys.length > 24) {
      delete current[keys[0]];
    }
    current[key] = value;
    window.localStorage.setItem(FERTILIZER_AI_CACHE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeNumericInput(raw: string): string {
  const bnDigits = '০১২৩৪৫৬৭৮৯';
  const hiDigits = '०१२३४५६७८९';
  return raw
    .trim()
    .replace(/[০-৯]/g, (ch) => String(bnDigits.indexOf(ch)))
    .replace(/[०-९]/g, (ch) => String(hiDigits.indexOf(ch)))
    .replace(/।/g, '.');
}

function addDaysToIsoDate(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map(Number);
  const base =
    parts.length === 3 && parts.every((n) => Number.isFinite(n))
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const HomeFertilizerScheduleSection: React.FC<HomeFertilizerScheduleSectionProps> = ({
  lang,
  isOnline,
  weather,
  selectedCropId,
  onSelectCropId,
  plantingDate,
  onPlantingDateChange,
  defaultFarmArea,
  defaultFarmUnit,
  onUpdateLocation,
}) => {
  const { playTrack } = useAudioPlayer();
  const c = COPY[lang];

  const [landAreaInput, setLandAreaInput] = useState<string>(() => {
    const parsed = Number(normalizeNumericInput(defaultFarmArea || ''));
    return Number.isFinite(parsed) && parsed > 0 ? String(parsed) : '1';
  });
  const [landUnit, setLandUnit] = useState<FertilizerLandUnit>(() => defaultFarmUnit || 'bigha');
  const hasEditedLandRef = useRef(false);
  const [isGpsBusy, setIsGpsBusy] = useState(false);
  const [gpsStatusNotice, setGpsStatusNotice] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);
  const [isAiBusy, setIsAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [liveAiAdvice, setLiveAiAdvice] = useState<FertilizerAiAdviceRecord | null>(null);

  useEffect(() => {
    if (hasEditedLandRef.current) return;
    const parsed = Number(normalizeNumericInput(defaultFarmArea || ''));
    if (Number.isFinite(parsed) && parsed > 0) {
      setLandAreaInput(String(parsed));
    }
    if (defaultFarmUnit) {
      setLandUnit(defaultFarmUnit);
    }
  }, [defaultFarmArea, defaultFarmUnit]);

  const selectedCrop = useMemo(
    () => CROP_CALENDAR_DATA.find((item) => item.id === selectedCropId) ?? CROP_CALENDAR_DATA[0],
    [selectedCropId]
  );

  const cropFertCatalog = useMemo(
    () => CROP_FERTILIZER_CATALOG[selectedCrop.id] ?? CROP_FERTILIZER_CATALOG['cal-boro-rice'],
    [selectedCrop.id]
  );

  const numericLandArea = useMemo(() => {
    const n = Number(normalizeNumericInput(landAreaInput));
    return Number.isFinite(n) && n > 0 ? Math.min(500, n) : 1;
  }, [landAreaInput]);

  const bighaFactor = useMemo(
    () => getAreaBighaFactor(numericLandArea, landUnit),
    [numericLandArea, landUnit]
  );

  const weatherDecision = useMemo(
    () => evaluateFertilizerWeatherDecision(weather, cropFertCatalog, lang),
    [weather, cropFertCatalog, lang]
  );

  const elapsedDays = useMemo(() => {
    const parts = plantingDate.split('-').map(Number);
    const sow =
      parts.length === 3 && parts.every((n) => Number.isFinite(n))
        ? new Date(parts[0], parts[1] - 1, parts[2])
        : new Date();
    const now = new Date();
    const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((todayMid.getTime() - sow.getTime()) / (1000 * 60 * 60 * 24));
  }, [plantingDate]);

  const scaledNutrients = useMemo(() => {
    return cropFertCatalog.nutrients.map((nut) => {
      const zoneMult =
        nut.category === 'organic'
          ? weatherDecision.agroZone.organicMultiplier
          : nut.nutrientKey === 'urea'
          ? weatherDecision.agroZone.ureaMultiplier * weatherDecision.ureaWeatherFactor
          : 1;
      const totalKg = nut.amountPerBighaKg * bighaFactor * zoneMult;
      return {
        ...nut,
        totalKg,
        formattedQty: formatFertilizerQuantity(totalKg, lang),
      };
    });
  }, [cropFertCatalog.nutrients, bighaFactor, weatherDecision, lang]);

  const organicNutrients = useMemo(
    () => scaledNutrients.filter((item) => item.category === 'organic'),
    [scaledNutrients]
  );
  const chemicalNutrients = useMemo(
    () => scaledNutrients.filter((item) => item.category === 'chemical'),
    [scaledNutrients]
  );

  const localeCode = lang === 'bn' ? 'bn-BD' : lang === 'hi' ? 'hi-IN' : 'en-GB';

  const scaledStages = useMemo(() => {
    return cropFertCatalog.stageSplits.map((stage) => {
      const isDelayedByRain = stage.dayOffset > 0 && weatherDecision.status === 'delay';
      const adjustedOffset = isDelayedByRain ? stage.dayOffset + 2 : stage.dayOffset;
      const targetIso = addDaysToIsoDate(plantingDate, adjustedOffset);
      const formattedDate = new Date(`${targetIso}T00:00:00`).toLocaleDateString(localeCode, {
        day: 'numeric',
        month: 'short',
      });

      const organicList = stage.organicItems.map((oi) => ({
        name: oi.name[lang],
        qty: formatFertilizerQuantity(
          oi.kgPerBigha * bighaFactor * weatherDecision.agroZone.organicMultiplier,
          lang
        ),
      }));

      const chemicalList = stage.chemicalItems.map((ci) => {
        const isUrea = ci.name.en.toLowerCase().includes('urea');
        const mult = isUrea
          ? weatherDecision.agroZone.ureaMultiplier * weatherDecision.ureaWeatherFactor
          : 1;
        return {
          name: ci.name[lang],
          qty: formatFertilizerQuantity(ci.kgPerBigha * bighaFactor * mult, lang),
        };
      });

      const diffFromTarget = elapsedDays - adjustedOffset;
      const stageStatus: 'done' | 'due' | 'upcoming' =
        diffFromTarget > 5 ? 'done' : diffFromTarget >= -3 ? 'due' : 'upcoming';

      return {
        ...stage,
        adjustedOffset,
        formattedDate,
        organicList,
        chemicalList,
        stageStatus,
        isDelayedByRain,
      };
    });
  }, [cropFertCatalog.stageSplits, weatherDecision, plantingDate, localeCode, bighaFactor, lang, elapsedDays]);

  const districtKey = weather?.location.districtName ?? 'default';
  const cacheKey = `${selectedCrop.id}:${districtKey}:${weatherDecision.status}:${lang}`;

  useEffect(() => {
    setAiError(null);
    const cached = readAiCacheMap()[cacheKey];
    if (cached) {
      setLiveAiAdvice(cached);
    } else {
      setLiveAiAdvice(null);
    }
  }, [cacheKey]);

  const activeAdvice = useMemo(
    () =>
      liveAiAdvice ??
      buildOfflineFertilizerAiAdvice(selectedCrop.id, selectedCrop.cropName[lang], weather, lang),
    [liveAiAdvice, selectedCrop, weather, lang]
  );

  const handleLockGps = async () => {
    setIsGpsBusy(true);
    setGpsStatusNotice(null);
    try {
      const gpsLoc = await detectDeviceGps(lang);
      await onUpdateLocation(gpsLoc);
      setGpsStatusNotice({
        tone: 'ok',
        text:
          lang === 'bn'
            ? `জিপিএস লোকেশন পাওয়া গেছে: ${gpsLoc.districtName} (${gpsLoc.lat.toFixed(3)}, ${gpsLoc.lon.toFixed(3)}) — আবহাওয়া অনুযায়ী সারের সময়সূচি আপডেট হয়েছে।`
            : lang === 'hi'
            ? `GPS लोकेशन मिल गई: ${gpsLoc.districtName} — खाद समय-सारणी अपडेट हो गई।`
            : `GPS locked: ${gpsLoc.districtName} (${gpsLoc.lat.toFixed(3)}, ${gpsLoc.lon.toFixed(3)}) — fertilizer timing updated.`,
      });
    } catch {
      setGpsStatusNotice({ tone: 'warn', text: c.gpsFallbackWarn });
    } finally {
      setIsGpsBusy(false);
    }
  };

  const handleFetchAiAdvice = useCallback(async () => {
    const targetCropName = selectedCrop?.cropName?.[lang]?.trim() || selectedCrop?.cropName?.en?.trim() || '';
    if (!isOnline || !targetCropName) return;
    setIsAiBusy(true);
    setAiError(null);
    try {
      const summaryLines = scaledNutrients
        .map((n) => `${n.name[lang]}: ${n.formattedQty}`)
        .join(', ');

      const res = await fetch('/api/fertilizer-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(35000),
        body: JSON.stringify({
          cropId: selectedCrop.id,
          cropName: targetCropName,
          landArea: numericLandArea,
          landUnit,
          elapsedDays: Math.max(0, elapsedDays),
          language: lang,
          agroZoneName: weatherDecision.agroZone.zoneName[lang],
          calculatedScheduleSummary: summaryLines,
          weatherContext: weather
            ? {
                districtName: weather.location.districtName,
                lat: weather.location.lat,
                lon: weather.location.lon,
                temperature: weather.temperature,
                humidity: weather.humidity,
                windSpeed: weather.windSpeed,
                precipitation: weather.precipitation,
                rain48hMm: weatherDecision.rain48hMm,
                maxRainProb: weatherDecision.maxRainProb,
              }
            : null,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : null;
      if (!res.ok || !data) {
        throw new Error(typeof data?.error === 'string' ? data.error : 'AI analysis failed');
      }

      const record: FertilizerAiAdviceRecord = {
        cropId: selectedCrop.id,
        districtName: String(data.districtName || weather?.location.districtName || ''),
        weatherReadiness: data.weatherReadiness || weatherDecision.status,
        readinessHeadline: String(data.readinessHeadline || weatherDecision.headline),
        weatherAdjustmentAdvice: String(data.weatherAdjustmentAdvice || weatherDecision.actionDetail),
        organicTip: String(data.organicTip || cropFertCatalog.organicSummary[lang]),
        chemicalTip: String(data.chemicalTip || cropFertCatalog.chemicalSummary[lang]),
        regionalSoilTip: String(data.regionalSoilTip || weatherDecision.agroZone.fertilizerAdjustmentTip[lang]),
        audioSummary: String(data.audioSummary || ''),
        generatedAt: String(data.generatedAt || new Date().toISOString()),
        language: lang,
        source: 'ai',
      };

      writeAiCacheEntry(cacheKey, record);
      setLiveAiAdvice(record);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to fetch AI advisory');
    } finally {
      setIsAiBusy(false);
    }
  }, [
    isOnline,
    scaledNutrients,
    lang,
    selectedCrop,
    numericLandArea,
    landUnit,
    elapsedDays,
    weatherDecision,
    weather,
    cropFertCatalog,
    cacheKey,
  ]);

  const handleListenSchedule = () => {
    const orgText = organicNutrients.map((n) => `${n.name[lang]} ${n.formattedQty}`).join(', ');
    const chemText = chemicalNutrients.map((n) => `${n.name[lang]} ${n.formattedQty}`).join(', ');
    const nextStage =
      scaledStages.find((s) => s.stageStatus === 'due') ??
      scaledStages.find((s) => s.stageStatus === 'upcoming') ??
      scaledStages[0];

    const script =
      lang === 'bn'
        ? `${weather?.location.districtName ?? 'আপনার এলাকার'} আবহাওয়া ও জিপিএস অনুযায়ী ${selectedCrop.cropName.bn} ফসলের সার হিসাব (${numericLandArea} ${c.units[landUnit]}): ${weatherDecision.headline}। জৈব সার লাগবে: ${orgText}। রাসায়নিক সার লাগবে: ${chemText}। পরবর্তী ধাপ ${nextStage.stageTitle.bn} (${nextStage.formattedDate}): ${nextStage.applicationMethod.bn}`
        : lang === 'hi'
        ? `${weather?.location.districtName ?? 'आपके क्षेत्र'} के GPS व मौसम के अनुसार ${selectedCrop.cropName.hi} की खाद मात्रा: ${weatherDecision.headline}। जैविक खाद: ${orgText}। रासायनिक खाद: ${chemText}।`
        : `${weather?.location.districtName ?? 'Local'} GPS & weather fertilizer plan for ${selectedCrop.cropName.en}: ${weatherDecision.headline}. Organic: ${orgText}. Chemical: ${chemText}.`;

    playTrack({
      id: `fert-schedule-${selectedCrop.id}-${districtKey}-${lang}`,
      title: `${selectedCrop.cropName[lang]} · ${c.chemicalTitle}`,
      subtitle: weather?.location.districtName ?? weatherDecision.agroZone.zoneName[lang],
      text: activeAdvice.source === 'ai' && activeAdvice.audioSummary ? `${activeAdvice.audioSummary} ${script}` : script,
      language: lang,
    });
  };

  const readinessBannerTone =
    weatherDecision.status === 'delay'
      ? {
          wrap: 'border-red-300 bg-[#FEF2F2]',
          text: 'text-red-900',
          iconWrap: 'bg-red-100 text-red-700',
          icon: <CloudRain className="h-6 w-6" />,
        }
      : weatherDecision.status === 'caution'
      ? {
          wrap: 'border-amber-300 bg-[#FFFBEB]',
          text: 'text-amber-950',
          iconWrap: 'bg-amber-100 text-amber-800',
          icon: <AlertTriangle className="h-6 w-6" />,
        }
      : {
          wrap: 'border-[#2E7D32]/30 bg-[#E8F5E9]',
          text: 'text-[#1B5E20]',
          iconWrap: 'bg-white text-[#1B5E20]',
          icon: <ShieldCheck className="h-6 w-6" />,
        };

  const gpsLocked = weather?.location.source === 'gps';

  return (
    <section
      id="fertilizer-schedule"
      aria-label={c.title}
      className="scroll-mt-20 border-b border-zinc-200 bg-white py-8 sm:py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Section Header + Primary Actions */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5E9] text-[#1B5E20]">
              <FlaskConical className="h-7 w-7" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wide text-[#4D6A1F]">{c.eyebrow}</p>
              <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl text-balance">
                {c.title}
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600">{c.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleLockGps}
              disabled={isGpsBusy}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0369A1] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#075985] disabled:opacity-60 whitespace-nowrap"
            >
              <Compass className={`h-4 w-4 shrink-0 ${isGpsBusy ? 'animate-spin' : ''}`} />
              <span>{isGpsBusy ? c.gpsLoading : c.gpsBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleListenSchedule}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F766E]/30 bg-[#F0FDFA] px-4 py-2 text-xs sm:text-sm font-semibold text-[#115E59] transition-colors hover:bg-[#CCFBF1]/60 whitespace-nowrap"
            >
              <Volume2 className="h-4 w-4 shrink-0" />
              <span>{c.listenBtn}</span>
            </button>
          </div>
        </div>

        {gpsStatusNotice && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium ${
              gpsStatusNotice.tone === 'ok'
                ? 'border-[#2E7D32]/30 bg-[#EEF4EA] text-[#1F4E23]'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            <MapPin className="h-4 w-4 shrink-0" />
            <span>{gpsStatusNotice.text}</span>
          </div>
        )}

        {/* Crop Tabs + Farm Size & Planting Date Controls */}
        <div className="rounded-2xl border border-zinc-200 bg-[#F8F9F7] p-4 sm:p-5 space-y-4">
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-700">
              <Sprout className="h-4 w-4 text-[#2E7D32]" />
              <span>{c.cropSelectLabel}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {CROP_CALENDAR_DATA.map((crop) => {
                const active = crop.id === selectedCrop.id;
                return (
                  <button
                    key={crop.id}
                    type="button"
                    onClick={() => onSelectCropId(crop.id)}
                    className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#2E7D32] bg-[#2E7D32] text-white shadow-xs'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-[#2E7D32]/50 hover:text-[#1B5E20]'
                    }`}
                  >
                    {crop.cropName[lang]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-zinc-200/80 pt-4">
            <div>
              <label htmlFor="fert-land-area" className="block text-xs font-semibold text-zinc-700 mb-1">
                {c.landAreaLabel}
              </label>
              <input
                id="fert-land-area"
                type="text"
                inputMode="decimal"
                value={landAreaInput}
                onChange={(e) => {
                  hasEditedLandRef.current = true;
                  setLandAreaInput(e.target.value);
                }}
                className="min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm font-mono-tabular text-zinc-900 focus:border-[#2E7D32] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="fert-land-unit" className="block text-xs font-semibold text-zinc-700 mb-1">
                {c.landUnitLabel}
              </label>
              <select
                id="fert-land-unit"
                value={landUnit}
                onChange={(e) => {
                  hasEditedLandRef.current = true;
                  setLandUnit(e.target.value as FertilizerLandUnit);
                }}
                className="min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-[#2E7D32] focus:outline-none"
              >
                <option value="bigha">{c.units.bigha}</option>
                <option value="decimal">{c.units.decimal}</option>
                <option value="acre">{c.units.acre}</option>
              </select>
            </div>

            <div>
              <label htmlFor="fert-sow-date" className="block text-xs font-semibold text-zinc-700 mb-1">
                {c.sowDateLabel}
              </label>
              <input
                id="fert-sow-date"
                type="date"
                value={plantingDate}
                onChange={(e) => onPlantingDateChange(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white px-3.5 text-sm font-mono-tabular text-zinc-900 focus:border-[#2E7D32] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Live GPS + Local Weather Readiness Banner */}
        <div className={`rounded-2xl border p-4 sm:p-5 ${readinessBannerTone.wrap}`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${readinessBannerTone.iconWrap}`}
              >
                {readinessBannerTone.icon}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-zinc-700">
                  <MapPin className="h-3.5 w-3.5 text-[#0369A1] shrink-0" />
                  <span>
                    {weather?.location.districtName ?? '--'}
                    {gpsLocked ? ` (${c.gpsLockedLabel})` : ''}
                  </span>
                  {weather && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {weather.location.lat.toFixed(2)}°N, {weather.location.lon.toFixed(2)}°E
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    {c.agroZoneLabel}: {weatherDecision.agroZone.zoneName[lang]}
                  </span>
                </div>
                <h3 className={`text-base sm:text-lg font-bold ${readinessBannerTone.text}`}>
                  {weatherDecision.headline}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-zinc-800">
                  {weatherDecision.actionDetail}
                </p>
              </div>
            </div>

            {/* Compact Tabular Weather Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 shrink-0 rounded-xl border border-black/10 bg-white/80 p-3 text-xs">
              <div className="flex items-center gap-1.5">
                <Sun className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <div>
                  <span className="block text-[11px] text-zinc-500">{c.tempLabel}</span>
                  <span className="font-mono-tabular font-bold text-zinc-900">
                    {weather?.temperature ?? '--'}°C
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Droplets className="h-3.5 w-3.5 text-[#0369A1] shrink-0" />
                <div>
                  <span className="block text-[11px] text-zinc-500">{c.humidityLabel}</span>
                  <span className="font-mono-tabular font-bold text-zinc-900">
                    {weather?.humidity ?? '--'}%
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Wind className="h-3.5 w-3.5 text-[#0369A1] shrink-0" />
                <div>
                  <span className="block text-[11px] text-zinc-500">{c.windLabel}</span>
                  <span className="font-mono-tabular font-bold text-zinc-900">
                    {weather?.windSpeed ?? '--'} km/h
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <CloudRain className="h-3.5 w-3.5 text-[#0369A1] shrink-0" />
                <div>
                  <span className="block text-[11px] text-zinc-500">{c.rain48hLabel}</span>
                  <span className="font-mono-tabular font-bold text-zinc-900">
                    {weatherDecision.rain48hMm} mm ({weatherDecision.maxRainProb}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-black/10 pt-2.5 text-xs text-zinc-700">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Clock className="h-3.5 w-3.5 text-[#1B5E20]" />
              {c.bestTimeLabel}: {weatherDecision.bestTimeWindow}
            </span>
            <span>·</span>
            <span>{weatherDecision.agroZone.soilTrait[lang]}</span>
          </div>
        </div>

        {/* Two-Column Organic vs Chemical Dosage Breakdown */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-stretch">
          {/* Organic Fertilizers */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#2E7D32]/25 bg-[#F1F8E9] p-5">
            <div>
              <div className="flex items-start gap-3 border-b border-[#2E7D32]/15 pb-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1B5E20]">
                  <Leaf className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1B5E20]">{c.organicTitle}</h3>
                  <p className="text-xs text-zinc-700">{c.organicSubtitle}</p>
                </div>
              </div>

              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-zinc-800">
                {cropFertCatalog.organicSummary[lang]}
              </p>

              <div className="mt-4 divide-y divide-[#2E7D32]/15 rounded-xl border border-[#2E7D32]/20 bg-white">
                {organicNutrients.map((item) => (
                  <div
                    key={item.nutrientKey}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-zinc-900">
                        <Sprout className="h-4 w-4 text-[#2E7D32] shrink-0" />
                        <span>{item.name[lang]}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-600">{item.timingNote[lang]}</p>
                    </div>
                    <span className="font-mono-tabular text-base font-bold text-[#1B5E20] shrink-0">
                      {item.formattedQty}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chemical Fertilizers */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#0369A1]/25 bg-[#F0F9FF] p-5">
            <div>
              <div className="flex items-start gap-3 border-b border-[#0369A1]/15 pb-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#075985]">
                  <FlaskConical className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#075985]">{c.chemicalTitle}</h3>
                  <p className="text-xs text-zinc-700">{c.chemicalSubtitle}</p>
                </div>
              </div>

              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-zinc-800">
                {cropFertCatalog.chemicalSummary[lang]}
              </p>

              <div className="mt-4 divide-y divide-[#0369A1]/15 rounded-xl border border-[#0369A1]/20 bg-white">
                {chemicalNutrients.map((item) => (
                  <div
                    key={item.nutrientKey}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-zinc-900">
                        <CheckCircle2 className="h-4 w-4 text-[#0369A1] shrink-0" />
                        <span>{item.name[lang]}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-600">{item.timingNote[lang]}</p>
                    </div>
                    <span className="font-mono-tabular text-base font-bold text-[#075985] shrink-0">
                      {item.formattedQty}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Stage-by-Stage Application Schedule */}
        <div className="rounded-2xl border border-zinc-200 bg-[#F8F9F7] p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-200 pb-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5E9] text-[#1B5E20]">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-zinc-900">{c.scheduleTitle}</h3>
                <p className="text-xs text-zinc-600">{c.scheduleSubtitle}</p>
              </div>
            </div>

            <span className="font-mono-tabular text-xs font-semibold text-[#1B5E20]">
              {selectedCrop.cropName[lang]} · {numericLandArea} {c.units[landUnit]}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {scaledStages.map((stage) => {
              const statusTone =
                stage.stageStatus === 'due'
                  ? 'border-[#2E7D32] bg-white shadow-xs'
                  : stage.stageStatus === 'done'
                  ? 'border-zinc-200 bg-white/75'
                  : 'border-zinc-200 bg-white';

              const statusLabel =
                stage.stageStatus === 'due'
                  ? c.stageDueNow
                  : stage.stageStatus === 'done'
                  ? c.stageDone
                  : c.stageUpcoming;

              return (
                <div key={stage.stageKey} className={`rounded-xl border p-4 space-y-3 ${statusTone}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-600">
                        <span className="font-mono-tabular text-[#1B5E20]">
                          {c.dayPrefix} {stage.adjustedOffset}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{stage.formattedDate}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            stage.stageStatus === 'due'
                              ? 'font-bold text-[#1B5E20]'
                              : stage.stageStatus === 'done'
                              ? 'text-zinc-500'
                              : 'text-[#0369A1]'
                          }
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <h4 className="mt-1 text-sm sm:text-base font-bold text-zinc-900">
                        {stage.stageTitle[lang]}
                      </h4>
                    </div>
                  </div>

                  {stage.isDelayedByRain && (
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-red-800">
                      <CloudRain className="h-3.5 w-3.5 shrink-0" />
                      <span>{c.weatherDelayedNote}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-[#F1F8E9] p-2.5">
                      <p className="flex items-center gap-1 font-bold text-[#1B5E20]">
                        <Leaf className="h-3.5 w-3.5 shrink-0" />
                        <span>{c.organicTitle}</span>
                      </p>
                      {stage.organicList.length === 0 ? (
                        <p className="mt-1 text-zinc-600">{c.noOrganicForStage}</p>
                      ) : (
                        <ul className="mt-1.5 space-y-1">
                          {stage.organicList.map((o, idx) => (
                            <li key={idx} className="flex items-center justify-between gap-2 text-zinc-800">
                              <span>{o.name}</span>
                              <span className="font-mono-tabular font-bold text-[#1B5E20] shrink-0">
                                {o.qty}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-lg bg-[#F0F9FF] p-2.5">
                      <p className="flex items-center gap-1 font-bold text-[#075985]">
                        <FlaskConical className="h-3.5 w-3.5 shrink-0" />
                        <span>{c.chemicalTitle}</span>
                      </p>
                      {stage.chemicalList.length === 0 ? (
                        <p className="mt-1 text-zinc-600">{c.noChemicalForStage}</p>
                      ) : (
                        <ul className="mt-1.5 space-y-1">
                          {stage.chemicalList.map((ch, idx) => (
                            <li key={idx} className="flex items-center justify-between gap-2 text-zinc-800">
                              <span>{ch.name}</span>
                              <span className="font-mono-tabular font-bold text-[#075985] shrink-0">
                                {ch.qty}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <p className="flex items-start gap-1.5 text-xs leading-relaxed text-zinc-700 border-t border-zinc-100 pt-2.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E7D32]" />
                    <span>{stage.applicationMethod[lang]}</span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Local GPS Soil & AI Precision Advisory Box */}
        <div className="rounded-2xl border border-[#2E7D32]/25 bg-white p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-3.5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5E9] text-[#1B5E20]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900">{c.aiBoxTitle}</h3>
                <p className="text-xs font-medium text-zinc-500">
                  {activeAdvice.source === 'ai' ? c.aiSourceLive : c.aiSourceOffline} ·{' '}
                  {activeAdvice.districtName}
                </p>
              </div>
            </div>

            {isOnline && (
              <button
                type="button"
                onClick={handleFetchAiAdvice}
                disabled={isAiBusy}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#2E7D32]/30 bg-[#EEF4EA] px-3.5 py-2 text-xs font-semibold text-[#1B5E20] hover:bg-[#E1ECDA] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isAiBusy ? 'animate-spin' : ''}`} />
                <span>{isAiBusy ? c.aiAnalyzing : c.aiAnalyzeBtn}</span>
              </button>
            )}
          </div>

          {aiError && (
            <p className="text-xs font-medium text-amber-800">{aiError}</p>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs sm:text-sm">
            <div className="rounded-xl bg-[#F8F9F7] p-3.5 space-y-1">
              <p className="flex items-center gap-1.5 font-bold text-[#1B5E20]">
                <Leaf className="h-4 w-4 shrink-0" />
                <span>{c.organicTitle}</span>
              </p>
              <p className="leading-relaxed text-zinc-700">{activeAdvice.organicTip}</p>
            </div>

            <div className="rounded-xl bg-[#F8F9F7] p-3.5 space-y-1">
              <p className="flex items-center gap-1.5 font-bold text-[#075985]">
                <FlaskConical className="h-4 w-4 shrink-0" />
                <span>{c.chemicalTitle}</span>
              </p>
              <p className="leading-relaxed text-zinc-700">{activeAdvice.chemicalTip}</p>
            </div>

            <div className="rounded-xl bg-[#F8F9F7] p-3.5 space-y-1">
              <p className="flex items-center gap-1.5 font-bold text-[#92400E]">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{c.agroZoneLabel}</span>
              </p>
              <p className="leading-relaxed text-zinc-700">{activeAdvice.regionalSoilTip}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
