import { AppLanguage, FarmerProfileData } from '../types/agri';

const GAMIFICATION_STORAGE_KEY = 'krishi_mitra_gamification_v1';

export type FarmerBadgeId =
  | 'profile-ready'
  | 'daily-worker'
  | 'stage-tracker'
  | 'tip-collector'
  | 'leaf-doctor'
  | 'yield-planner'
  | 'voice-companion';

export interface GamificationEngagementState {
  voiceCommandsUsed: number;
  audioGuidesPlayed: number;
  dailyTasksCompletedDates: Record<string, number>;
  activeDates: string[];
  lastAwardedBadgeIds: FarmerBadgeId[];
}

export interface FarmerLevelInfo {
  level: number;
  minPoints: number;
  nextPoints: number | null;
  title: Record<AppLanguage, string>;
  progressPercent: number;
}

export interface FarmerBadgeItem {
  id: FarmerBadgeId;
  domain: 'crops' | 'weather' | 'alert' | 'yield' | 'voice';
  pointsBonus: number;
  unlocked: boolean;
  progressText: Record<AppLanguage, string>;
  title: Record<AppLanguage, string>;
  description: Record<AppLanguage, string>;
}

export interface PointsBreakdownItem {
  key: string;
  label: Record<AppLanguage, string>;
  count: number;
  unitPoints: number;
  totalPoints: number;
  domain: 'crops' | 'weather' | 'alert' | 'yield' | 'voice';
}

export interface FarmerGamificationSnapshot {
  totalPoints: number;
  streakDays: number;
  level: FarmerLevelInfo;
  badges: FarmerBadgeItem[];
  unlockedBadgesCount: number;
  breakdown: PointsBreakdownItem[];
}

const LEVELS: {
  level: number;
  minPoints: number;
  title: Record<AppLanguage, string>;
}[] = [
  {
    level: 1,
    minPoints: 0,
    title: {
      bn: 'নবীন কৃষক',
      hi: 'नव किसान',
      en: 'Starter Farmer',
    },
  },
  {
    level: 2,
    minPoints: 100,
    title: {
      bn: 'সচেতন চাষি',
      hi: 'सचेत किसान',
      en: 'Conscious Grower',
    },
  },
  {
    level: 3,
    minPoints: 250,
    title: {
      bn: 'স্মার্ট কৃষক',
      hi: 'स्मार्ट किसान',
      en: 'Smart Farmer',
    },
  },
  {
    level: 4,
    minPoints: 500,
    title: {
      bn: 'আদর্শ কৃষি বন্ধু',
      hi: 'आदर्श कृषि मित्र',
      en: 'Model Agri Friend',
    },
  },
  {
    level: 5,
    minPoints: 900,
    title: {
      bn: 'মাস্টার কৃষক',
      hi: 'मास्टर किसान',
      en: 'Master Farmer',
    },
  },
];

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getPreviousIso(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateIso;
  }
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] - 1));
  return d.toISOString().slice(0, 10);
}

export function readGamificationEngagement(): GamificationEngagementState {
  const today = getTodayIso();
  const fallback: GamificationEngagementState = {
    voiceCommandsUsed: 0,
    audioGuidesPlayed: 0,
    dailyTasksCompletedDates: {},
    activeDates: [today],
    lastAwardedBadgeIds: [],
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(GAMIFICATION_STORAGE_KEY);
    if (!raw) {
      writeGamificationEngagement(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<GamificationEngagementState>;
    const activeDates = Array.isArray(parsed.activeDates)
      ? Array.from(
          new Set([
            ...parsed.activeDates.filter((d): d is string => typeof d === 'string'),
            today,
          ])
        ).sort()
      : [today];

    const state: GamificationEngagementState = {
      voiceCommandsUsed: Math.max(0, Number(parsed.voiceCommandsUsed) || 0),
      audioGuidesPlayed: Math.max(0, Number(parsed.audioGuidesPlayed) || 0),
      dailyTasksCompletedDates:
        parsed.dailyTasksCompletedDates && typeof parsed.dailyTasksCompletedDates === 'object'
          ? parsed.dailyTasksCompletedDates
          : {},
      activeDates: activeDates.slice(-60),
      lastAwardedBadgeIds: Array.isArray(parsed.lastAwardedBadgeIds)
        ? parsed.lastAwardedBadgeIds.filter((x): x is FarmerBadgeId => typeof x === 'string')
        : [],
    };
    return state;
  } catch {
    return fallback;
  }
}

export function writeGamificationEngagement(state: GamificationEngagementState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAMIFICATION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordTodayActiveDay(): GamificationEngagementState {
  const state = readGamificationEngagement();
  const today = getTodayIso();
  if (!state.activeDates.includes(today)) {
    state.activeDates = [...state.activeDates, today].sort().slice(-60);
    writeGamificationEngagement(state);
  }
  return state;
}

export function incrementAudioGuideEngagement(): GamificationEngagementState {
  const state = recordTodayActiveDay();
  const next: GamificationEngagementState = {
    ...state,
    audioGuidesPlayed: state.audioGuidesPlayed + 1,
  };
  writeGamificationEngagement(next);
  return next;
}

export function incrementVoiceCommandEngagement(): GamificationEngagementState {
  const state = recordTodayActiveDay();
  const next: GamificationEngagementState = {
    ...state,
    voiceCommandsUsed: state.voiceCommandsUsed + 1,
  };
  writeGamificationEngagement(next);
  return next;
}

export function syncTodayDailyTaskEngagementCount(completedCountToday: number): GamificationEngagementState {
  const state = recordTodayActiveDay();
  const today = getTodayIso();
  const existing = state.dailyTasksCompletedDates[today] ?? 0;
  if (completedCountToday === existing) {
    return state;
  }
  const next: GamificationEngagementState = {
    ...state,
    dailyTasksCompletedDates: {
      ...state.dailyTasksCompletedDates,
      [today]: completedCountToday,
    },
  };
  writeGamificationEngagement(next);
  return next;
}

export function computeStreakDays(activeDates: string[]): number {
  if (activeDates.length === 0) return 1;
  const dateSet = new Set(activeDates);
  let cursor = getTodayIso();
  if (!dateSet.has(cursor)) {
    cursor = getPreviousIso(cursor);
  }
  let streak = 0;
  while (dateSet.has(cursor) && streak < 365) {
    streak += 1;
    cursor = getPreviousIso(cursor);
  }
  return Math.max(1, streak);
}

export interface ComputeGamificationInput {
  farmerProfile: FarmerProfileData;
  isGoogleSignedIn: boolean;
  bookmarkedTipsCount: number;
  completedStagesCount: number;
  diagnosesCount: number;
  yieldPredictionsCount: number;
  engagement: GamificationEngagementState;
}

export function computeFarmerGamification(
  input: ComputeGamificationInput
): FarmerGamificationSnapshot {
  const profileComplete =
    Boolean(input.farmerProfile.farmerName.trim()) &&
    Boolean(input.farmerProfile.villageOrUnion.trim()) &&
    Boolean(input.farmerProfile.farmArea.trim());

  const totalDailyTasksDone = Object.values(input.engagement.dailyTasksCompletedDates).reduce(
    (sum, n) => sum + (Number(n) || 0),
    0
  );
  const activeFieldWorkCount =
    totalDailyTasksDone +
    input.completedStagesCount +
    input.diagnosesCount +
    input.yieldPredictionsCount;

  const voiceAndAudioCount =
    input.engagement.voiceCommandsUsed + input.engagement.audioGuidesPlayed;
  const voiceCappedCount = Math.min(20, voiceAndAudioCount);
  const streakDays = computeStreakDays(input.engagement.activeDates);

  const breakdown: PointsBreakdownItem[] = [
    {
      key: 'profile',
      label: {
        bn: 'খামারের প্রোফাইল ও গুগল ব্যাকআপ',
        hi: 'फार्म प्रोफ़ाइल व क्लाउड बैकअप',
        en: 'Farm Profile & Cloud Setup',
      },
      count: (profileComplete ? 1 : 0) + (input.isGoogleSignedIn ? 1 : 0),
      unitPoints: 30,
      totalPoints: (profileComplete ? 30 : 0) + (input.isGoogleSignedIn ? 30 : 0),
      domain: 'crops',
    },
    {
      key: 'daily-tasks',
      label: {
        bn: 'দৈনিক মাঠের কাজ সম্পন্ন',
        hi: 'दैनिक खेत कार्य पूर्ण',
        en: 'Daily Field Tasks Done',
      },
      count: totalDailyTasksDone,
      unitPoints: 15,
      totalPoints: totalDailyTasksDone * 15,
      domain: 'crops',
    },
    {
      key: 'stages',
      label: {
        bn: 'ফসল পঞ্জিকার ধাপ সম্পন্ন',
        hi: 'फसल चरण पूर्ण',
        en: 'Crop Calendar Stages',
      },
      count: input.completedStagesCount,
      unitPoints: 30,
      totalPoints: input.completedStagesCount * 30,
      domain: 'crops',
    },
    {
      key: 'scans',
      label: {
        bn: 'রোগ স্ক্যান পরীক্ষা',
        hi: 'रोग स्कैन जांच',
        en: 'Leaf Disease Scans',
      },
      count: input.diagnosesCount,
      unitPoints: 40,
      totalPoints: input.diagnosesCount * 40,
      domain: 'alert',
    },
    {
      key: 'yield',
      label: {
        bn: 'এআই ফলন পূর্বাভাস',
        hi: 'AI उपज पूर्वानुमान',
        en: 'AI Yield Forecasts',
      },
      count: input.yieldPredictionsCount,
      unitPoints: 50,
      totalPoints: input.yieldPredictionsCount * 50,
      domain: 'yield',
    },
    {
      key: 'tips',
      label: {
        bn: 'চাষের টিপস সংরক্ষণ',
        hi: 'खेती टिप्स बुकमार्क',
        en: 'Saved Crop Tips',
      },
      count: input.bookmarkedTipsCount,
      unitPoints: 10,
      totalPoints: input.bookmarkedTipsCount * 10,
      domain: 'weather',
    },
    {
      key: 'voice',
      label: {
        bn: 'ভয়েস কমান্ড ও অডিও গাইড',
        hi: 'वॉयस कमांड व ऑडियो गाइड',
        en: 'Voice & Audio Guide Actions',
      },
      count: voiceCappedCount,
      unitPoints: 10,
      totalPoints: voiceCappedCount * 10,
      domain: 'voice',
    },
    {
      key: 'streak',
      label: {
        bn: 'নিয়মিত ব্যবহার স্ট্রিক',
        hi: 'नियमित उपयोग स्ट्रीक',
        en: 'Active Day Streak',
      },
      count: streakDays,
      unitPoints: 20,
      totalPoints: streakDays * 20,
      domain: 'yield',
    },
  ];

  const basePoints = breakdown.reduce((sum, item) => sum + item.totalPoints, 0);

  const badges: FarmerBadgeItem[] = [
    {
      id: 'profile-ready',
      domain: 'crops',
      pointsBonus: 25,
      unlocked: profileComplete,
      progressText: {
        bn: profileComplete ? 'সম্পূর্ণ হয়েছে' : 'প্রোফাইল তথ্য দিন',
        hi: profileComplete ? 'पूर्ण हुआ' : 'प्रोफ़ाइल भरें',
        en: profileComplete ? 'Completed' : 'Fill profile details',
      },
      title: {
        bn: 'সচেতন খামারি',
        hi: 'जागरूक किसान',
        en: 'Verified Grower',
      },
      description: {
        bn: 'খামারের নাম, এলাকা ও জমির পরিমাণ সংরক্ষণ করলে আনলক হয়।',
        hi: 'नाम, गाँव और खेत का क्षेत्रफल सहेजने पर मिलता है।',
        en: 'Unlocks when your farm name, area, and land size are saved.',
      },
    },
    {
      id: 'daily-worker',
      domain: 'crops',
      pointsBonus: 30,
      unlocked: activeFieldWorkCount >= 2,
      progressText: {
        bn: `${Math.min(2, activeFieldWorkCount)} / ২ কাজ`,
        hi: `${Math.min(2, activeFieldWorkCount)} / 2 कार्य`,
        en: `${Math.min(2, activeFieldWorkCount)} / 2 actions`,
      },
      title: {
        bn: 'কর্মঠ মাঠবন্ধু',
        hi: 'परिश्रमी किसान',
        en: 'Active Field Worker',
      },
      description: {
        bn: 'ফসলের ধাপ সম্পন্ন, রোগ স্ক্যান বা ফলন পূর্বাভাস মিলিয়ে অন্তত ২টি মাঠের কাজ করুন।',
        hi: 'फसल चरण, रोग स्कैन या उपज पूर्वानुमान मिलाकर कम से कम 2 खेत कार्य पूरे करें।',
        en: 'Complete at least 2 field actions across crop stages, scans, or forecasts.',
      },
    },
    {
      id: 'stage-tracker',
      domain: 'weather',
      pointsBonus: 40,
      unlocked: input.completedStagesCount >= 1,
      progressText: {
        bn: `${Math.min(1, input.completedStagesCount)} / ১ ধাপ`,
        hi: `${Math.min(1, input.completedStagesCount)} / 1 चरण`,
        en: `${Math.min(1, input.completedStagesCount)} / 1 stage`,
      },
      title: {
        bn: 'ধাপ বিজয়ী',
        hi: 'चरण विजेता',
        en: 'Stage Tracker',
      },
      description: {
        bn: 'ফসল পঞ্জিকায় অন্তত ১টি ফসল বৃদ্ধির ধাপ সম্পন্ন চিহ্নিত করুন।',
        hi: 'फसल कैलेंडर में कम से कम 1 चरण पूर्ण चिह्नित करें।',
        en: 'Mark at least 1 growth stage complete in the Crop Calendar.',
      },
    },
    {
      id: 'tip-collector',
      domain: 'crops',
      pointsBonus: 25,
      unlocked: input.bookmarkedTipsCount >= 2,
      progressText: {
        bn: `${Math.min(2, input.bookmarkedTipsCount)} / ২ টিপস`,
        hi: `${Math.min(2, input.bookmarkedTipsCount)} / 2 टिप्स`,
        en: `${Math.min(2, input.bookmarkedTipsCount)} / 2 saved`,
      },
      title: {
        bn: 'জ্ঞান সংগ্রাহক',
        hi: 'ज्ञान संग्राहक',
        en: 'Knowledge Collector',
      },
      description: {
        bn: 'চাষ টিপস থেকে কমপক্ষে ২টি পরামর্শ বুকমার্ক করে সংরক্ষণ করুন।',
        hi: 'खेती टिप्स से कम से कम 2 सलाह बुकमार्क करें।',
        en: 'Bookmark at least 2 cultivation tips for quick offline reading.',
      },
    },
    {
      id: 'leaf-doctor',
      domain: 'alert',
      pointsBonus: 50,
      unlocked: input.diagnosesCount >= 1,
      progressText: {
        bn: `${Math.min(1, input.diagnosesCount)} / ১ স্ক্যান`,
        hi: `${Math.min(1, input.diagnosesCount)} / 1 स्कैन`,
        en: `${Math.min(1, input.diagnosesCount)} / 1 scan`,
      },
      title: {
        bn: 'পাতা চিকিৎসক',
        hi: 'फसल डॉक्टर',
        en: 'Crop Doctor',
      },
      description: {
        bn: 'রোগ স্ক্যানারে ক্যামেরা বা ছবি দিয়ে কমপক্ষে ১টি পাতা পরীক্ষা করুন।',
        hi: 'रोग स्कैनर से कम से कम 1 पत्ती की जांच करें।',
        en: 'Run at least 1 leaf diagnosis using the Disease Scanner.',
      },
    },
    {
      id: 'yield-planner',
      domain: 'yield',
      pointsBonus: 60,
      unlocked: input.yieldPredictionsCount >= 1,
      progressText: {
        bn: `${Math.min(1, input.yieldPredictionsCount)} / ১ পূর্বাভাস`,
        hi: `${Math.min(1, input.yieldPredictionsCount)} / 1 अनुमान`,
        en: `${Math.min(1, input.yieldPredictionsCount)} / 1 forecast`,
      },
      title: {
        bn: 'ফলন পরিকল্পক',
        hi: 'उपज योजनाकार',
        en: 'Yield Strategist',
      },
      description: {
        bn: 'ফলন ও বালাই রাডারে আপনার জমির ফলন পূর্বাভাস তৈরি করুন।',
        hi: 'उपज व कीट रडार में अपनी फसल की उपज का अनुमान देखें।',
        en: 'Generate at least 1 multi-stage crop yield prediction.',
      },
    },
    {
      id: 'voice-companion',
      domain: 'voice',
      pointsBonus: 20,
      unlocked: voiceAndAudioCount >= 2,
      progressText: {
        bn: `${Math.min(2, voiceAndAudioCount)} / ২ ব্যবহার`,
        hi: `${Math.min(2, voiceAndAudioCount)} / 2 बार`,
        en: `${Math.min(2, voiceAndAudioCount)} / 2 uses`,
      },
      title: {
        bn: 'কণ্ঠ ও শ্রবণ বন্ধু',
        hi: 'वॉयस साथी',
        en: 'Voice Companion',
      },
      description: {
        bn: 'ভয়েস কমান্ড বা অডিও শুনুন বাটন ২ বার ব্যবহার করলে অর্জিত হয়।',
        hi: 'वॉयस कमांड या ऑडियो गाइड का 2 बार उपयोग करने पर अनलॉक होता है।',
        en: 'Unlocks after listening to audio guides or using voice commands twice.',
      },
    },
  ];

  const badgeBonusTotal = badges.reduce(
    (sum, b) => sum + (b.unlocked ? b.pointsBonus : 0),
    0
  );
  const totalPoints = basePoints + badgeBonusTotal;

  let currentLevelIdx = 0;
  for (let i = LEVELS.length - 1; i >= 0; i -= 1) {
    if (totalPoints >= LEVELS[i].minPoints) {
      currentLevelIdx = i;
      break;
    }
  }

  const currentTier = LEVELS[currentLevelIdx];
  const nextTier = LEVELS[currentLevelIdx + 1] ?? null;
  const progressPercent = nextTier
    ? Math.max(
        5,
        Math.min(
          100,
          Math.round(
            ((totalPoints - currentTier.minPoints) / (nextTier.minPoints - currentTier.minPoints)) *
              100
          )
        )
      )
    : 100;

  return {
    totalPoints,
    streakDays,
    level: {
      level: currentTier.level,
      minPoints: currentTier.minPoints,
      nextPoints: nextTier ? nextTier.minPoints : null,
      title: currentTier.title,
      progressPercent,
    },
    badges,
    unlockedBadgesCount: badges.filter((b) => b.unlocked).length,
    breakdown,
  };
}

export function buildGamificationAudioScript(
  snapshot: FarmerGamificationSnapshot,
  lang: AppLanguage
): string {
  const unlockedNames = snapshot.badges
    .filter((b) => b.unlocked)
    .map((b) => b.title[lang])
    .join(', ');

  const nextStepHint = snapshot.level.nextPoints
    ? lang === 'bn'
      ? `পরবর্তী ধাপে যেতে আর মাত্র ${snapshot.level.nextPoints - snapshot.totalPoints} পয়েন্ট প্রয়োজন।`
      : lang === 'hi'
      ? `अगले स्तर के लिए ${snapshot.level.nextPoints - snapshot.totalPoints} अंक और चाहिए।`
      : `You need ${snapshot.level.nextPoints - snapshot.totalPoints} more points for the next rank.`
    : lang === 'bn'
    ? 'অভিনন্দন, আপনি সর্বোচ্চ মাস্টার কৃষক পদবিতে পৌঁছেছেন!'
    : lang === 'hi'
    ? 'बधाई हो, आप सर्वोच्च मास्टर किसान स्तर पर पहुंच चुके हैं!'
    : 'Congratulations, you have reached the top Master Farmer rank!';

  if (lang === 'bn') {
    return `আপনার বর্তমান কৃষি মিত্র পদবি হলো লেভেল ${snapshot.level.level}: ${snapshot.level.title.bn}। আপনার মোট অর্জিত পয়েন্ট ${snapshot.totalPoints}, এবং টানা ব্যবহার স্ট্রিক ${snapshot.streakDays} দিন। ৭টির মধ্যে ${snapshot.unlockedBadgesCount}টি ব্যাজ অর্জিত হয়েছে${
      unlockedNames ? `: ${unlockedNames}` : ''
    }। ${nextStepHint}`;
  }
  if (lang === 'hi') {
    return `आपका वर्तमान स्तर ${snapshot.level.level}: ${snapshot.level.title.hi} है। आपके कुल ${snapshot.totalPoints} अंक और ${snapshot.streakDays} दिन की स्ट्रीक है। 7 में से ${snapshot.unlockedBadgesCount} बैज अनलॉक हुए हैं${
      unlockedNames ? `: ${unlockedNames}` : ''
    }। ${nextStepHint}`;
  }
  return `Your current Krishi Mitra rank is Level ${snapshot.level.level}: ${snapshot.level.title.en}. You have ${snapshot.totalPoints} points and a ${snapshot.streakDays}-day streak. ${snapshot.unlockedBadgesCount} of 7 badges unlocked${
    unlockedNames ? `: ${unlockedNames}` : ''
  }. ${nextStepHint}`;
}
