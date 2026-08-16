"use client";

export default function WeatherSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {/* Hero skeleton */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="skeleton h-4 w-28 rounded" />
          <div className="skeleton h-7 w-40 rounded-full" />
        </div>
        <div className="flex items-center gap-6 mb-6">
          <div className="skeleton w-20 h-20 sm:w-24 sm:h-24 rounded-2xl" />
          <div className="space-y-3">
            <div className="skeleton h-16 w-32 rounded" />
            <div className="skeleton h-4 w-20 rounded" />
          </div>
        </div>
        <div className="flex gap-2 mb-6">
          {[1,2,3,4].map(i => (
            <div key={i} className="skeleton h-16 w-20 rounded-xl" />
          ))}
        </div>
        <div className="skeleton h-16 rounded-xl" />
      </div>

      {/* Table skeleton */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--color-border)]">
          <div className="skeleton h-4 w-32 rounded" />
        </div>
        {[1,2,3,4,5].map(i => (
          <div
            key={i}
            className="flex items-center gap-4 px-5 py-4 border-b border-[var(--color-border)] last:border-0"
          >
            <div className="skeleton h-8 w-24 rounded" />
            <div className="skeleton h-6 w-12 rounded ml-auto" />
            <div className="skeleton h-6 w-12 rounded" />
            <div className="skeleton h-4 w-24 rounded" />
          </div>
        ))}
      </div>

      {/* Chart skeleton */}
      <div className="card p-5">
        <div className="skeleton h-4 w-40 rounded mb-6" />
        <div className="skeleton rounded-xl" style={{ height: "clamp(200px, 30vw, 280px)" }} />
        <div className="skeleton h-4 w-40 rounded mt-8 mb-6" />
        <div className="skeleton rounded-xl" style={{ height: "clamp(160px, 25vw, 200px)" }} />
      </div>
    </div>
  );
}
