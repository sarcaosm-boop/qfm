import React, { useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
  jargon?: string;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  jargon = 'ARCHITECT THE SYSTEM. LET IT RUN.',
}) => {
  const [phase, setPhase] = useState<'developer' | 'game' | 'fadeout'>('developer');
  const completedRef = useRef(false);

  const finishSplash = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const toGameTimer = setTimeout(() => {
      setPhase('game');
    }, 2300);

    const toFadeOutTimer = setTimeout(() => {
      setPhase('fadeout');
    }, 5000);

    const completeTimer = setTimeout(() => {
      finishSplash();
    }, 5500);

    return () => {
      clearTimeout(toGameTimer);
      clearTimeout(toFadeOutTimer);
      clearTimeout(completeTimer);
    };
  }, []);

  return (
    <div
      onClick={finishSplash}
      role="button"
      tabIndex={0}
      aria-label="Skip intro animation"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') finishSplash();
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#080C14] text-white select-none cursor-pointer transition-opacity duration-500 ${
        phase === 'fadeout' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <style>{`
        @keyframes qpDrawStroke {
          to {
            stroke-dashoffset: 0;
          }
        }
        @keyframes qpFadeRise {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes qpTrackingExpand {
          0% {
            opacity: 0;
            letter-spacing: 0.15em;
          }
          100% {
            opacity: 1;
            letter-spacing: 0.36em;
          }
        }
        @keyframes qpExpandBar {
          0% {
            transform: scaleX(0);
            opacity: 0;
          }
          100% {
            transform: scaleX(1);
            opacity: 1;
          }
        }
        @keyframes qpPulseNode {
          0%, 100% {
            transform: scale(1);
            opacity: 0.85;
          }
          50% {
            transform: scale(1.35);
            opacity: 1;
          }
        }
        .qp-hex-stroke {
          stroke-dasharray: 320;
          stroke-dashoffset: 320;
          animation: qpDrawStroke 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .qp-wave-stroke {
          stroke-dasharray: 140;
          stroke-dashoffset: 140;
          animation: qpDrawStroke 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.35s forwards;
        }
        .qp-pitch-outline {
          stroke-dasharray: 460;
          stroke-dashoffset: 460;
          animation: qpDrawStroke 1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .qp-pitch-inner {
          stroke-dasharray: 240;
          stroke-dashoffset: 240;
          animation: qpDrawStroke 0.85s ease-out 0.3s forwards;
        }
        .qp-quantum-orbit {
          stroke-dasharray: 300;
          stroke-dashoffset: 300;
          animation: qpDrawStroke 1s ease-out 0.45s forwards;
        }
        .qp-tactic-vector {
          stroke-dasharray: 180;
          stroke-dashoffset: 180;
          animation: qpDrawStroke 0.75s ease-out 0.65s forwards;
        }
        .qp-node-pulse {
          transform-origin: center;
          transform-box: fill-box;
          animation: qpPulseNode 1.8s ease-in-out infinite;
        }
        .qp-dev-title {
          animation: qpTrackingExpand 1s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards;
        }
        .qp-fade-rise-1 {
          opacity: 0;
          animation: qpFadeRise 0.7s ease-out 0.55s forwards;
        }
        .qp-fade-rise-2 {
          opacity: 0;
          animation: qpFadeRise 0.7s ease-out 0.85s forwards;
        }
        .qp-divider-bar {
          animation: qpExpandBar 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.75s forwards;
        }
      `}</style>

      {/* FASE 1: LOGO DEVELOPER & JARGON (RIP: REST IN PASSIVE) */}
      {phase === 'developer' && (
        <div className="flex flex-col items-center px-6 text-center">
          {/* Emblem Vektor RIP: Heksagon Sistem Tertutup + Gelombang Harmonik Pasif */}
          <svg
            viewBox="0 0 120 120"
            className="w-24 h-24 mb-5 drop-shadow-[0_0_18px_rgba(16,185,129,0.25)]"
            fill="none"
          >
            <defs>
              <linearGradient id="ripGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>

            {/* Bingkai Heksagonal */}
            <path
              d="M60 10 L103 35 L103 85 L60 110 L17 85 L17 35 Z"
              stroke="url(#ripGrad)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              className="qp-hex-stroke"
            />

            {/* Bingkai Dalam Tipis */}
            <path
              d="M60 19 L95 39.5 L95 80.5 L60 101 L25 80.5 L25 39.5 Z"
              stroke="#1E293B"
              strokeWidth="1"
            />

            {/* Gelombang Harmonik (Simbol Rest / Sistem Berjalan Tenang) */}
            <path
              d="M31 60 C41 40, 51 40, 60 60 C69 80, 79 80, 89 60"
              stroke="url(#ripGrad)"
              strokeWidth="3"
              strokeLinecap="round"
              className="qp-wave-stroke"
            />

            {/* Titik Simpul Otonom */}
            <circle cx="31" cy="60" r="3" fill="#38BDF8" className="qp-node-pulse" />
            <circle cx="60" cy="60" r="2.5" fill="#F8FAFC" />
            <circle cx="89" cy="60" r="3" fill="#10B981" className="qp-node-pulse" />
          </svg>

          {/* Monogram Utama */}
          <div className="qp-dev-title opacity-0 text-3xl font-black text-white pl-[0.36em]">
            RIP
          </div>

          {/* Kepanjangan Studio */}
          <div className="qp-fade-rise-1 mt-1.5 text-xs font-semibold tracking-[0.32em] pl-[0.32em] text-slate-300 uppercase">
            REST IN PASSIVE
          </div>

          {/* Jargon Developer */}
          <div className="qp-fade-rise-2 mt-4 rounded-full border border-emerald-500/25 bg-emerald-500/5 px-4 py-1.5 text-[10px] sm:text-xs font-medium tracking-[0.22em] pl-[0.22em] text-emerald-400 uppercase">
            {jargon}
          </div>
        </div>
      )}

      {/* FASE 2: LOGO & JUDUL GAME (QUANTUM PITCH: FOOTBALL TACTIC SIM) */}
      {phase !== 'developer' && (
        <div className="relative flex flex-col items-center px-6 text-center">
          {/* Latar Grid Matriks Taktis 15x15 Halus */}
          <svg
            className="pointer-events-none fixed inset-0 h-full w-full opacity-[0.07]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id="pitchMatrix" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#10B981" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#pitchMatrix)" />
          </svg>

          {/* Emblem Vektor Quantum Pitch */}
          <svg
            viewBox="0 0 180 150"
            className="w-40 h-32 mb-4 drop-shadow-[0_0_24px_rgba(16,185,129,0.28)]"
            fill="none"
          >
            <defs>
              <linearGradient id="qpFieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>

            {/* Garis Luar Lapangan */}
            <rect
              x="25"
              y="25"
              width="130"
              height="100"
              rx="6"
              stroke="url(#qpFieldGrad)"
              strokeWidth="2.5"
              className="qp-pitch-outline"
            />

            {/* Garis Tengah & Lingkaran Kick-off */}
            <line
              x1="90"
              y1="25"
              x2="90"
              y2="125"
              stroke="#10B981"
              strokeOpacity="0.6"
              strokeWidth="1.5"
              className="qp-pitch-inner"
            />
            <circle
              cx="90"
              cy="75"
              r="18"
              stroke="#10B981"
              strokeOpacity="0.7"
              strokeWidth="1.5"
              className="qp-pitch-inner"
            />

            {/* Orbit Probabilitas Kuantum */}
            <ellipse
              cx="90"
              cy="75"
              rx="68"
              ry="24"
              transform="rotate(-22 90 75)"
              stroke="#38BDF8"
              strokeWidth="1.6"
              strokeDasharray="4 3"
              className="qp-quantum-orbit"
            />

            {/* Garis Vektor Formasi / Lintasan Umpan Presisi */}
            <path
              d="M52 96 L90 52 L128 82 Z"
              stroke="#FBBF24"
              strokeWidth="1.75"
              strokeLinejoin="round"
              className="qp-tactic-vector"
            />

            {/* Titik Koordinat Pemain */}
            <circle cx="52" cy="96" r="3.5" fill="#FBBF24" className="qp-node-pulse" />
            <circle cx="90" cy="52" r="3.5" fill="#38BDF8" className="qp-node-pulse" />
            <circle cx="128" cy="82" r="3.5" fill="#10B981" className="qp-node-pulse" />
            <circle cx="90" cy="75" r="2.5" fill="#FFFFFF" />
          </svg>

          {/* Judul Utama Game */}
          <h1 className="qp-fade-rise-1 text-3xl sm:text-4xl font-black tracking-[0.18em] pl-[0.18em] text-white uppercase">
            QUANTUM PITCH
          </h1>

          {/* Garis Pemisah Presisi */}
          <div className="qp-divider-bar opacity-0 my-3 h-[2px] w-52 bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />

          {/* Subjudul Game */}
          <p className="qp-fade-rise-2 text-xs sm:text-sm font-bold tracking-[0.28em] pl-[0.28em] text-emerald-400 uppercase">
            FOOTBALL TACTIC SIM
          </p>
        </div>
      )}

      {/* Petunjuk Skip Minimalis */}
      <span className="fixed bottom-7 text-[10px] font-medium tracking-[0.25em] pl-[0.25em] text-slate-500 uppercase">
        TAP ANYWHERE TO SKIP
      </span>
    </div>
  );
};

export default SplashScreen;
