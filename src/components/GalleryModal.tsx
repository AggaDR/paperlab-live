import React, { useState } from 'react';
import { LangCode, SampleScenario } from '../types/simulation';
import { SAMPLES } from '../data/samples';
import { COPY } from '../i18n/copy';
import { playPaperFlip } from '../audio/livingAudio';

interface GalleryModalProps {
  open: boolean;
  lang: LangCode;
  onClose: () => void;
  onSelectSample: (sample: SampleScenario) => void;
}

export const GalleryModal: React.FC<GalleryModalProps> = ({
  open,
  lang,
  onClose,
  onSelectSample,
}) => {
  const t = COPY[lang];
  const [fanned, setFanned] = useState(true);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#11131A]/35 backdrop-blur-sm p-0 md:p-5">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="glass-sheet anim-pop-spring relative z-10 w-full md:max-w-2xl max-h-[88dvh] overflow-y-auto rounded-t-[28px] md:rounded-[28px] p-4 sm:p-6 pb-safe">
        {/* Mobile grab handle */}
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-black/15 md:hidden" />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#11131A]">
              {t.galleryTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#5C6478]">{t.gallerySub}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              playPaperFlip();
              onClose();
            }}
            className="glass-pill spring-btn h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center shrink-0"
            aria-label={t.close}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Interactive Mulchy-style Fan-Out Deck Header */}
        <button
          type="button"
          onClick={() => {
            playPaperFlip();
            setFanned((v) => !v);
          }}
          className="spring-btn relative mx-auto mb-3.5 flex h-20 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-[#EAF7F2] via-[#FFF9EE] to-[#EFEAFF] border border-white/80 overflow-hidden"
          aria-label={t.fanOutHint}
        >
          {SAMPLES.map((s, idx) => {
            const center = 2;
            const offset = idx - center;
            const tx = fanned ? offset * 40 : offset * 9;
            const rot = fanned ? offset * 10 : offset * 3;
            const ty = fanned ? Math.abs(offset) * 4 - 4 : -4;
            return (
              <div
                key={s.id}
                className="absolute h-14 w-16 rounded-xl border-2 border-white shadow-md overflow-hidden bg-white"
                style={{
                  transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg)`,
                  transition: 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  zIndex: idx === 2 ? 10 : 5 - Math.abs(offset),
                }}
              >
                <img src={s.thumbImage} alt={s.title[lang]} className="w-full h-full object-cover" />
              </div>
            );
          })}
          <span className="glass-pill absolute bottom-1 right-2.5 z-20 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-[#464D5E]">
            {t.fanOutHint}
          </span>
        </button>

        {/* Oriel Translucent Pastel Sleeve Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SAMPLES.map((sample, idx) => {
            const isWide = idx === SAMPLES.length - 1;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  playPaperFlip();
                  onSelectSample(sample);
                }}
                className={`oriel-sleeve spring-btn text-left rounded-2xl p-2 flex ${
                  isWide ? 'sm:col-span-2 flex-row items-center gap-3' : 'flex-col gap-1.5'
                }`}
                style={{ background: sample.sleeveGradient }}
              >
                <div className="oriel-disc" />
                <div
                  className={`relative z-10 overflow-hidden rounded-xl bg-white shadow-sm shrink-0 ${
                    isWide ? 'w-28 h-18 sm:w-36 sm:h-20' : 'w-full h-24'
                  }`}
                >
                  <img
                    src={sample.thumbImage}
                    alt={sample.title[lang]}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="relative z-10 pr-8 min-w-0 flex-1">
                  <div className="font-mono-tech text-[10px] font-bold" style={{ color: sample.accentHex }}>
                    {sample.code}
                  </div>
                  <div className="text-sm font-extrabold text-[#11131A] leading-tight">
                    {sample.title[lang]}
                  </div>
                  <div className="text-xs text-[#5C6478] mt-0.5">{sample.subtitle[lang]}</div>
                  {isWide && (
                    <span className="obsidian-pill mt-1.5 inline-flex rounded-full px-3 py-1 text-[11px] font-bold">
                      {t.openSample} →
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
