import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'full' | 'compact';
}

export function PWAInstallButton({ variant = 'full' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowGuide(false);
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showGuide]);

  if (isInstalled) {
    if (variant === 'compact') return null;
    return (
      <div className="w-full h-10 rounded-full fluid-glass-inset text-[#34D399] text-[13px] font-medium inline-flex items-center justify-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Installed on home screen</span>
      </div>
    );
  }

  async function handleClick() {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(false);
      }
      return;
    }
    setShowGuide(true);
  }

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          title="Download AeroPulse app to your phone home screen"
          aria-label="Install AeroPulse app"
          className="h-11 px-3 sm:px-3.5 rounded-full fluid-glass-butter text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 hover:scale-[1.03]"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline whitespace-nowrap">Install</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="w-full h-10 rounded-full fluid-glass-pearl text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isIOS ? (
            <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isInstallable
              ? 'Install app on phone'
              : isIOS
              ? 'Add app to iPhone / iPad'
              : 'Install app to home screen'}
          </span>
        </button>
      )}

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] fluid-glass-menu p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 id="pwa-install-title" className="font-display text-[20px] text-white">
                Install AeroPulse
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="w-8 h-8 rounded-full fluid-glass-pill flex items-center justify-center text-white hover:text-butter cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <div className="flex flex-col gap-2.5 text-[13px] text-[#CBD5E1] leading-relaxed">
                <p>Add AeroPulse to your home screen for full-screen app mode and phone alerts:</p>
                <div className="p-3.5 rounded-2xl fluid-glass-inset flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-butter text-[#0F172A] text-[11px] font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="inline-flex items-center gap-1 flex-wrap">
                      Tap <Share className="w-3.5 h-3.5 text-sky-300 inline" aria-hidden="true" />{' '}
                      <strong className="text-white">Share</strong> in Safari.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-butter text-[#0F172A] text-[11px] font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>
                      Select <strong className="text-white">Add to Home Screen</strong>.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-butter text-[#0F172A] text-[11px] font-bold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <span>
                      Open AeroPulse from your home screen, then go to{' '}
                      <strong className="text-white">Hub → Enable phone notifications</strong>.
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 text-[13px] text-[#CBD5E1] leading-relaxed">
                <p>Install AeroPulse directly on your phone or desktop for native system notifications:</p>
                <div className="p-3.5 rounded-2xl fluid-glass-inset flex flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-butter text-[#0F172A] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Tap your browser menu (<strong className="text-white">⋮</strong> on Android Chrome/Edge, or the install icon in the desktop address bar).
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-butter text-[#0F172A] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Choose <strong className="text-white">Install app</strong> or{' '}
                      <strong className="text-white">Add to Home screen</strong>.
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-butter text-[#0F172A] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      Launch AeroPulse from your home screen and enable alerts under{' '}
                      <strong className="text-white">Hub → Enable phone notifications</strong>.
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-[#94A3B8]">
                  Tip: Once installed, alerts arrive as system notifications with sound &amp; vibration (not browser tabs). Always-on push when the app is fully closed requires a Web Push server (FCM) or native APK wrapper.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="h-10 rounded-full fluid-glass-butter text-[13px] font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
