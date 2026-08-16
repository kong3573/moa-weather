import { fetchAllModels } from "./openMeteo";
import { buildConsensus } from "./consensus";
import type { WeatherConsensus } from "./types";

/**
 * GitHub Pages (정적 호스팅) 환경을 위한 클라이언트 사이드 날씨 수집 함수
 * 백엔드 서버 없이 브라우저에서 직접 5대 기상 모델을 병렬 호출하고 앙상블을 계산합니다.
 */
export async function fetchWeatherClient(
  lat: number,
  lon: number,
  locationName?: string
): Promise<WeatherConsensus> {
  // 5대 글로벌 기상 모델 병렬 수집
  const models = await fetchAllModels(lat, lon);

  if (models.length === 0) {
    throw new Error("모든 기상 모델로부터 데이터를 수집하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }

  // 앙상블 계산
  return buildConsensus(models, lat, lon, locationName);
}
