"use client";

import type { WeatherConsensus } from "@/lib/weather/types";
import { MODEL_META, getWeatherCodeInfo } from "@/lib/weather/types";
import ReliabilityBadge from "./ReliabilityBadge";

interface ModelCompareTableProps {
  consensus: WeatherConsensus;
}

function PrecipBar({ value }: { value: number | null }) {
  if (value === null) return <span className="text-[var(--color-text-3)]">—</span>;
  const pct = Math.round(value);
  const color =
    pct >= 70
      ? "bg-blue-500"
      : pct >= 40
      ? "bg-sky-400"
      : "bg-slate-300 dark:bg-slate-600";
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 h-1.5 rounded-full bg-[var(--color-border)] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs tabular-nums font-medium text-[var(--color-text-2)] w-9 text-right">
        {pct}%
      </span>
    </div>
  );
}

export default function ModelCompareTable({ consensus }: ModelCompareTableProps) {
  const { models, current } = consensus;

  // 현재 시각 기준 가장 가까운 시간대 데이터 매핑
  const nowMs = Date.now();
  const modelRows = models.map((m) => {
    let nearestHourly: (typeof m.hourly)[0] | undefined;
    let minDiff = Infinity;
    for (const h of m.hourly) {
      const diff = Math.abs(new Date(h.time).getTime() - nowMs);
      if (diff < minDiff) {
        minDiff = diff;
        nearestHourly = h;
      }
    }

    const meta = MODEL_META[m.model];
    const codeInfo = getWeatherCodeInfo(m.current.weatherCode);

    return {
      meta,
      temperature: m.current.temperature,
      apparentTemp: m.current.apparentTemp,
      precipProb: nearestHourly?.precipProbability ?? null,
      windSpeed: m.current.windSpeed,
      weatherDescription: codeInfo.description,
      weatherCode: m.current.weatherCode,
    };
  });

  return (
    <section id="section-model-compare" aria-labelledby="heading-model-compare">
      <div className="card overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-[var(--color-border)]">
          <div>
            <h2
              id="heading-model-compare"
              className="text-sm font-bold text-[var(--color-text-1)]"
            >
              실시간 기상모델 비교
            </h2>
            <p className="text-xs text-[var(--color-text-3)] mt-0.5">
              한국 기상청 · ECMWF · GFS · ICON · JMA (5대 모델)
            </p>
          </div>
          <ReliabilityBadge reliability={current.reliability} showLabel={false} />
        </div>

        {/* 테이블 — 모바일에선 수직 카드, 데스크탑에선 수평 테이블 */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-2)]">
                <th className="text-left px-5 py-3 text-xs font-semibold text-[var(--color-text-3)] uppercase tracking-wide w-36">
                  모델
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--color-text-3)] uppercase tracking-wide">
                  기온
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--color-text-3)] uppercase tracking-wide">
                  체감
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-3)] uppercase tracking-wide">
                  강수확률
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-[var(--color-text-3)] uppercase tracking-wide hidden sm:table-cell">
                  풍속
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--color-text-3)] uppercase tracking-wide hidden md:table-cell">
                  날씨
                </th>
              </tr>
            </thead>
            <tbody>
              {/* 🏆 모아날씨 (앙상블 합의 요약) - 최상단 배치 */}
              <tr className="bg-sky-500/10 dark:bg-sky-950/40 border-b-2 border-sky-500/40 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full shrink-0 bg-sky-500 shadow-sm shadow-sky-500/50" />
                    <div>
                      <span className="font-bold text-sky-600 dark:text-sky-400 text-sm flex items-center gap-1">
                        ✨ 모아날씨
                      </span>
                      <span className="block text-[10px] text-[var(--color-text-3)] font-medium">
                        5개 모델 앙상블 평균
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 text-right">
                  <span className="text-lg font-black tabular-nums text-sky-600 dark:text-sky-400">
                    {current.meanTemp !== null
                      ? `${Math.round(current.meanTemp)}°`
                      : "—"}
                  </span>
                </td>
                <td className="px-4 py-4 text-right">
                  <span className="text-sm tabular-nums font-bold text-sky-600 dark:text-sky-400">
                    {current.meanApparentTemp !== null
                      ? `${Math.round(current.meanApparentTemp)}°`
                      : "—"}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <PrecipBar value={current.meanPrecipProb} />
                </td>
                <td className="px-4 py-4 text-right hidden sm:table-cell">
                  <span className="text-xs tabular-nums font-bold text-sky-600 dark:text-sky-400">
                    {current.meanWindSpeed !== null
                      ? `${current.meanWindSpeed.toFixed(1)} m/s`
                      : "—"}
                  </span>
                </td>
                <td className="px-4 py-4 hidden md:table-cell">
                  <span className="text-xs font-bold text-sky-600 dark:text-sky-400">
                    {current.weatherDescription}
                  </span>
                </td>
              </tr>

              {/* 개별 5대 모델 행 */}
              {modelRows.map((row) => (
                <tr
                  key={row.meta.id}
                  className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-2)] transition-colors duration-100"
                >
                  {/* 모델명 */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.meta.color }}
                      />
                      <div>
                        <span className="font-semibold text-[var(--color-text-1)] text-xs">
                          {row.meta.flag} {row.meta.shortName}
                        </span>
                        <span className="block text-[10px] text-[var(--color-text-3)]">
                          {row.meta.name}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* 기온 */}
                  <td className="px-4 py-3.5 text-right">
                    <span className="text-base font-black tabular-nums text-[var(--color-text-1)]">
                      {row.temperature !== null
                        ? `${Math.round(row.temperature)}°`
                        : "—"}
                    </span>
                  </td>

                  {/* 체감 */}
                  <td className="px-4 py-3.5 text-right">
                    <span className="text-sm tabular-nums text-[var(--color-text-2)]">
                      {row.apparentTemp !== null
                        ? `${Math.round(row.apparentTemp)}°`
                        : "—"}
                    </span>
                  </td>

                  {/* 강수확률 바 */}
                  <td className="px-4 py-3.5">
                    <PrecipBar value={row.precipProb} />
                  </td>

                  {/* 풍속 */}
                  <td className="px-4 py-3.5 text-right hidden sm:table-cell">
                    <span className="text-xs tabular-nums text-[var(--color-text-2)]">
                      {row.windSpeed !== null
                        ? `${row.windSpeed.toFixed(1)} m/s`
                        : "—"}
                    </span>
                  </td>

                  {/* 날씨 설명 */}
                  <td className="px-4 py-3.5 hidden md:table-cell">
                    <span className="text-xs text-[var(--color-text-2)]">
                      {row.weatherDescription}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
