// src/components/PrimaryCtaButton.tsx

import React from 'react';
import { ArrowRight } from 'lucide-react';

interface PrimaryCtaButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'emerald' | 'amber';
  icon?: React.ReactNode;
  showArrow?: boolean;
  fullWidth?: boolean;
  size?: 'md' | 'lg';
}

export const PrimaryCtaButton: React.FC<PrimaryCtaButtonProps> = ({
  label,
  onClick,
  disabled = false,
  variant = 'emerald',
  icon,
  showArrow = false,
  fullWidth = false,
  size = 'lg',
}) => {
  const palette =
    variant === 'amber'
      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-lg shadow-amber-500/30 ring-2 ring-amber-200/70 hover:from-amber-300 hover:to-yellow-200'
      : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-300/60 hover:from-emerald-400 hover:to-teal-300';

  const sizing =
    size === 'md'
      ? 'min-h-[48px] px-4 py-2.5 text-xs sm:text-sm'
      : 'min-h-[48px] px-6 py-3.5 text-sm sm:text-base';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-xl font-extrabold tracking-tight transition-all ${sizing} ${
        fullWidth ? 'w-full' : ''
      } ${
        disabled
          ? 'cursor-not-allowed border border-slate-700 bg-slate-800/80 text-slate-500 shadow-none ring-0'
          : `${palette} active:scale-[0.99]`
      }`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{label}</span>
      {showArrow && <ArrowRight className="h-4 w-4 shrink-0" />}
    </button>
  );
};
