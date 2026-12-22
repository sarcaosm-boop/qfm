// src/components/InteractiveTutorialCard.tsx

import React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from 'lucide-react';
import type { InteractiveTutorialSessionState } from '../data/interactiveTutorialEngine';

interface InteractiveTutorialCardProps {
  session: InteractiveTutorialSessionState;
  hasBottomNav?: boolean;
  onNext: () => void;
  onPrev: () => void;
  onDismiss: () => void;
}

export const InteractiveTutorialCard: React.FC<InteractiveTutorialCardProps> = ({
  session,
  hasBottomNav = true,
  onNext,
  onPrev,
  onDismiss,
}) => {
  if (!session.isEnabled || !session.isActive || session.steps.length === 0) {
    return null;
  }

  const currentStep =
    session.steps[
      Math.min(Math.max(0, session.currentStepIndex), session.steps.length - 1)
    ];
  if (!currentStep) return null;

  const isFirst = session.currentStepIndex === 0;
  const isLast = session.currentStepIndex >= session.steps.length - 1;
  const isClubSelectStep = currentStep.targetRoute === 'CLUB_SELECT';
  const isDraftStep = currentStep.targetRoute === 'DRAFT_ROOM';
  const isPreDashboardActionStep = isClubSelectStep || isDraftStep;

  return (
    <aside
      aria-label="Panduan Pemula Interaktif"
      className={`fixed inset-x-0 z-40 mx-auto w-full max-w-[560px] px-2.5 sm:px-4 ${
        hasBottomNav
          ? 'bottom-[max(4.1rem,calc(env(safe-area-inset-bottom)+3.85rem))]'
          : isClubSelectStep
            ? 'bottom-[max(6.75rem,calc(env(safe-area-inset-bottom)+6.5rem))]'
            : 'bottom-[max(0.75rem,env(safe-area-inset-bottom))]'
      }`}
    >
      <div className="rounded-2xl border border-emerald-400/70 bg-slate-950/95 p-3 shadow-2xl shadow-emerald-950/60 backdrop-blur-md">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-300">
                <Compass className="h-3 w-3" />
                <span>{currentStep.stepBadge}</span>
              </span>
              <span className="font-mono text-[10px] font-bold text-slate-400 tabular-nums">
                {session.currentStepIndex + 1}/{session.steps.length}
              </span>
            </div>
            <h3 className="mt-1 font-display text-xs font-extrabold text-white sm:text-sm">
              {currentStep.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Lewati Tutorial"
            className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-200 sm:text-xs">
          {currentStep.instruction}
        </p>

        <div className="mt-1.5 rounded-xl border border-emerald-500/25 bg-emerald-950/30 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-200 sm:text-[11px]">
          {currentStep.actionHint}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-2.5 text-[11px] font-bold text-slate-300 hover:border-slate-500 hover:text-white"
          >
            Lewati
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={onPrev}
                className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-600 bg-slate-800 px-3 text-[11px] font-bold text-slate-100 hover:border-slate-500"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </button>
            )}

            <button
              type="button"
              onClick={onNext}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-[11px] font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              {isLast ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Selesai Panduan</span>
                </>
              ) : (
                <>
                  <span>{isPreDashboardActionStep ? 'Mengerti' : 'Lanjut'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
