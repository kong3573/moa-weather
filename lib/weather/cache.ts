/**
 * 서버 사이드 인메모리 캐시
 *
 * - 동일 좌표(위도/경도, 소수점 2자리 반올림) 요청에 30분 캐싱
 * - Next.js Route Handler는 serverless 환경에서 인스턴스 재사용이 보장되지 않으므로
 *   node-cache 대신 단순 Map + 만료 시간을 사용합니다.
 *   (Vercel KV / Redis 연동 시 이 파일만 교체하면 됨)
 */

import type { WeatherConsensus, CachedEntry } from "./types";

// TTL: 30분
const CACHE_TTL_MS = 30 * 60 * 1000;

// 좌표 정밀도: 소수점 2자리 (약 1.1km 오차 허용)
const COORD_PRECISION = 2;

const cache = new Map<string, CachedEntry<WeatherConsensus>>();

function buildKey(latitude: number, longitude: number): string {
  const lat = latitude.toFixed(COORD_PRECISION);
  const lon = longitude.toFixed(COORD_PRECISION);
  return `weather:${lat}:${lon}`;
}

export function getCached(
  latitude: number,
  longitude: number
): WeatherConsensus | null {
  const key = buildKey(latitude, longitude);
  const entry = cache.get(key);

  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }

  return entry.data;
}

export function setCached(
  latitude: number,
  longitude: number,
  data: WeatherConsensus
): void {
  const key = buildKey(latitude, longitude);
  cache.set(key, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

/** 만료된 항목 정리 (선택적으로 주기적 호출 가능) */
export function purgeExpired(): void {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now > entry.expiresAt) cache.delete(key);
  }
}

/** 캐시 통계 (디버깅용) */
export function cacheStats(): { size: number; keys: string[] } {
  return { size: cache.size, keys: [...cache.keys()] };
}
