import React, { useState } from 'react';
import { GradeMode, LangCode } from '../types/simulation';
import { COPY } from '../i18n/copy';
import { SAMPLES } from '../data/samples';
import { TopGlassBar } from '../components/TopGlassBar';
import { PipRig } from '../components/PipRig';
import { playButtonTap, playPaperFlip } from '../audio/livingAudio';

interface HomeScreenProps {
  grade: GradeMode;
  lang: LangCode;
  muted: boolean;
  sleepy: boolean;
  gaze: { x: number; y: number };
  onChangeGrade: (g: GradeMode) => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onOpenCamera: () => void;
  onOpenGallery: () => void;
  onDropImage: (dataUrl: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  grade,
  lang,
  muted,
  sleepy,
  gaze,
  onChangeGrade,
  onToggleLang,
  onToggleMute,
  onOpenCamera,
  onOpenGallery,
  onDropImage,
}) => {
  const t = COPY[lang];
  const [fanHovered, setFanHovered] = useState(false);
  const [pipToast, setPipToast] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onDropImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden"
      style={{
        background:
          'linear-gradient(178deg, #D5F4E8 0%, #E7F6FE 46%, #FCF4E4 100%)',
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      {/* Atmospheric drifting pastel orbs */}
      <div className="pointer-events-none fixed -top-24 -left-24 h-72 w-72 rounded-full bg-[#A7F3D0]/35 blur-3xl anim-float" />
      <div className="pointer-events-none fixed top-1/4 -right-24 h-80 w-80 rounded-full bg-[#C4B5FD]/30 blur-3xl anim-breathe" />

      <TopGlassBar
        variant="home"
        grade={grade}
        lang={lang}
        muted={muted}
        onGoHome={() => undefined}
        onChangeGrade={onChangeGrade}
        onToggleLang={onToggleLang}
        onToggleMute={onToggleMute}
      />

      {/* Main Centered Hero Diorama Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-between px-4 pb-safe pt-3 sm:pt-5">
        {/* Mobile SD | SMP | SMA switch */}
        <div className="glass-pill inline-flex sm:hidden items-center gap-0.5 rounded-full p-1 mb-2">
          {(['SD', 'SMP', 'SMA'] as GradeMode[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                playButtonTap();
                onChangeGrade(g);
              }}
              className={`spring-btn h-9 min-h-[36px] min-w-[48px] rounded-full px-3 text-xs font-extrabold ${
                grade === g ? 'bg-[#11131A] text-white' : 'text-[#464D5E]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Bold Editorial Headline */}
        <div className="text-center max-w-xl mt-1 sm:mt-2">
          <h1 className="text-[32px] sm:text-[48px] md:text-[54px] font-extrabold leading-[1.03] tracking-[-0.035em] text-[#11131A]">
            {t.homeHeadline1}
            <br />
            <span className="bg-gradient-to-r from-[#FF5A36] via-[#F59E0B] to-[#1E78FF] bg-clip-text text-transparent">
              {t.homeHeadline2}
            </span>
          </h1>
          <p className="mt-2.5 text-sm sm:text-base font-medium text-[#465164] max-w-md mx-auto">
            {t.homeSub}
          </p>

          {/* 3 Gentle World Chips (Informational, NOT rigid tabs) */}
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="glass-pill rounded-full px-3 py-1 text-[11px] font-bold text-[#9A5504]">
              {t.worldMotion}
            </span>
            <span className="glass-pill rounded-full px-3 py-1 text-[11px] font-bold text-[#124EB3]">
              {t.worldWater}
            </span>
            <span className="glass-pill rounded-full px-3 py-1 text-[11px] font-bold text-[#5627B5]">
              {t.worldLight}
            </span>
          </div>
        </div>

        {/* Breathing Hero Diorama + Live Interactive PipRig */}
        <div className="relative my-3 sm:my-4 flex w-full max-w-3xl items-end justify-center">
          {/* Open Sketchbook Diorama Art (cleanly Pip-free so live PipRig is the sole mascot!) */}
          <div className="relative w-full max-w-[440px] sm:max-w-[540px] anim-breathe">
            <img
              src="./art/home-diorama.webp"
              alt="PaperLab Live living sketchbook diorama"
              className="w-full h-auto rounded-3xl select-none pointer-events-none"
              style={{
                WebkitMaskImage:
                  'radial-gradient(ellipse 58% 58% at 50% 54%, black 56%, transparent 98%)',
                maskImage:
                  'radial-gradient(ellipse 58% 58% at 50% 54%, black 56%, transparent 98%)',
              }}
            />
          </div>

          {/* Live Expressive PipRig (clickable: jump / spin / giggle!) */}
          <div className="absolute right-2 sm:right-10 md:right-16 bottom-3 sm:bottom-8 z-20 flex flex-col items-center">
            {(pipToast || sleepy) && (
              <div className="glass-pill anim-pop-spring mb-1 rounded-2xl px-2.5 py-1 text-[10px] font-bold text-[#252A38] whitespace-nowrap">
                {pipToast ?? t.pipYawn}
              </div>
            )}
            <PipRig
              pose="idle"
              size={92}
              gaze={gaze}
              sleepy={sleepy}
              onTap={() => {
                setPipToast(t.pipGiggle);
                window.setTimeout(() => setPipToast(null), 1500);
              }}
              ariaLabel={t.tapPipHint}
            />
            <span className="glass-pill -mt-1 rounded-full px-2 py-0.5 font-mono-tech text-[9px] font-bold text-[#4A5164] pointer-events-none">
              {t.tapPipHint}
            </span>
          </div>
        </div>

        {/* Bottom Primary CTA & Mulchy Fan-Out Gallery Trigger */}
        <div className="flex w-full max-w-2xl flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-4 pb-3">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onOpenCamera();
            }}
            className="obsidian-pill spring-btn inline-flex h-13 min-h-[52px] items-center justify-center gap-2 rounded-full px-7 text-sm sm:text-base font-extrabold"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            {t.scanPaper}
          </button>

          <button
            type="button"
            onMouseEnter={() => setFanHovered(true)}
            onMouseLeave={() => setFanHovered(false)}
            onClick={() => {
              playPaperFlip();
              onOpenGallery();
            }}
            className="glass-pill spring-btn inline-flex h-13 min-h-[52px] items-center justify-center gap-3 rounded-full px-5 text-xs sm:text-sm font-extrabold"
          >
            {/* Mini 3-card Mulchy Fan-Out preview */}
            <span className="relative flex h-7 w-11 items-center justify-center shrink-0">
              {[SAMPLES[0], SAMPLES[3], SAMPLES[4]].map((s, idx) => {
                const off = idx - 1;
                const tx = fanHovered ? off * 12 : off * 6;
                const rot = fanHovered ? off * 18 : off * 8;
                return (
                  <img
                    key={s.id}
                    src={s.thumbImage}
                    alt=""
                    className="absolute h-6 w-7 rounded-[5px] object-cover border border-white shadow-sm"
                    style={{
                      transform: `translateX(${tx}px) rotate(${rot}deg)`,
                      transition: 'transform 340ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                      zIndex: idx === 1 ? 3 : 2,
                    }}
                  />
                );
              })}
            </span>
            <span>{t.trySamples}</span>
          </button>
        </div>

        <div className="hidden sm:block text-[11px] font-medium text-[#647084] pb-1">
          {t.dropHint}
        </div>
      </main>

      {/* Drag & Drop Paper Overlay (Desktop) */}
      {dragging && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10B981]/20 backdrop-blur-md p-8 pointer-events-none">
          <div className="glass-sheet rounded-[32px] border-2 border-dashed border-[#10B981] px-10 py-12 text-center">
            <div className="text-xl font-extrabold text-[#056648]">{t.dropHint}</div>
          </div>
        </div>
      )}
    </div>
  );
};
