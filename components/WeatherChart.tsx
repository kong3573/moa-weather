"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import type { WeatherConsensus, WeatherModel } from "@/lib/weather/types";
import { MODEL_META } from "@/lib/weather/types";

interface WeatherChartProps {
  consensus: WeatherConsensus;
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

// 공통 커스텀 툴팁 생성기
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makeLineTooltip(unit: string, decimals: number = 0) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function CustomTooltip(props: any) {
    const { active, payload, label } = props;
    if (!active || !payload || payload.length === 0) return null;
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
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        {payload.map((entry: any, i: number) => {
          const val = entry.value;
          let formatted = "—";
          if (val !== null && val !== undefined) {
            formatted = decimals > 0 ? `${Number(val).toFixed(decimals)} ${unit}` : `${Math.round(Number(val))}${unit}`;
          }
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
              <span
                style={{
                  display: "inline-block",
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  backgroundColor: entry.color ?? "var(--color-accent)",
                  flexShrink: 0,
                }}
              />
              <span style={{ color: "var(--color-text-2)" }}>{entry.name}:</span>
              <span style={{ color: "var(--color-text-1)", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {formatted}
              </span>
            </div>
          );
        })}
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

export default function WeatherChart({ consensus }: WeatherChartProps) {
  const { hourly, models } = consensus;

  const availableModels = models.map((m) => m.model);

  // 1. 기온 차트 데이터
  const tempData = hourly.map((point) => {
    const row: Record<string, string | number | null> = {
      fullTime: point.time,
      displayTime: formatHour(point.time),
      모아날씨: point.meanTemp,
    };
    for (const model of availableModels) {
      row[MODEL_META[model].shortName] = point.modelValues[model] ?? null;
    }
    return row;
  });

  // 2. 강수확률 차트 데이터 (%)
  const precipProbData = hourly.map((point) => {
    const row: Record<string, string | number | null> = {
      fullTime: point.time,
      displayTime: formatHour(point.time),
      모아날씨: point.meanPrecipProb,
    };
    for (const model of availableModels) {
      row[MODEL_META[model].shortName] = point.modelPrecipProbs?.[model] ?? null;
    }
    return row;
  });

  // 3. 예상 강수량 차트 데이터 (mm)
  const precipAmountData = hourly.map((point) => {
    const row: Record<string, string | number | null> = {
      fullTime: point.time,
      displayTime: formatHour(point.time),
      모아날씨: point.meanPrecipitation,
    };
    for (const model of availableModels) {
      row[MODEL_META[model].shortName] = point.modelPrecipAmounts?.[model] ?? null;
    }
    return row;
  });

  // 현재 시각(진입 시점)과 일치하는 hourly 데이터 찾기
  const now = new Date();
  const currentHourPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}`;
  
  const currentPoint = hourly.find((h) => h.time.startsWith(currentHourPrefix)) ?? hourly[0];
  const currentFullTime = currentPoint ? currentPoint.time : hourly[0]?.time;
  const currentDisplayTime = currentPoint ? formatHour(currentPoint.time) : "";

  const AXIS_TICK_STYLE = {
    fontSize: 11,
    fill: "var(--color-text-3)",
    fontFamily: "inherit",
  };

  return (
    <section id="section-charts" aria-labelledby="heading-charts">
      <div className="card overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-[var(--color-border)] flex-wrap gap-2">
          <div>
            <h2
              id="heading-charts"
              className="text-sm font-bold text-[var(--color-text-1)]"
            >
              시간대별 예측 비교
            </h2>
            <p className="text-xs text-[var(--color-text-3)] mt-0.5">
              과거 3시간 ~ 향후 48시간 · 5대 기상 모델 예측선 비교
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="hidden xs:inline-block text-[11px] text-[var(--color-text-3)] bg-[var(--color-surface-2)] px-2.5 py-1 rounded-full border border-[var(--color-border)]">
              ↔ 좌우 가로 스크롤 가능
            </span>
            {currentDisplayTime && (
              <div className="flex flex-col items-end text-right px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-400 text-xs font-semibold leading-snug">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                  <span>접속 시간 기준({currentDisplayTime})</span>
                </div>
                <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                  파란 점선
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 space-y-8">
          {/* ─── 1. 🌡️ 5대 모델 기온 비교 (°C) ────────────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-[var(--color-text-2)] uppercase tracking-wide">
                🌡️ 5대 모델 기온 비교 (°C)
              </h3>
              <span className="text-[11px] text-[var(--color-text-3)] sm:hidden">
                ↔ 터치하여 좌우 스크롤
              </span>
            </div>

            <div className="w-full overflow-x-auto pb-2 scrollbar-thin">
              <div
                className="min-w-[880px] sm:min-w-full"
                style={{ height: "260px" }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={tempData}
                    margin={{ top: 30, right: 25, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="fullTime"
                      tickFormatter={formatHour}
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}°`}
                      domain={["auto", "auto"]}
                    />
                    <Tooltip content={makeLineTooltip("°C", 0)} />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "11px", paddingTop: "12px" }}
                    />

                    {/* 모델별 선 (가는 선 + 끊김 연결) */}
                    {availableModels.map((model) => (
                      <Line
                        key={model}
                        type="monotone"
                        dataKey={MODEL_META[model].shortName}
                        stroke={MODEL_META[model].color}
                        strokeWidth={1.8}
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        strokeOpacity={0.8}
                        connectNulls
                      />
                    ))}

                    {/* 앙상블 평균선 (모아날씨 - 굵게 강조) */}
                    <Line
                      type="monotone"
                      dataKey="모아날씨"
                      stroke="var(--color-text-1)"
                      strokeWidth={3.5}
                      dot={false}
                      activeDot={{ r: 5, fill: "var(--color-text-1)", strokeWidth: 0 }}
                      connectNulls
                    />

                    {/* 📍 현재 시각 세로 강조선 */}
                    {currentFullTime && (
                      <ReferenceLine
                        x={currentFullTime}
                        stroke="#2563EB"
                        strokeWidth={2.5}
                        strokeDasharray="4 3"
                        label={renderCurrentReferenceLabel(currentDisplayTime)}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* ─── 2. 🌧️ 5대 모델 강수확률 비교 (%) ─────────────────────────── */}
          <div className="pt-4 border-t border-[var(--color-border)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-[var(--color-text-2)] uppercase tracking-wide flex items-center gap-1.5">
                🌧️ 5대 모델 강수확률 비교 (%)
              </h3>
              <span className="text-[11px] text-[var(--color-text-3)] sm:hidden">
                ↔ 터치하여 좌우 스크롤
              </span>
            </div>

            <div className="w-full overflow-x-auto pb-2 scrollbar-thin">
              <div
                className="min-w-[880px] sm:min-w-full"
                style={{ height: "260px" }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={precipProbData}
                    margin={{ top: 30, right: 25, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="fullTime"
                      tickFormatter={formatHour}
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}%`}
                      domain={[0, 100]}
                    />
                    <Tooltip content={makeLineTooltip("%", 0)} />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "11px", paddingTop: "12px" }}
                    />

                    {/* 60% 경보 기준선 */}
                    <ReferenceLine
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

                    {/* 모델별 선 (가는 선 + 끊김 연결) */}
                    {availableModels.map((model) => (
                      <Line
                        key={model}
                        type="monotone"
                        dataKey={MODEL_META[model].shortName}
                        stroke={MODEL_META[model].color}
                        strokeWidth={1.8}
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        strokeOpacity={0.8}
                        connectNulls
                      />
                    ))}

                    {/* 앙상블 평균선 (모아날씨 - 굵게 강조) */}
                    <Line
                      type="monotone"
                      dataKey="모아날씨"
                      stroke="var(--color-text-1)"
                      strokeWidth={3.5}
                      dot={false}
                      activeDot={{ r: 5, fill: "var(--color-text-1)", strokeWidth: 0 }}
                      connectNulls
                    />

                    {/* 📍 현재 시각 세로 강조선 */}
                    {currentFullTime && (
                      <ReferenceLine
                        x={currentFullTime}
                        stroke="#2563EB"
                        strokeWidth={2.5}
                        strokeDasharray="4 3"
                        label={renderCurrentReferenceLabel(currentDisplayTime)}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <p className="text-[10px] text-[var(--color-text-3)] mt-2 text-right">
              ── 주황 점선: 60% 기준선 (비/눈 판정 임계값)
            </p>
          </div>

          {/* ─── 3. 💧 5대 모델 예상 강수량 비교 (mm) ───────────────────────── */}
          <div className="pt-4 border-t border-[var(--color-border)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-[var(--color-text-2)] uppercase tracking-wide flex items-center gap-1.5">
                💧 5대 모델 예상 강수량 비교 (mm)
              </h3>
              <span className="text-[11px] text-[var(--color-text-3)] sm:hidden">
                ↔ 터치하여 좌우 스크롤
              </span>
            </div>

            <div className="w-full overflow-x-auto pb-2 scrollbar-thin">
              <div
                className="min-w-[880px] sm:min-w-full"
                style={{ height: "260px" }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={precipAmountData}
                    margin={{ top: 30, right: 25, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="fullTime"
                      tickFormatter={formatHour}
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={AXIS_TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}mm`}
                      domain={[0, "auto"]}
                    />
                    <Tooltip content={makeLineTooltip("mm", 1)} />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "11px", paddingTop: "12px" }}
                    />

                    {/* 모델별 선 (가는 선 + 끊김 연결) */}
                    {availableModels.map((model) => (
                      <Line
                        key={model}
                        type="monotone"
                        dataKey={MODEL_META[model].shortName}
                        stroke={MODEL_META[model].color}
                        strokeWidth={1.8}
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        strokeOpacity={0.8}
                        connectNulls
                      />
                    ))}

                    {/* 앙상블 평균선 (모아날씨 - 굵게 강조) */}
                    <Line
                      type="monotone"
                      dataKey="모아날씨"
                      stroke="var(--color-text-1)"
                      strokeWidth={3.5}
                      dot={false}
                      activeDot={{ r: 5, fill: "var(--color-text-1)", strokeWidth: 0 }}
                      connectNulls
                    />

                    {/* 📍 현재 시각 세로 강조선 */}
                    {currentFullTime && (
                      <ReferenceLine
                        x={currentFullTime}
                        stroke="#2563EB"
                        strokeWidth={2.5}
                        strokeDasharray="4 3"
                        label={renderCurrentReferenceLabel(currentDisplayTime)}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
