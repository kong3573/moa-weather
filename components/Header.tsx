"use client";

import { useState, useEffect, useRef } from "react";
import { MapPin, Navigation, Search, Cloud, Moon, Sun, X } from "lucide-react";
import { searchCities, type KoreanCity } from "@/lib/weather/cities";

interface HeaderProps {
  selectedCity: KoreanCity | null;
  onSelectCity: (city: KoreanCity) => void;
  onGpsClick: () => void;
  isGpsLoading: boolean;
}

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      id="btn-theme-toggle"
      onClick={toggle}
      aria-label={dark ? "라이트 모드로 전환" : "다크 모드로 전환"}
      className="flex items-center justify-center w-9 h-9 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-2)] hover:text-[var(--color-text-1)] hover:bg-[var(--color-surface-2)] transition-all duration-200"
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

export default function Header({
  selectedCity,
  onSelectCity,
  onGpsClick,
  isGpsLoading,
}: HeaderProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<KoreanCity[]>([]);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 검색
  useEffect(() => {
    const cities = searchCities(query);
    setResults(cities);
  }, [query]);

  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        !inputRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function handleSelect(city: KoreanCity) {
    onSelectCity(city);
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur-xl">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
        {/* 로고 */}
        <a
          href="/"
          id="link-home-logo"
          className="flex items-center gap-2 shrink-0 group"
          aria-label="모아날씨 홈으로"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-md shadow-sky-500/30 group-hover:scale-105 transition-transform duration-200">
            <Cloud size={16} className="text-white" strokeWidth={2.5} />
          </div>
          <div className="hidden sm:flex flex-col leading-none">
            <span className="text-sm font-bold tracking-tight text-[var(--color-text-1)]">
              모아날씨
            </span>
            <span className="text-[10px] text-[var(--color-text-3)] font-medium tracking-wider uppercase">
              CrossWeather
            </span>
          </div>
        </a>

        {/* 검색창 */}
        <div className="flex-1 relative">
          <div className="flex items-center gap-2 px-3 h-10 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-2)] focus-within:border-[var(--color-accent)] focus-within:bg-[var(--color-surface)] transition-all duration-200">
            <Search size={14} className="text-[var(--color-text-3)] shrink-0" />
            <input
              ref={inputRef}
              id="input-city-search"
              type="text"
              placeholder="도시 검색... (서울, 부산, Jeju...)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setOpen(true)}
              className="flex-1 bg-transparent text-sm text-[var(--color-text-1)] placeholder:text-[var(--color-text-3)] outline-none min-w-0"
              autoComplete="off"
            />
            {query && (
              <button
                id="btn-clear-search"
                onClick={() => { setQuery(""); inputRef.current?.focus(); }}
                className="text-[var(--color-text-3)] hover:text-[var(--color-text-1)] transition-colors"
                aria-label="검색어 지우기"
              >
                <X size={13} />
              </button>
            )}
            {selectedCity && !query && (
              <span className="text-xs font-medium text-[var(--color-accent)] flex items-center gap-1 shrink-0">
                <MapPin size={11} />
                {selectedCity.name}
              </span>
            )}
          </div>

          {/* 드롭다운 */}
          {open && results.length > 0 && (
            <div
              ref={dropdownRef}
              className="absolute top-full left-0 right-0 mt-2 card shadow-[var(--shadow-lg)] overflow-hidden z-50"
            >
              <ul role="listbox" aria-label="검색 결과">
                {results.map((city) => (
                  <li key={`${city.latitude}-${city.longitude}`} role="option">
                    <button
                      id={`btn-city-${city.nameEn.toLowerCase().replace(/\s/g, "-")}`}
                      onClick={() => handleSelect(city)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[var(--color-surface-2)] transition-colors duration-100 text-sm"
                    >
                      <MapPin size={13} className="text-[var(--color-text-3)] shrink-0" />
                      <span className="font-medium text-[var(--color-text-1)]">
                        {city.name}
                      </span>
                      <span className="text-[var(--color-text-3)] text-xs">
                        {city.region}
                      </span>
                      <span className="ml-auto text-[var(--color-text-3)] text-xs font-mono">
                        {city.nameEn}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* GPS 버튼 */}
        <button
          id="btn-gps-location"
          onClick={onGpsClick}
          disabled={isGpsLoading}
          aria-label="현재 위치 사용"
          className="flex items-center justify-center w-9 h-9 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-2)] hover:text-[var(--color-accent)] hover:border-[var(--color-accent)] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
        >
          <Navigation
            size={15}
            className={isGpsLoading ? "animate-pulse" : ""}
          />
        </button>

        {/* 다크모드 토글 */}
        <ThemeToggle />
      </div>
    </header>
  );
}
