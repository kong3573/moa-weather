import type { Metadata } from "next";
import { Geist, Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const notoSansKR = Noto_Sans_KR({
  variable: "--font-noto-kr",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "모아날씨 | 기상청·글로벌 날씨 비교 및 앙상블 평균 예보",
    template: "%s | 모아날씨",
  },
  description:
    "기상청, 유럽(ECMWF), 미국(GFS) 등 국내외 주요 날씨 예보를 한눈에 비교하고 평균 데이터로 가장 정확한 날씨와 예보 신뢰도를 확인하세요.",
  keywords: [
    "날씨", "기상청", "ECMWF", "GFS", "ICON", "앙상블", "예보", "신뢰도",
    "weather", "forecast", "crossweather", "moaweather",
  ],
  openGraph: {
    title: "모아날씨 | 기상청·글로벌 날씨 비교 및 앙상블 평균 예보",
    description:
      "기상청, 유럽(ECMWF), 미국(GFS) 등 국내외 주요 날씨 예보를 한눈에 비교하고 앙상블 평균 날씨와 예보 신뢰도를 확인하세요.",
    locale: "ko_KR",
    type: "website",
  },
  verification: {
    google: "Bk2ZGdBa_UByTFuQ6idGZE6MR4COcZoCzYW3bS6Djo0",
  },
  alternates: {
    canonical: "https://kong3573.github.io/moa-weather/",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={`${geist.variable} ${notoSansKR.variable} h-full`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var t = localStorage.getItem('theme');
                if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                }
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased font-sans transition-colors duration-300">
        {children}
      </body>
    </html>
  );
}
