// ============================================================================
// COACH IN-MATCH DIRECTIVES ENGINE (AUTONOMOUS HEAD-COACH CONTROL)
// Seluruh perintah & perubahan taktik selama pertandingan dipegang sepenuhnya
// oleh pelatih kepala (atau asisten bila pelatih terkena sanksi pinggir lapangan).
// Hasil setiap keputusan dapat berdampak POSITIF, NETRAL, atau NEGATIF sesuai
// kualitas taktik, karakter pelatih, kelelahan, kartu, rivalitas, dan kondisi laga.
// ============================================================================

import { getSeededUnitFloat } from './careerSeedAndMatchLockEngine';

export type CoachDirectiveOrderType =
  | 'MENTALITY_PUSH'
  | 'DEFENSIVE_LOCK'
  | 'PRESSING_TRAP'
  | 'TEMPO_CALM'
  | 'FORMATION_SHIFT'
  | 'FRESH_LEGS_SUB'
  | 'TACTICAL_PROTEST'
  | 'HALFTIME_ADJUSTMENT';

export type CoachDirectiveOutcomeTone = 'POSITIF' | 'NETRAL' | 'NEGATIF';

export interface CoachDirectiveSideInput {
  clubId: string;
  clubName: string;
  coachId: string;
  coachName: string;
  tacticalRating: number;
  disciplineRating?: number;
  traits?: ReadonlyArray<{ id?: string; name?: string } | string>;
  touchlineBanRemaining?: number;
  formationName?: string;
  strategyName?: string;
  avgStamina: number;
  lowStaminaCount: number;
  morale: number;
  yellowCards: number;
  redCards: number;
  subsUsed: number;
  goalsFor: number;
  goalsAgainst: number;
  injuriesCount: number;
  isHome: boolean;
}

export interface CoachMatchDirectiveEntry {
  id: string;
  minute: number;
  side: 'HOME' | 'AWAY';
  clubId: string;
  clubName: string;
  coachName: string;
  isAssistantFallback: boolean;
  orderType: CoachDirectiveOrderType;
  triggerTag: string;
  orderLabel: string;
  outcomeTone: CoachDirectiveOutcomeTone;
  headline: string;
  narrative: string;
  // Pengaruh internal terhubung ke simulasi & pasca-laga (tidak dibocorkan mentah ke UI)
  internalImpact: {
    momentumDelta: number;
    moraleDelta: number;
    cardRiskDelta: number;
    staminaDrainDelta: number;
    attackBonusDelta: number;
    defenseBonusDelta: number;
    coachBooked: boolean;
    coachSentOff: boolean;
    refereeConflict: boolean;
  };
}

export interface CoachDirectivesMatchSummary {
  directives: CoachMatchDirectiveEntry[];
  homePositiveCount: number;
  homeNeutralCount: number;
  homeNegativeCount: number;
  awayPositiveCount: number;
  awayNeutralCount: number;
  awayNegativeCount: number;
  homeNetMomentum: number;
  awayNetMomentum: number;
  homeNetMorale: number;
  awayNetMorale: number;
  homeCoachBooked: boolean;
  homeCoachSentOff: boolean;
  awayCoachBooked: boolean;
  awayCoachSentOff: boolean;
  hadCoachRefereeConflict: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function extractTraitCodes(
  traits?: ReadonlyArray<{ id?: string; name?: string } | string>
): Set<string> {
  const out = new Set<string>();
  if (!Array.isArray(traits)) return out;
  for (const t of traits) {
    const raw = typeof t === 'string' ? t : t?.id ?? '';
    if (raw) out.add(raw.toUpperCase());
  }
  return out;
}

function computeCoachSuccessProbability(params: {
  side: CoachDirectiveSideInput;
  orderType: CoachDirectiveOrderType;
  rivalryHeat: number;
  supporterAtmosphere: number;
  weatherPenalty: number;
  isAssistantFallback: boolean;
}): number {
  const {
    side,
    orderType,
    rivalryHeat,
    supporterAtmosphere,
    weatherPenalty,
    isAssistantFallback,
  } = params;

  const traits = extractTraitCodes(side.traits);
  const tacticalNorm = clamp((side.tacticalRating - 60) / 35, 0, 1);
  let prob = 0.44 + tacticalNorm * 0.28;

  // Sanksi tribun menurunkan koordinasi karena arahan lewat asisten pelatih
  if (isAssistantFallback) {
    prob -= 0.14;
  }

  // Moral skuad & kebugaran mempengaruhi kepatuhan pemain menjalankan perintah
  prob += clamp((side.morale - 65) / 140, -0.14, 0.12);
  if (side.avgStamina < 62) {
    prob -= orderType === 'PRESSING_TRAP' || orderType === 'MENTALITY_PUSH' ? 0.18 : 0.06;
  }

  // Karakter pelatih
  if (
    traits.has('TR_CO_COM_TACTICAL_PRAGMATIST') ||
    traits.has('TRT_053') ||
    traits.has('PRAGMATIST')
  ) {
    if (orderType === 'DEFENSIVE_LOCK' || orderType === 'HALFTIME_ADJUSTMENT' || orderType === 'TEMPO_CALM') {
      prob += 0.1;
    }
  }
  if (
    traits.has('TR_CO_COM_INTENSE_DRILL') ||
    traits.has('TRT_054') ||
    traits.has('HIGH_PRESS')
  ) {
    if (orderType === 'PRESSING_TRAP' || orderType === 'MENTALITY_PUSH') {
      prob += 0.09;
    }
    if (orderType === 'TEMPO_CALM') {
      prob -= 0.07;
    }
  }
  if (traits.has('TR_CO_COM_STUBBORN') || traits.has('TRT_055')) {
    if (orderType === 'FORMATION_SHIFT' || orderType === 'HALFTIME_ADJUSTMENT') {
      prob -= 0.13;
    }
  }
  if (traits.has('TR_CO_RAR_ACADEMY_ARCHITECT') || traits.has('TR_CO_COM_YOUTH_DEVELOPER')) {
    if (orderType === 'FRESH_LEGS_SUB') {
      prob += 0.08;
    }
  }

  // Tekanan rivalitas, atmosfer suporter, cuaca berat
  prob -= rivalryHeat * (orderType === 'TACTICAL_PROTEST' ? 0.18 : 0.07);
  prob += side.isHome ? clamp((supporterAtmosphere - 70) / 260, -0.05, 0.08) : -0.04;
  prob -= weatherPenalty * (orderType === 'PRESSING_TRAP' ? 0.09 : 0.03);

  // Risiko kartu merah / protes emosional
  if (orderType === 'TACTICAL_PROTEST') {
    prob -= 0.24;
  }
  if (side.redCards > 0) {
    prob -= orderType === 'MENTALITY_PUSH' ? 0.16 : 0.05;
  }

  return clamp(prob, 0.14, 0.84);
}

interface OrderCandidate {
  minute: number;
  orderType: CoachDirectiveOrderType;
  triggerTag: string;
  orderLabel: string;
  positiveText: string;
  neutralText: string;
  negativeText: string;
}

function buildCandidatesForSide(params: {
  side: CoachDirectiveSideInput;
  rivalryHeat: number;
  hasVarDrama: boolean;
  seedKey: number;
}): OrderCandidate[] {
  const { side, rivalryHeat, hasVarDrama, seedKey } = params;
  const diff = side.goalsFor - side.goalsAgainst;
  const list: OrderCandidate[] = [];
  const pickMin = (base: number, span: number, tag: string) =>
    clamp(
      base + Math.floor(getSeededUnitFloat(seedKey, `${side.clubId}_${tag}`) * span),
      12,
      89
    );

  // 1. Evaluasi awal babak pertama: tekanan/cedera/kartu/derbi panas
  if (side.injuriesCount > 0 || side.yellowCards >= 2) {
    list.push({
      minute: pickMin(26, 14, 'EARLY_DISC'),
      orderType: 'TEMPO_CALM',
      triggerTag:
        side.injuriesCount > 0 ? 'Penyesuaian Darurat' : 'Kendali Disiplin',
      orderLabel: 'Turunkan Tempo & Rapikan Garis',
      positiveText: `Arahan ${side.coachName} langsung meredam ketegangan. Skuad ${side.clubName} bermain lebih tenang dan disiplin menutup celah.`,
      neutralText: `${side.coachName} meminta para pemain menurunkan tempo, namun ritme pertandingan tidak banyak berubah.`,
      negativeText: `Instruksi menahan tempo dari ${side.coachName} membuat ${side.clubName} terlalu pasif dan kehilangan inisiatif serangan.`,
    });
  } else if (diff <= -1 && side.morale >= 58) {
    list.push({
      minute: pickMin(31, 10, 'EARLY_PRESS'),
      orderType: 'PRESSING_TRAP',
      triggerTag: 'Tertinggal di Babak I',
      orderLabel: 'Aktifkan Jebakan Pressing Tinggi',
      positiveText: `Perubahan pressing dari ${side.coachName} sukses memaksa lawan melakukan kesalahan di area sendiri.`,
      neutralText: `${side.coachName} mendorong blok menekan lebih tinggi, namun lawan masih mampu keluar dari tekanan.`,
      negativeText: `Pressing tinggi yang dipaksakan ${side.coachName} meninggalkan ruang besar di belakang bek ${side.clubName}.`,
    });
  }

  // 2. Penyesuaian Paruh Waktu (wajib dievaluasi oleh pelatih kepala)
  if (diff < 0) {
    list.push({
      minute: 46,
      orderType: 'HALFTIME_ADJUSTMENT',
      triggerTag: 'Evaluasi Turun Minum',
      orderLabel: 'Ubah Struktur Serangan Babak II',
      positiveText: `Racikan turun minum ${side.coachName} tepat sasaran! Pergerakan antarlini ${side.clubName} jauh lebih hidup di babak kedua.`,
      neutralText: `${side.coachName} melakukan koreksi taktik saat jeda, tetapi kedua tim tetap saling mengunci.`,
      negativeText: `Perubahan struktur di ruang ganti justru membingungkan alur umpan ${side.clubName} pada awal babak kedua.`,
    });
  } else if (diff > 0) {
    list.push({
      minute: 46,
      orderType: 'FORMATION_SHIFT',
      triggerTag: 'Pengamanan Keunggulan',
      orderLabel: 'Keseimbangan Blok Tengah',
      positiveText: `Instruksi ${side.coachName} memperkokoh penguasaan ruang sehingga lawan kesulitan menembus kotak penalti.`,
      neutralText: `${side.coachName} menggeser keseimbangan lini tengah demi menjaga stabilitas permainan.`,
      negativeText: `Pergeseran posisi yang kaku membuat transisi balik ${side.clubName} melambat drastis selepas jeda.`,
    });
  } else {
    list.push({
      minute: 46,
      orderType: 'HALFTIME_ADJUSTMENT',
      triggerTag: 'Membaca Ritme Laga',
      orderLabel: 'Variasi Poros Gelandang',
      positiveText: `Rotasi poros gelandang dari ${side.coachName} memberi kendali bola lebih bersih untuk ${side.clubName}.`,
      neutralText: `Penyesuaian ${side.coachName} saat turun minum menjaga laga tetap berimbang tanpa celah berarti.`,
      negativeText: `Instruksi perpindahan posisi terlalu rumit dan sempat memicu miskomunikasi di lini tengah ${side.clubName}.`,
    });
  }

  // 3. Penyegaran tenaga / kebugaran menurun (menit 58–74)
  if (side.lowStaminaCount >= 2 || side.avgStamina < 70 || side.subsUsed > 0) {
    list.push({
      minute: pickMin(60, 14, 'FRESH_LEGS'),
      orderType: 'FRESH_LEGS_SUB',
      triggerTag:
        side.lowStaminaCount >= 2 ? 'Kelelahan Skuad' : 'Suntikan Energi Baru',
      orderLabel: 'Penyegaran Kaki & Transisi Cepat',
      positiveText: `Pergantian waktu yang jitu dari ${side.coachName}! Energi segar membuat ${side.clubName} kembali dominan di sepertiga akhir.`,
      neutralText: `${side.coachName} menyegarkan komposisi lapangan, namun tempo duel masih berjalan datar.`,
      negativeText: `Perubahan personel dari ${side.coachName} belum menyatu dan sempat memecah koordinasi lini belakang ${side.clubName}.`,
    });
  }

  // 4. Momen krusial akhir laga (menit 75–88)
  if (diff < 0) {
    list.push({
      minute: pickMin(76, 11, 'LATE_PUSH'),
      orderType: 'MENTALITY_PUSH',
      triggerTag: 'Mengejar Ketertinggalan',
      orderLabel: 'All-Out Menyerang',
      positiveText: `Keberanian ${side.coachName} menggempur total sukses mengurung pertahanan lawan dan melahirkan tekanan bertubi-tubi.`,
      neutralText: `${side.coachName} memerintahkan seluruh lini naik lebih tinggi, namun lawan bertahan rapat hingga menit akhir.`,
      negativeText: `Pendekatan terlalu terbuka dari ${side.coachName} membuat lini belakang ${side.clubName} rentan serangan balik cepat.`,
    });
  } else if (diff >= 1) {
    list.push({
      minute: pickMin(78, 10, 'LATE_LOCK'),
      orderType: 'DEFENSIVE_LOCK',
      triggerTag: 'Menit Akhir Krusial',
      orderLabel: 'Rapatkan Blok Pertahanan',
      positiveText: `Disiplin blok rendah racikan ${side.coachName} sukses mematikan seluruh umpan terobosan lawan hingga peluit akhir.`,
      neutralText: `${side.coachName} menarik garis pertahanan lebih dalam guna meminimalisasi risiko di menit krusial.`,
      negativeText: `Menarik mundur terlalu cepat justru mengundang gelombang tekanan lawan ke jantung pertahanan ${side.clubName}.`,
    });
  }

  // 5. Potensi protes emosional pelatih saat rivalitas memanas / drama VAR / tertinggal
  const shouldTriggerProtest =
    (hasVarDrama || rivalryHeat >= 0.45 || (diff < 0 && side.yellowCards >= 2)) &&
    getSeededUnitFloat(seedKey, `${side.clubId}_PROTEST_CHECK`) <
      0.34 + rivalryHeat * 0.25 + (hasVarDrama ? 0.2 : 0);

  if (shouldTriggerProtest) {
    list.push({
      minute: pickMin(54, 30, 'PROTEST'),
      orderType: 'TACTICAL_PROTEST',
      triggerTag: hasVarDrama ? 'Ketegangan Keputusan Wasit' : 'Tensi Pinggir Lapangan',
      orderLabel: 'Protes Keras dari Area Teknik',
      positiveText: `Reaksi keras ${side.coachName} justru memantik api semangat skuad ${side.clubName} untuk memenangkan setiap duel.`,
      neutralText: `${side.coachName} sempat menyampaikan keberatan keras kepada ofisial keempat sebelum kembali fokus mengatur tim.`,
      negativeText: `Emosi ${side.coachName} di pinggir lapangan merusak fokus pemain ${side.clubName} dan mengundang sorotan tajam wasit.`,
    });
  }

  return list.sort((a, b) => a.minute - b.minute).slice(0, 4);
}

export function generateAutonomousCoachDirectives(params: {
  home: CoachDirectiveSideInput;
  away: CoachDirectiveSideInput;
  rivalryHeat?: number;
  supporterAtmosphere?: number;
  weatherCondition?: string;
  hasVarDrama?: boolean;
  matchSeed?: number;
  refereeName?: string;
  refereeCoachToleranceDelta?: number;
}): CoachDirectivesMatchSummary {
  const {
    home,
    away,
    rivalryHeat = 0,
    supporterAtmosphere = 72,
    weatherCondition = '',
    hasVarDrama = false,
    matchSeed,
    refereeName,
    refereeCoachToleranceDelta = 0,
  } = params;

  const baseSeed =
    typeof matchSeed === 'number' && matchSeed > 0
      ? matchSeed
      : Math.abs(
          Array.from(`${home.clubId}:${away.clubId}:${home.goalsFor}-${away.goalsFor}`).reduce(
            (acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0,
            17
          )
        ) + 1;

  const wLower = weatherCondition.toLowerCase();
  const weatherPenalty =
    wLower.includes('badai') || wLower.includes('deras') || wLower.includes('salju')
      ? 0.9
      : wLower.includes('hujan') || wLower.includes('basah')
        ? 0.45
        : 0;

  const directives: CoachMatchDirectiveEntry[] = [];

  const runSide = (side: CoachDirectiveSideInput, sideTag: 'HOME' | 'AWAY') => {
    const isAssistantFallback = (side.touchlineBanRemaining ?? 0) > 0;
    const candidates = buildCandidatesForSide({
      side,
      rivalryHeat,
      hasVarDrama,
      seedKey: baseSeed,
    });

    let bookedCount = 0;
    let sentOff = false;

    candidates.forEach((cand, idx) => {
      if (sentOff && cand.orderType === 'TACTICAL_PROTEST') return;

      const successProb = computeCoachSuccessProbability({
        side,
        orderType: cand.orderType,
        rivalryHeat,
        supporterAtmosphere,
        weatherPenalty,
        isAssistantFallback,
      });

      const roll = getSeededUnitFloat(baseSeed, `${sideTag}_${cand.orderType}_${idx}`);
      const negativeThreshold = clamp(1 - successProb - 0.19, 0.14, 0.62);

      let outcomeTone: CoachDirectiveOutcomeTone = 'NETRAL';
      if (roll < successProb) {
        outcomeTone = 'POSITIF';
      } else if (roll > successProb + 0.18 || (cand.orderType === 'TACTICAL_PROTEST' && roll > 0.35)) {
        outcomeTone = 'NEGATIF';
      } else if (negativeThreshold > 0.42 && roll > 0.52) {
        outcomeTone = 'NEGATIF';
      }

      const actorName = isAssistantFallback
        ? `Asisten Pelatih (${side.clubName})`
        : side.coachName;

      let coachBooked = false;
      let coachSentOff = false;
      let refereeConflict = false;
      if (cand.orderType === 'TACTICAL_PROTEST') {
        refereeConflict = outcomeTone !== 'POSITIF' || rivalryHeat >= 0.4 || hasVarDrama || refereeCoachToleranceDelta <= -0.1;
        const cardRoll = getSeededUnitFloat(baseSeed, `${sideTag}_COACHCARD_${idx}`);
        const cardThreshold = clamp(0.68 - refereeCoachToleranceDelta, 0.32, 0.92);
        if (!isAssistantFallback && outcomeTone === 'NEGATIF' && cardRoll < cardThreshold) {
          coachBooked = true;
          bookedCount += 1;
          if (bookedCount >= 2 || cardRoll < clamp(0.18 - refereeCoachToleranceDelta * 0.4, 0.08, 0.34)) {
            coachSentOff = true;
            sentOff = true;
          }
        }
      }

      let momentumDelta = 0;
      let moraleDelta = 0;
      let cardRiskDelta = 0;
      let staminaDrainDelta = 0;
      let attackBonusDelta = 0;
      let defenseBonusDelta = 0;

      if (outcomeTone === 'POSITIF') {
        momentumDelta = cand.orderType === 'HALFTIME_ADJUSTMENT' ? 10 : 7;
        moraleDelta = 2;
        attackBonusDelta =
          cand.orderType === 'MENTALITY_PUSH' || cand.orderType === 'PRESSING_TRAP' ? 2 : 1;
        defenseBonusDelta =
          cand.orderType === 'DEFENSIVE_LOCK' || cand.orderType === 'TEMPO_CALM' ? 2 : 1;
        staminaDrainDelta = cand.orderType === 'FRESH_LEGS_SUB' ? -3 : 0;
      } else if (outcomeTone === 'NEGATIF') {
        momentumDelta = cand.orderType === 'TACTICAL_PROTEST' ? -9 : -7;
        moraleDelta = -2;
        cardRiskDelta =
          cand.orderType === 'PRESSING_TRAP' || cand.orderType === 'TACTICAL_PROTEST' ? 1.25 : 0.8;
        staminaDrainDelta =
          cand.orderType === 'PRESSING_TRAP' || cand.orderType === 'MENTALITY_PUSH' ? 3 : 1;
        attackBonusDelta = -1;
        defenseBonusDelta = cand.orderType === 'MENTALITY_PUSH' ? -2 : -1;
      } else {
        momentumDelta = 1;
      }

      let narrative =
        outcomeTone === 'POSITIF'
          ? cand.positiveText
          : outcomeTone === 'NEGATIF'
            ? cand.negativeText
            : cand.neutralText;

      if (isAssistantFallback) {
        narrative = `Karena pelatih utama menjalani sanksi tribun, ${actorName} mengambil alih instruksi. ${narrative}`;
      }
      if (coachSentOff) {
        narrative += ` Wasit ${refereeName ? `${refereeName} ` : ''}mengusir ${side.coachName} ke tribun setelah protes tak terkendali.`;
      } else if (coachBooked) {
        narrative += ` Wasit ${refereeName ? `${refereeName} ` : ''}mengacungkan kartu kuning peringatan kepada ${side.coachName}.`;
      }

      directives.push({
        id: `DIR_${sideTag}_${cand.minute}_${idx}`,
        minute: cand.minute,
        side: sideTag,
        clubId: side.clubId,
        clubName: side.clubName,
        coachName: actorName,
        isAssistantFallback,
        orderType: cand.orderType,
        triggerTag: cand.triggerTag,
        orderLabel: cand.orderLabel,
        outcomeTone,
        headline: `${cand.minute}' · ${cand.orderLabel} (${side.clubName})`,
        narrative,
        internalImpact: {
          momentumDelta,
          moraleDelta,
          cardRiskDelta,
          staminaDrainDelta,
          attackBonusDelta,
          defenseBonusDelta,
          coachBooked,
          coachSentOff,
          refereeConflict,
        },
      });
    });
  };

  runSide(home, 'HOME');
  runSide(away, 'AWAY');

  directives.sort((a, b) => a.minute - b.minute);

  const homeDirs = directives.filter((d) => d.side === 'HOME');
  const awayDirs = directives.filter((d) => d.side === 'AWAY');

  return {
    directives,
    homePositiveCount: homeDirs.filter((d) => d.outcomeTone === 'POSITIF').length,
    homeNeutralCount: homeDirs.filter((d) => d.outcomeTone === 'NETRAL').length,
    homeNegativeCount: homeDirs.filter((d) => d.outcomeTone === 'NEGATIF').length,
    awayPositiveCount: awayDirs.filter((d) => d.outcomeTone === 'POSITIF').length,
    awayNeutralCount: awayDirs.filter((d) => d.outcomeTone === 'NETRAL').length,
    awayNegativeCount: awayDirs.filter((d) => d.outcomeTone === 'NEGATIF').length,
    homeNetMomentum: homeDirs.reduce((s, d) => s + d.internalImpact.momentumDelta, 0),
    awayNetMomentum: awayDirs.reduce((s, d) => s + d.internalImpact.momentumDelta, 0),
    homeNetMorale: homeDirs.reduce((s, d) => s + d.internalImpact.moraleDelta, 0),
    awayNetMorale: awayDirs.reduce((s, d) => s + d.internalImpact.moraleDelta, 0),
    homeCoachBooked: homeDirs.some((d) => d.internalImpact.coachBooked),
    homeCoachSentOff: homeDirs.some((d) => d.internalImpact.coachSentOff),
    awayCoachBooked: awayDirs.some((d) => d.internalImpact.coachBooked),
    awayCoachSentOff: awayDirs.some((d) => d.internalImpact.coachSentOff),
    hadCoachRefereeConflict: directives.some((d) => d.internalImpact.refereeConflict),
  };
}
