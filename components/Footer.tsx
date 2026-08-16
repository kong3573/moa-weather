"use client";

import { useState } from "react";
import { X, ShieldAlert, FileText, Lock } from "lucide-react";

type ModalType = "terms" | "privacy" | null;

export default function Footer() {
  const [modalType, setModalType] = useState<ModalType>(null);

  return (
    <>
      <footer className="pt-8 pb-12 text-center text-xs text-[var(--color-text-3)] space-y-4 border-t border-[var(--color-border)] mt-8">
        {/* 짧은 법적 면책 고지 문구 (버튼 위) */}
        <div className="max-w-2xl mx-auto px-4">
          <p className="text-xs text-[var(--color-text-2)] bg-[var(--color-surface-2)] p-3 rounded-xl border border-[var(--color-border)] leading-relaxed text-center font-medium">
            ⚠️ <strong>법적 책임 고지:</strong> 모아날씨는 국내외 기상 모델의 수치적 평균값을 제공하는 비전문적 참고용 서비스로, 예보의 정확성을 보증하지 않으며 이에 따른 일체의 법적 책임이 없습니다.
          </p>
        </div>

        {/* 개인정보, 이용안내 버튼 */}
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            id="btn-footer-terms"
            onClick={() => setModalType("terms")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--color-text-2)] hover:text-[var(--color-text-1)] bg-[var(--color-surface-2)] hover:bg-[var(--color-border)] border border-[var(--color-border)] transition-colors"
          >
            <FileText size={13} />
            이용안내 및 면책조항
          </button>
          <button
            id="btn-footer-privacy"
            onClick={() => setModalType("privacy")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--color-text-2)] hover:text-[var(--color-text-1)] bg-[var(--color-surface-2)] hover:bg-[var(--color-border)] border border-[var(--color-border)] transition-colors"
          >
            <Lock size={13} />
            개인정보처리방침
          </button>
        </div>

        {/* 출처 및 저작권 */}
        <div className="space-y-1 text-[11px] text-[var(--color-text-3)] pt-2">
          <p>
            데이터 출처: 대한민국 기상청(KMA) 공공데이터 · ECMWF · GFS · ICON · JMA (Open-Meteo)
          </p>
          <p>© 2025-2026 모아날씨 (MoaWeather) · CrossWeather. All rights reserved.</p>
        </div>
      </footer>

      {/* ─── 약관 / 개인정보 팝업 모달 ──────────────────────────────────────── */}
      {modalType && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
        >
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]">
              <div className="flex items-center gap-2">
                {modalType === "terms" ? (
                  <ShieldAlert size={18} className="text-amber-500" />
                ) : (
                  <Lock size={18} className="text-blue-500" />
                )}
                <h3
                  id="legal-modal-title"
                  className="font-bold text-sm text-[var(--color-text-1)]"
                >
                  {modalType === "terms"
                    ? "이용안내 및 면책고지 (Terms & Disclaimer)"
                    : "개인정보처리방침 (Privacy Policy)"}
                </h3>
              </div>
              <button
                onClick={() => setModalType(null)}
                className="p-1 rounded-lg text-[var(--color-text-3)] hover:text-[var(--color-text-1)] hover:bg-[var(--color-border)] transition-colors"
                aria-label="닫기"
              >
                <X size={18} />
              </button>
            </div>

            {/* 모달 본문 */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs text-[var(--color-text-2)] leading-relaxed">
              {modalType === "terms" ? (
                <>
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-300">
                    <p className="font-bold mb-1">📌 핵심 고지 사항</p>
                    <p>
                      모아날씨는 기상 데이터의 수치적 평균을 단순 제공하는 <strong>비전문적 참고용 서비스</strong>이며, 어떠한 법적 효력이나 보증 책임을 지지 않습니다.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[var(--color-text-1)] mb-1">
                      제1조 (서비스의 목적 및 성격)
                    </h4>
                    <p>
                      모아날씨(MoaWeather)는 대한민국 기상청(KMA), 유럽중기예보센터(ECMWF), 미국 국립환경예측센터(GFS), 독일 기상청(ICON), 일본 기상청(JMA) 등 국내외 공개 수치예보 모델의 데이터를 수집하여 단순 통계적 평균 및 비교 정보를 제공하는 비영리/비전문 참고용 웹 서비스입니다.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[var(--color-text-1)] mb-1">
                      제2조 (법적 면책 및 책임의 한계)
                    </h4>
                    <ul className="list-disc pl-4 space-y-1">
                      <li>
                        본 서비스에서 제공하는 기온, 강수확률, 풍속, 예보 일치도 등의 모든 정보는 알고리즘에 의해 자동 계산된 값이며, 실제 기상 현상과 차이가 발생할 수 있습니다.
                      </li>
                      <li>
                        태풍, 호우, 대설 등 기상재해 및 비상 상황 시에는 반드시 <strong>기상청 공식 기상특보 및 정부 재난문자</strong>를 확인하시기 바랍니다.
                      </li>
                      <li>
                        이용자가 본 서비스의 기상 정보나 앙상블 평균 데이터를 신뢰하여 내린 판단, 야외 활동, 행사, 영농, 출퇴근, 운송, 사업적 결정 등으로 인해 발생한 <strong>어떠한 직·간접적 손해나 불이익에 대해서도 모아날씨는 일체의 법적 책임을 지지 않습니다.</strong>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-bold text-[var(--color-text-1)] mb-1">
                      제3조 (데이터의 갱신 및 서비스 변경)
                    </h4>
                    <p>
                      데이터 제공처(API)의 네트워크 지연, 서버 점검, 모델 개편 등에 따라 정보 업데이트가 지연되거나 일시 중단될 수 있으며, 사전 고지 없이 서비스 기능이 변경될 수 있습니다.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-900 dark:text-blue-300">
                    <p className="font-bold mb-1">🔒 개인정보 보호 원칙</p>
                    <p>
                      모아날씨는 회원가입이 필요 없으며, 사용자를 식별할 수 있는 어떠한 개인정보도 영구 저장하지 않습니다.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[var(--color-text-1)] mb-1">
                      1. 수집하는 개인정보 항목
                    </h4>
                    <p>
                      본 서비스는 이름, 전화번호, 이메일, 주민번호 등 개인을 식별할 수 있는 개인정보를 일체 수집하거나 저장하지 않습니다.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[var(--color-text-1)] mb-1">
                      2. 위치정보(GPS)의 이용 및 즉시 파기
                    </h4>
                    <ul className="list-disc pl-4 space-y-1">
                      <li>
                        사용자가 위치 접근 권한을 허용한 경우, 현재 계신 지역의 실시간 날씨 데이터를 Open-Meteo 및 기상청 API에 요청하기 위해 위도/경도 좌표가 브라우저 내에서 일시적으로만 사용됩니다.
                      </li>
                      <li>
                        해당 좌표 정보는 서버 데이터베이스에 영구 저장되거나 제3자에게 제공되지 않으며, 날씨 조회 후 즉시 폐기됩니다.
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-bold text-[var(--color-text-1)] mb-1">
                      3. 브라우저 로컬 저장소(localStorage) 이용
                    </h4>
                    <p>
                      다크모드/라이트모드 화면 테마 설정값 등 사용자 편의를 위한 최소한의 비식별 환경 설정만이 이용자의 브라우저 로컬 저장소에 저장됩니다.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* 모달 푸터 */}
            <div className="px-5 py-3 border-t border-[var(--color-border)] bg-[var(--color-surface-2)] flex justify-end">
              <button
                onClick={() => setModalType(null)}
                className="px-4 py-1.5 rounded-lg bg-[var(--color-text-1)] text-[var(--color-surface)] text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                확인 및 닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
