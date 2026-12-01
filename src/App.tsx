import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Calendar,
  Camera,
  CheckCircle2,
  Circle,
  Cloud,
  ListChecks,
  Mic,
  Radar,
  ShieldCheck,
  Sprout,
  Volume2,
  X,
} from 'lucide-react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { BottomNavigationBar } from './components/BottomNavigationBar';
import { CropSubPageShell } from './components/CropSubPageShell';
import { DailyAgriNewsSection } from './components/DailyAgriNewsSection';
import { FarmerGamificationCard } from './components/FarmerGamificationCard';
import { Header } from './components/Header';
import { HomeFeatureRoutesGrid } from './components/HomeFeatureRoutesGrid';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { WeatherAlertSection } from './components/WeatherAlertSection';
import { getTimeSlotFieldAdvisory } from './catalog/agroAdvisoryData';
import { CROP_CALENDAR_DATA } from './catalog/cropCalendarData';
import { AudioPlayerProvider, useAudioPlayer } from './context/AudioPlayerContext';
import { useAuth } from './context/AuthContext';
import {
  buildGamificationAudioScript,
  computeFarmerGamification,
  FarmerBadgeId,
  GamificationEngagementState,
  incrementVoiceCommandEngagement,
  readGamificationEngagement,
  syncTodayDailyTaskEngagementCount,
} from './lib/gamification';
import {
  CROP_SUB_ROUTE_CATALOG,
  CROP_SUB_ROUTE_MAP,
  getRouteHref,
  parseCurrentRoute,
  syncBrowserHistory,
  updateDocumentRouteTitle,
} from './lib/appRouter';
import { matchVoiceCommand, VoiceCommandIntent } from './lib/voiceCommands';
import {
  formatCloudSyncError,
  readStoredFarmerProfile,
  subscribeToUserDiagnoses,
  subscribeToUserProfile,
  syncAllLocalToCloud,
  upsertCloudUserProfile,
  writeStoredFarmerProfile,
} from './lib/cloudSync';

const CropCalendarSection = lazy(() =>
  import('./components/CropCalendarSection').then((m) => ({ default: m.CropCalendarSection }))
);
const DiseaseScannerSection = lazy(() =>
  import('./components/DiseaseScannerSection').then((m) => ({ default: m.DiseaseScannerSection }))
);
const YieldAndPestIntelligenceSection = lazy(() =>
  import('./components/YieldAndPestIntelligenceSection').then((m) => ({
    default: m.YieldAndPestIntelligenceSection,
  }))
);
const CropTipsSection = lazy(() =>
  import('./components/CropTipsSection').then((m) => ({ default: m.CropTipsSection }))
);
const OfflineSyncDrawer = lazy(() =>
  import('./components/OfflineSyncDrawer').then((m) => ({ default: m.OfflineSyncDrawer }))
);
const AgroServiceHubSection = lazy(() =>
  import('./components/AgroServiceHubSection').then((m) => ({ default: m.AgroServiceHubSection }))
);
const FarmerProfileSection = lazy(() =>
  import('./components/FarmerProfileSection').then((m) => ({ default: m.FarmerProfileSection }))
);

const SectionSkeleton: React.FC = () => (
  <div className="border-b border-zinc-200 bg-[#F4F5F2] py-10 sm:py-12">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="h-7 w-56 animate-pulse rounded-lg bg-zinc-200" />
      <div className="mt-4 h-44 w-full animate-pulse rounded-xl bg-zinc-200/70" />
    </div>
  </div>
);
import { TRANSLATIONS } from './catalog/i18n';
import { DISTRICT_PRESETS } from './catalog/seedData';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { runFullOfflineSync } from './lib/offlineArchitecture';
import {
  appendNotificationLog,
  getAutoSyncIntervalMinutes,
  getCachedVisitorStats,
  getCropTips,
  getDiagnoses,
  getLastAutoUpdateAt,
  getNotificationLogs,
  getOfflineDbStats,
  getOrCreateVisitorId,
  getPendingScans,
  getSavedLanguage,
  getSavedPushEnabled,
  getWeatherCache,
  getYieldPredictions,
  initializeOfflineDatabase,
  mergeCloudDiagnoses,
  saveAutoSyncIntervalMinutes,
  saveCachedVisitorStats,
  saveLanguagePreference,
  saveLastAutoUpdateAt,
  savePushEnabled,
  setCropTipsBulk,
  toggleCropTipBookmark,
} from './lib/offlineDb';
import {
  describeWeatherCode,
  dispatchWeatherPushNotification,
  fetchLiveWeather,
} from './lib/weatherService';
import {
  AppLanguage,
  AppPageTab,
  AppRouteState,
  AutoSyncIntervalMinutes,
  CropFeatureRouteId,
  CropTip,
  DiseaseDiagnosis,
  FarmerProfileData,
  GeoLocationInfo,
  NavSection,
  OfflineDbStats,
  OfflinePendingScan,
  PushNotificationItem,
  VisitorStats,
  WeatherCacheRecord,
} from './types/agri';

import heroFarmlandImg from './assets/images/hero_farmland_dawn_1795261297830.jpg';

const LOCAL_VISITOR_STATS_KEY = 'krishi_mitra_local_visitor_stats';
const PENDING_VISITOR_HITS_KEY = 'krishi_mitra_pending_visitor_hits';

interface PendingVisitorHit {
  visitorId: string;
  eventId: string;
  createdAt: string;
}

function createVisitorEventId(): string {
  return `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function readPendingVisitorHits(): PendingVisitorHit[] {
  try {
    const raw = window.localStorage.getItem(PENDING_VISITOR_HITS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is PendingVisitorHit =>
          Boolean(item) &&
          typeof item.visitorId === 'string' &&
          typeof item.eventId === 'string'
      )
      .slice(-50);
  } catch {
    return [];
  }
}

function writePendingVisitorHits(queue: PendingVisitorHit[]): void {
  try {
    if (queue.length === 0) {
      window.localStorage.removeItem(PENDING_VISITOR_HITS_KEY);
    } else {
      window.localStorage.setItem(PENDING_VISITOR_HITS_KEY, JSON.stringify(queue.slice(-50)));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function enqueuePendingVisitorHit(visitorId: string, eventId: string): void {
  const queue = readPendingVisitorHits();
  if (queue.some((item) => item.eventId === eventId)) return;
  queue.push({ visitorId, eventId, createdAt: new Date().toISOString() });
  writePendingVisitorHits(queue);
}

function removePendingVisitorHit(eventId: string): void {
  const queue = readPendingVisitorHits();
  const next = queue.filter((item) => item.eventId !== eventId);
  if (next.length !== queue.length) {
    writePendingVisitorHits(next);
  }
}

function getOrUpdateLocalVisitorStats(countVisit: boolean): VisitorStats {
  const todayKey = new Date().toISOString().slice(0, 10);
  let stored: {
    totalVisits: number;
    todayKey: string;
    todayVisits: number;
    uniqueVisitors: number;
  } = {
    totalVisits: 0,
    todayKey,
    todayVisits: 0,
    uniqueVisitors: 1,
  };

  try {
    const raw = window.localStorage.getItem(LOCAL_VISITOR_STATS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        stored = {
          totalVisits: Number(parsed.totalVisits) || 0,
          todayKey: typeof parsed.todayKey === 'string' ? parsed.todayKey : todayKey,
          todayVisits: parsed.todayKey === todayKey ? Number(parsed.todayVisits) || 0 : 0,
          uniqueVisitors: Math.max(1, Number(parsed.uniqueVisitors) || 1),
        };
      }
    }
  } catch {
    // Ignore storage access errors
  }

  if (countVisit) {
    stored.totalVisits += 1;
    stored.todayVisits += 1;
    stored.todayKey = todayKey;
    try {
      window.localStorage.setItem(LOCAL_VISITOR_STATS_KEY, JSON.stringify(stored));
    } catch {
      // Ignore storage quota errors
    }
  } else if (stored.totalVisits === 0) {
    stored.totalVisits = 1;
    stored.todayVisits = 1;
  }

  const total = Math.max(1, stored.totalVisits);
  const unique = Math.min(total, Math.max(1, stored.uniqueVisitors));
  return {
    totalVisits: total,
    todayVisits: Math.max(1, stored.todayVisits),
    uniqueVisitors: unique,
    todayUniqueVisitors: 1,
    returningVisits: Math.max(0, total - unique),
    avgViewsPerVisitor: Math.round((total / unique) * 10) / 10,
    activeNow: 1,
    lastVisitAt: new Date().toISOString(),
  };
}

const KrishiAppContent: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { currentTrack, playTrack, stop: stopAudio } = useAudioPlayer();
  const {
    user: firebaseUser,
    isAuthReady,
    isSigningIn,
    authError,
    signInWithGoogle,
    logout: signOutFirebase,
    clearAuthError,
  } = useAuth();

  // মূল অ্যাপের স্টেটসমূহ (প্যারেন্ট-চাইল্ড রাউটিং ও ডেটা স্টেট)
  const [lang, setLang] = useState<AppLanguage>('bn');
  const [initialRoute] = useState<AppRouteState>(() => parseCurrentRoute());
  const [activePage, setActivePage] = useState<AppPageTab>(initialRoute.parentPage);
  const [activeSubRoute, setActiveSubRoute] = useState<CropFeatureRouteId | null>(
    initialRoute.subRoute
  );
  const [entryParent, setEntryParent] = useState<AppPageTab>(initialRoute.entryParent);
  const [weather, setWeather] = useState<WeatherCacheRecord | null>(null);
  const [isWeatherLoading, setIsWeatherLoading] = useState(true);
  const [tips, setTips] = useState<CropTip[]>([]);
  const [diagnoses, setDiagnoses] = useState<DiseaseDiagnosis[]>([]);
  const [pendingScans, setPendingScans] = useState<OfflinePendingScan[]>([]);
  const [dbStats, setDbStats] = useState<OfflineDbStats>({
    cropTipsCount: 0,
    diagnosesCount: 0,
    yieldPredictionsCount: 0,
    pendingScansCount: 0,
    pendingSyncCount: 0,
    audioCachedCount: 0,
    hasWeatherCache: false,
    lastSyncAt: null,
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);

  const [pushEnabled, setPushEnabled] = useState(false);
  const [notificationLogs, setNotificationLogs] = useState<PushNotificationItem[]>([]);
  const [activeToast, setActiveToast] = useState<PushNotificationItem | null>(null);
  const [visitorStats, setVisitorStats] = useState<VisitorStats | null>(null);
  const [isLiveVisitorsConnected, setIsLiveVisitorsConnected] = useState(false);
  const [isRefreshingVisitors, setIsRefreshingVisitors] = useState(false);
  const [autoSyncIntervalMinutes, setAutoSyncIntervalMinutes] = useState<AutoSyncIntervalMinutes>(30);
  const [lastAutoUpdateAt, setLastAutoUpdateAt] = useState<string | null>(null);
  const [isAutoRefreshing, setIsAutoRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [activeCropId, setActiveCropId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('krishi_mitra_active_crop_id') || CROP_CALENDAR_DATA[0].id;
    } catch {
      return CROP_CALENDAR_DATA[0].id;
    }
  });
  const [activeCropSowDate, setActiveCropSowDate] = useState<string>(() => {
    try {
      return window.localStorage.getItem('krishi_mitra_active_sow_date') || new Date().toISOString().slice(0, 10);
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  });
  const [cropViewMode, setCropViewMode] = useState<'directory' | 'crop-page'>('directory');
  const [completedStageKeys, setCompletedStageKeys] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem('krishi_mitra_completed_stages');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [completedDailyTasks, setCompletedDailyTasks] = useState<Record<string, boolean>>(() => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const raw = window.localStorage.getItem(`krishi_mitra_daily_tasks_${todayKey}`);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfileData>(() =>
    readStoredFarmerProfile('bn')
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    'idle'
  );
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [engagementState, setEngagementState] = useState<GamificationEngagementState>(() =>
    readGamificationEngagement()
  );

  const dispatchedAlertKeysRef = useRef<Set<string>>(new Set());
  const unlockedBadgesBaselineRef = useRef<Set<FarmerBadgeId> | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const visitRecordedRef = useRef(false);
  const sessionEventIdRef = useRef<string>(createVisitorEventId());
  const activeVisitorIdRef = useRef<string | null>(null);
  const autoRefreshInFlightRef = useRef(false);
  const initialCloudSyncedUidRef = useRef<string | null>(null);
  const visitorWsRef = useRef<WebSocket | null>(null);
  const visitorWsPingRef = useRef<number | null>(null);
  const visitorWsReconnectRef = useRef<number | null>(null);
  const visitorWsSupportedRef = useRef(false);
  const visitorWsAttemptRef = useRef(0);

  const t = TRANSLATIONS[lang];

  const refreshStats = useCallback(async () => {
    const stats = await getOfflineDbStats();
    setDbStats(stats);
  }, []);

  const showToastNotification = useCallback((item: PushNotificationItem) => {
    setActiveToast(item);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setActiveToast((curr) => (curr?.id === item.id ? null : curr));
    }, 7000);
  }, []);

  const handleSendPushAlert = useCallback(
    async (
      title: string,
      body: string,
      level: 'warning' | 'danger' | 'info' = 'info'
    ) => {
      const { osDelivered } = await dispatchWeatherPushNotification(title, body);
      const item: PushNotificationItem = {
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        body,
        level,
        deliveredViaOs: osDelivered,
        createdAt: new Date().toISOString(),
      };
      const nextLogs = await appendNotificationLog(item);
      setNotificationLogs(nextLogs);
      showToastNotification(item);
    },
    [showToastNotification]
  );

  const handleTogglePush = useCallback(
    async (enable: boolean): Promise<{ osGranted: boolean }> => {
      if (!enable) {
        setPushEnabled(false);
        await savePushEnabled(false);
        setActiveToast(null);
        return { osGranted: false };
      }

      let osGranted = false;
      if (typeof window !== 'undefined' && 'Notification' in window) {
        try {
          if (Notification.permission === 'granted') {
            osGranted = true;
          } else if (Notification.permission !== 'denied') {
            const perm = await Notification.requestPermission();
            osGranted = perm === 'granted';
          }
        } catch {
          osGranted = false;
        }
      }

      setPushEnabled(true);
      await savePushEnabled(true);

      const currentLang = lang;
      const topAlert = weather?.alerts[0];
      const title = topAlert
        ? topAlert.title[currentLang]
        : `${TRANSLATIONS[currentLang].brandName} · ${weather?.location.districtName ?? ''}`;
      const body = topAlert
        ? `${topAlert.message[currentLang]} ${topAlert.advice[currentLang]}`
        : weather
        ? `${weather.location.districtName}: ${weather.temperature}°C, ${describeWeatherCode(
            weather.weatherCode,
            currentLang
          )}`
        : TRANSLATIONS[currentLang].weather.pushInAppActive;

      await handleSendPushAlert(title, body, topAlert?.level ?? 'info');
      return { osGranted };
    },
    [handleSendPushAlert, lang, weather]
  );

  // অ্যাপ চালু হলে প্রথমে অফলাইন ডাটাবেজ ও লাইভ আবহাওয়া লোড হয়
  const loadInitialData = useCallback(async () => {
    await initializeOfflineDatabase();
    const [
      savedLang,
      savedPush,
      savedLogs,
      cachedVisitors,
      loadedTips,
      loadedDiagnoses,
      loadedPendingScans,
      cachedWeather,
      savedAutoInterval,
      savedLastAutoUpdate,
    ] = await Promise.all([
      getSavedLanguage(),
      getSavedPushEnabled(),
      getNotificationLogs(),
      getCachedVisitorStats(),
      getCropTips(),
      getDiagnoses(),
      getPendingScans(),
      getWeatherCache(),
      getAutoSyncIntervalMinutes(),
      getLastAutoUpdateAt(),
    ]);

    setLang(savedLang);
    setPushEnabled(savedPush);
    setNotificationLogs(savedLogs);
    if (cachedVisitors) {
      setVisitorStats(cachedVisitors);
    }
    setTips(loadedTips);
    setDiagnoses(loadedDiagnoses);
    setPendingScans(loadedPendingScans);
    setAutoSyncIntervalMinutes(savedAutoInterval);
    if (savedLastAutoUpdate) {
      setLastAutoUpdateAt(savedLastAutoUpdate);
    }

    if (cachedWeather) {
      setWeather(cachedWeather);
      setIsWeatherLoading(false);
    }

    const defaultLoc: GeoLocationInfo = cachedWeather?.location ?? {
      lat: DISTRICT_PRESETS[0].lat,
      lon: DISTRICT_PRESETS[0].lon,
      districtName: DISTRICT_PRESETS[0].name[savedLang],
      regionName: DISTRICT_PRESETS[0].region[savedLang],
      source: 'manual',
      detectedMethod: 'manual',
      updatedAt: new Date().toISOString(),
    };

    const freshWeather = await fetchLiveWeather(defaultLoc);
    setWeather(freshWeather);
    setIsWeatherLoading(false);

    if (navigator.onLine) {
      const nowIso = new Date().toISOString();
      setLastAutoUpdateAt(nowIso);
      await saveLastAutoUpdateAt(nowIso);

      // রিলায়েবল ভিজিটর ও ভিউ ট্র্যাকিং (idempotent eventId + keepalive + ব্যর্থ হলে কিউ রিট্রাই)
      try {
        const visitorId = await getOrCreateVisitorId();
        activeVisitorIdRef.current = visitorId;
        const eventId = sessionEventIdRef.current;

        // পূর্বে ব্যর্থ/অফলাইন কোনো হিট কিউতে থাকলে আগে ফ্লাশ করা
        const queuedHits = readPendingVisitorHits();
        for (const pending of queuedHits) {
          if (pending.eventId === eventId) continue;
          try {
            const qRes = await fetch('/api/visitors/hit', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              keepalive: true,
              body: JSON.stringify({
                visitorId: pending.visitorId,
                countVisit: true,
                eventId: pending.eventId,
              }),
            });
            if (qRes.ok) {
              removePendingVisitorHit(pending.eventId);
            }
          } catch {
            break;
          }
        }

        const countThisVisit = !visitRecordedRef.current;
        const visRes = await fetch('/api/visitors/hit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            visitorId,
            countVisit: countThisVisit,
            eventId,
          }),
        });

        if (visRes.ok) {
          visitRecordedRef.current = true;
          removePendingVisitorHit(eventId);
          const vData = (await visRes.json()) as VisitorStats & { wsSupported?: boolean };
          setVisitorStats(vData);
          await saveCachedVisitorStats(vData);
          visitorWsSupportedRef.current = vData.wsSupported === true;
          if (vData.wsSupported === true) {
            window.dispatchEvent(new CustomEvent('krishi-visitors-ready', { detail: { visitorId } }));
          }
        } else {
          if (countThisVisit) {
            enqueuePendingVisitorHit(visitorId, eventId);
          }
          const localStats = getOrUpdateLocalVisitorStats(false);
          setVisitorStats(localStats);
          await saveCachedVisitorStats(localStats);
        }
      } catch {
        const visitorId = activeVisitorIdRef.current || (await getOrCreateVisitorId());
        activeVisitorIdRef.current = visitorId;
        if (!visitRecordedRef.current) {
          enqueuePendingVisitorHit(visitorId, sessionEventIdRef.current);
        }
        const localStats = getOrUpdateLocalVisitorStats(false);
        setVisitorStats(localStats);
      }
    } else {
      const visitorId = await getOrCreateVisitorId();
      activeVisitorIdRef.current = visitorId;
      if (!visitRecordedRef.current) {
        enqueuePendingVisitorHit(visitorId, sessionEventIdRef.current);
        visitRecordedRef.current = true;
      }
      const localStats = getOrUpdateLocalVisitorStats(true);
      setVisitorStats(localStats);
    }

    await refreshStats();
  }, [refreshStats]);

  useEffect(() => {
    loadInitialData();
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [loadInitialData]);

  // পেজ দ্রুত বন্ধ বা ট্যাব পরিবর্তনের সময় অসমাপ্ত ভিজিট হিট sendBeacon দিয়ে নিরাপদে পাঠানো
  useEffect(() => {
    const flushViaBeaconOnHide = () => {
      if (visitRecordedRef.current || !navigator.onLine) return;
      const visitorId = activeVisitorIdRef.current;
      if (!visitorId) return;
      const payload = JSON.stringify({
        visitorId,
        countVisit: true,
        eventId: sessionEventIdRef.current,
      });
      try {
        if (typeof navigator.sendBeacon === 'function') {
          const sent = navigator.sendBeacon(
            '/api/visitors/hit',
            new Blob([payload], { type: 'application/json' })
          );
          if (sent) {
            visitRecordedRef.current = true;
            removePendingVisitorHit(sessionEventIdRef.current);
            return;
          }
        }
        enqueuePendingVisitorHit(visitorId, sessionEventIdRef.current);
      } catch {
        enqueuePendingVisitorHit(visitorId, sessionEventIdRef.current);
      }
    };

    window.addEventListener('pagehide', flushViaBeaconOnHide);
    return () => window.removeEventListener('pagehide', flushViaBeaconOnHide);
  }, []);

  const refreshVisitorStats = useCallback(async () => {
    if (!navigator.onLine) {
      const localStats = getOrUpdateLocalVisitorStats(false);
      setVisitorStats(localStats);
      return;
    }
    setIsRefreshingVisitors(true);
    try {
      const visitorId = await getOrCreateVisitorId();
      activeVisitorIdRef.current = visitorId;

      // কিউতে থাকা অফলাইন বা ব্যর্থ ভিজিটগুলো আগে সার্ভারে ফ্লাশ করা
      const queuedHits = readPendingVisitorHits();
      for (const pending of queuedHits) {
        try {
          const qRes = await fetch('/api/visitors/hit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            keepalive: true,
            body: JSON.stringify({
              visitorId: pending.visitorId,
              countVisit: true,
              eventId: pending.eventId,
            }),
          });
          if (qRes.ok) {
            removePendingVisitorHit(pending.eventId);
            if (pending.eventId === sessionEventIdRef.current) {
              visitRecordedRef.current = true;
            }
          }
        } catch {
          break;
        }
      }

      const countThisVisit = !visitRecordedRef.current;
      const res = await fetch('/api/visitors/hit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          visitorId,
          countVisit: countThisVisit,
          eventId: sessionEventIdRef.current,
        }),
      });
      if (res.ok) {
        visitRecordedRef.current = true;
        removePendingVisitorHit(sessionEventIdRef.current);
        const vData = (await res.json()) as VisitorStats;
        setVisitorStats(vData);
        await saveCachedVisitorStats(vData);
      } else {
        const localStats = getOrUpdateLocalVisitorStats(false);
        setVisitorStats(localStats);
        await saveCachedVisitorStats(localStats);
      }
    } catch {
      const localStats = getOrUpdateLocalVisitorStats(false);
      setVisitorStats(localStats);
    } finally {
      setIsRefreshingVisitors(false);
    }
  }, []);

  useEffect(() => {
    if (!isOnline || typeof window === 'undefined' || window.location.protocol === 'file:') {
      setIsLiveVisitorsConnected(false);
      return;
    }

    let disposed = false;

    const cleanupSocket = () => {
      if (visitorWsPingRef.current) {
        window.clearInterval(visitorWsPingRef.current);
        visitorWsPingRef.current = null;
      }
      if (visitorWsReconnectRef.current) {
        window.clearTimeout(visitorWsReconnectRef.current);
        visitorWsReconnectRef.current = null;
      }
      if (visitorWsRef.current) {
        visitorWsRef.current.onopen = null;
        visitorWsRef.current.onmessage = null;
        visitorWsRef.current.onerror = null;
        visitorWsRef.current.onclose = null;
        visitorWsRef.current.close();
        visitorWsRef.current = null;
      }
    };

    const connectWs = async () => {
      if (disposed || !visitorWsSupportedRef.current) return;
      if (visitorWsRef.current && visitorWsRef.current.readyState === WebSocket.OPEN) return;

      const visitorId = await getOrCreateVisitorId();
      if (disposed) return;

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProtocol}//${window.location.host}/ws/visitors?visitorId=${encodeURIComponent(
        visitorId
      )}`;

      try {
        const socket = new WebSocket(wsUrl);
        visitorWsRef.current = socket;

        socket.onopen = () => {
          if (disposed) {
            socket.close();
            return;
          }
          visitorWsAttemptRef.current = 0;
          setIsLiveVisitorsConnected(true);
          if (visitorWsPingRef.current) {
            window.clearInterval(visitorWsPingRef.current);
          }
          visitorWsPingRef.current = window.setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ type: 'ping' }));
            }
          }, 25000);
        };

        socket.onmessage = (event) => {
          try {
            const parsed = JSON.parse(String(event.data));
            if (parsed?.type === 'visitors:update' && parsed.stats) {
              const incoming = parsed.stats as VisitorStats;
              setVisitorStats(incoming);
              saveCachedVisitorStats(incoming).catch(() => {});
            }
          } catch {
            // Ignore non-JSON frame
          }
        };

        socket.onerror = () => {
          setIsLiveVisitorsConnected(false);
        };

        socket.onclose = () => {
          setIsLiveVisitorsConnected(false);
          if (visitorWsPingRef.current) {
            window.clearInterval(visitorWsPingRef.current);
            visitorWsPingRef.current = null;
          }
          if (!disposed && navigator.onLine && visitorWsAttemptRef.current < 5) {
            const delay = Math.min(30000, 3000 * Math.pow(2, visitorWsAttemptRef.current));
            visitorWsAttemptRef.current += 1;
            visitorWsReconnectRef.current = window.setTimeout(() => {
              connectWs();
            }, delay);
          }
        };
      } catch {
        setIsLiveVisitorsConnected(false);
      }
    };

    const handleReady = () => {
      connectWs();
    };
    window.addEventListener('krishi-visitors-ready', handleReady);
    if (visitorWsSupportedRef.current) {
      connectWs();
    }

    const fallbackInterval = window.setInterval(() => {
      if (!visitorWsRef.current || visitorWsRef.current.readyState !== WebSocket.OPEN) {
        refreshVisitorStats();
      }
    }, 30000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (visitorWsRef.current?.readyState === WebSocket.OPEN) {
          visitorWsRef.current.send(JSON.stringify({ type: 'ping' }));
        } else {
          refreshVisitorStats();
          if (visitorWsSupportedRef.current) {
            connectWs();
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      window.removeEventListener('krishi-visitors-ready', handleReady);
      window.clearInterval(fallbackInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      cleanupSocket();
      setIsLiveVisitorsConnected(false);
    };
  }, [isOnline, refreshVisitorStats]);

  useEffect(() => {
    if (!pushEnabled || !weather || weather.alerts.length === 0) return;
    const criticalAlert =
      weather.alerts.find((a) => a.level === 'danger') ||
      weather.alerts.find((a) => a.level === 'warning');
    if (!criticalAlert) return;

    const alertKey = `${weather.location.districtName}:${criticalAlert.id}`;
    if (dispatchedAlertKeysRef.current.has(alertKey)) return;
    dispatchedAlertKeysRef.current.add(alertKey);

    handleSendPushAlert(
      `${criticalAlert.title[lang]} · ${weather.location.districtName}`,
      `${criticalAlert.message[lang]} ${criticalAlert.advice[lang]}`,
      criticalAlert.level
    );
  }, [pushEnabled, weather, lang, handleSendPushAlert]);

  const reloadAllFromIndexedDb = useCallback(async () => {
    const [loadedTips, loadedDiagnoses, loadedPendingScans, cachedWeather] =
      await Promise.all([
        getCropTips(),
        getDiagnoses(),
        getPendingScans(),
        getWeatherCache(),
      ]);
    setTips(loadedTips);
    setDiagnoses(loadedDiagnoses);
    setPendingScans(loadedPendingScans);
    if (cachedWeather) {
      setWeather(cachedWeather);
    } else if (weather) {
      setWeather({ ...weather });
    }
    await refreshStats();
  }, [refreshStats, weather]);

  const handleSyncAll = useCallback(
    async (processScans = false) => {
      if (!isOnline) return;
      setIsSyncing(true);
      try {
        const result = await runFullOfflineSync({ processScans, weather });
        setDiagnoses(result.diagnoses);
        setPendingScans(result.pendingScans);
        await refreshStats();
      } finally {
        setIsSyncing(false);
      }
    },
    [isOnline, refreshStats, weather]
  );

  // লাইভ সময়সূচি ও কাউন্টডাউন প্রতি ৩০ সেকেন্ডে আপডেট হবে
  useEffect(() => {
    const ticker = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => window.clearInterval(ticker);
  }, []);

  const runScheduledAutoSync = useCallback(async () => {
    if (!navigator.onLine || autoRefreshInFlightRef.current) return;
    autoRefreshInFlightRef.current = true;
    setIsAutoRefreshing(true);

    try {
      const targetLoc: GeoLocationInfo = weather?.location ?? {
        lat: DISTRICT_PRESETS[0].lat,
        lon: DISTRICT_PRESETS[0].lon,
        districtName: DISTRICT_PRESETS[0].name[lang],
        regionName: DISTRICT_PRESETS[0].region[lang],
        source: 'manual',
        detectedMethod: 'manual',
        updatedAt: new Date().toISOString(),
      };

      const [freshWeather] = await Promise.all([
        fetchLiveWeather(targetLoc),
        refreshVisitorStats(),
      ]);
      setWeather(freshWeather);

      try {
        const syncResult = await runFullOfflineSync({ processScans: false, weather: freshWeather });
        setDiagnoses(syncResult.diagnoses);
        setPendingScans(syncResult.pendingScans);
      } catch {
        // ব্যাকগ্রাউন্ড সিঙ্ক ত্রুটি হলে পরবর্তী সাইকেলে আবার চেষ্টা করবে
      }

      const doneIso = new Date().toISOString();
      setLastAutoUpdateAt(doneIso);
      setNowMs(Date.now());
      await saveLastAutoUpdateAt(doneIso);
      await refreshStats();
    } finally {
      autoRefreshInFlightRef.current = false;
      setIsAutoRefreshing(false);
    }
  }, [lang, refreshStats, refreshVisitorStats, weather]);

  const handleChangeAutoSyncInterval = useCallback(async (minutes: AutoSyncIntervalMinutes) => {
    setAutoSyncIntervalMinutes(minutes);
    await saveAutoSyncIntervalMinutes(minutes);
  }, []);

  const lastAutoUpdateMs = lastAutoUpdateAt ? new Date(lastAutoUpdateAt).getTime() : nowMs;
  const nextAutoUpdateMs = lastAutoUpdateMs + autoSyncIntervalMinutes * 60 * 1000;

  useEffect(() => {
    if (!isOnline || isWeatherLoading || !lastAutoUpdateAt) return;
    if (nowMs >= nextAutoUpdateMs) {
      runScheduledAutoSync();
    }
  }, [isOnline, isWeatherLoading, lastAutoUpdateAt, nextAutoUpdateMs, nowMs, runScheduledAutoSync]);

  useEffect(() => {
    const checkStaleAndRefresh = () => {
      if (!navigator.onLine || document.visibilityState === 'hidden') return;
      setNowMs(Date.now());
      const baseline = lastAutoUpdateAt ? new Date(lastAutoUpdateAt).getTime() : 0;
      if (baseline && Date.now() - baseline >= autoSyncIntervalMinutes * 60 * 1000) {
        runScheduledAutoSync();
      }
    };
    window.addEventListener('online', checkStaleAndRefresh);
    document.addEventListener('visibilitychange', checkStaleAndRefresh);
    return () => {
      window.removeEventListener('online', checkStaleAndRefresh);
      document.removeEventListener('visibilitychange', checkStaleAndRefresh);
    };
  }, [autoSyncIntervalMinutes, lastAutoUpdateAt, runScheduledAutoSync]);

  const pushProfileSnapshotToCloud = useCallback(
    async (overrides?: {
      profile?: FarmerProfileData;
      activeCropId?: string;
      activeCropSowDate?: string;
      language?: AppLanguage;
      bookmarkedTipIds?: string[];
      completedStageKeys?: Record<string, boolean>;
    }) => {
      if (!firebaseUser || !firebaseUser.emailVerified || !navigator.onLine) return;
      setCloudSyncStatus('syncing');
      setCloudError(null);
      try {
        await upsertCloudUserProfile(firebaseUser, {
          profile: overrides?.profile ?? farmerProfile,
          activeCropId: overrides?.activeCropId ?? activeCropId,
          activeCropSowDate: overrides?.activeCropSowDate ?? activeCropSowDate,
          language: overrides?.language ?? lang,
          bookmarkedTipIds:
            overrides?.bookmarkedTipIds ??
            tips.filter((item) => item.bookmarked).map((item) => item.id),
          completedStageKeys: overrides?.completedStageKeys ?? completedStageKeys,
        });
        setCloudSyncStatus('synced');
        setLastCloudSyncAt(new Date().toISOString());
      } catch (err) {
        setCloudSyncStatus('error');
        setCloudError(formatCloudSyncError(err, lang));
      }
    },
    [
      activeCropId,
      activeCropSowDate,
      completedStageKeys,
      farmerProfile,
      firebaseUser,
      lang,
      tips,
    ]
  );

  // Firebase Auth লগইন থাকলে ক্লাউড ডাটাবেজের সাথে প্রোফাইল ও রোগ স্ক্যান রিয়েল-টাইম সিঙ্ক হবে
  useEffect(() => {
    if (!isAuthReady) return;
    if (!firebaseUser) {
      initialCloudSyncedUidRef.current = null;
      setCloudSyncStatus('idle');
      setCloudError(null);
      return;
    }
    if (!firebaseUser.emailVerified || !isOnline) return;

    const uid = firebaseUser.uid;
    let disposed = false;

    const unsubProfile = subscribeToUserProfile(
      uid,
      async (cloudProfile) => {
        if (disposed) return;

        if (!cloudProfile) {
          // প্রথমবার গুগল লগইন করলে ফোনের অফলাইন ডেটা ক্লাউডে ব্যাকআপ নেওয়া হবে
          if (initialCloudSyncedUidRef.current !== uid) {
            initialCloudSyncedUidRef.current = uid;
            setCloudSyncStatus('syncing');
            try {
              const [localDiags, localYields, localTips] = await Promise.all([
                getDiagnoses(),
                getYieldPredictions(),
                getCropTips(),
              ]);
              await syncAllLocalToCloud({
                user: firebaseUser,
                profileInput: {
                  profile: farmerProfile,
                  activeCropId,
                  activeCropSowDate,
                  language: lang,
                  bookmarkedTipIds: localTips
                    .filter((item) => item.bookmarked)
                    .map((item) => item.id),
                  completedStageKeys,
                },
                diagnoses: localDiags,
                yieldPredictions: localYields,
              });
              if (!disposed) {
                setCloudSyncStatus('synced');
                setLastCloudSyncAt(new Date().toISOString());
                setCloudError(null);
              }
            } catch (err) {
              if (!disposed) {
                setCloudSyncStatus('error');
                setCloudError(formatCloudSyncError(err, lang));
              }
            }
          }
          return;
        }

        // ক্লাউড থেকে আসা প্রোফাইল ও ফসল ডেটা লোকাল স্টেটে নিরাপদে সমন্বয় করা
        const mergedProfile: FarmerProfileData = {
          farmerName: cloudProfile.farmerName || farmerProfile.farmerName,
          phone: cloudProfile.phone || farmerProfile.phone,
          villageOrUnion: cloudProfile.villageOrUnion || farmerProfile.villageOrUnion,
          farmArea: cloudProfile.farmArea || farmerProfile.farmArea,
          farmUnit: cloudProfile.farmUnit || farmerProfile.farmUnit,
        };
        setFarmerProfile(mergedProfile);
        writeStoredFarmerProfile(mergedProfile);

        if (cloudProfile.activeCropId) {
          setActiveCropId(cloudProfile.activeCropId);
          try {
            window.localStorage.setItem('krishi_mitra_active_crop_id', cloudProfile.activeCropId);
          } catch {
            // Ignore
          }
        }
        if (cloudProfile.activeCropSowDate) {
          setActiveCropSowDate(cloudProfile.activeCropSowDate);
          try {
            window.localStorage.setItem(
              'krishi_mitra_active_sow_date',
              cloudProfile.activeCropSowDate
            );
          } catch {
            // Ignore
          }
        }

        if (cloudProfile.completedStageKeys.length > 0) {
          setCompletedStageKeys((prev) => {
            const next = { ...prev };
            let changed = false;
            for (const key of cloudProfile.completedStageKeys) {
              if (!next[key]) {
                next[key] = true;
                changed = true;
              }
            }
            if (changed) {
              try {
                window.localStorage.setItem('krishi_mitra_completed_stages', JSON.stringify(next));
              } catch {
                // Ignore
              }
              return next;
            }
            return prev;
          });
        }

        if (cloudProfile.bookmarkedTipIds.length > 0) {
          const cloudBookmarks = new Set(cloudProfile.bookmarkedTipIds);
          getCropTips()
            .then(async (currentTips) => {
              const needsMerge = currentTips.some(
                (tip) => cloudBookmarks.has(tip.id) && !tip.bookmarked
              );
              if (needsMerge) {
                const updatedTips = await setCropTipsBulk(
                  currentTips.map((tip) =>
                    cloudBookmarks.has(tip.id) ? { ...tip, bookmarked: true } : tip
                  )
                );
                if (!disposed) {
                  setTips(updatedTips);
                }
              }
            })
            .catch(() => {});
        }

        if (initialCloudSyncedUidRef.current !== uid) {
          initialCloudSyncedUidRef.current = uid;
          Promise.all([getDiagnoses(), getYieldPredictions()])
            .then(([localDiags, localYields]) =>
              syncAllLocalToCloud({
                user: firebaseUser,
                profileInput: {
                  profile: mergedProfile,
                  activeCropId: cloudProfile.activeCropId || activeCropId,
                  activeCropSowDate: cloudProfile.activeCropSowDate || activeCropSowDate,
                  language: lang,
                  bookmarkedTipIds: Array.from(
                    new Set([
                      ...cloudProfile.bookmarkedTipIds,
                      ...tips.filter((item) => item.bookmarked).map((item) => item.id),
                    ])
                  ),
                  completedStageKeys,
                },
                diagnoses: localDiags,
                yieldPredictions: localYields,
              })
            )
            .catch(() => {});
        }

        if (!disposed) {
          setCloudSyncStatus('synced');
          setLastCloudSyncAt(cloudProfile.updatedAtIso || new Date().toISOString());
          setCloudError(null);
        }
      },
      (err) => {
        if (!disposed) {
          setCloudSyncStatus('error');
          setCloudError(formatCloudSyncError(err, lang));
        }
      }
    );

    const unsubDiagnoses = subscribeToUserDiagnoses(
      uid,
      (cloudDiags) => {
        if (disposed || cloudDiags.length === 0) return;
        mergeCloudDiagnoses(cloudDiags)
          .then((merged) => {
            if (!disposed) {
              setDiagnoses(merged);
              refreshStats();
            }
          })
          .catch(() => {});
      },
      (err) => {
        if (!disposed) {
          setCloudError(formatCloudSyncError(err, lang));
        }
      }
    );

    return () => {
      disposed = true;
      unsubProfile();
      unsubDiagnoses();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthReady, firebaseUser?.uid, firebaseUser?.emailVerified, isOnline]);

  const handleGoogleLogin = useCallback(async () => {
    setCloudError(null);
    const loggedUser = await signInWithGoogle(lang);
    if (loggedUser && !farmerProfile.farmerName.trim()) {
      const nextProf: FarmerProfileData = {
        ...farmerProfile,
        farmerName: loggedUser.displayName?.trim() || farmerProfile.farmerName,
      };
      setFarmerProfile(nextProf);
      writeStoredFarmerProfile(nextProf);
    }
  }, [farmerProfile, lang, signInWithGoogle]);

  const handleGoogleLogout = useCallback(async () => {
    clearAuthError();
    setCloudError(null);
    await signOutFirebase();
    setCloudSyncStatus('idle');
    setLastCloudSyncAt(null);
  }, [clearAuthError, signOutFirebase]);

  const handleCloudSyncNow = useCallback(async () => {
    if (!firebaseUser || !firebaseUser.emailVerified || !navigator.onLine) return;
    setCloudSyncStatus('syncing');
    setCloudError(null);
    try {
      const [localDiags, localYields, localTips] = await Promise.all([
        getDiagnoses(),
        getYieldPredictions(),
        getCropTips(),
      ]);
      await syncAllLocalToCloud({
        user: firebaseUser,
        profileInput: {
          profile: farmerProfile,
          activeCropId,
          activeCropSowDate,
          language: lang,
          bookmarkedTipIds: localTips
            .filter((item) => item.bookmarked)
            .map((item) => item.id),
          completedStageKeys,
        },
        diagnoses: localDiags,
        yieldPredictions: localYields,
      });
      setCloudSyncStatus('synced');
      setLastCloudSyncAt(new Date().toISOString());
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudError(formatCloudSyncError(err, lang));
    }
  }, [
    activeCropId,
    activeCropSowDate,
    completedStageKeys,
    farmerProfile,
    firebaseUser,
    lang,
  ]);

  const handleSaveFarmerProfile = useCallback(
    async (next: FarmerProfileData) => {
      setFarmerProfile(next);
      writeStoredFarmerProfile(next);
      await pushProfileSnapshotToCloud({ profile: next });
    },
    [pushProfileSnapshotToCloud]
  );

  const handleLanguageChange = async (newLang: AppLanguage) => {
    setLang(newLang);
    await saveLanguagePreference(newLang);
    document.documentElement.lang = newLang;
    pushProfileSnapshotToCloud({ language: newLang }).catch(() => {});
  };

  // ব্রাউজার হিস্ট্রি ও প্যারেন্ট-চাইল্ড রাউট সিঙ্ক (Back/Forward এবং ডিপ-লিঙ্ক সাপোর্ট)
  useEffect(() => {
    const initialState: AppRouteState = {
      parentPage: activePage,
      subRoute: activeSubRoute,
      entryParent,
    };
    syncBrowserHistory(initialState, 'replace');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    updateDocumentRouteTitle(lang, t.brandName, {
      parentPage: activePage,
      subRoute: activeSubRoute,
      entryParent,
    });
  }, [lang, t.brandName, activePage, activeSubRoute, entryParent]);

  useEffect(() => {
    const handlePopOrHash = () => {
      const parsed = parseCurrentRoute();
      setActivePage(parsed.parentPage);
      setActiveSubRoute(parsed.subRoute);
      setEntryParent(parsed.entryParent);
    };
    window.addEventListener('popstate', handlePopOrHash);
    window.addEventListener('hashchange', handlePopOrHash);
    return () => {
      window.removeEventListener('popstate', handlePopOrHash);
      window.removeEventListener('hashchange', handlePopOrHash);
    };
  }, []);

  const applyRouteState = useCallback(
    (nextState: AppRouteState, historyMode: 'push' | 'replace' = 'push', scrollTargetId?: string) => {
      setActivePage(nextState.parentPage);
      setActiveSubRoute(nextState.subRoute);
      setEntryParent(nextState.entryParent);
      syncBrowserHistory(nextState, historyMode);
      if (!scrollTargetId) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      window.setTimeout(() => {
        document
          .getElementById(scrollTargetId)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    },
    []
  );

  const handleOpenSubRoute = useCallback(
    (routeId: CropFeatureRouteId, fromParent?: AppPageTab) => {
      const resolvedParent = fromParent ?? (activeSubRoute ? entryParent : activePage);
      applyRouteState(
        {
          parentPage: 'crops',
          subRoute: routeId,
          entryParent: resolvedParent,
        },
        'push'
      );
    },
    [activePage, activeSubRoute, applyRouteState, entryParent]
  );

  const handleBackFromSubRoute = useCallback(() => {
    const fallbackParent: AppPageTab =
      entryParent === 'profile' || entryParent === 'crops' ? entryParent : 'home';
    applyRouteState(
      {
        parentPage: fallbackParent,
        subRoute: null,
        entryParent: fallbackParent,
      },
      'push'
    );
  }, [applyRouteState, entryParent]);

  const scrollToElementOnPage = useCallback(
    (page: AppPageTab, elementId?: string) => {
      const sectionToSubRoute: Record<string, CropFeatureRouteId> = {
        tips: 'cultivation-tips',
        calendar: 'crop-calendar',
        scanner: 'disease-scanner',
        'yield-radar': 'yield-pest-radar',
        'agro-service': 'field-assistant',
      };

      if (page === 'crops' && elementId && sectionToSubRoute[elementId]) {
        handleOpenSubRoute(sectionToSubRoute[elementId]);
        return;
      }

      applyRouteState(
        {
          parentPage: page,
          subRoute: null,
          entryParent: page,
        },
        'push',
        elementId
      );
    },
    [applyRouteState, handleOpenSubRoute]
  );

  const handleSelectPage = useCallback(
    (page: AppPageTab) => {
      applyRouteState(
        {
          parentPage: page,
          subRoute: null,
          entryParent: page,
        },
        'push'
      );
    },
    [applyRouteState]
  );

  // মেনু বা বাটনে ক্লিক করলে সংশ্লিষ্ট প্যারেন্ট বা চাইল্ড সাব-পেজ রাউটে নিয়ে যাবে
  const handleNavigate = useCallback(
    (section: NavSection) => {
      if (section === 'home') {
        handleSelectPage('home');
        return;
      }
      if (section === 'weather') {
        scrollToElementOnPage('home', 'weather');
        return;
      }
      if (section === 'tips') {
        handleOpenSubRoute('cultivation-tips');
        return;
      }
      if (section === 'calendar') {
        setCropViewMode('directory');
        handleOpenSubRoute('crop-calendar');
        return;
      }
      if (section === 'scanner') {
        handleOpenSubRoute('disease-scanner');
        return;
      }
      if (section === 'yield-radar') {
        handleOpenSubRoute('yield-pest-radar');
      }
    },
    [handleOpenSubRoute, handleSelectPage, scrollToElementOnPage]
  );

  const handleSelectActiveCrop = useCallback(
    (id: string) => {
      setActiveCropId(id);
      try {
        window.localStorage.setItem('krishi_mitra_active_crop_id', id);
      } catch {
        // Ignore storage error
      }
      pushProfileSnapshotToCloud({ activeCropId: id }).catch(() => {});
    },
    [pushProfileSnapshotToCloud]
  );

  const handleChangeActiveSowDate = useCallback(
    (dateStr: string) => {
      setActiveCropSowDate(dateStr);
      try {
        window.localStorage.setItem('krishi_mitra_active_sow_date', dateStr);
      } catch {
        // Ignore storage error
      }
      pushProfileSnapshotToCloud({ activeCropSowDate: dateStr }).catch(() => {});
    },
    [pushProfileSnapshotToCloud]
  );

  const handleToggleStageComplete = useCallback(
    (cropId: string, dayOffset: number) => {
      setCompletedStageKeys((prev) => {
        const key = `${cropId}:${dayOffset}`;
        const next = { ...prev, [key]: !prev[key] };
        try {
          window.localStorage.setItem('krishi_mitra_completed_stages', JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        pushProfileSnapshotToCloud({ completedStageKeys: next }).catch(() => {});
        return next;
      });
    },
    [pushProfileSnapshotToCloud]
  );

  const handleToggleDailyTask = useCallback((taskIdx: number) => {
    setCompletedDailyTasks((prev) => {
      const key = String(taskIdx);
      const next = { ...prev, [key]: !prev[key] };
      const doneCount = Object.values(next).filter(Boolean).length;
      try {
        const todayKey = new Date().toISOString().slice(0, 10);
        window.localStorage.setItem(`krishi_mitra_daily_tasks_${todayKey}`, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      const nextEng = syncTodayDailyTaskEngagementCount(doneCount);
      setEngagementState(nextEng);
      return next;
    });
  }, []);

  const handleOpenCropDedicatedPage = useCallback(
    (cropId?: string) => {
      if (cropId) {
        handleSelectActiveCrop(cropId);
      }
      setCropViewMode('crop-page');
      handleOpenSubRoute('crop-calendar');
    },
    [handleOpenSubRoute, handleSelectActiveCrop]
  );

  const handleUpdateLocation = async (loc: GeoLocationInfo) => {
    setIsWeatherLoading(true);
    const updatedWeather = await fetchLiveWeather(loc);
    setWeather(updatedWeather);
    setIsWeatherLoading(false);
    await refreshStats();
  };

  const handleToggleBookmark = async (tipId: string) => {
    const next = await toggleCropTipBookmark(tipId);
    setTips(next);
    pushProfileSnapshotToCloud({
      bookmarkedTipIds: next.filter((item) => item.bookmarked).map((item) => item.id),
    }).catch(() => {});
  };

  const handleHeroBriefingAudio = () => {
    const city = weather?.location.districtName ?? DISTRICT_PRESETS[0].name[lang];
    const hasTemp = typeof weather?.temperature === 'number';
    const hasHumidity = typeof weather?.humidity === 'number';
    const hasAqi = typeof weather?.aqi === 'number';
    const firstAlert = weather?.alerts[0]?.advice[lang] ?? t.weather.noAlerts;

    const weatherPart =
      lang === 'bn'
        ? hasTemp && hasHumidity
          ? `${city} এলাকার তাপমাত্রা ${weather.temperature} ডিগ্রি সেলসিয়াস, আর্দ্রতা ${weather.humidity} শতাংশ${
              hasAqi ? ` এবং বাতাসের মান ${weather.aqi}` : ''
            }।`
          : `${city} এলাকার আবহাওয়া তথ্য লোড হচ্ছে।`
        : lang === 'hi'
        ? hasTemp && hasHumidity
          ? `${city} में तापमान ${weather.temperature} डिग्री सेल्सियस, नमी ${weather.humidity} प्रतिशत${
              hasAqi ? ` और वायु गुणवत्ता ${weather.aqi}` : ''
            } है।`
          : `${city} का मौसम लोड हो रहा है।`
        : hasTemp && hasHumidity
        ? `In ${city}, temperature is ${weather.temperature} degrees Celsius, humidity ${weather.humidity} percent${
            hasAqi ? `, and Air Quality Index ${weather.aqi}` : ''
          }.`
        : `Loading weather briefing for ${city}.`;

    const briefing =
      lang === 'bn'
        ? `আসসালামু আলাইকুম, কৃষি মিত্রে স্বাগতম। ${weatherPart} ${firstAlert}`
        : lang === 'hi'
        ? `अस्सलामु अलैकुम, कृषि मित्र में आपका स्वागत है। ${weatherPart} ${firstAlert}`
        : `Assalamu Alaikum, welcome to Krishi Mitra. ${weatherPart} ${firstAlert}`;

    playTrack({
      id: `hero-briefing-${lang}`,
      title: `${t.brandName} · ${city}`,
      subtitle: t.heroSecondaryCta,
      text: briefing,
      language: lang,
    });
  };

  const hasAudioBar = Boolean(currentTrack);
  const nowDateObj = new Date(nowMs);
  const currentTimeAdvisory = getTimeSlotFieldAdvisory(nowDateObj.getHours(), weather);
  const activeCropItem =
    CROP_CALENDAR_DATA.find((c) => c.id === activeCropId) ?? CROP_CALENDAR_DATA[0];
  const sowParts = activeCropSowDate.split('-').map(Number);
  const sowMid =
    sowParts.length === 3 && sowParts.every((n) => Number.isFinite(n))
      ? new Date(sowParts[0], sowParts[1] - 1, sowParts[2])
      : new Date();
  const todayMid = new Date(
    nowDateObj.getFullYear(),
    nowDateObj.getMonth(),
    nowDateObj.getDate()
  );
  const activeCropElapsedDays = Math.round(
    (todayMid.getTime() - sowMid.getTime()) / (1000 * 60 * 60 * 24)
  );
  const activeCropProgressPct = Math.max(
    4,
    Math.min(
      100,
      Math.round((Math.max(0, activeCropElapsedDays) / activeCropItem.durationDaysMax) * 100)
    )
  );
  const nextActiveMilestone =
    activeCropItem.milestones.find(
      (m) =>
        !completedStageKeys[`${activeCropItem.id}:${m.dayOffset}`] &&
        activeCropElapsedDays < m.dayOffset
    ) ?? activeCropItem.milestones[activeCropItem.milestones.length - 1];

  const bookmarkedTipsCount = useMemo(
    () => tips.filter((item) => item.bookmarked).length,
    [tips]
  );
  const completedStagesCount = useMemo(
    () => Object.values(completedStageKeys).filter(Boolean).length,
    [completedStageKeys]
  );

  const gamificationSnapshot = useMemo(
    () =>
      computeFarmerGamification({
        farmerProfile,
        isGoogleSignedIn: Boolean(firebaseUser),
        bookmarkedTipsCount,
        completedStagesCount,
        diagnosesCount: diagnoses.length,
        yieldPredictionsCount: dbStats.yieldPredictionsCount,
        engagement: engagementState,
      }),
    [
      farmerProfile,
      firebaseUser,
      bookmarkedTipsCount,
      completedStagesCount,
      diagnoses.length,
      dbStats.yieldPredictionsCount,
      engagementState,
    ]
  );

  // Sync audio & engagement counter updates triggered by any child Listen button
  useEffect(() => {
    const syncEng = () => setEngagementState(readGamificationEngagement());
    window.addEventListener('krishi-engagement-updated', syncEng);
    return () => window.removeEventListener('krishi-engagement-updated', syncEng);
  }, []);

  // Celebrate newly unlocked agricultural badges without interrupting on first boot
  useEffect(() => {
    const currentlyUnlocked = new Set<FarmerBadgeId>(
      gamificationSnapshot.badges.filter((b) => b.unlocked).map((b) => b.id)
    );
    if (unlockedBadgesBaselineRef.current === null) {
      unlockedBadgesBaselineRef.current = currentlyUnlocked;
      return;
    }
    const newlyUnlocked = gamificationSnapshot.badges.find(
      (b) => b.unlocked && !unlockedBadgesBaselineRef.current?.has(b.id)
    );
    unlockedBadgesBaselineRef.current = currentlyUnlocked;
    if (newlyUnlocked) {
      showToastNotification({
        id: `badge_${newlyUnlocked.id}_${Date.now()}`,
        title:
          lang === 'bn'
            ? `নতুন ব্যাজ অর্জিত: ${newlyUnlocked.title.bn} (+${newlyUnlocked.pointsBonus} পয়েন্ট)`
            : lang === 'hi'
            ? `नया बैज अनलॉक: ${newlyUnlocked.title.hi} (+${newlyUnlocked.pointsBonus} अंक)`
            : `New Badge Unlocked: ${newlyUnlocked.title.en} (+${newlyUnlocked.pointsBonus} pts)`,
        body: newlyUnlocked.description[lang],
        level: 'info',
        deliveredViaOs: false,
        createdAt: new Date().toISOString(),
      });
    }
  }, [gamificationSnapshot.badges, lang, showToastNotification]);

  const handleListenTodayTasks = useCallback(() => {
    const tasksText = currentTimeAdvisory.tasks[lang].join(' ');
    const fullText =
      lang === 'bn'
        ? `${currentTimeAdvisory.timeRangeLabel.bn}। ${currentTimeAdvisory.spraySafety.headline.bn}। ${currentTimeAdvisory.spraySafety.reason.bn} আজকের কাজ: ${tasksText}`
        : lang === 'hi'
        ? `${currentTimeAdvisory.timeRangeLabel.hi}। ${currentTimeAdvisory.spraySafety.headline.hi}। ${currentTimeAdvisory.spraySafety.reason.hi} आज के काम: ${tasksText}`
        : `${currentTimeAdvisory.timeRangeLabel.en}. ${currentTimeAdvisory.spraySafety.headline.en}. ${currentTimeAdvisory.spraySafety.reason.en} Field tasks: ${tasksText}`;

    playTrack({
      id: `today-tasks-${currentTimeAdvisory.slotId}-${lang}`,
      title:
        lang === 'bn'
          ? 'আজকের করণীয় কাজ ও স্প্রে গাইড'
          : lang === 'hi'
          ? 'आज के कार्य व स्प्रे गाइड'
          : 'Today’s Tasks & Spray Guide',
      subtitle: currentTimeAdvisory.timeRangeLabel[lang],
      text: fullText,
      language: lang,
    });
  }, [currentTimeAdvisory, lang, playTrack]);

  const handleListenActiveCrop = useCallback(() => {
    const days = Math.max(0, activeCropElapsedDays);
    const fullText =
      lang === 'bn'
        ? `আপনার প্রধান ফসল হলো ${activeCropItem.cropName.bn}। রোপণের পর ${days} দিন অতিবাহিত হয়েছে। পরবর্তী ধাপ হলো ${nextActiveMilestone.title.bn}। করণীয়: ${nextActiveMilestone.action.bn}`
        : lang === 'hi'
        ? `आपकी मुख्य फसल ${activeCropItem.cropName.hi} है। बुवाई के ${days} दिन हो चुके हैं। अगला चरण ${nextActiveMilestone.title.hi} है। कार्य: ${nextActiveMilestone.action.hi}`
        : `Your active crop is ${activeCropItem.cropName.en}, at Day ${days}. Next stage: ${nextActiveMilestone.title.en}. Action: ${nextActiveMilestone.action.en}`;

    playTrack({
      id: `active-crop-${activeCropItem.id}-${days}-${lang}`,
      title: `${activeCropItem.cropName[lang]} · ${nextActiveMilestone.title[lang]}`,
      subtitle: `${days} / ${activeCropItem.durationDaysMax}d`,
      text: fullText,
      language: lang,
    });
  }, [activeCropElapsedDays, activeCropItem, lang, nextActiveMilestone, playTrack]);

  const handleExecuteVoiceIntent = useCallback(
    (intent: VoiceCommandIntent, spokenText: string) => {
      const resolved = intent === 'unknown' ? matchVoiceCommand(spokenText) : intent;
      const nextEng = incrementVoiceCommandEngagement();
      setEngagementState(nextEng);

      if (resolved === 'stop-audio') {
        stopAudio();
        return;
      }

      if (resolved === 'read-weather') {
        scrollToElementOnPage('home', 'weather');
        if (weather) {
          const condition = describeWeatherCode(weather.weatherCode, lang);
          const rainProb = weather.forecast[0]?.rainProb ?? 0;
          const alertLine = weather.alerts[0]?.advice[lang] ?? t.weather.noAlerts;
          const script =
            lang === 'bn'
              ? `${weather.location.districtName} এলাকার তাপমাত্রা ${weather.temperature} ডিগ্রি সেলসিয়াস, আবহাওয়া ${condition}, আর্দ্রতা ${weather.humidity} শতাংশ এবং বৃষ্টির সম্ভাবনা ${rainProb} শতাংশ। ${alertLine}`
              : lang === 'hi'
              ? `${weather.location.districtName} का तापमान ${weather.temperature} डिग्री, मौसम ${condition}, नमी ${weather.humidity} प्रतिशत और बारिश की संभावना ${rainProb} प्रतिशत है। ${alertLine}`
              : `In ${weather.location.districtName}, temperature is ${weather.temperature} degrees Celsius, ${condition}, humidity ${weather.humidity} percent, rain chance ${rainProb} percent. ${alertLine}`;
          playTrack({
            id: `voice-weather-${weather.location.districtName}-${lang}`,
            title: `${weather.location.districtName} · ${t.nav.weather}`,
            subtitle: condition,
            text: script,
            language: lang,
          });
        }
        return;
      }

      if (resolved === 'read-tasks') {
        scrollToElementOnPage('home', 'today-tasks');
        handleListenTodayTasks();
        return;
      }

      if (resolved === 'read-crop') {
        scrollToElementOnPage('home', 'today-tasks');
        handleListenActiveCrop();
        return;
      }

      if (resolved === 'read-points') {
        handleSelectPage('profile');
        playTrack({
          id: `voice-gamification-${gamificationSnapshot.totalPoints}-${lang}`,
          title:
            lang === 'bn'
              ? 'আপনার পয়েন্ট ও ব্যাজ'
              : lang === 'hi'
              ? 'आपके अंक व बैज'
              : 'Your Points & Badges',
          subtitle: `${gamificationSnapshot.level.title[lang]}`,
          text: buildGamificationAudioScript(gamificationSnapshot, lang),
          language: lang,
        });
        return;
      }

      const subRouteMap: Partial<Record<VoiceCommandIntent, CropFeatureRouteId>> = {
        'open-scanner': 'disease-scanner',
        'open-tips': 'cultivation-tips',
        'open-calendar': 'crop-calendar',
        'open-yield': 'yield-pest-radar',
        'open-field-assistant': 'field-assistant',
      };

      const targetSubRoute = subRouteMap[resolved];
      if (targetSubRoute) {
        if (targetSubRoute === 'crop-calendar') {
          setCropViewMode('directory');
        }
        handleOpenSubRoute(targetSubRoute);
        const routeMeta = CROP_SUB_ROUTE_MAP[targetSubRoute];
        playTrack({
          id: `voice-nav-${targetSubRoute}-${lang}`,
          title: routeMeta.title[lang],
          subtitle: t.brandName,
          text:
            lang === 'bn'
              ? `${routeMeta.title.bn} খোলা হয়েছে। ${routeMeta.subtitle.bn}`
              : lang === 'hi'
              ? `${routeMeta.title.hi} खोला गया है। ${routeMeta.subtitle.hi}`
              : `Opened ${routeMeta.title.en}. ${routeMeta.subtitle.en}`,
          language: lang,
        });
        return;
      }

      if (resolved === 'open-news') {
        scrollToElementOnPage('home', 'agri-news');
        return;
      }
      if (resolved === 'open-crops') {
        handleSelectPage('crops');
        return;
      }
      if (resolved === 'open-profile') {
        handleSelectPage('profile');
        return;
      }
      if (resolved === 'open-home') {
        handleSelectPage('home');
      }
    },
    [
      gamificationSnapshot,
      handleListenActiveCrop,
      handleListenTodayTasks,
      handleOpenSubRoute,
      handleSelectPage,
      lang,
      playTrack,
      scrollToElementOnPage,
      stopAudio,
      t.brandName,
      t.nav.weather,
      t.weather.noAlerts,
      weather,
    ]
  );

  return (
    <div
      className={`min-h-[100dvh] bg-[#F4F5F2] ${
        hasAudioBar
          ? 'pb-[calc(10.75rem+env(safe-area-inset-bottom))] md:pb-40'
          : 'pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-24'
      }`}
    >
      {/* উপরের নেভিগেশন ও নিচের সর্বদা দৃশ্যমান ৩-ট্যাব বটম নেভিগেশন বার */}
      <Header
        t={t}
        lang={lang}
        activePage={activePage}
        onSelectPage={handleSelectPage}
        onOpenScanner={() => handleNavigate('scanner')}
      />

      {/* তাৎক্ষণিক আবহাওয়া সতর্কতা নোটিফিকেশন বক্স */}
      {activeToast && (
        <div
          role="alert"
          className="fixed left-4 right-4 top-[calc(4.25rem+env(safe-area-inset-top))] z-50 mx-auto max-w-sm rounded-2xl border border-[#2E7D32] bg-white p-4 shadow-lg sm:left-auto"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 shrink-0 text-[#2E7D32]">
              {activeToast.level === 'danger' || activeToast.level === 'warning' ? (
                <AlertTriangle className="h-5 w-5 text-amber-700" />
              ) : (
                <BellRing className="h-5 w-5 text-[#2E7D32]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-zinc-900">{activeToast.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-700">{activeToast.body}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveToast(null)}
              aria-label={t.weather.dismissAlert}
              className="shrink-0 rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ১. হিরো ব্যানার (হোম পেজে প্রদর্শিত) */}
      {activePage === 'home' && !activeSubRoute && (
        <section className="relative overflow-hidden border-b border-zinc-200 bg-[#255D28] text-white">
          {!heroImgError && (
            <img
              src={heroFarmlandImg}
              alt="Sunrise over terraced green rice paddies"
              width={1600}
              height={900}
              fetchPriority="high"
              decoding="async"
              onError={() => setHeroImgError(true)}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#1A3D1C]/85 via-[#2E5D28]/65 to-[#3F5A20]/35" />

          <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
            <div className="max-w-3xl">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-lime-200 drop-shadow-xs">
                {t.heroEyebrow}
              </p>
              <h1 className="mt-1.5 text-2xl font-bold leading-tight tracking-tight text-white drop-shadow-sm sm:text-4xl text-balance">
                {t.heroTitle}
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-zinc-100 drop-shadow-xs sm:text-base">
                {t.heroSubtitle}
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={() => handleNavigate('scanner')}
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#B45309] border border-amber-300/40 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#92400E] text-center"
                >
                  <Camera className="h-5 w-5 shrink-0" />
                  <span>{t.heroPrimaryCta}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceModalOpen(true)}
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0F766E] border border-teal-200/40 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#115E59] text-center"
                >
                  <Mic className="h-5 w-5 shrink-0" />
                  <span>
                    {lang === 'bn'
                      ? 'ভয়েস কমান্ড (কথায় চালান)'
                      : lang === 'hi'
                      ? 'वॉयस कमांड (बोलकर चलाएं)'
                      : 'Voice Command'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleHeroBriefingAudio}
                  className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/45 bg-black/25 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-black/40 text-center"
                >
                  <Volume2 className="h-5 w-5 shrink-0" />
                  <span>{t.heroSecondaryCta}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* অফলাইন সতর্কতা বার (কেবল ইন্টারনেট সংযোগ না থাকলে প্রদর্শিত হবে) */}
      {!isOnline && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          {t.status.offlineBanner}
        </div>
      )}

      {/* ৩. ফার্মরাইজ স্টাইলের প্যারেন্ট-চাইল্ড রাউটিং: হোম | ফসলের পরামর্শ (+ ৫টি চাইল্ড সাব-পেজ) | প্রোফাইল */}
      <main>
        <div key={`${activePage}:${activeSubRoute ?? 'root'}`} className="animate-tab-enter">
        {activeSubRoute && (
          <CropSubPageShell
            lang={lang}
            activeSubRoute={activeSubRoute}
            entryParent={entryParent}
            contextMetric={
              activeSubRoute === 'cultivation-tips'
                ? `${tips.length} ${t.nav.tips}`
                : activeSubRoute === 'crop-calendar'
                ? `${activeCropItem.cropName[lang]} · ${Math.max(0, activeCropElapsedDays)}d`
                : activeSubRoute === 'disease-scanner'
                ? `${diagnoses.length} ${t.nav.scanner}`
                : activeSubRoute === 'yield-pest-radar'
                ? `${weather?.location.districtName ?? DISTRICT_PRESETS[0].name[lang]} · ${dbStats.yieldPredictionsCount}`
                : currentTimeAdvisory.timeRangeLabel[lang]
            }
            onBack={handleBackFromSubRoute}
            onNavigateParent={handleSelectPage}
            onSwitchSubRoute={(routeId) => handleOpenSubRoute(routeId, entryParent)}
            onOpenVoiceModal={() => setVoiceModalOpen(true)}
          >
            {activeSubRoute === 'cultivation-tips' && (
              <Suspense fallback={<SectionSkeleton />}>
                <CropTipsSection
                  t={t}
                  lang={lang}
                  tips={tips}
                  onToggleBookmark={handleToggleBookmark}
                />
              </Suspense>
            )}

            {activeSubRoute === 'crop-calendar' && (
              <Suspense fallback={<SectionSkeleton />}>
                <CropCalendarSection
                  t={t}
                  lang={lang}
                  weather={weather}
                  selectedCropId={activeCropId}
                  onSelectCropId={handleSelectActiveCrop}
                  plantingDate={activeCropSowDate}
                  onPlantingDateChange={handleChangeActiveSowDate}
                  viewMode={cropViewMode}
                  onViewModeChange={setCropViewMode}
                  completedStageKeys={completedStageKeys}
                  onToggleStageComplete={handleToggleStageComplete}
                  onBackToHome={handleBackFromSubRoute}
                  onOpenTool={(tool) => handleNavigate(tool)}
                />
              </Suspense>
            )}

            {activeSubRoute === 'disease-scanner' && (
              <Suspense fallback={<SectionSkeleton />}>
                <DiseaseScannerSection
                  t={t}
                  lang={lang}
                  isOnline={isOnline}
                  weather={weather}
                  savedDiagnoses={diagnoses}
                  pendingScans={pendingScans}
                  onDiagnosesChange={(next) => {
                    setDiagnoses(next);
                    refreshStats();
                  }}
                  onPendingScansChange={(next) => {
                    setPendingScans(next);
                    refreshStats();
                  }}
                />
              </Suspense>
            )}

            {activeSubRoute === 'yield-pest-radar' && (
              <Suspense fallback={<SectionSkeleton />}>
                <YieldAndPestIntelligenceSection
                  lang={lang}
                  isOnline={isOnline}
                  weather={weather}
                  savedDiagnoses={diagnoses}
                  onDataChange={refreshStats}
                />
              </Suspense>
            )}

            {activeSubRoute === 'field-assistant' && (
              <Suspense fallback={<SectionSkeleton />}>
                <AgroServiceHubSection
                  lang={lang}
                  isOnline={isOnline}
                  weather={weather}
                  nowMs={nowMs}
                  autoSyncIntervalMinutes={autoSyncIntervalMinutes}
                  lastAutoUpdateAt={lastAutoUpdateAt}
                  nextAutoUpdateMs={nextAutoUpdateMs}
                  isAutoRefreshing={isAutoRefreshing}
                  onChangeAutoSyncInterval={handleChangeAutoSyncInterval}
                  onTriggerAutoRefresh={runScheduledAutoSync}
                />
              </Suspense>
            )}
          </CropSubPageShell>
        )}

        {activePage === 'home' && !activeSubRoute && (
          <>
            {/* ১. হোম পেজে ডেডিকেটেড অ্যাপ ইন্সটল ব্যানার (ইন্সটল করা থাকলে স্বয়ংক্রিয়ভাবে লুকায়) */}
            <PWAInstallButton t={t} variant="banner" />

            {/* ২. একক লাইভ আবহাওয়া, ৫ দিনের পূর্বাভাস, জিপিএস ও পুশ নোটিফিকেশন কেন্দ্র */}
            <WeatherAlertSection
              t={t}
              lang={lang}
              weather={weather}
              isLoading={isWeatherLoading}
              pushEnabled={pushEnabled}
              notificationLogs={notificationLogs}
              onUpdateLocation={handleUpdateLocation}
              onTogglePush={handleTogglePush}
              onSendPushAlert={handleSendPushAlert}
            />

            {/* ৩. গ্যামিফিকেশন অগ্রগতি বার (পয়েন্ট, পদবি ও ব্যাজ) */}
            <FarmerGamificationCard
              lang={lang}
              snapshot={gamificationSnapshot}
              variant="compact"
              onOpenProfile={() => handleSelectPage('profile')}
            />

            {/* ৪. আজকের করণীয় কাজ, স্প্রে নিরাপত্তা ও চলমান ফসল সময়সূচি (বড় আইকন, রঙিন কোড ও অডিওসহ) */}
            <section
              id="today-tasks"
              aria-label={t.home.todayAtGlance}
              className="scroll-mt-20 border-b border-zinc-200 bg-[#F4F5F2] py-7 sm:py-9"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
                  {/* বাম কলাম: দিনের সময় অনুযায়ী করণীয় কাজ ও স্প্রে সতর্কতা */}
                  <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-[#2E7D32]/25 bg-white p-5 sm:p-6 shadow-xs">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-3.5">
                        <div className="flex items-start gap-3.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5E9] text-[#1B5E20]">
                            <ListChecks className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wide text-[#1B5E20]">
                              {currentTimeAdvisory.timeRangeLabel[lang]}
                            </p>
                            <h2 className="mt-0.5 text-lg sm:text-xl font-bold text-zinc-900">
                              {lang === 'bn'
                                ? 'আজকের করণীয় কাজ ও স্প্রে নির্দেশিকা'
                                : lang === 'hi'
                                ? 'आज के ज़रूरी कार्य और स्प्रे सलाह'
                                : 'Today’s Field Tasks & Spray Guide'}
                            </h2>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-tabular text-xs font-bold text-[#1B5E20]">
                            {Object.values(completedDailyTasks).filter(Boolean).length}/
                            {currentTimeAdvisory.tasks[lang].length}
                          </span>
                          <button
                            type="button"
                            onClick={handleListenTodayTasks}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0F766E]/25 bg-[#F0FDFA] px-3 py-1.5 text-xs font-semibold text-[#115E59] hover:bg-[#CCFBF1]/60 whitespace-nowrap"
                          >
                            <Volume2 className="h-4 w-4 shrink-0" />
                            <span>
                              {lang === 'bn' ? 'শুনুন' : lang === 'hi' ? 'सुनें' : 'Listen'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        {currentTimeAdvisory.tasks[lang].map((taskText, idx) => {
                          const done = Boolean(completedDailyTasks[String(idx)]);
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleToggleDailyTask(idx)}
                              className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors ${
                                done
                                  ? 'border-[#2E7D32]/30 bg-[#E8F5E9]/80 text-zinc-500 line-through'
                                  : 'border-zinc-200 bg-[#F8F9F7] text-zinc-800 hover:border-[#2E7D32]'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2E7D32]" />
                              ) : (
                                <Circle className="h-5 w-5 shrink-0 text-[#4D6A1F]" />
                              )}
                              <span className="flex-1 leading-snug">{taskText}</span>
                              {!done && (
                                <span className="font-mono-tabular text-[11px] font-bold text-[#854D0E] shrink-0">
                                  +15
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`mt-4 flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                        currentTimeAdvisory.spraySafety.status === 'safe'
                          ? 'border-[#2E7D32]/25 bg-[#E8F5E9]'
                          : 'border-[#B45309]/30 bg-[#FFFBEB]'
                      }`}
                    >
                      <ShieldCheck
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          currentTimeAdvisory.spraySafety.status === 'safe'
                            ? 'text-[#1B5E20]'
                            : 'text-[#B45309]'
                        }`}
                      />
                      <div>
                        <p
                          className={`font-bold ${
                            currentTimeAdvisory.spraySafety.status === 'safe'
                              ? 'text-[#1B5E20]'
                              : 'text-[#92400E]'
                          }`}
                        >
                          {currentTimeAdvisory.spraySafety.headline[lang]}
                        </p>
                        <p className="mt-0.5 leading-relaxed text-zinc-700">
                          {currentTimeAdvisory.spraySafety.reason[lang]}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* ডান কলাম: চলমান ফসল সময়সূচি সারসংক্ষেপ */}
                  <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[#2E7D32]/25 bg-white p-5 sm:p-6 shadow-xs">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-3.5">
                        <div className="flex items-start gap-3.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5E9] text-[#1B5E20]">
                            <Sprout className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wide text-[#1B5E20]">
                              {lang === 'bn'
                                ? 'আপনার খামারের ফসল'
                                : lang === 'hi'
                                ? 'आपकी सक्रिय फसल'
                                : 'Your Active Crop'}
                            </p>
                            <h2 className="mt-0.5 text-lg sm:text-xl font-bold text-zinc-900">
                              {activeCropItem.cropName[lang]}
                            </h2>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-tabular text-xs font-bold text-[#2E7D32]">
                            {Math.max(0, activeCropElapsedDays)} / {activeCropItem.durationDaysMax}d
                          </span>
                          <button
                            type="button"
                            onClick={handleListenActiveCrop}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0F766E]/25 bg-[#F0FDFA] px-3 py-1.5 text-xs font-semibold text-[#115E59] hover:bg-[#CCFBF1]/60 whitespace-nowrap"
                          >
                            <Volume2 className="h-4 w-4 shrink-0" />
                            <span>
                              {lang === 'bn' ? 'শুনুন' : lang === 'hi' ? 'सुनें' : 'Listen'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#2E7D32]/20 bg-[#F1F8E9] p-4 space-y-2.5">
                        <p className="text-xs font-semibold text-[#1B5E20]">
                          {lang === 'bn'
                            ? 'পরবর্তী ধাপ ও করণীয়'
                            : lang === 'hi'
                            ? 'अगला चरण और देखभाल'
                            : 'Next Stage Milestone'}
                        </p>
                        <p className="text-sm font-bold text-zinc-900">
                          {nextActiveMilestone.title[lang]}
                        </p>
                        <p className="text-xs leading-relaxed text-zinc-700">
                          {nextActiveMilestone.action[lang]}
                        </p>
                        <div className="pt-1">
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white border border-[#2E7D32]/20">
                            <div
                              className="h-full rounded-full bg-[#2E7D32]"
                              style={{ width: `${activeCropProgressPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5 border-t border-zinc-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => handleOpenCropDedicatedPage(activeCropItem.id)}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E7D32] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1B5E20] whitespace-nowrap"
                      >
                        <span>
                          {lang === 'bn'
                            ? 'বিস্তারিত ফসল সময়সূচি ও পরামর্শ দেখুন'
                            : lang === 'hi'
                            ? 'पूरा फसल शेड्यूल और सलाह देखें'
                            : 'Open Full Crop Schedule & Advice'}
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectPage('profile')}
                        className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-zinc-200 bg-[#F8F9F7] px-3.5 py-2 text-xs text-zinc-700 hover:border-[#2E7D32] hover:bg-[#EEF4EA]"
                      >
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Cloud className="h-4 w-4 text-[#0369A1]" />
                          <span>
                            {firebaseUser
                              ? lang === 'bn'
                                ? `ক্লাউড সিঙ্ক চালু (${firebaseUser.displayName || farmerProfile.farmerName})`
                                : lang === 'hi'
                                ? `क्लाउड सिंक चालू (${firebaseUser.displayName || farmerProfile.farmerName})`
                                : `Cloud Backup Active (${firebaseUser.displayName || farmerProfile.farmerName})`
                              : lang === 'bn'
                              ? 'গুগল লগইন করে খামারের ডেটা ক্লাউডে সেভ রাখুন'
                              : lang === 'hi'
                              ? 'Google लॉगिन से खेत का डेटा क्लाउड में सुरक्षित करें'
                              : 'Sign in with Google to back up your farm data'}
                          </span>
                        </span>
                        <span className="font-semibold text-[#2E7D32]">
                          {firebaseUser
                            ? lang === 'bn'
                              ? 'প্রোফাইল'
                              : lang === 'hi'
                              ? 'प्रोफ़ाइल'
                              : 'Profile'
                            : lang === 'bn'
                            ? 'লগইন →'
                            : lang === 'hi'
                            ? 'लॉगिन →'
                            : 'Sign in →'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ৪. হোম স্ক্রিনের ৫টি মূল কৃষি সেবা কার্ড: চাষ টিপস, ফসলের টিপস, রোগ স্ক্যান, ফলন বালাই রাডার ও মাঠ সহায়ক */}
            <HomeFeatureRoutesGrid
              lang={lang}
              tipsCount={tips.length}
              bookmarkedTipsCount={tips.filter((tip) => tip.bookmarked).length}
              cropsCount={CROP_CALENDAR_DATA.length}
              activeCrop={activeCropItem}
              activeCropElapsedDays={activeCropElapsedDays}
              diagnosesCount={diagnoses.length}
              pendingScansCount={pendingScans.length}
              districtName={weather?.location.districtName ?? DISTRICT_PRESETS[0].name[lang]}
              yieldPredictionsCount={dbStats.yieldPredictionsCount}
              currentTimeAdvisory={currentTimeAdvisory}
              onOpenSubRoute={(routeId) => handleOpenSubRoute(routeId, 'home')}
            />

            {/* ৫. প্রতিদিনের কৃষি খবর ও আপডেট */}
            <DailyAgriNewsSection
              lang={lang}
              isOnline={isOnline}
              weather={weather}
              lastAutoUpdateAt={lastAutoUpdateAt}
              isRefreshing={isAutoRefreshing}
              onRefreshNews={runScheduledAutoSync}
              onOpenCropFeature={(sectionId) => scrollToElementOnPage('crops', sectionId)}
            />
          </>
        )}

        {activePage === 'crops' && !activeSubRoute && (
          <>
            {/* দ্বিতীয় পেজ (ফসলের টিপস) — ফসলের সব ফিচারের কুইক নেভিগেশন বার */}
            <section className="border-b border-zinc-200 bg-white py-5 sm:py-6">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-bold tracking-wide text-[#4D6A1F]">
                      {lang === 'bn'
                        ? 'সম্পূর্ণ ফসল সমাধান কেন্দ্র'
                        : lang === 'hi'
                        ? 'संपूर्ण फसल समाधान केंद्र'
                        : 'Complete Crop Management Hub'}
                    </p>
                    <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl text-balance">
                      {lang === 'bn'
                        ? 'ফসলের পরামর্শ, রোগ স্ক্যানার ও সব ফসলের ফিচার'
                        : lang === 'hi'
                        ? 'फसल सलाह, रोग स्कैनर और सभी फसल सुविधाएं'
                        : 'Crop Advice, Disease Scanner & All Crop Features'}
                    </h1>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-zinc-600">
                    {tips.length} {t.nav.tips} · {CROP_CALENDAR_DATA.length} {t.nav.cropsTab}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {[
                    {
                      routeId: 'cultivation-tips' as CropFeatureRouteId,
                      label: CROP_SUB_ROUTE_CATALOG[0].title[lang],
                      icon: <Sprout className="h-5 w-5 text-[#1B5E20]" />,
                      style: 'border-[#2E7D32]/25 bg-[#F1F8E9] text-[#1B5E20] hover:bg-white',
                    },
                    {
                      routeId: 'crop-calendar' as CropFeatureRouteId,
                      label: CROP_SUB_ROUTE_CATALOG[1].title[lang],
                      icon: <Calendar className="h-5 w-5 text-[#1B5E20]" />,
                      style: 'border-[#2E7D32]/25 bg-[#F1F8E9] text-[#1B5E20] hover:bg-white',
                    },
                    {
                      routeId: 'disease-scanner' as CropFeatureRouteId,
                      label: CROP_SUB_ROUTE_CATALOG[2].title[lang],
                      icon: <Camera className="h-5 w-5 text-[#92400E]" />,
                      style: 'border-[#B45309]/30 bg-[#FFFBEB] text-[#92400E] hover:bg-white',
                    },
                    {
                      routeId: 'yield-pest-radar' as CropFeatureRouteId,
                      label: CROP_SUB_ROUTE_CATALOG[3].title[lang],
                      icon: <Radar className="h-5 w-5 text-[#713F12]" />,
                      style: 'border-[#CA8A04]/30 bg-[#FEFCE8] text-[#713F12] hover:bg-white',
                    },
                    {
                      routeId: 'field-assistant' as CropFeatureRouteId,
                      label: CROP_SUB_ROUTE_CATALOG[4].title[lang],
                      icon: <ShieldCheck className="h-5 w-5 text-[#075985]" />,
                      style: 'border-[#0369A1]/25 bg-[#F0F9FF] text-[#075985] hover:bg-white',
                    },
                  ].map((item) => (
                    <a
                      key={item.routeId}
                      href={getRouteHref('crops', item.routeId)}
                      onClick={(e) => {
                        e.preventDefault();
                        handleOpenSubRoute(item.routeId, 'crops');
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${item.style}`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            </section>

            {/* ১. মৌসুমভিত্তিক ফসল পরিচর্যা টিপস */}
            <Suspense fallback={<SectionSkeleton />}>
              <CropTipsSection
                t={t}
                lang={lang}
                tips={tips}
                onToggleBookmark={handleToggleBookmark}
              />
            </Suspense>

            {/* ২. ধাপভিত্তিক ফসল পরামর্শ ও প্রতিটি ফসলের নির্দিষ্ট বিস্তারিত পেজ */}
            <Suspense fallback={<SectionSkeleton />}>
              <CropCalendarSection
                t={t}
                lang={lang}
                weather={weather}
                selectedCropId={activeCropId}
                onSelectCropId={handleSelectActiveCrop}
                plantingDate={activeCropSowDate}
                onPlantingDateChange={handleChangeActiveSowDate}
                viewMode={cropViewMode}
                onViewModeChange={setCropViewMode}
                completedStageKeys={completedStageKeys}
                onToggleStageComplete={handleToggleStageComplete}
                onBackToHome={() => handleSelectPage('home')}
                onOpenTool={(tool) => handleNavigate(tool)}
              />
            </Suspense>

            {/* ৩. ক্যামেরায় ফসলের রোগ শনাক্তকরণ */}
            <Suspense fallback={<SectionSkeleton />}>
              <DiseaseScannerSection
                t={t}
                lang={lang}
                isOnline={isOnline}
                weather={weather}
                savedDiagnoses={diagnoses}
                pendingScans={pendingScans}
                onDiagnosesChange={(next) => {
                  setDiagnoses(next);
                  refreshStats();
                }}
                onPendingScansChange={(next) => {
                  setPendingScans(next);
                  refreshStats();
                }}
              />
            </Suspense>

            {/* ৪. বহু-ধাপ ফলন পূর্বাভাস এআই ও আঞ্চলিক বালাই রাডার */}
            <Suspense fallback={<SectionSkeleton />}>
              <YieldAndPestIntelligenceSection
                lang={lang}
                isOnline={isOnline}
                weather={weather}
                savedDiagnoses={diagnoses}
                onDataChange={refreshStats}
              />
            </Suspense>

            {/* ৫. স্মার্ট কৃষি সেবা: দিনের সময়, স্প্রে নিরাপত্তা, সেচ ও হেল্পলাইন */}
            <Suspense fallback={<SectionSkeleton />}>
              <AgroServiceHubSection
                lang={lang}
                isOnline={isOnline}
                weather={weather}
                nowMs={nowMs}
                autoSyncIntervalMinutes={autoSyncIntervalMinutes}
                lastAutoUpdateAt={lastAutoUpdateAt}
                nextAutoUpdateMs={nextAutoUpdateMs}
                isAutoRefreshing={isAutoRefreshing}
                onChangeAutoSyncInterval={handleChangeAutoSyncInterval}
                onTriggerAutoRefresh={runScheduledAutoSync}
              />
            </Suspense>
          </>
        )}

        {activePage === 'profile' && !activeSubRoute && (
          <Suspense fallback={<SectionSkeleton />}>
            <FarmerProfileSection
              t={t}
              lang={lang}
              isOnline={isOnline}
              isSyncing={isSyncing}
              weather={weather}
              dbStats={dbStats}
              tips={tips}
              diagnoses={diagnoses}
              pendingScans={pendingScans}
              pushEnabled={pushEnabled}
              autoSyncIntervalMinutes={autoSyncIntervalMinutes}
              activeCropId={activeCropId}
              activeCropSowDate={activeCropSowDate}
              visitorStats={visitorStats}
              farmerProfile={farmerProfile}
              gamificationSnapshot={gamificationSnapshot}
              firebaseUser={firebaseUser}
              isAuthReady={isAuthReady}
              isSigningIn={isSigningIn}
              authError={authError}
              cloudSyncStatus={cloudSyncStatus}
              lastCloudSyncAt={lastCloudSyncAt}
              cloudError={cloudError}
              onGoogleLogin={handleGoogleLogin}
              onGoogleLogout={handleGoogleLogout}
              onCloudSyncNow={handleCloudSyncNow}
              onSaveFarmerProfile={handleSaveFarmerProfile}
              onChangeLanguage={handleLanguageChange}
              onTogglePush={handleTogglePush}
              onChangeAutoSyncInterval={handleChangeAutoSyncInterval}
              onSyncNow={handleSyncAll}
              onOpenOfflineDrawer={() => setDrawerOpen(true)}
              onSelectActiveCrop={handleSelectActiveCrop}
              onChangeActiveSowDate={handleChangeActiveSowDate}
              onOpenCropFeature={(sectionId) => scrollToElementOnPage('crops', sectionId)}
              onOpenActiveCropPage={() => handleOpenCropDedicatedPage(activeCropId)}
            />
          </Suspense>
        )}
        </div>
      </main>

      {/* ৪. পরিচ্ছন্ন ফুটার */}
      <footer className="border-t border-zinc-200 bg-white py-7 text-center text-xs sm:text-sm text-zinc-600">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-semibold text-zinc-900">{t.brandName}</p>
          <p className="mt-1">{t.heroEyebrow}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-zinc-600">
            <a
              href={getRouteHref('home', null)}
              onClick={(e) => {
                e.preventDefault();
                handleSelectPage('home');
              }}
              className="hover:text-[#2E7D32] hover:underline underline-offset-4"
            >
              {t.nav.home}
            </a>
            <a
              href={getRouteHref('crops', null)}
              onClick={(e) => {
                e.preventDefault();
                handleSelectPage('crops');
              }}
              className="hover:text-[#2E7D32] hover:underline underline-offset-4"
            >
              {lang === 'bn' ? 'ফসলের পরামর্শ' : lang === 'hi' ? 'फसल सलाह' : 'Crop Advisory'}
            </a>
            <a
              href={getRouteHref('profile', null)}
              onClick={(e) => {
                e.preventDefault();
                handleSelectPage('profile');
              }}
              className="hover:text-[#2E7D32] hover:underline underline-offset-4"
            >
              {lang === 'bn' ? 'প্রোফাইল' : lang === 'hi' ? 'प्रोफ़ाइल' : 'Profile'}
            </a>
          </div>
        </div>
      </footer>

      <AudioPlayerBar t={t} />

      {/* হাতের নাগালে সহজ ভয়েস কমান্ড ফ্লোটিং বাটন */}
      <button
        type="button"
        onClick={() => setVoiceModalOpen(true)}
        aria-label={
          lang === 'bn'
            ? 'ভয়েস কমান্ড ও অডিও সহায়ক খুলুন'
            : lang === 'hi'
            ? 'वॉयस कमांड व ऑडियो सहायक खोलें'
            : 'Open Voice Command & Audio Assistant'
        }
        className={`fixed right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#0F766E] text-white shadow-lg ring-2 ring-white transition-all hover:bg-[#115E59] active:scale-95 ${
          hasAudioBar
            ? 'bottom-[calc(9.5rem+env(safe-area-inset-bottom))] md:bottom-40'
            : 'bottom-[calc(4.65rem+env(safe-area-inset-bottom))] md:bottom-20'
        }`}
      >
        <Mic className="h-6 w-6" />
      </button>

      <BottomNavigationBar
        t={t}
        lang={lang}
        activePage={activePage}
        onSelectPage={handleSelectPage}
      />

      <VoiceAssistantModal
        open={voiceModalOpen}
        lang={lang}
        onClose={() => setVoiceModalOpen(false)}
        onExecuteIntent={handleExecuteVoiceIntent}
      />

      {drawerOpen && (
        <Suspense fallback={null}>
          <OfflineSyncDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            t={t}
            stats={dbStats}
            pendingScans={pendingScans}
            isOnline={isOnline}
            isSyncing={isSyncing}
            onSyncNow={handleSyncAll}
            onDataMutated={reloadAllFromIndexedDb}
          />
        </Suspense>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AudioPlayerProvider>
      <KrishiAppContent />
    </AudioPlayerProvider>
  );
}
