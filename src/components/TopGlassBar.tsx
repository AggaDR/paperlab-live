import React, { useState } from 'react';
import { GradeMode, LangCode } from '../types/simulation';
import { COPY } from '../i18n/copy';
import { playButtonTap } from '../audio/livingAudio';

interface TopGlassBarProps {
  variant: 'home' | 'lab';
  grade: GradeMode;
  lang: LangCode;
  muted: boolean;
  onGoHome: () => void;
  onChangeGrade: (g: GradeMode) => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onHoldCompareChange?: (holding: boolean) => void;
  onOpenBehindScene?: () => void;
  onOpenShare?: () => void;
  onScanNew?: () => void;
}

export const TopGlassBar: React.FC<TopGlassBarProps> = ({
  variant,
  grade,
  lang,
  muted,
  onGoHome,
  onChangeGrade,
  onToggleLang,
  onToggleMute,
  onHoldCompareChange,
  onOpenBehindScene,
  onOpenShare,
  onScanNew,
}) => {
  const t = COPY[lang];
  const [menuOpen, setMenuOpen] = useState(false);

  const grades: GradeMode[] = ['SD', 'SMP', 'SMA'];

  return (
    <header className="relative z-40 w-full px-3 sm:px-5 pt-safe">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 sm:gap-3 pt-1">
        {/* Left: Logo PaperLab */}
        <button
          type="button"
          onClick={() => {
            playButtonTap();
            onGoHome();
          }}
          className="glass-pill spring-btn inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-3 sm:px-4 text-xs sm:text-sm font-extrabold tracking-tight shrink-0"
          aria-label="PaperLab Home"
        >
          <span className="text-[#FF5A36]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l2.6 6.7L21 11.2l-6.4 2.5L12 20.5l-2.6-6.8L3 11.2l6.4-2.5L12 2z" />
            </svg>
          </span>
          <span className={variant === 'lab' ? 'hidden sm:inline' : ''}>{t.brand}</span>
        </button>

        {/* Center: SD | SMP | SMA segmented switch */}
        <div
          className={`glass-pill items-center gap-0.5 rounded-full p-1 ${
            variant === 'home' ? 'hidden sm:inline-flex' : 'inline-flex'
          }`}
          role="group"
          aria-label="Grade mode"
        >
          {grades.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                playButtonTap();
                onChangeGrade(g);
              }}
              className={`spring-btn h-9 min-h-[36px] min-w-[40px] sm:min-w-[48px] rounded-full px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-extrabold transition-colors ${
                grade === g ? 'bg-[#11131A] text-white shadow-sm' : 'text-[#464D5E] hover:text-[#11131A]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Right: Quick Mute + ID|EN + Lab Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick Mute Toggle (Blueprint V3 Rev 2!) */}
          <button
            type="button"
            onClick={() => {
              onToggleMute();
            }}
            className="glass-pill spring-btn inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
            aria-label={muted ? t.muteOn : t.muteOff}
            title={muted ? t.muteOn : t.muteOff}
          >
            {muted ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#141720" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M19 5a10 10 0 0 1 0 14" />
              </svg>
            )}
          </button>

          {variant === 'home' && (
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                onToggleLang();
              }}
              className="glass-pill spring-btn inline-flex h-11 min-h-[44px] min-w-[58px] items-center justify-center rounded-full px-3 text-xs font-extrabold"
              aria-label="Toggle language"
            >
              {lang === 'ID' ? 'ID | EN' : 'EN | ID'}
            </button>
          )}

          {variant === 'lab' && (
            <>
              {/* Hold to Compare Eye Button (visible on both HP & Desktop) */}
              <button
                type="button"
                onPointerDown={() => {
                  playButtonTap();
                  onHoldCompareChange?.(true);
                }}
                onPointerUp={() => onHoldCompareChange?.(false)}
                onPointerLeave={() => onHoldCompareChange?.(false)}
                onPointerCancel={() => onHoldCompareChange?.(false)}
                className="glass-pill spring-btn inline-flex h-11 min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold select-none"
                aria-label={t.holdCompare}
                title={t.holdCompare}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span className="hidden lg:inline">{t.holdCompare}</span>
              </button>

              {/* Desktop inline controls */}
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenBehindScene?.();
                }}
                className="glass-pill spring-btn hidden md:inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold text-[#5627B5]"
              >
                {t.behindScene}
              </button>
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenShare?.();
                }}
                className="glass-pill spring-btn hidden md:inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                  <polyline points="16 6 12 2 8 6" />
                  <line x1="12" y1="2" x2="12" y2="15" />
                </svg>
                {t.share}
              </button>
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onScanNew?.();
                }}
                className="coral-pill spring-btn hidden md:inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-4 text-xs font-extrabold"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
                {t.scanNew}
              </button>

              {/* Mobile Overflow Pill Menu */}
              <div className="relative md:hidden">
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    setMenuOpen((v) => !v);
                  }}
                  className="glass-pill spring-btn inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
                  aria-label="More options"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="5" cy="12" r="2" />
                    <circle cx="12" cy="12" r="2" />
                    <circle cx="19" cy="12" r="2" />
                  </svg>
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="glass-sheet anim-pop-spring absolute right-0 top-13 z-50 w-48 rounded-2xl p-2 flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          playButtonTap();
                          onToggleLang();
                        }}
                        className="spring-btn flex h-11 items-center justify-between rounded-xl px-3 text-xs font-bold hover:bg-black/5"
                      >
                        <span>{lang === 'ID' ? 'Bahasa' : 'Language'}</span>
                        <span className="font-mono-tech text-[#1E78FF]">{lang}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          playButtonTap();
                          onOpenBehindScene?.();
                        }}
                        className="spring-btn flex h-11 items-center gap-2 rounded-xl px-3 text-xs font-bold text-[#5627B5] hover:bg-black/5"
                      >
                        <span>{t.behindScene}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          playButtonTap();
                          onOpenShare?.();
                        }}
                        className="spring-btn flex h-11 items-center gap-2 rounded-xl px-3 text-xs font-bold hover:bg-black/5"
                      >
                        <span>{t.share}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          playButtonTap();
                          onScanNew?.();
                        }}
                        className="coral-pill spring-btn flex h-11 items-center justify-center rounded-xl px-3 text-xs font-extrabold"
                      >
                        {t.scanNew}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
