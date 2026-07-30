/** Konfetti portlashi — tashqi kutubxonasiz (offline), yengil canvas animatsiya.
 *  `burst` o'zgarganda (true bo'lganda) bir marta otiladi; reduced-motion hurmat qilinadi. */
import { useEffect, useRef } from 'react';

const COLORS = ['#17998c', '#f4c55e', '#e8823c', '#5fc3b8', '#de9a2e', '#fefdfb'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vr: number;
  shape: 'rect' | 'circle';
  life: number;
}

interface Props {
  /** true bo'lganda portlaydi (masalan, natija ekrani ochilganda) */
  burst: boolean;
  /** zarralar soni (default 140) */
  count?: number;
}

export function Confetti({ burst, count = 140 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!burst) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    // Ikki nuqtadan (chap-o'ng pastki burchaklar) yuqoriga otilish
    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      // Chapdan yuqori-o'ngga, o'ngdan yuqori-chapga otiladi
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.9 + (fromLeft ? 0.35 : -0.35);
      const speed = 9 + Math.random() * 8;
      particles.push({
        x: fromLeft ? w * 0.12 : w * 0.88,
        y: h * 0.92,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 5 + Math.random() * 6,
        color: COLORS[i % COLORS.length] as string,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        shape: Math.random() > 0.4 ? 'rect' : 'circle',
        life: 1,
      });
    }

    let frames = 0;
    const tick = () => {
      frames += 1;
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      for (const p of particles) {
        p.vy += 0.24; // gravitatsiya
        p.vx *= 0.992;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (frames > 70) p.life -= 0.02;
        if (p.life <= 0 || p.y > h + 20) continue;
        alive += 1;
        ctx.save();
        ctx.globalAlpha = Math.max(p.life, 0);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (alive > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [burst, count]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 30,
      }}
    />
  );
}
