// src/components/ClubBadge.tsx

import React from 'react';
import { getClubPalette } from '../utils/clubVisuals';

interface ClubBadgeProps {
  clubId: string;
  shortName: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ClubBadge: React.FC<ClubBadgeProps> = ({
  clubId,
  shortName,
  size = 'md',
}) => {
  const palette = getClubPalette(clubId);
  const sizeClasses =
    size === 'sm'
      ? 'w-8 h-8 text-[11px]'
      : size === 'lg'
        ? 'w-12 h-12 text-sm'
        : 'w-10 h-10 text-xs';

  return (
    <div
      className={`${sizeClasses} ${palette.bg} ${palette.border} ${palette.text} shrink-0 rounded-lg border font-display font-bold tracking-wider flex items-center justify-center uppercase select-none`}
      aria-hidden="true"
    >
      {shortName.slice(0, 3)}
    </div>
  );
};
