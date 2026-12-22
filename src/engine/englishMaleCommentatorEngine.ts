// ============================================================================
// EXPRESSIVE MALE ENGLISH COMMENTATOR & STADIUM AUDIO ENGINE
// Game: Quantum Pitch: Football Tactic Sim | Developer: RIP: Rest in Passive
// File: src/engine/englishMaleCommentatorEngine.ts
// ============================================================================

export type MatchCommentaryEmotion =
  | 'CALM_BUILDUP'
  | 'TACTICAL_CHANCE'
  | 'EXCITED_GOAL'
  | 'DRAMATIC_SAVE'
  | 'CARD_CONTROVERSY'
  | 'FULLTIME_VERDICT';

const MALE_ENGLISH_VOICE_HINTS = [
  'google uk english male',
  'daniel',
  'arthur',
  'ryan',
  'oliver',
  'george',
  'james',
  'male',
  'david',
  'mark',
  'alex',
  'guy',
  'christopher',
  'en-gb',
];

const FEMALE_VOICE_EXCLUSIONS = [
  'female',
  'woman',
  'samantha',
  'victoria',
  'karen',
  'moira',
  'fiona',
  'tessa',
  'kate',
  'serena',
  'susan',
  'zira',
  'hazel',
];

let cachedMaleEnglishVoice: SpeechSynthesisVoice | null = null;
let isCommentaryMuted = false;

/**
 * 1. MEMILIH SUARA PRIA BERBAHASA INGGRIS PALING EKSPRESIF DI PERANGKAT
 */
export function selectBestMaleEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return cachedMaleEnglishVoice;

  const englishVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('en')
  );
  if (englishVoices.length === 0) return null;

  let bestVoice = englishVoices[0];
  let bestScore = -999;

  for (const v of englishVoices) {
    const nameLower = v.name.toLowerCase();
    const langLower = v.lang.toLowerCase();
    let score = 0;

    if (langLower.includes('en-gb')) score += 25; // Aksen komentator sepak bola Inggris
    if (v.localService) score += 10; // Siap 100% offline tanpa internet

    for (let i = 0; i < MALE_ENGLISH_VOICE_HINTS.length; i++) {
      if (nameLower.includes(MALE_ENGLISH_VOICE_HINTS[i])) {
        score += 40 - i;
      }
    }

    for (const bad of FEMALE_VOICE_EXCLUSIONS) {
      if (nameLower.includes(bad)) {
        score -= 80;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestVoice = v;
    }
  }

  cachedMaleEnglishVoice = bestVoice;
  return bestVoice;
}

export function setEnglishCommentaryMuted(muted: boolean): void {
  isCommentaryMuted = muted;
  if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Abaikan jika WebView tidak mendukung cancel saat transisi
    }
  }
}

export function getEnglishCommentaryMuted(): boolean {
  return isCommentaryMuted;
}

/**
 * 2. MENGUCAPKAN KOMENTAR BAHASA INGGRIS DENGAN INTONASI PRIA EKSPRESIF
 */
export function speakExpressiveEnglishCommentary(params: {
  englishLine: string;
  emotion: MatchCommentaryEmotion;
  playbackSpeed?: 1 | 2 | 3;
}): void {
  if (
    isCommentaryMuted ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return;
  }

  const { englishLine, emotion, playbackSpeed = 1 } = params;
  if (!englishLine.trim()) return;

  const synth = window.speechSynthesis;

  // Pada kecepatan 3x, hanya ucapkan momen penting agar audio tidak menumpuk
  if (
    playbackSpeed === 3 &&
    emotion !== 'EXCITED_GOAL' &&
    emotion !== 'FULLTIME_VERDICT' &&
    emotion !== 'CARD_CONTROVERSY'
  ) {
    return;
  }

  if (emotion === 'EXCITED_GOAL' || emotion === 'FULLTIME_VERDICT') {
    try {
      synth.cancel();
    } catch {
      // Abaikan jika WebView menolak cancel
    }
  } else if (synth.speaking) {
    return;
  }

  const utterance = new SpeechSynthesisUtterance(englishLine);
  const maleVoice = selectBestMaleEnglishVoice();
  if (maleVoice) {
    utterance.voice = maleVoice;
    utterance.lang = maleVoice.lang;
  } else {
    utterance.lang = 'en-GB';
  }

  // Profil intonasi ekspresif suara pria sesuai emosi kejadian di lapangan
  const speedBoost = playbackSpeed === 2 ? 1.08 : playbackSpeed === 3 ? 1.15 : 1.0;

  switch (emotion) {
    case 'EXCITED_GOAL':
      utterance.pitch = 1.06; // Nada naik bersemangat khas gol
      utterance.rate = Math.min(1.32, 1.16 * speedBoost);
      utterance.volume = 1.0;
      break;
    case 'DRAMATIC_SAVE':
      utterance.pitch = 1.02;
      utterance.rate = Math.min(1.28, 1.12 * speedBoost);
      utterance.volume = 0.96;
      break;
    case 'CARD_CONTROVERSY':
      utterance.pitch = 0.88; // Nada berat & tegas
      utterance.rate = Math.min(1.22, 1.04 * speedBoost);
      utterance.volume = 0.95;
      break;
    case 'FULLTIME_VERDICT':
      utterance.pitch = 0.94;
      utterance.rate = 1.02;
      utterance.volume = 1.0;
      break;
    case 'TACTICAL_CHANCE':
      utterance.pitch = 0.98;
      utterance.rate = Math.min(1.25, 1.09 * speedBoost);
      utterance.volume = 0.92;
      break;
    default:
      utterance.pitch = 0.9; // Karakter vokal pria bariton tenang
      utterance.rate = Math.min(1.2, 1.03 * speedBoost);
      utterance.volume = 0.88;
      break;
  }

  try {
    synth.speak(utterance);
  } catch {
    // Abaikan jika speechSynthesis diblokir sebelum interaksi sentuh
  }
}

/**
 * 3. GENERATOR KALIMAT KOMENTAR BAHASA INGGRIS EKSPRESIF DARI KEJADIAN LAGA
 */
export function buildExpressiveEnglishMatchLine(params: {
  minute: number;
  eventType:
    | 'KICKOFF'
    | 'GOAL'
    | 'SAVE'
    | 'MISS'
    | 'DRIBBLE_RUN'
    | 'TACKLE'
    | 'YELLOW_CARD'
    | 'RED_CARD'
    | 'HALFTIME'
    | 'FULLTIME';
  playerName: string;
  clubName: string;
  homeName: string;
  awayName: string;
  homeGoals: number;
  awayGoals: number;
}): { englishLine: string; emotion: MatchCommentaryEmotion } {
  const {
    minute,
    eventType,
    playerName,
    clubName,
    homeName,
    awayName,
    homeGoals,
    awayGoals,
  } = params;

  switch (eventType) {
    case 'KICKOFF':
      return {
        englishLine: `And we are underway! ${homeName} against ${awayName}, both managers looking to stamp their authority early on.`,
        emotion: 'TACTICAL_CHANCE',
      };
    case 'GOAL':
      return {
        englishLine:
          minute >= 85
            ? `GOAL! UNBELIEVABLE DRAMA IN THE ${minute}TH MINUTE! ${playerName} buries it for ${clubName}! ${homeGoals} to ${awayGoals}!`
            : `WHAT A STRIKE! GOAL FOR ${clubName.toUpperCase()}! ${playerName} finds the back of the net in minute ${minute}!`,
        emotion: 'EXCITED_GOAL',
      };
    case 'SAVE':
      return {
        englishLine: `OH, WHAT A REFLEX SAVE! ${playerName} denies a certain goal with a brilliant stop!`,
        emotion: 'DRAMATIC_SAVE',
      };
    case 'DRIBBLE_RUN':
      return {
        englishLine: `Brilliant footwork by ${playerName}, gliding past his marker to open up space in the final third!`,
        emotion: 'TACTICAL_CHANCE',
      };
    case 'TACKLE':
      return {
        englishLine: `Timed to perfection! ${playerName} steps in with a commanding challenge to break up the counterattack.`,
        emotion: 'CALM_BUILDUP',
      };
    case 'YELLOW_CARD':
      return {
        englishLine: `The referee reaches into his pocket—yellow card shown to ${playerName} for a late challenge.`,
        emotion: 'CARD_CONTROVERSY',
      };
    case 'RED_CARD':
      return {
        englishLine: `IT IS A RED CARD! ${playerName} is sent off! That changes the entire complexion of this match!`,
        emotion: 'CARD_CONTROVERSY',
      };
    case 'HALFTIME':
      return {
        englishLine: `That brings the first half to a close. At the break, it is ${homeName} ${homeGoals}, ${awayName} ${awayGoals}.`,
        emotion: 'CALM_BUILDUP',
      };
    case 'FULLTIME':
      return {
        englishLine: `Full time! The final whistle blows: ${homeName} ${homeGoals}, ${awayName} ${awayGoals}. What a tactical battle!`,
        emotion: 'FULLTIME_VERDICT',
      };
    default:
      return {
        englishLine: `${playerName} fires from distance for ${clubName}, just whistling wide of the upright!`,
        emotion: 'TACTICAL_CHANCE',
      };
  }
}
