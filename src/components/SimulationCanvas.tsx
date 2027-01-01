import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { GradeMode, LabParams, SampleScenario } from '../types/simulation';
import { ParticlePool } from '../engines/particles';
import {
  createMechanicsState,
  Hitbox,
  stepAndDrawMechanics,
} from '../engines/mechanicsRenderer';
import {
  createBuoyancyState,
  stepAndDrawBuoyancy,
  triggerWaveImpulse,
} from '../engines/buoyancyRenderer';
import { drawOptics } from '../engines/opticsRenderer';

export interface SimCanvasHandle {
  reset: () => void;
  spawnSaltSplash: () => void;
  spawnCelebrate: () => void;
}

export interface LiveSimSnapshot {
  equationText: string;
  rainbowVisible: boolean;
  eggFloating: boolean;
  rhoWater: number;
  outcome: 'idle' | 'running' | 'hit' | 'miss';
  focusNorm: { x: number; y: number };
}

interface SimulationCanvasProps {
  sample: SampleScenario;
  grade: GradeMode;
  params: LabParams;
  running: boolean;
  compareActive: boolean;
  compareImage: string;
  onObjectTap: (hitboxId: string) => void;
  onSnapshot: (snap: LiveSimSnapshot) => void;
  onEvent: (event: 'hit' | 'miss' | 'egg-float' | 'optics-hit') => void;
}

export const SimulationCanvas = forwardRef<SimCanvasHandle, SimulationCanvasProps>(
  (
    { sample, grade, params, running, compareActive, compareImage, onObjectTap, onSnapshot, onEvent },
    ref,
  ) => {
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particlesRef = useRef(new ParticlePool());
    const mechRef = useRef(createMechanicsState());
    const buoyRef = useRef(createBuoyancyState());
    const hitboxesRef = useRef<Hitbox[]>([]);
    const sizeRef = useRef({ w: 800, h: 520 });
    const opticsHitOnceRef = useRef(false);
    const lastSnapRef = useRef(0);
    const lastShimmerRef = useRef(0);

    const propsRef = useRef({ sample, grade, params, running, onSnapshot, onEvent });
    propsRef.current = { sample, grade, params, running, onSnapshot, onEvent };

    // Reset physics when switching sample
    useEffect(() => {
      mechRef.current = createMechanicsState();
      buoyRef.current = createBuoyancyState();
      particlesRef.current.clear();
      opticsHitOnceRef.current = false;
    }, [sample.id]);

    // Reset ramp/parabola run state if angle/speed changes while finished
    useEffect(() => {
      if (sample.engine === 'mechanics' && (mechRef.current.outcome === 'hit' || mechRef.current.outcome === 'miss')) {
        mechRef.current = createMechanicsState();
      }
    }, [params.rampAngle, params.launchAngle, params.launchSpeed, params.leftMass, params.rightMass, sample.engine]);

    useImperativeHandle(ref, () => ({
      reset: () => {
        mechRef.current = createMechanicsState();
        buoyRef.current = createBuoyancyState();
        particlesRef.current.clear();
        opticsHitOnceRef.current = false;
      },
      spawnSaltSplash: () => {
        const { w, h } = sizeRef.current;
        const tankH = Math.min(h * 0.54, 305);
        const waterTop = h * 0.24 + tankH * 0.28;
        particlesRef.current.spawnSaltSplash(w * 0.5, waterTop);
        triggerWaveImpulse(buoyRef.current, 0.5, 22);
      },
      spawnCelebrate: () => {
        const { w, h } = sizeRef.current;
        particlesRef.current.spawnStarBurst(w * 0.5, h * 0.36);
        particlesRef.current.spawnPaperConfetti(w, h);
      },
    }));

    useEffect(() => {
      const wrap = wrapRef.current;
      const canvas = canvasRef.current;
      if (!wrap || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resize = () => {
        const rect = wrap.getBoundingClientRect();
        const w = Math.max(280, Math.floor(rect.width));
        const h = Math.max(280, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizeRef.current = { w, h };
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(wrap);

      let raf = 0;
      let prevTs = performance.now();
      let timeSec = 0;

      const loop = (now: number) => {
        if (document.hidden) {
          prevTs = now;
          raf = window.requestAnimationFrame(loop);
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - prevTs) / 1000));
        prevTs = now;
        timeSec += dt;

        const { w, h } = sizeRef.current;
        const { sample: cur, grade: curGrade, params: curParams, running: curRun, onSnapshot: emitSnap, onEvent: emitEvt } =
          propsRef.current;

        let equationText = '';
        let rainbowVisible = false;
        let eggFloating = false;
        let rhoWater = 1.0 + curParams.salinity;
        let outcome: 'idle' | 'running' | 'hit' | 'miss' = 'idle';
        let focusNorm = { x: 0, y: 0 };
        const showVectors = curGrade !== 'SD';

        if (cur.engine === 'mechanics') {
          const frame = stepAndDrawMechanics(
            ctx,
            w,
            h,
            cur.mechanicsVariant ?? 'ramp-seesaw',
            curParams,
            mechRef.current,
            curRun,
            dt,
            timeSec,
            showVectors,
          );
          hitboxesRef.current = frame.hitboxes;
          equationText = frame.equationText;
          outcome = frame.outcome;
          focusNorm = frame.focusNorm;
          if (frame.justFinished === 'hit') {
            particlesRef.current.spawnStarBurst(frame.starPos.x, frame.starPos.y);
            particlesRef.current.spawnPaperConfetti(w, h);
            emitEvt('hit');
          } else if (frame.justFinished === 'miss') {
            emitEvt('miss');
          }
        } else if (cur.engine === 'buoyancy') {
          const frame = stepAndDrawBuoyancy(ctx, w, h, curParams, buoyRef.current, dt, timeSec);
          hitboxesRef.current = frame.hitboxes;
          equationText = frame.equationText;
          rhoWater = frame.rhoWater;
          eggFloating = frame.eggFloating;
          outcome = eggFloating ? 'hit' : 'idle';
          focusNorm = frame.focusNorm;
          if (frame.justFloated) {
            particlesRef.current.spawnStarBurst(w * 0.5, frame.waterTopY + 10);
            particlesRef.current.spawnPaperConfetti(w, h);
            emitEvt('egg-float');
          }
        } else {
          const frame = drawOptics(ctx, w, h, curParams, timeSec, showVectors);
          hitboxesRef.current = frame.hitboxes;
          equationText = frame.equationText;
          rainbowVisible = frame.rainbowVisible;
          outcome = frame.targetHit ? 'hit' : 'idle';
          focusNorm = frame.focusNorm;
          if (rainbowVisible && now - lastShimmerRef.current > 240) {
            lastShimmerRef.current = now;
            particlesRef.current.spawnPrismShimmer(frame.rainbowTip.x, frame.rainbowTip.y);
          }
          if (frame.targetHit && !opticsHitOnceRef.current) {
            opticsHitOnceRef.current = true;
            particlesRef.current.spawnStarBurst(w * 0.88, h * 0.48);
            particlesRef.current.spawnPaperConfetti(w, h);
            emitEvt('optics-hit');
          } else if (!frame.targetHit) {
            opticsHitOnceRef.current = false;
          }
        }

        particlesRef.current.update(dt);
        particlesRef.current.draw(ctx);

        if (now - lastSnapRef.current > 90) {
          lastSnapRef.current = now;
          emitSnap({ equationText, rainbowVisible, eggFloating, rhoWater, outcome, focusNorm });
        }

        raf = window.requestAnimationFrame(loop);
      };

      raf = window.requestAnimationFrame(loop);
      return () => {
        window.cancelAnimationFrame(raf);
        ro.disconnect();
      };
    }, []);

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      for (const hb of hitboxesRef.current) {
        if (Math.hypot(px - hb.x, py - hb.y) <= hb.r) {
          onObjectTap(hb.id);
          return;
        }
      }
      // Gentle wave tap anywhere in water tank
      if (sample.engine === 'buoyancy') {
        triggerWaveImpulse(buoyRef.current, Math.max(0.15, Math.min(0.85, px / rect.width)), 12);
        onObjectTap('water');
      }
    };

    return (
      <div ref={wrapRef} className="relative w-full h-full overflow-hidden">
        {/* Hold-to-Compare original paper X-Ray layer */}
        <div
          className="absolute inset-0 flex items-center justify-center transition-opacity duration-200 pointer-events-none"
          style={{
            opacity: compareActive ? 0.96 : 0,
            zIndex: compareActive ? 15 : 0,
          }}
        >
          <img
            src={compareImage}
            alt="Original paper sketch"
            className="w-full h-full object-contain p-4 rounded-3xl"
            style={{ filter: 'drop-shadow(0 18px 40px rgba(17,19,26,0.22))' }}
          />
        </div>

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          className="relative z-10 w-full h-full block cursor-pointer touch-manipulation"
          style={{
            opacity: compareActive ? 0.14 : 1,
            transition: 'opacity 200ms ease',
          }}
        />
      </div>
    );
  },
);
SimulationCanvas.displayName = 'SimulationCanvas';
