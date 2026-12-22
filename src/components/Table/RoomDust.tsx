import { useEffect, useRef } from 'react';
import type { RoomMood } from './useLightDirector';

/** Egy porszem a fénykúpban — lassú sodródás, halvány pislákolás. */
export interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  twinkle: number;
}

/** A por látványossága hangulatonként: felfedésnél gyújt fel a spot. */
export const DUST_OPACITY: Record<RoomMood, number> = {
  idle: 0.32,
  dealing: 0.5,
  reveal: 0.85,
};

/** Determinisztikus por-mezo (mulberry32) — tesztelhető, futásonként azonos. */
export function createDust(count: number, width: number, height: number, seed = 7): DustParticle[] {
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: random() * width,
    y: random() * height,
    vx: 3 + random() * 9,
    vy: -1.5 + random() * 3,
    r: 0.6 + random() * 1.5,
    alpha: 0.25 + random() * 0.5,
    twinkle: random() * Math.PI * 2,
  }));
}

/** Egy porszem léptetése dt (s) alatt; a mező szélein körbejár (wrap). */
export function stepDust(p: DustParticle, dt: number, width: number, height: number): void {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.twinkle += dt * 2.4;
  if (width > 0) {
    if (p.x > width + 4) p.x = -4;
    if (p.x < -4) p.x = width + 4;
  }
  if (height > 0) {
    if (p.y > height + 4) p.y = -4;
    if (p.y < -4) p.y = height + 4;
  }
}

interface RoomDustProps {
  mood: RoomMood;
  reducedMotion?: boolean;
}

/** A fény kárpitja nem lehet üres levegő (01): a kúpban száll a por. */
const DUST_COUNT = 26;
const DPR_CAP = 1.5;

/**
 * Porszemek a fénykúpban: canvas-réteg a terem és a kártyák között. A
 * látványosság a fény-rendező hangulatát követi — feszült felfedésnél a
 * felgyúlt spotban két és félszeresére él a por. Reduced-motionnál nem
 * renderelődik; DPR-cappen GPU-barát marad.
 */
export function RoomDust({ mood, reducedMotion = false }: RoomDustProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const moodRef = useRef<RoomMood>(mood);

  // A rajzoló ciklus a refen keresztül olvassa a hangulatot — render közben
  // refet írni tilos, ezért effektben tükrözzük.
  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let particles: DustParticle[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createDust(DUST_COUNT, width, height);
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = performance.now();
    let opacity = DUST_OPACITY.idle;

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      // A hangulatot lágyan követjük — nincs ugrás fényváltáskor.
      opacity += (DUST_OPACITY[moodRef.current] - opacity) * Math.min(dt * 1.8, 1);

      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        stepDust(p, dt, width, height);
        const shimmer = 0.7 + 0.3 * Math.sin(p.twinkle);
        ctx.globalAlpha = Math.min(p.alpha * shimmer * opacity, 1);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 240, 210, 1)';
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = window.requestAnimationFrame(frame);
    };
    raf = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;
  return <canvas ref={canvasRef} className="room-dust" aria-hidden="true" />;
}
