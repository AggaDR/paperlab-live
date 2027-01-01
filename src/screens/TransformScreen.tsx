import React, { useEffect, useState } from 'react';
import { LangCode } from '../types/simulation';
import { COPY } from '../i18n/copy';
import { PipRig } from '../components/PipRig';
import { playButtonTap } from '../audio/livingAudio';

interface TransformScreenProps {
  lang: LangCode;
  paperImage: string;
  waitingForApi?: boolean;
  onCancel: () => void;
  onOpenBehindScene: () => void;
  onComplete: () => void;
}

export const TransformScreen: React.FC<TransformScreenProps> = ({
  lang,
  paperImage,
  waitingForApi = false,
  onCancel,
  onOpenBehindScene,
  onComplete,
}) => {
  const t = COPY[lang];
  const [progress, setProgress] = useState(12);
  const waitingRef = React.useRef(waitingForApi);
  waitingRef.current = waitingForApi;
  const completedRef = React.useRef(false);

  useEffect(() => {
    completedRef.current = false;
    const start = performance.now();
    const minDuration = 1850;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const rawPct = (elapsed / minDuration) * 100;
      const pct = waitingRef.current ? Math.min(88, rawPct) : Math.min(100, rawPct);
      setProgress(pct);
      if (pct >= 100 && !waitingRef.current && !completedRef.current) {
        completedRef.current = true;
        onComplete();
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [onComplete]);

  const stageMsg =
    progress < 36 ? t.transformStep1 : progress < 78 ? t.transformStep2 : t.transformStep3;

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F5ECDD]">
      {/* Original paper stays visible while glowing golden sweep lifts the strokes */}
      <img
        src={paperImage || './art/transform-paper.webp'}
        alt="Scanning sketch"
        className="absolute inset-0 h-full w-full object-cover opacity-90"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,214,102,0.18) 0%, rgba(17,19,26,0.28) 100%)',
        }}
      />

      {/* Luminous Golden Ink Sweep Beam */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10">
        <div
          className="anim-golden-sweep absolute top-0 bottom-0 w-44"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,210,80,0) 0%, rgba(255,204,70,0.48) 50%, rgba(255,210,80,0) 100%)',
          }}
        />
      </div>

      {/* Top Glass Header */}
      <div className="relative z-20 flex w-full items-center justify-between px-4 pt-safe pt-2">
        <button
          type="button"
          onClick={() => {
            playButtonTap();
            onCancel();
          }}
          className="glass-pill spring-btn inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-4 text-xs font-extrabold"
        >
          ✕ {t.cancel}
        </button>

        <button
          type="button"
          onClick={() => {
            playButtonTap();
            onOpenBehindScene();
          }}
          className="glass-pill spring-btn inline-flex h-11 min-h-[44px] items-center gap-1 rounded-full px-4 text-xs font-bold text-[#5627B5]"
        >
          {t.behindScene} ↗
        </button>
      </div>

      {/* Center Pip Scanning With Magnifying Lens */}
      <div className="relative z-20 flex flex-1 flex-col items-center justify-center">
        <div
          className="transition-transform duration-700"
          style={{ transform: `translateX(${(progress - 50) * 0.9}px)` }}
        >
          <PipRig pose="scanning" size={140} gaze={{ x: (progress - 50) / 50, y: 0.45 }} />
        </div>
      </div>

      {/* Poetic Bottom Status Capsule */}
      <div className="relative z-20 mx-auto w-full max-w-md px-4 pb-safe mb-4">
        <div className="glass-sheet anim-pop-spring rounded-[24px] p-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-sm font-extrabold text-[#11131A]">✦ {stageMsg}</span>
            <span className="font-mono-tech text-xs font-bold text-[#9A5504]">
              {Math.round(progress)}%
            </span>
          </div>
          <p className="text-xs text-[#5C6478] mb-3">{t.transformSub}</p>
          <div className="h-2 w-full rounded-full bg-black/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #F59E0B, #FF5A36, #FBBF24)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
