import { LabParams, MechanicsVariant } from '../types/simulation';

export interface MechanicsState {
  t: number;
  ballX: number;
  ballY: number;
  pulleyOffset: number; // -1..1
  pulleyVel: number;
  outcome: 'idle' | 'running' | 'hit' | 'miss';
  hitX: number;
  hitY: number;
  seesawTilt: number;
}

export function createMechanicsState(): MechanicsState {
  return {
    t: 0,
    ballX: 0,
    ballY: 0,
    pulleyOffset: 0,
    pulleyVel: 0,
    outcome: 'idle',
    hitX: 0,
    hitY: 0,
    seesawTilt: -0.16,
  };
}

export interface Hitbox {
  id: string;
  x: number;
  y: number;
  r: number;
}

export interface MechanicsFrame {
  focusNorm: { x: number; y: number };
  hitboxes: Hitbox[];
  equationText: string;
  outcome: 'idle' | 'running' | 'hit' | 'miss';
  justFinished?: 'hit' | 'miss';
  starPos: { x: number; y: number };
}

function drawGoldenStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, pulse: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  // Soft warm glow
  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.9);
  glow.addColorStop(0, 'rgba(255, 210, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 210, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, '#FFF1A6');
  grad.addColorStop(0.5, '#FBBF24');
  grad.addColorStop(1, '#D97706');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(ang) * rad;
    const y = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSoftMarble(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 34, 52, 0.16)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.92, r * 0.78, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.35, r * 0.15, x, y, r);
  g.addColorStop(0, '#93D5FF');
  g.addColorStop(0.45, '#2B8FF6');
  g.addColorStop(1, '#154B9E');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.33, y - r * 0.34, r * 0.28, r * 0.17, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function stepAndDrawMechanics(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: MechanicsVariant,
  params: LabParams,
  state: MechanicsState,
  running: boolean,
  dt: number,
  timeSec: number,
  showVectors: boolean,
): MechanicsFrame {
  ctx.clearRect(0, 0, w, h);

  // Subtle receding studio floor grid plane (V3 soft sketchbook mood)
  const floorY = h * 0.76;
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 145, 138, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const gy = floorY + (i * (h - floorY)) / 4.2;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }
  const cols = Math.max(8, Math.floor(w / 68));
  for (let c = 0; c <= cols; c += 1) {
    const bx = (w * c) / cols;
    const tx = w * 0.5 + (bx - w * 0.5) * 0.62;
    ctx.beginPath();
    ctx.moveTo(tx, floorY - 6);
    ctx.lineTo(bx, h);
    ctx.stroke();
  }
  ctx.restore();

  const pulse = 1 + Math.sin(timeSec * 3.1) * 0.06;
  let justFinished: 'hit' | 'miss' | undefined;

  // ===================== VARIANT 1: RAMP & SEESAW =====================
  if (variant === 'ramp-seesaw') {
    const rampX0 = w * 0.14;
    const rampW = Math.min(w * 0.30, 270);
    const angleRad = (params.rampAngle * Math.PI) / 180;
    const rampH = Math.min(h * 0.36, Math.tan(angleRad) * rampW * 0.92 + 18);
    const launchX = rampX0 + rampW * 0.96;
    const launchY = floorY - rampH * 0.16;

    const pivotX = w * 0.73;
    const seesawLen = Math.min(w * 0.30, 250);
    const targetX = pivotX + seesawLen * 0.38;
    const targetY = floorY - 68;

    // Real kinematics parabola from ramp launch speed scaled by angle
    const vLaunch = (0.48 + (params.rampAngle - 15) * 0.022) * Math.min(w, 920) * 0.85;
    const gSim = Math.min(h, 580) * 1.15;
    const vx = vLaunch * Math.cos(Math.PI * 0.24);
    const vy0 = -vLaunch * Math.sin(Math.PI * 0.28);

    const guessV = (0.48 + (params.guessAngle - 15) * 0.022) * Math.min(w, 920) * 0.85;
    const gvx = guessV * Math.cos(Math.PI * 0.22);
    const gvy0 = -guessV * Math.sin(Math.PI * 0.26);

    // Draw "Your Guess" blue dashed arc
    ctx.save();
    ctx.strokeStyle = 'rgba(30, 120, 255, 0.56)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 32; i += 1) {
      const tt = i * 0.042;
      const px = launchX + gvx * tt;
      const py = launchY - 20 + gvy0 * tt + 0.5 * gSim * tt * tt;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      if (py > floorY) break;
    }
    ctx.stroke();
    ctx.restore();

    // Draw warm coral-gold real predicted arc
    ctx.save();
    const arcGrad = ctx.createLinearGradient(launchX, launchY - 120, targetX, targetY);
    arcGrad.addColorStop(0, 'rgba(255, 184, 46, 0.72)');
    arcGrad.addColorStop(0.55, 'rgba(255, 120, 60, 0.78)');
    arcGrad.addColorStop(1, 'rgba(255, 90, 54, 0.35)');
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const tt = i * 0.038;
      const px = launchX + vx * tt;
      const py = launchY - 20 + vy0 * tt + 0.5 * gSim * tt * tt;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      if (py > floorY + 12) break;
    }
    ctx.stroke();
    ctx.restore();

    // Soft-3D Maple Wood Inclined Ramp
    ctx.save();
    ctx.fillStyle = 'rgba(40, 32, 22, 0.14)';
    ctx.beginPath();
    ctx.ellipse(rampX0 + rampW * 0.52, floorY + 4, rampW * 0.52, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const woodGrad = ctx.createLinearGradient(rampX0, floorY - rampH, rampX0 + rampW, floorY);
    woodGrad.addColorStop(0, '#F0D7B4');
    woodGrad.addColorStop(0.65, '#DEC096');
    woodGrad.addColorStop(1, '#C59F70');
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = '#B89161';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rampX0, floorY);
    ctx.lineTo(rampX0, floorY - rampH);
    ctx.quadraticCurveTo(rampX0 + rampW * 0.45, floorY - rampH * 0.25, rampX0 + rampW, floorY - rampH * 0.14);
    ctx.lineTo(rampX0 + rampW, floorY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle ramp top highlight rim
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rampX0 + 2, floorY - rampH + 2);
    ctx.quadraticCurveTo(rampX0 + rampW * 0.45, floorY - rampH * 0.25, rampX0 + rampW - 2, floorY - rampH * 0.14);
    ctx.stroke();
    ctx.restore();

    // Matte Coral Seesaw & Slate Fulcrum
    ctx.save();
    ctx.fillStyle = 'rgba(30, 36, 48, 0.14)';
    ctx.beginPath();
    ctx.ellipse(pivotX, floorY + 4, 48, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const slate = ctx.createLinearGradient(pivotX - 24, floorY - 46, pivotX + 24, floorY);
    slate.addColorStop(0, '#5A6579');
    slate.addColorStop(1, '#2D3545');
    ctx.fillStyle = slate;
    ctx.beginPath();
    ctx.moveTo(pivotX - 24, floorY);
    ctx.quadraticCurveTo(pivotX, floorY - 52, pivotX + 24, floorY);
    ctx.closePath();
    ctx.fill();

    // Smoothly tilt seesaw when hit
    const wantTilt = state.outcome === 'hit' ? 0.18 : -0.16;
    state.seesawTilt += (wantTilt - state.seesawTilt) * Math.min(1, dt * 6);
    ctx.translate(pivotX, floorY - 38);
    ctx.rotate(state.seesawTilt);
    const plank = ctx.createLinearGradient(0, -10, 0, 10);
    plank.addColorStop(0, '#FF9E84');
    plank.addColorStop(1, '#E0684C');
    ctx.fillStyle = plank;
    ctx.beginPath();
    ctx.roundRect(-seesawLen / 2, -8, seesawLen, 16, 8);
    ctx.fill();
    ctx.restore();

    // Floating Golden Star Target
    drawGoldenStar(ctx, targetX, targetY, state.outcome === 'hit' ? 22 : 18, state.outcome === 'hit' ? pulse * 1.15 : pulse);

    // Ball motion update
    const marbleR = Math.max(13, Math.min(18, w * 0.024));
    let bx = rampX0 + 18;
    let by = floorY - rampH - marbleR * 0.25;

    if (running && state.outcome !== 'hit' && state.outcome !== 'miss') {
      state.outcome = 'running';
      state.t += dt * 1.05;
      const slideDur = 0.55;
      if (state.t <= slideDur) {
        const u = (state.t / slideDur) * (state.t / slideDur);
        bx = rampX0 + 16 + (launchX - (rampX0 + 16)) * u;
        by = (floorY - rampH - marbleR * 0.2) * (1 - u) + (launchY - 20) * u + Math.sin(u * Math.PI) * 18;
      } else {
        const ft = state.t - slideDur;
        bx = launchX + vx * ft;
        by = launchY - 20 + vy0 * ft + 0.5 * gSim * ft * ft;
        const dist = Math.hypot(bx - targetX, by - targetY);
        if (dist < 42) {
          state.outcome = 'hit';
          state.hitX = targetX;
          state.hitY = targetY;
          justFinished = 'hit';
        } else if (by >= floorY - marbleR || bx > w + 24) {
          state.outcome = 'miss';
          state.hitX = bx;
          state.hitY = Math.min(by, floorY - marbleR);
          justFinished = 'miss';
        }
      }
      state.ballX = bx;
      state.ballY = by;
    } else if (state.outcome === 'hit' || state.outcome === 'miss') {
      bx = state.hitX;
      by = state.hitY;
    }

    drawSoftMarble(ctx, bx, by, marbleR);

    // Force vectors in SMP/SMA mode
    if (showVectors) {
      ctx.save();
      ctx.strokeStyle = '#FF5A36';
      ctx.fillStyle = '#FF5A36';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + 36, by + Math.sin(angleRad) * 38);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx + 36, by + Math.sin(angleRad) * 38, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const aVal = (9.8 * Math.sin(angleRad)).toFixed(2);
    return {
      focusNorm: { x: (bx / w) * 2 - 1, y: (by / h) * 2 - 1 },
      hitboxes: [
        { id: 'ramp', x: rampX0 + rampW * 0.45, y: floorY - rampH * 0.48, r: Math.max(58, rampW * 0.42) },
        { id: 'seesaw', x: pivotX, y: floorY - 36, r: 58 },
      ],
      equationText: `a = g sin(${params.rampAngle}°) = ${aVal} m/s²`,
      outcome: state.outcome,
      justFinished,
      starPos: { x: targetX, y: targetY },
    };
  }

  // ===================== VARIANT 2: PARABOLA LAUNCHER =====================
  if (variant === 'parabola') {
    const startX = w * 0.16;
    const startY = floorY - 22;
    const targetX = w * 0.78;
    const targetY = floorY - 46;
    const rad = (params.launchAngle * Math.PI) / 180;
    const guessRad = (params.guessAngle * Math.PI) / 180;
    const scale = Math.min(w * 0.62, 540) / 18.0; // 18m -> target distance

    // Blue dashed "Your Guess" curve
    ctx.save();
    ctx.strokeStyle = 'rgba(30, 120, 255, 0.56)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    for (let t = 0; t <= 2.6; t += 0.06) {
      const rx = 11.5 * Math.cos(guessRad) * t;
      const ry = 11.5 * Math.sin(guessRad) * t - 0.5 * 9.8 * t * t;
      const px = startX + rx * scale;
      const py = startY - ry * scale;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      if (ry < -0.5) break;
    }
    ctx.stroke();
    ctx.restore();

    // Real kinematic curve preview
    const rangeM = (params.launchSpeed * params.launchSpeed * Math.sin(2 * rad)) / 9.8;
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.78)';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    for (let t = 0; t <= 3.2; t += 0.05) {
      const rx = params.launchSpeed * Math.cos(rad) * t;
      const ry = params.launchSpeed * Math.sin(rad) * t - 0.5 * 9.8 * t * t;
      const px = startX + rx * scale;
      const py = startY - ry * scale;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      if (ry < -0.5) break;
    }
    ctx.stroke();
    ctx.restore();

    // Soft-3D Launcher Barrel
    ctx.save();
    ctx.translate(startX, startY);
    ctx.rotate(-rad);
    const barG = ctx.createLinearGradient(-16, -12, 34, 12);
    barG.addColorStop(0, '#F5EFE3');
    barG.addColorStop(1, '#C59A5A');
    ctx.fillStyle = barG;
    ctx.beginPath();
    ctx.roundRect(-14, -12, 46, 24, 10);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Target Star Hoop
    ctx.save();
    ctx.strokeStyle = '#FF5A36';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(targetX, targetY, 26, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawGoldenStar(ctx, targetX, targetY - 26, 17, pulse);
    ctx.restore();

    let bx = startX + Math.cos(rad) * 28;
    let by = startY - Math.sin(rad) * 28;
    if (running && state.outcome !== 'hit' && state.outcome !== 'miss') {
      state.outcome = 'running';
      state.t += dt * 1.1;
      const rx = params.launchSpeed * Math.cos(rad) * state.t;
      const ry = params.launchSpeed * Math.sin(rad) * state.t - 0.5 * 9.8 * state.t * state.t;
      bx = startX + rx * scale;
      by = startY - ry * scale;
      if (Math.hypot(bx - targetX, by - targetY) < 34 || (by >= startY && Math.abs(bx - targetX) < 36)) {
        state.outcome = 'hit';
        state.hitX = targetX;
        state.hitY = targetY;
        justFinished = 'hit';
      } else if (ry < 0 && state.t > 0.25) {
        state.outcome = 'miss';
        state.hitX = bx;
        state.hitY = startY;
        justFinished = 'miss';
      }
    } else if (state.outcome === 'hit' || state.outcome === 'miss') {
      bx = state.hitX;
      by = state.hitY;
    }

    drawSoftMarble(ctx, bx, by, 14);

    return {
      focusNorm: { x: (bx / w) * 2 - 1, y: (by / h) * 2 - 1 },
      hitboxes: [{ id: 'launcher', x: startX + 10, y: startY - 6, r: 58 }],
      equationText: `R = ${rangeM.toFixed(1)} m (Target 18.0 m)`,
      outcome: state.outcome,
      justFinished,
      starPos: { x: targetX, y: targetY - 22 },
    };
  }

  // ===================== VARIANT 3: ANALYTIC ATWOOD PULLEY =====================
  const cx = w * 0.5;
  const wheelY = h * 0.26;
  const wheelR = Math.min(44, w * 0.085);
  const ropeSpan = wheelR * 2.2;
  const leftX = cx - ropeSpan * 0.5;
  const rightX = cx + ropeSpan * 0.5;

  const m1 = params.leftMass;
  const m2 = params.rightMass;
  const accelNorm = (m1 - m2) / (m1 + m2); // dimensionless -1..1
  const netForce = (m1 - m2) * 9.8;

  if (running) {
    if (Math.abs(m1 - m2) < 0.01) {
      state.pulleyVel *= 0.88;
      state.pulleyOffset += state.pulleyVel * dt;
      state.outcome = 'hit';
      if (state.t === 0) {
        justFinished = 'hit';
        state.t = 1;
      }
    } else {
      state.outcome = 'running';
      state.pulleyVel += accelNorm * 1.45 * dt;
      state.pulleyOffset += state.pulleyVel * dt;
      if (state.pulleyOffset > 0.72) {
        state.pulleyOffset = 0.72;
        state.pulleyVel = -state.pulleyVel * 0.25;
        state.outcome = 'miss';
        justFinished = 'miss';
      } else if (state.pulleyOffset < -0.72) {
        state.pulleyOffset = -0.72;
        state.pulleyVel = -state.pulleyVel * 0.25;
        state.outcome = 'miss';
        justFinished = 'miss';
      }
    }
  }

  const baseDrop = h * 0.51;
  const maxSwing = h * 0.16;
  const leftY = baseDrop + state.pulleyOffset * maxSwing;
  const rightY = baseDrop - state.pulleyOffset * maxSwing;

  // Overhead support beam
  ctx.save();
  ctx.fillStyle = '#3B4457';
  ctx.beginPath();
  ctx.roundRect(cx - wheelR * 1.7, wheelY - wheelR - 18, wheelR * 3.4, 12, 6);
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, wheelY - wheelR - 10);
  ctx.lineTo(cx, wheelY);
  ctx.stroke();

  // Taut Braided Rope
  ctx.strokeStyle = '#8C6239';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(leftX, leftY - 22);
  ctx.lineTo(leftX, wheelY);
  ctx.arc(cx, wheelY, ropeSpan * 0.5, Math.PI, 0, false);
  ctx.lineTo(rightX, rightY - 22);
  ctx.stroke();

  // Brushed Aluminum Pulley Wheel
  ctx.save();
  ctx.translate(cx, wheelY);
  ctx.rotate(state.pulleyOffset * 2.4);
  const wg = ctx.createRadialGradient(-8, -8, 6, 0, 0, wheelR);
  wg.addColorStop(0, '#FFFFFF');
  wg.addColorStop(0.55, '#CBD5E1');
  wg.addColorStop(1, '#64748B');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-wheelR * 0.5, 0);
  ctx.lineTo(wheelR * 0.5, 0);
  ctx.stroke();
  ctx.restore();

  // Weighted Soft-3D Blocks
  const drawMass = (x: number, y: number, kg: number, tone: 'maple' | 'coral') => {
    const s = 44 + kg * 2.2;
    const g = ctx.createLinearGradient(x - s / 2, y - s / 2, x + s / 2, y + s / 2);
    if (tone === 'maple') {
      g.addColorStop(0, '#F5DCB8');
      g.addColorStop(1, '#CCA16E');
    } else {
      g.addColorStop(0, '#FFA38A');
      g.addColorStop(1, '#E06246');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x - s / 2, y - s / 2, s, s, 13);
    ctx.fill();
    ctx.fillStyle = '#11131A';
    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${kg} kg`, x, y);
  };

  drawMass(leftX, leftY, m1, 'maple');
  drawMass(rightX, rightY, m2, 'coral');

  if (Math.abs(m1 - m2) < 0.01) {
    drawGoldenStar(ctx, cx, wheelY + wheelR + 46, 17, pulse);
  }
  ctx.restore();

  return {
    focusNorm: { x: (cx / w) * 2 - 1, y: ((leftY + rightY) * 0.5 / h) * 2 - 1 },
    hitboxes: [
      { id: 'leftMass', x: leftX, y: leftY, r: 48 },
      { id: 'rightMass', x: rightX, y: rightY, r: 48 },
    ],
    equationText: `F_net = ${netForce.toFixed(1)} N · a = ${(accelNorm * 9.8).toFixed(2)} m/s²`,
    outcome: state.outcome,
    justFinished,
    starPos: { x: cx, y: wheelY + wheelR + 46 },
  };
}
