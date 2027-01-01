import { LabParams } from '../types/simulation';
import { Hitbox } from './mechanicsRenderer';

const WAVE_N = 28;

export interface BuoyancyState {
  eggY: number;      // 0 = bottom, 1 = floating top
  eggVy: number;
  woodY: number;
  woodVy: number;
  waves: number[];
  waveVel: number[];
  floatedOnce: boolean;
}

export function createBuoyancyState(): BuoyancyState {
  return {
    eggY: 0.02,
    eggVy: 0,
    woodY: 0.72,
    woodVy: 0,
    waves: Array(WAVE_N).fill(0),
    waveVel: Array(WAVE_N).fill(0),
    floatedOnce: false,
  };
}

export function triggerWaveImpulse(state: BuoyancyState, normX = 0.5, strength = 14) {
  const idx = Math.max(2, Math.min(WAVE_N - 3, Math.floor(normX * WAVE_N)));
  state.waveVel[idx] -= strength;
  state.waveVel[idx - 1] -= strength * 0.55;
  state.waveVel[idx + 1] -= strength * 0.55;
}

export interface BuoyancyFrame {
  focusNorm: { x: number; y: number };
  hitboxes: Hitbox[];
  rhoWater: number;
  eggFloating: boolean;
  justFloated: boolean;
  waterTopY: number;
  tankCenterX: number;
  equationText: string;
}

export function stepAndDrawBuoyancy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: LabParams,
  state: BuoyancyState,
  dt: number,
  timeSec: number,
): BuoyancyFrame {
  ctx.clearRect(0, 0, w, h);

  const tankW = Math.min(w * 0.62, 390);
  const tankH = Math.min(h * 0.54, 305);
  const tx = (w - tankW) * 0.5;
  const ty = h * 0.24;
  const waterTopBase = ty + tankH * 0.28;
  const tankBottom = ty + tankH;
  const rhoWater = 1.0 + params.salinity;

  // Step 1D spring-wave surface (lightweight, silky ripples!)
  const k = 140;
  const damp = 3.2;
  const spread = 0.14;
  for (let i = 1; i < WAVE_N - 1; i += 1) {
    const idleDrive = Math.sin(timeSec * 2.1 + i * 0.45) * 0.9;
    const force = -k * state.waves[i] - damp * state.waveVel[i] + idleDrive;
    state.waveVel[i] += force * dt;
  }
  for (let i = 1; i < WAVE_N - 1; i += 1) {
    state.waves[i] += state.waveVel[i] * dt;
    const avg = (state.waves[i - 1] + state.waves[i + 1]) * 0.5;
    state.waveVel[i] += (avg - state.waves[i]) * spread * 120 * dt;
  }

  // Exact Archimedes buoyancy dynamics for Egg (rho = 1.06 g/cm^3)
  const rhoEgg = 1.06;
  const targetEggY =
    rhoWater > rhoEgg
      ? Math.min(0.92, 0.58 + (rhoWater - rhoEgg) * 2.2)
      : rhoWater >= 1.045
        ? 0.42
        : 0.0;
  const diffE = targetEggY - state.eggY;
  state.eggVy += (diffE * 14 - state.eggVy * 4.2) * dt;
  state.eggY = Math.max(0, Math.min(0.96, state.eggY + state.eggVy * dt));

  const eggFloating = rhoWater > rhoEgg;
  let justFloated = false;
  if (eggFloating && !state.floatedOnce && state.eggY > 0.55) {
    state.floatedOnce = true;
    justFloated = true;
  }
  if (!eggFloating) state.floatedOnce = false;

  // Beechwood / density block dynamics
  const targetWoodY = params.objectDensity >= rhoWater ? 0.0 : Math.min(0.95, 1.0 - (params.objectDensity / rhoWater) * 0.62);
  state.woodVy += ((targetWoodY - state.woodY) * 14 - state.woodVy * 4.4) * dt;
  state.woodY = Math.max(0, Math.min(0.98, state.woodY + state.woodVy * dt));

  // Soft studio floor shadow
  ctx.save();
  ctx.fillStyle = 'rgba(20, 62, 92, 0.12)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, tankBottom + 10, tankW * 0.52, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back glass rim
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.strokeStyle = 'rgba(130, 185, 215, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(tx, ty, tankW, tankH, 22);
  ctx.fill();
  ctx.stroke();

  // Clip water inside tank
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(tx + 5, ty + 5, tankW - 10, tankH - 10, 18);
  ctx.clip();

  // Refractive Aqua Water Body (gently deepens tint as salt rises!)
  const saltTint = Math.min(1, params.salinity / 0.22);
  const wGrad = ctx.createLinearGradient(0, waterTopBase - 10, 0, tankBottom);
  wGrad.addColorStop(0, `rgba(${Math.round(135 - saltTint * 15)}, ${Math.round(220 + saltTint * 10)}, 245, 0.72)`);
  wGrad.addColorStop(0.65, `rgba(68, 184, 218, ${0.68 + saltTint * 0.12})`);
  wGrad.addColorStop(1, `rgba(38, 148, 184, 0.80)`);
  ctx.fillStyle = wGrad;
  ctx.beginPath();
  ctx.moveTo(tx, tankBottom + 4);
  for (let i = 0; i < WAVE_N; i += 1) {
    const px = tx + (tankW * i) / (WAVE_N - 1);
    const py = waterTopBase + state.waves[i] * 1.4;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(tx + tankW, tankBottom + 4);
  ctx.closePath();
  ctx.fill();

  // Dancing Caustic Light Ribbons on Tank Floor
  ctx.save();
  for (let i = 0; i < 4; i += 1) {
    const cx = tx + tankW * (0.2 + i * 0.2) + Math.sin(timeSec * 1.8 + i * 1.7) * 18;
    const cg = ctx.createRadialGradient(cx, tankBottom - 10, 4, cx, tankBottom - 10, 46);
    cg.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(cx, tankBottom - 12, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle floating salt sparkles dissolved in water
  if (params.salinity > 0.01) {
    const count = Math.min(26, Math.round(params.salinity * 130));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let i = 0; i < count; i += 1) {
      const sx = tx + 20 + ((i * 73.1 + Math.sin(timeSec + i) * 12) % (tankW - 40));
      const sy = waterTopBase + 16 + ((i * 39.7 + timeSec * 8) % (tankBottom - waterTopBase - 26));
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8 + (i % 2) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let focusX = w * 0.5;
  let focusY = waterTopBase + 60;
  const hitboxes: Hitbox[] = [];

  if (params.waterObjMode === 'egg-salt') {
    // Smooth Matte Warm Cream-Terracotta 3D Egg!
    const bob = eggFloating ? Math.sin(timeSec * 2.8) * 3.8 : 0;
    const ex = w * 0.5;
    const minY = tankBottom - 44;
    const maxY = waterTopBase + 18;
    const ey = minY + (maxY - minY) * state.eggY + bob;
    const rot = eggFloating ? Math.sin(timeSec * 1.9) * 0.14 : -0.18;

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(rot);
    // Floor shadow when near bottom
    if (state.eggY < 0.25) {
      ctx.fillStyle = 'rgba(18, 60, 82, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 32, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const eg = ctx.createRadialGradient(-10, -14, 5, 0, 0, 38);
    eg.addColorStop(0, '#FFF8EE');
    eg.addColorStop(0.55, '#E9C6A8');
    eg.addColorStop(1, '#C98A68');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 33, 0, 0, Math.PI * 2);
    ctx.fill();
    // Soft rim sheen
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.beginPath();
    ctx.ellipse(-9, -13, 6.5, 11, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    focusX = ex;
    focusY = ey;
    hitboxes.push({ id: 'egg', x: ex, y: ey, r: 48 });
  } else {
    // Blocks demo: floating beechwood cube + dense coral stone sphere
    const cubeX = tx + tankW * 0.34;
    const cubeMinY = tankBottom - 40;
    const cubeMaxY = waterTopBase + 4;
    const cubeY = cubeMinY + (cubeMaxY - cubeMinY) * state.woodY + Math.sin(timeSec * 2.4) * (params.objectDensity < rhoWater ? 3 : 0);

    ctx.save();
    ctx.translate(cubeX, cubeY);
    ctx.rotate(Math.sin(timeSec * 1.6) * (params.objectDensity < rhoWater ? 0.08 : 0));
    const wg = ctx.createLinearGradient(-28, -28, 28, 28);
    wg.addColorStop(0, '#F3DAB4');
    wg.addColorStop(1, '#C59A68');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(-29, -29, 58, 58, 12);
    ctx.fill();
    ctx.restore();

    const stoneX = tx + tankW * 0.70;
    const stoneY = tankBottom - 36;
    const sg = ctx.createRadialGradient(stoneX - 10, stoneY - 10, 4, stoneX, stoneY, 32);
    sg.addColorStop(0, '#F4AC96');
    sg.addColorStop(1, '#BD644A');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(stoneX, stoneY, 30, 0, Math.PI * 2);
    ctx.fill();

    focusX = cubeX;
    focusY = cubeY;
    hitboxes.push({ id: 'wood', x: cubeX, y: cubeY, r: 48 });
  }

  // Shimmering water surface crest highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (let i = 0; i < WAVE_N; i += 1) {
    const px = tx + (tankW * i) / (WAVE_N - 1);
    const py = waterTopBase + state.waves[i] * 1.4;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  ctx.restore(); // end tank clip

  // Thick refractive front glass walls & glossy reflection streaks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(tx + 2, ty + 2, tankW - 4, tankH - 4, 21);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(110, 175, 208, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(tx, ty, tankW, tankH, 22);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.beginPath();
  ctx.roundRect(tx + 14, ty + 18, 8, tankH - 36, 4);
  ctx.fill();
  ctx.restore();

  hitboxes.push({ id: 'water', x: w * 0.5, y: waterTopBase + 40, r: 72 });

  const eq =
    params.waterObjMode === 'egg-salt'
      ? `ρ_air = ${rhoWater.toFixed(2)} g/cm³ · ρ_telur = 1.06 g/cm³`
      : `ρ_benda = ${params.objectDensity.toFixed(2)} g/cm³ · ρ_air = ${rhoWater.toFixed(2)} g/cm³`;

  return {
    focusNorm: { x: (focusX / w) * 2 - 1, y: (focusY / h) * 2 - 1 },
    hitboxes,
    rhoWater,
    eggFloating,
    justFloated,
    waterTopY: waterTopBase,
    tankCenterX: w * 0.5,
    equationText: eq,
  };
}
