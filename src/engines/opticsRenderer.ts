import { LabParams } from '../types/simulation';
import { Hitbox } from './mechanicsRenderer';

export interface OpticsFrame {
  focusNorm: { x: number; y: number };
  hitboxes: Hitbox[];
  rainbowVisible: boolean;
  rainbowTip: { x: number; y: number };
  targetHit: boolean;
  equationText: string;
}

const SPECTRUM = [
  '#FF5A5F',
  '#FF924C',
  '#FFD93D',
  '#4ADE80',
  '#38BDF8',
  '#6366F1',
  '#A855F7',
];

export function drawOptics(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: LabParams,
  timeSec: number,
  showVectors: boolean,
): OpticsFrame {
  ctx.clearRect(0, 0, w, h);

  const torchX = w * 0.14;
  const torchY = h * 0.62;
  const mirrorX = w * 0.39;
  const mirrorY = h * 0.42;
  const prismX = w * 0.62;
  const prismY = h * 0.52;
  const prismR = Math.min(62, w * 0.115);

  const prismRad = ((params.prismAngle - 30) * Math.PI) / 180;

  // Incident ray from torch -> mirror
  const inDx = mirrorX - torchX;
  const inDy = mirrorY - torchY;
  const inLen = Math.hypot(inDx, inDy) || 1;
  const ix = inDx / inLen;
  const iy = inDy / inLen;

  // Exact bisector normal between incoming (-i) and mirror->prism vector at default mirrorAngle=44
  const tpDx = prismX - mirrorX;
  const tpDy = prismY - mirrorY;
  const tpLen = Math.hypot(tpDx, tpDy) || 1;
  const tx = tpDx / tpLen;
  const ty = tpDy / tpLen;
  const bisX = -ix + tx;
  const bisY = -iy + ty;
  const bisAng = Math.atan2(bisY, bisX);
  const deltaRad = ((params.mirrorAngle - 44) * Math.PI) / 180;
  const normAng = bisAng + deltaRad;
  const nx = Math.cos(normAng);
  const ny = Math.sin(normAng);
  const dot = ix * nx + iy * ny;
  // Exact reflection law: r = i - 2(i·n)n (capped max bounces <= 8)
  const rx = ix - 2 * dot * nx;
  const ry = iy - 2 * dot * ny;

  // Ray-sphere approximation to check if reflected ray strikes the prism
  const toPx = prismX - mirrorX;
  const toPy = prismY - mirrorY;
  const proj = Math.max(0, toPx * rx + toPy * ry);
  const closestX = mirrorX + rx * proj;
  const closestY = mirrorY + ry * proj;
  const distToPrism = Math.hypot(closestX - prismX, closestY - prismY);
  const rainbowVisible = proj > 0 && distToPrism < prismR * 1.15;

  // Soft studio ambient glow beneath pieces
  const drawFloorShadow = (cx: number, cy: number, rxS: number) => {
    ctx.fillStyle = 'rgba(72, 54, 120, 0.11)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rxS, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawFloorShadow(torchX, torchY + 34, 34);
  drawFloorShadow(mirrorX, mirrorY + 54, 34);
  drawFloorShadow(prismX, prismY + prismR * 0.72, prismR * 0.9);

  // Soft warm-white incident beam (torch -> mirror)
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  const beamGlow = ctx.createLinearGradient(torchX, torchY, mirrorX, mirrorY);
  beamGlow.addColorStop(0, 'rgba(255, 249, 214, 0.95)');
  beamGlow.addColorStop(1, 'rgba(255, 241, 185, 0.85)');
  ctx.strokeStyle = 'rgba(255, 242, 185, 0.42)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(torchX + 26, torchY - 12);
  ctx.lineTo(mirrorX, mirrorY);
  ctx.stroke();

  ctx.strokeStyle = beamGlow;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(torchX + 26, torchY - 12);
  ctx.lineTo(mirrorX, mirrorY);
  ctx.stroke();

  // Reflected beam from mirror
  const beamEndX = rainbowVisible ? closestX : mirrorX + rx * w * 0.7;
  const beamEndY = rainbowVisible ? closestY : mirrorY + ry * w * 0.7;
  ctx.strokeStyle = 'rgba(255, 244, 196, 0.40)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(mirrorX, mirrorY);
  ctx.lineTo(beamEndX, beamEndY);
  ctx.stroke();
  ctx.strokeStyle = '#FFF9D9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mirrorX, mirrorY);
  ctx.lineTo(beamEndX, beamEndY);
  ctx.stroke();
  ctx.restore();

  // Optional Normal Ray + angle indicator (SMP/SMA or toggle)
  if (params.showNormal || showVectors) {
    ctx.save();
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.7)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(mirrorX - nx * 46, mirrorY - ny * 46);
    ctx.lineTo(mirrorX + nx * 62, mirrorY + ny * 62);
    ctx.stroke();
    ctx.restore();
  }

  // Silky 7-color Snell dispersed rainbow ribbon!
  let rainbowTip = { x: w * 0.9, y: prismY + 12 };
  let targetHit = false;
  const starTargetX = w * 0.88;
  const starTargetY = h * 0.48;

  if (rainbowVisible) {
    const baseAngle = Math.atan2(ry, rx) + prismRad * 0.42;
    const len = w * 0.46;
    ctx.save();
    SPECTRUM.forEach((col, i) => {
      const spread = (i - 3) * 0.048;
      const ang = baseAngle + spread;
      const ex = prismX + Math.cos(ang) * len;
      const ey = prismY + Math.sin(ang) * len;
      if (i === 3) {
        rainbowTip = { x: (prismX + ex) * 0.52, y: (prismY + ey) * 0.52 };
        const dLine =
          Math.abs((ey - prismY) * starTargetX - (ex - prismX) * starTargetY + ex * prismY - ey * prismX) /
          (Math.hypot(ey - prismY, ex - prismX) || 1);
        if (dLine < 44) targetHit = true;
      }

      const g = ctx.createLinearGradient(prismX, prismY, ex, ey);
      g.addColorStop(0, col + 'CC');
      g.addColorStop(0.75, col + '77');
      g.addColorStop(1, col + '00');
      ctx.strokeStyle = g;
      ctx.lineWidth = 10 + Math.sin(timeSec * 2.5 + i) * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(closestX, closestY);
      ctx.lineTo(prismX + prismR * 0.25, prismY + (i - 3) * 3.5);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Target Golden Star
  ctx.save();
  const pulse = 1 + Math.sin(timeSec * 3.2) * (targetHit ? 0.14 : 0.05);
  ctx.translate(starTargetX, starTargetY);
  ctx.scale(pulse, pulse);
  if (targetHit) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
    glow.addColorStop(0, 'rgba(255,214,80,0.65)');
    glow.addColorStop(1, 'rgba(255,214,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = targetHit ? '#FBBF24' : 'rgba(251, 191, 36, 0.55)';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 18 : 8.5;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Matte-Cream & Brushed-Brass Optical Torch
  ctx.save();
  ctx.fillStyle = '#B78A3E';
  ctx.fillRect(torchX - 6, torchY + 12, 12, 22);
  ctx.beginPath();
  ctx.ellipse(torchX, torchY + 34, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(torchX, torchY);
  ctx.rotate(Math.atan2(iy, ix));
  const tg = ctx.createLinearGradient(-32, -13, -32, 13);
  tg.addColorStop(0, '#FFFFFF');
  tg.addColorStop(1, '#E2DACB');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.roundRect(-28, -13, 52, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#C99E4E';
  ctx.fillRect(18, -14, 10, 28);
  ctx.fillStyle = '#FFF5BA';
  ctx.beginPath();
  ctx.ellipse(28, 0, 3.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Brushed-Aluminum Flat Crystal Mirror
  ctx.save();
  ctx.fillStyle = '#B78A3E';
  ctx.fillRect(mirrorX - 4, mirrorY + 26, 8, 28);
  ctx.beginPath();
  ctx.ellipse(mirrorX, mirrorY + 54, 18, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(mirrorX, mirrorY);
  ctx.rotate(Math.atan2(ny, nx) - Math.PI * 0.5);
  const mg = ctx.createLinearGradient(-36, -6, 36, 6);
  mg.addColorStop(0, '#E2E8F0');
  mg.addColorStop(0.5, '#FFFFFF');
  mg.addColorStop(1, '#94A3B8');
  ctx.fillStyle = mg;
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-40, -7, 80, 14, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Jewel-Like Clear Optical Glass Triangular Prism
  ctx.save();
  ctx.translate(prismX, prismY);
  ctx.fillStyle = '#B78A3E';
  ctx.beginPath();
  ctx.ellipse(0, prismR * 0.72, prismR * 0.58, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(prismRad);
  const pts = [0, 1, 2].map((k) => {
    const a = -Math.PI / 2 + (k * Math.PI * 2) / 3;
    return { x: Math.cos(a) * prismR, y: Math.sin(a) * prismR };
  });
  const pg = ctx.createLinearGradient(-prismR, -prismR, prismR, prismR);
  pg.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  pg.addColorStop(0.45, 'rgba(232, 240, 255, 0.36)');
  pg.addColorStop(1, 'rgba(218, 200, 255, 0.58)');
  ctx.fillStyle = pg;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(pts[1].x, pts[1].y);
  ctx.lineTo(pts[2].x, pts[2].y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Internal crystal bevel highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(0, 6);
  ctx.lineTo(pts[1].x, pts[1].y);
  ctx.moveTo(0, 6);
  ctx.lineTo(pts[2].x, pts[2].y);
  ctx.stroke();
  ctx.restore();

  const incidenceDeg = Math.round(Math.abs((Math.acos(Math.max(-1, Math.min(1, Math.abs(dot)))) * 180) / Math.PI));
  return {
    focusNorm: { x: (rainbowTip.x / w) * 2 - 1, y: (rainbowTip.y / h) * 2 - 1 },
    hitboxes: [
      { id: 'mirror', x: mirrorX, y: mirrorY, r: 52 },
      { id: 'prism', x: prismX, y: prismY, r: prismR + 12 },
    ],
    rainbowVisible,
    rainbowTip,
    targetHit,
    equationText: `θᵢ = θᵣ = ${incidenceDeg}° · n(λ) = 1.51 - 1.55`,
  };
}
