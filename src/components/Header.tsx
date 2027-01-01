import { SAMPLE_LIST } from '../data/sampleSketches';
import type { SimulationDomain } from '../types/simulation';

interface HeaderProps {
  activeDomain: SimulationDomain;
  isMuted: boolean;
  onSelectDomain: (domain: SimulationDomain) => void;
  onToggleMute: () => void;
  onOpenScanModal: () => void;
}

export function Header({
  activeDomain,
  isMuted,
  onSelectDomain,
  onToggleMute,
  onOpenScanModal,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#1F242D] bg-[#FFFBF2]/95 px-3 py-2.5 backdrop-blur-sm sm:px-5 lg:px-6">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {/* Top Row: Logo + Utility Slots (max 3 slots on mobile for zero clipping at 360px) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1F242D] bg-[#FFB82E] shadow-[2px_2px_0_#1F242D]">
              <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" aria-hidden="true">
                <path
                  d="M4 19L32 7L24 30L17 22L4 19Z"
                  fill="#FFFDF8"
                  stroke="#1F242D"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <circle cx="19" cy="16.5" r="1.4" fill="#1F242D" />
                <circle cx="24" cy="14.5" r="1.4" fill="#1F242D" />
                <path
                  d="M20 19.2C21.2 20.2 22.8 19.9 23.5 18.8"
                  stroke="#1F242D"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="truncate font-display text-lg font-bold leading-none tracking-tight text-[#1F242D] sm:text-xl">
                PaperLab Live
              </div>
              <div className="mt-0.5 hidden truncate font-mono text-[10px] font-semibold uppercase tracking-wider text-[#646D7D] sm:block">
                Run My Sketch
              </div>
            </div>
          </div>

          {/* Mobile utility buttons */}
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onToggleMute}
              className="tactile-btn btn-paper h-11 w-11 px-0"
              aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              aria-pressed={isMuted}
            >
              {isMuted ? (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M22 9l-6 6M16 9l6 6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              )}
            </button>
            <button
              type="button"
              data-testid="scan-sketch-btn-mobile"
              onClick={onOpenScanModal}
              className="tactile-btn btn-coral px-3 text-xs sm:text-sm"
            >
              <span aria-hidden="true">📷</span>
              <span className="whitespace-nowrap">Scan Sketch</span>
            </button>
          </div>
        </div>

        {/* Experiment Sample Tabs */}
        <nav
          className="grid grid-cols-3 gap-2 lg:flex lg:items-center lg:gap-2.5"
          aria-label="Sample science experiments"
        >
          {SAMPLE_LIST.map((sample) => {
            const isActive = sample.domain === activeDomain;
            return (
              <button
                key={sample.id}
                type="button"
                data-testid={`tab-${sample.domain}`}
                onClick={() => onSelectDomain(sample.domain)}
                aria-pressed={isActive}
                className={`tactile-btn whitespace-nowrap px-2.5 text-sm sm:px-4 ${
                  isActive ? 'btn-paper-active' : 'btn-paper'
                }`}
              >
                <span aria-hidden="true">{sample.emoji}</span>
                <span>{sample.tabLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop utility buttons */}
        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={onToggleMute}
            className="tactile-btn btn-paper h-11 w-11 px-0"
            aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-pressed={isMuted}
            title={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          >
            {isMuted ? (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M22 9l-6 6M16 9l6 6" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>

          <button
            type="button"
            data-testid="scan-sketch-btn"
            onClick={onOpenScanModal}
            className="tactile-btn btn-coral px-4 text-sm"
          >
            <span aria-hidden="true">📷</span>
            <span className="whitespace-nowrap">Scan Sketch</span>
          </button>
        </div>
      </div>
    </header>
  );
}
