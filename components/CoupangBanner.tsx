"use client";

import { useEffect, useRef } from "react";

interface CoupangBannerProps {
  id: number;
  trackingCode?: string;
  subId?: string;
  template?: string;
  showDisclaimer?: boolean;
  className?: string;
}

export default function CoupangBanner({
  id,
  trackingCode = "AF7547927",
  subId = "moaweather",
  template = "carousel",
  showDisclaimer = false,
  className = "",
}: CoupangBannerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 실제 렌더링 컨테이너 너비 계산 (PC: 약 840px, 모바일: 화면폭)
    const clientWidth = container.clientWidth || (typeof window !== "undefined" ? window.innerWidth - 32 : 840);
    const targetWidth = Math.min(Math.max(clientWidth, 320), 860);

    // 기존 자식 요소 초기화
    container.innerHTML = "";

    // iframe을 생성하여 document.write 충돌 방지 및 안전한 스크립트 격리 실행
    const iframe = document.createElement("iframe");
    iframe.style.width = "100%";
    iframe.style.height = "140px";
    iframe.style.border = "none";
    iframe.style.overflow = "hidden";
    iframe.scrolling = "no";
    iframe.title = `coupang-ads-${id}`;

    container.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1" />
            <style>
              html, body {
                margin: 0;
                padding: 0;
                width: 100%;
                height: 100%;
                display: flex;
                justify-content: center;
                align-items: center;
                background: transparent;
                overflow: hidden;
              }
              iframe {
                width: 100% !important;
                max-width: 100% !important;
                margin: 0 auto !important;
              }
            </style>
          </head>
          <body>
            <script src="https://ads-partners.coupang.com/g.js"></script>
            <script>
              try {
                new PartnersCoupang.G({
                  id: ${id},
                  template: "${template}",
                  trackingCode: "${trackingCode}",
                  subId: "${subId}",
                  width: "${Math.round(targetWidth)}",
                  height: "140",
                  tsource: ""
                });
              } catch (e) {
                console.warn("[Coupang Ads Error]", e);
              }
            </script>
          </body>
        </html>
      `);
      doc.close();
    }
  }, [id, trackingCode, subId, template]);

  return (
    <div
      className={`card w-full flex flex-col items-center justify-center p-2 sm:p-3 my-4 overflow-hidden transition-all ${className}`}
    >
      {/* 배너 iframe 캔버스 - PC 다른 구역들과 100% 동일한 가로폭 */}
      <div
        ref={containerRef}
        className="w-full h-[140px] flex items-center justify-center overflow-hidden"
      />

      {/* 하단 배너의 하단에만 표시되는 파트너스 고지 텍스트 */}
      {showDisclaimer && (
        <p className="w-full text-center pt-2 text-[10px] text-[var(--color-text-3)] opacity-75">
          이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
        </p>
      )}
    </div>
  );
}
