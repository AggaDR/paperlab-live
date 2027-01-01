import React, { useEffect, useRef, useState } from 'react';
import { PipPose } from '../types/simulation';
import { playPipGiggle } from '../audio/livingAudio';

interface PipRigProps {
  pose: PipPose;
  size?: number;
  gaze?: { x: number; y: number }; // normalized -1..1
  sleepy?: boolean;
  starryEyes?: boolean;
  blushBoost?: boolean;
  onTap?: (reaction: 'jump' | 'spin' | 'giggle') => void;
  className?: string;
  ariaLabel?: string;
}

interface BurstStar {
  id: number;
  dx: number;
  dy: number;
  color: string;
  size: number;
}

const REACTIONS: Array<'jump' | 'spin' | 'giggle'> = ['jump', 'spin', 'giggle'];

export const PipRig: React.FC<PipRigProps> = ({
  pose,
  size = 104,
  gaze = { x: 0, y: 0 },
  sleepy = false,
  starryEyes = false,
  blushBoost = false,
  onTap,
  className = '',
  ariaLabel = 'Pip mascot',
}) => {
  const [blinking, setBlinking] = useState(false);
  const [reaction, setReaction] = useState<'jump' | 'spin' | 'giggle' | null>(null);
  const [bursts, setBursts] = useState<BurstStar[]>([]);
  const tapCountRef = useRef(0);

  // Randomized natural blinking every 2.8s - 4.5s (occasional cute double blink)
  useEffect(() => {
    let timer: number;
    let blinkTimer: number;
    const schedule = () => {
      const wait = 2800 + Math.random() * 1700;
      timer = window.setTimeout(() => {
        setBlinking(true);
        blinkTimer = window.setTimeout(() => {
          setBlinking(false);
          if (Math.random() < 0.22) {
            blinkTimer = window.setTimeout(() => {
              setBlinking(true);
              blinkTimer = window.setTimeout(() => setBlinking(false), 110);
            }, 140);
          }
        }, 115);
        schedule();
      }, wait);
    };
    schedule();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(blinkTimer);
    };
  }, []);

  // Clamp gaze offset inside +/-4.5 px
  const gx = Math.max(-1, Math.min(1, gaze.x)) * 4.2;
  const gy = Math.max(-1, Math.min(1, gaze.y)) * 3.4;
  const tiltDeg = Math.max(-3.5, Math.min(3.5, gaze.x * 3.2));

  const handleTap = () => {
    const next = REACTIONS[tapCountRef.current % REACTIONS.length];
    tapCountRef.current += 1;
    setReaction(null);
    // Retrigger keyframe cleanly
    window.requestAnimationFrame(() => setReaction(next));
    playPipGiggle();
    const palette = ['#FFB82E', '#FF8266', '#60A5FA', '#34D399', '#A78BFA'];
    const batch = Array.from({ length: 5 }, (_, i) => {
      const angle = (-Math.PI * 0.85) + (i * Math.PI * 0.7) / 4;
      return {
        id: Date.now() + i,
        dx: Math.cos(angle) * (36 + Math.random() * 16),
        dy: Math.sin(angle) * (34 + Math.random() * 18) - 10,
        color: palette[i % palette.length],
        size: 9 + Math.random() * 5,
      };
    });
    setBursts(batch);
    window.setTimeout(() => setReaction(null), 700);
    window.setTimeout(() => setBursts([]), 720);
    onTap?.(next);
  };

  const reactionClass =
    reaction === 'jump'
      ? 'anim-pip-jump'
      : reaction === 'spin'
        ? 'anim-pip-spin'
        : reaction === 'giggle'
          ? 'anim-pip-giggle'
          : '';

  const blushOpacity = blushBoost || pose === 'celebrating' ? 0.85 : pose === 'confused' ? 0.35 : 0.52;
  const isClosed = blinking || pose === 'celebrating';
  const showSleepyLids = sleepy && !isClosed && pose === 'idle';
  const leftArmRot =
    pose === 'celebrating'
      ? -38
      : pose === 'shocked'
        ? -26
        : pose === 'confused'
          ? -14
          : 6;
  const rightArmRot =
    pose === 'celebrating'
      ? 42
      : pose === 'idle'
        ? -28
        : pose === 'curious'
          ? -36
          : pose === 'shocked'
            ? 26
            : pose === 'confused'
              ? 18
              : 8;

  return (
    <button
      type="button"
      onClick={handleTap}
      aria-label={ariaLabel}
      className={`relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] border-0 bg-transparent p-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-full ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Direct-tap star particle bursts */}
      {bursts.map((b) => (
        <span
          key={b.id}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20"
          style={{
            width: b.size,
            height: b.size,
            transform: `translate(calc(-50% + ${b.dx}px), calc(-50% + ${b.dy}px))`,
            transition: 'transform 620ms cubic-bezier(0.22,1,0.36,1), opacity 620ms ease',
            opacity: 0,
            color: b.color,
          }}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
            <path d="M12 2l2.6 6.7L21 11.2l-6.4 2.5L12 20.5l-2.6-6.8L3 11.2l6.4-2.5L12 2z" />
          </svg>
        </span>
      ))}

      <div
        className={`w-full h-full ${reaction ? reactionClass : 'anim-breathe'}`}
        style={{
          transformOrigin: '50% 78%',
        }}
      >
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible"
          style={{
            transform: `rotate(${pose === 'confused' ? -7 : tiltDeg}deg)`,
            transition: 'transform 260ms cubic-bezier(0.22,1,0.36,1)',
          }}
        >
          <defs>
            <linearGradient id="pipPaperLight" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="65%" stopColor="#F5EBD8" />
              <stop offset="100%" stopColor="#EAD8BE" />
            </linearGradient>
            <linearGradient id="pipPaperShade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1E4CF" />
              <stop offset="100%" stopColor="#DEC6A8" />
            </linearGradient>
            <linearGradient id="pipTrim" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EB9781" />
              <stop offset="100%" stopColor="#D67058" />
            </linearGradient>
            <radialGradient id="pipBlush" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FF8D78" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FF8D78" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="pipBulbGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE58A" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <filter id="pipSoftShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#5C4430" floodOpacity="0.16" />
            </filter>
          </defs>

          {/* Soft Ground Contact Shadow */}
          <ellipse cx="60" cy="109" rx={reaction === 'jump' ? 20 : 28} ry="5.5" fill="rgba(40,30,22,0.14)" />

          {/* Tiny Articulated Matte Clay Feet */}
          <g fill="#DC7B64">
            <path d="M46 92 L46 105 C46 108 38 108 38 105 C38 102 42 101 42 98 L42 91 Z" />
            <path d="M74 92 L74 105 C74 108 82 108 82 105 C82 102 78 101 78 98 L78 91 Z" />
          </g>

          {/* Left Matte Clay Arm */}
          <g style={{ transformOrigin: '30px 67px', transform: `rotate(${leftArmRot}deg)`, transition: 'transform 260ms ease' }}>
            <path d="M30 66 C19 64 14 70 12 76 C10 80 15 82 18 79 C21 75 24 72 31 72 Z" fill="#DC7B64" />
            <circle cx="13" cy="78" r="4.2" fill="#E38973" />
          </g>

          {/* Right Matte Clay Arm (+ optional Magnifying Glass when scanning) */}
          <g style={{ transformOrigin: '90px 67px', transform: `rotate(${rightArmRot}deg)`, transition: 'transform 260ms ease' }}>
            <path d="M90 66 C101 64 106 70 108 76 C110 80 105 82 102 79 C99 75 96 72 89 72 Z" fill="#DC7B64" />
            <circle cx="107" cy="78" r="4.2" fill="#E38973" />
            {pose === 'scanning' && (
              <g transform="translate(103 70) rotate(18)">
                <rect x="-1.6" y="4" width="3.2" height="11" rx="1.5" fill="#9A6828" />
                <circle cx="0" cy="-2" r="8.5" fill="rgba(216,241,255,0.68)" stroke="#B78637" strokeWidth="2.5" />
                <path d="M-4 -5 A5 5 0 0 1 2 -6" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
              </g>
            )}
          </g>

          {/* Main Soft-3D Origami Star Body */}
          <g filter="url(#pipSoftShadow)">
            {/* Back Terracotta-Coral Trim Rim */}
            <polygon
              points="60,8 75,41 111,45 83,68 92,102 60,84 28,102 37,68 9,45 45,41"
              fill="url(#pipTrim)"
              stroke="url(#pipTrim)"
              strokeWidth="4.8"
              strokeLinejoin="round"
            />
            {/* Front Cream Cotton Paper Body */}
            <polygon
              points="60,11 73,42 106,46 80,68 89,99 60,82 31,99 40,68 14,46 47,42"
              fill="url(#pipPaperLight)"
              stroke="#EEDBC2"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Subtle 3D Facet Creases (origami depth!) */}
            <polygon points="60,11 60,57 47,42" fill="rgba(255,255,255,0.45)" />
            <polygon points="60,11 73,42 60,57" fill="url(#pipPaperShade)" opacity="0.48" />
            <polygon points="106,46 60,57 80,68" fill="url(#pipPaperShade)" opacity="0.52" />
            <polygon points="89,99 60,82 60,57" fill="url(#pipPaperShade)" opacity="0.42" />
            <polygon points="31,99 40,68 60,57" fill="rgba(255,255,255,0.34)" />
            <polygon points="14,46 47,42 60,57" fill="rgba(255,255,255,0.28)" />
          </g>

          {/* Dynamic Rosy Cheeks */}
          <ellipse cx="40" cy="67" rx="9" ry="5.6" fill="url(#pipBlush)" opacity={blushOpacity} />
          <ellipse cx="80" cy="67" rx="9" ry="5.6" fill="url(#pipBlush)" opacity={blushOpacity} />

          {/* Expressive Eyes with Gaze Tracking + Blink + Starry Mode + Sleepy Lids */}
          <g transform={`translate(${gx.toFixed(2)} ${gy.toFixed(2)})`}>
            {isClosed ? (
              <>
                <path d="M41 59 Q47 52 53 59" fill="none" stroke="#1E1A18" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M67 59 Q73 52 79 59" fill="none" stroke="#1E1A18" strokeWidth="3.2" strokeLinecap="round" />
              </>
            ) : (
              <>
                {/* Left Eye */}
                <ellipse cx="47" cy="57.5" rx={pose === 'shocked' ? 6.5 : 5.7} ry={pose === 'shocked' ? 7.4 : 6.7} fill="#1B1615" />
                {/* Right Eye */}
                <ellipse cx="73" cy="57.5" rx={pose === 'shocked' ? 6.5 : 5.7} ry={pose === 'shocked' ? 7.4 : 6.7} fill="#1B1615" />

                {starryEyes ? (
                  <>
                    <path d="M45 53 L46.2 55.6 L48.8 56.5 L46.2 57.5 L45 60 L43.8 57.5 L41.2 56.5 L43.8 55.6 Z" fill="#FFE066" />
                    <path d="M71 53 L72.2 55.6 L74.8 56.5 L72.2 57.5 L71 60 L69.8 57.5 L67.2 56.5 L69.8 55.6 Z" fill="#FFE066" />
                  </>
                ) : (
                  <>
                    <circle cx="45.3" cy="54.9" r="2.15" fill="#FFFFFF" />
                    <circle cx="48.8" cy="59.4" r="1.05" fill="#FFE8A3" />
                    <circle cx="71.3" cy="54.9" r="2.15" fill="#FFFFFF" />
                    <circle cx="74.8" cy="59.4" r="1.05" fill="#FFE8A3" />
                  </>
                )}

                {showSleepyLids && (
                  <>
                    <path d="M40 50 H54 V56.5 Q47 59 40 56.5 Z" fill="#F2E6D2" />
                    <path d="M66 50 H80 V56.5 Q73 59 66 56.5 Z" fill="#F2E6D2" />
                    <path d="M41 56.5 Q47 59 53 56.5" fill="none" stroke="#8C6C54" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M67 56.5 Q73 59 79 56.5" fill="none" stroke="#8C6C54" strokeWidth="1.5" strokeLinecap="round" />
                  </>
                )}
              </>
            )}

            {/* Eyebrows for subtle emotion */}
            {pose === 'shocked' && (
              <>
                <path d="M42 46 Q47 43 52 46" fill="none" stroke="#7A4C38" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M68 46 Q73 43 78 46" fill="none" stroke="#7A4C38" strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
            {pose === 'confused' && (
              <>
                <path d="M42 48 L51 45.5" stroke="#7A4C38" strokeWidth="1.9" strokeLinecap="round" />
                <path d="M69 45.5 L78 48.5" stroke="#7A4C38" strokeWidth="1.9" strokeLinecap="round" />
              </>
            )}
          </g>

          {/* Expressive Mouth */}
          {showSleepyLids ? (
            <ellipse cx="60" cy="70" rx="3.4" ry="4.5" fill="#7D3B2D" />
          ) : pose === 'celebrating' ? (
            <path d="M52 67 Q60 77 68 67 Z" fill="#6E2E22" />
          ) : pose === 'shocked' ? (
            <ellipse cx="60" cy="70" rx="3.5" ry="4.2" fill="#6E2E22" />
          ) : pose === 'confused' ? (
            <path d="M55 71 Q60 67.5 65 71" fill="none" stroke="#5A3327" strokeWidth="2.1" strokeLinecap="round" />
          ) : (
            <path d="M54 67.5 Q60 73.5 66 67.5" fill="none" stroke="#5A3327" strokeWidth="2.2" strokeLinecap="round" />
          )}

          {/* Floating Idea Lightbulb (Thinking Pose) */}
          {pose === 'thinking' && (
            <g transform="translate(86 14)" className="anim-float">
              <circle cx="8" cy="8" r="13" fill="url(#pipBulbGlow)" />
              <circle cx="8" cy="7" r="6.5" fill="#FFE066" stroke="#D97706" strokeWidth="1.3" />
              <rect x="5.2" y="13" width="5.6" height="3.2" rx="1.2" fill="#9CA3AF" />
            </g>
          )}

          {/* Mini Celebratory Sparkles */}
          {(pose === 'celebrating' || starryEyes) && (
            <g fill="#FBBF24">
              <path d="M18 28 L20 33 L25 35 L20 37 L18 42 L16 37 L11 35 L16 33 Z" />
              <path d="M99 22 L100.6 26 L104.6 27.6 L100.6 29.2 L99 33.2 L97.4 29.2 L93.4 27.6 L97.4 26 Z" fill="#FF8266" />
              <circle cx="24" cy="88" r="2.6" fill="#34D399" />
            </g>
          )}
        </svg>
      </div>
    </button>
  );
};
