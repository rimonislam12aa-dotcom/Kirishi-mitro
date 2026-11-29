import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CROP_CALENDAR_DATA } from '../catalog/cropCalendarData';
import {
  AppLanguage,
  DiseaseDiagnosis,
  FarmerProfileData,
  RegionalPestObservation,
  YieldPredictionRecord,
} from '../types/agri';
import { OperationType, db, handleFirestoreError } from './firebase';

export const FARMER_PROFILE_STORAGE_KEY = 'krishi_mitra_farmer_profile_v1';

export interface CloudFarmerProfileSnapshot {
  uid: string;
  displayName: string;
  email: string;
  farmerName: string;
  phone: string;
  villageOrUnion: string;
  farmArea: string;
  farmUnit: 'bigha' | 'decimal' | 'acre';
  activeCropId: string;
  activeCropSowDate: string;
  language: AppLanguage;
  bookmarkedTipIds: string[];
  completedStageKeys: string[];
  updatedAtIso: string | null;
}

export interface LocalProfileSyncInput {
  profile: FarmerProfileData;
  activeCropId: string;
  activeCropSowDate: string;
  language: AppLanguage;
  bookmarkedTipIds: string[];
  completedStageKeys: Record<string, boolean>;
}

const VALID_PATHOGEN_TYPES = new Set([
  'fungal',
  'bacterial',
  'viral',
  'pest',
  'deficiency',
  'healthy',
  'unclear',
]);
const VALID_SEVERITIES = new Set(['healthy', 'low', 'moderate', 'high']);
const VALID_SPREAD_RISKS = new Set(['low', 'moderate', 'high']);
const VALID_LAND_UNITS = new Set(['bigha', 'decimal', 'acre', 'hectare']);
const VALID_YIELD_GRADES = new Set([
  'bumper',
  'above_average',
  'average',
  'below_average',
  'at_risk',
]);

export function sanitizeDocId(rawId: string | undefined, prefix: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  if (cleaned.length >= 3) return cleaned;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function clampString(val: unknown, minLen: number, maxLen: number, fallback: string): string {
  const raw = typeof val === 'string' ? val.trim() : '';
  const cut = raw.slice(0, maxLen);
  if (cut.length >= minLen) return cut;
  return fallback.slice(0, maxLen);
}

function clampStringList(arr: unknown, maxItems: number, maxItemLen = 280): string[] {
  if (!Array.isArray(arr)) return [];
  const cleaned: string[] = [];
  for (const item of arr) {
    const str = (typeof item === 'string' ? item : String(item ?? '')).trim().slice(0, maxItemLen);
    if (str.length > 0) {
      cleaned.push(str);
    }
    if (cleaned.length >= maxItems) break;
  }
  return cleaned;
}

function clampFiniteNumber(val: unknown, minVal: number, maxVal: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(minVal, Math.min(maxVal, num));
}

function toIsoFromTimestamp(value: unknown): string | null {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return null;
    }
  }
  return typeof value === 'string' ? value : null;
}

export function readStoredFarmerProfile(lang: AppLanguage): FarmerProfileData {
  const defaults: Record<AppLanguage, FarmerProfileData> = {
    bn: {
      farmerName: 'কৃষক বন্ধু',
      phone: '',
      villageOrUnion: 'আদর্শ কৃষি খামার',
      farmArea: '৫',
      farmUnit: 'bigha',
    },
    hi: {
      farmerName: 'किसान मित्र',
      phone: '',
      villageOrUnion: 'आदर्श कृषि फार्म',
      farmArea: '5',
      farmUnit: 'bigha',
    },
    en: {
      farmerName: 'Farmer Friend',
      phone: '',
      villageOrUnion: 'Smart Family Farm',
      farmArea: '5',
      farmUnit: 'bigha',
    },
  };
  try {
    const raw = window.localStorage.getItem(FARMER_PROFILE_STORAGE_KEY);
    if (!raw) return defaults[lang];
    const parsed = JSON.parse(raw) as Partial<FarmerProfileData>;
    return {
      farmerName: parsed.farmerName?.trim() || defaults[lang].farmerName,
      phone: parsed.phone ?? '',
      villageOrUnion: parsed.villageOrUnion?.trim() || defaults[lang].villageOrUnion,
      farmArea: parsed.farmArea?.trim() || defaults[lang].farmArea,
      farmUnit:
        parsed.farmUnit === 'decimal' || parsed.farmUnit === 'acre' ? parsed.farmUnit : 'bigha',
    };
  } catch {
    return defaults[lang];
  }
}

export function writeStoredFarmerProfile(profile: FarmerProfileData): void {
  try {
    window.localStorage.setItem(FARMER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage error
  }
}

function buildMutableProfilePayload(user: User, input: LocalProfileSyncInput) {
  const fallbackName =
    user.displayName?.trim() ||
    (input.language === 'bn' ? 'কৃষক বন্ধু' : input.language === 'hi' ? 'किसान मित्र' : 'Farmer');
  const fallbackVillage =
    input.language === 'bn'
      ? 'আদর্শ কৃষি খামার'
      : input.language === 'hi'
      ? 'आदर्श कृषि फार्म'
      : 'Smart Farm';

  const completedList = Object.entries(input.completedStageKeys || {})
    .filter(([, done]) => done === true)
    .map(([key]) => key.trim())
    .filter(Boolean)
    .slice(0, 120);

  return {
    displayName: clampString(user.displayName || input.profile.farmerName, 0, 100, ''),
    email: clampString(user.email, 0, 160, ''),
    farmerName: clampString(input.profile.farmerName, 1, 100, fallbackName),
    phone: clampString(input.profile.phone, 0, 32, ''),
    villageOrUnion: clampString(input.profile.villageOrUnion, 1, 120, fallbackVillage),
    farmArea: clampString(input.profile.farmArea, 1, 24, '1'),
    farmUnit:
      input.profile.farmUnit === 'decimal' || input.profile.farmUnit === 'acre'
        ? input.profile.farmUnit
        : ('bigha' as const),
    activeCropId: clampString(input.activeCropId, 1, 64, CROP_CALENDAR_DATA[0].id),
    activeCropSowDate: clampString(
      input.activeCropSowDate,
      4,
      20,
      new Date().toISOString().slice(0, 10)
    ),
    language:
      input.language === 'hi' || input.language === 'en' ? input.language : ('bn' as const),
    bookmarkedTipIds: clampStringList(input.bookmarkedTipIds, 40, 80),
    completedStageKeys: completedList,
  };
}

export async function ensureCloudUserProfile(
  user: User,
  input?: Partial<LocalProfileSyncInput>
): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const lang: AppLanguage =
    input?.language === 'hi' || input?.language === 'en' ? input.language : 'bn';
  const storedProfile = input?.profile ?? readStoredFarmerProfile(lang);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    return false;
  }

  const mutable = buildMutableProfilePayload(user, {
    profile: storedProfile,
    activeCropId: input?.activeCropId || CROP_CALENDAR_DATA[0].id,
    activeCropSowDate: input?.activeCropSowDate || new Date().toISOString().slice(0, 10),
    language: lang,
    bookmarkedTipIds: input?.bookmarkedTipIds ?? [],
    completedStageKeys: input?.completedStageKeys ?? {},
  });

  try {
    await setDoc(ref, {
      uid: user.uid,
      ...mutable,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertCloudUserProfile(
  user: User,
  input: LocalProfileSyncInput
): Promise<void> {
  if (!user || !user.emailVerified) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const mutable = buildMutableProfilePayload(user, input);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        ...mutable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      ...mutable,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToUserProfile(
  uid: string,
  onData: (profile: CloudFarmerProfileSnapshot | null) => void,
  onError: (error: unknown) => void
): () => void {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const d = snapshot.data();
      onData({
        uid: String(d.uid || uid),
        displayName: String(d.displayName || ''),
        email: String(d.email || ''),
        farmerName: String(d.farmerName || ''),
        phone: String(d.phone || ''),
        villageOrUnion: String(d.villageOrUnion || ''),
        farmArea: String(d.farmArea || '1'),
        farmUnit: d.farmUnit === 'decimal' || d.farmUnit === 'acre' ? d.farmUnit : 'bigha',
        activeCropId: String(d.activeCropId || CROP_CALENDAR_DATA[0].id),
        activeCropSowDate: String(d.activeCropSowDate || new Date().toISOString().slice(0, 10)),
        language: d.language === 'hi' || d.language === 'en' ? d.language : 'bn',
        bookmarkedTipIds: Array.isArray(d.bookmarkedTipIds) ? d.bookmarkedTipIds.map(String) : [],
        completedStageKeys: Array.isArray(d.completedStageKeys)
          ? d.completedStageKeys.map(String)
          : [],
        updatedAtIso: toIsoFromTimestamp(d.updatedAt),
      });
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function syncDiagnosisToCloud(
  user: User,
  diagnosis: DiseaseDiagnosis
): Promise<void> {
  if (!user || !user.emailVerified) return;
  await ensureCloudUserProfile(user, { language: diagnosis.language });

  const docId = sanitizeDocId(diagnosis.id, 'diag');
  const path = `users/${user.uid}/diagnoses/${docId}`;
  const ref = doc(db, 'users', user.uid, 'diagnoses', docId);

  const mutableFields = {
    cropName: clampString(diagnosis.cropName, 1, 100, 'Crop'),
    diseaseName: clampString(diagnosis.diseaseName, 1, 160, 'Diagnosis'),
    scientificName: clampString(diagnosis.scientificName, 0, 160, ''),
    pathogenType: VALID_PATHOGEN_TYPES.has(String(diagnosis.pathogenType))
      ? diagnosis.pathogenType!
      : ('unclear' as const),
    severity: VALID_SEVERITIES.has(diagnosis.severity)
      ? diagnosis.severity
      : ('moderate' as const),
    diseaseStage: clampString(diagnosis.diseaseStage, 0, 120, ''),
    spreadRisk: VALID_SPREAD_RISKS.has(String(diagnosis.spreadRisk))
      ? diagnosis.spreadRisk!
      : ('moderate' as const),
    confidence: Math.round(clampFiniteNumber(diagnosis.confidence, 0, 100, 75)),
    rootCause: clampString(diagnosis.rootCause, 0, 1000, ''),
    immediateAction: clampString(diagnosis.immediateAction, 0, 1000, ''),
    symptoms: clampStringList(diagnosis.symptoms, 8, 240),
    organicTreatment: clampStringList(diagnosis.organicTreatment, 8, 240),
    chemicalTreatment: clampStringList(diagnosis.chemicalTreatment, 8, 240),
    dosageAndSprayGuide: clampString(diagnosis.dosageAndSprayGuide, 0, 1000, ''),
    harvestWaitDays: clampString(diagnosis.harvestWaitDays, 0, 160, ''),
    differentialDiagnosis: clampString(diagnosis.differentialDiagnosis, 0, 600, ''),
    prevention: clampStringList(diagnosis.prevention, 8, 240),
    audioSummary: clampString(diagnosis.audioSummary, 0, 1200, ''),
  };

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        id: docId,
        userId: user.uid,
        language:
          diagnosis.language === 'hi' || diagnosis.language === 'en' ? diagnosis.language : 'bn',
        ...mutableFields,
        clientCreatedAt: clampString(diagnosis.createdAt, 4, 40, new Date().toISOString()),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDiagnosisFromCloud(user: User, diagnosisId: string): Promise<void> {
  if (!user) return;
  const docId = sanitizeDocId(diagnosisId, 'diag');
  const path = `users/${user.uid}/diagnoses/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'diagnoses', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToUserDiagnoses(
  uid: string,
  onData: (records: DiseaseDiagnosis[]) => void,
  onError: (error: unknown) => void
): () => void {
  const path = `users/${uid}/diagnoses`;
  const q = query(collection(db, 'users', uid, 'diagnoses'), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: DiseaseDiagnosis[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          createdAt: String(d.clientCreatedAt || toIsoFromTimestamp(d.createdAt) || new Date().toISOString()),
          language: d.language === 'hi' || d.language === 'en' ? d.language : 'bn',
          imageDataUrl: '',
          cropName: String(d.cropName || ''),
          diseaseName: String(d.diseaseName || ''),
          scientificName: String(d.scientificName || ''),
          pathogenType: VALID_PATHOGEN_TYPES.has(String(d.pathogenType))
            ? (d.pathogenType as DiseaseDiagnosis['pathogenType'])
            : 'unclear',
          severity: VALID_SEVERITIES.has(String(d.severity))
            ? (d.severity as DiseaseDiagnosis['severity'])
            : 'moderate',
          diseaseStage: String(d.diseaseStage || ''),
          spreadRisk: VALID_SPREAD_RISKS.has(String(d.spreadRisk))
            ? (d.spreadRisk as DiseaseDiagnosis['spreadRisk'])
            : 'moderate',
          confidence: Number(d.confidence) || 75,
          rootCause: String(d.rootCause || ''),
          immediateAction: String(d.immediateAction || ''),
          symptoms: Array.isArray(d.symptoms) ? d.symptoms.map(String) : [],
          organicTreatment: Array.isArray(d.organicTreatment) ? d.organicTreatment.map(String) : [],
          chemicalTreatment: Array.isArray(d.chemicalTreatment) ? d.chemicalTreatment.map(String) : [],
          dosageAndSprayGuide: String(d.dosageAndSprayGuide || ''),
          harvestWaitDays: String(d.harvestWaitDays || ''),
          differentialDiagnosis: String(d.differentialDiagnosis || ''),
          prevention: Array.isArray(d.prevention) ? d.prevention.map(String) : [],
          audioSummary: String(d.audioSummary || ''),
        };
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function syncYieldToCloud(
  user: User,
  record: YieldPredictionRecord
): Promise<void> {
  if (!user || !user.emailVerified) return;
  await ensureCloudUserProfile(user, { language: record.language });

  const docId = sanitizeDocId(record.id, 'yield');
  const path = `users/${user.uid}/yieldPredictions/${docId}`;
  const ref = doc(db, 'users', user.uid, 'yieldPredictions', docId);

  const mutableFields = {
    cropName: clampString(record.cropName, 1, 100, 'Crop'),
    variety: clampString(record.variety, 0, 100, ''),
    landArea: clampFiniteNumber(record.landArea, 0.01, 100000, 1),
    landUnit: VALID_LAND_UNITS.has(record.landUnit) ? record.landUnit : ('bigha' as const),
    soilType: clampString(record.soilType, 0, 60, ''),
    irrigationLevel: clampString(record.irrigationLevel, 0, 60, ''),
    fertilizerRegime: clampString(record.fertilizerRegime, 0, 60, ''),
    districtName: clampString(record.districtName, 0, 100, ''),
    projectedYieldPerBighaKg: clampFiniteNumber(record.projectedYieldPerBighaKg, 0, 1000000, 0),
    projectedTotalYieldKg: clampFiniteNumber(record.projectedTotalYieldKg, 0, 100000000, 0),
    projectedYieldMinKg: clampFiniteNumber(record.projectedYieldMinKg, 0, 100000000, 0),
    projectedYieldMaxKg: clampFiniteNumber(record.projectedYieldMaxKg, 0, 100000000, 0),
    yieldGrade: VALID_YIELD_GRADES.has(record.yieldGrade)
      ? record.yieldGrade
      : ('average' as const),
    confidencePercent: Math.round(clampFiniteNumber(record.confidencePercent, 0, 100, 75)),
    estimatedHarvestWindow: clampString(record.estimatedHarvestWindow, 0, 160, ''),
    weatherImpactSummary: clampString(record.weatherImpactSummary, 0, 800, ''),
    yieldDrivers: clampStringList(record.yieldDrivers, 6, 240),
    yieldBottlenecks: clampStringList(record.yieldBottlenecks, 6, 240),
    boosterActionPlan: clampStringList(record.boosterActionPlan, 6, 240),
    audioSummary: clampString(record.audioSummary, 0, 1200, ''),
  };

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        id: docId,
        userId: user.uid,
        language: record.language === 'hi' || record.language === 'en' ? record.language : 'bn',
        ...mutableFields,
        clientCreatedAt: clampString(record.createdAt, 4, 40, new Date().toISOString()),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteYieldFromCloud(user: User, predictionId: string): Promise<void> {
  if (!user) return;
  const docId = sanitizeDocId(predictionId, 'yield');
  const path = `users/${user.uid}/yieldPredictions/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'yieldPredictions', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToUserYields(
  uid: string,
  onData: (records: YieldPredictionRecord[]) => void,
  onError: (error: unknown) => void
): () => void {
  const path = `users/${uid}/yieldPredictions`;
  const q = query(collection(db, 'users', uid, 'yieldPredictions'), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: YieldPredictionRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          createdAt: String(
            d.clientCreatedAt || toIsoFromTimestamp(d.createdAt) || new Date().toISOString()
          ),
          language: d.language === 'hi' || d.language === 'en' ? d.language : 'bn',
          cropName: String(d.cropName || ''),
          variety: String(d.variety || ''),
          landArea: Number(d.landArea) || 1,
          landUnit: VALID_LAND_UNITS.has(String(d.landUnit))
            ? (d.landUnit as YieldPredictionRecord['landUnit'])
            : 'bigha',
          soilType: String(d.soilType || ''),
          irrigationLevel: String(d.irrigationLevel || ''),
          fertilizerRegime: String(d.fertilizerRegime || ''),
          sowingDate: '',
          districtName: String(d.districtName || ''),
          stagesUploaded: [],
          stageThumbnails: [],
          stagesAnalyzed: [],
          projectedYieldPerBighaKg: Number(d.projectedYieldPerBighaKg) || 0,
          projectedTotalYieldKg: Number(d.projectedTotalYieldKg) || 0,
          projectedYieldMinKg: Number(d.projectedYieldMinKg) || 0,
          projectedYieldMaxKg: Number(d.projectedYieldMaxKg) || 0,
          yieldGrade: VALID_YIELD_GRADES.has(String(d.yieldGrade))
            ? (d.yieldGrade as YieldPredictionRecord['yieldGrade'])
            : 'average',
          confidencePercent: Number(d.confidencePercent) || 75,
          estimatedHarvestWindow: String(d.estimatedHarvestWindow || ''),
          weatherImpactSummary: String(d.weatherImpactSummary || ''),
          yieldDrivers: Array.isArray(d.yieldDrivers) ? d.yieldDrivers.map(String) : [],
          yieldBottlenecks: Array.isArray(d.yieldBottlenecks) ? d.yieldBottlenecks.map(String) : [],
          boosterActionPlan: Array.isArray(d.boosterActionPlan)
            ? d.boosterActionPlan.map(String)
            : [],
          audioSummary: String(d.audioSummary || ''),
        };
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function createCloudPestSighting(
  user: User,
  payload: {
    districtName: string;
    cropName: string;
    pestName: string;
    severity: 'early' | 'moderate' | 'severe';
    note?: string;
  }
): Promise<void> {
  if (!user || !user.emailVerified) return;
  const docId = sanitizeDocId(`pest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 'pest');
  const path = `pestSightings/${docId}`;

  const firstToken = (user.displayName || 'Farmer').trim().split(/\s+/)[0] || 'Farmer';
  const reporterName = clampString(firstToken, 1, 60, 'Farmer');

  try {
    await setDoc(doc(db, 'pestSightings', docId), {
      id: docId,
      reporterId: user.uid,
      reporterName,
      districtName: clampString(payload.districtName, 2, 80, 'Regional Zone'),
      cropName: clampString(payload.cropName, 2, 80, 'Crop'),
      pestName: clampString(payload.pestName, 2, 100, 'Pest'),
      severity:
        payload.severity === 'moderate' || payload.severity === 'severe'
          ? payload.severity
          : ('early' as const),
      note: clampString(payload.note, 0, 240, ''),
      visibility: 'regional',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToCloudPestSightings(
  onData: (reports: RegionalPestObservation[]) => void,
  onError: (error: unknown) => void
): () => void {
  const path = 'pestSightings';
  const q = query(collection(db, 'pestSightings'), where('visibility', '==', 'regional'));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: RegionalPestObservation[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          districtName: String(d.districtName || ''),
          cropName: String(d.cropName || ''),
          pestName: String(d.pestName || ''),
          severity:
            d.severity === 'moderate' || d.severity === 'severe' ? d.severity : ('early' as const),
          note: d.note ? String(d.note) : undefined,
          createdAt: toIsoFromTimestamp(d.createdAt) || new Date().toISOString(),
        };
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function syncAllLocalToCloud(params: {
  user: User;
  profileInput: LocalProfileSyncInput;
  diagnoses: DiseaseDiagnosis[];
  yieldPredictions: YieldPredictionRecord[];
}): Promise<{
  uploadedDiagnoses: number;
  uploadedYields: number;
}> {
  const { user, profileInput, diagnoses, yieldPredictions } = params;
  if (!user || !user.emailVerified) {
    return { uploadedDiagnoses: 0, uploadedYields: 0 };
  }

  await upsertCloudUserProfile(user, profileInput);

  // Query existing cloud IDs so we don't needlessly rewrite already-synced records
  const diagPath = `users/${user.uid}/diagnoses`;
  let existingDiagIds = new Set<string>();
  try {
    const diagSnap = await getDocs(
      query(collection(db, 'users', user.uid, 'diagnoses'), where('userId', '==', user.uid))
    );
    existingDiagIds = new Set(diagSnap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, diagPath);
  }

  let uploadedDiagnoses = 0;
  for (const diag of diagnoses.slice(0, 25)) {
    const docId = sanitizeDocId(diag.id, 'diag');
    if (!existingDiagIds.has(docId)) {
      await syncDiagnosisToCloud(user, diag);
      uploadedDiagnoses += 1;
    }
  }

  const yieldPath = `users/${user.uid}/yieldPredictions`;
  let existingYieldIds = new Set<string>();
  try {
    const yieldSnap = await getDocs(
      query(collection(db, 'users', user.uid, 'yieldPredictions'), where('userId', '==', user.uid))
    );
    existingYieldIds = new Set(yieldSnap.docs.map((d) => d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, yieldPath);
  }

  let uploadedYields = 0;
  for (const rec of yieldPredictions.slice(0, 20)) {
    const docId = sanitizeDocId(rec.id, 'yield');
    if (!existingYieldIds.has(docId)) {
      await syncYieldToCloud(user, rec);
      uploadedYields += 1;
    }
  }

  return { uploadedDiagnoses, uploadedYields };
}

export function formatCloudSyncError(error: unknown, lang: AppLanguage): string {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return lang === 'bn'
      ? 'ক্লাউড ডাটাবেজের দৈনিক কোটা পূর্ণ হয়েছে; তবে আপনার সব ডেটা ফোনে নিরাপদে সংরক্ষিত আছে।'
      : lang === 'hi'
      ? 'क्लाउड डेटाबेस की दैनिक सीमा पूरी हो गई है; आपका सारा डेटा फोन में सुरक्षित है।'
      : 'Cloud Firestore free quota reached; all your farm data remains safely saved offline.';
  }
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return lang === 'bn'
      ? 'ক্লাউড অ্যাক্সেস অনুমোদন মেলেনি। পুনরায় গুগল দিয়ে লগইন করে চেষ্টা করুন।'
      : lang === 'hi'
      ? 'क्लाउड अनुमति सत्यापित नहीं हुई। कृपया दोबारा Google लॉगिन करें।'
      : 'Cloud permission check failed. Please sign in with Google again.';
  }
  return lang === 'bn'
    ? 'ক্লাউড সিঙ্ক সাময়িকভাবে ব্যাহত হয়েছে; অফলাইন কপি সংরক্ষিত আছে।'
    : lang === 'hi'
    ? 'क्लाउड सिंक में अस्थायी समस्या है; ऑफलाइन कॉपी सुरक्षित है।'
    : 'Temporary cloud sync issue; your local offline copy is safe.';
}
