/**
 * 대한민국 기상청(KMA) 단기예보 & 초단기실황 공식 API 연동 모듈
 */

import { dfs_xy_conv } from "./kmaCoord";
import type { ModelWeatherData, HourlyDataPoint, CurrentWeather } from "./types";

interface KmaItem {
  baseDate: string;
  baseTime: string;
  category: string;
  fcstDate?: string;
  fcstTime?: string;
  fcstValue?: string;
  obsrValue?: string;
  nx: number;
  ny: number;
}

interface KmaResponse {
  response: {
    header: {
      resultCode: string;
      resultMsg: string;
    };
    body?: {
      dataType: string;
      items: {
        item: KmaItem[];
      };
      totalCount: number;
    };
  };
}

/** SKY, PTY 값을 WMO 날씨 코드로 변환 */
function kmaWeatherCodeToWmo(sky: number, pty: number): number {
  if (pty === 1) return 61; // 비
  if (pty === 2) return 68; // 비/눈
  if (pty === 3) return 71; // 눈
  if (pty === 4) return 80; // 소나기
  if (pty === 5) return 51; // 빗방울
  if (pty === 6) return 68; // 빗방울눈날림
  if (pty === 7) return 77; // 눈날림

  // pty === 0
  if (sky === 1) return 0; // 맑음
  if (sky === 3) return 2; // 구름많음
  if (sky === 4) return 3; // 흐림
  return 0;
}

/** 체감온도 간이 계산 (기온 T °C, 풍속 W m/s, 습도 RH %) */
function calculateApparentTemp(t: number, wMs: number, rh: number): number {
  if (t <= 10 && wMs >= 1.3) {
    // 겨울철 체감온도
    return (
      13.12 +
      0.6215 * t -
      11.37 * Math.pow(wMs, 0.16) +
      0.3965 * Math.pow(wMs, 0.16) * t
    );
  }
  // 여름/평상시 온열지수 체감온도
  const tw =
    t * Math.atan(0.151977 * Math.pow(rh + 8.313659, 0.5)) +
    Math.atan(t + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
    4.686035;
  return -0.2442 + 0.55399 * tw + 0.45535 * t - 0.0022 * Math.pow(tw, 2) + 0.00278 * tw * t + 3.0;
}

/** KST 기준 날짜/시간 컴포넌트 안전하게 추출 */
function getKstDateInfo(date = new Date()): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) =>
    parseInt(parts.find((p) => p.type === type)?.value || "0", 10);
  let hour = get("hour");
  if (hour === 24) hour = 0;
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour,
    minute: get("minute"),
  };
}

/** 초단기실황 base_date, base_time 계산 */
function getUltraSrtNcstBase(date = new Date()): { baseDate: string; baseTime: string } {
  const kst = getKstDateInfo(date);
  const d = new Date(Date.UTC(kst.year, kst.month - 1, kst.day, kst.hour, kst.minute));
  // 실황은 매시간 40분 이후 발표 (45분 전이면 1시간 전 조회)
  if (kst.minute < 45) {
    d.setUTCHours(d.getUTCHours() - 1);
  }
  const yr = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dy = String(d.getUTCDate()).padStart(2, "0");
  const hr = String(d.getUTCHours()).padStart(2, "0");
  return { baseDate: `${yr}${mo}${dy}`, baseTime: `${hr}00` };
}

/** 단기예보 base_date, base_time 계산 */
function getVilageFcstBase(date = new Date()): { baseDate: string; baseTime: string } {
  const kst = getKstDateInfo(date);
  const baseHours = [2, 5, 8, 11, 14, 17, 20, 23];
  const d = new Date(Date.UTC(kst.year, kst.month - 1, kst.day, kst.hour, kst.minute));

  let foundHour: number | null = null;
  for (let i = baseHours.length - 1; i >= 0; i--) {
    const h = baseHours[i];
    // 각 발표시각 10분 이후부터 조회 가능
    if (kst.hour > h || (kst.hour === h && kst.minute >= 10)) {
      foundHour = h;
      break;
    }
  }

  if (foundHour === null) {
    d.setUTCDate(d.getUTCDate() - 1);
    foundHour = 23;
  }

  const yr = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dy = String(d.getUTCDate()).padStart(2, "0");
  const hr = String(foundHour).padStart(2, "0");
  return { baseDate: `${yr}${mo}${dy}`, baseTime: `${hr}00` };
}

/** serviceKey URL 안전 포맷 */
function formatServiceKey(key: string): string {
  try {
    const decoded = decodeURIComponent(key);
    return encodeURIComponent(decoded);
  } catch {
    return key;
  }
}

/** 초단기실황 조회 */
async function fetchUltraSrtNcst(
  serviceKey: string,
  nx: number,
  ny: number
): Promise<CurrentWeather | null> {
  const { baseDate, baseTime } = getUltraSrtNcstBase();
  const encodedKey = formatServiceKey(serviceKey);
  const url = `https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst?serviceKey=${encodedKey}&numOfRows=100&pageNo=1&dataType=JSON&base_date=${baseDate}&base_time=${baseTime}&nx=${nx}&ny=${ny}`;

  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!res.ok) {
      console.warn(`[KMA Ncst HTTP Error] status: ${res.status}`);
      return null;
    }
    const data: KmaResponse = await res.json();
    if (data.response?.header?.resultCode !== "00" || !data.response?.body?.items?.item) {
      console.warn(`[KMA Ncst API Error] ${data.response?.header?.resultCode}: ${data.response?.header?.resultMsg}`);
      return null;
    }

    const items = data.response.body.items.item;
    let temp: number | null = null;
    let humidity: number | null = null;
    let windSpeed: number | null = null;
    let windDir: number | null = null;
    let precip: number | null = null;
    let pty = 0;

    for (const item of items) {
      const val = parseFloat(item.obsrValue ?? "0");
      switch (item.category) {
        case "T1H":
          temp = val;
          break;
        case "REH":
          humidity = val;
          break;
        case "WSD":
          windSpeed = Math.round(val * 10) / 10; // m/s
          break;
        case "VEC":
          windDir = val;
          break;
        case "RN1":
          precip = val;
          break;
        case "PTY":
          pty = parseInt(item.obsrValue ?? "0", 10);
          break;
      }
    }

    const apparentTemp =
      temp !== null && windSpeed !== null && humidity !== null
        ? Math.round(calculateApparentTemp(temp, windSpeed, humidity) * 10) / 10
        : temp;

    return {
      temperature: temp,
      apparentTemp,
      precipitation: precip,
      weatherCode: kmaWeatherCodeToWmo(1, pty), // 실황은 SKY가 없으므로 PTY 기반 판정
      windSpeed,
      windDirection: windDir,
      humidity,
    };
  } catch (err) {
    console.warn("[KMA fetchUltraSrtNcst Error]", err);
    return null;
  }
}

/** 단기예보 조회 */
async function fetchVilageFcst(
  serviceKey: string,
  nx: number,
  ny: number
): Promise<HourlyDataPoint[]> {
  const { baseDate, baseTime } = getVilageFcstBase();
  const encodedKey = formatServiceKey(serviceKey);
  const url = `https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst?serviceKey=${encodedKey}&numOfRows=1000&pageNo=1&dataType=JSON&base_date=${baseDate}&base_time=${baseTime}&nx=${nx}&ny=${ny}`;

  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      console.warn(`[KMA VilageFcst HTTP Error] status: ${res.status}`);
      return [];
    }
    const data: KmaResponse = await res.json();
    if (data.response?.header?.resultCode !== "00" || !data.response?.body?.items?.item) {
      console.warn(`[KMA VilageFcst API Error] ${data.response?.header?.resultCode}: ${data.response?.header?.resultMsg}`);
      return [];
    }

    const items = data.response.body.items.item;
    // Map by "YYYY-MM-DDTHH:00"
    const hourlyMap = new Map<string, {
      temp: number | null;
      apparentTemp: number | null;
      pop: number | null;
      precip: number | null;
      sky: number;
      pty: number;
      wsd: number | null;
      vec: number | null;
      reh: number | null;
    }>();

    for (const item of items) {
      if (!item.fcstDate || !item.fcstTime) continue;
      const yr = item.fcstDate.slice(0, 4);
      const mo = item.fcstDate.slice(4, 6);
      const dy = item.fcstDate.slice(6, 8);
      const hr = item.fcstTime.slice(0, 2);
      const timeKey = `${yr}-${mo}-${dy}T${hr}:00`;

      if (!hourlyMap.has(timeKey)) {
        hourlyMap.set(timeKey, {
          temp: null,
          apparentTemp: null,
          pop: null,
          precip: null,
          sky: 1,
          pty: 0,
          wsd: null,
          vec: null,
          reh: null,
        });
      }

      const point = hourlyMap.get(timeKey)!;
      const numVal = parseFloat(item.fcstValue ?? "0");

      switch (item.category) {
        case "TMP":
          point.temp = numVal;
          break;
        case "POP":
          point.pop = numVal;
          break;
        case "PCP":
          point.precip = isNaN(numVal) ? 0 : numVal;
          break;
        case "SKY":
          point.sky = parseInt(item.fcstValue ?? "1", 10);
          break;
        case "PTY":
          point.pty = parseInt(item.fcstValue ?? "0", 10);
          break;
        case "REH":
          point.reh = numVal;
          break;
        case "WSD":
          point.wsd = Math.round(numVal * 10) / 10; // m/s
          break;
        case "VEC":
          point.vec = numVal;
          break;
      }
    }

    const hourlyList: HourlyDataPoint[] = [];
    for (const [time, val] of hourlyMap.entries()) {
      const apparentTemp =
        val.temp !== null && val.wsd !== null && val.reh !== null
          ? Math.round(calculateApparentTemp(val.temp, val.wsd, val.reh) * 10) / 10
          : val.temp;

      hourlyList.push({
        time,
        temperature: val.temp,
        apparentTemp,
        precipProbability: val.pop,
        precipitation: val.precip,
        weatherCode: kmaWeatherCodeToWmo(val.sky, val.pty),
        windSpeed: val.wsd,
        windDirection: val.vec,
        humidity: val.reh,
      });
    }

    // 시간 순 정렬
    return hourlyList.sort((a, b) => a.time.localeCompare(b.time));
  } catch (err) {
    console.warn("[KMA fetchVilageFcst Error]", err);
    return [];
  }
}

/**
 * 기상청 공식 데이터 단일 모델 생성
 */
export async function fetchKmaWeatherData(
  latitude: number,
  longitude: number
): Promise<ModelWeatherData | null> {
  const apiKey =
    process.env.NEXT_PUBLIC_KMA_API_KEY ||
    process.env.KMA_API_KEY ||
    "AOvH6EQvykWj2TMNlH%2FI7Hxn7rVm%2FJY%2B2dSmMlSH9Ii%2B67g%2F9ru%2FZQo35t4%2BcTV81sgkyv%2FrDCmDqeYkv7aTEA%3D%3D";

  const { nx, ny } = dfs_xy_conv(latitude, longitude);

  try {
    const [current, hourly] = await Promise.all([
      fetchUltraSrtNcst(apiKey, nx, ny),
      fetchVilageFcst(apiKey, nx, ny),
    ]);

    if (!current && hourly.length === 0) {
      return null;
    }

    // current가 실패했을 경우 가장 빠른 hourly 데이터로 대체
    const safeCurrent: CurrentWeather = current ?? {
      temperature: hourly[0]?.temperature ?? null,
      apparentTemp: hourly[0]?.apparentTemp ?? null,
      precipitation: hourly[0]?.precipitation ?? null,
      weatherCode: hourly[0]?.weatherCode ?? 0,
      windSpeed: hourly[0]?.windSpeed ?? null,
      windDirection: hourly[0]?.windDirection ?? null,
      humidity: hourly[0]?.humidity ?? null,
    };

    return {
      model: "kma",
      fetchedAt: new Date().toISOString(),
      current: safeCurrent,
      hourly,
    };
  } catch (err) {
    console.error("[KMA API Error]", err);
    return null;
  }
}
