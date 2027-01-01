import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { ProjectileParams, SimulationStatus, TelemetryPill } from '../types/simulation';
import type { CommonEngineProps } from './types';

interface ProjectileEngineProps extends CommonEngineProps {
  initialParams: ProjectileParams;
}

interface Confetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
}

function computeRange(speedMs: number, angleDeg: number, g: number): number {
  const rad = (angleDeg * Math.PI) / 180;
  return (speedMs * speedMs * Math.sin(2 * rad)) / g;
}

function buildIdleTelemetry(angleDeg: number, speedMs: number): TelemetryPill[] {
  return [
    { label: `ANGLE: ${angleDeg.toFixed(0)}°`, tone: 'info' },
    { label: `SPEED: ${speedMs.toFixed(1)} m/s`, tone: 'info' },
    { label: 'TARGET: 24m', tone: 'neutral' },
  ];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function ProjectileEngine({
  initialParams,
  runNonce,
  resetNonce,
  onStateChange,
  onUserRepair,
}: ProjectileEngineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [angleDeg, setAngleDeg] = useState<number>(initialParams.angleDeg);
  const [speedMs, setSpeedMs] = useState<number>(initialParams.speedMs);

  const simRef = useRef<{
    angleDeg: number;
    speedMs: number;
    status: SimulationStatus;
    flightT: number;
    flightDuration: number;
    rangeM: number;
    isHit: boolean;
    ballX: number;
    ballY: number;
    trail: Array<{ x: number; y: number }>;
    bounceT: number;
    springRecoil: number;
    netRipple: number;
    confetti: Confetti[];
    bonkTimer: number;
    time: number;
  }>({
    angleDeg: initialParams.angleDeg,
    speedMs: initialParams.speedMs,
    status: 'idle',
    flightT: 0,
    flightDuration: 1,
    rangeM: computeRange(initialParams.speedMs, initialParams.angleDeg, initialParams.gravityMs2),
    isHit: false,
    ballX: 0,
    ballY: 0,
    trail: [],
    bounceT: 0,
    springRecoil: 0,
    netRipple: 0,
    confetti: [],
    bonkTimer: 0,
    time: 0,
  });

  const lastRunNonce = useRef<number>(runNonce);
  const lastResetNonce = useRef<number>(resetNonce);
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  const onUserRepairRef = useRef(onUserRepair);
  onUserRepairRef.current = onUserRepair;

  useEffect(() => {
    simRef.current.angleDeg = angleDeg;
    simRef.current.speedMs = speedMs;
  }, [angleDeg, speedMs]);

  useEffect(() => {
    onStateChangeRef.current({
      status: 'idle',
      pipMood: 'curious',
      telemetry: buildIdleTelemetry(initialParams.angleDeg, initialParams.speedMs),
    });
  }, [initialParams.angleDeg, initialParams.speedMs]);

  // Trigger launch on Run click
  useEffect(() => {
    if (runNonce === lastRunNonce.current) return;
    lastRunNonce.current = runNonce;

    const s = simRef.current;
    const rad = (s.angleDeg * Math.PI) / 180;
    const g = initialParams.gravityMs2;
    const duration = (2 * s.speedMs * Math.sin(rad)) / g;
    const rangeM = computeRange(s.speedMs, s.angleDeg, g);

    s.status = 'running';
    s.flightT = 0;
    s.flightDuration = Math.max(0.25, duration);
    s.rangeM = rangeM;
    s.isHit = Math.abs(rangeM - initialParams.targetX) <= initialParams.targetRadius;
    s.ballX = 0;
    s.ballY = 0;
    s.trail = [{ x: 0, y: 0 }];
    s.bounceT = 0;
    s.springRecoil = 1;
    s.netRipple = 0;
    s.confetti = [];
    s.bonkTimer = 0;

    soundEngine.playLaunch();
    onStateChangeRef.current({
      status: 'running',
      pipMood: 'thinking',
      telemetry: [
        { label: `ANGLE: ${s.angleDeg.toFixed(0)}°`, tone: 'info' },
        { label: `SPEED: ${s.speedMs.toFixed(1)} m/s`, tone: 'info' },
        { label: 'IN FLIGHT...', tone: 'info' },
      ],
    });
  }, [runNonce, initialParams.gravityMs2, initialParams.targetX, initialParams.targetRadius]);

  // Reset launcher
  useEffect(() => {
    if (resetNonce === lastResetNonce.current) return;
    lastResetNonce.current = resetNonce;

    setAngleDeg(initialParams.angleDeg);
    setSpeedMs(initialParams.speedMs);
    const s = simRef.current;
    s.angleDeg = initialParams.angleDeg;
    s.speedMs = initialParams.speedMs;
    s.status = 'idle';
    s.trail = [];
    s.confetti = [];
    s.ballX = 0;
    s.ballY = 0;
    s.bonkTimer = 0;
    s.netRipple = 0;

    onStateChangeRef.current({
      status: 'idle',
      pipMood: 'curious',
      telemetry: buildIdleTelemetry(initialParams.angleDeg, initialParams.speedMs),
    });
  }, [resetNonce, initialParams.angleDeg, initialParams.speedMs]);

  const handleAdjust = (nextAngle: number, nextSpeed: number) => {
    setAngleDeg(nextAngle);
    setSpeedMs(nextSpeed);
    const s = simRef.current;
    s.angleDeg = nextAngle;
    s.speedMs = nextSpeed;
    s.status = 'idle';
    s.trail = [];
    s.confetti = [];
    s.ballX = 0;
    s.ballY = 0;
    s.bonkTimer = 0;
    s.netRipple = 0;

    onStateChangeRef.current({
      status: 'idle',
      pipMood: 'thinking',
      telemetry: buildIdleTelemetry(nextAngle, nextSpeed),
    });
    onUserRepairRef.current();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 320;
    let height = 280;
    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(260, Math.floor(rect.width));
      height = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, width < 500 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const drawLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = simRef.current;
      s.time += dt;
      s.springRecoil = Math.max(0, s.springRecoil - dt * 3.8);
      s.netRipple = Math.max(0, s.netRipple - dt * 1.4);
      s.bonkTimer = Math.max(0, s.bonkTimer - dt * 0.9);

      const padLeft = 42;
      const padRight = 24;
      const maxMetersX = 32;
      const groundY = height - 42;
      const usableW = Math.max(180, width - padLeft - padRight);
      const pxPerMeter = usableW / maxMetersX;
      const originX = padLeft;
      const toX = (m: number) => originX + m * pxPerMeter;
      const toY = (m: number) => groundY - m * Math.min(pxPerMeter * 1.12, (groundY - 40) / 14);

      const g = initialParams.gravityMs2;
      const rad = (s.angleDeg * Math.PI) / 180;

      // Advance physics when in flight
      if (s.status === 'running') {
        s.flightT += dt * 1.65;
        if (s.flightT >= s.flightDuration) {
          s.flightT = s.flightDuration;
          s.ballX = s.rangeM;
          s.ballY = 0;
          s.trail.push({ x: s.ballX, y: 0 });

          if (s.isHit) {
            s.status = 'fixed';
            s.netRipple = 1;
            soundEngine.playSuccess();
            const colors = ['#FFB82E', '#2B95F6', '#FF5A4E', '#22B573', '#FFE26A'];
            const tx = toX(initialParams.targetX);
            const ty = groundY - 22;
            for (let i = 0; i < 28; i += 1) {
              const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
              const spd = 90 + Math.random() * 145;
              s.confetti.push({
                x: tx,
                y: ty,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 45,
                color: colors[i % colors.length],
                size: 5 + Math.random() * 4,
                rot: Math.random() * Math.PI,
                vrot: (Math.random() - 0.5) * 10,
                life: 0,
                maxLife: 1.4 + Math.random() * 0.7,
              });
            }
            onStateChangeRef.current({
              status: 'fixed',
              pipMood: 'celebrating',
              telemetry: [
                { label: `RANGE: ${s.rangeM.toFixed(1)}m`, tone: 'info' },
                { label: 'BULLSEYE!', tone: 'success' },
                { label: 'TARGET HIT!', tone: 'success' },
              ],
            });
          } else {
            s.status = 'failed';
            s.bounceT = 0;
            s.bonkTimer = 1;
            soundEngine.playBonk();
            onStateChangeRef.current({
              status: 'failed',
              pipMood: 'shocked',
              telemetry: [
                { label: `RANGE: ${s.rangeM.toFixed(1)}m`, tone: 'alert' },
                { label: 'MISSED TARGET', tone: 'alert' },
              ],
            });
          }
        } else {
          const t = s.flightT;
          s.ballX = s.speedMs * Math.cos(rad) * t;
          s.ballY = Math.max(0, s.speedMs * Math.sin(rad) * t - 0.5 * g * t * t);
          const lastPt = s.trail[s.trail.length - 1];
          if (!lastPt || Math.hypot(s.ballX - lastPt.x, s.ballY - lastPt.y) >= 0.95) {
            s.trail.push({ x: s.ballX, y: s.ballY });
          }
        }
      } else if (s.status === 'failed') {
        s.bounceT = Math.min(1.4, s.bounceT + dt * 2.2);
      }

      // Update confetti
      for (let i = s.confetti.length - 1; i >= 0; i -= 1) {
        const c = s.confetti[i];
        c.life += dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 260 * dt;
        c.rot += c.vrot * dt;
        if (c.life >= c.maxLife) s.confetti.splice(i, 1);
      }

      ctx.clearRect(0, 0, width, height);

      // Ground ruler floor
      ctx.fillStyle = '#E8F3E5';
      drawRoundedRect(ctx, 14, groundY, width - 28, 22, 6);
      ctx.fill();
      ctx.strokeStyle = '#1F242D';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Distance ticks every 4m
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#525B6B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let m = 0; m <= 28; m += 4) {
        const tx = toX(m);
        ctx.beginPath();
        ctx.moveTo(tx, groundY);
        ctx.lineTo(tx, groundY + 7);
        ctx.strokeStyle = '#1F242D';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillText(`${m}m`, tx, groundY + 25);
      }

      // Target Hoop at 24m
      const targetX = toX(initialParams.targetX);
      const hoopHalfW = Math.max(15, initialParams.targetRadius * pxPerMeter);
      const ripple = Math.sin(s.netRipple * Math.PI * 6) * s.netRipple * 6;

      // Flag pole
      ctx.strokeStyle = '#1F242D';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(targetX + hoopHalfW + 8, groundY);
      ctx.lineTo(targetX + hoopHalfW + 8, groundY - 62);
      ctx.stroke();

      // Flag pennant
      ctx.fillStyle = s.status === 'fixed' ? '#22B573' : '#FF5A4E';
      ctx.beginPath();
      ctx.moveTo(targetX + hoopHalfW + 8, groundY - 62);
      ctx.lineTo(targetX + hoopHalfW + 34, groundY - 52);
      ctx.lineTo(targetX + hoopHalfW + 8, groundY - 42);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();

      // Net lines
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(targetX - hoopHalfW, groundY - 12);
      ctx.lineTo(targetX - hoopHalfW * 0.6 + ripple, groundY + 2);
      ctx.lineTo(targetX + hoopHalfW * 0.6 + ripple, groundY + 2);
      ctx.lineTo(targetX + hoopHalfW, groundY - 12);
      ctx.stroke();

      // Coral Target Rim
      ctx.fillStyle = s.status === 'fixed' ? '#22B573' : '#FF5A4E';
      drawRoundedRect(ctx, targetX - hoopHalfW, groundY - 16, hoopHalfW * 2, 10, 5);
      ctx.fill();
      ctx.strokeStyle = '#1F242D';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = s.status === 'fixed' ? '#158A54' : '#D1382E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('24m HOOP', targetX, groundY - 22);

      // Dotted trajectory trail
      for (let i = 0; i < s.trail.length; i += 1) {
        const pt = s.trail[i];
        ctx.beginPath();
        ctx.arc(toX(pt.x), toY(pt.y), 3.1, 0, Math.PI * 2);
        ctx.fillStyle = s.status === 'fixed' ? '#22B573' : '#2B95F6';
        ctx.fill();
      }

      // Toy Spring Launcher on left
      ctx.save();
      ctx.translate(originX, groundY - 6);
      // Base wheels / stand
      ctx.fillStyle = '#FFB82E';
      drawRoundedRect(ctx, -18, -8, 36, 14, 7);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();

      // Barrel rotated to angleDeg
      ctx.rotate(-rad);
      const recoilOffset = -s.springRecoil * 7;
      ctx.fillStyle = '#2B95F6';
      drawRoundedRect(ctx, -8 + recoilOffset, -11, 42, 22, 9);
      ctx.fill();
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();

      // Barrel tip ring
      ctx.fillStyle = '#FFB82E';
      drawRoundedRect(ctx, 29 + recoilOffset, -13, 8, 26, 4);
      ctx.fill();
      ctx.stroke();

      // Short aiming arrow when idle
      if (s.status === 'idle') {
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(42, 0);
        ctx.lineTo(68, 0);
        ctx.strokeStyle = '#D99100';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // Angle label pill near launcher
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, originX - 20, groundY - 58, 44, 20, 10);
      ctx.fill();
      ctx.strokeStyle = '#1F242D';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#1F242D';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${s.angleDeg.toFixed(0)}°`, originX + 2, groundY - 48);

      // Projectile Ball
      if (s.status !== 'idle') {
        let bx = toX(s.ballX);
        let by = toY(s.ballY) - 8;

        if (s.status === 'failed') {
          // Cute 2-hop damped bonk bounce
          const bt = s.bounceT;
          const extraX = bt * 18;
          let hopY = 0;
          if (bt < 0.7) {
            hopY = Math.sin((bt / 0.7) * Math.PI) * 26;
          } else if (bt < 1.15) {
            hopY = Math.sin(((bt - 0.7) / 0.45) * Math.PI) * 11;
          }
          bx = toX(Math.min(30.5, s.rangeM)) + extraX;
          by = groundY - 9 - hopY;

          // Landing marker label
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#D1382E';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`${s.rangeM.toFixed(1)}m`, toX(s.rangeM), groundY - 34);

          if (s.bonkTimer > 0) {
            ctx.save();
            ctx.translate(toX(s.rangeM), groundY - 68);
            ctx.scale(0.95 + s.bonkTimer * 0.12, 0.95 + s.bonkTimer * 0.12);
            ctx.fillStyle = '#FFE8E6';
            drawRoundedRect(ctx, -28, -12, 56, 22, 10);
            ctx.fill();
            ctx.strokeStyle = '#D1382E';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.font = '700 11px "Fredoka", sans-serif';
            ctx.fillStyle = '#D1382E';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('BONK!', 0, -1);
            ctx.restore();
          }
        } else if (s.status === 'fixed') {
          bx = targetX;
          by = groundY - 6;

          ctx.fillStyle = '#E8FAF1';
          drawRoundedRect(ctx, targetX - 54, groundY - 110, 108, 28, 14);
          ctx.fill();
          ctx.strokeStyle = '#158A54';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.font = '700 13px "Fredoka", sans-serif';
          ctx.fillStyle = '#158A54';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('BULLSEYE!', targetX, groundY - 96);
        }

        ctx.beginPath();
        ctx.arc(bx, by, 9.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FF5A4E';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#1F242D';
        ctx.stroke();

        // Highlight dot on ball
        ctx.beginPath();
        ctx.arc(bx - 3, by - 3, 2.7, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }

      // Draw Confetti
      for (const c of s.confetti) {
        const alpha = Math.max(0, 1 - c.life / c.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.65);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(drawLoop);
    };

    rafId = window.requestAnimationFrame(drawLoop);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [initialParams.gravityMs2, initialParams.targetX, initialParams.targetRadius]);

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={containerRef}
        className="lab-canvas-frame relative w-full overflow-hidden"
        style={{ height: 'clamp(235px, 32vh, 290px)' }}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Interactive projectile launcher parabola simulation canvas"
        />
      </div>

      {/* Inline Tactile Angle & Speed Sliders */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="flex flex-col gap-2 rounded-2xl border-2 border-[#1F242D] bg-[#FFF8E6] px-3.5 py-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase text-[#B57600]">
              Launch Angle
            </span>
            <span
              data-testid="projectile-angle-value"
              className="rounded-lg border border-[#1F242D] bg-white px-2 py-0.5 font-mono text-xs font-bold text-[#1F242D]"
            >
              {angleDeg.toFixed(0)}°
            </span>
          </div>
          <input
            type="range"
            data-testid="projectile-angle-slider"
            min={15}
            max={75}
            step={1}
            value={angleDeg}
            onChange={(e) => handleAdjust(Number(e.target.value), speedMs)}
            className="tactile-range tactile-range-amber"
            aria-label="Launch angle in degrees"
          />
          <div className="flex justify-between font-mono text-[10px] font-semibold text-[#7A6B52]">
            <span>15°</span>
            <span>45° optimal</span>
            <span>75°</span>
          </div>
        </label>

        <label className="flex flex-col gap-2 rounded-2xl border-2 border-[#1F242D] bg-[#EEF6FF] px-3.5 py-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase text-[#176EC2]">
              Launch Speed
            </span>
            <span
              data-testid="projectile-speed-value"
              className="rounded-lg border border-[#1F242D] bg-white px-2 py-0.5 font-mono text-xs font-bold text-[#1F242D]"
            >
              {speedMs.toFixed(1)} m/s
            </span>
          </div>
          <input
            type="range"
            data-testid="projectile-speed-slider"
            min={10}
            max={22}
            step={0.5}
            value={speedMs}
            onChange={(e) => handleAdjust(angleDeg, Number(e.target.value))}
            className="tactile-range tactile-range-sky"
            aria-label="Launch speed in meters per second"
          />
          <div className="flex justify-between font-mono text-[10px] font-semibold text-[#4A6B8A]">
            <span>10 m/s</span>
            <span>g = {initialParams.gravityMs2} m/s²</span>
            <span>22 m/s</span>
          </div>
        </label>
      </div>
    </div>
  );
}
