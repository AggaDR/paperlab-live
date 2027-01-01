import type { PipMood } from '../types/simulation';

interface PipMascotProps {
  mood: PipMood;
  size?: number;
}

/**
 * Pip — Original Origami Paper Star-Robot mascot.
 * Crafted from folded warm kraft-cream paper geometry with bold ink strokes
 * and 4 animated moods synced to live simulation state.
 */
export function PipMascot({ mood, size = 62 }: PipMascotProps) {
  const moodClass =
    mood === 'shocked'
      ? 'pip-shocked'
      : mood === 'thinking'
        ? 'pip-thinking'
        : mood === 'celebrating'
          ? 'pip-celebrating'
          : 'pip-curious';

  return (
    <div
      className="relative shrink-0 select-none"
      style={{ width: size, height: size }}
      data-testid="pip-mascot"
      data-pip-mood={mood}
      role="img"
      aria-label={`Pip the origami robot feels ${mood}`}
    >
      <svg viewBox="0 0 96 96" className="h-full w-full overflow-visible" fill="none">
        {/* Celebrating Floating Mini Stars */}
        {mood === 'celebrating' && (
          <g>
            <path
              className="pip-star"
              d="M16 14L18 19L23 21L18 23L16 28L14 23L9 21L14 19L16 14Z"
              fill="#FFB82E"
              stroke="#1F242D"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              className="pip-star"
              style={{ animationDelay: '0.25s' }}
              d="M80 12L82 17L87 19L82 21L80 26L78 21L73 19L78 17L80 12Z"
              fill="#22B573"
              stroke="#1F242D"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle
              className="pip-star"
              style={{ animationDelay: '0.45s' }}
              cx="48"
              cy="8"
              r="3.2"
              fill="#FF5A4E"
              stroke="#1F242D"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Thinking Idea Question Bubble */}
        {mood === 'thinking' && (
          <g transform="translate(70 10)">
            <circle cx="9" cy="9" r="9.5" fill="#FFFFFF" stroke="#1F242D" strokeWidth="2" />
            <text
              x="9"
              y="13"
              textAnchor="middle"
              fill="#2B95F6"
              fontSize="12"
              fontWeight="700"
              fontFamily="Fredoka, sans-serif"
            >
              ?
            </text>
          </g>
        )}

        {/* Shocked Spark Bolt */}
        {mood === 'shocked' && (
          <path
            d="M77 11L70 23H77L72 34"
            stroke="#FF5A4E"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Animated Robot Body */}
        <g className={moodClass}>
          {/* Tiny waving folded paper arms */}
          {mood === 'celebrating' ? (
            <>
              <path
                d="M23 56L10 38L18 36L27 50Z"
                fill="#F4DFB4"
                stroke="#1F242D"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M73 56L86 38L78 36L69 50Z"
                fill="#E6C88F"
                stroke="#1F242D"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              <path
                d="M22 57L11 63L15 70L26 62Z"
                fill="#F4DFB4"
                stroke="#1F242D"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M74 57L85 63L81 70L70 62Z"
                fill="#E6C88F"
                stroke="#1F242D"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Paper Antenna Fold */}
          <path
            d="M48 16L43 27H53L48 16Z"
            fill="#FFB82E"
            stroke="#1F242D"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Main Origami Star-Robot Head/Body (Folded Cream Kraft Facets) */}
          <polygon
            points="48,22 72,33 78,61 62,82 34,82 18,61 24,33"
            fill="#FFF3D6"
            stroke="#1F242D"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          {/* Side origami shadow facets */}
          <polygon
            points="48,22 72,33 62,56 48,50"
            fill="#F5E1B8"
            opacity="0.85"
          />
          <polygon
            points="72,33 78,61 62,82 62,56"
            fill="#E7C992"
            opacity="0.82"
          />
          <polygon
            points="24,33 18,61 34,82 34,56"
            fill="#F7E6C4"
            opacity="0.7"
          />

          {/* Crisp fold crease lines */}
          <path
            d="M48 22V50M24 33L48 50L72 33M34 82L48 69L62 82"
            stroke="#1F242D"
            strokeWidth="1.2"
            opacity="0.22"
          />

          {/* Rosy cheeks */}
          <ellipse cx="32" cy="59" rx="5.2" ry="3.2" fill="#FF8E82" opacity="0.65" />
          <ellipse cx="64" cy="59" rx="5.2" ry="3.2" fill="#FF8E82" opacity="0.65" />

          {/* Expressive Eyes & Mouth per mood */}
          {mood === 'curious' && (
            <g>
              <circle cx="38" cy="50" r="4.8" fill="#1F242D" />
              <circle cx="58" cy="50" r="4.8" fill="#1F242D" />
              <circle cx="36.4" cy="48.3" r="1.7" fill="#FFFFFF" />
              <circle cx="56.4" cy="48.3" r="1.7" fill="#FFFFFF" />
              <path
                d="M43 60C45.5 63.2 50.5 63.2 53 60"
                stroke="#1F242D"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
          )}

          {mood === 'shocked' && (
            <g>
              <circle cx="38" cy="49" r="6.4" fill="#FFFFFF" stroke="#1F242D" strokeWidth="2" />
              <circle cx="58" cy="49" r="6.4" fill="#FFFFFF" stroke="#1F242D" strokeWidth="2" />
              <circle cx="38" cy="49" r="2.2" fill="#1F242D" />
              <circle cx="58" cy="49" r="2.2" fill="#1F242D" />
              <ellipse cx="48" cy="63" rx="5" ry="4.5" fill="#D1382E" stroke="#1F242D" strokeWidth="2" />
            </g>
          )}

          {mood === 'thinking' && (
            <g>
              <circle cx="38" cy="50" r="4.5" fill="#1F242D" />
              <circle cx="58" cy="48.5" r="4.5" fill="#1F242D" />
              <circle cx="39.2" cy="48.5" r="1.5" fill="#FFFFFF" />
              <circle cx="59.2" cy="47" r="1.5" fill="#FFFFFF" />
              <path
                d="M52 40L63 42"
                stroke="#1F242D"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M43 61.5C46 60 49.5 60 52.5 61.5"
                stroke="#1F242D"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          )}

          {mood === 'celebrating' && (
            <g>
              <path
                d="M33 50C34.5 45.5 41.5 45.5 43 50"
                stroke="#1F242D"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M53 50C54.5 45.5 61.5 45.5 63 50"
                stroke="#1F242D"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M40.5 58.5C42.5 66 53.5 66 55.5 58.5Z"
                fill="#FF5A4E"
                stroke="#1F242D"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
