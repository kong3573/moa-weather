"use client";

import type { ReliabilityScore } from "@/lib/weather/types";

interface ReliabilityBadgeProps {
  reliability: ReliabilityScore;
  showLabel?: boolean;
}

const LEVEL_CONFIG = {
  very_high: {
    emoji: "✅",
    gauge: 3,
  },
  moderate: {
    emoji: "🟡",
    gauge: 2,
  },
  low: {
    emoji: "🔴",
    gauge: 1,
  },
};

export default function ReliabilityBadge({
  reliability,
  showLabel = true,
}: ReliabilityBadgeProps) {
  const { level, label, deltaT, color, bgColor } = reliability;
  const cfg = LEVEL_CONFIG[level];

  const tooltipText = `모델 간 예보 격차: ${deltaT}°C (국내외 4개 기상 모델의 최고-최저 기온 차이입니다. 차이가 적을수록 예보가 일치하고 신뢰도가 높습니다.)`;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${bgColor} cursor-help transition-all duration-200 hover:shadow-sm`}
      role="status"
      title={tooltipText}
      aria-label={tooltipText}
    >
      <span>{cfg.emoji}</span>
      {showLabel && (
        <span className={color}>{label}</span>
      )}
      <span className="flex items-center gap-0.5">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={`w-1.5 h-3 rounded-sm transition-all duration-300 ${
              bar <= cfg.gauge ? color.replace("text-", "bg-") : "bg-[var(--color-border)]"
            }`}
          />
        ))}
      </span>
      <span className="text-[var(--color-text-2)] font-medium">
        예보 격차 <strong className="tabular-nums">{deltaT}°C</strong>
      </span>
    </div>
  );
}
