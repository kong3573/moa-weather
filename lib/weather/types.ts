// ─── Model Identifiers ───────────────────────────────────────────────────────

export type WeatherModel = "kma" | "ecmwf" | "gfs" | "icon" | "jma";

export interface ModelMeta {
  id: WeatherModel;
  name: string;       // 한국어
  nameEn: string;     // English
  shortName: string;  // 표 약어
  color: string;      // Hex 차트 색상
  flag: string;       // 국기 이모지
}

export const MODEL_META: Record<WeatherModel, ModelMeta> = {
  kma: {
    id: "kma",
    name: "한국 기상청",
    nameEn: "KMA",
    shortName: "KMA",
    color: "#3B82F6",
    flag: "🇰🇷",
  },
  ecmwf: {
    id: "ecmwf",
    name: "유럽(ECMWF)",
    nameEn: "ECMWF",
    shortName: "ECM",
    color: "#10B981",
    flag: "🇪🇺",
  },
  gfs: {
    id: "gfs",
    name: "미국(GFS)",
    nameEn: "GFS",
    shortName: "GFS",
    color: "#F59E0B",
    flag: "🇺🇸",
  },
  icon: {
    id: "icon",
    name: "독일(ICON)",
    nameEn: "ICON",
    shortName: "ICON",
    color: "#8B5CF6",
    flag: "🇩🇪",
  },
  jma: {
    id: "jma",
    name: "일본(JMA)",
    nameEn: "JMA",
    shortName: "JMA",
    color: "#EC4899",
    flag: "🇯🇵",
  },
};

export const ALL_MODELS: WeatherModel[] = ["kma", "ecmwf", "gfs", "icon", "jma"];

// ─── Raw API Response from Open-Meteo ────────────────────────────────────────

export interface OpenMeteoHourlyRaw {
  time: string[];                         // ISO 8601 strings
  temperature_2m: (number | null)[];
  apparent_temperature: (number | null)[];
  precipitation_probability: (number | null)[];
  precipitation: (number | null)[];
  weathercode: (number | null)[];
  windspeed_10m: (number | null)[];
  winddirection_10m: (number | null)[];
  relativehumidity_2m: (number | null)[];
}

export interface OpenMeteoCurrentRaw {
  time: string;
  temperature_2m: number | null;
  apparent_temperature: number | null;
  precipitation: number | null;
  weathercode: number | null;
  windspeed_10m: number | null;
  winddirection_10m: number | null;
  relativehumidity_2m: number | null;
}

export interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: OpenMeteoCurrentRaw;
  hourly?: OpenMeteoHourlyRaw;
}

// ─── Normalized Per-Model Data ────────────────────────────────────────────────

export interface HourlyDataPoint {
  time: string;          // ISO 8601
  temperature: number | null;
  apparentTemp: number | null;
  precipProbability: number | null;
  precipitation: number | null;
  weatherCode: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  humidity: number | null;
}

export interface CurrentWeather {
  temperature: number | null;
  apparentTemp: number | null;
  precipitation: number | null;
  weatherCode: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  humidity: number | null;
}

export interface ModelWeatherData {
  model: WeatherModel;
  fetchedAt: string;       // ISO 8601
  current: CurrentWeather;
  hourly: HourlyDataPoint[];
}

// ─── Consensus Engine Output ──────────────────────────────────────────────────

export type ReliabilityLevel =
  | "very_high"   // ΔT ≤ 1.5°C  → 초록
  | "moderate"    // 1.6°C ~ 3.0°C → 노랑
  | "low";        // ΔT > 3.0°C  → 주황/빨강

export interface ReliabilityScore {
  level: ReliabilityLevel;
  deltaT: number;           // 모델 간 최고·최저 기온 편차
  label: string;            // 한국어 레이블
  labelEn: string;
  color: string;            // Tailwind token (배지 색)
  bgColor: string;
  availableModels: number;  // 실제 데이터 있는 모델 수
}

export interface ConsensusHourlyPoint {
  time: string;
  meanTemp: number | null;
  medianTemp: number | null;
  meanApparentTemp: number | null;
  meanPrecipProb: number | null;
  meanPrecipitation: number | null; // 예상 강수량 (mm)
  meanWindSpeed: number | null;
  weatherCode: number | null;  // 최빈값
  modelValues: Partial<Record<WeatherModel, number | null>>;  // 기온 차트용
  modelPrecipProbs: Partial<Record<WeatherModel, number | null>>; // 강수확률 차트용
  modelPrecipAmounts: Partial<Record<WeatherModel, number | null>>; // 강수량 차트용
}

export interface ConsensusCurrent {
  meanTemp: number | null;
  medianTemp: number | null;
  meanApparentTemp: number | null;
  meanPrecipProb: number | null;
  meanPrecipitation: number | null; // 예상 강수량 (mm)
  meanWindSpeed: number | null;
  weatherCode: number | null;
  weatherDescription: string;
  weatherDescriptionEn: string;
  reliability: ReliabilityScore;
  briefing: string;          // "주요 4개 기상 모델 중 3개가 15시 비를 예보하고 있어요."
  briefingEn: string;
}

export interface WeatherConsensus {
  latitude: number;
  longitude: number;
  locationName?: string;
  computedAt: string;
  models: ModelWeatherData[];
  current: ConsensusCurrent;
  hourly: ConsensusHourlyPoint[];   // 다음 48시간
}

// ─── Weather Code Mapping ─────────────────────────────────────────────────────
// WMO Weather interpretation codes (WW)

export interface WeatherCodeInfo {
  description: string;
  descriptionEn: string;
  icon: string;           // Lucide icon name
  isRainy: boolean;
  isSnowy: boolean;
}

export const WEATHER_CODE_MAP: Record<number, WeatherCodeInfo> = {
  0:  { description: "맑음",            descriptionEn: "Clear sky",          icon: "Sun",          isRainy: false, isSnowy: false },
  1:  { description: "대체로 맑음",     descriptionEn: "Mainly clear",       icon: "SunDim",       isRainy: false, isSnowy: false },
  2:  { description: "구름 조금",       descriptionEn: "Partly cloudy",      icon: "CloudSun",     isRainy: false, isSnowy: false },
  3:  { description: "흐림",            descriptionEn: "Overcast",           icon: "Cloud",        isRainy: false, isSnowy: false },
  45: { description: "안개",            descriptionEn: "Fog",                icon: "CloudFog",     isRainy: false, isSnowy: false },
  48: { description: "착빙성 안개",     descriptionEn: "Depositing rime fog",icon: "CloudFog",     isRainy: false, isSnowy: false },
  51: { description: "가벼운 이슬비",   descriptionEn: "Light drizzle",      icon: "CloudDrizzle", isRainy: true,  isSnowy: false },
  53: { description: "이슬비",          descriptionEn: "Moderate drizzle",   icon: "CloudDrizzle", isRainy: true,  isSnowy: false },
  55: { description: "강한 이슬비",     descriptionEn: "Dense drizzle",      icon: "CloudDrizzle", isRainy: true,  isSnowy: false },
  61: { description: "가벼운 비",       descriptionEn: "Slight rain",        icon: "CloudRain",    isRainy: true,  isSnowy: false },
  63: { description: "비",              descriptionEn: "Moderate rain",      icon: "CloudRain",    isRainy: true,  isSnowy: false },
  65: { description: "강한 비",         descriptionEn: "Heavy rain",         icon: "CloudRain",    isRainy: true,  isSnowy: false },
  71: { description: "가벼운 눈",       descriptionEn: "Slight snowfall",    icon: "CloudSnow",    isRainy: false, isSnowy: true  },
  73: { description: "눈",              descriptionEn: "Moderate snowfall",  icon: "CloudSnow",    isRainy: false, isSnowy: true  },
  75: { description: "강한 눈",         descriptionEn: "Heavy snowfall",     icon: "CloudSnow",    isRainy: false, isSnowy: true  },
  77: { description: "싸락눈",          descriptionEn: "Snow grains",        icon: "CloudSnow",    isRainy: false, isSnowy: true  },
  80: { description: "소나기",          descriptionEn: "Slight showers",     icon: "CloudRain",    isRainy: true,  isSnowy: false },
  81: { description: "소나기",          descriptionEn: "Moderate showers",   icon: "CloudRain",    isRainy: true,  isSnowy: false },
  82: { description: "강한 소나기",     descriptionEn: "Violent showers",    icon: "CloudRain",    isRainy: true,  isSnowy: false },
  85: { description: "눈 소나기",       descriptionEn: "Slight snow showers",icon: "CloudSnow",    isRainy: false, isSnowy: true  },
  86: { description: "강한 눈 소나기",  descriptionEn: "Heavy snow showers", icon: "CloudSnow",    isRainy: false, isSnowy: true  },
  95: { description: "뇌우",            descriptionEn: "Thunderstorm",       icon: "CloudLightning",isRainy: true, isSnowy: false },
  96: { description: "뇌우(우박)",      descriptionEn: "Thunderstorm w/ hail",icon:"CloudLightning",isRainy: true, isSnowy: false },
  99: { description: "강한 뇌우(우박)", descriptionEn: "Thunderstorm w/ heavy hail",icon:"CloudLightning",isRainy: true,isSnowy: false },
};

export function getWeatherCodeInfo(code: number | null): WeatherCodeInfo {
  if (code === null) return WEATHER_CODE_MAP[0];
  return (
    WEATHER_CODE_MAP[code] ?? {
      description: "알 수 없음",
      descriptionEn: "Unknown",
      icon: "HelpCircle",
      isRainy: false,
      isSnowy: false,
    }
  );
}

// ─── API Request Params ───────────────────────────────────────────────────────

export interface WeatherRequestParams {
  latitude: number;
  longitude: number;
  locationName?: string;
}

export interface CachedEntry<T> {
  data: T;
  expiresAt: number;  // Unix ms
}
