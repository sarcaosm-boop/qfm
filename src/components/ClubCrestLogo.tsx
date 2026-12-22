// ============================================================================
// 100% OFFLINE VECTOR CLUB CREST & LOGO GENERATOR COMPONENT
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/components/ClubCrestLogo.tsx
// ============================================================================

import React, { useId } from 'react';
import type { ClubEntity } from '../types/dynasty';
import {
  CrestIconType,
  CrestShapeType,
  getClubVisualIdentity,
  getReadableTextOnColor,
} from '../data/clubIdentityAndKitTheme';

export interface ClubCrestLogoProps {
  club?: Pick<ClubEntity, 'id' | 'name' | 'primaryColor' | 'secondaryColor'> | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const PIXEL_SIZE_MAP: Record<NonNullable<ClubCrestLogoProps['size']>, number> = {
  xs: 22,
  sm: 30,
  md: 42,
  lg: 60,
};

function renderShieldClipPath(shape: CrestShapeType, clipId: string) {
  switch (shape) {
    case 'MODERN_CIRCLE':
      return (
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="44" />
        </clipPath>
      );
    case 'ROYAL_SHIELD':
      return (
        <clipPath id={clipId}>
          <path d="M16 18 L84 18 L84 54 C84 76 50 93 50 93 C50 93 16 76 16 54 Z" />
        </clipPath>
      );
    case 'STRIPED_OVAL':
      return (
        <clipPath id={clipId}>
          <ellipse cx="50" cy="50" rx="36" ry="44" />
        </clipPath>
      );
    case 'ANGULAR_SHIELD':
      return (
        <clipPath id={clipId}>
          <path d="M14 14 L86 14 L78 64 L50 92 L22 64 Z" />
        </clipPath>
      );
    case 'CLASSIC_CREST':
    default:
      return (
        <clipPath id={clipId}>
          <path d="M14 12 L86 12 L86 50 C86 74 50 92 50 92 C50 92 14 74 14 50 Z" />
        </clipPath>
      );
  }
}

function renderShieldOutline(
  shape: CrestShapeType,
  strokeColor: string
) {
  switch (shape) {
    case 'MODERN_CIRCLE':
      return (
        <circle
          cx="50"
          cy="50"
          r="44"
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
        />
      );
    case 'ROYAL_SHIELD':
      return (
        <path
          d="M16 18 L84 18 L84 54 C84 76 50 93 50 93 C50 93 16 76 16 54 Z"
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
        />
      );
    case 'STRIPED_OVAL':
      return (
        <ellipse
          cx="50"
          cy="50"
          rx="36"
          ry="44"
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
        />
      );
    case 'ANGULAR_SHIELD':
      return (
        <path
          d="M14 14 L86 14 L78 64 L50 92 L22 64 Z"
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
        />
      );
    case 'CLASSIC_CREST':
    default:
      return (
        <path
          d="M14 12 L86 12 L86 50 C86 74 50 92 50 92 C50 92 14 74 14 50 Z"
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
        />
      );
  }
}

function renderCrestIconVector(
  icon: CrestIconType,
  color: string,
  accent: string
) {
  switch (icon) {
    case 'CROWN':
      return (
        <g fill={accent} stroke={color} strokeWidth="2">
          <path d="M27 56 L32 34 L43 45 L50 30 L57 45 L68 34 L73 56 Z" />
          <rect x="28" y="59" width="44" height="6" rx="2" />
        </g>
      );
    case 'SAILING_SHIP':
      return (
        <g fill={color}>
          <path d="M30 58 L70 58 L63 69 L37 69 Z" />
          <path d="M48 28 L48 54 L33 54 Z" fill={accent} />
          <path d="M52 32 L52 54 L66 54 Z" />
        </g>
      );
    case 'CANNON':
      return (
        <g fill={color}>
          <rect x="28" y="42" width="42" height="10" rx="4" transform="rotate(-14 48 47)" />
          <circle cx="44" cy="57" r="9" fill="none" stroke={accent} strokeWidth="3.5" />
          <path d="M52 55 L68 63" stroke={color} strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'PHOENIX_BIRD':
      return (
        <g fill={color}>
          <path d="M50 28 C44 36 32 38 27 48 C35 47 41 49 45 55 L42 68 L50 62 L58 68 L55 55 C59 49 65 47 73 48 C68 38 56 36 50 28 Z" />
          <circle cx="50" cy="25" r="4" fill={accent} />
        </g>
      );
    case 'DIAMOND_CHECK':
      return (
        <g>
          <polygon points="50,26 68,48 50,70 32,48" fill={accent} />
          <polygon points="50,26 68,48 50,48" fill={color} opacity="0.85" />
          <polygon points="32,48 50,48 50,70" fill={color} opacity="0.85" />
        </g>
      );
    case 'STAR_EMBLEM':
      return (
        <polygon
          points="50,25 56,41 73,41 59,51 64,67 50,57 36,67 41,51 27,41 44,41"
          fill={accent}
          stroke={color}
          strokeWidth="2"
        />
      );
    case 'CROSS_STRIPES':
      return (
        <g>
          <rect x="45" y="27" width="10" height="44" rx="2" fill={accent} />
          <rect x="30" y="44" width="40" height="10" rx="2" fill={accent} />
        </g>
      );
    case 'CHARGING_BULL':
      return (
        <g fill={accent} stroke={color} strokeWidth="1.8">
          <path d="M31 34 C29 27 36 26 39 33 L61 33 C64 26 71 27 69 34 C67 39 62 40 59 40 L56 64 L44 64 L41 40 C38 40 33 39 31 34 Z" />
        </g>
      );
    case 'TOWER_SPIRE':
      return (
        <g fill={color}>
          <path d="M47 23 L53 23 L64 68 L56 68 L50 53 L44 68 L36 68 Z" />
          <rect x="35" y="51" width="30" height="4.5" fill={accent} />
        </g>
      );
    case 'ROYAL_LION':
      return (
        <g fill={accent} stroke={color} strokeWidth="1.8">
          <circle cx="50" cy="36" r="9" />
          <path d="M38 47 L62 47 L58 68 L42 68 Z" />
          <path d="M44 25 L50 20 L56 25" fill="none" stroke={accent} strokeWidth="3" />
        </g>
      );
    case 'TRIDENT':
      return (
        <g stroke={accent} strokeWidth="4" strokeLinecap="round" fill="none">
          <line x1="50" y1="26" x2="50" y2="70" />
          <path d="M36 30 L36 44 Q50 50 64 44 L64 30" />
        </g>
      );
    case 'LIGHTNING_BOLT':
      return (
        <polygon
          points="54,24 34,51 48,51 44,72 66,44 52,44"
          fill={color}
          stroke={accent}
          strokeWidth="2"
        />
      );
    case 'CASTLE_TOWER':
      return (
        <g fill={accent} stroke={color} strokeWidth="1.8">
          <path d="M34 30 L40 30 L40 36 L47 36 L47 30 L53 30 L53 36 L60 36 L60 30 L66 30 L66 67 L34 67 Z" />
        </g>
      );
    case 'FOOTBALL_STRIPES':
    default:
      return (
        <g>
          <circle cx="50" cy="49" r="16" fill={accent} stroke={color} strokeWidth="2.5" />
          <polygon points="50,40 56,45 54,53 46,53 44,45" fill={color} />
        </g>
      );
  }
}

export const ClubCrestLogo: React.FC<ClubCrestLogoProps> = ({
  club,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const identity = getClubVisualIdentity(club);
  const px = PIXEL_SIZE_MAP[size];
  const clipId = `crest_clip_${identity.clubKey}_${size}_${uid}`;
  const iconContrast = getReadableTextOnColor(identity.primaryHex);

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 100 100"
      aria-label={`Logo ${club?.name || 'Klub'}`}
      className={`shrink-0 select-none drop-shadow-sm ${className}`}
    >
      <defs>{renderShieldClipPath(identity.crestShape, clipId)}</defs>

      {/* Isi latar perisai sesuai pola warna khas klub */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="100" height="100" fill={identity.primaryHex} />

        {identity.patternStyle === 'VERTICAL_STRIPES' && (
          <>
            <rect x="24" y="0" width="14" height="100" fill={identity.secondaryHex} />
            <rect x="44" y="0" width="12" height="100" fill={identity.secondaryHex} />
            <rect x="62" y="0" width="14" height="100" fill={identity.secondaryHex} />
          </>
        )}

        {identity.patternStyle === 'HALF_AND_HALF' && (
          <rect x="50" y="0" width="50" height="100" fill={identity.secondaryHex} />
        )}

        {identity.patternStyle === 'CHEST_BAND' && (
          <rect x="38" y="0" width="24" height="100" fill={identity.secondaryHex} />
        )}

        {/* Lencana lingkaran tengah semi-transparan agar ikon selalu tegas */}
        <circle
          cx="50"
          cy="49"
          r="24"
          fill={identity.primaryHex}
          fillOpacity="0.88"
        />

        {renderCrestIconVector(
          identity.crestIcon,
          iconContrast,
          identity.accentHex
        )}
      </g>

      {/* Garis tepi perisai */}
      {renderShieldOutline(identity.crestShape, identity.accentHex)}
    </svg>
  );
};

export default ClubCrestLogo;
