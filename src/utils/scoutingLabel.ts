// ============================================================================
// QUALITATIVE SCOUTING LABELS (NO RAW NUMERIC POTENTIAL LEAKS)
// ============================================================================

export function getQualitativePotentialLabel(
  overall: number,
  potential: number,
  age: number
): string {
  const gap = potential - overall;
  if (age >= 28 && gap <= 2) return 'Di Puncak';
  if (potential >= 88 && gap >= 5) return 'Bakat Istimewa';
  if (potential >= 84 && gap >= 5) return 'Bintang Muda';
  if (gap >= 10) return 'Prospek Tinggi';
  if (gap >= 5) return 'Berkembang';
  if (gap >= 2) return 'Stabil';
  return 'Matang';
}

export function getQualitativePotentialColor(
  overall: number,
  potential: number,
  age: number
): string {
  const label = getQualitativePotentialLabel(overall, potential, age);
  switch (label) {
    case 'Bakat Istimewa':
      return 'text-amber-300';
    case 'Bintang Muda':
    case 'Prospek Tinggi':
      return 'text-emerald-300';
    case 'Berkembang':
      return 'text-sky-300';
    default:
      return 'text-slate-300';
  }
}

export function getScoutingOutlookSummary(
  overall: number,
  potential: number,
  age: number,
  isFirstRound: boolean
): string {
  const roundText = isFirstRound ? 'Proyeksi Putaran 1' : 'Proyeksi Putaran 2';
  const label = getQualitativePotentialLabel(overall, potential, age);
  if (label === 'Bakat Istimewa') {
    return `${roundText} • Bakat langka dengan langit-langit perkembangan sangat tinggi`;
  }
  if (label === 'Bintang Muda' || label === 'Prospek Tinggi') {
    return `${roundText} • Ruang perkembangan masih terbuka lebar bila rutin bermain`;
  }
  return `${roundText} • Profil pemain siap bersaing secara bertahap`;
}
