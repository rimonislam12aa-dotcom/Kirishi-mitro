import React from 'react';
import {
  ArrowRight,
  Award,
  Bookmark,
  CalendarCheck,
  Camera,
  CheckCircle2,
  Flame,
  ListChecks,
  Lock,
  Mic,
  TrendingUp,
  Trophy,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { AGRI_DOMAIN_COLORS } from '../lib/domainColors';
import {
  buildGamificationAudioScript,
  FarmerBadgeId,
  FarmerGamificationSnapshot,
} from '../lib/gamification';
import { AppLanguage } from '../types/agri';

interface FarmerGamificationCardProps {
  lang: AppLanguage;
  snapshot: FarmerGamificationSnapshot;
  variant: 'compact' | 'full';
  onOpenProfile?: () => void;
}

const BADGE_ICONS: Record<FarmerBadgeId, React.ReactNode> = {
  'profile-ready': <UserCheck className="h-6 w-6 shrink-0" />,
  'daily-worker': <ListChecks className="h-6 w-6 shrink-0" />,
  'stage-tracker': <CalendarCheck className="h-6 w-6 shrink-0" />,
  'tip-collector': <Bookmark className="h-6 w-6 shrink-0" />,
  'leaf-doctor': <Camera className="h-6 w-6 shrink-0" />,
  'yield-planner': <TrendingUp className="h-6 w-6 shrink-0" />,
  'voice-companion': <Mic className="h-6 w-6 shrink-0" />,
};

export const FarmerGamificationCard: React.FC<FarmerGamificationCardProps> = ({
  lang,
  snapshot,
  variant,
  onOpenProfile,
}) => {
  const { playTrack } = useAudioPlayer();
  const rewardTheme = AGRI_DOMAIN_COLORS.yield;
  const voiceTheme = AGRI_DOMAIN_COLORS.voice;

  const handleListenProgress = () => {
    playTrack({
      id: `gamification-${snapshot.totalPoints}-${snapshot.unlockedBadgesCount}-${lang}`,
      title:
        lang === 'bn'
          ? 'আপনার কৃষি পয়েন্ট ও ব্যাজ'
          : lang === 'hi'
          ? 'आपके कृषि अंक व बैज'
          : 'Your Farming Points & Badges',
      subtitle: `${snapshot.level.title[lang]} · ${snapshot.totalPoints} pts`,
      text: buildGamificationAudioScript(snapshot, lang),
      language: lang,
    });
  };

  if (variant === 'compact') {
    const nextNeed = snapshot.level.nextPoints
      ? snapshot.level.nextPoints - snapshot.totalPoints
      : 0;

    return (
      <section
        aria-label={
          lang === 'bn'
            ? 'কৃষকের পয়েন্ট ও ব্যাজ অগ্রগতি'
            : lang === 'hi'
            ? 'किसान अंक व बैज प्रगति'
            : 'Farmer Points and Badge Progress'
        }
        className="border-b border-zinc-200 bg-white py-5 sm:py-6"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            className={`rounded-2xl border ${rewardTheme.borderTintClass} ${rewardTheme.surfaceTintClass} p-4 sm:p-5`}
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start sm:items-center gap-4">
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${rewardTheme.iconBgClass} ${rewardTheme.iconTextClass} border border-[#CA8A04]/30`}
                >
                  <Trophy className="h-7 w-7" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-bold text-[#713F12]">
                    <span>
                      {lang === 'bn'
                        ? `লেভেল ${snapshot.level.level}`
                        : lang === 'hi'
                        ? `स्तर ${snapshot.level.level}`
                        : `Level ${snapshot.level.level}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {lang === 'bn'
                        ? `${snapshot.unlockedBadgesCount}/৭ ব্যাজ`
                        : lang === 'hi'
                        ? `${snapshot.unlockedBadgesCount}/7 बैज`
                        : `${snapshot.unlockedBadgesCount}/7 Badges`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-amber-700" />
                      <span className="font-mono-tabular">
                        {snapshot.streakDays}{' '}
                        {lang === 'bn' ? 'দিন স্ট্রিক' : lang === 'hi' ? 'दिन स्ट्रीक' : 'day streak'}
                      </span>
                    </span>
                  </div>

                  <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="text-lg sm:text-xl font-bold text-zinc-900">
                      {snapshot.level.title[lang]}
                    </h2>
                    <span className="font-mono-tabular text-base sm:text-lg font-extrabold text-[#854D0E]">
                      {snapshot.totalPoints}{' '}
                      {lang === 'bn' ? 'পয়েন্ট' : lang === 'hi' ? 'अंक' : 'pts'}
                    </span>
                  </div>

                  <div className="mt-2 max-w-md space-y-1">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/90 border border-[#CA8A04]/25">
                      <div
                        className={`h-full rounded-full ${rewardTheme.progressFillClass} transition-all duration-300`}
                        style={{ width: `${snapshot.level.progressPercent}%` }}
                      />
                    </div>
                    <p className="text-xs text-zinc-700">
                      {snapshot.level.nextPoints
                        ? lang === 'bn'
                          ? `পরবর্তী পদবির জন্য আর ${nextNeed} পয়েন্ট প্রয়োজন`
                          : lang === 'hi'
                          ? `अगले स्तर के लिए ${nextNeed} अंक और शेष`
                          : `${nextNeed} points to reach the next farmer rank`
                        : lang === 'bn'
                        ? 'সর্বোচ্চ মাস্টার কৃষক পদবি অর্জিত হয়েছে!'
                        : lang === 'hi'
                        ? 'सर्वोच्च मास्टर किसान स्तर प्राप्त!'
                        : 'Top Master Farmer rank achieved!'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleListenProgress}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border ${voiceTheme.borderTintClass} bg-white px-4 py-2 text-xs sm:text-sm font-semibold ${voiceTheme.iconTextClass} hover:bg-[#F0FDFA] whitespace-nowrap`}
                >
                  <Volume2 className="h-4 w-4 shrink-0" />
                  <span>
                    {lang === 'bn'
                      ? 'পয়েন্ট শুনুন'
                      : lang === 'hi'
                      ? 'अंक सुनें'
                      : 'Listen Rank'}
                  </span>
                </button>

                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={onOpenProfile}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl ${rewardTheme.buttonBgClass} ${rewardTheme.buttonHoverClass} px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap`}
                  >
                    <Award className="h-4 w-4 shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? 'ব্যাজ বোর্ড দেখুন'
                        : lang === 'hi'
                        ? 'बैज बोर्ड देखें'
                        : 'View Badges'}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Full Trophy & Badges Hall inside Farmer Profile
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header + Rank Progress */}
      <div className="flex flex-col gap-4 border-b border-zinc-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${rewardTheme.iconBgClass} ${rewardTheme.iconTextClass} border border-[#CA8A04]/30`}
          >
            <Trophy className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#854D0E]">
              {lang === 'bn'
                ? 'কৃষক পয়েন্ট, পদবি ও ব্যাজ'
                : lang === 'hi'
                ? 'किसान अंक, पद और बैज'
                : 'Farmer Points, Rank & Badges'}
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-900">
                {lang === 'bn'
                  ? `লেভেল ${snapshot.level.level}: ${snapshot.level.title.bn}`
                  : lang === 'hi'
                  ? `स्तर ${snapshot.level.level}: ${snapshot.level.title.hi}`
                  : `Level ${snapshot.level.level}: ${snapshot.level.title.en}`}
              </h2>
              <span className="font-mono-tabular text-lg font-extrabold text-[#854D0E]">
                {snapshot.totalPoints}{' '}
                {lang === 'bn' ? 'পয়েন্ট' : lang === 'hi' ? 'अंक' : 'Points'}
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-zinc-600">
              {lang === 'bn'
                ? 'নিয়মিত কাজ, ফসলের ধাপ চিহ্নিত করা, রোগ পরীক্ষা ও ভয়েস ব্যবহার করে পয়েন্ট ও ব্যাজ জিতুন।'
                : lang === 'hi'
                ? 'दैनिक कार्य, फसल चरण, रोग जांच और वॉयस गाइड का उपयोग कर अंक व बैज कमाएं।'
                : 'Earn points and unlock badges by completing daily field tasks, crop stages, scans, and voice usage.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleListenProgress}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl ${voiceTheme.buttonBgClass} ${voiceTheme.buttonHoverClass} px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0`}
        >
          <Volume2 className="h-4 w-4 shrink-0" />
          <span>
            {lang === 'bn'
              ? 'পয়েন্ট ও ব্যাজ শুনুন'
              : lang === 'hi'
              ? 'अंक व बैज सुनें'
              : 'Listen Points & Badges'}
          </span>
        </button>
      </div>

      {/* Metrics Strip: Points, Rank Progress, Badges, Streak */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-xl border ${rewardTheme.borderTintClass} ${rewardTheme.surfaceTintClass} p-4`}>
          <p className="text-xs font-semibold text-[#713F12]">
            {lang === 'bn' ? 'মোট পয়েন্ট ও লক্ষ্য' : lang === 'hi' ? 'कुल अंक व लक्ष्य' : 'Total Points & Next Rank'}
          </p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-zinc-900">
            {snapshot.totalPoints}
            {snapshot.level.nextPoints ? (
              <span className="text-sm font-medium text-zinc-500"> / {snapshot.level.nextPoints}</span>
            ) : null}
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white border border-[#CA8A04]/20">
            <div
              className={`h-full rounded-full ${rewardTheme.progressFillClass}`}
              style={{ width: `${snapshot.level.progressPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#2E7D32]/25 bg-[#F1F8E9] p-4">
          <p className="text-xs font-semibold text-[#1B5E20]">
            {lang === 'bn' ? 'অর্জিত ব্যাজ' : lang === 'hi' ? 'अर्जित बैज' : 'Badges Unlocked'}
          </p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-zinc-900">
            {snapshot.unlockedBadgesCount}{' '}
            <span className="text-sm font-medium text-zinc-500">/ {snapshot.badges.length}</span>
          </p>
          <p className="mt-1.5 text-xs text-zinc-600">
            {lang === 'bn'
              ? 'প্রতিটি ব্যাজ আনলকে বোনাস পয়েন্ট যুক্ত হয়'
              : lang === 'hi'
              ? 'प्रत्येक बैज पर बोनस अंक मिलते हैं'
              : 'Each unlocked badge awards bonus points'}
          </p>
        </div>

        <div className="rounded-xl border border-[#B45309]/25 bg-[#FFFBEB] p-4">
          <p className="text-xs font-semibold text-[#92400E]">
            {lang === 'bn' ? 'সক্রিয় দিন স্ট্রিক' : lang === 'hi' ? 'सक्रिय दिन स्ट्रीक' : 'Active Streak'}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <Flame className="h-6 w-6 text-amber-700 shrink-0" />
            <span className="font-mono-tabular text-2xl font-bold text-zinc-900">
              {snapshot.streakDays} {lang === 'bn' ? 'দিন' : lang === 'hi' ? 'दिन' : 'days'}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-600">
            {lang === 'bn'
              ? 'প্রতিদিন অ্যাপ ব্যবহারে +২০ পয়েন্ট বোনাস'
              : lang === 'hi'
              ? 'दैनिक उपयोग पर +20 बोनस अंक'
              : '+20 bonus points per active streak day'}
          </p>
        </div>
      </div>

      {/* 7 Agricultural Badges Grid */}
      <div>
        <h3 className="text-sm sm:text-base font-bold text-zinc-900 mb-3">
          {lang === 'bn'
            ? 'কৃষি ব্যাজ সংগ্রহ (৭টি ব্যাজ)'
            : lang === 'hi'
            ? 'कृषि बैज संग्रह (7 बैज)'
            : 'Agricultural Badges (7 Milestones)'}
        </h3>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {snapshot.badges.map((badge) => {
            const theme = AGRI_DOMAIN_COLORS[badge.domain];
            return (
              <div
                key={badge.id}
                className={`flex items-start gap-3.5 rounded-2xl border p-4 transition-colors ${
                  badge.unlocked
                    ? `${theme.borderTintClass} ${theme.surfaceTintClass}`
                    : 'border-zinc-200 bg-[#F8F9F7] opacity-85'
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    badge.unlocked
                      ? `${theme.iconBgClass} ${theme.iconTextClass}`
                      : 'bg-zinc-200 text-zinc-500'
                  }`}
                >
                  {badge.unlocked ? BADGE_ICONS[badge.id] : <Lock className="h-5 w-5" />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-zinc-900 truncate">
                      {badge.title[lang]}
                    </h4>
                    {badge.unlocked ? (
                      <CheckCircle2 className={`h-4 w-4 shrink-0 ${theme.iconTextClass}`} />
                    ) : (
                      <span className="font-mono-tabular text-[11px] font-semibold text-zinc-500 shrink-0">
                        +{badge.pointsBonus}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                    {badge.description[lang]}
                  </p>

                  <p
                    className={`mt-2 font-mono-tabular text-xs font-bold ${
                      badge.unlocked ? theme.iconTextClass : 'text-zinc-500'
                    }`}
                  >
                    {badge.unlocked
                      ? `+${badge.pointsBonus} ${lang === 'bn' ? 'পয়েন্ট' : lang === 'hi' ? 'अंक' : 'pts'} · ${badge.progressText[lang]}`
                      : badge.progressText[lang]}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Points Breakdown */}
      <div className="border-t border-zinc-100 pt-4">
        <h3 className="text-sm font-bold text-zinc-900 mb-3">
          {lang === 'bn'
            ? 'পয়েন্ট অর্জনের বিস্তারিত হিসাব'
            : lang === 'hi'
            ? 'अंक गणना का विवरण'
            : 'How Your Points Were Earned'}
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {snapshot.breakdown.map((row) => {
            const theme = AGRI_DOMAIN_COLORS[row.domain];
            return (
              <div
                key={row.key}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-[#F8F9F7] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-zinc-800 truncate">{row.label[lang]}</p>
                  <p className="font-mono-tabular text-[11px] text-zinc-500">
                    {row.count} × +{row.unitPoints}
                  </p>
                </div>
                <span className={`font-mono-tabular text-sm font-bold shrink-0 ${theme.iconTextClass}`}>
                  +{row.totalPoints}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
