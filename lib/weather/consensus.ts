/**
 * 앙상블 합의 엔진 (Consensus Engine)
 *
 * 여러 기상 모델 데이터를 받아:
 * 1. 기온/체감온도/풍속 → 중간값(Median) & 산술평균(Mean)
 * 2. 강수확률 → 단순 평균
 * 3. 날씨 상태(weatherCode) → 최빈값(Mode), 강수확률 평균 60% 이상이면 비/눈 우선
 * 4. 신뢰도(Spread Score) → 모델 간 최고-최저 기온 편차(ΔT)
 */

import type {
  ModelWeatherData,
  WeatherConsensus,
  ConsensusCurrent,
  ConsensusHourlyPoint,
  ReliabilityScore,
  ReliabilityLevel,
  WeatherModel,
} from "./types";
import { getWeatherCodeInfo } from "./types";

// ─── 수학 유틸리티 ─────────────────────────────────────────────────────────────

/** null을 제거한 숫자 배열 반환 */
function defined(values: (number | null)[]): number[] {
  return values.filter((v): v is number => v !== null);
}

/** 산술 평균 */
function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** 중간값 (Median) */
function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/** 최빈값 (Mode) — 동률이면 가장 작은 값 반환 */
function mode(values: number[]): number | null {
  if (values.length === 0) return null;
  const freq = new Map<number, number>();
  for (const v of values) freq.set(v, (freq.get(v) ?? 0) + 1);
  let maxFreq = 0;
  let modeVal = values[0];
  for (const [val, count] of freq) {
    if (count > maxFreq || (count === maxFreq && val < modeVal)) {
      maxFreq = count;
      modeVal = val;
    }
  }
  return modeVal;
}

/** 소수점 1자리 반올림 */
function round1(v: number | null): number | null {
  return v !== null ? Math.round(v * 10) / 10 : null;
}

// ─── 신뢰도 계산 ───────────────────────────────────────────────────────────────

function calcReliability(
  temps: number[],
  availableModels: number
): ReliabilityScore {
  if (temps.length < 2) {
    return {
      level: "very_high",
      deltaT: 0,
      label: "데이터 부족",
      labelEn: "Insufficient data",
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800",
      availableModels,
    };
  }

  const deltaT = Math.max(...temps) - Math.min(...temps);
  let level: ReliabilityLevel;
  let label: string;
  let labelEn: string;
  let color: string;
  let bgColor: string;

  if (deltaT <= 1.5) {
    level = "very_high";
    label = "신뢰도 매우 높음";
    labelEn = "Very High Confidence";
    color = "text-emerald-600 dark:text-emerald-400";
    bgColor = "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800";
  } else if (deltaT <= 3.0) {
    level = "moderate";
    label = "신뢰도 보통";
    labelEn = "Moderate Confidence";
    color = "text-amber-600 dark:text-amber-400";
    bgColor = "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800";
  } else {
    level = "low";
    label = "예보 불일치 · 급변 주의";
    labelEn = "Low Confidence · Caution";
    color = "text-red-600 dark:text-red-400";
    bgColor = "bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800";
  }

  return {
    level,
    deltaT: Math.round(deltaT * 10) / 10,
    label,
    labelEn,
    color,
    bgColor,
    availableModels,
  };
}

// ─── 날씨 코드 결정 (Mode + 강수확률 60% 규칙) ────────────────────────────────

/** WMO 코드에서 '비' 계열인지 확인 */
function isRainyCode(code: number): boolean {
  return getWeatherCodeInfo(code).isRainy;
}
function isSnowyCode(code: number): boolean {
  return getWeatherCodeInfo(code).isSnowy;
}

function resolveWeatherCode(
  codes: number[],
  avgPrecipProb: number | null
): number | null {
  if (codes.length === 0) return null;
  const modeCode = mode(codes)!;

  // 강수확률 평균 60% 이상이면 비/눈 우선 판정
  if (avgPrecipProb !== null && avgPrecipProb >= 60) {
    // 어느 모델이든 비 코드가 하나라도 있으면 그 모델들 중 최빈값
    const rainCodes = codes.filter(isRainyCode);
    const snowCodes = codes.filter(isSnowyCode);
    if (rainCodes.length > 0) return mode(rainCodes)!;
    if (snowCodes.length > 0) return mode(snowCodes)!;
  }

  return modeCode;
}

// ─── 브리핑 문자열 생성 ────────────────────────────────────────────────────────

function buildBriefing(
  models: ModelWeatherData[],
  avgPrecipProb: number | null
): { briefing: string; briefingEn: string } {
  const n = models.length;
  const modelNames = models.map((m) => m.model);

  // 다음 12시간 내 비를 예보하는 모델 수 계산
  const now = Date.now();
  const in12h = now + 12 * 60 * 60 * 1000;

  const rainModelCount = models.filter((m) => {
    const upcoming = m.hourly.filter((h) => {
      const t = new Date(h.time).getTime();
      return t >= now && t <= in12h;
    });
    return upcoming.some(
      (h) => h.weatherCode !== null && isRainyCode(h.weatherCode)
    );
  }).length;

  if (rainModelCount > 0) {
    const briefing = `주요 ${n}개 기상 모델 중 ${rainModelCount}개가 앞으로 12시간 내 비를 예보하고 있어요.`;
    const briefingEn = `${rainModelCount} of ${n} models forecast rain in the next 12 hours.`;
    return { briefing, briefingEn };
  }

  if (avgPrecipProb !== null && avgPrecipProb > 30) {
    return {
      briefing: `강수확률 평균 ${Math.round(avgPrecipProb)}%로 우산을 챙기는 것이 좋겠어요.`,
      briefingEn: `Average precipitation probability is ${Math.round(avgPrecipProb)}%. Consider bringing an umbrella.`,
    };
  }

  const _ = modelNames; // 미사용 경고 방지
  return {
    briefing: `${n}개 모델이 대체로 일치하는 맑은 날씨를 예보하고 있어요.`,
    briefingEn: `${n} models agree on mostly clear weather ahead.`,
  };
}

// ─── Current 앙상블 ────────────────────────────────────────────────────────────

function buildConsensusCurrent(models: ModelWeatherData[]): ConsensusCurrent {
  const temps = defined(models.map((m) => m.current.temperature));
  const apparentTemps = defined(models.map((m) => m.current.apparentTemp));
  const windSpeeds = defined(models.map((m) => m.current.windSpeed));
  const precipProbs = defined(models.map((m) => {
    // current에는 강수확률이 없으므로 현재 시각과 가장 가까운 hourly 값 사용
    const nowMs = Date.now();
    let nearestPoint: (typeof m.hourly)[0] | undefined;
    let minDiff = Infinity;
    for (const h of m.hourly) {
      const diff = Math.abs(new Date(h.time).getTime() - nowMs);
      if (diff < minDiff) {
        minDiff = diff;
        nearestPoint = h;
      }
    }
    return nearestPoint?.precipProbability ?? null;
  }));
  const precipAmounts = defined(models.map((m) => m.current.precipitation));
  const weatherCodes = defined(
    models.map((m) => m.current.weatherCode)
  ) as number[];

  const meanPrecipProb = mean(precipProbs);
  const meanPrecipitation = mean(precipAmounts);
  const weatherCode = resolveWeatherCode(weatherCodes, meanPrecipProb);
  const codeInfo = getWeatherCodeInfo(weatherCode);
  const reliability = calcReliability(temps, models.length);
  const { briefing, briefingEn } = buildBriefing(models, meanPrecipProb);

  return {
    meanTemp: round1(mean(temps)),
    medianTemp: round1(median(temps)),
    meanApparentTemp: round1(mean(apparentTemps)),
    meanPrecipProb: round1(meanPrecipProb),
    meanPrecipitation: round1(meanPrecipitation),
    meanWindSpeed: round1(mean(windSpeeds)),
    weatherCode,
    weatherDescription: codeInfo.description,
    weatherDescriptionEn: codeInfo.descriptionEn,
    reliability,
    briefing,
    briefingEn,
  };
}

// ─── Hourly 앙상블 (다음 48시간) ──────────────────────────────────────────────

function buildConsensusHourly(
  models: ModelWeatherData[]
): ConsensusHourlyPoint[] {
  if (models.length === 0) return [];

  // 기준 모델(KMA 우선, 없으면 첫 번째)의 시간 슬롯 사용
  const reference =
    models.find((m) => m.model === "kma") ?? models[0];

  const now = Date.now();
  // 과거 3시간 (3시간 전 정시부터 포함)
  const past3h = now - 3.5 * 60 * 60 * 1000;
  const in48h = now + 48 * 60 * 60 * 1000;

  // 과거 3시간 ~ 향후 48시간의 시간 슬롯 필터링
  // 가능한 모든 모델의 시간 슬롯을 합쳐서 누락 없이 정렬
  const allTimeSet = new Set<string>();
  for (const m of models) {
    for (const h of m.hourly) {
      const t = new Date(h.time).getTime();
      if (t >= past3h && t <= in48h) {
        allTimeSet.add(h.time);
      }
    }
  }

  const timeSlots = Array.from(allTimeSet).sort((a, b) => a.localeCompare(b));

  return timeSlots.map((time) => {
    const modelValues: Partial<Record<WeatherModel, number | null>> = {};
    const modelPrecipProbs: Partial<Record<WeatherModel, number | null>> = {};
    const modelPrecipAmounts: Partial<Record<WeatherModel, number | null>> = {};
    const temps: number[] = [];
    const apparentTemps: number[] = [];
    const precipProbs: number[] = [];
    const precipAmounts: number[] = [];
    const windSpeeds: number[] = [];
    const weatherCodes: number[] = [];

    for (const m of models) {
      const point = m.hourly.find((h) => h.time === time);
      if (!point) continue;

      modelValues[m.model] = point.temperature;
      modelPrecipProbs[m.model] = point.precipProbability;
      modelPrecipAmounts[m.model] = point.precipitation;

      if (point.temperature !== null) temps.push(point.temperature);
      if (point.apparentTemp !== null) apparentTemps.push(point.apparentTemp);
      if (point.precipProbability !== null)
        precipProbs.push(point.precipProbability);
      if (point.precipitation !== null)
        precipAmounts.push(point.precipitation);
      if (point.windSpeed !== null) windSpeeds.push(point.windSpeed);
      if (point.weatherCode !== null) weatherCodes.push(point.weatherCode);
    }

    const meanPrecipProb = mean(precipProbs);
    const meanPrecip = mean(precipAmounts);

    return {
      time,
      meanTemp: round1(mean(temps)),
      medianTemp: round1(median(temps)),
      meanApparentTemp: round1(mean(apparentTemps)),
      meanPrecipProb: round1(meanPrecipProb),
      meanPrecipitation: round1(meanPrecip),
      meanWindSpeed: round1(mean(windSpeeds)),
      weatherCode: resolveWeatherCode(weatherCodes, meanPrecipProb),
      modelValues,
      modelPrecipProbs,
      modelPrecipAmounts,
    };
  });
}

// ─── 메인 엔트리 ──────────────────────────────────────────────────────────────

export function buildConsensus(
  models: ModelWeatherData[],
  latitude: number,
  longitude: number,
  locationName?: string
): WeatherConsensus {
  if (models.length === 0) {
    throw new Error("앙상블 계산을 위한 모델 데이터가 없습니다.");
  }

  return {
    latitude,
    longitude,
    locationName,
    computedAt: new Date().toISOString(),
    models,
    current: buildConsensusCurrent(models),
    hourly: buildConsensusHourly(models),
  };
}
