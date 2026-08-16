/**
 * 다중 기상 모델 데이터 수집 모듈
 * - KMA: 대한민국 기상청 공공데이터포털 공식 API (단기예보 + 초단기실황)
 * - ECMWF / GFS / ICON: Open-Meteo 글로벌 수치예보 모델
 */

import type {
  WeatherModel,
  ModelWeatherData,
  HourlyDataPoint,
  CurrentWeather,
  OpenMeteoResponse,
  OpenMeteoHourlyRaw,
  OpenMeteoCurrentRaw,
} from "./types";
import { fetchKmaWeatherData } from "./kmaApi";

// ─── Open-Meteo 모델 ID 매핑 ──────────────────────────────────────────────────

const OPEN_METEO_MODEL_IDS: Partial<Record<WeatherModel, string>> = {
  ecmwf: "ecmwf_ifs025",
  gfs: "gfs_seamless",
  icon: "icon_seamless",
  jma: "jma_seamless",
  kma: "kma_seamless",
};

const BASE_URL = "https://api.open-meteo.com/v1/forecast";

const HOURLY_VARIABLES = [
  "temperature_2m",
  "apparent_temperature",
  "precipitation_probability",
  "precipitation",
  "weathercode",
  "windspeed_10m",
  "winddirection_10m",
  "relativehumidity_2m",
].join(",");

const CURRENT_VARIABLES = [
  "temperature_2m",
  "apparent_temperature",
  "precipitation",
  "weathercode",
  "windspeed_10m",
  "winddirection_10m",
  "relativehumidity_2m",
].join(",");

// ─── URL 빌더 ─────────────────────────────────────────────────────────────────

function buildUrl(
  model: WeatherModel,
  latitude: number,
  longitude: number
): string {
  const modelId = OPEN_METEO_MODEL_IDS[model] ?? "ecmwf_seamless";
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    models: modelId,
    hourly: HOURLY_VARIABLES,
    current: CURRENT_VARIABLES,
    timezone: "Asia/Seoul",
    forecast_days: "3",
    past_hours: "6",
    wind_speed_unit: "ms",
  });
  return `${BASE_URL}?${params.toString()}`;
}

// ─── 정규화 (Normalize) ───────────────────────────────────────────────────────

/** 강수확률(%)이 누락된 모델(예: 일본 JMA)의 경우 강수량, 날씨코드, 습도를 기반으로 강수확률 추정 */
function estimatePrecipProbability(
  prob: number | null | undefined,
  precip: number | null | undefined,
  weatherCode: number | null | undefined,
  humidity: number | null | undefined
): number | null {
  if (prob !== null && prob !== undefined) {
    return Math.round(prob);
  }

  const p = precip ?? 0;
  if (p >= 5.0) return 100;
  if (p >= 2.0) return 90;
  if (p >= 1.0) return 80;
  if (p >= 0.5) return 70;
  if (p >= 0.1) return 60;
  if (p > 0) return 50;

  const code = weatherCode ?? 0;
  if (code >= 95) return 85; // 뇌우
  if (code >= 80) return 75; // 소나기
  if (code >= 70) return 70; // 눈
  if (code >= 60) return 65; // 비
  if (code >= 50) return 50; // 이슬비
  if (code === 3) {
    // 흐림 시 습도 기반 (10~30%)
    const h = humidity ?? 60;
    return Math.max(10, Math.min(30, Math.round((h - 40) * 0.5)));
  }
  if (code === 2) return 10; // 구름많음
  return 0; // 맑음
}

function normalizeHourly(hourly: OpenMeteoHourlyRaw): HourlyDataPoint[] {
  return hourly.time.map((time, i) => {
    const rawProb = hourly.precipitation_probability[i] ?? null;
    const precip = hourly.precipitation[i] ?? null;
    const weatherCode = hourly.weathercode[i] ?? null;
    const humidity = hourly.relativehumidity_2m[i] ?? null;

    const precipProbability = estimatePrecipProbability(
      rawProb,
      precip,
      weatherCode,
      humidity
    );

    return {
      time,
      temperature: hourly.temperature_2m[i] ?? null,
      apparentTemp: hourly.apparent_temperature[i] ?? null,
      precipProbability,
      precipitation: precip,
      weatherCode,
      windSpeed: hourly.windspeed_10m[i] ?? null,
      windDirection: hourly.winddirection_10m[i] ?? null,
      humidity,
    };
  });
}

function normalizeCurrent(current: OpenMeteoCurrentRaw): CurrentWeather {
  return {
    temperature: current.temperature_2m ?? null,
    apparentTemp: current.apparent_temperature ?? null,
    precipitation: current.precipitation ?? null,
    weatherCode: current.weathercode ?? null,
    windSpeed: current.windspeed_10m ?? null,
    windDirection: current.winddirection_10m ?? null,
    humidity: current.relativehumidity_2m ?? null,
  };
}

// ─── 단일 Open-Meteo 모델 Fetch ───────────────────────────────────────────────

async function fetchOpenMeteoModel(
  model: WeatherModel,
  latitude: number,
  longitude: number
): Promise<ModelWeatherData | null> {
  const url = buildUrl(model, latitude, longitude);

  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      console.error(
        `[openMeteo] ${model} fetch failed: ${res.status} ${res.statusText}`
      );
      return null;
    }

    const json = (await res.json()) as OpenMeteoResponse;

    if (!json.hourly || !json.current) {
      console.warn(`[openMeteo] ${model} returned incomplete data`);
      return null;
    }

    return {
      model,
      fetchedAt: new Date().toISOString(),
      current: normalizeCurrent(json.current),
      hourly: normalizeHourly(json.hourly),
    };
  } catch (err) {
    console.error(`[openMeteo] ${model} error:`, err);
    return null;
  }
}

// ─── 전체 5개 모델 병렬 Fetch (한국 기상청 공식 + 글로벌 4종) ───────────────────

export async function fetchAllModels(
  latitude: number,
  longitude: number
): Promise<ModelWeatherData[]> {
  // 1. 한국 기상청(KMA) 공식 API 우선 호출
  const kmaPromise = fetchKmaWeatherData(latitude, longitude).then(async (kmaData) => {
    if (kmaData) return kmaData;
    // KMA 공식 실패 시 Open-Meteo 폴백 시도
    return fetchOpenMeteoModel("kma", latitude, longitude);
  });

  // 2. Open-Meteo 글로벌 4개 모델 호출 (ECMWF, GFS, ICON, JMA)
  const ecmwfPromise = fetchOpenMeteoModel("ecmwf", latitude, longitude);
  const gfsPromise = fetchOpenMeteoModel("gfs", latitude, longitude);
  const iconPromise = fetchOpenMeteoModel("icon", latitude, longitude);
  const jmaPromise = fetchOpenMeteoModel("jma", latitude, longitude);

  // 병렬 실행
  const [kmaResult, ecmwfResult, gfsResult, iconResult, jmaResult] = await Promise.allSettled([
    kmaPromise,
    ecmwfPromise,
    gfsPromise,
    iconPromise,
    jmaPromise,
  ]);

  const modelResults: (ModelWeatherData | null)[] = [
    kmaResult.status === "fulfilled" ? kmaResult.value : null,
    ecmwfResult.status === "fulfilled" ? ecmwfResult.value : null,
    gfsResult.status === "fulfilled" ? gfsResult.value : null,
    iconResult.status === "fulfilled" ? iconResult.value : null,
    jmaResult.status === "fulfilled" ? jmaResult.value : null,
  ];

  const successful: ModelWeatherData[] = modelResults.filter(
    (m): m is ModelWeatherData => m !== null
  );

  if (successful.length === 0) {
    throw new Error(
      "모든 기상 모델 API 요청이 실패했습니다. 잠시 후 다시 시도해 주세요."
    );
  }

  return successful;
}
