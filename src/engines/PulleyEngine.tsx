import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { PulleyParams, SimulationStatus, TelemetryPill } from '../types/simulation';
import type { CommonEngineProps } from './types';

interface PulleyEngineProps extends CommonEngineProps {
  initialParams: PulleyParams;
}

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

function buildPulleyTelemetry(
  leftKg: number,
  rightKg: number,
  g: number,
  toleranceKg: number,
  status: SimulationStatus,
): TelemetryPill[] {
  const netForce = Math.abs(leftKg - rightKg) * g;
  const balanced = Math.abs(leftKg - rightKg) <= toleranceKg;

  if (status === 'idle') {
    return [
      { label: `NET FORCE: ${netForce.toFixed(1)}N`, tone: balanced ? 'info' : 'neutral' },
      { label: balanced ? 'READY TO TEST' : 'UNEVEN LOAD', tone: balanced ? 'info' : 'neutral' },
    ];
  }

  if (status === 'failed') {
    return [
      { label: `NET FORCE: ${netForce.toFixed(1)}N`, tone: 'alert' },
      { label: 'UNBALANCED', tone: 'alert' },
    ];
  }

  if (status === 'fixed') {
    return [
      { label: 'NET FORCE: 0.0N', tone: 'success' },
      { label: 'BALANCED!', tone: 'success' },
    ];
  }

  return [
    { label: `NET FORCE: ${netForce.toFixed(1)}N`, tone: 'info' },
    { label: 'SIMULATING', tone: 'info' },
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

export function PulleyEngine({
  initialParams,
  runNonce,
  resetNonce,
  onStateChange,
  onUserRepair,
}: PulleyEngineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [leftMass, setLeftMass] = useState<number>(initialParams.leftMassKg);
  const [rightMass, setRightMass] = useState<number>(initialParams.rightMassKg);

  const simRef = useRef<{
    leftMass: number;
    rightMass: number;
    status: SimulationStatus;
    offset: number; // positive => left moves down, right moves up (-1 .. +1)
    vel: number;
    time: number;
    wheelAngle: number;
    settled: boolean;
    dust: DustPuff[];
    bounceSoundPlayed: boolean;
  }>({
    leftMass: initialParams.leftMassKg,
    rightMass: initialParams.rightMassKg,
    status: 'idle',
    offset: 0,
    vel: 0,
    time: 0,
    wheelAngle: 0,
    settled: false,
    dust: [],
    bounceSoundPlayed: false,
  });

  const lastRunNonce = useRef<number>(runNonce);
  const lastResetNonce = useRef<number>(resetNonce);
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  const onUserRepairRef = useRef(onUserRepair);
  onUserRepairRef.current = onUserRepair;

  useEffect(() => {
    simRef.current.leftMass = leftMass;
    simRef.current.rightMass = rightMass;
  }, [leftMass, rightMass]);

  useEffect(() => {
    onStateChangeRef.current({
      status: 'idle',
      pipMood: 'curious',
      telemetry: buildPulleyTelemetry(
        initialParams.leftMassKg,
        initialParams.rightMassKg,
        initialParams.gravityMs2,
        initialParams.toleranceKg,
        'idle',
      ),
    });
  }, [initialParams]);

  // Run pulley physics
  useEffect(() => {
    if (runNonce === lastRunNonce.current) return;
    lastRunNonce.current = runNonce;

    const s = simRef.current;
    s.offset = 0;
    s.vel = 0;
    s.settled = false;
    s.dust = [];
    s.bounceSoundPlayed = false;

    const balanced = Math.abs(s.leftMass - s.rightMass) <= initialParams.toleranceKg;
    if (balanced) {
      s.status = 'fixed';
      s.vel = 0.25; // tiny damped wobble for lively feel
      soundEngine.playSuccess();
      onStateChangeRef.current({
        status: 'fixed',
        pipMood: 'celebrating',
        telemetry: buildPulleyTelemetry(
          s.leftMass,
          s.rightMass,
          initialParams.gravityMs2,
          initialParams.toleranceKg,
          'fixed',
        ),
      });
    } else {
      s.status = 'failed';
      onStateChangeRef.current({
        status: 'failed',
        pipMood: 'shocked',
        telemetry: buildPulleyTelemetry(
          s.leftMass,
          s.rightMass,
          initialParams.gravityMs2,
          initialParams.toleranceKg,
          'failed',
        ),
      });
    }
  }, [runNonce, initialParams.gravityMs2, initialParams.toleranceKg]);

  // Reset pulley
  useEffect(() => {
    if (resetNonce === lastResetNonce.current) return;
    lastResetNonce.current = resetNonce;

    setLeftMass(initialParams.leftMassKg);
    setRightMass(initialParams.rightMassKg);
    const s = simRef.current;
    s.leftMass = initialParams.leftMassKg;
    s.rightMass = initialParams.rightMassKg;
    s.status = 'idle';
    s.offset = 0;
    s.vel = 0;
    s.wheelAngle = 0;
    s.dust = [];
    s.settled = false;

    onStateChangeRef.current({
      status: 'idle',
      pipMood: 'curious',
      telemetry: buildPulleyTelemetry(
        initialParams.leftMassKg,
        initialParams.rightMassKg,
        initialParams.gravityMs2,
        initialParams.toleranceKg,
        'idle',
      ),
    });
  }, [resetNonce, initialParams]);

  const adjustMass = (side: 'left' | 'right', delta: number) => {
    soundEngine.playClick();
    const nextLeft = side === 'left' ? Math.max(1, Math.min(9, leftMass + delta)) : leftMass;
    const nextRight = side === 'right' ? Math.max(1, Math.min(9, rightMass + delta)) : rightMass;
    setLeftMass(nextLeft);
    setRightMass(nextRight);

    const s = simRef.current;
    s.leftMass = nextLeft;
    s.rightMass = nextRight;
    s.status = 'idle';
    s.offset = 0;
    s.vel = 0;
    s.dust = [];
    s.settled = false;

    onStateChangeRef.current({
      status: 'idle',
      pipMood: 'thinking',
      telemetry: buildPulleyTelemetry(
        nextLeft,
        nextRight,
        initialParams.gravityMs2,
        initialParams.toleranceKg,
        'idle',
      ),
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

      const cx = width * 0.5;
      const beamY = 26;
      const pulleyY = 66;
      const pulleyR = 26;
      const floorY = height - 28;
      const leftX = cx - Math.min(92, width * 0.23);
      const rightX = cx + Math.min(92, width * 0.23);
      const neutralY = pulleyY + (floorY - pulleyY) * 0.52;
      const travel = Math.max(40, (floorY - pulleyY) * 0.3);

      // Atwood machine kinematics
      if (s.status === 'failed') {
        const accelRaw =
          ((s.leftMass - s.rightMass) / (s.leftMass + s.rightMass)) * initialParams.gravityMs2;
        const accelNorm = accelRaw * 0.85;
        if (!s.settled) {
          s.vel += accelNorm * dt;
          s.offset += s.vel * dt;
          if (Math.abs(s.offset) >= 1) {
            const sign = Math.sign(s.offset);
            s.offset = sign;
            if (!s.bounceSoundPlayed) {
              soundEngine.playBounce();
              s.bounceSoundPlayed = true;
              const impactX = sign > 0 ? leftX : rightX;
              for (let i = 0; i < 9; i += 1) {
                s.dust.push({
                  x: impactX + (Math.random() - 0.5) * 44,
                  y: floorY - 4,
                  vx: (Math.random() - 0.5) * 70,
                  vy: -20 - Math.random() * 45,
                  r: 5 + Math.random() * 5,
                  life: 0,
                  maxLife: 0.65,
                });
              }
            }
            if (Math.abs(s.vel) > 0.35) {
              s.vel = -s.vel * 0.32;
            } else {
              s.vel = 0;
              s.settled = true;
            }
          }
        }
        s.wheelAngle = -s.offset * 2.1;
      } else if (s.status === 'fixed') {
        // Gentle damped spring wobble settling dead-level
        const springK = 22;
        const damping = 4.2;
        const acc = -springK * s.offset - damping * s.vel;
        s.vel += acc * dt;
        s.offset += s.vel * dt;
        s.wheelAngle = -s.offset * 1.8;
      } else {
        s.offset += (0 - s.offset) * Math.min(1, dt * 8);
        s.wheelAngle = -s.offset * 1.8;
      }

      // Update dust puffs
      for (let i = s.dust.length - 1; i >= 0; i -= 1) {
        const d = s.dust[i];
        d.life += dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.r += dt * 7;
        if (d.life >= d.maxLife) s.dust.splice(i, 1);
      }

      ctx.clearRect(0, 0, width, height);

      // Floor platform
      ctx.fillStyle = '#EFE5D3';
      drawRoundedRect(ctx, 18, floorY, width - 36, 16, 6);
      ctx.fill();
      ctx.strokeStyle = '#1F242D';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Overhead Workshop Beam
      ctx.fillStyle = '#D99E66';
      drawRoundedRect(ctx, cx - 108, beamY - 12, 216, 16, 6);
      ctx.fill();
      ctx.strokeStyle = '#1F242D';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Hanger bracket
      ctx.beginPath();
      ctx.moveTo(cx - 10, beamY + 4);
      ctx.lineTo(cx, pulleyY);
      ctx.lineTo(cx + 10, beamY + 4);
      ctx.strokeStyle = '#1F242D';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Equilibrium dashed line when balanced
      if (s.status === 'fixed') {
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(leftX - 44, neutralY);
        ctx.lineTo(rightX + 44, neutralY);
        ctx.strokeStyle = '#22B573';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }

      // Compute block centers
      const leftSize = 48 + (s.leftMass - 1) * 3.1;
      const rightSize = 48 + (s.rightMass - 1) * 3.1;

      const leftBottomLimit = floorY - leftSize * 0.5;
      const rightBottomLimit = floorY - rightSize * 0.5;

      const rawLeftY = neutralY + s.offset * travel;
      const rawRightY = neutralY - s.offset * travel;
      const leftY = Math.min(rawLeftY, leftBottomLimit);
      const rightY = Math.min(rawRightY, rightBottomLimit);

      // Rope connecting both masses over pulley rim
      ctx.strokeStyle = '#1F242D';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(leftX, leftY - leftSize * 0.5);
      ctx.lineTo(cx - pulleyR, pulleyY);
      ctx.arc(cx, pulleyY, pulleyR, Math.PI, 0, false);
      ctx.lineTo(rightX, rightY - rightSize * 0.5);
      ctx.stroke();

      ctx.strokeStyle = '#B87B3B';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(leftX, leftY - leftSize * 0.5);
      ctx.lineTo(cx - pulleyR, pulleyY);
      ctx.arc(cx, pulleyY, pulleyR, Math.PI, 0, false);
      ctx.lineTo(rightX, rightY - rightSize * 0.5);
      ctx.stroke();

      // Pulley Wheel
      ctx.save();
      ctx.translate(cx, pulleyY);
      ctx.rotate(s.wheelAngle);

      ctx.beginPath();
      ctx.arc(0, 0, pulleyR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFB82E';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();

      // Spokes
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -pulleyR + 4 * Math.cos(a), Math.sin(a) * -pulleyR + 4 * Math.sin(a));
        ctx.lineTo(Math.cos(a) * (pulleyR - 4), Math.sin(a) * (pulleyR - 4));
        ctx.strokeStyle = '#1F242D';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Center axle
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Helper to draw expressive weight block
      const drawMassBlock = (
        x: number,
        y: number,
        size: number,
        mass: number,
        fill: string,
        shade: string,
        isHeavySide: boolean,
      ) => {
        const bx = x - size / 2;
        const by = y - size / 2;

        // Top loop hook
        ctx.beginPath();
        ctx.arc(x, by - 4, 6, Math.PI, 0, false);
        ctx.strokeStyle = '#1F242D';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Bottom solid lip
        ctx.fillStyle = shade;
        drawRoundedRect(ctx, bx, by + 4, size, size, 12);
        ctx.fill();

        // Block face
        ctx.fillStyle = fill;
        drawRoundedRect(ctx, bx, by, size, size - 2, 12);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#1F242D';
        ctx.stroke();

        // Cute eyes
        const eyeY = by + size * 0.34;
        if (s.status === 'fixed') {
          ctx.strokeStyle = '#1F242D';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(x - 9, eyeY, 3.6, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + 9, eyeY, 3.6, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else if (s.status === 'failed' && isHeavySide) {
          ctx.fillStyle = '#1F242D';
          ctx.beginPath();
          ctx.arc(x - 9, eyeY, 3, 0, Math.PI * 2);
          ctx.arc(x + 9, eyeY, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#1F242D';
          ctx.beginPath();
          ctx.arc(x - 8.5, eyeY, 2.7, 0, Math.PI * 2);
          ctx.arc(x + 8.5, eyeY, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Mass text badge
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillStyle = '#1F242D';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${mass.toFixed(1)}kg`, x, by + size * 0.68);
      };

      const leftHeavier = s.leftMass > s.rightMass;
      const rightHeavier = s.rightMass > s.leftMass;

      drawMassBlock(leftX, leftY, leftSize, s.leftMass, '#74C0FC', '#176EC2', leftHeavier);
      drawMassBlock(rightX, rightY, rightSize, s.rightMass, '#FFD166', '#D99100', rightHeavier);

      // Force Arrows when unbalanced & running/failed
      if (s.status === 'failed') {
        const heavyX = leftHeavier ? leftX : rightX;
        const heavyY = leftHeavier ? leftY + leftSize / 2 : rightY + rightSize / 2;
        if (heavyY < floorY - 20) {
          ctx.strokeStyle = '#FF5A4E';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(heavyX, heavyY + 6);
          ctx.lineTo(heavyX, heavyY + 26);
          ctx.stroke();
        }

        // Banner badge positioned cleanly in center gap above floor
        const badgeY = floorY - 36;
        ctx.fillStyle = '#FFE8E6';
        drawRoundedRect(ctx, cx - 58, badgeY - 13, 116, 26, 13);
        ctx.fill();
        ctx.strokeStyle = '#D1382E';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#D1382E';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const netN = Math.abs(s.leftMass - s.rightMass) * initialParams.gravityMs2;
        ctx.fillText(`NET ${netN.toFixed(1)}N`, cx, badgeY + 0.5);
      } else if (s.status === 'fixed') {
        const badgeY = floorY - 36;
        ctx.fillStyle = '#E8FAF1';
        drawRoundedRect(ctx, cx - 64, badgeY - 13, 128, 26, 13);
        ctx.fill();
        ctx.strokeStyle = '#158A54';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#158A54';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('0.0N EQUILIBRIUM', cx, badgeY + 0.5);
      }

      // Dust puffs
      for (const d of s.dust) {
        const alpha = Math.max(0, 1 - d.life / d.maxLife) * 0.65;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(182, 166, 140, ${alpha})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(drawLoop);
    };

    rafId = window.requestAnimationFrame(drawLoop);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [initialParams.gravityMs2, initialParams.toleranceKg]);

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
          aria-label="Interactive Atwood pulley simulation canvas"
        />
      </div>

      {/* Inline Chunky +/- Mass Controls */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1.5 rounded-2xl border-2 border-[#1F242D] bg-[#EEF6FF] p-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase text-[#176EC2]">Left Block</span>
            <span
              data-testid="pulley-left-value"
              className="font-mono text-sm font-bold text-[#1F242D]"
            >
              {leftMass.toFixed(1)} kg
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="pulley-left-minus"
              onClick={() => adjustMass('left', -1)}
              disabled={leftMass <= 1}
              className="tactile-btn btn-paper flex-1 px-0 text-lg"
              aria-label="Decrease left mass by 1 kg"
            >
              −
            </button>
            <button
              type="button"
              data-testid="pulley-left-plus"
              onClick={() => adjustMass('left', 1)}
              disabled={leftMass >= 9}
              className="tactile-btn btn-sky flex-1 px-0 text-lg"
              aria-label="Increase left mass by 1 kg"
            >
              +
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 rounded-2xl border-2 border-[#1F242D] bg-[#FFF8E6] p-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase text-[#B57600]">Right Block</span>
            <span
              data-testid="pulley-right-value"
              className="font-mono text-sm font-bold text-[#1F242D]"
            >
              {rightMass.toFixed(1)} kg
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="pulley-right-minus"
              onClick={() => adjustMass('right', -1)}
              disabled={rightMass <= 1}
              className="tactile-btn btn-paper flex-1 px-0 text-lg"
              aria-label="Decrease right mass by 1 kg"
            >
              −
            </button>
            <button
              type="button"
              data-testid="pulley-right-plus"
              onClick={() => adjustMass('right', 1)}
              disabled={rightMass >= 9}
              className="tactile-btn btn-amber flex-1 px-0 text-lg"
              aria-label="Increase right mass by 1 kg"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
