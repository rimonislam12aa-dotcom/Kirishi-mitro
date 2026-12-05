import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Calendar,
  Thermometer,
  ShieldAlert,
  Droplets,
  Sprout,
  Pill,
  Sun,
  Wind,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Sparkles,
  Search,
  FlaskConical,
} from 'lucide-react';
import type { FarmRiseCrop, FarmRiseMedicine } from '../catalog/farmriseCropsData';
import type { WeatherCacheRecord } from '../types/agri';

interface FarmRiseCropDetailPageProps {
  crop: FarmRiseCrop;
  weather: WeatherCacheRecord | null;
  lang: 'bn' | 'hi' | 'en';
  onBack: () => void;
  onOpenScannerWithCrop: (cropName: string) => void;
}

export const FarmRiseCropDetailPage: React.FC<FarmRiseCropDetailPageProps> = ({
  crop,
  weather,
  lang,
  onBack,
  onOpenScannerWithCrop,
}) => {
  const currentTemp = weather?.temperature ?? 24;
  const districtName = weather?.location.districtName ?? (lang === 'bn' ? 'বাংলাদেশ' : 'Local');

  const [activeTab, setActiveTab] = useState<'medicines' | 'planting' | 'fertilizer' | 'temp-stages'>('medicines');
  const [selectedStageId, setSelectedStageId] = useState<string>(crop.growthStages[0]?.stageId ?? 'vegetative');
  const [medCategoryFilter, setMedCategoryFilter] = useState<string>('all');
  const [simulatedTemp, setSimulatedTemp] = useState<number>(currentTemp);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Evaluate temperature status based on simulated or current temperature
  const tempStatus =
    simulatedTemp < crop.tempGuidance.coldTrigger
      ? 'cold'
      : simulatedTemp > crop.tempGuidance.hotTrigger
      ? 'hot'
      : 'optimal';

  const currentStage =
    crop.growthStages.find((st) => st.stageId === selectedStageId) ?? crop.growthStages[0];

  const filteredMedicines = crop.medicines.filter((med) => {
    const matchesCategory = medCategoryFilter === 'all' || med.category === medCategoryFilter;
    const matchesSearch =
      searchTerm.trim() === '' ||
      med.brandName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      med.genericName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      med.targetIssue.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F4F6F0] pb-24 text-zinc-900 animate-fadeIn">
      {/* Top Sticky Navigation Bar */}
      <div className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur-md px-4 py-3 shadow-sm sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm font-semibold text-zinc-700 shadow-xs hover:bg-zinc-100 hover:text-zinc-900 transition-colors focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
          >
            <ArrowLeft className="size-4.5 text-zinc-600" />
            <span>
              {lang === 'bn' ? 'হোম পেজে ফিরুন' : lang === 'hi' ? 'होम पर जाएं' : 'Back to Home'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
              <Thermometer className="size-3.5 text-emerald-600" />
              <span>{districtName}: {currentTemp}°C</span>
            </span>
            <button
              type="button"
              onClick={() => onOpenScannerWithCrop(crop.name[lang] || crop.name.bn)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-emerald-800 transition-colors focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
            >
              <Camera className="size-4" />
              <span className="hidden xs:inline">
                {lang === 'bn' ? 'রোগ স্ক্যানার' : lang === 'hi' ? 'रोग स्कैनर' : 'Scan Disease'}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 sm:pt-6 space-y-6">
        {/* Hero Card */}
        <div className="overflow-hidden rounded-3xl border border-emerald-900/15 bg-white shadow-md">
          <div className="relative h-48 sm:h-64 w-full overflow-hidden bg-zinc-900">
            <img
              src={crop.imageUrl}
              alt={crop.name[lang]}
              className="h-full w-full object-cover object-center opacity-90 transition-transform duration-700 hover:scale-105"
              onError={(e) => {
                // Fallback graceful banner if image fails
                (e.currentTarget as HTMLImageElement).src =
                  '/src/assets/images/hero_farmland_dawn_1795261297830.jpg';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-900/40 to-transparent" />
            
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 text-white space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-500/90 px-3 py-0.5 text-xs font-bold text-white shadow-xs backdrop-blur-xs">
                  {crop.seasonName[lang]}
                </span>
                <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
                  {crop.scientificName}
                </span>
                <span className="rounded-full bg-amber-400/90 px-2.5 py-0.5 text-xs font-bold text-zinc-900 shadow-xs">
                  {crop.harvestDurationDays}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
                {crop.name[lang]}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-200 line-clamp-1">
                {lang === 'bn'
                  ? `জনপ্রিয় অনুমোদিত জাত: ${crop.recommendedVarieties.join(', ')}`
                  : lang === 'hi'
                  ? `प्रमुख किस्में: ${crop.recommendedVarieties.join(', ')}`
                  : `Top varieties: ${crop.recommendedVarieties.join(', ')}`}
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 divide-x divide-zinc-100 border-t border-zinc-100 bg-zinc-50/80 p-3 sm:grid-cols-4 sm:divide-zinc-200 text-center">
            <div className="p-2">
              <p className="text-xs text-zinc-500">{lang === 'bn' ? 'মৌসুম' : 'Season'}</p>
              <p className="text-sm font-bold text-zinc-800">{crop.seasonName[lang]}</p>
            </div>
            <div className="p-2">
              <p className="text-xs text-zinc-500">{lang === 'bn' ? 'জীবনকাল' : 'Duration'}</p>
              <p className="text-sm font-bold text-emerald-800">{crop.harvestDurationDays}</p>
            </div>
            <div className="p-2 border-t sm:border-t-0 border-zinc-100">
              <p className="text-xs text-zinc-500">{lang === 'bn' ? 'বীজ হার (বিঘা)' : 'Seed Rate'}</p>
              <p className="text-sm font-bold text-zinc-800">{crop.seedRatePerBigha.split(' ')[0]}</p>
            </div>
            <div className="p-2 border-t sm:border-t-0 border-zinc-100">
              <p className="text-xs text-zinc-500">{lang === 'bn' ? 'চারা দূরত্ব' : 'Spacing'}</p>
              <p className="text-sm font-bold text-zinc-800">{crop.spacing.split(' ')[1] || crop.spacing}</p>
            </div>
          </div>
        </div>

        {/* Real-time Dynamic Temperature Guidance Card */}
        <div
          className={`rounded-2xl border p-4 sm:p-6 shadow-sm transition-all ${
            tempStatus === 'cold'
              ? 'border-blue-200 bg-gradient-to-br from-blue-50/90 to-cyan-50/70 text-blue-950'
              : tempStatus === 'hot'
              ? 'border-amber-200 bg-gradient-to-br from-amber-50/90 to-orange-50/70 text-amber-950'
              : 'border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-green-50/70 text-emerald-950'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-black/5 pb-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${
                  tempStatus === 'cold'
                    ? 'bg-blue-600 text-white'
                    : tempStatus === 'hot'
                    ? 'bg-amber-600 text-white'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {tempStatus === 'cold' ? (
                  <Wind className="size-5" />
                ) : tempStatus === 'hot' ? (
                  <Sun className="size-5" />
                ) : (
                  <Thermometer className="size-5" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-black/60">
                  {lang === 'bn'
                    ? 'লাইভ তাপমাত্রা নির্ভর পরামর্শ (স্বয়ংক্রিয় অভিযোজন)'
                    : lang === 'hi'
                    ? 'लाइव तापमान आधारित सलाह'
                    : 'Live Temperature Adaptive Advisory'}
                </p>
                <h3 className="text-lg font-bold">
                  {tempStatus === 'cold'
                    ? lang === 'bn'
                      ? `শীতল আবহাওয়া ও কুয়াশা সতর্কতা (${simulatedTemp}°C)`
                      : `Cold Weather Alert (${simulatedTemp}°C)`
                    : tempStatus === 'hot'
                    ? lang === 'bn'
                      ? `উচ্চ তাপমাত্রা ও খরা সতর্কতা (${simulatedTemp}°C)`
                      : `High Heat & Evaporation Alert (${simulatedTemp}°C)`
                    : lang === 'bn'
                    ? `অনুকূল বাড়ন্ত তাপমাত্রা (${simulatedTemp}°C)`
                    : `Optimal Growing Temperature (${simulatedTemp}°C)`}
                </h3>
              </div>
            </div>

            {/* Quick Temp Adjuster / Simulator */}
            <div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-1.5 shadow-xs border border-black/5">
              <span className="text-xs font-semibold text-zinc-600">
                {lang === 'bn' ? 'তাপমাত্রা পরীক্ষা:' : 'Test Temp:'}
              </span>
              <button
                type="button"
                onClick={() => setSimulatedTemp(14)}
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  simulatedTemp === 14 ? 'bg-blue-600 text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                ১৪°C
              </button>
              <button
                type="button"
                onClick={() => setSimulatedTemp(currentTemp)}
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  simulatedTemp === currentTemp
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {currentTemp}°C ({lang === 'bn' ? 'বর্তমান' : 'Live'})
              </button>
              <button
                type="button"
                onClick={() => setSimulatedTemp(34)}
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                  simulatedTemp === 34 ? 'bg-amber-600 text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                ৩৪°C
              </button>
            </div>
          </div>

          <div className="mt-3 text-sm leading-relaxed font-medium">
            <p>
              {tempStatus === 'cold'
                ? crop.tempGuidance.coldAdvice[lang]
                : tempStatus === 'hot'
                ? crop.tempGuidance.hotAdvice[lang]
                : crop.tempGuidance.optimalAdvice[lang]}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto scrollbar-none rounded-2xl bg-white p-1.5 shadow-xs border border-zinc-200 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('medicines')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'medicines'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Pill className="size-4" />
            <span>{lang === 'bn' ? 'ওষুধ ও বালাইনাশক' : lang === 'hi' ? 'दवा व कीटनाशक' : 'Medicines'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('temp-stages')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'temp-stages'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Sprout className="size-4" />
            <span>{lang === 'bn' ? 'সময় ও ধাপ অনুযায়ী পরামর্শ' : lang === 'hi' ? 'विकास चरण सलाह' : 'Stage Advisory'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('planting')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'planting'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Calendar className="size-4" />
            <span>{lang === 'bn' ? 'লাগানোর সময়সূচি' : lang === 'hi' ? 'बुवाई कैलेंडर' : 'Planting Schedule'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('fertilizer')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === 'fertilizer'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Layers className="size-4" />
            <span>{lang === 'bn' ? 'সার নির্দেশিকা' : lang === 'hi' ? 'खाद खुराक' : 'Fertilizer'}</span>
          </button>
        </div>

        {/* Tab 1: Medicines & Treatments */}
        {activeTab === 'medicines' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-3 rounded-2xl border border-zinc-200">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setMedCategoryFilter('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    medCategoryFilter === 'all'
                      ? 'bg-zinc-900 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {lang === 'bn' ? 'সব ওষুধ' : 'All'}
                </button>
                <button
                  type="button"
                  onClick={() => setMedCategoryFilter('fungicide')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    medCategoryFilter === 'fungicide'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {lang === 'bn' ? 'ছত্রাকনাশক' : 'Fungicide'}
                </button>
                <button
                  type="button"
                  onClick={() => setMedCategoryFilter('insecticide')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    medCategoryFilter === 'insecticide'
                      ? 'bg-amber-700 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {lang === 'bn' ? 'কীটনাশক' : 'Insecticide'}
                </button>
                <button
                  type="button"
                  onClick={() => setMedCategoryFilter('bactericide')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    medCategoryFilter === 'bactericide'
                      ? 'bg-blue-700 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {lang === 'bn' ? 'ব্যাকটেরিয়ানাশক' : 'Bactericide'}
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-2.5 size-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder={lang === 'bn' ? 'ওষুধ বা রোগ খুঁজুন...' : 'Search medicine...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full sm:w-56 rounded-xl border border-zinc-200 bg-zinc-50 py-1.5 pl-9 pr-3 text-xs font-medium focus:border-emerald-600 focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {filteredMedicines.map((med: FarmRiseMedicine) => (
                <div
                  key={med.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${
                          med.category === 'fungicide'
                            ? 'bg-emerald-100 text-emerald-800'
                            : med.category === 'insecticide'
                            ? 'bg-amber-100 text-amber-800'
                            : med.category === 'bactericide'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {med.categoryLabel[lang]}
                      </span>
                      <h4 className="mt-1 text-base font-bold text-zinc-900">{med.brandName}</h4>
                      <p className="text-xs text-zinc-500 font-mono">{med.genericName}</p>
                    </div>
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-700">
                      <FlaskConical className="size-4.5" />
                    </div>
                  </div>

                  <div className="rounded-xl bg-zinc-50 p-2.5 text-xs text-zinc-700 border border-zinc-100">
                    <p className="font-semibold text-zinc-900 mb-0.5">
                      {lang === 'bn' ? 'কার্যকরী রোগ / বালাই:' : 'Target Issue:'}
                    </p>
                    <p className="text-emerald-900 font-medium">{med.targetIssue}</p>
                  </div>

                  {/* Dual Dosage Box */}
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-emerald-50/70 p-2.5 text-xs border border-emerald-100">
                    <div>
                      <p className="text-zinc-500 font-medium">
                        {lang === 'bn' ? 'প্রতি ১ লিটার পানিতে' : 'Per 1L Water'}
                      </p>
                      <p className="font-bold text-emerald-900">{med.dosage1L}</p>
                    </div>
                    <div className="border-l border-emerald-200 pl-2">
                      <p className="text-zinc-500 font-medium">
                        {lang === 'bn' ? '১৬ লিটার স্প্রে ড্রামে' : 'Per 16L Tank'}
                      </p>
                      <p className="font-bold text-emerald-900">{med.dosage16L}</p>
                    </div>
                  </div>

                  <div className="text-xs text-zinc-600 space-y-1">
                    <p>
                      <span className="font-semibold text-zinc-700">
                        {lang === 'bn' ? 'প্রয়োগ কৌশল: ' : 'Timing: '}
                      </span>
                      {med.applicationTiming}
                    </p>
                    <p className="text-amber-800 font-medium">
                      <span className="font-semibold">
                        {lang === 'bn' ? 'ফসল তোলার অপেক্ষমাণ সময় (PHI): ' : 'Waiting Days: '}
                      </span>
                      {med.waitingDays > 0
                        ? lang === 'bn'
                          ? `স্প্রে করার পর ${med.waitingDays} দিন পর্যন্ত ফসল তুলবেন না।`
                          : `${med.waitingDays} days before harvest.`
                        : lang === 'bn'
                        ? 'নিরাপদ অণুখাদ্য।'
                        : 'Safe.'}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {filteredMedicines.length === 0 && (
              <div className="rounded-2xl bg-white p-8 text-center text-zinc-500 border border-zinc-200">
                <p>{lang === 'bn' ? 'কোনো ওষুধ পাওয়া যায়নি।' : 'No medicines matched.'}</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Stages and Time Dependent Guidance */}
        {activeTab === 'temp-stages' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-4 border border-zinc-200">
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">
                {lang === 'bn' ? 'ফসলের বর্তমান বৃদ্ধির ধাপ নির্বাচন করুন:' : 'Select Crop Growth Stage:'}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {crop.growthStages.map((stage) => (
                  <button
                    key={stage.stageId}
                    type="button"
                    onClick={() => setSelectedStageId(stage.stageId)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      selectedStageId === stage.stageId
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs ring-1 ring-emerald-600'
                        : 'border-zinc-200 bg-zinc-50/60 text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    <p className="text-xs font-semibold text-zinc-500">{stage.durationDays}</p>
                    <p className="text-sm font-bold mt-0.5">{stage.title[lang]}</p>
                  </button>
                ))}
              </div>
            </div>

            {currentStage && (
              <div className="rounded-2xl border border-emerald-900/15 bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                  <div>
                    <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                      {currentStage.durationDays}
                    </span>
                    <h3 className="mt-1 text-lg font-bold text-zinc-900">{currentStage.title[lang]}</h3>
                  </div>
                  <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <Sparkles className="size-5" />
                  </div>
                </div>

                <div className="rounded-xl bg-zinc-50 p-4 border border-zinc-100 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    {lang === 'bn' ? 'এই ধাপের মূল করণীয় ও পরিচর্যা:' : 'Key Actions in this Stage:'}
                  </h4>
                  <p className="text-sm text-zinc-800 font-medium leading-relaxed">
                    {currentStage.keyActions[lang]}
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50/80 p-4 border border-amber-200 text-amber-950 space-y-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-amber-700 shrink-0" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      {lang === 'bn' ? 'আবহাওয়া ও সতর্কতা পরামর্শ:' : 'Weather & Safety Warning:'}
                    </h4>
                  </div>
                  <p className="text-sm font-medium leading-relaxed pl-6">
                    {currentStage.weatherAlertNote[lang]}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Planting Calendar */}
        {activeTab === 'planting' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                <Calendar className="size-5 text-emerald-700" />
                <span>
                  {lang === 'bn' ? 'ফসল লাগানোর সঠিক সময়সূচি ও মৌসুম' : 'Crop Sowing & Planting Calendar'}
                </span>
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-zinc-50 p-3.5 border border-zinc-200">
                  <p className="text-xs font-medium text-zinc-500">
                    {lang === 'bn' ? 'বীজ বপন ও বীজতলা তৈরি' : 'Sowing / Seedbed'}
                  </p>
                  <p className="mt-1 text-sm font-bold text-zinc-900">{crop.sowingMonths[lang]}</p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-3.5 border border-zinc-200">
                  <p className="text-xs font-medium text-zinc-500">
                    {lang === 'bn' ? 'মূল জমিতে চারা রোপণ' : 'Transplanting to Main Field'}
                  </p>
                  <p className="mt-1 text-sm font-bold text-zinc-900">{crop.transplantMonths[lang]}</p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-3.5 border border-zinc-200">
                  <p className="text-xs font-medium text-zinc-500">
                    {lang === 'bn' ? 'বিঘা প্রতি বীজের হার' : 'Seed Rate per Bigha'}
                  </p>
                  <p className="mt-1 text-sm font-bold text-zinc-900">{crop.seedRatePerBigha}</p>
                </div>
                <div className="rounded-xl bg-zinc-50 p-3.5 border border-zinc-200">
                  <p className="text-xs font-medium text-zinc-500">
                    {lang === 'bn' ? 'রোপণ দূরত্ব (Spacing)' : 'Spacing (Row × Plant)'}
                  </p>
                  <p className="mt-1 text-sm font-bold text-zinc-900">{crop.spacing}</p>
                </div>
              </div>

              <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-200 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                  {lang === 'bn' ? 'অনুমোদিত সেরা উচ্চফলনশীল জাতসমূহ:' : 'Recommended Top High Yield Varieties:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {crop.recommendedVarieties.map((varName) => (
                    <span
                      key={varName}
                      className="rounded-lg bg-white px-3 py-1 text-xs font-bold text-emerald-900 shadow-xs border border-emerald-200"
                    >
                      {varName}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Fertilizer Guidelines */}
        {activeTab === 'fertilizer' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                  <Layers className="size-5 text-emerald-700" />
                  <span>
                    {lang === 'bn'
                      ? 'প্রতি বিঘা (৩৩ শতক) জমির সুষম সার প্রয়োগ মাত্রা'
                      : 'Fertilizer Guidelines per Bigha (33 Dec)'}
                  </span>
                </h3>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  BARC অনুমোদিত
                </span>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3 border border-zinc-200">
                  <span className="text-xs font-semibold text-zinc-700">ইউরিয়া (Urea):</span>
                  <span className="text-xs font-bold text-emerald-900">{crop.fertilizerBigha.urea}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3 border border-zinc-200">
                  <span className="text-xs font-semibold text-zinc-700">টিএসপি / ডিএপি:</span>
                  <span className="text-xs font-bold text-emerald-900">{crop.fertilizerBigha.tspOrDap}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3 border border-zinc-200">
                  <span className="text-xs font-semibold text-zinc-700">এমওপি / পটাশ:</span>
                  <span className="text-xs font-bold text-emerald-900">{crop.fertilizerBigha.mop}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3 border border-zinc-200">
                  <span className="text-xs font-semibold text-zinc-700">জিপসাম (Gypsum):</span>
                  <span className="text-xs font-bold text-emerald-900">{crop.fertilizerBigha.gypsum}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3 border border-zinc-200">
                  <span className="text-xs font-semibold text-zinc-700">দস্তা (Zinc Sulfate):</span>
                  <span className="text-xs font-bold text-emerald-900">{crop.fertilizerBigha.zinc}</span>
                </div>
                {crop.fertilizerBigha.boron && (
                  <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3 border border-zinc-200">
                    <span className="text-xs font-semibold text-zinc-700">বোরন (Boron):</span>
                    <span className="text-xs font-bold text-emerald-900">{crop.fertilizerBigha.boron}</span>
                  </div>
                )}
                <div className="flex items-center justify-between rounded-xl bg-zinc-50 p-3 border border-zinc-200 sm:col-span-2">
                  <span className="text-xs font-semibold text-zinc-700">জৈব সার / পচা গোবর:</span>
                  <span className="text-xs font-bold text-emerald-900">{crop.fertilizerBigha.organicCompost}</span>
                </div>
              </div>

              <div className="rounded-xl bg-zinc-50 p-3 text-xs text-zinc-600 border border-zinc-200">
                <p className="font-semibold text-zinc-800 mb-0.5">
                  {lang === 'bn' ? 'বিশেষ সতর্কতা:' : 'Note:'}
                </p>
                <p>
                  {lang === 'bn'
                    ? 'ভারী বৃষ্টি বা জলাবদ্ধতা থাকলে কখনোই ইউরিয়া সার উপরিপ্রয়োগ করবেন না। মাটি জো অবস্থায় হালকা রৌদ্রে সার প্রয়োগ করুন।'
                    : 'Never top-dress urea on saturated or flooded soil to avoid volatilization and runoff loss.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Floating Action Bar */}
        <div className="rounded-2xl border border-emerald-900/20 bg-gradient-to-r from-emerald-800 to-green-900 p-4 text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-base font-bold">
              {lang === 'bn' ? 'ফসলে কোনো দাগ বা পোকা চোখে পড়ছে?' : 'Seeing lesions or pests on this crop?'}
            </h4>
            <p className="text-xs text-emerald-100">
              {lang === 'bn'
                ? 'ক্যামেরা দিয়ে ছবি তুললেই আধুনিক স্ক্যানার রোগ শনাক্ত করে ওষুধ জানিয়ে দেবে।'
                : 'Snap a leaf photo with the Plantix-grade scanner for instant detection.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenScannerWithCrop(crop.name[lang] || crop.name.bn)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-emerald-900 shadow-md hover:bg-emerald-50 transition-colors shrink-0"
          >
            <Camera className="size-4.5 text-emerald-700" />
            <span>{lang === 'bn' ? 'রোগ পরীক্ষা করুন' : 'Test Disease Now'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
