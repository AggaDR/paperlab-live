// Pooled lightweight Canvas 2D particle system (MAX_PARTICLES = 40)
// Supports all 4 Blueprint V3 visual FX: Salt splash, prism shimmer, star burst, paper confetti.

export type ParticleKind = 'drop' | 'salt' | 'shimmer' | 'star' | 'confetti';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  gravity: number;
  kind: ParticleKind;
}

const MAX_PARTICLES = 40;

export class ParticlePool {
  items: Particle[] = [];

  private push(p: Particle) {
    if (this.items.length >= MAX_PARTICLES) {
      this.items.shift();
    }
    this.items.push(p);
  }

  spawnSaltSplash(x: number, y: number) {
    for (let i = 0; i < 10; i += 1) {
      const isSalt = i % 2 === 0;
      const spread = (Math.random() - 0.5) * (isSalt ? 70 : 120);
      this.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y + (isSalt ? -18 : 0),
        vx: spread,
        vy: isSalt ? 75 + Math.random() * 55 : -(80 + Math.random() * 75),
        life: 0,
        maxLife: isSalt ? 1.15 : 0.72,
        size: isSalt ? 2.6 + Math.random() * 2.1 : 3.2 + Math.random() * 2.6,
        color: isSalt ? '#FFFFFF' : '#58C4F6',
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 4,
        gravity: isSalt ? 35 : 260,
        kind: isSalt ? 'salt' : 'drop',
      });
    }
  }

  spawnPrismShimmer(x: number, y: number) {
    const hues = ['#FF7A7A', '#FFB86C', '#FFE66D', '#6EE7B7', '#60A5FA', '#A78BFA'];
    for (let i = 0; i < 4; i += 1) {
      this.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 28,
        vx: 16 + Math.random() * 26,
        vy: (Math.random() - 0.5) * 20,
        life: 0,
        maxLife: 0.9,
        size: 3.5 + Math.random() * 2.8,
        color: hues[Math.floor(Math.random() * hues.length)],
        rotation: Math.random() * Math.PI,
        vRot: 2,
        gravity: -4,
        kind: 'shimmer',
      });
    }
  }

  spawnStarBurst(x: number, y: number) {
    const colors = ['#FBBF24', '#F59E0B', '#FF8266', '#FFF3B0'];
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.25;
      const spd = 75 + Math.random() * 85;
      this.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        life: 0,
        maxLife: 0.95,
        size: 5 + Math.random() * 3.5,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 8,
        gravity: 160,
        kind: 'star',
      });
    }
  }

  spawnPaperConfetti(w: number, h: number) {
    const colors = ['#FFB82E', '#FF8266', '#58C4F6', '#34D399', '#C4B5FD'];
    for (let i = 0; i < 18; i += 1) {
      this.push({
        x: w * 0.2 + Math.random() * w * 0.6,
        y: h * 0.14 + Math.random() * h * 0.18,
        vx: (Math.random() - 0.5) * 140,
        vy: -(70 + Math.random() * 110),
        life: 0,
        maxLife: 1.85,
        size: 6 + Math.random() * 4,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 9,
        gravity: 165,
        kind: 'confetti',
      });
    }
  }

  update(dt: number) {
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      const p = this.items[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.items.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    for (const p of this.items) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.kind === 'drop') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'salt') {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else if (p.kind === 'confetti') {
        ctx.fillRect(-p.size * 0.6, -p.size * 0.32, p.size * 1.2, p.size * 0.64);
      } else {
        // 4-point star shimmer / star burst
        const r = p.size;
        ctx.beginPath();
        for (let k = 0; k < 8; k += 1) {
          const rad = k % 2 === 0 ? r : r * 0.38;
          const ang = (k * Math.PI) / 4;
          const sx = Math.cos(ang) * rad;
          const sy = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  clear() {
    this.items = [];
  }
}
