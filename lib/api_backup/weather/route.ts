/**
 * GET /api/weather?lat={latitude}&lon={longitude}&name={locationName}
 *
 * 캐싱 전략:
 * - 서버 인메모리 캐시 30분 (cache.ts)
 * - Route Handler는 동적 요청(querystring)이므로 Next.js 빌드 캐시 미사용
 */

import { NextRequest } from "next/server";
import { fetchAllModels } from "@/lib/weather/openMeteo";
import { buildConsensus } from "@/lib/weather/consensus";
import { getCached, setCached } from "@/lib/weather/cache";

// 이 Route Handler는 요청마다 실행되어야 하므로 force-dynamic
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const latStr = searchParams.get("lat");
  const lonStr = searchParams.get("lon");
  const locationName = searchParams.get("name") ?? undefined;

  // ── 입력 검증 ───────────────────────────────────────────────────────────────
  if (!latStr || !lonStr) {
    return Response.json(
      { error: "위도(lat)와 경도(lon) 파라미터가 필요합니다." },
      { status: 400 }
    );
  }

  const latitude = parseFloat(latStr);
  const longitude = parseFloat(lonStr);

  if (
    isNaN(latitude) || isNaN(longitude) ||
    latitude < -90 || latitude > 90 ||
    longitude < -180 || longitude > 180
  ) {
    return Response.json(
      { error: "유효하지 않은 좌표입니다." },
      { status: 400 }
    );
  }

  // ── 캐시 확인 ────────────────────────────────────────────────────────────────
  const cached = getCached(latitude, longitude);
  if (cached) {
    return Response.json(cached, {
      headers: { "X-Cache": "HIT" },
    });
  }

  // ── 데이터 수집 & 앙상블 계산 ────────────────────────────────────────────────
  try {
    const models = await fetchAllModels(latitude, longitude);
    const consensus = buildConsensus(models, latitude, longitude, locationName);

    // 캐시 저장
    setCached(latitude, longitude, consensus);

    return Response.json(consensus, {
      headers: { "X-Cache": "MISS" },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
    console.error("[/api/weather] Error:", err);
    return Response.json({ error: message }, { status: 502 });
  }
}
