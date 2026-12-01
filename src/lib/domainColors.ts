import { CropFeatureRouteId } from '../types/agri';

export type AgriDomainKey = 'crops' | 'weather' | 'alert' | 'yield' | 'voice';

export interface DomainColorTheme {
  key: AgriDomainKey;
  hex: string;
  iconBgClass: string;
  iconTextClass: string;
  surfaceTintClass: string;
  borderTintClass: string;
  buttonBgClass: string;
  buttonHoverClass: string;
  progressFillClass: string;
  label: {
    bn: string;
    hi: string;
    en: string;
  };
}

/**
 * Semantic color coding for Bangladeshi farmers:
 * - crops (সবুজ): ফসলের পরিচর্যা ও বৃদ্ধি
 * - weather (আকাশি নীল): আবহাওয়া ও সেচ
 * - alert (কমলা/অ্যাম্বার): রোগ শনাক্ত ও বালাই সতর্কতা
 * - yield (সোনালী/অলিভ): ফলন, পয়েন্ট ও ব্যাজ
 * - voice (টিল): ভয়েস কমান্ড ও অডিও গাইড
 */
export const AGRI_DOMAIN_COLORS: Record<AgriDomainKey, DomainColorTheme> = {
  crops: {
    key: 'crops',
    hex: '#2E7D32',
    iconBgClass: 'bg-[#E8F5E9]',
    iconTextClass: 'text-[#1B5E20]',
    surfaceTintClass: 'bg-[#F1F8E9]',
    borderTintClass: 'border-[#2E7D32]/25',
    buttonBgClass: 'bg-[#2E7D32]',
    buttonHoverClass: 'hover:bg-[#1B5E20]',
    progressFillClass: 'bg-[#2E7D32]',
    label: {
      bn: 'ফসল ও সবুজ যত্ন',
      hi: 'फसल और देखभाल',
      en: 'Crops & Care',
    },
  },
  weather: {
    key: 'weather',
    hex: '#0369A1',
    iconBgClass: 'bg-[#E0F2FE]',
    iconTextClass: 'text-[#075985]',
    surfaceTintClass: 'bg-[#F0F9FF]',
    borderTintClass: 'border-[#0369A1]/25',
    buttonBgClass: 'bg-[#0369A1]',
    buttonHoverClass: 'hover:bg-[#075985]',
    progressFillClass: 'bg-[#0369A1]',
    label: {
      bn: 'আবহাওয়া ও পানি',
      hi: 'मौसम और सिंचाई',
      en: 'Weather & Water',
    },
  },
  alert: {
    key: 'alert',
    hex: '#B45309',
    iconBgClass: 'bg-[#FEF3C7]',
    iconTextClass: 'text-[#92400E]',
    surfaceTintClass: 'bg-[#FFFBEB]',
    borderTintClass: 'border-[#B45309]/30',
    buttonBgClass: 'bg-[#B45309]',
    buttonHoverClass: 'hover:bg-[#92400E]',
    progressFillClass: 'bg-[#D97706]',
    label: {
      bn: 'রোগ ও স্প্রে সতর্কতা',
      hi: 'रोग व सुरक्षा अलर्ट',
      en: 'Disease & Caution',
    },
  },
  yield: {
    key: 'yield',
    hex: '#854D0E',
    iconBgClass: 'bg-[#FEF9C3]',
    iconTextClass: 'text-[#713F12]',
    surfaceTintClass: 'bg-[#FEFCE8]',
    borderTintClass: 'border-[#CA8A04]/30',
    buttonBgClass: 'bg-[#A16207]',
    buttonHoverClass: 'hover:bg-[#854D0E]',
    progressFillClass: 'bg-[#CA8A04]',
    label: {
      bn: 'ফলন ও পুরস্কার',
      hi: 'उपज व पुरस्कार',
      en: 'Yield & Rewards',
    },
  },
  voice: {
    key: 'voice',
    hex: '#0F766E',
    iconBgClass: 'bg-[#CCFBF1]',
    iconTextClass: 'text-[#115E59]',
    surfaceTintClass: 'bg-[#F0FDFA]',
    borderTintClass: 'border-[#0F766E]/25',
    buttonBgClass: 'bg-[#0F766E]',
    buttonHoverClass: 'hover:bg-[#115E59]',
    progressFillClass: 'bg-[#0F766E]',
    label: {
      bn: 'ভয়েস ও অডিও গাইড',
      hi: 'वॉयस व ऑडियो गाइड',
      en: 'Voice & Audio',
    },
  },
};

export const SUB_ROUTE_DOMAIN_MAP: Record<CropFeatureRouteId, AgriDomainKey> = {
  'cultivation-tips': 'crops',
  'crop-calendar': 'crops',
  'disease-scanner': 'alert',
  'yield-pest-radar': 'yield',
  'field-assistant': 'weather',
};
