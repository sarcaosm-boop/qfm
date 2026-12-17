// src/components/PreSeasonStepper.tsx

import React from 'react';
import { Check } from 'lucide-react';
import { PreSeasonStage } from '../types/game';

interface PreSeasonStepperProps {
  currentStage: PreSeasonStage;
}

const STAGES: Array<{ stage: PreSeasonStage; label: string }> = [
  { stage: 1, label: 'Klub' },
  { stage: 2, label: 'Pelatih' },
  { stage: 3, label: 'Formasi' },
  { stage: 4, label: 'Strategi' },
  { stage: 5, label: 'Skuad' },
];

export const PreSeasonStepper: React.FC<PreSeasonStepperProps> = ({
  currentStage,
}) => {
  const activeLabel =
    STAGES.find((s) => s.stage === currentStage)?.label ?? 'Persiapan';

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between gap-2">
        {STAGES.map(({ stage, label }, idx) => {
          const isActive = stage === currentStage;
          const isDone = stage < currentStage;
          return (
            <React.Fragment key={stage}>
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-emerald-400 text-slate-950'
                      : isDone
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-800 bg-slate-900 text-slate-500'
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : stage}
                </span>
                <span
                  className={`hidden text-xs font-semibold sm:inline ${
                    isActive
                      ? 'text-emerald-300'
                      : isDone
                        ? 'text-slate-300'
                        : 'text-slate-500'
                  }`}
                >
                  {label}
                </span>
              </div>
              {idx < STAGES.length - 1 && (
                <div
                  className={`h-0.5 flex-1 rounded-full ${
                    isDone ? 'bg-emerald-600/70' : 'bg-slate-800'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
      <div className="mt-2 text-center text-xs font-semibold text-emerald-300 sm:hidden">
        Tahap {currentStage} dari 5 · {activeLabel}
      </div>
    </div>
  );
};
