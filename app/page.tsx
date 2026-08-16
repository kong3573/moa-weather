"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import ModelCompareTable from "@/components/ModelCompareTable";
import WeatherChart from "@/components/WeatherChart";
import WeatherSkeleton from "@/components/WeatherSkeleton";
import CoupangBanner from "@/components/CoupangBanner";
import Footer from "@/components/Footer";
import { fetchWeatherClient } from "@/lib/weather/clientApi";
import { DEFAULT_CITY, findNearestCity, type KoreanCity } from "@/lib/weather/cities";
import type { WeatherConsensus } from "@/lib/weather/types";
import { AlertTriangle, RefreshCw } from "lucide-react";

type FetchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: WeatherConsensus }
  | { status: "error"; message: string };

export default function HomePage() {
  const [selectedCity, setSelectedCity] = useState<KoreanCity | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [customCoord, setCustomCoord] = useState<{
    lat: number;
    lon: number;
    name?: string;
  } | null>(null);
  const [fetchState, setFetchState] = useState<FetchState>({ status: "idle" });
  const hasAttemptedAutoGps = useRef(false);

  // ── 날씨 데이터 요청 (브라우저 직접 5대 글로벌 모델 수집 & 앙상블 계산) ──────
  const fetchWeather = useCallback(
    async (lat: number, lon: number, name?: string) => {
      setFetchState({ status: "loading" });
      try {
        const data = await fetchWeatherClient(lat, lon, name);
        setFetchState({ status: "success", data });
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "날씨 데이터를 불러오는데 실패했습니다.";
        setFetchState({ status: "error", message });
      }
    },
    []
  );

  // ── 진입 시 자동 GPS 위치 요청 (초기 1회) ──────────────────────────────────
  useEffect(() => {
    if (hasAttemptedAutoGps.current) return;
    hasAttemptedAutoGps.current = true;

    if (typeof window !== "undefined" && "geolocation" in navigator) {
      setGpsLoading(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsLoading(false);
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          const nearest = findNearestCity(lat, lon);
          const locationLabel = `현재 위치 (${nearest.name})`;

          setCustomCoord({
            lat,
            lon,
            name: locationLabel,
          });
          fetchWeather(lat, lon, locationLabel);
        },
        () => {
          // 사용자가 권한 거부하거나 실패 시 기본 도시(서울)로 fallback
          setGpsLoading(false);
          setSelectedCity(DEFAULT_CITY);
          fetchWeather(DEFAULT_CITY.latitude, DEFAULT_CITY.longitude, DEFAULT_CITY.name);
        },
        { timeout: 7000, maximumAge: 60000, enableHighAccuracy: false }
      );
    } else {
      setSelectedCity(DEFAULT_CITY);
      fetchWeather(DEFAULT_CITY.latitude, DEFAULT_CITY.longitude, DEFAULT_CITY.name);
    }
  }, [fetchWeather]);

  // ── 도시 선택 핸들러 ────────────────────────────────────────────────────────
  function handleSelectCity(city: KoreanCity) {
    setCustomCoord(null);
    setSelectedCity(city);
    fetchWeather(city.latitude, city.longitude, city.name);
  }

  // ── GPS 버튼 수동 클릭 핸들러 ───────────────────────────────────────────────
  function handleGpsClick() {
    if (!navigator.geolocation) {
      alert("이 브라우저는 GPS를 지원하지 않습니다.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const nearest = findNearestCity(lat, lon);
        const locationLabel = `현재 위치 (${nearest.name})`;

        setSelectedCity(null);
        setCustomCoord({
          lat,
          lon,
          name: locationLabel,
        });
        fetchWeather(lat, lon, locationLabel);
      },
      (err) => {
        setGpsLoading(false);
        alert(`위치 권한을 허용해 주세요. (${err.message})`);
      },
      { timeout: 10000, maximumAge: 10000, enableHighAccuracy: true }
    );
  }

  // ── 현재 표시할 위치 이름 ────────────────────────────────────────────────────
  const displayCity = customCoord?.name ?? selectedCity?.name ?? "날씨 예보";

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        selectedCity={customCoord ? null : selectedCity}
        onSelectCity={handleSelectCity}
        onGpsClick={handleGpsClick}
        isGpsLoading={gpsLoading}
      />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 space-y-4">
        {/* 페이지 타이틀 */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--color-text-3)] uppercase tracking-widest mb-1">
              모아날씨 예보
            </p>
            <h2 className="text-xl font-black text-[var(--color-text-1)] tracking-tight">
              {displayCity}{" "}
              <span className="text-[var(--color-text-3)] font-normal text-base">
                날씨 비교
              </span>
            </h2>
          </div>

          {/* 새로고침 버튼 */}
          {fetchState.status === "success" && (
            <button
              id="btn-refresh-weather"
              onClick={() => {
                if (customCoord) {
                  fetchWeather(customCoord.lat, customCoord.lon, customCoord.name);
                } else if (selectedCity) {
                  fetchWeather(selectedCity.latitude, selectedCity.longitude, selectedCity.name);
                }
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-2)] hover:text-[var(--color-text-1)] hover:bg-[var(--color-surface-2)] transition-all duration-200"
              aria-label="날씨 새로고침"
            >
              <RefreshCw size={12} />
              새로고침
            </button>
          )}
        </div>

        {/* ── 콘텐츠 ────────────────────────────────────────────────────────── */}
        {fetchState.status === "loading" || fetchState.status === "idle" ? (
          <WeatherSkeleton />
        ) : fetchState.status === "error" ? (
          <ErrorCard
            message={fetchState.message}
            onRetry={() => {
              if (customCoord) {
                fetchWeather(customCoord.lat, customCoord.lon, customCoord.name);
              } else if (selectedCity) {
                fetchWeather(selectedCity.latitude, selectedCity.longitude, selectedCity.name);
              } else {
                fetchWeather(DEFAULT_CITY.latitude, DEFAULT_CITY.longitude, DEFAULT_CITY.name);
              }
            }}
          />
        ) : (
          <div className="space-y-4">
            {/* 상단 쿠팡 파트너스 배너 */}
            <CoupangBanner id={1018102} />

            {/* 현재위치 구역 */}
            <HeroSection consensus={fetchState.data} />

            {/* 중간 쿠팡 파트너스 배너 */}
            <CoupangBanner id={1018103} />

            {/* 실시간 5대 기상모델 비교 구역 */}
            <ModelCompareTable consensus={fetchState.data} />
            <WeatherChart consensus={fetchState.data} />

            {/* 하단 쿠팡 파트너스 배너 */}
            <CoupangBanner id={1018103} showDisclaimer />

            <Footer />
          </div>
        )}
      </main>
    </div>
  );
}

// ── 에러 카드 ──────────────────────────────────────────────────────────────────
function ErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="card p-8 flex flex-col items-center gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 flex items-center justify-center">
        <AlertTriangle size={24} className="text-red-500" />
      </div>
      <div>
        <h3 className="font-bold text-[var(--color-text-1)] mb-1">
          날씨 데이터를 불러올 수 없어요
        </h3>
        <p className="text-sm text-[var(--color-text-2)]">{message}</p>
      </div>
      <button
        id="btn-retry-weather"
        onClick={onRetry}
        className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-accent)] text-white text-sm font-semibold hover:opacity-90 transition-opacity duration-200"
      >
        <RefreshCw size={14} />
        다시 시도
      </button>
    </div>
  );
}


