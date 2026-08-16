"use client";

import { useEffect, useRef, useState } from "react";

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
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // 컨테이너 너비에 맞춰 쿠팡 680px 고정 규격을 부모 카드 가로폭 100%로 완벽하게 확대/축소 스케일링
  useEffect(() => {
    function updateScale() {
      if (!wrapperRef.current) return;
      const availableWidth = wrapperRef.current.clientWidth;
      if (availableWidth > 0) {
        // 부모 너비에 맞춰 680px 쿠팡 배너를 100% 꽉 차게 스케일
        const newScale = availableWidth / 680;
        setScale(newScale);
      }
    }

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 기존 자식 요소 초기화
    container.innerHTML = "";

    // iframe을 생성하여 쿠팡 파트너스 원본 규격(680x140)으로 안전하게 렌더링
    const iframe = document.createElement("iframe");
    iframe.style.width = "680px";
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
            <meta name="viewport" content="width=680, initial-scale=1" />
            <style>
              html, body {
                margin: 0;
                padding: 0;
                width: 680px;
                height: 140px;
                display: flex;
                justify-content: center;
                align-items: center;
                background: transparent;
                overflow: hidden;
              }
              iframe {
                width: 680px !important;
                height: 140px !important;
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
                  width: "680",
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

  const scaledHeight = Math.round(140 * scale);

  return (
    <div
      ref={wrapperRef}
      className={`card w-full flex flex-col items-center justify-center p-2 sm:p-3 my-4 overflow-hidden transition-all ${className}`}
    >
      {/* 
        부모 카드 너비(PC 860px, 모바일 340px 등)에 맞춰 
        쿠팡 원본 배너를 100% 완벽하게 채우는 반응형 스케일 뷰포트 
      */}
      <div
        className="w-full flex items-center justify-center overflow-hidden"
        style={{ height: `${scaledHeight}px` }}
      >
        <div
          style={{
            width: "680px",
            height: "140px",
            transform: `scale(${scale})`,
            transformOrigin: "center center",
            flexShrink: 0,
          }}
        >
          <div ref={containerRef} className="w-[680px] h-[140px]" />
        </div>
      </div>

      {/* 하단 배너의 하단에만 표시되는 파트너스 고지 텍스트 */}
      {showDisclaimer && (
        <p className="w-full text-center pt-2 text-[10px] text-[var(--color-text-3)] opacity-75">
          이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
        </p>
      )}
    </div>
  );
}
