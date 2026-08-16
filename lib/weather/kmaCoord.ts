/**
 * 기상청 격자 좌표 변환 (Lambert Conformal Conic 투영법)
 * WGS84 위경도 (lat, lon) <-> 기상청 격자 (nx, ny)
 */

interface GridCoord {
  nx: number;
  ny: number;
}

const RE = 6371.00877; // 지구 반경(km)
const GRID = 5.0; // 격자 간격(km)
const SLAT1 = 30.0; // 투영 위도1(degree)
const SLAT2 = 60.0; // 투영 위도2(degree)
const OLON = 126.0; // 기준점 경도(degree)
const OLAT = 38.0; // 기준점 위도(degree)
const XO = 43; // 기준점 X좌표(GRID)
const YO = 136; // 기상청 Y좌표(GRID)

const DEG_RAD = Math.PI / 180.0;

export function dfs_xy_conv(lat: number, lon: number): GridCoord {
  const re = RE / GRID;
  const slat1 = SLAT1 * DEG_RAD;
  const slat2 = SLAT2 * DEG_RAD;
  const olon = OLON * DEG_RAD;
  const olat = OLAT * DEG_RAD;

  let sn =
    Math.tan(Math.PI * 0.25 + slat2 * 0.5) /
    Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * 0.25 + slat1 * 0.5);
  sf = (Math.pow(sf, sn) * Math.cos(slat1)) / sn;
  let ro = Math.tan(Math.PI * 0.25 + olat * 0.5);
  ro = (re * sf) / Math.pow(ro, sn);

  let ra = Math.tan(Math.PI * 0.25 + lat * DEG_RAD * 0.5);
  ra = (re * sf) / Math.pow(ra, sn);
  let theta = lon * DEG_RAD - olon;
  if (theta > Math.PI) theta -= 2.0 * Math.PI;
  if (theta < -Math.PI) theta += 2.0 * Math.PI;
  theta *= sn;

  const nx = Math.floor(ra * Math.sin(theta) + XO + 0.5);
  const ny = Math.floor(ro - ra * Math.cos(theta) + YO + 0.5);

  return { nx, ny };
}
