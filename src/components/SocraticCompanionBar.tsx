import { PipMascot } from './PipMascot';
import type { PipMood } from '../types/simulation';

interface SocraticCompanionBarProps {
  mood: PipMood;
  promptText: string;
}

function moodLabel(mood: PipMood): string {
  switch (mood) {
    case 'shocked':
      return 'Pip · Whoa!';
    case 'thinking':
      return 'Pip · Testing Fix';
    case 'celebrating':
      return 'Pip · Solved!';
    default:
      return 'Pip · Lab Guide';
  }
}

export function SocraticCompanionBar({ mood, promptText }: SocraticCompanionBarProps) {
  const accentBg =
    mood === 'shocked'
      ? 'bg-[#FFE8E6] text-[#D1382E]'
      : mood === 'celebrating'
        ? 'bg-[#E8FAF1] text-[#158A54]'
        : mood === 'thinking'
          ? 'bg-[#EAF4FF] text-[#176EC2]'
          : 'bg-[#FFF3D6] text-[#9E6700]';

  const barHeights = ['40%', '80%', '100%', '65%', '90%', '45%'];

  return (
    <aside
      data-testid="socratic-bar"
      className="fixed bottom-2.5 left-1/2 z-40 w-[calc(100%-24px)] max-w-[920px] -translate-x-1/2"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-live="polite"
      aria-label="Pip Socratic hint bar"
    >
      <div className="flex items-center gap-3 rounded-2xl border-2 border-[#1F242D] bg-white px-3 py-1.5 shadow-[4px_4px_0_#1F242D] sm:gap-3.5 sm:px-4 sm:py-2">
        <PipMascot mood={mood} size={50} />

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border border-[#1F242D] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${accentBg}`}
            >
              {moodLabel(mood)}
            </span>

            {/* Live Golden Soundwave Bars */}
            <div className="flex h-4 items-center gap-[3px]" aria-hidden="true">
              {barHeights.map((h, i) => (
                <span
                  key={i}
                  className="wave-bar block w-[3.5px] rounded-full bg-[#FFB82E]"
                  style={{
                    height: h,
                    animationDelay: `${i * 0.12}s`,
                  }}
                />
              ))}
            </div>
          </div>

          <p className="text-xs font-medium leading-snug text-[#1F242D] sm:text-sm">
            {promptText}
          </p>
        </div>
      </div>
    </aside>
  );
}
