import React from 'react';
import {
  ArrowRight,
  CalendarDays,
  Camera,
  CloudSun,
  Radar,
  Sprout,
  Volume2,
} from 'lucide-react';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { CROP_SUB_ROUTE_MAP, getRouteHref } from '../lib/appRouter';
import { AGRI_DOMAIN_COLORS, AgriDomainKey, SUB_ROUTE_DOMAIN_MAP } from '../lib/domainColors';
import {
  AppLanguage,
  CropCalendarItem,
  CropFeatureRouteId,
} from '../types/agri';

interface HomeFeatureRoutesGridProps {
  lang: AppLanguage;
  tipsCount: number;
  bookmarkedTipsCount: number;
  cropsCount: number;
  activeCrop: CropCalendarItem;
  activeCropElapsedDays: number;
  diagnosesCount: number;
  pendingScansCount: number;
  districtName: string;
  yieldPredictionsCount: number;
  onOpenSubRoute: (routeId: CropFeatureRouteId) => void;
}

export const HomeFeatureRoutesGrid: React.FC<HomeFeatureRoutesGridProps> = ({
  lang,
  tipsCount,
  bookmarkedTipsCount,
  cropsCount,
  activeCrop,
  activeCropElapsedDays,
  diagnosesCount,
  pendingScansCount,
  districtName,
  yieldPredictionsCount,
  onOpenSubRoute,
}) => {
  const { playTrack } = useAudioPlayer();
  const voiceTheme = AGRI_DOMAIN_COLORS.voice;

  const sectionHeader =
    lang === 'bn'
      ? {
          eyebrow: 'রঙিন কোডে সহজ কৃষি সেবা',
          title: 'মূল কৃষি সেবাসমূহ',
          subtitle:
            'সবুজ = ফসল যত্ন · কমলা = রোগ পরীক্ষা · সোনালী = ফলন ও পুরস্কার · নীল = আবহাওয়া ও সেচ।',
          listenAll: 'সব সেবা শুনুন',
        }
      : lang === 'hi'
      ? {
          eyebrow: 'रंग कोड से आसान कृषि सेवाएं',
          title: 'मुख्य कृषि सेवाएं',
          subtitle:
            'हरा = फसल देखभाल · नारंगी = रोग जांच · सुनहरा = उपज व पुरस्कार · नीला = मौसम व सिंचाई।',
          listenAll: 'सभी सेवाएं सुनें',
        }
      : {
          eyebrow: 'Color-Coded Quick Services',
          title: 'Core Farming Services',
          subtitle:
            'Green = Crop Care · Amber = Disease Alert · Gold = Yield & Rewards · Blue = Weather & Water.',
          listenAll: 'Listen Services',
        };

  const cards: {
    id: CropFeatureRouteId;
    domain: AgriDomainKey;
    metaText: string;
    icon: React.ReactNode;
    colSpanClass: string;
  }[] = [
    {
      id: 'cultivation-tips',
      domain: SUB_ROUTE_DOMAIN_MAP['cultivation-tips'],
      metaText:
        lang === 'bn'
          ? `${tipsCount}টি টিপস · ${bookmarkedTipsCount}টি সংরক্ষিত`
          : lang === 'hi'
          ? `${tipsCount} टिप्स · ${bookmarkedTipsCount} सहेजे गए`
          : `${tipsCount} guides · ${bookmarkedTipsCount} saved`,
      icon: <Sprout className="h-7 w-7" />,
      colSpanClass: 'lg:col-span-2',
    },
    {
      id: 'crop-calendar',
      domain: SUB_ROUTE_DOMAIN_MAP['crop-calendar'],
      metaText:
        lang === 'bn'
          ? `${cropsCount}টি ফসল · ${activeCrop.cropName[lang]} (${Math.max(0, activeCropElapsedDays)} দিন)`
          : lang === 'hi'
          ? `${cropsCount} फसलें · ${activeCrop.cropName[lang]} (${Math.max(0, activeCropElapsedDays)} दिन)`
          : `${cropsCount} crops · ${activeCrop.cropName[lang]} (${Math.max(0, activeCropElapsedDays)}d)`,
      icon: <CalendarDays className="h-7 w-7" />,
      colSpanClass: 'lg:col-span-2',
    },
    {
      id: 'disease-scanner',
      domain: SUB_ROUTE_DOMAIN_MAP['disease-scanner'],
      metaText:
        pendingScansCount > 0
          ? lang === 'bn'
            ? `${diagnosesCount}টি স্ক্যান · ${pendingScansCount}টি অপেক্ষমাণ`
            : lang === 'hi'
            ? `${diagnosesCount} स्कैन · ${pendingScansCount} लंबित`
            : `${diagnosesCount} scans · ${pendingScansCount} queued`
          : lang === 'bn'
          ? `${diagnosesCount}টি স্ক্যান সংরক্ষিত · এআই ও অফলাইন`
          : lang === 'hi'
          ? `${diagnosesCount} स्कैन सहेजे गए · AI व ऑफलाइन`
          : `${diagnosesCount} saved · AI & Offline`,
      icon: <Camera className="h-7 w-7" />,
      colSpanClass: 'lg:col-span-2',
    },
    {
      id: 'yield-pest-radar',
      domain: SUB_ROUTE_DOMAIN_MAP['yield-pest-radar'],
      metaText:
        lang === 'bn'
          ? `${districtName} · ${yieldPredictionsCount}টি ফলন পূর্বাভাস`
          : lang === 'hi'
          ? `${districtName} · ${yieldPredictionsCount} उपज पूर्वानुमान`
          : `${districtName} · ${yieldPredictionsCount} forecasts`,
      icon: <Radar className="h-7 w-7" />,
      colSpanClass: 'lg:col-span-3',
    },
    {
      id: 'field-assistant',
      domain: SUB_ROUTE_DOMAIN_MAP['field-assistant'],
      metaText:
        lang === 'bn'
          ? '১৬১২৩ কৃষি কল সেন্টার · সেচ ও মাটি গাইড'
          : lang === 'hi'
          ? 'किसान कॉल सेंटर 1551 · सिंचाई व मिट्टी'
          : '16123 Agri Helpline · Irrigation & Soil Guide',
      icon: <CloudSun className="h-7 w-7" />,
      colSpanClass: 'lg:col-span-3',
    },
  ];

  const handleListenServices = () => {
    const summaryLines = cards
      .map((c, idx) => `${idx + 1}. ${CROP_SUB_ROUTE_MAP[c.id].title[lang]}: ${CROP_SUB_ROUTE_MAP[c.id].subtitle[lang]}`)
      .join(' ');
    playTrack({
      id: `home-services-overview-${lang}`,
      title: sectionHeader.title,
      subtitle: sectionHeader.eyebrow,
      text: summaryLines,
      language: lang,
    });
  };

  return (
    <section
      aria-label={sectionHeader.title}
      className="border-b border-zinc-200 bg-white py-7 sm:py-9"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#4D6A1F]">
              {sectionHeader.eyebrow}
            </p>
            <h2 className="mt-0.5 text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl text-balance">
              {sectionHeader.title}
            </h2>
            <p className="mt-1 max-w-2xl text-xs sm:text-sm text-zinc-600">
              {sectionHeader.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={handleListenServices}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border ${voiceTheme.borderTintClass} ${voiceTheme.surfaceTintClass} px-4 py-2 text-xs sm:text-sm font-semibold ${voiceTheme.iconTextClass} hover:bg-white whitespace-nowrap shrink-0`}
          >
            <Volume2 className="h-4 w-4 shrink-0" />
            <span>{sectionHeader.listenAll}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {cards.map((card) => {
            const meta = CROP_SUB_ROUTE_MAP[card.id];
            const theme = AGRI_DOMAIN_COLORS[card.domain];
            const href = getRouteHref('crops', card.id);
            return (
              <a
                key={card.id}
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenSubRoute(card.id);
                }}
                className={`${card.colSpanClass} group flex flex-col justify-between rounded-2xl border ${theme.borderTintClass} bg-[#F8F9F7] p-5 transition-all duration-150 hover:bg-white hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E7D32]`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${theme.iconBgClass} ${theme.iconTextClass}`}
                    >
                      {card.icon}
                    </div>
                    <span className={`text-xs font-bold ${theme.iconTextClass}`}>
                      {theme.label[lang]}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-zinc-900">
                    {meta.title[lang]}
                  </h3>

                  <p className={`mt-1 font-mono-tabular text-xs font-semibold ${theme.iconTextClass}`}>
                    {card.metaText}
                  </p>

                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-zinc-600">
                    {meta.subtitle[lang]}
                  </p>
                </div>

                <div
                  className={`mt-4 flex items-center justify-between border-t border-zinc-200/80 pt-3 text-xs sm:text-sm font-bold ${theme.iconTextClass}`}
                >
                  <span className="whitespace-nowrap">{meta.ctaLabel[lang]}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-1" />
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
