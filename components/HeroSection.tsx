"use client";

import { useState } from "react";
import {
  Sun, Cloud, CloudRain, CloudSnow, CloudDrizzle,
  CloudLightning, CloudFog, SunDim, HelpCircle, Thermometer,
  Droplets, Wind, Eye, ChevronDown, ChevronUp, X, Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import type { WeatherConsensus } from "@/lib/weather/types";
import { MODEL_META, getWeatherCodeInfo } from "@/lib/weather/types";
import ReliabilityBadge from "./ReliabilityBadge";

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Sun, Cloud, CloudRain, CloudSnow, CloudDrizzle,
  CloudLightning, CloudFog, SunDim, HelpCircle,
};

function WeatherIcon({
  iconName,
  size = 24,
  className,
}: {
  iconName: string;
  size?: number;
  className?: string;
}) {
  const Icon = ICON_MAP[iconName] ?? HelpCircle;
  return <Icon size={size} className={className} />;
}

type DetailKey = "precipProb" | "precipAmount" | "wind" | "temp" | "models" | null;

interface StatPillProps {
  id: DetailKey;
  activeKey: DetailKey;
  onClick: (key: DetailKey) => void;
  icon: React.ReactNode;
  label: string;
  value: string | number | null;
  unit?: string;
}

function StatPill({
  id,
  activeKey,
  onClick,
  icon,
  label,
  value,
  unit,
}: StatPillProps) {
  const isSelected = activeKey === id;

  return (
    <button
      type="button"
      onClick={() => onClick(isSelected ? null : id)}
      className={`flex flex-col items-center gap-1 px-3.5 py-2.5 rounded-xl border transition-all duration-200 min-w-[76px] flex-1 sm:flex-initial text-left cursor-pointer group ${
        isSelected
          ? "bg-blue-500/10 border-blue-500 ring-2 ring-blue-500/30 text-blue-600 dark:text-blue-400 shadow-sm"
          : "bg-[var(--color-surface-2)] border-[var(--color-border)] hover:bg-[var(--color-border)]/50 hover:border-blue-400/50"
      }`}
      aria-expanded={isSelected}
      aria-label={`${label} 상세 설명 보기`}
    >
      <div className="w-full flex items-center justify-between gap-1">
        <span className={isSelected ? "text-blue-500" : "text-[var(--color-text-3)]"}>
          {icon}
        </span>
        <span className="text-[10px] text-[var(--color-text-3)] group-hover:text-blue-500 transition-colors">
          {isSelected ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </span>
      </div>
      <span className="text-base font-bold text-[var(--color-text-1)] tabular-nums leading-none mt-0.5">
        {value !== null && value !== undefined ? `${value}${unit ?? ""}` : "—"}
      </span>
      <span className={`text-[10px] font-semibold uppercase tracking-wide ${
        isSelected ? "text-blue-600 dark:text-blue-400" : "text-[var(--color-text-3)]"
      }`}>
        {label}
      </span>
    </button>
  );
}

function formatHour(isoTime: string): string {
  if (!isoTime) return "";
  const d = new Date(isoTime);
  const h = d.getHours();
  if (h === 0) {
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }
  return `${h}시`;
}

// PC 듀얼 Y축 강수 차트 커스텀 툴팁
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makeDualPrecipTooltip() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function CustomTooltip(props: any) {
    const { active, payload, label } = props;
    if (!active || !payload || payload.length === 0) return null;

    const probEntry = payload.find((p: any) => p.dataKey === "강수확률");
    const amountEntry = payload.find((p: any) => p.dataKey === "예상강수량");

    const prob = probEntry?.value;
    const amount = amountEntry?.value;

    return (
      <div
        style={{
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-md)",
          padding: "10px 14px",
          fontSize: "12px",
          boxShadow: "var(--shadow-md)",
        }}
      >
        <p style={{ color: "var(--color-text-3)", marginBottom: 6, fontWeight: 600 }}>
          {formatHour(label)} ({label?.slice(5, 10)} {label?.slice(11, 16)})
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
          <span
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              borderRadius: "2px",
              backgroundColor: "#38BDF8",
              flexShrink: 0,
            }}
          />
          <span style={{ color: "var(--color-text-2)" }}>강수확률:</span>
          <span style={{ color: "var(--color-text-1)", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {prob != null ? `${Math.round(Number(prob))}%` : "—"}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              borderRadius: "2px",
              backgroundColor: "#2563EB",
              flexShrink: 0,
            }}
          />
          <span style={{ color: "var(--color-text-2)" }}>예상 강수량:</span>
          <span style={{ color: "#2563EB", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
            {amount != null && Number(amount) > 0 ? `${Number(amount).toFixed(1)} mm` : "0.0 mm (없음)"}
          </span>
        </div>
      </div>
    );
  };
}

// 현재 시각 세로 점선과 역삼각형 꼭지점을 정확하게 일치시키는 커스텀 라벨
function renderCurrentReferenceLabel(displayTime: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function CustomReferenceLabel(props: any) {
    const { viewBox } = props;
    if (!viewBox) return null;
    const { x, y } = viewBox;

    return (
      <g transform={`translate(${x}, ${Math.max(y, 22)})`}>
        {/* 상단 텍스트: 현재 (13시) */}
        <text
          x={0}
          y={-7}
          textAnchor="middle"
          fill="#2563EB"
          fontSize={11}
          fontWeight={800}
          fontFamily="inherit"
        >
          현재 ({displayTime})
        </text>
        {/* 역삼각형 기호: 아래 꼭지점 (0, 0)이 점선 x=0과 100% 일치 */}
        <polygon
          points="-4.5,-5 4.5,-5 0,0"
          fill="#2563EB"
        />
      </g>
    );
  };
}

// ─── 체감 설명 가이드 헬퍼 함수들 ──────────────────────────────────────────

function getPrecipAmountGuide(amount: number | null) {
  const p = amount ?? 0;
  let feeling = "";
  let guide = "";

  if (p === 0) {
    feeling = "비 없음 (0.0mm)";
    guide = "현재 비가 내리지 않는 쾌적한 상태입니다.";
  } else if (p < 1.0) {
    feeling = `약한 이슬비 (${p.toFixed(1)}mm/h)`;
    guide = "미스트처럼 흩뿌리는 정도의 약한 비입니다. 우산 없이도 잠깐의 이동이 가능합니다.";
  } else if (p < 3.0) {
    feeling = `부슬부슬 내리는 비 (${p.toFixed(1)}mm/h)`;
    guide = "옷이 천천히 젖는 가벼운 비입니다. 외출 시 일반 우산을 챙기세요.";
  } else if (p < 10.0) {
    feeling = `보통 비 (${p.toFixed(1)}mm/h)`;
    guide = "빗줄기가 뚜렷하게 보이고 바닥에 물이 고이는 일반적인 비입니다. 우산과 방수 신발이 필요합니다.";
  } else if (p < 20.0) {
    feeling = `강한 비 (${p.toFixed(1)}mm/h)`;
    guide = "줄기차게 쏟아지는 비로 빗소리가 크고 옷과 신발이 쉽게 젖습니다. 배수로 점검이 권장됩니다.";
  } else {
    feeling = `폭우 / 집중호우 (${p.toFixed(1)}mm/h)`;
    guide = "양동이로 붓는 듯한 세찬 비로 시야 확보가 어렵습니다. 저지대 침수와 안전사고에 각별히 유의하세요.";
  }

  return { feeling, guide };
}

function getWindSpeedGuide(speed: number | null) {
  const s = speed ?? 0;
  let feeling = "";
  let guide = "";

  if (s < 1.6) {
    feeling = `실바람 (${s.toFixed(1)} m/s)`;
    guide = "연기가 똑바로 올라가거나 나뭇잎이 살짝 흔들리는 아주 잔잔하고 고요한 바람입니다.";
  } else if (s < 3.4) {
    feeling = `남실바람 (${s.toFixed(1)} m/s)`;
    guide = "얼굴에 기분 좋게 바람이 느껴지고 나뭇잎이 가볍게 살랑거리는 쾌적한 바람입니다.";
  } else if (s < 5.5) {
    feeling = `산들바람 (${s.toFixed(1)} m/s)`;
    guide = "나뭇가지가 계속 흔들리고 깃발이 가볍게 펄럭이는 야외 활동에 좋은 바람입니다.";
  } else if (s < 8.0) {
    feeling = `건들바람 (${s.toFixed(1)} m/s)`;
    guide = "먼지나 종이 조각이 날리고 작은 나뭇가지가 흔들립니다. 모자가 날아갈 수 있습니다.";
  } else if (s < 10.8) {
    feeling = `흔들바람 (${s.toFixed(1)} m/s)`;
    guide = "나무 전체가 흔들리고 우산을 받쳐 쓰기 곤란할 정도로 강한 바람입니다.";
  } else if (s < 13.9) {
    feeling = `된바람 (${s.toFixed(1)} m/s)`;
    guide = "큰 나뭇가지가 심하게 흔들리고 바람을 안고 걷기 힘든 수준의 강풍입니다.";
  } else if (s < 17.2) {
    feeling = `센바람 (${s.toFixed(1)} m/s)`;
    guide = "길거리 입간판이나 플래카드가 넘어지고 가로수 잔가지가 꺾일 수 있어 시설물 관리에 주의해야 합니다.";
  } else {
    feeling = `돌풍 / 태풍급 강풍 (${s.toFixed(1)} m/s)`;
    guide = "지붕 타일이나 비산물이 날아갈 수 있고 인명 및 시설물 피해가 우려되는 매우 위험한 강풍입니다.";
  }

  return { feeling, guide };
}

function getTempGuide(temp: number | null) {
  const t = temp ?? 20;
  let feeling = "";
  let guide = "";

  if (t >= 28) {
    feeling = `한여름 무더위 (${t.toFixed(1)}°C)`;
    guide = "민소매, 반바지, 린넨 소재 옷차림을 추천하며 자외선 차단과 충분한 수분 섭취가 필요합니다.";
  } else if (t >= 23) {
    feeling = `초여름 / 따뜻한 날씨 (${t.toFixed(1)}°C)`;
    guide = "반팔 티셔츠, 얇은 셔츠, 반바지나 면바지가 적합한 가볍고 쾌적한 날씨입니다.";
  } else if (t >= 20) {
    feeling = `선선하고 쾌적한 날씨 (${t.toFixed(1)}°C)`;
    guide = "긴팔 티, 가디건, 얇은 니트, 셔츠 등 쾌적하게 얇은 외투를 걸치기 좋은 기온입니다.";
  } else if (t >= 17) {
    feeling = `약간 쌀쌀한 환절기 (${t.toFixed(1)}°C)`;
    guide = "니트, 가디건, 자켓, 얇은 바람막이 등 일교차에 대비한 겉옷을 준비하세요.";
  } else if (t >= 12) {
    feeling = `쌀쌀한 가을/초봄 날씨 (${t.toFixed(1)}°C)`;
    guide = "자켓, 트렌치코트, 니트, 기모 없는 이너 등 레이어드 옷차림이 권장됩니다.";
  } else if (t >= 9) {
    feeling = `추위가 느껴지는 늦가을 (${t.toFixed(1)}°C)`;
    guide = "트렌치코트, 야상, 얇은 패딩, 목폴라, 기모 팬츠로 보온에 신경 써주세요.";
  } else if (t >= 5) {
    feeling = `초겨울 추위 (${t.toFixed(1)}°C)`;
    guide = "울 코트, 가죽자켓, 히트텍, 두꺼운 니트로 체온 유지가 필수적인 날씨입니다.";
  } else {
    feeling = `한겨울 혹한 (${t.toFixed(1)}°C)`;
    guide = "롱패딩, 두꺼운 코트, 목도리, 장갑, 방한화 등 완전 방한 장구가 필요한 추위입니다.";
  }

  return { feeling, guide };
}

function getPrecipProbGuide(prob: number | null) {
  const p = prob ?? 0;
  let feeling = "";
  let guide = "";

  if (p < 20) {
    feeling = `비 가능성 희박 (${Math.round(p)}%)`;
    guide = "비나 눈이 내릴 가능성이 거의 없어 야외 활동, 세차, 빨래 건조에 아주 적합합니다.";
  } else if (p < 50) {
    feeling = `국지적 강수 가능성 (${Math.round(p)}%)`;
    guide = "비가 올 확률이 다소 있으므로, 외출 시간이 길다면 접이식 우산을 챙기시는 것을 권장합니다.";
  } else if (p < 80) {
    feeling = `강수 유력 (${Math.round(p)}%)`;
    guide = "비 또는 눈이 내릴 가능성이 높습니다. 외출 시 우산을 꼭 챙기시고 빗길 운전에 주의하세요.";
  } else {
    feeling = `강수 확실 (${Math.round(p)}%)`;
    guide = "비나 눈이 확실하게 내릴 확률입니다. 방수 우비나 우산을 필수로 준비하세요.";
  }

  return { feeling, guide };
}

interface HeroSectionProps {
  consensus: WeatherConsensus;
}

export default function HeroSection({ consensus }: HeroSectionProps) {
  const { current, locationName, models, hourly } = consensus;
  const precipProb = current.meanPrecipProb;
  const activeModelNames = models.map((m) => MODEL_META[m.model].name);
  const codeInfo = getWeatherCodeInfo(current.weatherCode);

  // 클릭된 통계 칩 상세 설명 상태
  const [activeDetail, setActiveDetail] = useState<DetailKey>(null);

  // 강수 차트 데이터
  const precipData = hourly.map((point) => ({
    fullTime: point.time,
    displayTime: formatHour(point.time),
    강수확률: point.meanPrecipProb ?? 0,
    예상강수량: point.meanPrecipitation ?? 0,
  }));

  // 현재 시각(진입 시점)과 일치하는 hourly 데이터의 고유 fullTime 찾기
  const now = new Date();
  const currentHourPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}`;
  const currentPoint = hourly.find((h) => h.time.startsWith(currentHourPrefix)) ?? hourly[0];
  const currentFullTime = currentPoint ? currentPoint.time : hourly[0]?.time;
  const currentDisplayTime = currentPoint ? formatHour(currentPoint.time) : "";

  // 예상 강수량 최대치 계산 (오른쪽 Y축 domain 설정)
  const maxPrecipAmount = Math.max(...hourly.map((h) => h.meanPrecipitation ?? 0), 2.0);
  const rightYMax = Math.ceil(maxPrecipAmount * 1.25);

  const AXIS_TICK_STYLE = {
    fontSize: 11,
    fill: "var(--color-text-3)",
    fontFamily: "inherit",
  };

  const precipAmountGuide = getPrecipAmountGuide(current.meanPrecipitation);
  const windGuide = getWindSpeedGuide(current.meanWindSpeed);
  const tempGuide = getTempGuide(current.meanTemp);
  const precipProbGuide = getPrecipProbGuide(precipProb);

  return (
    <section id="section-hero" aria-label="현재 날씨 앙상블 요약">
      <div className="card overflow-hidden">
        {/* 상단 액센트 바 */}
        <div className="h-1 w-full bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500" />

        <div className="p-6">
          {/* 헤더 행: 위치명 + 신뢰도 배지 */}
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-3)]">
                모아날씨 실시간 종합
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[var(--color-text-1)] mt-0.5 tracking-tight">
                {locationName ?? "현재 위치"}
              </h1>
            </div>

            {/* 신뢰도 배지 (ΔT) */}
            <ReliabilityBadge reliability={current.reliability} />
          </div>

          {/* 메인 날씨 요약: 대형 아이콘 + 기온 */}
          <div className="flex items-center gap-6 mb-6">
            {/* 날씨 아이콘 */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900 flex items-center justify-center text-sky-500 shrink-0">
              <WeatherIcon iconName={codeInfo.icon} size={48} />
            </div>

            {/* 기온 & 상태 텍스트 */}
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black text-[var(--color-text-1)] tabular-nums tracking-tight">
                  {current.meanTemp !== null
                    ? `${Math.round(current.meanTemp)}°`
                    : "—"}
                </span>
                <span className="text-sm font-semibold text-[var(--color-text-3)]">
                  평균
                </span>
              </div>
              <p className="text-sm font-medium text-[var(--color-text-2)] mt-1">
                {current.weatherDescription}
              </p>
              <p className="text-xs text-[var(--color-text-3)] mt-0.5">
                체감{" "}
                <strong className="text-[var(--color-text-2)]">
                  {current.meanApparentTemp !== null
                    ? `${current.meanApparentTemp}°`
                    : "—"}
                </strong>
              </p>
            </div>
          </div>

          {/* ─── 클릭 가능한 상세 통계 칩 ──────────────────────────────────── */}
          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--color-text-3)]">
                항목을 터치하여 체감 기준과 상세 설명을 확인하세요 👇
              </span>
            </div>

            <div className="flex gap-2 flex-wrap">
              <StatPill
                id="precipProb"
                activeKey={activeDetail}
                onClick={setActiveDetail}
                icon={<Droplets size={13} />}
                label="강수확률"
                value={precipProb !== null ? Math.round(precipProb) : null}
                unit="%"
              />
              <StatPill
                id="precipAmount"
                activeKey={activeDetail}
                onClick={setActiveDetail}
                icon={<CloudRain size={13} />}
                label="강수량"
                value={current.meanPrecipitation !== null ? current.meanPrecipitation.toFixed(1) : "0.0"}
                unit="mm"
              />
              <StatPill
                id="wind"
                activeKey={activeDetail}
                onClick={setActiveDetail}
                icon={<Wind size={13} />}
                label="풍속"
                value={current.meanWindSpeed !== null ? current.meanWindSpeed.toFixed(1) : null}
                unit="m/s"
              />
              <StatPill
                id="temp"
                activeKey={activeDetail}
                onClick={setActiveDetail}
                icon={<Thermometer size={13} />}
                label="기온"
                value={current.meanTemp !== null ? current.meanTemp : current.medianTemp}
                unit="°C"
              />
              <StatPill
                id="models"
                activeKey={activeDetail}
                onClick={setActiveDetail}
                icon={<Eye size={13} />}
                label="모델 수"
                value={current.reliability.availableModels}
                unit="개"
              />
            </div>

            {/* ─── [선택 시 펼쳐지는 체감 설명 가이드 카드] ────────────────── */}
            {activeDetail && (
              <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/20 text-xs text-[var(--color-text-1)] animate-in fade-in slide-in-from-top-2 duration-200 shadow-sm">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-blue-500/10">
                  <div className="flex items-center gap-1.5 font-bold text-blue-600 dark:text-blue-400">
                    <Sparkles size={14} />
                    <span>
                      {activeDetail === "precipProb" && "강수확률 체감 기준"}
                      {activeDetail === "precipAmount" && "강수량 체감 기준"}
                      {activeDetail === "wind" && "풍속(바람) 체감 기준"}
                      {activeDetail === "temp" && "기온 및 권장 옷차림"}
                      {activeDetail === "models" && "참여 5대 기상 모델 안내"}
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveDetail(null)}
                    className="p-1 rounded-md text-[var(--color-text-3)] hover:text-[var(--color-text-1)] hover:bg-[var(--color-surface-2)] transition-colors"
                    aria-label="설명 닫기"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* 1. 강수량 설명 */}
                {activeDetail === "precipAmount" && (
                  <div className="space-y-1.5 leading-relaxed">
                    <p className="font-semibold text-[var(--color-text-1)]">
                      현재 상태: <span className="text-blue-600 dark:text-blue-400 font-black">{precipAmountGuide.feeling}</span>
                    </p>
                    <p className="text-[var(--color-text-2)]">{precipAmountGuide.guide}</p>
                    <div className="pt-2 mt-2 border-t border-[var(--color-border)]/50 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] text-[var(--color-text-3)]">
                      <div>• <strong>0.1~1.0mm:</strong> 미스트/이슬비</div>
                      <div>• <strong>1.0~3.0mm:</strong> 가벼운 비</div>
                      <div>• <strong>3.0~10mm:</strong> 보통 비 (우산 필수)</div>
                      <div>• <strong>10~20mm:</strong> 강한 비 (배수 유의)</div>
                      <div className="col-span-2 sm:col-span-2">• <strong>20mm 이상:</strong> 폭우 (침수 및 시야 주의)</div>
                    </div>
                  </div>
                )}

                {/* 2. 풍속 설명 */}
                {activeDetail === "wind" && (
                  <div className="space-y-1.5 leading-relaxed">
                    <p className="font-semibold text-[var(--color-text-1)]">
                      현재 상태: <span className="text-blue-600 dark:text-blue-400 font-black">{windGuide.feeling}</span>
                    </p>
                    <p className="text-[var(--color-text-2)]">{windGuide.guide}</p>
                    <div className="pt-2 mt-2 border-t border-[var(--color-border)]/50 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] text-[var(--color-text-3)]">
                      <div>• <strong>0~3.3 m/s:</strong> 살랑바람 (쾌적)</div>
                      <div>• <strong>3.4~5.4 m/s:</strong> 산들바람 (활동 적합)</div>
                      <div>• <strong>5.5~7.9 m/s:</strong> 먼지·모자 날림</div>
                      <div>• <strong>8.0~10.7 m/s:</strong> 우산 쓰기 곤란</div>
                      <div>• <strong>13.9~17.1 m/s:</strong> 입간판 넘어짐 주의</div>
                      <div>• <strong>17.2m/s 이상:</strong> 태풍급 돌풍 위험</div>
                    </div>
                  </div>
                )}

                {/* 3. 기온 설명 */}
                {activeDetail === "temp" && (
                  <div className="space-y-1.5 leading-relaxed">
                    <p className="font-semibold text-[var(--color-text-1)]">
                      현재 체감: <span className="text-blue-600 dark:text-blue-400 font-black">{tempGuide.feeling}</span>
                    </p>
                    <p className="text-[var(--color-text-2)]">{tempGuide.guide}</p>
                    <div className="pt-2 mt-2 border-t border-[var(--color-border)]/50 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] text-[var(--color-text-3)]">
                      <div>• <strong>28°C 이상:</strong> 민소매, 반바지</div>
                      <div>• <strong>23~27°C:</strong> 반팔, 얇은 셔츠</div>
                      <div>• <strong>20~22°C:</strong> 긴팔티, 얇은 가디건</div>
                      <div>• <strong>17~19°C:</strong> 자켓, 니트, 바람막이</div>
                      <div>• <strong>12~16°C:</strong> 트렌치코트, 레이어드</div>
                      <div>• <strong>5~11°C:</strong> 패딩, 울 코트, 히트텍</div>
                    </div>
                  </div>
                )}

                {/* 4. 강수확률 설명 */}
                {activeDetail === "precipProb" && (
                  <div className="space-y-1.5 leading-relaxed">
                    <p className="font-semibold text-[var(--color-text-1)]">
                      현재 확률: <span className="text-blue-600 dark:text-blue-400 font-black">{precipProbGuide.feeling}</span>
                    </p>
                    <p className="text-[var(--color-text-2)]">{precipProbGuide.guide}</p>
                    <div className="pt-2 mt-2 border-t border-[var(--color-border)]/50 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] text-[var(--color-text-3)]">
                      <div>• <strong>0~20%:</strong> 비 가능성 희박</div>
                      <div>• <strong>30~50%:</strong> 접이식 우산 추천</div>
                      <div>• <strong>60~80%:</strong> 비 유력 (우산 필수)</div>
                      <div>• <strong>90~100%:</strong> 강수 확실</div>
                    </div>
                  </div>
                )}

                {/* 5. 모델 수 설명 */}
                {activeDetail === "models" && (
                  <div className="space-y-2 leading-relaxed">
                    <p className="font-semibold text-[var(--color-text-1)]">
                      현재 <span className="text-blue-600 dark:text-blue-400 font-black">{current.reliability.availableModels}개</span> 글로벌 기상청 모델의 예측 데이터를 실시간 수집·비교하고 있습니다.
                    </p>
                    <div className="space-y-1.5 pt-1 text-[11px] text-[var(--color-text-2)]">
                      <div className="flex items-start gap-1.5">
                        <span className="shrink-0 font-bold text-[var(--color-text-1)]">🇰🇷 한국 기상청 (KMA):</span>
                        <span>한반도 국지 지형에 특화된 초단기실황 및 단기예보 공식 데이터</span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="shrink-0 font-bold text-[var(--color-text-1)]">🇪🇺 유럽 (ECMWF IFS):</span>
                        <span>세계 최고 수준의 적중률을 인정받는 유럽중기예보센터 글로벌 모델</span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="shrink-0 font-bold text-[var(--color-text-1)]">🇺🇸 미국 (GFS Seamless):</span>
                        <span>미국 해양대기청(NOAA)의 전 지구 대상 초정밀 통합 기상 수치모델</span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="shrink-0 font-bold text-[var(--color-text-1)]">🇩🇪 독일 (ICON):</span>
                        <span>비정형 격자 기술로 대기 순환 및 급격한 기상 변화 예측에 능한 독일 기상청 모델</span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="shrink-0 font-bold text-[var(--color-text-1)]">🇯🇵 일본 (JMA):</span>
                        <span>동아시아 해양 및 태풍 이동 경로 분석에 강점을 지닌 일본 기상청 모델</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ─── 시간대별 예상 강수확률 & 강수량 ─────────────────────────── */}
          <div className="my-6 p-4 sm:p-5 rounded-2xl bg-[var(--color-surface-2)]/70 border border-[var(--color-border)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-[var(--color-text-1)] uppercase tracking-wide flex items-center gap-1.5">
                🌧️ 예상 강수확률 & 강수량
              </h3>
              <span className="text-[11px] text-[var(--color-text-3)] sm:hidden">
                ↔ 좌우로 스크롤
              </span>
            </div>

            {/* 💻 PC 버전: 듀얼 Y축 막대 그래프 */}
            <div className="hidden sm:block">
              <div className="w-full" style={{ height: "210px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={precipData}
                    margin={{ top: 20, right: 15, left: -20, bottom: 5 }}
                    barGap={2}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="fullTime"
                      tickFormatter={formatHour}
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    {/* 왼쪽 Y축: 강수확률 (%) */}
                    <YAxis
                      yAxisId="left"
                      orientation="left"
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      domain={[0, 100]}
                      tickFormatter={(v: number) => `${v}%`}
                    />
                    {/* 오른쪽 Y축: 예상 강수량 (mm) */}
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      domain={[0, rightYMax]}
                      tickFormatter={(v: number) => `${v}mm`}
                    />
                    <Tooltip content={makeDualPrecipTooltip()} />
                    <Legend
                      iconType="rect"
                      iconSize={10}
                      wrapperStyle={{ fontSize: "11px", paddingTop: "4px" }}
                    />

                    {/* 60% 경보선 (왼쪽 축 기준) */}
                    <ReferenceLine
                      yAxisId="left"
                      y={60}
                      stroke="hsl(38 92% 55%)"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                      label={{
                        value: "60% 경보선",
                        position: "insideTopLeft",
                        fontSize: 10,
                        fill: "hsl(38 92% 55%)",
                      }}
                    />

                    {/* 막대 1: 강수확률 (%) - 하늘색 */}
                    <Bar
                      yAxisId="left"
                      dataKey="강수확률"
                      name="강수확률 (%)"
                      fill="#38BDF8"
                      radius={[3, 3, 0, 0]}
                      barSize={8}
                    />

                    {/* 막대 2: 예상 강수량 (mm) - 짙은 파란색 */}
                    <Bar
                      yAxisId="right"
                      dataKey="예상강수량"
                      name="예상 강수량 (mm)"
                      fill="#2563EB"
                      radius={[3, 3, 0, 0]}
                      barSize={8}
                    />

                    {/* 📍 현재 시각 세로 강조선 */}
                    {currentFullTime && (
                      <ReferenceLine
                        yAxisId="left"
                        x={currentFullTime}
                        stroke="#2563EB"
                        strokeWidth={2.5}
                        strokeDasharray="4 3"
                        label={renderCurrentReferenceLabel(currentDisplayTime)}
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 📱 모바일 버전: 확률(%) + 강수량(mm) 통합 가로 스크롤 카드 그리드 */}
            <div className="sm:hidden">
              <div className="flex gap-2 overflow-x-auto pb-1 pt-1 scrollbar-thin">
                {hourly.slice(0, 36).map((point) => {
                  const isCurrent = point.time === currentFullTime;
                  const amount = point.meanPrecipitation ?? 0;
                  const prob = Math.round(point.meanPrecipProb ?? 0);
                  const hasPrecip = amount > 0 || prob >= 50;

                  return (
                    <div
                      key={point.time}
                      className={`shrink-0 flex flex-col items-center justify-between p-2 rounded-xl text-center border transition-all duration-150 min-w-[66px] ${
                        isCurrent
                          ? "bg-blue-500/10 border-blue-500 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/30"
                          : hasPrecip
                          ? "bg-sky-50/80 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800 text-[var(--color-text-1)]"
                          : "bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-2)]"
                      }`}
                    >
                      {/* 시간 라벨 */}
                      <div className="w-full flex items-center justify-between gap-1 mb-1">
                        <span className="text-[11px] font-bold">
                          {formatHour(point.time)}
                        </span>
                        {isCurrent && (
                          <span className="text-[8px] px-1 py-0.2 rounded bg-blue-500 text-white font-bold shrink-0">
                            현재
                          </span>
                        )}
                      </div>

                      {/* 강수확률 (%) */}
                      <div className="w-full py-0.5">
                        <span className="text-[9px] text-[var(--color-text-3)] block leading-none mb-0.5">
                          확률
                        </span>
                        <span
                          className={`text-xs font-black tabular-nums ${
                            prob >= 60
                              ? "text-sky-600 dark:text-sky-400"
                              : prob >= 30
                              ? "text-sky-500"
                              : "text-[var(--color-text-2)]"
                          }`}
                        >
                          {prob}%
                        </span>
                      </div>

                      {/* 미니 프로그레스 바 */}
                      <div className="w-full h-1 bg-[var(--color-border)] rounded-full overflow-hidden my-0.5">
                        <div
                          className={`h-full rounded-full ${
                            prob >= 60
                              ? "bg-blue-500"
                              : prob >= 30
                              ? "bg-sky-400"
                              : "bg-slate-300 dark:bg-slate-600"
                          }`}
                          style={{ width: `${prob}%` }}
                        />
                      </div>

                      {/* 예상 강수량 (mm) */}
                      <div className="w-full pt-1 border-t border-[var(--color-border)]/60">
                        <span className="text-[9px] text-[var(--color-text-3)] block leading-none mb-0.5">
                          강수량
                        </span>
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            amount >= 1.0
                              ? "text-blue-600 dark:text-blue-400"
                              : amount > 0
                              ? "text-sky-600 dark:text-sky-400"
                              : "text-[var(--color-text-3)]"
                          }`}
                        >
                          {amount > 0 ? `${amount.toFixed(1)}` : "0.0"}
                          <span className="text-[8px] font-normal ml-0.5">
                            mm
                          </span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 브리핑 문구 */}
          <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--color-surface-2)] border border-[var(--color-border)]">
            <span className="text-xl shrink-0">💬</span>
            <div>
              <p className="text-sm font-medium text-[var(--color-text-1)] leading-relaxed">
                {current.briefing}
              </p>
              <p className="text-xs text-[var(--color-text-3)] mt-1 italic">
                {current.briefingEn}
              </p>
            </div>
          </div>

          {/* 모델 출처 뱃지 */}
          <div className="flex flex-wrap gap-1.5 mt-4">
            {activeModelNames.map((name, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-text-2)]"
              >
                {MODEL_META[models[i].model].flag} {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
