import React from 'react';
import { LangCode } from '../types/simulation';
import { COPY } from '../i18n/copy';
import { PipRig } from '../components/PipRig';
import { playButtonTap } from '../audio/livingAudio';

interface ErrorScreenProps {
  lang: LangCode;
  reason?: string | null;
  onRetake: () => void;
  onOpenGallery: () => void;
  onPickTopic: (sampleId: string) => void;
}

export const ErrorScreen: React.FC<ErrorScreenProps> = ({
  lang,
  reason = null,
  onRetake,
  onOpenGallery,
  onPickTopic,
}) => {
  const t = COPY[lang];

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-between px-4 py-6 pb-safe overflow-hidden"
      style={{
        background: 'linear-gradient(175deg, #FFEDE5 0%, #F5ECFA 55%, #EEF2FF 100%)',
      }}
    >
      <div className="text-center max-w-md pt-4">
        <span className="inline-flex rounded-full bg-[#FF5A36]/12 border border-[#FF5A36]/25 px-3 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#C93514] mb-3">
          {t.errorBadge}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#11131A]">
          {t.errorTitle}
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#5C6478]">{t.errorSub}</p>
        {reason && (
          <p
            data-testid="error-reason"
            className="mt-2 inline-block rounded-full bg-white/75 border border-black/8 px-3 py-1 text-[11px] font-semibold text-[#4A5164]"
          >
            {reason}
          </p>
        )}
      </div>

      {/* Puzzled Pip + Crumpled Paper & Sleeping Cat Doodle */}
      <div className="flex flex-col items-center my-3">
        <PipRig pose="confused" size={142} gaze={{ x: 0.25, y: 0.5 }} />
        <img
          src="./art/error-cat-doodle.webp"
          alt="Crumpled paper and sleeping cat doodle"
          className="-mt-4 w-52 sm:w-60 h-auto rounded-2xl pointer-events-none select-none"
          style={{
            WebkitMaskImage:
              'radial-gradient(ellipse 68% 66% at 50% 52%, black 58%, transparent 100%)',
            maskImage:
              'radial-gradient(ellipse 68% 66% at 50% 52%, black 58%, transparent 100%)',
          }}
        />
      </div>

      <div className="w-full max-w-md flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onPickTopic('01-ramp-seesaw');
            }}
            className="glass-pill spring-btn h-12 min-h-[48px] rounded-2xl text-[11px] font-extrabold text-[#9A5504] flex items-center justify-center"
          >
            {t.worldMotion}
          </button>
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onPickTopic('04-egg-saltwater');
            }}
            className="glass-pill spring-btn h-12 min-h-[48px] rounded-2xl text-[11px] font-extrabold text-[#124EB3] flex items-center justify-center"
          >
            {t.worldWater}
          </button>
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onPickTopic('05-optics-prism');
            }}
            className="glass-pill spring-btn h-12 min-h-[48px] rounded-2xl text-[11px] font-extrabold text-[#5627B5] flex items-center justify-center"
          >
            {t.worldLight}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onRetake();
            }}
            className="obsidian-pill spring-btn h-12 min-h-[48px] rounded-full text-sm font-extrabold"
          >
            {t.photoAgain}
          </button>
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onOpenGallery();
            }}
            className="glass-pill spring-btn h-12 min-h-[48px] rounded-full text-sm font-extrabold"
          >
            {t.trySamples}
          </button>
        </div>
      </div>
    </div>
  );
};
