import { useEffect, useRef } from 'react';
import { ASSETS } from '../data/assets';
import type { WeatherConditionIcon } from '../data/weatherData';

interface LiveWeatherBackdropProps {
  icon: WeatherConditionIcon;
  condition: string;
  aqi: number;
}

export function LiveWeatherBackdrop({ icon, condition, aqi }: LiveWeatherBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isRain = icon === 'rainy' || /rain|drizzle|shower|storm|thunder/i.test(condition);
  const isNight = icon === 'clear-night' || /night/i.test(condition);
  const isSunny = icon === 'sunny' && !isNight;
  const isCloudy = icon === 'cloudy' || /fog|mist|overcast|haze/i.test(condition);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const setSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    setSize();
    window.addEventListener('resize', setSize);

    // Raindrops
    const rainDrops = Array.from({ length: 110 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 14 + Math.random() * 22,
      speed: 8 + Math.random() * 8,
      alpha: 0.14 + Math.random() * 0.24,
    }));

    // Stars (night sky)
    const stars = Array.from({ length: 95 }, () => ({
      x: Math.random() * width,
      y: Math.random() * (height * 0.72),
      r: 0.6 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.018,
    }));

    // Soft floating atmospheric motes / sunlit bokeh
    const motes = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 3.5,
      vx: 0.15 + Math.random() * 0.35,
      vy: -0.08 + Math.random() * 0.16,
      alpha: 0.1 + Math.random() * 0.22,
    }));

    // Soft drifting cloud wisps
    const wisps = Array.from({ length: 6 }, (_, i) => ({
      x: (i / 6) * width * 1.4 - width * 0.2,
      y: height * (0.12 + (i % 3) * 0.16),
      rx: 180 + Math.random() * 180,
      ry: 55 + Math.random() * 55,
      speed: 0.18 + Math.random() * 0.18,
      alpha: isCloudy ? 0.12 : 0.07,
    }));

    let t = 0;

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      t += 1;

      if (isNight) {
        for (const s of stars) {
          const twinkle = 0.45 + 0.55 * Math.sin(t * s.speed + s.phase);
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 250, 235, ${twinkle * 0.85})`;
          ctx.fill();
        }
      }

      if (isRain) {
        ctx.lineWidth = 1.1;
        ctx.lineCap = 'round';
        for (const d of rainDrops) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
          ctx.strokeStyle = `rgba(210, 228, 255, ${d.alpha})`;
          ctx.stroke();

          if (!prefersReduced) {
            d.y += d.speed;
            d.x -= d.speed * 0.22;
            if (d.y > height + 30 || d.x < -30) {
              d.y = -30 - Math.random() * 120;
              d.x = Math.random() * (width + 120);
            }
          }
        }
      }

      // Soft drifting mist / cloud wisps across sky
      if (isCloudy || icon === 'partly-cloudy' || isRain) {
        for (const w of wisps) {
          const grad = ctx.createRadialGradient(w.x, w.y, 10, w.x, w.y, w.rx);
          grad.addColorStop(0, `rgba(255, 244, 228, ${w.alpha})`);
          grad.addColorStop(1, 'rgba(255, 244, 228, 0)');
          ctx.save();
          ctx.translate(w.x, w.y);
          ctx.scale(1, w.ry / w.rx);
          ctx.beginPath();
          ctx.arc(0, 0, w.rx, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();

          if (!prefersReduced) {
            w.x += w.speed;
            if (w.x - w.rx > width + 80) w.x = -w.rx - 80;
          }
        }
      }

      // Warm sunlit motes / floating dust catching the light
      if (!isRain) {
        const moteColor = isNight ? '205, 215, 255' : '255, 232, 175';
        for (const m of motes) {
          const pulse = 0.7 + 0.3 * Math.sin(t * 0.02 + m.x);
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${moteColor}, ${m.alpha * pulse})`;
          ctx.fill();

          if (!prefersReduced) {
            m.x += m.vx;
            m.y += m.vy;
            if (m.x > width + 20) m.x = -20;
            if (m.y > height + 20) m.y = -20;
            if (m.y < -20) m.y = height + 20;
          }
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.removeEventListener('resize', setSize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [icon, isCloudy, isNight, isRain]);

  // Refined twilight-obsidian atmospheric grading for high-contrast glass readability
  const cloudFilter = isNight
    ? 'brightness(0.32) saturate(0.85) hue-rotate(195deg)'
    : isRain
    ? 'brightness(0.42) saturate(0.8) hue-rotate(185deg)'
    : isCloudy
    ? 'brightness(0.52) saturate(0.68)'
    : isSunny
    ? 'brightness(0.72) saturate(1.12)'
    : 'brightness(0.64) saturate(1.06)';

  const overlayGradient = isNight
    ? 'linear-gradient(180deg, rgba(6,10,22,0.62) 0%, rgba(16,24,48,0.52) 45%, rgba(8,11,18,0.94) 100%)'
    : isRain
    ? 'linear-gradient(180deg, rgba(8,18,32,0.62) 0%, rgba(14,32,52,0.56) 48%, rgba(8,12,20,0.94) 100%)'
    : isCloudy
    ? 'linear-gradient(180deg, rgba(16,22,34,0.56) 0%, rgba(28,36,52,0.5) 46%, rgba(10,14,22,0.94) 100%)'
    : isSunny
    ? 'linear-gradient(180deg, rgba(15,24,42,0.44) 0%, rgba(120,76,34,0.22) 38%, rgba(11,15,23,0.88) 80%, #0B0F17 100%)'
    : 'linear-gradient(180deg, rgba(12,18,32,0.46) 0%, rgba(88,58,42,0.24) 38%, rgba(11,15,23,0.88) 78%, #0B0F17 100%)';

  // Atmospheric accent orbs refracting through smoked glass
  const orbOneColor = isNight
    ? 'rgba(99, 102, 241, 0.34)'
    : isRain
    ? 'rgba(56, 189, 248, 0.3)'
    : aqi <= 50
    ? 'rgba(52, 211, 153, 0.24)'
    : 'rgba(250, 204, 21, 0.24)';

  const orbTwoColor = isNight
    ? 'rgba(168, 85, 247, 0.28)'
    : isRain
    ? 'rgba(129, 140, 248, 0.28)'
    : aqi > 150
    ? 'rgba(248, 113, 113, 0.22)'
    : 'rgba(56, 189, 248, 0.22)';

  const orbThreeColor = isNight
    ? 'rgba(45, 212, 191, 0.2)'
    : 'rgba(129, 140, 248, 0.2)';

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 bg-[#0B0F17]"
      aria-hidden="true"
    >
      {/* Drifting live sky photograph */}
      <img
        src={ASSETS.heroClouds}
        alt=""
        referrerPolicy="no-referrer"
        style={{ filter: cloudFilter }}
        className="w-full h-full object-cover object-center live-sky-drift transition-[filter] duration-1000"
      />

      {/* Diagonal sunlit/moonlit refraction beam */}
      <div
        className={`absolute -inset-24 live-light-shaft ${
          isNight ? 'opacity-30' : isRain ? 'opacity-20' : 'opacity-60'
        }`}
        style={{
          background: isNight
            ? 'linear-gradient(128deg, transparent 28%, rgba(190,210,255,0.22) 48%, rgba(192,132,252,0.14) 55%, transparent 72%)'
            : 'linear-gradient(128deg, transparent 26%, rgba(255,244,218,0.28) 47%, rgba(255,212,150,0.14) 56%, transparent 74%)',
        }}
      />

      {/* Slowly drifting translucent color orbs behind liquid glass */}
      <div
        className="absolute -top-24 -left-16 w-[460px] h-[460px] rounded-full blur-[95px] live-orb-a"
        style={{ background: orbOneColor }}
      />
      <div
        className="absolute top-[28%] -right-24 w-[480px] h-[480px] rounded-full blur-[110px] live-orb-b"
        style={{ background: orbTwoColor }}
      />
      <div
        className="absolute -bottom-28 left-[22%] w-[520px] h-[420px] rounded-full blur-[120px] live-orb-c"
        style={{ background: orbThreeColor }}
      />

      {/* Live weather tint overlay */}
      <div className="absolute inset-0 transition-all duration-1000" style={{ background: overlayGradient }} />

      {/* Live canvas atmospheric particles (rain, twinkling stars, mist, sunlit motes) */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
