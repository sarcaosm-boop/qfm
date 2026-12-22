// src/components/ClubBadge.tsx

import React from 'react';
import { ClubCrestLogo, type ClubCrestLogoProps } from './ClubCrestLogo';

interface ClubBadgeProps {
  clubId: string;
  shortName: string;
  clubName?: string;
  primaryColor?: string;
  secondaryColor?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const BADGE_TO_CREST_SIZE: Record<
  NonNullable<ClubBadgeProps['size']>,
  NonNullable<ClubCrestLogoProps['size']>
> = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'lg',
};

export const ClubBadge: React.FC<ClubBadgeProps> = ({
  clubId,
  shortName,
  clubName,
  primaryColor,
  secondaryColor,
  size = 'md',
  className = '',
}) => {
  return (
    <ClubCrestLogo
      club={{
        id: clubId,
        name: clubName || shortName || clubId,
        primaryColor,
        secondaryColor,
      }}
      size={BADGE_TO_CREST_SIZE[size]}
      className={className}
    />
  );
};
