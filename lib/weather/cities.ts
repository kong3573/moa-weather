/**
 * 한국 주요 도시 좌표 (위도/경도)
 * 카카오 로컬 API 없이도 기본 검색 및 최근접 도시 매핑 가능
 */

export interface KoreanCity {
  name: string;          // 한국어
  nameEn: string;
  region: string;        // 시/도
  latitude: number;
  longitude: number;
  isDefault?: boolean;
}

export const KOREAN_CITIES: KoreanCity[] = [
  // 수도권
  { name: "서울", nameEn: "Seoul", region: "서울특별시", latitude: 37.5665, longitude: 126.9780, isDefault: true },
  { name: "인천", nameEn: "Incheon", region: "인천광역시", latitude: 37.4563, longitude: 126.7052 },
  { name: "수원", nameEn: "Suwon", region: "경기도", latitude: 37.2636, longitude: 127.0286 },
  { name: "성남", nameEn: "Seongnam", region: "경기도", latitude: 37.4449, longitude: 127.1388 },
  { name: "용인", nameEn: "Yongin", region: "경기도", latitude: 37.2411, longitude: 127.1776 },
  { name: "고양", nameEn: "Goyang", region: "경기도", latitude: 37.6583, longitude: 126.8320 },
  { name: "화성", nameEn: "Hwaseong", region: "경기도", latitude: 37.1995, longitude: 126.8315 },
  { name: "안양", nameEn: "Anyang", region: "경기도", latitude: 37.3943, longitude: 126.9568 },
  { name: "부천", nameEn: "Bucheon", region: "경기도", latitude: 37.5034, longitude: 126.7660 },

  // 충청권
  { name: "대전", nameEn: "Daejeon", region: "대전광역시", latitude: 36.3504, longitude: 127.3845 },
  { name: "세종", nameEn: "Sejong", region: "세종특별자치시", latitude: 36.4800, longitude: 127.2890 },
  { name: "청주", nameEn: "Cheongju", region: "충청북도", latitude: 36.6424, longitude: 127.4890 },
  { name: "천안", nameEn: "Cheonan", region: "충청남도", latitude: 36.8151, longitude: 127.1139 },
  { name: "충주", nameEn: "Chungju", region: "충청북도", latitude: 36.9910, longitude: 127.9259 },

  // 전라권
  { name: "광주", nameEn: "Gwangju", region: "광주광역시", latitude: 35.1595, longitude: 126.8526 },
  { name: "전주", nameEn: "Jeonju", region: "전라북도", latitude: 35.8242, longitude: 127.1480 },
  { name: "순천", nameEn: "Suncheon", region: "전라남도", latitude: 34.9506, longitude: 127.4872 },
  { name: "목포", nameEn: "Mokpo", region: "전라남도", latitude: 34.8118, longitude: 126.3922 },
  { name: "여수", nameEn: "Yeosu", region: "전라남도", latitude: 34.7604, longitude: 127.6622 },
  { name: "익산", nameEn: "Iksan", region: "전라북도", latitude: 35.9483, longitude: 126.9576 },

  // 경상권
  { name: "부산", nameEn: "Busan", region: "부산광역시", latitude: 35.1796, longitude: 129.0756 },
  { name: "대구", nameEn: "Daegu", region: "대구광역시", latitude: 35.8714, longitude: 128.6014 },
  { name: "울산", nameEn: "Ulsan", region: "울산광역시", latitude: 35.5384, longitude: 129.3114 },
  { name: "창원", nameEn: "Changwon", region: "경상남도", latitude: 35.2279, longitude: 128.6811 },
  { name: "포항", nameEn: "Pohang", region: "경상북도", latitude: 36.0190, longitude: 129.3435 },
  { name: "경주", nameEn: "Gyeongju", region: "경상북도", latitude: 35.8562, longitude: 129.2249 },
  { name: "안동", nameEn: "Andong", region: "경상북도", latitude: 36.5684, longitude: 128.7294 },
  { name: "진주", nameEn: "Jinju", region: "경상남도", latitude: 35.1802, longitude: 128.1076 },
  { name: "구미", nameEn: "Gumi", region: "경상북도", latitude: 36.1195, longitude: 128.3446 },

  // 강원권
  { name: "춘천", nameEn: "Chuncheon", region: "강원특별자치도", latitude: 37.8813, longitude: 127.7298 },
  { name: "강릉", nameEn: "Gangneung", region: "강원특별자치도", latitude: 37.7519, longitude: 128.8761 },
  { name: "원주", nameEn: "Wonju", region: "강원특별자치도", latitude: 37.3422, longitude: 127.9201 },
  { name: "속초", nameEn: "Sokcho", region: "강원특별자치도", latitude: 38.2070, longitude: 128.5918 },

  // 제주권
  { name: "제주", nameEn: "Jeju", region: "제주특별자치도", latitude: 33.4996, longitude: 126.5312 },
  { name: "서귀포", nameEn: "Seogwipo", region: "제주특별자치도", latitude: 33.2541, longitude: 126.5600 },
];

export const DEFAULT_CITY = KOREAN_CITIES.find((c) => c.isDefault)!;

/** 검색 쿼리로 도시 필터링 */
export function searchCities(query: string): KoreanCity[] {
  const q = query.trim().toLowerCase();
  if (!q) return KOREAN_CITIES.slice(0, 8);

  return KOREAN_CITIES.filter(
    (c) =>
      c.name.includes(q) ||
      c.nameEn.toLowerCase().includes(q) ||
      c.region.includes(q)
  ).slice(0, 8);
}

/** GPS 좌표와 가장 가까운 도시 찾기 */
export function findNearestCity(lat: number, lon: number): KoreanCity {
  let minDistance = Infinity;
  let nearestCity = DEFAULT_CITY;

  for (const city of KOREAN_CITIES) {
    // 유클리드 거리 근사
    const dLat = city.latitude - lat;
    const dLon = city.longitude - lon;
    const distSq = dLat * dLat + dLon * dLon;
    if (distSq < minDistance) {
      minDistance = distSq;
      nearestCity = city;
    }
  }

  return nearestCity;
}
