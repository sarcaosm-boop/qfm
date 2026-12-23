import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export const DEVELOPER_LOGO_VIDEO_SRC =
  '/assets/aistudio/957258205_1798033161330586_73b84e2e.mp4';
export const GAME_EMBLEM_VIDEO_SRC =
  '/assets/aistudio/518242589_1798033992097124_5cc13a16.mp4';

interface SplashScreenProps {
  onComplete: () => void;
  jargon?: string;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  jargon = 'CODE BEYOND THE GRAVE',
}) => {
  const [phase, setPhase] = useState<'developer' | 'game' | 'fadeout'>('developer');
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState<{ dev?: boolean; game?: boolean }>({});
  const completedRef = useRef(false);
  const devVideoRef = useRef<HTMLVideoElement | null>(null);
  const gameVideoRef = useRef<HTMLVideoElement | null>(null);

  const finishSplash = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  const advanceToGame = () => {
    setPhase((prev) => (prev === 'developer' ? 'game' : prev));
  };

  const advanceToFadeOut = () => {
    setPhase((prev) => (prev === 'fadeout' ? prev : 'fadeout'));
  };

  // Fallback timers agar intro tidak pernah macet bila autoplay diblokir browser
  useEffect(() => {
    if (phase === 'developer') {
      const el = devVideoRef.current;
      if (el) {
        el.currentTime = 0;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Biarkan fallback timer melangkah ke fase berikutnya
          });
        }
      }
      const fallback = setTimeout(() => {
        advanceToGame();
      }, videoError.dev ? 1800 : 5200);
      return () => clearTimeout(fallback);
    }

    if (phase === 'game') {
      const el = gameVideoRef.current;
      if (el) {
        el.currentTime = 0;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Biarkan fallback timer melangkah ke fadeout
          });
        }
      }
      const fallback = setTimeout(() => {
        advanceToFadeOut();
      }, videoError.game ? 1800 : 6200);
      return () => clearTimeout(fallback);
    }

    if (phase === 'fadeout') {
      const completeTimer = setTimeout(() => {
        finishSplash();
      }, 450);
      return () => clearTimeout(completeTimer);
    }
  }, [phase, videoError.dev, videoError.game]);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMuted((prev) => {
      const next = !prev;
      if (devVideoRef.current) devVideoRef.current.muted = next;
      if (gameVideoRef.current) gameVideoRef.current.muted = next;
      return next;
    });
  };

  return (
    <div
      onClick={finishSplash}
      role="button"
      tabIndex={0}
      aria-label="Ketuk untuk melewati animasi pembuka"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') finishSplash();
      }}
      className={`fixed inset-0 z-50 flex cursor-pointer select-none flex-col items-center justify-center overflow-hidden bg-black text-white transition-opacity duration-500 ${
        phase === 'fadeout' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* FASE 1: VIDEO LOGO DEVELOPER (RIP: REST IN PASSIVE) */}
      <div
        className={`absolute inset-0 flex items-center justify-center bg-black transition-opacity duration-500 ${
          phase === 'developer' ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {!videoError.dev ? (
          <video
            ref={devVideoRef}
            src={DEVELOPER_LOGO_VIDEO_SRC}
            autoPlay
            muted={isMuted}
            playsInline
            preload="auto"
            disablePictureInPicture
            onEnded={advanceToGame}
            onError={() => setVideoError((prev) => ({ ...prev, dev: true }))}
            className="h-full w-full max-w-[460px] object-contain"
          />
        ) : (
          <div className="flex flex-col items-center px-6 text-center">
            <div className="text-3xl font-black tracking-[0.28em] text-white">
              R.I.P
            </div>
            <div className="mt-1 text-xs font-semibold tracking-[0.24em] text-slate-300 uppercase">
              REST IN PASSIVE
            </div>
            <div className="mt-3 text-[11px] font-medium tracking-[0.2em] text-emerald-400 uppercase">
              {jargon}
            </div>
          </div>
        )}
      </div>

      {/* FASE 2: VIDEO LAMBANG GAME (QUANTUM PITCH: FOOTBALL TACTIC SIM) */}
      <div
        className={`absolute inset-0 flex items-center justify-center bg-black transition-opacity duration-500 ${
          phase === 'developer' ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {!videoError.game ? (
          <video
            ref={gameVideoRef}
            src={GAME_EMBLEM_VIDEO_SRC}
            muted={isMuted}
            playsInline
            preload="auto"
            disablePictureInPicture
            onEnded={advanceToFadeOut}
            onError={() => setVideoError((prev) => ({ ...prev, game: true }))}
            className="h-full w-full max-w-[460px] object-contain"
          />
        ) : (
          <div className="flex flex-col items-center px-6 text-center">
            <h1 className="text-3xl font-black tracking-[0.18em] text-white uppercase sm:text-4xl">
              QUANTUM PITCH
            </h1>
            <div className="my-3 h-[2px] w-48 bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />
            <p className="text-xs font-bold tracking-[0.28em] text-emerald-400 uppercase sm:text-sm">
              FOOTBALL TACTIC SIM
            </p>
          </div>
        )}
      </div>

      {/* Tombol Suara Opsional */}
      <button
        type="button"
        onClick={toggleSound}
        aria-label={isMuted ? 'Aktifkan suara intro' : 'Bisukan suara intro'}
        className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 bg-black/55 text-slate-200 backdrop-blur-sm transition hover:border-emerald-400/50 hover:text-white"
      >
        {isMuted ? (
          <VolumeX className="h-4 w-4" />
        ) : (
          <Volume2 className="h-4 w-4 text-emerald-400" />
        )}
      </button>

      {/* Indikator fase halus & petunjuk skip */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-10 flex flex-col items-center gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className={`h-1 rounded-full transition-all duration-300 ${
              phase === 'developer' ? 'w-6 bg-emerald-400' : 'w-2 bg-white/30'
            }`}
          />
          <span
            className={`h-1 rounded-full transition-all duration-300 ${
              phase !== 'developer' ? 'w-6 bg-emerald-400' : 'w-2 bg-white/30'
            }`}
          />
        </div>
        <span className="text-[10px] font-medium tracking-[0.24em] text-slate-400 uppercase drop-shadow">
          Ketuk di mana saja untuk melewati
        </span>
      </div>
    </div>
  );
};

export default SplashScreen;
