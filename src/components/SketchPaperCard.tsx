import type { SimulationSpec, SimulationStatus } from '../types/simulation';

interface SketchPaperCardProps {
  spec: SimulationSpec;
  status: SimulationStatus;
  activePinId: string | null;
  onTogglePin: (pinId: string) => void;
}

function HandDrawnCircuitSketch() {
  return (
    <svg viewBox="0 0 460 310" className="h-full w-full" fill="none" aria-hidden="true">
      {/* Subtle highlighter marks */}
      <rect x="108" y="162" width="246" height="22" rx="11" fill="#FFE0DC" opacity="0.9" />
      <text x="230" y="34" textAnchor="middle" fill="#525B6B" fontFamily="Fredoka, sans-serif" fontSize="15" fontWeight="600">
        My Flashlight Circuit Sketch
      </text>

      {/* Main drawn copper loop */}
      <path
        d="M92 92 C160 88 280 94 368 90 L372 248 C275 253 165 247 90 250 Z"
        stroke="#2B3240"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="1 0"
      />
      <path
        d="M92 92 C160 88 280 94 368 90 L372 248 C275 253 165 247 90 250 Z"
        stroke="#D97724"
        strokeWidth="2.4"
        opacity="0.7"
      />

      {/* Flawed hand-drawn bypass shortcut wire */}
      <path
        d="M92 174 C165 169 295 178 370 172"
        stroke="#FF5A4E"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <text
        x="230"
        y="157"
        textAnchor="middle"
        fill="#D1382E"
        fontFamily="JetBrains Mono, monospace"
        fontSize="11.5"
        fontWeight="700"
      >
        extra bridge wire?
      </text>

      {/* Sketch Battery */}
      <g transform="translate(64 134)">
        <rect x="16" y="-8" width="22" height="9" rx="2" fill="#D5DBE5" stroke="#1F242D" strokeWidth="2.5" />
        <rect x="2" y="1" width="50" height="72" rx="8" fill="#FFF0C4" stroke="#1F242D" strokeWidth="3" />
        <rect x="2" y="42" width="50" height="31" rx="6" fill="#2B3240" />
        <text x="27" y="29" textAnchor="middle" fill="#1F242D" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">
          9V
        </text>
        <text x="27" y="61" textAnchor="middle" fill="#FFFFFF" fontFamily="Fredoka, sans-serif" fontSize="12" fontWeight="600">
          CELL
        </text>
      </g>

      {/* Sketch Lightbulb */}
      <g transform="translate(230 88)">
        <circle cx="0" cy="-14" r="28" fill="#F2F6FC" stroke="#1F242D" strokeWidth="3" />
        <path d="M-8 10 L-4 0 L0 6 L4 0 L8 10" stroke="#7D8799" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="-12" y="12" width="24" height="14" rx="3" fill="#CBD3DF" stroke="#1F242D" strokeWidth="2.6" />
        <path d="M-24 -36 L-30 -44 M24 -36 L30 -44 M0 -47 L0 -55" stroke="#FFB82E" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 3" />
        <text x="0" y="46" textAnchor="middle" fill="#525B6B" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="600">
          18Ω Bulb
        </text>
      </g>

      {/* Margin doodle arrows */}
      <path d="M388 128 C412 122 418 145 398 158" stroke="#2B95F6" strokeWidth="2" strokeLinecap="round" />
      <text x="394" y="180" fill="#176EC2" fontFamily="Fredoka, sans-serif" fontSize="11.5" fontWeight="600">
        dark?
      </text>

      <text x="230" y="280" textAnchor="middle" fill="#646D7D" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fontWeight="600">
        Drawn on Page 14 · Lab Notebook
      </text>
    </svg>
  );
}

function HandDrawnPulleySketch() {
  return (
    <svg viewBox="0 0 460 310" className="h-full w-full" fill="none" aria-hidden="true">
      <text x="230" y="34" textAnchor="middle" fill="#525B6B" fontFamily="Fredoka, sans-serif" fontSize="15" fontWeight="600">
        Pulley Balance Sketch
      </text>

      {/* Top beam */}
      <path d="M126 58 L334 56" stroke="#1F242D" strokeWidth="10" strokeLinecap="round" />
      <path d="M126 58 L334 56" stroke="#D99E66" strokeWidth="5.5" strokeLinecap="round" />

      {/* Pulley mount & wheel */}
      <path d="M222 61 L230 94 L238 61" stroke="#1F242D" strokeWidth="3.2" strokeLinejoin="round" />
      <circle cx="230" cy="96" r="26" fill="#FFE7AE" stroke="#1F242D" strokeWidth="3" />
      <circle cx="230" cy="96" r="6" fill="#FFFFFF" stroke="#1F242D" strokeWidth="2.4" />

      {/* Rope */}
      <path
        d="M142 180 L204 96 A26 26 0 0 1 256 96 L318 182"
        stroke="#B87B3B"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M142 180 L204 96 A26 26 0 0 1 256 96 L318 182"
        stroke="#1F242D"
        strokeWidth="1.4"
        strokeDasharray="6 4"
      />

      {/* Left 5kg block */}
      <g transform="translate(106 178)">
        <rect width="74" height="68" rx="10" fill="#CEE7FF" stroke="#1F242D" strokeWidth="3" />
        <text x="37" y="39" textAnchor="middle" fill="#1F242D" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">
          5.0 kg
        </text>
        <path d="M37 74 L37 98 M30 91 L37 99 L44 91" stroke="#2B95F6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Right 2kg block (highlighted flaw) */}
      <g transform="translate(285 178)">
        <rect x="-8" y="-8" width="80" height="72" rx="14" fill="#FFE0DC" opacity="0.85" />
        <rect width="64" height="56" rx="10" fill="#FFF0C4" stroke="#1F242D" strokeWidth="3" />
        <text x="32" y="33" textAnchor="middle" fill="#1F242D" fontFamily="JetBrains Mono, monospace" fontSize="14.5" fontWeight="700">
          2.0 kg
        </text>
        <text x="32" y="75" textAnchor="middle" fill="#D1382E" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">
          3 kg light!
        </text>
      </g>

      {/* Ground sketch line */}
      <path d="M58 268 C160 264 310 272 404 267" stroke="#9AA3B2" strokeWidth="2.4" strokeDasharray="7 6" />
      <text x="230" y="290" textAnchor="middle" fill="#646D7D" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fontWeight="600">
        Drawn on Page 19 · Forces Unit
      </text>
    </svg>
  );
}

function HandDrawnProjectileSketch() {
  return (
    <svg viewBox="0 0 460 310" className="h-full w-full" fill="none" aria-hidden="true">
      <text x="230" y="34" textAnchor="middle" fill="#525B6B" fontFamily="Fredoka, sans-serif" fontSize="15" fontWeight="600">
        Hoop Launcher Arc Sketch
      </text>

      {/* Ground baseline */}
      <path d="M44 238 L418 236" stroke="#1F242D" strokeWidth="3" strokeLinecap="round" />

      {/* Launcher drawing */}
      <g transform="translate(72 228)">
        <g transform="rotate(-25)">
          <rect x="-6" y="-12" width="54" height="22" rx="8" fill="#CEE7FF" stroke="#1F242D" strokeWidth="2.8" />
          <path d="M50 0 L68 0" stroke="#FFB82E" strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
        </g>
        <rect x="-18" y="-2" width="38" height="14" rx="6" fill="#FFB82E" stroke="#1F242D" strokeWidth="2.6" />
      </g>

      {/* Highlighted shallow angle arc */}
      <circle cx="152" cy="204" r="30" fill="#FFE0DC" opacity="0.8" />
      <text x="150" y="200" textAnchor="middle" fill="#D1382E" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">
        25° low
      </text>
      <text x="150" y="216" textAnchor="middle" fill="#525B6B" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="600">
        14 m/s
      </text>

      {/* Student guessed arc (dotted curve falling short) */}
      <path
        d="M118 206 Q190 120 264 233"
        stroke="#2B95F6"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeDasharray="7 7"
      />
      <circle cx="264" cy="230" r="8" fill="#FF5A4E" stroke="#1F242D" strokeWidth="2.4" />
      <text x="264" y="256" textAnchor="middle" fill="#D1382E" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">
        15.3m (short)
      </text>

      {/* Target hoop at 24m */}
      <g transform="translate(362 232)">
        <line x1="22" y1="4" x2="22" y2="-66" stroke="#1F242D" strokeWidth="2.8" />
        <path d="M22 -66 L50 -55 L22 -44 Z" fill="#FF5A4E" stroke="#1F242D" strokeWidth="2" />
        <rect x="-24" y="-12" width="44" height="10" rx="4" fill="#FF5A4E" stroke="#1F242D" strokeWidth="2.6" />
        <text x="-2" y="24" textAnchor="middle" fill="#1F242D" fontFamily="JetBrains Mono, monospace" fontSize="11.5" fontWeight="700">
          24m hoop
        </text>
      </g>

      <text x="230" y="286" textAnchor="middle" fill="#646D7D" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="12" fontWeight="600">
        Drawn on Page 27 · Kinematics Notes
      </text>
    </svg>
  );
}

export function SketchPaperCard({ spec, status, activePinId, onTogglePin }: SketchPaperCardProps) {
  const isFixed = status === 'fixed';

  return (
    <section
      className="sketch-card relative flex flex-col overflow-hidden"
      aria-label="Student Paper Sketch"
    >
      {/* Masking Tape Corners */}
      <span
        className="masking-tape left-[-14px] top-3 -rotate-24 rounded-sm"
        aria-hidden="true"
      />
      <span
        className="masking-tape right-[-14px] top-3 rotate-24 rounded-sm"
        aria-hidden="true"
      />

      {/* Spiral Wire Binding Top Edge */}
      <div
        className="flex h-7 items-center justify-evenly border-b border-[#E8DEC8] bg-[#FAF4E6] px-6"
        aria-hidden="true"
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="relative flex h-full items-center">
            <div className="h-3.5 w-3.5 rounded-full border-2 border-[#1F242D] bg-[#E8DFCE]" />
            <div className="absolute -top-2.5 left-[4px] h-5 w-[5px] rounded-full border-[1.5px] border-[#1F242D] bg-[#C8CED8]" />
          </div>
        ))}
      </div>

      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1F242D] bg-[#FFFDF8] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-lg border-2 border-[#1F242D] bg-[#FFB82E] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#1F242D]">
            {spec.code}
          </span>
          <h2 className="font-display text-base font-bold text-[#1F242D] sm:text-lg">
            Student Paper Sketch
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border-2 border-[#1F242D] px-2.5 py-0.5 font-mono text-[11px] font-bold ${
            isFixed ? 'bg-[#E8FAF1] text-[#158A54]' : 'bg-[#FFE8E6] text-[#D1382E]'
          }`}
        >
          {isFixed ? '✓ Pin Resolved' : `● ${spec.pins.length} Pin Flagged`}
        </span>
      </div>

      {/* Ruled Notebook Page with SVG Sketch + Pulsing Misconception Pin */}
      <div className="paper-page relative flex flex-1 flex-col justify-between p-3 sm:p-4">
        <div className="relative mx-auto aspect-[460/310] w-full max-w-[560px] rounded-xl border-2 border-dashed border-[#D8CCB6] bg-[#FFFDF8]/75">
          {spec.domain === 'circuit' && <HandDrawnCircuitSketch />}
          {spec.domain === 'pulley' && <HandDrawnPulleySketch />}
          {spec.domain === 'projectile' && <HandDrawnProjectileSketch />}

          {/* Misconception Pins */}
          {spec.pins.map((pin) => {
            const isOpen = activePinId === pin.id;

            return (
              <div
                key={pin.id}
                className="absolute z-20"
                style={{
                  left: `${pin.xPercent}%`,
                  top: `${pin.yPercent}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {/* Pulsing halo */}
                {!isFixed && (
                  <span
                    className="animate-pin-pulse pointer-events-none absolute inset-0 rounded-full bg-[#FF5A4E]"
                    aria-hidden="true"
                  />
                )}

                <button
                  type="button"
                  data-testid={`sketch-pin-${pin.id}`}
                  onClick={() => onTogglePin(pin.id)}
                  aria-expanded={isOpen}
                  aria-label={`${pin.label}: ${pin.title}`}
                  className={`relative flex h-11 min-w-[44px] items-center justify-center rounded-full border-2 border-[#1F242D] px-2.5 font-display text-xs font-bold shadow-[2px_2px_0_#1F242D] transition-transform hover:scale-105 ${
                    isFixed
                      ? 'bg-[#22B573] text-white'
                      : isOpen
                        ? 'scale-105 bg-[#D1382E] text-white'
                        : 'bg-[#FF5A4E] text-white'
                  }`}
                >
                  {isFixed ? '✓' : pin.label}
                </button>
              </div>
            );
          })}
        </div>

        {/* Active Pin Detail Banner (never clips on mobile or obscures the sketch) */}
        {(() => {
          const activePin = spec.pins.find((p) => p.id === activePinId) ?? null;
          if (!activePin) {
            return (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#E6DAC4] bg-[#FFF8EB] px-3.5 py-2.5">
                <p className="text-xs italic text-[#4B5363] sm:text-sm">{spec.studentNote}</p>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8C7B5C]">
                  Tap pin for detail
                </span>
              </div>
            );
          }

          return (
            <div
              role="status"
              data-testid="pin-callout"
              className={`mt-2.5 rounded-xl border-2 border-[#1F242D] px-3.5 py-2.5 text-left shadow-[2px_2px_0_#E4DAC6] ${
                isFixed ? 'bg-[#E8FAF1]' : 'bg-[#FFF0EE]'
              }`}
            >
              <div className="mb-0.5 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-full border border-[#1F242D] ${
                      isFixed ? 'bg-[#22B573]' : 'bg-[#FF5A4E]'
                    }`}
                  />
                  <span className="font-display text-sm font-bold text-[#1F242D]">
                    {activePin.label}: {isFixed ? 'Misconception Fixed!' : activePin.title}
                  </span>
                </div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#646D7D]">
                  {isFixed ? 'Resolved' : 'Flagged Spot'}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#363E4B]">
                {isFixed
                  ? 'Your change in the live simulation resolved the original flaw on this page.'
                  : activePin.explanation}
              </p>
            </div>
          );
        })()}
      </div>
    </section>
  );
}
