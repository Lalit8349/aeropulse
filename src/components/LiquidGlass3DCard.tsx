import { useEffect, useRef, type ReactNode } from 'react';
import type { WeatherConditionIcon } from '../data/weatherData';

interface LiquidGlass3DCardProps {
  children: ReactNode;
  icon?: WeatherConditionIcon;
  droplets?: boolean;
  tiltRef?: React.MutableRefObject<{ x: number; y: number }>;
  className?: string;
  contentClassName?: string;
}

/**
 * Water droplet layout faithfully mirroring the attached crystal squircle reference:
 * scattered glossy droplets hugging the outer curved edges while keeping the center clean.
 */
const DROPLETS: {
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  w: number;
  h: number;
  z: number;
  opacity: number;
}[] = [
  // Top-left cluster
  { top: '10.5%', left: '13%', w: 17, h: 16, z: 22, opacity: 0.9 },
  { top: '21.5%', left: '7.5%', w: 11, h: 11, z: 18, opacity: 0.8 },
  { top: '24.5%', left: '11%', w: 6, h: 6, z: 16, opacity: 0.65 },
  { top: '42%', left: '8%', w: 6, h: 6, z: 16, opacity: 0.65 },
  { top: '61%', left: '9.5%', w: 9, h: 9, z: 18, opacity: 0.78 },
  { bottom: '18%', left: '12%', w: 6, h: 6, z: 16, opacity: 0.6 },
  // Top edge drop
  { top: '6%', left: '68%', w: 12, h: 11, z: 20, opacity: 0.84 },
  // Right edge cluster including signature larger crystal droplet
  { top: '18%', right: '8.5%', w: 14, h: 14, z: 22, opacity: 0.88 },
  { top: '27%', right: '6.5%', w: 7, h: 7, z: 16, opacity: 0.72 },
  { top: '57%', right: '5.5%', w: 22, h: 25, z: 26, opacity: 0.94 },
  { top: '76%', right: '7%', w: 12, h: 12, z: 20, opacity: 0.82 },
  { top: '72%', right: '11.5%', w: 6, h: 6, z: 16, opacity: 0.65 },
];

/**
 * Interactive 3D beveled crystal squircle liquid glass box matching the user's
 * reference design: thick double-rimmed aqua glass curvature, smooth rAF-damped
 * 3D perspective tilt, top-right specular glare, rear glass slab edge, and
 * parallax glossy water droplets.
 */
export function LiquidGlass3DCard({
  children,
  icon = 'partly-cloudy',
  droplets = true,
  tiltRef,
  className = '',
  contentClassName = '',
}: LiquidGlass3DCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef({ x: 0, y: 0, hover: 0 });
  const currentRef = useRef({ x: 0, y: 0, hover: 0 });

  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const k = 1 - Math.exp(-7.5 * dt);

      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * k;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * k;
      currentRef.current.hover += (targetRef.current.hover - currentRef.current.hover) * k;

      const cx = currentRef.current.x;
      const cy = currentRef.current.y;
      const hv = currentRef.current.hover;

      if (tiltRef) {
        tiltRef.current.x = cx;
        tiltRef.current.y = cy;
      }

      if (cardRef.current) {
        const rotY = cx * 6.0;
        const rotX = -cy * 5.2;
        const lift = hv * 5;
        cardRef.current.style.transform = `perspective(1200px) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) translateZ(${lift.toFixed(2)}px)`;
      }

      if (glareRef.current) {
        const gx = 72 + cx * 24;
        const gy = 18 + cy * 24;
        glareRef.current.style.background = `radial-gradient(56% 48% at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(255, 255, 255, ${(0.18 + hv * 0.16).toFixed(3)}) 0%, rgba(210, 240, 255, ${(0.07 + hv * 0.05).toFixed(3)}) 38%, transparent 72%)`;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [tiltRef]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    targetRef.current.x = Math.max(-1, Math.min(1, nx));
    targetRef.current.y = Math.max(-1, Math.min(1, ny));
    targetRef.current.hover = 1;
  }

  function handlePointerLeave() {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
    targetRef.current.hover = 0;
  }

  const tintClass =
    icon === 'clear-night'
      ? 'liquid-slab-night'
      : icon === 'rainy'
      ? 'liquid-slab-rain'
      : icon === 'sunny'
      ? 'liquid-slab-sunny'
      : '';

  const radiusStyle = { borderRadius: 'clamp(54px, 12vw, 76px)' };

  return (
    <div
      className={`relative [perspective:1200px] ${className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div
        ref={cardRef}
        style={radiusStyle}
        className={`relative w-full liquid-slab-3d ${tintClass} transition-shadow duration-300 [transform-style:preserve-3d]`}
      >
        {/* Thick 3D rear slab bevel rim giving genuine crystal thickness */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[1px] liquid-slab-back-edge"
          style={{
            ...radiusStyle,
            transform: 'translateZ(-16px) translate(-4px, 10px)',
          }}
        />

        {/* Moving pointer-reactive specular optical glare */}
        <div
          ref={glareRef}
          aria-hidden="true"
          style={radiusStyle}
          className="pointer-events-none absolute inset-0 overflow-hidden z-[1]"
        />

        {/* Realistic 3D glass water droplets floating at parallax Z depths */}
        {droplets &&
          DROPLETS.map((d, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className="glass-droplet z-[2]"
              style={{
                top: d.top,
                bottom: d.bottom,
                left: d.left,
                right: d.right,
                width: `${d.w}px`,
                height: `${d.h}px`,
                opacity: d.opacity,
                transform: `translateZ(${d.z}px)`,
              }}
            />
          ))}

        {/* Main crisp foreground content lifted cleanly above droplets in 3D space */}
        <div
          className={`relative z-20 w-full ${contentClassName}`}
          style={{ transform: 'translateZ(30px)' }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
