import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  CalendarDays,
  CheckCircle2,
  Clock,
  Droplets,
  Eye,
  FlaskConical,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SprayCan,
  Sprout,
  Stethoscope,
  Sun,
  Thermometer,
  Volume2,
  Wind,
} from 'lucide-react';
import { cacheCropProfile, getInitialCropProfile } from '../catalog/cropExpertProfiles';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { AGRI_DOMAIN_COLORS } from '../lib/domainColors';
import {
  AppLanguage,
  CropCalendarItem,
  CropExpertProfileData,
  CropProfileIconKey,
  WeatherCacheRecord,
} from '../types/agri';

interface CropExpertProfileCardProps {
  crop: CropCalendarItem;
  lang: AppLanguage;
  weather?: WeatherCacheRecord | null;
}

const COPY: Record<
  AppLanguage,
  {
    kicker: string;
    profileSuffix: string;
    aiSourceLabel: string;
    offlineSourceLabel: string;
    listenBtn: string;
    aiRefreshBtn: string;
    aiLoadingBtn: string;
    careCuePrefix: string;
    diseaseCuePrefix: string;
    offlineNotice: string;
  }
> = {
  bn: {
    kicker: 'আলাদা ফসল প্রোফাইল',
    profileSuffix: 'কৃষি বিশেষজ্ঞ পরামর্শ',
    aiSourceLabel: 'এআই বিশেষজ্ঞ আপডেট',
    offlineSourceLabel: 'সহজ মাঠ নির্দেশিকা',
    listenBtn: 'প্রোফাইল শুনুন',
    aiRefreshBtn: 'এআই পরামর্শ আপডেট করুন',
    aiLoadingBtn: 'পরামর্শ তৈরি হচ্ছে…',
    careCuePrefix: 'দৃশ্যমান নির্দেশনা:',
    diseaseCuePrefix: 'শনাক্তের চিহ্ন:',
    offlineNotice: 'ইন্টারনেট সংযোগ ছাড়াই সংরক্ষিত কৃষি পরামর্শ দেখানো হচ্ছে।',
  },
  hi: {
    kicker: 'अलग फसल प्रोफ़ाइल',
    profileSuffix: 'कृषि विशेषज्ञ सलाह',
    aiSourceLabel: 'AI विशेषज्ञ अपडेट',
    offlineSourceLabel: 'सरल खेत गाइड',
    listenBtn: 'प्रोफ़ाइल सुनें',
    aiRefreshBtn: 'AI सलाह अपडेट करें',
    aiLoadingBtn: 'सलाह तैयार हो रही है…',
    careCuePrefix: 'खेत में देखें:',
    diseaseCuePrefix: 'पहचान का संकेत:',
    offlineNotice: 'बिना इंटरनेट के सहेजी गई कृषि सलाह दिखाई जा रही है।',
  },
  en: {
    kicker: 'Dedicated Crop Profile',
    profileSuffix: 'Field Agronomist Guide',
    aiSourceLabel: 'AI Agronomist Update',
    offlineSourceLabel: 'Curated Field Guide',
    listenBtn: 'Listen Profile',
    aiRefreshBtn: 'Refresh AI Expert Advice',
    aiLoadingBtn: 'Updating Profile…',
    careCuePrefix: 'Visual Cue:',
    diseaseCuePrefix: 'Field Sign:',
    offlineNotice: 'Showing saved local field guidance while offline.',
  },
};

function renderBulletIcon(iconKey: CropProfileIconKey, tone: 'care' | 'disease') {
  const colorClass =
    tone === 'care'
      ? AGRI_DOMAIN_COLORS.crops.iconTextClass
      : AGRI_DOMAIN_COLORS.alert.iconTextClass;
  const props = { className: `h-5 w-5 ${colorClass}`, 'aria-hidden': true as const };

  switch (iconKey) {
    case 'sprout':
      return <Sprout {...props} />;
    case 'droplets':
      return <Droplets {...props} />;
    case 'spray':
      return <SprayCan {...props} />;
    case 'sun':
      return <Sun {...props} />;
    case 'leaf':
      return <Leaf {...props} />;
    case 'bug':
      return <Bug {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'alert':
      return <AlertTriangle {...props} />;
    case 'check':
      return <CheckCircle2 {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'thermometer':
      return <Thermometer {...props} />;
    case 'wind':
      return <Wind {...props} />;
    case 'flask':
      return <FlaskConical {...props} />;
    case 'eye':
      return <Eye {...props} />;
    case 'calendar':
      return <CalendarDays {...props} />;
    default:
      return tone === 'care' ? <Sprout {...props} /> : <Bug {...props} />;
  }
}

export const CropExpertProfileCard: React.FC<CropExpertProfileCardProps> = ({
  crop,
  lang,
  weather = null,
}) => {
  const { playTrack } = useAudioPlayer();
  const c = COPY[lang];

  const [profile, setProfile] = useState<CropExpertProfileData>(() =>
    getInitialCropProfile(crop, lang)
  );
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setProfile(getInitialCropProfile(crop, lang));
    setErrorMsg(null);
  }, [crop, lang]);

  const handleFetchAiProfile = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setErrorMsg(c.offlineNotice);
      return;
    }

    const targetCropName = crop.cropName[lang]?.trim() || crop.cropName.en?.trim() || '';
    if (!targetCropName) {
      setErrorMsg(c.offlineNotice);
      return;
    }

    setIsLoadingAi(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/crop-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(35000),
        body: JSON.stringify({
          cropId: crop.id,
          cropName: targetCropName,
          variety: crop.variety[lang],
          seasonLabel: crop.seasonLabel[lang],
          soilAndPh: crop.soilAndPh[lang],
          spacingAndSeedRate: crop.spacingAndSeedRate[lang],
          language: lang,
          weatherContext: weather
            ? {
                districtName: weather.location?.districtName,
                temperature: weather.temperature,
                humidity: weather.humidity,
                precipitation: weather.precipitation,
              }
            : null,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? ((await response.json()) as CropExpertProfileData & { error?: string })
        : null;
      if (!response.ok || !data) {
        throw new Error(data?.error || 'Could not update crop profile.');
      }

      const normalized: CropExpertProfileData = {
        cropId: crop.id,
        cropName: data.cropName || crop.cropName[lang],
        localIntroParagraph: data.localIntroParagraph || profile.localIntroParagraph,
        careSectionTitle: data.careSectionTitle || profile.careSectionTitle,
        careSummary: data.careSummary || profile.careSummary,
        careBullets:
          Array.isArray(data.careBullets) && data.careBullets.length > 0
            ? data.careBullets
            : profile.careBullets,
        diseaseSectionTitle: data.diseaseSectionTitle || profile.diseaseSectionTitle,
        diseaseSummary: data.diseaseSummary || profile.diseaseSummary,
        diseaseBullets:
          Array.isArray(data.diseaseBullets) && data.diseaseBullets.length > 0
            ? data.diseaseBullets
            : profile.diseaseBullets,
        audioSummary: data.audioSummary || profile.audioSummary,
        generatedAt: data.generatedAt || new Date().toISOString(),
        language: lang,
        source: 'ai',
      };

      cacheCropProfile(normalized);
      setProfile(normalized);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : c.offlineNotice);
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handleListenProfile = () => {
    const careText = profile.careBullets
      .map((b) => `${b.visualCue}। ${b.text}`)
      .join(' ');
    const diseaseText = profile.diseaseBullets
      .map((b) => `${b.visualCue}। ${b.text}`)
      .join(' ');

    const fullSpeech = `${profile.cropName}। ${profile.localIntroParagraph} ${profile.careSectionTitle}। ${profile.careSummary} ${careText} ${profile.diseaseSectionTitle}। ${profile.diseaseSummary} ${diseaseText}`;

    playTrack({
      id: `crop-profile-${crop.id}-${lang}`,
      title: `${profile.cropName} · ${c.profileSuffix}`,
      subtitle: `${profile.careSectionTitle} · ${profile.diseaseSectionTitle}`,
      text: fullSpeech,
      language: lang,
    });
  };

  return (
    <article
      aria-label={`${crop.cropName[lang]} ${c.kicker}`}
      className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-7 shadow-xs"
    >
      {/* Profile Header & Actions */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-600">
            <span className="text-[#2E7D32]">{c.kicker}</span>
            <span aria-hidden="true">·</span>
            <span>{crop.seasonLabel[lang]}</span>
            <span aria-hidden="true">·</span>
            <span>
              {profile.source === 'ai' ? c.aiSourceLabel : c.offlineSourceLabel}
            </span>
          </div>

          <h3 className="mt-1.5 flex items-center gap-2.5 text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 text-balance">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F5E9] text-[#1B5E20]">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              {profile.cropName} — {c.profileSuffix}
            </span>
          </h3>

          <p className="mt-2 text-sm sm:text-base leading-relaxed text-zinc-700">
            {profile.localIntroParagraph}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleListenProfile}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#115E59] whitespace-nowrap"
          >
            <Volume2 className="h-4 w-4 shrink-0" />
            <span>{c.listenBtn}</span>
          </button>

          <button
            type="button"
            disabled={isLoadingAi}
            onClick={handleFetchAiProfile}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#2E7D32]/30 bg-[#E8F5E9] px-4 py-2 text-xs sm:text-sm font-semibold text-[#1B5E20] transition-colors hover:bg-[#D7EED9] disabled:opacity-60 whitespace-nowrap"
          >
            {isLoadingAi ? (
              <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 shrink-0" />
            )}
            <span>{isLoadingAi ? c.aiLoadingBtn : c.aiRefreshBtn}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Two Clear Sections Separated by Clean Dividers (Zero Nested Cards) */}
      <div className="mt-6 grid grid-cols-1 divide-y divide-zinc-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Section 1: ফসলের পরিচর্যা */}
        <section aria-labelledby={`care-heading-${crop.id}`} className="pb-6 lg:pb-0 lg:pr-7">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F5E9] text-[#1B5E20]">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h4
                id={`care-heading-${crop.id}`}
                className="text-lg font-bold text-[#1B5E20]"
              >
                ১. {profile.careSectionTitle}
              </h4>
              <p className="mt-1 text-sm leading-relaxed text-zinc-600">
                {profile.careSummary}
              </p>
            </div>
          </div>

          <ul className="mt-5 divide-y divide-zinc-100">
            {profile.careBullets.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-0">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E9]">
                  {renderBulletIcon(item.iconKey, 'care')}
                </div>
                <div className="min-w-0 flex-1">
                  {item.visualCue && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#255D28]">
                      <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {c.careCuePrefix} {item.visualCue}
                      </span>
                    </div>
                  )}
                  <p className="mt-1 text-sm leading-relaxed text-zinc-800">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Section 2: রোগবালাইয়ের শনাক্তকরণ ও প্রতিকার */}
        <section
          aria-labelledby={`disease-heading-${crop.id}`}
          className="pt-6 lg:pl-7 lg:pt-0"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h4
                id={`disease-heading-${crop.id}`}
                className="text-lg font-bold text-[#92400E]"
              >
                ২. {profile.diseaseSectionTitle}
              </h4>
              <p className="mt-1 text-sm leading-relaxed text-zinc-600">
                {profile.diseaseSummary}
              </p>
            </div>
          </div>

          <ul className="mt-5 divide-y divide-zinc-100">
            {profile.diseaseBullets.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-0">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFFBEB]">
                  {renderBulletIcon(item.iconKey, 'disease')}
                </div>
                <div className="min-w-0 flex-1">
                  {item.visualCue && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#92400E]">
                      <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {c.diseaseCuePrefix} {item.visualCue}
                      </span>
                    </div>
                  )}
                  <p className="mt-1 text-sm leading-relaxed text-zinc-800">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
};
