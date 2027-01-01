import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { CircuitParams, SimulationStatus, TelemetryPill } from '../types/simulation';
import type { CommonEngineProps } from './types';

interface CircuitEngineProps extends CommonEngineProps {
  initialParams: CircuitParams;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

interface CircuitGeom {
  left: number;
  right: number;
  top: number;
  bottom: number;
  bypassY: number;
  bulbX: number;
  bulbY: number;
  batX: number;
  batY: number;
}

function getGeometry(w: number, h: number): CircuitGeom {
  const padX = Math.max(54, w * 0.17);
  const left = padX;
  const right = w - padX;
  const top = Math.max(66, h * 0.25);
  const bottom = Math.min(h - 34, h * 0.84);
  const bypassY = top + (bottom - top) * 0.52;
  return {
    left,
    right,
    top,
    bottom,
    bypassY,
    bulbX: (left + right) * 0.5,
    bulbY: top,
    batX: left,
    batY: (top + bottom) * 0.52,
  };
}

function buildIdleTelemetry(voltageV: number, hasBypassShort: boolean): TelemetryPill[] {
  return [
    { label: `${voltageV.toFixed(1)}V`, tone: 'info' },
    { label: hasBypassShort ? 'BYPASS WIRE PRESENT' : 'SINGLE PATH READY', tone: hasBypassShort ? 'neutral' : 'info' },
    { label: '0.0W', tone: 'neutral' },
  ];
}

function buildFailedTelemetry(voltageV: number): TelemetryPill[] {
  return [
    { label: `${voltageV.toFixed(1)}V`, tone: 'info' },
    { label: 'SHORT CIRCUIT', tone: 'alert' },
    { label: '0.0W', tone: 'alert' },
  ];
}

function buildFixedTelemetry(voltageV: number, watts: number): TelemetryPill[] {
  return [
    { label: `${voltageV.toFixed(1)}V`, tone: 'info' },
    { label: 'CIRCUIT OK', tone: 'success' },
    { label: `${watts.toFixed(1)}W`, tone: 'success' },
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

export function CircuitEngine({
  initialParams,
  runNonce,
  resetNonce,
  onStateChange,
  onUserRepair,
}: CircuitEngineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasBypass, setHasBypass] = useState<boolean>(initialParams.hasBypassShort);
  const [isHoveringBypass, setIsHoveringBypass] = useState(false);

  const watts = (initialParams.voltageV * initialParams.voltageV) / initialParams.bulbResistanceOhm;

  const simRef = useRef<{
    hasBypass: boolean;
    hoverBypass: boolean;
    status: SimulationStatus;
    time: number;
    electronOffset: number;
    shakeTimer: number;
    sparks: Spark[];
    smoke: SmokePuff[];
    spawnAcc: number;
    smokeAcc: number;
  }>({
    hasBypass: initialParams.hasBypassShort,
    hoverBypass: false,
    status: 'idle',
    time: 0,
    electronOffset: 0,
    shakeTimer: 0,
    sparks: [],
    smoke: [],
    spawnAcc: 0,
    smokeAcc: 0,
  });

  const lastRunNonce = useRef<number>(runNonce);
  const lastResetNonce = useRef<number>(resetNonce);

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const onUserRepairRef = useRef(onUserRepair);
  onUserRepairRef.current = onUserRepair;

  useEffect(() => {
    simRef.current.hasBypass = hasBypass;
  }, [hasBypass]);

  useEffect(() => {
    simRef.current.hoverBypass = isHoveringBypass;
  }, [isHoveringBypass]);

  // Initial state broadcast
  useEffect(() => {
    onStateChangeRef.current({
      status: 'idle',
      pipMood: 'curious',
      telemetry: buildIdleTelemetry(initialParams.voltageV, initialParams.hasBypassShort),
    });
  }, [initialParams.voltageV, initialParams.hasBypassShort]);

  // Trigger simulation run when Run button clicked
  useEffect(() => {
    if (runNonce === lastRunNonce.current) return;
    lastRunNonce.current = runNonce;

    const s = simRef.current;
    s.sparks = [];
    s.smoke = [];
    s.spawnAcc = 0;
    s.smokeAcc = 0;

    if (s.hasBypass) {
      s.status = 'failed';
      s.shakeTimer = 1.0;
      soundEngine.playZap();
      onStateChangeRef.current({
        status: 'failed',
        pipMood: 'shocked',
        telemetry: buildFailedTelemetry(initialParams.voltageV),
      });
    } else {
      s.status = 'fixed';
      s.shakeTimer = 0;
      soundEngine.playSuccess();
      onStateChangeRef.current({
        status: 'fixed',
        pipMood: 'celebrating',
        telemetry: buildFixedTelemetry(initialParams.voltageV, watts),
      });
    }
  }, [runNonce, initialParams.voltageV, watts]);

  // Trigger reset when Reset button clicked
  useEffect(() => {
    if (resetNonce === lastResetNonce.current) return;
    lastResetNonce.current = resetNonce;

    setHasBypass(initialParams.hasBypassShort);
    simRef.current.hasBypass = initialParams.hasBypassShort;
    simRef.current.status = 'idle';
    simRef.current.shakeTimer = 0;
    simRef.current.sparks = [];
    simRef.current.smoke = [];
    onStateChangeRef.current({
      status: 'idle',
      pipMood: 'curious',
      telemetry: buildIdleTelemetry(initialParams.voltageV, initialParams.hasBypassShort),
    });
  }, [resetNonce, initialParams.hasBypassShort, initialParams.voltageV]);

  const handleToggleBypass = (remove: boolean) => {
    if (remove) {
      soundEngine.playSnip();
    } else {
      soundEngine.playClick();
    }
    setHasBypass(!remove);
    const s = simRef.current;
    s.hasBypass = !remove;
    s.status = 'idle';
    s.sparks = [];
    s.smoke = [];
    s.shakeTimer = 0;
    setIsHoveringBypass(false);

    onStateChangeRef.current({
      status: 'idle',
      pipMood: remove ? 'thinking' : 'curious',
      telemetry: buildIdleTelemetry(initialParams.voltageV, !remove),
    });

    if (remove) {
      onUserRepairRef.current();
    }
  };

  // Hit test pointer on canvas bypass wire
  const isPointOnBypassWire = (clientX: number, clientY: number): boolean => {
    if (!simRef.current.hasBypass) return false;
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const g = getGeometry(rect.width, rect.height);
    const withinX = x >= g.left + 20 && x <= g.right - 20;
    const nearY = Math.abs(y - g.bypassY) <= 26;
    return withinX && nearY;
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setIsHoveringBypass(isPointOnBypassWire(e.clientX, e.clientY));
  };

  const handleCanvasClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPointOnBypassWire(e.clientX, e.clientY)) {
      handleToggleBypass(true);
    }
  };

  // 60 FPS canvas loop with ResizeObserver + capped DPR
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
      if (s.shakeTimer > 0) {
        s.shakeTimer = Math.max(0, s.shakeTimer - dt * 1.4);
      }

      const g = getGeometry(width, height);

      // Spawn sparks & smoke when short-circuited
      if (s.status === 'failed' && s.hasBypass) {
        s.spawnAcc += dt;
        while (s.spawnAcc >= 0.035) {
          s.spawnAcc -= 0.035;
          const sx = g.left + 26 + Math.random() * (g.right - g.left - 52);
          const sy = g.bypassY + (Math.random() - 0.5) * 6;
          const angle = Math.random() * Math.PI * 2;
          const speed = 45 + Math.random() * 115;
          s.sparks.push({
            x: sx,
            y: sy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 35,
            life: 0,
            maxLife: 0.28 + Math.random() * 0.25,
            color: Math.random() > 0.45 ? '#FFB82E' : '#FF5A4E',
          });
        }

        s.smokeAcc += dt;
        if (s.smokeAcc >= 0.22) {
          s.smokeAcc = 0;
          s.smoke.push({
            x: (g.left + g.right) * 0.5 + (Math.random() - 0.5) * 60,
            y: g.bypassY - 8,
            vx: (Math.random() - 0.5) * 18,
            vy: -28 - Math.random() * 16,
            r: 9 + Math.random() * 7,
            life: 0,
            maxLife: 1.25,
          });
        }
      }

      if (s.status === 'fixed' && !s.hasBypass) {
        s.electronOffset = (s.electronOffset + dt * 0.22) % 1;
      }

      // Update sparks
      for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
        const p = s.sparks[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 220 * dt;
        if (p.life >= p.maxLife) s.sparks.splice(i, 1);
      }

      // Update smoke
      for (let i = s.smoke.length - 1; i >= 0; i -= 1) {
        const sm = s.smoke[i];
        sm.life += dt;
        sm.x += sm.vx * dt;
        sm.y += sm.vy * dt;
        sm.r += dt * 10;
        if (sm.life >= sm.maxLife) s.smoke.splice(i, 1);
      }

      // --- Clear Canvas ---
      ctx.clearRect(0, 0, width, height);

      // Subtle tabletop mat shadow line
      ctx.save();
      ctx.fillStyle = '#F7EFE0';
      drawRoundedRect(ctx, 12, 12, width - 24, height - 24, 14);
      ctx.fill();
      ctx.strokeStyle = '#E6DAC4';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Main Copper Loop Path
      const drawWirePath = (lineWidth: number, color: string) => {
        ctx.beginPath();
        ctx.moveTo(g.left, g.top);
        ctx.lineTo(g.right, g.top);
        ctx.lineTo(g.right, g.bottom);
        ctx.lineTo(g.left, g.bottom);
        ctx.closePath();
        ctx.lineJoin = 'round';
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = color;
        ctx.stroke();
      };

      drawWirePath(12, '#1F242D');
      drawWirePath(7, s.status === 'fixed' ? '#EA8B2C' : '#D97724');

      // Animated Electron Dots (when fixed)
      if (s.status === 'fixed' && !s.hasBypass) {
        const perimW = g.right - g.left;
        const perimH = g.bottom - g.top;
        const totalP = 2 * (perimW + perimH);
        const dotCount = 16;

        for (let i = 0; i < dotCount; i += 1) {
          const frac = (s.electronOffset + i / dotCount) % 1;
          let dist = frac * totalP;
          let px = g.left;
          let py = g.top;

          if (dist < perimW) {
            px = g.left + dist;
            py = g.top;
          } else if (dist < perimW + perimH) {
            px = g.right;
            py = g.top + (dist - perimW);
          } else if (dist < 2 * perimW + perimH) {
            px = g.right - (dist - perimW - perimH);
            py = g.bottom;
          } else {
            px = g.left;
            py = g.bottom - (dist - 2 * perimW - perimH);
          }

          ctx.beginPath();
          ctx.arc(px, py, 5.2, 0, Math.PI * 2);
          ctx.fillStyle = '#FFE47A';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#1F242D';
          ctx.stroke();
        }
      }

      // Flawed Bypass Short-Circuit Wire
      if (s.hasBypass) {
        const pulse = 0.5 + 0.5 * Math.sin(s.time * 6.5);
        const jitterY = s.status === 'failed' ? Math.sin(s.time * 55) * 2.5 : 0;

        // Glowing coral halo
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(g.left + 4, g.bypassY + jitterY);
        ctx.lineTo(g.right - 4, g.bypassY + jitterY);
        ctx.strokeStyle =
          s.hoverBypass || s.status === 'failed'
            ? `rgba(255, 90, 78, ${0.42 + pulse * 0.35})`
            : `rgba(255, 90, 78, ${0.22 + pulse * 0.25})`;
        ctx.lineWidth = s.hoverBypass ? 26 : 19 + pulse * 6;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();

        // Bypass ink + coral wire
        ctx.beginPath();
        ctx.moveTo(g.left, g.bypassY + jitterY);
        ctx.lineTo(g.right, g.bypassY + jitterY);
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#1F242D';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(g.left, g.bypassY + jitterY);
        ctx.lineTo(g.right, g.bypassY + jitterY);
        ctx.lineWidth = 7;
        ctx.strokeStyle = s.status === 'failed' ? '#FF4034' : s.hoverBypass ? '#FF7B70' : '#FF5A4E';
        ctx.stroke();

        // Junction solder dots
        [g.left, g.right].forEach((jx) => {
          ctx.beginPath();
          ctx.arc(jx, g.bypassY + jitterY, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#FFB82E';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#1F242D';
          ctx.stroke();
        });

        // Fast racing red sparks on short-circuit run
        if (s.status === 'failed') {
          const rushCount = 6;
          for (let i = 0; i < rushCount; i += 1) {
            const rf = ((s.time * 1.65 + i / rushCount) % 1);
            const rx = g.left + rf * (g.right - g.left);
            ctx.beginPath();
            ctx.arc(rx, g.bypassY + jitterY, 4.5, 0, Math.PI * 2);
            ctx.fillStyle = '#FFF08A';
            ctx.fill();
          }
        }

        // Interactive Scissors Pill right on the wire
        const badgeText = s.status === 'failed' ? 'SHORT! Tap to snip' : 'Tap wire to remove';
        ctx.font = '600 12px "Fredoka", sans-serif';
        const tw = ctx.measureText(badgeText).width;
        const bw = tw + 30;
        const bh = 28;
        const bx = (g.left + g.right) * 0.5 - bw / 2;
        const by = g.bypassY + jitterY + 14;

        ctx.fillStyle = s.hoverBypass ? '#FF5A4E' : '#FFFFFF';
        drawRoundedRect(ctx, bx, by, bw, bh, 14);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#1F242D';
        ctx.stroke();

        ctx.fillStyle = s.hoverBypass ? '#FFFFFF' : '#D1382E';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`✂ ${badgeText}`, (g.left + g.right) * 0.5, by + bh / 2 + 0.5);
      } else {
        // Subtle dashed ghost line showing where shortcut used to be
        ctx.save();
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(g.left + 12, g.bypassY);
        ctx.lineTo(g.right - 12, g.bypassY);
        ctx.strokeStyle = 'rgba(34, 181, 115, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // Clean pill behind label so dashed line doesn't cut through text
        const removedLabel = 'BYPASS REMOVED ✓';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        const rw = ctx.measureText(removedLabel).width + 18;
        ctx.fillStyle = '#F7EFE0';
        drawRoundedRect(ctx, (g.left + g.right) * 0.5 - rw / 2, g.bypassY - 12, rw, 24, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(34, 181, 115, 0.4)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = '#158A54';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(removedLabel, (g.left + g.right) * 0.5, g.bypassY + 0.5);
      }

      // 9V Battery on Left Edge
      const batW = 54;
      const batH = 82;
      const bx = g.batX - batW / 2;
      const by = g.batY - batH / 2;

      // Shadow
      ctx.fillStyle = '#E0D4BE';
      drawRoundedRect(ctx, bx + 4, by + 4, batW, batH, 10);
      ctx.fill();

      // Terminal cap
      ctx.fillStyle = '#C9CFD9';
      drawRoundedRect(ctx, g.batX - 11, by - 9, 22, 11, 3);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();

      // Battery body
      ctx.fillStyle = '#FFB82E';
      drawRoundedRect(ctx, bx, by, batW, batH, 10);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();

      // Dark bottom band
      ctx.save();
      drawRoundedRect(ctx, bx, by + batH * 0.56, batW, batH * 0.44, 8);
      ctx.fillStyle = '#1F242D';
      ctx.fill();
      ctx.restore();

      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1F242D';
      ctx.fillText(`${initialParams.voltageV.toFixed(0)}V`, g.batX, by + batH * 0.3);
      ctx.fillStyle = '#FFE47A';
      ctx.font = '700 14px "Fredoka", sans-serif';
      ctx.fillText('+', g.batX, by + batH * 0.13);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('−', g.batX, by + batH * 0.78);

      // Right-side resistor/switch label pill for clarity
      const lblX = g.right;
      const lblY = g.bottom - 24;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, lblX - 28, lblY - 12, 56, 24, 12);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();
      ctx.fillStyle = '#525B6B';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${initialParams.bulbResistanceOhm.toFixed(0)}Ω`, lblX, lblY + 0.5);

      // Expressive Cartoon Lightbulb at Top Center
      const bulbShakeX = s.shakeTimer > 0 ? Math.sin(s.time * 48) * 4 * s.shakeTimer : 0;
      const lx = g.bulbX + bulbShakeX;
      const ly = g.bulbY - 4;

      if (s.status === 'fixed' && !s.hasBypass) {
        // Warm golden radial glow
        const glowPulse = 1 + Math.sin(s.time * 5) * 0.08;
        const grad = ctx.createRadialGradient(lx, ly - 10, 6, lx, ly - 10, 74 * glowPulse);
        grad.addColorStop(0, 'rgba(255, 221, 90, 0.85)');
        grad.addColorStop(0.55, 'rgba(255, 184, 46, 0.3)');
        grad.addColorStop(1, 'rgba(255, 184, 46, 0)');
        ctx.beginPath();
        ctx.arc(lx, ly - 10, 74 * glowPulse, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        // Sun rays around bulb
        ctx.save();
        ctx.translate(lx, ly - 12);
        ctx.strokeStyle = '#FFB82E';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = 0; i < 8; i += 1) {
          const ang = (i * Math.PI) / 4 + s.time * 0.45;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 41, Math.sin(ang) * 41);
          ctx.lineTo(Math.cos(ang) * 51, Math.sin(ang) * 51);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Screw base
      ctx.fillStyle = '#B8C2D1';
      drawRoundedRect(ctx, lx - 14, ly + 15, 28, 17, 5);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(lx - 13, ly + 21);
      ctx.lineTo(lx + 13, ly + 21);
      ctx.moveTo(lx - 13, ly + 27);
      ctx.lineTo(lx + 13, ly + 27);
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Bulb glass dome
      ctx.beginPath();
      ctx.arc(lx, ly - 10, 31, 0, Math.PI * 2);
      ctx.fillStyle = s.status === 'fixed' && !s.hasBypass ? '#FFE26A' : '#EEF3FA';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#1F242D';
      ctx.stroke();

      // Specular glass highlight
      ctx.beginPath();
      ctx.arc(lx - 11, ly - 21, 9, Math.PI * 0.9, Math.PI * 1.65);
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Filament inside lower bulb
      ctx.beginPath();
      ctx.moveTo(lx - 8, ly + 14);
      ctx.lineTo(lx - 6, ly + 5);
      ctx.lineTo(lx, ly + 10);
      ctx.lineTo(lx + 6, ly + 5);
      ctx.lineTo(lx + 8, ly + 14);
      ctx.strokeStyle = s.status === 'fixed' && !s.hasBypass ? '#D97724' : '#7D8799';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Expressive Bulb Eyes & Mouth
      if (s.status === 'failed' && s.hasBypass) {
        // Shocked wide eyes & wavy mouth
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(lx - 10, ly - 13, 6.2, 0, Math.PI * 2);
        ctx.arc(lx + 10, ly - 13, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1F242D';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#1F242D';
        ctx.beginPath();
        ctx.arc(lx - 10, ly - 13, 2.2, 0, Math.PI * 2);
        ctx.arc(lx + 10, ly - 13, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Sweat drop
        ctx.fillStyle = '#2B95F6';
        ctx.beginPath();
        ctx.moveTo(lx + 21, ly - 24);
        ctx.quadraticCurveTo(lx + 26, ly - 14, lx + 21, ly - 11);
        ctx.quadraticCurveTo(lx + 16, ly - 14, lx + 21, ly - 24);
        ctx.fill();

        // O mouth
        ctx.fillStyle = '#D1382E';
        ctx.beginPath();
        ctx.ellipse(lx, ly - 1, 5, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1F242D';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else if (s.status === 'fixed' && !s.hasBypass) {
        // Happy smiling eyes + rosy cheeks
        ctx.fillStyle = 'rgba(255, 118, 102, 0.52)';
        ctx.beginPath();
        ctx.ellipse(lx - 16, ly - 6, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.ellipse(lx + 16, ly - 6, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#1F242D';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(lx - 10, ly - 12, 4.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(lx + 10, ly - 12, 4.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();

        // Joyful smile
        ctx.beginPath();
        ctx.arc(lx, ly - 6, 7.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else {
        // Curious idle eyes
        ctx.fillStyle = '#1F242D';
        ctx.beginPath();
        ctx.arc(lx - 10, ly - 13, 3.4, 0, Math.PI * 2);
        ctx.arc(lx + 10, ly - 13, 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(lx - 11.2, ly - 14.3, 1.2, 0, Math.PI * 2);
        ctx.arc(lx + 8.8, ly - 14.3, 1.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#1F242D';
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lx - 4, ly - 3);
        ctx.lineTo(lx + 4, ly - 3);
        ctx.stroke();
      }

      // Draw Smoke Puffs
      for (const sm of s.smoke) {
        const alpha = Math.max(0, 1 - sm.life / sm.maxLife) * 0.72;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(120, 128, 144, ${alpha})`;
        ctx.fill();
      }

      // Draw Sparks
      for (const sp of s.sparks) {
        const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - sp.vx * 0.045, sp.y - sp.vy * 0.045);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle bottom caption inside canvas
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#6D7686';
      ctx.textAlign = 'center';
      ctx.fillText(
        s.hasBypass
          ? 'SHORT PATH: 0.0Ω BYPASS'
          : `SERIES PATH: ${initialParams.bulbResistanceOhm.toFixed(0)}Ω LOAD`,
        (g.left + g.right) * 0.5,
        g.bottom + 18,
      );

      rafId = window.requestAnimationFrame(drawLoop);
    };

    rafId = window.requestAnimationFrame(drawLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [initialParams.voltageV, initialParams.bulbResistanceOhm]);

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={containerRef}
        className="lab-canvas-frame relative w-full overflow-hidden"
        style={{ height: 'clamp(235px, 32vh, 290px)' }}
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={() => setIsHoveringBypass(false)}
          onPointerDown={handleCanvasClick}
          className={`block h-full w-full touch-manipulation ${
            isHoveringBypass ? 'cursor-pointer' : 'cursor-default'
          }`}
          aria-label="Interactive 9V battery and lightbulb circuit simulation canvas"
        />
      </div>

      {/* Inline Interactive Repair Control */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1F242D] bg-[#FFF8EB] px-3 py-2 sm:px-3.5 sm:py-2.5">
        <div className="flex flex-col">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7A6B52] sm:text-[11px]">
            Interactive Fix
          </span>
          <span className="text-xs font-semibold text-[#1F242D] sm:text-sm">
            {hasBypass ? 'Bypass creates a short.' : 'Bypass removed! Ready.'}
          </span>
        </div>

        {hasBypass ? (
          <button
            type="button"
            data-testid="circuit-repair-btn"
            onClick={() => handleToggleBypass(true)}
            className="tactile-btn btn-coral text-sm"
          >
            <span aria-hidden="true">✂️</span>
            <span>Remove Bypass Wire</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-[#158A54] bg-[#E8FAF1] px-3 py-1.5 font-display text-sm font-semibold text-[#158A54]">
              ✓ Bypass Removed
            </span>
            <button
              type="button"
              onClick={() => handleToggleBypass(false)}
              className="tactile-btn btn-paper px-3 text-xs"
            >
              Restore
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
