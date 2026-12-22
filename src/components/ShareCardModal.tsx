import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import type { CityWeatherData, TempUnit, WindUnit } from '../data/weatherData';
import { getNaqiHexColor } from '../utils/smartGuidance';
import {
  formatTemp,
  formatTempNumber,
  formatWind,
  getAqiCategory,
} from '../utils/weatherFormat';

interface ShareCardModalProps {
  city: CityWeatherData;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ShareCardModal({
  city,
  tempUnit,
  windUnit,
  onClose,
}: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState<'idle' | 'ok' | 'err'>('idle');
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);
  const category = city.naqiCategory ?? getAqiCategory(city.aqi);
  const aqiHex = getNaqiHexColor(city.aqi);
  const pm25 = city.pollutants.find((p) => p.symbol === 'PM2.5')?.value ?? 0;
  const pm10 = city.pollutants.find((p) => p.symbol === 'PM10')?.value ?? 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;

    // Sky gradient matching Midnight Obsidian · Celestial Glass palette
    const bg = ctx.createLinearGradient(0, 0, W, H);
    if (city.icon === 'rainy') {
      bg.addColorStop(0, '#0B1B2E');
      bg.addColorStop(0.55, '#13304A');
      bg.addColorStop(1, '#0B0F17');
    } else if (city.icon === 'clear-night') {
      bg.addColorStop(0, '#060913');
      bg.addColorStop(0.55, '#171E3E');
      bg.addColorStop(1, '#0B0F17');
    } else if (city.icon === 'sunny') {
      bg.addColorStop(0, '#132442');
      bg.addColorStop(0.52, '#2B3E5E');
      bg.addColorStop(1, '#0B0F17');
    } else {
      bg.addColorStop(0, '#101B2E');
      bg.addColorStop(0.55, '#1F324D');
      bg.addColorStop(1, '#0B0F17');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle atmospheric glows
    const glow1 = ctx.createRadialGradient(220, 260, 20, 220, 260, 480);
    glow1.addColorStop(0, 'rgba(252,229,122,0.22)');
    glow1.addColorStop(1, 'rgba(252,229,122,0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(880, 980, 20, 880, 980, 460);
    glow2.addColorStop(0, `${aqiHex}33`);
    glow2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // Liquid glass main card frame
    drawRoundedRect(ctx, 84, 96, W - 168, H - 192, 64);
    const glassFill = ctx.createLinearGradient(0, 96, 0, H - 96);
    glassFill.addColorStop(0, 'rgba(255,255,255,0.22)');
    glassFill.addColorStop(0.5, 'rgba(255,255,255,0.10)');
    glassFill.addColorStop(1, 'rgba(255,255,255,0.14)');
    ctx.fillStyle = glassFill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.stroke();

    // Brand wordmark
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AEROPULSE · LIVE WEATHER & CPCB NAQI', W / 2, 185);

    // City name & subtitle
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 72px system-ui, -apple-system, sans-serif';
    ctx.fillText(city.name.slice(0, 24), W / 2, 290);

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '400 32px system-ui, -apple-system, sans-serif';
    ctx.fillText((city.subtitle || city.countryCode).slice(0, 44), W / 2, 344);

    // Big temperature
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '400 220px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${formatTempNumber(city.tempC, tempUnit)}°`, W / 2, 580);

    // Condition & High/Low
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '500 46px system-ui, -apple-system, sans-serif';
    ctx.fillText(city.condition, W / 2, 652);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '400 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Feels ${formatTemp(city.feelsLikeC, tempUnit, true)}  ·  H ${formatTemp(city.highC, tempUnit)} / L ${formatTemp(city.lowC, tempUnit)}`,
      W / 2,
      708
    );

    // NAQI Pill Box
    drawRoundedRect(ctx, 148, 770, W - 296, 170, 38);
    ctx.fillStyle = 'rgba(18,17,14,0.34)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '500 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('CPCB NAQI', 196, 826);

    ctx.fillStyle = aqiHex;
    ctx.font = '700 76px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${city.aqi}`, 196, 902);

    ctx.textAlign = 'right';
    ctx.fillStyle = aqiHex;
    ctx.font = '600 40px system-ui, -apple-system, sans-serif';
    ctx.fillText(category, W - 196, 845);

    ctx.fillStyle = 'rgba(255,255,255,0.76)';
    ctx.font = '400 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Dominant: ${city.dominantPollutant || 'PM2.5'} · PM2.5 ${pm25} / PM10 ${pm10}`,
      W - 196,
      898
    );

    // 4-metric bottom grid
    const metrics = [
      { label: 'Humidity', value: `${city.humidity}%` },
      { label: 'Wind', value: `${formatWind(city.windKmh, windUnit)} ${city.windDir}` },
      { label: 'Peak UV', value: `${city.uvIndex} · ${city.uvLabel}` },
      { label: 'Rain Chance', value: `${city.rainChance}%` },
    ];
    const cardW = (W - 296 - 24) / 2;
    metrics.forEach((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 148 + col * (cardW + 24);
      const y = 972 + row * 116;
      drawRoundedRect(ctx, x, y, cardW, 96, 28);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '400 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(m.label, x + 28, y + 36);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(m.value, x + 28, y + 76);
    });

    // Footer timestamp
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = '400 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(city.aqiUpdatedAt, W / 2, H - 130);
  }, [aqiHex, category, city, pm10, pm25, tempUnit, windUnit]);

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-weather-naqi.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  async function handleShare() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsSharing(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob && navigator.share && navigator.canShare) {
        const file = new File([blob], `${city.name}-weather-naqi.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${city.name} Weather & NAQI`,
            text: `${city.name}: ${formatTemp(city.tempC, tempUnit, true)} (${city.condition}) · CPCB NAQI ${city.aqi} (${category})`,
            files: [file],
          });
          return;
        }
      }
      handleDownload();
    } catch {
      // Cancelled share dialog
    } finally {
      setIsSharing(false);
    }
  }

  async function handleCopyText() {
    const summary =
      `${city.name}${city.subtitle ? ` (${city.subtitle})` : ''}\n` +
      `Temp: ${formatTemp(city.tempC, tempUnit, true)} · ${city.condition}\n` +
      `CPCB NAQI: ${city.aqi} (${category}) · Dominant: ${city.dominantPollutant || 'PM2.5'}\n` +
      `Humidity: ${city.humidity}% · Wind: ${formatWind(city.windKmh, windUnit)} ${city.windDir} · UV: ${city.uvIndex} · Rain: ${city.rainChance}%`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied('ok');
      window.setTimeout(() => setCopied('idle'), 2000);
    } catch {
      setCopied('err');
      window.setTimeout(() => setCopied('idle'), 2200);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Share weather snapshot card"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-[32px] fluid-glass-menu p-5 flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[22px] text-white">Share snapshot card</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share preview"
            className="w-9 h-9 rounded-full fluid-glass-pill flex items-center justify-center text-white hover:text-butter cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="w-full aspect-[4/5] rounded-[24px] overflow-hidden border border-white/15 bg-[#0B0F17]">
          <canvas ref={canvasRef} className="w-full h-full object-contain block" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="h-10 rounded-full fluid-glass-butter text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Save PNG</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            disabled={isSharing}
            className="h-10 rounded-full fluid-glass-pearl text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="h-10 rounded-full fluid-glass-pill text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied === 'ok' ? (
              <>
                <Check className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : copied === 'err' ? (
              <>
                <Copy className="w-4 h-4 text-[#FB923C]" aria-hidden="true" />
                <span>Blocked</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
