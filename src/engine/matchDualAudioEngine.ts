// ============================================================================
// DUAL MATCH AUDIO ENGINE (1X TTS COMMENTATOR + 2X/3X STADIUM SFX + CLEANUP)
// File: src/engine/matchDualAudioEngine.ts
// ============================================================================

import { LiveMatchTimelineEvent } from './quantumEngine';
import {
  buildExpressiveEnglishMatchLine,
  MatchCommentaryEmotion,
  selectBestMaleEnglishVoice,
  setEnglishCommentaryMuted,
  speakExpressiveEnglishCommentary,
} from './englishMaleCommentatorEngine';
import type { CommentaryIntensity } from '../data/matchCommentary100Engine';

export type MatchAudioPlaybackSpeed = 1 | 2 | 3;
export type EnglishMatchCueType = Parameters<
  typeof buildExpressiveEnglishMatchLine
>[0]['eventType'];

export interface MatchAudioEventContext {
  homeName?: string;
  awayName?: string;
  clubName?: string;
  playerName?: string;
  englishCueType?: EnglishMatchCueType;
  expressiveEnglishLine?: string;
  commentaryIntensity?: CommentaryIntensity;
}

function sanitizeCommentaryForSpeech(rawText: string): string {
  return rawText
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '') // Hapus emoji
    .replace(/(\d+)\+(\d+)'/g, 'menit $1 tambahan $2,')
    .replace(/(\d+)'/g, 'menit $1,')
    .replace(/\b(\d+)\s*-\s*(\d+)\b/g, (_, a: string, b: string) =>
      a === b ? `${a} sama` : `${a} lawan ${b}`
    )
    .replace(/[•|[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

export class MatchDualAudioEngine {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crowdLoopSource: AudioBufferSourceNode | null = null;
  private crowdFilter: BiquadFilterNode | null = null;
  private crowdGain: GainNode | null = null;
  private sharedNoiseBuffer: AudioBuffer | null = null;

  private isMuted = false;
  private isPaused = false;
  private enableCommentary = true;
  private playbackSpeed: MatchAudioPlaybackSpeed = 1;
  private isDisposed = false;

  private isTtsSpeaking = false;
  private ttsWatchdogTimer: number | null = null;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private lastSpokenEventId = '';
  private lastSfxTimestamp = 0;

  private readonly handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.cancelAllSpeech();
      this.suspendAudioContext();
    } else if (!this.isPaused && !this.isMuted && !this.isDisposed) {
      this.resumeAudioContext();
      this.syncAmbienceLevel();
    }
  };

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadPreferredVoice();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = () => {
          this.loadPreferredVoice();
        };
      }
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private loadPreferredVoice(): void {
    this.preferredVoice = selectBestMaleEnglishVoice();
  }

  /**
   * Dipanggil saat interaksi sentuh pengguna (Kick-off / ganti kecepatan / unmute)
   */
  public unlockFromUserGesture(): void {
    if (this.isDisposed || typeof window === 'undefined') return;

    if (!this.audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : 0.85;
        this.masterGain.connect(this.audioCtx.destination);
        this.sharedNoiseBuffer = this.createReusableNoiseBuffer(this.audioCtx, 2.0);
        this.startContinuousStadiumAmbience();
      }
    }

    if (this.audioCtx && this.audioCtx.state === 'suspended' && !this.isPaused) {
      void this.audioCtx.resume();
    }

    this.syncAmbienceLevel();
  }

  /**
   * Sinkronkan mode audio ganda ketika kecepatan berubah (1x <-> 2x <-> 3x)
   */
  public setPlaybackState(params: {
    speed: number;
    isPaused: boolean;
    isMuted: boolean;
    enableCommentary?: boolean;
  }): void {
    if (this.isDisposed) return;

    const normalizedSpeed: MatchAudioPlaybackSpeed =
      params.speed >= 3 ? 3 : params.speed >= 2 ? 2 : 1;
    const nextEnableCommentary = params.enableCommentary ?? true;

    const speedChanged = this.playbackSpeed !== normalizedSpeed;
    this.playbackSpeed = normalizedSpeed;
    this.isPaused = params.isPaused;
    this.isMuted = params.isMuted;
    this.enableCommentary = nextEnableCommentary;

    // Sinkronkan status mute komentator Inggris dengan mode audio & jeda
    setEnglishCommentaryMuted(
      params.isMuted || params.isPaused || !nextEnableCommentary
    );

    // Jika dijeda, dibisukan, mode suporter saja, atau berpindah kecepatan -> hentikan ucapan yang tertunda
    if (
      params.isPaused ||
      params.isMuted ||
      !nextEnableCommentary ||
      speedChanged
    ) {
      this.cancelAllSpeech();
    }

    if (this.masterGain && this.audioCtx) {
      const now = this.audioCtx.currentTime;
      this.masterGain.gain.setTargetAtTime(
        params.isMuted || params.isPaused ? 0.0001 : 0.85,
        now,
        0.04
      );
    }

    if (params.isPaused || params.isMuted) {
      this.suspendAudioContext();
    } else {
      this.resumeAudioContext();
      this.syncAmbienceLevel();
    }
  }

  /**
   * Memutar audio untuk setiap kejadian lini masa baru sesuai mode aktif
   */
  public handleMatchEvent(
    event: LiveMatchTimelineEvent | null,
    context?: MatchAudioEventContext
  ): void {
    if (!event || this.isDisposed || this.isMuted || this.isPaused) return;
    if (event.id === this.lastSpokenEventId) return;
    this.lastSpokenEventId = event.id;

    this.unlockFromUserGesture();

    const isMajorEvent =
      event.type === 'GOAL' ||
      event.type === 'GOAL_SET_PIECE' ||
      event.type === 'RED_CARD' ||
      event.type === 'HALF_TIME' ||
      event.type === 'FULL_TIME';

    // 1. Jalankan SFX Stadion Web Audio sesuai kecepatan (1x, 2x, 3x)
    this.triggerEventStadiumSfx(event.type, isMajorEvent);

    // 2. Jalankan Komentator Pria Inggris Ekspresif bila mode komentator aktif
    if (this.enableCommentary) {
      const resolvedCueType = this.resolveEnglishCueType(event, context);
      const homeName = context?.homeName ?? 'Home';
      const awayName = context?.awayName ?? 'Away';
      const clubName =
        context?.clubName ?? (event.side === 'AWAY' ? awayName : homeName);
      const playerName =
        context?.playerName || event.primaryPlayerName || 'The midfielder';

      const customEnglishLine = context?.expressiveEnglishLine?.trim();
      let englishLine: string;
      let emotion: MatchCommentaryEmotion;

      if (customEnglishLine) {
        englishLine = customEnglishLine;
        if (resolvedCueType === 'GOAL') {
          emotion = 'EXCITED_GOAL';
        } else if (resolvedCueType === 'FULLTIME') {
          emotion = 'FULLTIME_VERDICT';
        } else if (resolvedCueType === 'SAVE') {
          emotion = 'DRAMATIC_SAVE';
        } else if (
          resolvedCueType === 'YELLOW_CARD' ||
          resolvedCueType === 'RED_CARD'
        ) {
          emotion = 'CARD_CONTROVERSY';
        } else if (context?.commentaryIntensity === 'CLIMAX') {
          emotion = 'EXCITED_GOAL';
        } else if (
          context?.commentaryIntensity === 'HIGH' ||
          resolvedCueType === 'KICKOFF' ||
          resolvedCueType === 'MISS' ||
          resolvedCueType === 'DRIBBLE_RUN'
        ) {
          emotion = 'TACTICAL_CHANCE';
        } else {
          emotion = 'CALM_BUILDUP';
        }
      } else {
        const built = buildExpressiveEnglishMatchLine({
          minute: event.minute,
          eventType: resolvedCueType,
          playerName,
          clubName,
          homeName,
          awayName,
          homeGoals: event.homeScoreAfter,
          awayGoals: event.awayScoreAfter,
        });
        englishLine = built.englishLine;
        emotion = built.emotion;
      }

      setEnglishCommentaryMuted(false);
      speakExpressiveEnglishCommentary({
        englishLine,
        emotion,
        playbackSpeed: this.playbackSpeed,
      });
    } else {
      // Pada mode suporter saja, naikkan gelombang sorak atmosfer stadion saat peluang/gol terjadi
      this.swellStadiumCrowd(isMajorEvent ? 0.42 : 0.28, isMajorEvent ? 1.8 : 0.9);
    }

    if (this.playbackSpeed >= 2) {
      this.swellStadiumCrowd(isMajorEvent ? 0.42 : 0.28, isMajorEvent ? 1.8 : 0.9);
    }
  }

  private resolveEnglishCueType(
    event: LiveMatchTimelineEvent,
    context?: MatchAudioEventContext
  ): EnglishMatchCueType {
    if (context?.englishCueType) return context.englishCueType;
    switch (event.type) {
      case 'GOAL':
      case 'GOAL_SET_PIECE':
        return 'GOAL';
      case 'SHOT_SAVED':
        return 'SAVE';
      case 'SHOT_OFF_TARGET':
        return 'MISS';
      case 'YELLOW_CARD':
        return 'YELLOW_CARD';
      case 'RED_CARD':
        return 'RED_CARD';
      case 'HALF_TIME':
        return 'HALFTIME';
      case 'FULL_TIME':
        return 'FULLTIME';
      default: {
        if (event.minute <= 1) return 'KICKOFF';
        const lower = (event.commentaryText ?? '').toLowerCase();
        if (
          lower.includes('dribble') ||
          lower.includes('giring') ||
          lower.includes('melewati') ||
          lower.includes('menusuk')
        ) {
          return 'DRIBBLE_RUN';
        }
        return 'TACKLE';
      }
    }
  }

  private speakCommentaryLine(text: string, isHighPriority: boolean): void {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      this.playbackSpeed !== 1 ||
      this.isMuted ||
      this.isPaused
    ) {
      return;
    }

    // Jika komentator masih berbicara dan kejadian ini rutin, lewati agar tidak menumpuk antrean
    if (this.isTtsSpeaking && !isHighPriority) {
      return;
    }

    // Kejadian besar (Gol / Kartu Merah / Peluit Akhir) langsung memotong kalimat sebelumnya
    if (this.isTtsSpeaking && isHighPriority) {
      this.cancelAllSpeech();
    }

    const cleanSpeech = sanitizeCommentaryForSpeech(text);
    if (!cleanSpeech) return;

    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    if (this.preferredVoice) {
      utterance.voice = this.preferredVoice;
      utterance.lang = this.preferredVoice.lang || 'id-ID';
    } else {
      utterance.lang = 'id-ID';
    }

    utterance.rate = isHighPriority ? 1.12 : 1.05;
    utterance.pitch = isHighPriority ? 1.12 : 1.0;
    utterance.volume = 0.95;

    utterance.onstart = () => {
      this.isTtsSpeaking = true;
    };

    const cleanupUtterance = () => {
      this.isTtsSpeaking = false;
      if (this.ttsWatchdogTimer !== null) {
        window.clearTimeout(this.ttsWatchdogTimer);
        this.ttsWatchdogTimer = null;
      }
    };

    utterance.onend = cleanupUtterance;
    utterance.onerror = cleanupUtterance;

    this.isTtsSpeaking = true;
    window.speechSynthesis.speak(utterance);

    // Pengaman anti-macet Chromium Android (maksimal 6.5 detik per kalimat)
    if (this.ttsWatchdogTimer !== null) {
      window.clearTimeout(this.ttsWatchdogTimer);
    }
    this.ttsWatchdogTimer = window.setTimeout(() => {
      this.cancelAllSpeech();
    }, 6500);
  }

  private cancelAllSpeech(): void {
    this.isTtsSpeaking = false;
    if (this.ttsWatchdogTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.ttsWatchdogTimer);
      this.ttsWatchdogTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan jika WebView tidak mendukung cancel saat transisi
      }
    }
  }

  private createReusableNoiseBuffer(
    ctx: AudioContext,
    durationSec: number
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish noise yang lembut untuk suara gemuruh penonton stadion
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < frameCount; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.18;
    }
    return buffer;
  }

  private startContinuousStadiumAmbience(): void {
    if (
      !this.audioCtx ||
      !this.masterGain ||
      !this.sharedNoiseBuffer ||
      this.crowdLoopSource
    ) {
      return;
    }

    const source = this.audioCtx.createBufferSource();
    source.buffer = this.sharedNoiseBuffer;
    source.loop = true;

    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.65;

    const gain = this.audioCtx.createGain();
    gain.gain.value = 0.08;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.crowdLoopSource = source;
    this.crowdFilter = filter;
    this.crowdGain = gain;
  }

  private syncAmbienceLevel(): void {
    if (!this.audioCtx || !this.crowdGain || !this.crowdFilter) return;
    const now = this.audioCtx.currentTime;
    // Pada 1x volume latar stadion halus (0.09) agar komentator jelas;
    // Pada 2x-3x volume atmosfer stadion dinaikkan (0.22)
    const targetGain = this.playbackSpeed === 1 ? 0.09 : 0.22;
    const targetFreq = this.playbackSpeed === 1 ? 390 : 520;
    this.crowdGain.gain.setTargetAtTime(targetGain, now, 0.15);
    this.crowdFilter.frequency.setTargetAtTime(targetFreq, now, 0.15);
  }

  private swellStadiumCrowd(peakGain: number, holdSec: number): void {
    if (!this.audioCtx || !this.crowdGain || !this.crowdFilter) return;
    const now = this.audioCtx.currentTime;
    const baseline = this.playbackSpeed === 1 ? 0.09 : 0.22;

    this.crowdGain.gain.cancelScheduledValues(now);
    this.crowdGain.gain.setTargetAtTime(peakGain, now, 0.08);
    this.crowdGain.gain.setTargetAtTime(baseline, now + holdSec, 0.35);

    this.crowdFilter.frequency.cancelScheduledValues(now);
    this.crowdFilter.frequency.setTargetAtTime(780, now, 0.08);
    this.crowdFilter.frequency.setTargetAtTime(
      this.playbackSpeed === 1 ? 390 : 520,
      now + holdSec,
      0.35
    );
  }

  private triggerEventStadiumSfx(
    eventType: LiveMatchTimelineEvent['type'],
    isMajorEvent: boolean
  ): void {
    if (!this.audioCtx || !this.masterGain) return;

    const nowMs = performance.now();
    // Cooldown anti-tumpuk saat kecepatan 3x
    const minGapMs = this.playbackSpeed === 3 ? 420 : 180;
    if (!isMajorEvent && nowMs - this.lastSfxTimestamp < minGapMs) {
      return;
    }
    this.lastSfxTimestamp = nowMs;

    if (eventType === 'GOAL' || eventType === 'GOAL_SET_PIECE') {
      this.playRefereeWhistle(0.28);
      this.swellStadiumCrowd(0.55, 2.4);
    } else if (eventType === 'HALF_TIME' || eventType === 'FULL_TIME') {
      this.playRefereeWhistle(0.45);
      this.swellStadiumCrowd(0.32, 1.4);
    } else if (eventType === 'RED_CARD' || eventType === 'YELLOW_CARD') {
      this.playRefereeWhistle(0.22);
    } else if (eventType === 'SHOT_SAVED' || eventType === 'SHOT_OFF_TARGET') {
      if (this.playbackSpeed >= 2) {
        this.playBallStrikeThud();
        this.swellStadiumCrowd(0.3, 0.85);
      }
    }
  }

  /**
   * Sintesis peluit wasit dengan pemutusan node otomatis di onended
   */
  private playRefereeWhistle(durationSec: number): void {
    if (!this.audioCtx || !this.masterGain) return;
    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2850, now);

    // Efek getar kacang di dalam peluit (34 Hz)
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(34, now);
    lfoGain.gain.setValueAtTime(65, now);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + durationSec + 0.02);
    lfo.stop(now + durationSec + 0.02);

    osc.onended = () => {
      osc.disconnect();
      lfo.disconnect();
      lfoGain.disconnect();
      env.disconnect();
    };
  }

  /**
   * Sintesis dentuman tendangan bola singkat (120ms) yang langsung dibersihkan
   */
  private playBallStrikeThud(): void {
    if (!this.audioCtx || !this.masterGain) return;
    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);

    env.gain.setValueAtTime(0.22, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.14);

    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
  }

  private suspendAudioContext(): void {
    if (this.audioCtx && this.audioCtx.state === 'running') {
      void this.audioCtx.suspend();
    }
  }

  private resumeAudioContext(): void {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
  }

  /**
   * Pembersihan memori permanen saat pertandingan selesai atau layar ditutup
   */
  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;

    setEnglishCommentaryMuted(true);
    this.cancelAllSpeech();

    if (typeof document !== 'undefined') {
      document.removeEventListener(
        'visibilitychange',
        this.handleVisibilityChange
      );
    }

    if (this.crowdLoopSource) {
      try {
        this.crowdLoopSource.stop();
        this.crowdLoopSource.disconnect();
      } catch {
        // Abaikan jika sudah berhenti
      }
      this.crowdLoopSource = null;
    }

    if (this.crowdFilter) {
      this.crowdFilter.disconnect();
      this.crowdFilter = null;
    }

    if (this.crowdGain) {
      this.crowdGain.disconnect();
      this.crowdGain = null;
    }

    if (this.masterGain) {
      this.masterGain.disconnect();
      this.masterGain = null;
    }

    this.sharedNoiseBuffer = null;

    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}
