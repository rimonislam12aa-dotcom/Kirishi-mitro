import React, { useState } from 'react';
import {
  Sprout,
  ArrowRight,
  Camera,
  Calendar,
  Thermometer,
  Search,
  Sparkles,
  Pill,
} from 'lucide-react';
import { FARMRISE_CROPS, type FarmRiseCrop } from '../catalog/farmriseCropsData';
import type { WeatherCacheRecord } from '../types/agri';

interface HomeFarmRiseCropsSectionProps {
  lang: 'bn' | 'hi' | 'en';
  weather: WeatherCacheRecord | null;
  onSelectCrop: (crop: FarmRiseCrop) => void;
  onOpenScannerWithCrop: (cropName: string) => void;
}

export const HomeFarmRiseCropsSection: React.FC<HomeFarmRiseCropsSectionProps> = ({
  lang,
  weather,
  onSelectCrop,
  onOpenScannerWithCrop,
}) => {
  const [filter, setFilter] = useState<'all' | 'rabi' | 'kharif'>('all');
  const [search, setSearch] = useState<string>('');

  const currentTemp = weather?.temperature ?? 24;
  const districtName = weather?.location.districtName ?? (lang === 'bn' ? 'বাংলাদেশ' : 'Local');

  const filteredCrops = FARMRISE_CROPS.filter((crop) => {
    const matchesFilter =
      filter === 'all'
        ? true
        : filter === 'rabi'
        ? crop.seasonKey === 'rabi' || crop.seasonKey === 'all_season'
        : crop.seasonKey === 'kharif_1' || crop.seasonKey === 'kharif_2' || crop.seasonKey === 'all_season';

    const matchesSearch =
      search.trim() === '' ||
      crop.name[lang].toLowerCase().includes(search.toLowerCase()) ||
      crop.name.bn.toLowerCase().includes(search.toLowerCase()) ||
      crop.scientificName.toLowerCase().includes(search.toLowerCase()) ||
      crop.banglaAliases.toLowerCase().includes(search.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  return (
    <section className="rounded-3xl border border-emerald-900/10 bg-white p-4 sm:p-6 shadow-sm space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-zinc-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <Sprout className="size-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              {lang === 'bn' ? 'ফার্মরাইজ ফসল হাব' : lang === 'hi' ? 'फार्मराइज फसल केंद्र' : 'FarmRise Crop Hub'}
            </span>
          </div>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">
            {lang === 'bn'
              ? '১০টি প্রধান ফসলের ওষুধ, চাষ সময়সূচি ও লাইভ আবহাওয়া'
              : lang === 'hi'
              ? '10 प्रमुख फसलों की दवा, बुवाई कैलेंडर व लाइव मौसम'
              : '10 Major Crops: Medicines, Planting & Live Advisory'}
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-zinc-600">
            {lang === 'bn'
              ? 'যেকোনো ফসলে ক্লিক করে ওষুধের তালিকা, ১৬ লিটার ট্যাংকের মাপ ও তাপমাত্রার পরামর্শ দেখুন।'
              : lang === 'hi'
              ? 'किसी भी फसल पर क्लिक करके दवा, स्प्रे माप व तापमान सलाह देखें।'
              : 'Click any crop to explore approved medicines, tank doses, and live temperature alerts.'}
          </p>
        </div>

        {/* Live Weather Badge */}
        <div className="inline-flex items-center gap-2 rounded-2xl bg-emerald-50/80 px-3.5 py-1.5 border border-emerald-200 text-emerald-950 shrink-0">
          <Thermometer className="size-4 text-emerald-700" />
          <div className="text-left text-xs">
            <p className="font-semibold">{districtName}</p>
            <p className="font-bold text-emerald-800">{currentTemp}°C</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
              filter === 'all'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}
          >
            {lang === 'bn' ? 'সব ফসল (১০)' : 'All Crops (10)'}
          </button>
          <button
            type="button"
            onClick={() => setFilter('rabi')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
              filter === 'rabi'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}
          >
            {lang === 'bn' ? 'রবি / শীতকালীন' : 'Rabi / Winter'}
          </button>
          <button
            type="button"
            onClick={() => setFilter('kharif')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
              filter === 'kharif'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}
          >
            {lang === 'bn' ? 'খরিফ / গ্রীষ্মকালীন' : 'Kharif / Summer'}
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 size-4 text-zinc-400" />
          <input
            type="text"
            placeholder={lang === 'bn' ? 'ফসল খুঁজুন (যেমন ধান, আলু)...' : 'Search crop...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64 rounded-xl border border-zinc-200 bg-zinc-50 py-1.5 pl-9 pr-3 text-xs font-medium focus:border-emerald-600 focus:bg-white focus:outline-hidden"
          />
        </div>
      </div>

      {/* 10 Crops Grid (FarmRise visual card layout) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {filteredCrops.map((crop) => {
          const isCold = currentTemp < crop.tempGuidance.coldTrigger;
          const isHot = currentTemp > crop.tempGuidance.hotTrigger;

          return (
            <div
              key={crop.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs hover:border-emerald-400 hover:shadow-lg transition-all duration-300"
            >
              {/* Card Photo Banner */}
              <div
                onClick={() => onSelectCrop(crop)}
                className="relative h-32 sm:h-36 w-full cursor-pointer overflow-hidden bg-zinc-900"
              >
                <img
                  src={crop.imageUrl}
                  alt={crop.name[lang]}
                  className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src =
                      '/src/assets/images/hero_farmland_dawn_1795261297830.jpg';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-black/20" />

                {/* Season & Duration Tags */}
                <div className="absolute top-2 left-2 flex flex-col gap-1">
                  <span className="rounded-md bg-emerald-700/90 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                    {crop.seasonName[lang].split(' ')[0]}
                  </span>
                </div>

                <div className="absolute bottom-2 left-2 right-2 text-white">
                  <p className="text-base font-extrabold tracking-tight drop-shadow-sm group-hover:text-emerald-300 transition-colors">
                    {crop.name[lang]}
                  </p>
                  <p className="text-[10px] text-zinc-300 font-medium truncate">{crop.scientificName}</p>
                </div>
              </div>

              {/* Card Content & Temperature Status */}
              <div className="flex flex-1 flex-col justify-between p-3 space-y-2.5">
                {/* Temperature Advice Indicator */}
                <div
                  className={`rounded-lg px-2 py-1 text-[11px] font-medium flex items-center gap-1.5 ${
                    isCold
                      ? 'bg-blue-50 text-blue-900 border border-blue-200'
                      : isHot
                      ? 'bg-amber-50 text-amber-900 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  }`}
                >
                  <Thermometer className="size-3 shrink-0" />
                  <span className="truncate">
                    {isCold
                      ? lang === 'bn'
                        ? 'শীতল আবহাওয়া'
                        : 'Cold Weather'
                      : isHot
                      ? lang === 'bn'
                        ? 'উচ্চ তাপমাত্রা'
                        : 'High Heat'
                      : lang === 'bn'
                      ? 'অনুকূল বৃদ্ধি সময়'
                      : 'Optimal Growth'}
                  </span>
                </div>

                {/* Key Metrics */}
                <div className="text-[11px] text-zinc-600 space-y-0.5">
                  <p className="truncate">
                    <span className="font-semibold text-zinc-700">{lang === 'bn' ? 'জীবনকাল: ' : 'Days: '}</span>
                    {crop.harvestDurationDays}
                  </p>
                  <p className="truncate">
                    <span className="font-semibold text-zinc-700">{lang === 'bn' ? 'ওষুধ: ' : 'Meds: '}</span>
                    {crop.medicines.length} {lang === 'bn' ? 'টি অনুমোদিত' : 'prescribed'}
                  </p>
                </div>

                {/* Dual Action Buttons */}
                <div className="pt-1 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectCrop(crop)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-700 py-1.5 px-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition-colors"
                  >
                    <span>{lang === 'bn' ? 'বিস্তারিত' : 'Details'}</span>
                    <ArrowRight className="size-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenScannerWithCrop(crop.name[lang] || crop.name.bn)}
                    title={lang === 'bn' ? 'এই ফসলের রোগ পরীক্ষা করুন' : 'Scan this crop'}
                    className="flex size-7.5 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 hover:text-emerald-700 transition-colors"
                  >
                    <Camera className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCrops.length === 0 && (
        <div className="rounded-2xl bg-zinc-50 p-8 text-center text-zinc-500 border border-zinc-200">
          <p>{lang === 'bn' ? 'আপনার অনুসন্ধানের সাথে কোনো ফসল মেলেনি।' : 'No crops matched your search.'}</p>
        </div>
      )}
    </section>
  );
};
