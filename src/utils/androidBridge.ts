// ============================================================================
// ANDROID NATIVE BRIDGE — OFFLINE STORAGE, HARDWARE BACK, & LIFECYCLE
// Aman untuk preview Google AI Studio & aktif penuh saat dibuild ke APK
// ============================================================================

import {
  assignProportionalClubCbaContracts,
  buildClubProportionalFinances,
  CBA_CONSTANTS,
  createDefaultDraftPicks,
  enrichCoachBaselineFields,
  enrichPlayerBaselineFields,
  estimateFairMarketSalary,
  resolveClubIdentityProfile,
  resolveClubMarketTier,
} from '../engine/cbaCapAndDraftEngine';
import {
  ensureClubAtmosphereState,
  type ClubAtmosphereState,
} from '../engine/narrativeAdapter';
import {
  loadCareerStateOffline,
  saveCareerStateOffline,
} from '../engine/offlineSaveStorage';
import {
  ensureIndexedDbReady,
  idbGetCached,
  idbGetItem,
  idbRemoveCached,
  idbRemoveItem,
  idbSetCached,
  idbSetItem,
  LEGACY_CAREER_STORAGE_KEYS,
} from './indexedDbStorage';
import {
  selectBestMaleEnglishVoice,
  setEnglishCommentaryMuted,
  speakExpressiveEnglishCommentary,
} from '../engine/englishMaleCommentatorEngine';
import {
  computePositionAwareOverall,
  type ClubEntity,
  type DynastyPlayerEntity,
  type TacticalPosition,
} from '../types/dynasty';
import type { Player } from '../engine/quantumEngine';
import {
  deriveInitialCoachTraits,
  deriveInitialPlayerTraits,
  deriveInitialPresidentTraits,
  type DynamicTrait,
} from '../engine/dynamicTraitsAndSalaryEngine';

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    App?: {
      addListener: (
        eventName: string,
        callback: (data: { canGoBack?: boolean; isActive?: boolean }) => void
      ) => Promise<{ remove: () => void }>;
      exitApp: () => Promise<void>;
    };
    StatusBar?: {
      setBackgroundColor: (opts: { color: string }) => Promise<void>;
      setStyle: (opts: { style: 'DARK' | 'LIGHT' }) => Promise<void>;
    };
    Preferences?: {
      set: (opts: { key: string; value: string }) => Promise<void>;
      get: (opts: { key: string }) => Promise<{ value: string | null }>;
      remove: (opts: { key: string }) => Promise<void>;
    };
    TextToSpeech?: NativeTextToSpeechPlugin;
  };
}

// ============================================================================
// GOOGLE MALE EXPRESSIVE COMMENTATOR & CONTINUOUS MALE SUPPORTER AUDIO
// 100% Offline • Auto-Ducking Crowd Ambience • Male Chant & Drum Synthesis
// ============================================================================

export type CommentaryVoiceEmotion =
  | 'EXCITED_GOAL'
  | 'DRAMATIC_SAVE'
  | 'URGENT_CARD'
  | 'ANALYTICAL_TACTICS'
  | 'CALM_FLOW';

export type MatchAudioMode = 'LENGKAP' | 'SUPORTER_SAJA' | 'SENYAP';

export type StadiumSfxType =
  | 'WHISTLE_SHORT'
  | 'WHISTLE_LONG'
  | 'GOAL_ROAR'
  | 'NEAR_MISS_GASP';

interface NativeTtsVoiceInfo {
  voiceURI?: string;
  name?: string;
  lang?: string;
}

interface NativeTextToSpeechPlugin {
  speak: (options: {
    text: string;
    lang?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    voice?: number;
    category?: string;
  }) => Promise<void>;
  stop: () => Promise<void>;
  getSupportedVoices?: () => Promise<{ voices: NativeTtsVoiceInfo[] }>;
}

function getCapacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

function getNativeTtsPlugin(): NativeTextToSpeechPlugin | undefined {
  return getCapacitor()?.Plugins?.TextToSpeech;
}

export function isRunningOnAndroidApk(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform && cap.isNativePlatform());
}

/**
 * Mengatur tampilan Status Bar Android agar menyatu dengan tema gelap game
 */
export async function initAndroidStatusBar(hexColor = '#020617'): Promise<void> {
  const statusBar = getCapacitor()?.Plugins?.StatusBar;
  if (!statusBar) return;
  try {
    await statusBar.setBackgroundColor({ color: hexColor });
    await statusBar.setStyle({ style: 'DARK' });
  } catch {
    // Abaikan jika dijalankan di lingkungan non-native
  }
}

/**
 * Menangani tombol Back fisik / gestur kembali di HP Android
 * agar tidak langsung menutup aplikasi saat user masih di menu dalam
 */
export function registerAndroidBackButton(onBackPressed: () => void): () => void {
  const appPlugin = getCapacitor()?.Plugins?.App;
  if (!appPlugin) return () => {};

  let cleanupFn: (() => void) | null = null;
  appPlugin
    .addListener('backButton', () => {
      onBackPressed();
    })
    .then((handle) => {
      cleanupFn = () => handle.remove();
    })
    .catch(() => {});

  return () => {
    if (cleanupFn) cleanupFn();
  };
}

/**
 * Menjeda simulasi pertandingan otomatis saat user menekan tombol Home / pindah aplikasi
 */
export function registerAndroidAppStateListener(
  onStateChange: (isActive: boolean) => void
): () => void {
  const appPlugin = getCapacitor()?.Plugins?.App;
  if (!appPlugin) return () => {};

  let cleanupFn: (() => void) | null = null;
  appPlugin
    .addListener('appStateChange', (state) => {
      onStateChange(Boolean(state.isActive));
    })
    .then((handle) => {
      cleanupFn = () => handle.remove();
    })
    .catch(() => {});

  return () => {
    if (cleanupFn) cleanupFn();
  };
}

export async function exitAndroidApp(): Promise<void> {
  const appPlugin = getCapacitor()?.Plugins?.App;
  if (appPlugin?.exitApp) {
    await appPlugin.exitApp();
  }
}

// ============================================================================
// NATURAL MALE COMMENTATOR (1x ONLY) + SPEED-AWARE SUPPORTER & SFX (2x / 3x)
// ============================================================================

const VERIFIED_MALE_KEYWORDS = [
  'google uk english male',
  'en-gb-x-gbd',
  'en-gb-x-rjs',
  'en-gb-x-fis',
  'google us english male',
  'en-us-x-tpd',
  'en-us-x-iol',
  'en-us-x-iom',
  'daniel',
  'arthur',
  'oliver',
  'george',
  'ryan',
  'james',
  'david',
  'male',
];

const KNOWN_FEMALE_KEYWORDS = [
  'female',
  'gba',
  'gbc',
  'gbg',
  'sfg',
  'tpc',
  'tpf',
  'samantha',
  'victoria',
  'karen',
  'moira',
  'zira',
  'aria',
  'jenny',
];

let cachedNativeMaleVoiceIndex: number | undefined;
let nativeVoiceChecked = false;
let cachedWebMaleVoice: SpeechSynthesisVoice | null = null;
let activeSpeechToken = 0;

async function resolveNativeMaleVoiceIndex(): Promise<number | undefined> {
  if (nativeVoiceChecked) return cachedNativeMaleVoiceIndex;
  nativeVoiceChecked = true;

  const plugin = getNativeTtsPlugin();
  if (!plugin?.getSupportedVoices) return undefined;

  try {
    const { voices } = await plugin.getSupportedVoices();
    if (!Array.isArray(voices)) return undefined;

    for (const kw of VERIFIED_MALE_KEYWORDS) {
      const idx = voices.findIndex((v) => {
        const sig = `${v.name ?? ''} ${v.voiceURI ?? ''}`.toLowerCase();
        return (
          sig.includes(kw) && !KNOWN_FEMALE_KEYWORDS.some((f) => sig.includes(f))
        );
      });
      if (idx !== -1) {
        cachedNativeMaleVoiceIndex = idx;
        return idx;
      }
    }
  } catch {
    // Abaikan jika gagal membaca daftar suara native
  }
  return undefined;
}

export function initCommentatorMaleVoicePool(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  const pickMaleVoice = () => {
    const preferred = selectBestMaleEnglishVoice();
    if (preferred) {
      cachedWebMaleVoice = preferred;
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;

    for (const kw of VERIFIED_MALE_KEYWORDS) {
      const found = voices.find((v) => {
        const sig = `${v.name} ${v.voiceURI}`.toLowerCase();
        return (
          sig.includes(kw) && !KNOWN_FEMALE_KEYWORDS.some((f) => sig.includes(f))
        );
      });
      if (found) {
        cachedWebMaleVoice = found;
        return;
      }
    }

    const neutralEn = voices.find((v) => {
      const lang = v.lang.toLowerCase();
      const sig = `${v.name} ${v.voiceURI}`.toLowerCase();
      return (
        lang.startsWith('en') &&
        !KNOWN_FEMALE_KEYWORDS.some((f) => sig.includes(f))
      );
    });

    cachedWebMaleVoice = neutralEn || voices[0] || null;
  };

  pickMaleVoice();
  window.speechSynthesis.onvoiceschanged = pickMaleVoice;
}

// ============================================================================
// STADIUM AUDIO ENGINE (SUPORTER, DRUM TRIBUN, PELUIT, & SORAK GOL)
// ============================================================================

class StadiumAudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private chantTimerId: number | null = null;
  private isAmbienceActive = false;
  private isSpeaking = false;
  private crowdBaseGain = 0.25;
  private chantTick = 0;
  private isDerbyMatch = false;
  private currentSpeed = 1;
  private activeTimerSpeed = 0;

  public unlockAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    try {
      const silentBuf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silentBuf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // Abaikan
    }

    return this.ctx;
  }

  public startStadiumAmbience(
    fanaticism = 75,
    isDerby = false,
    playbackSpeed = 1
  ): void {
    const ctx = this.unlockAudioContext();
    if (!ctx) return;

    this.isDerbyMatch = isDerby;
    const nextSpeed = Math.max(1, playbackSpeed);
    const speedChanged = nextSpeed !== this.currentSpeed;
    this.currentSpeed = nextSpeed;
    const fanNorm = Math.max(20, Math.min(100, fanaticism)) / 100;
    this.crowdBaseGain = 0.22 + fanNorm * 0.12 + (isDerby ? 0.06 : 0);

    if (this.isAmbienceActive) {
      this.updateDucking();
      if (speedChanged || this.activeTimerSpeed !== this.currentSpeed) {
        this.restartChantTimer();
      }
      return;
    }

    this.isAmbienceActive = true;
    const now = ctx.currentTime;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(1.0, now);
    this.masterGain.connect(ctx.destination);

    // Loop gemuruh penonton stadion (4 detik seamless)
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;

      const swell = 0.78 + 0.22 * Math.sin((i / sampleRate) * Math.PI * 1.2);
      data[i] = Math.max(-1, Math.min(1, pink * 0.17 * swell));
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.Q.setValueAtTime(0.55, now);

    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.setValueAtTime(this.crowdBaseGain, now);

    src.connect(filter);
    filter.connect(this.crowdGain);
    this.crowdGain.connect(this.masterGain);
    src.start(now);
    this.crowdSource = src;

    this.chantTick = 0;
    this.playSupporterChantAndDrum();
    this.restartChantTimer();
  }

  public startAmbience(
    fanaticism = 75,
    isDerby = false,
    playbackSpeed = 1
  ): void {
    this.startStadiumAmbience(fanaticism, isDerby, playbackSpeed);
  }

  public updateCrowdIntensity(fanaticism: number, isDerby: boolean): void {
    this.isDerbyMatch = isDerby;
    const fanNorm = Math.max(20, Math.min(100, fanaticism)) / 100;
    this.crowdBaseGain = 0.22 + fanNorm * 0.12 + (isDerby ? 0.06 : 0);
    this.updateDucking();
  }

  private restartChantTimer(): void {
    if (this.chantTimerId !== null) {
      window.clearInterval(this.chantTimerId);
      this.chantTimerId = null;
    }
    this.activeTimerSpeed = this.currentSpeed;
    const intervalMs =
      this.currentSpeed >= 3 ? 1250 : this.currentSpeed >= 2 ? 1700 : 2400;
    this.chantTimerId = window.setInterval(() => {
      if (!this.isAmbienceActive) return;
      this.playSupporterChantAndDrum();
    }, intervalMs);
  }

  public setCommentatorSpeaking(speaking: boolean): void {
    this.isSpeaking = speaking;
    this.updateDucking();
  }

  private updateDucking(): void {
    if (!this.ctx || !this.crowdGain) return;
    const now = this.ctx.currentTime;
    const targetGain = this.isSpeaking
      ? this.crowdBaseGain * 0.52
      : this.crowdBaseGain;
    this.crowdGain.gain.cancelScheduledValues(now);
    this.crowdGain.gain.setTargetAtTime(targetGain, now, 0.15);
  }

  private playSupporterChantAndDrum(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const dest = this.masterGain ?? ctx.destination;
    const now = ctx.currentTime;

    const scale = this.isSpeaking ? 0.55 : this.isDerbyMatch ? 1.25 : 1.05;

    // Ketukan Drum Stadion
    [0, 0.32, 0.64].forEach((offset, idx) => {
      const drum = ctx.createOscillator();
      const gain = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(idx === 2 ? 125 : 108, now + offset);
      drum.frequency.exponentialRampToValueAtTime(44, now + offset + 0.17);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.26 * scale, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.23);

      drum.connect(gain);
      gain.connect(dest);
      drum.start(now + offset);
      drum.stop(now + offset + 0.25);
    });

    // Koor Vokal Suporter Pria Bariton ("O-LE! O-LE!")
    const melodyHz = [116.5, 130.8, 146.8, 130.8];
    const baseHz = melodyHz[this.chantTick % melodyHz.length];
    this.chantTick += 1;

    [-10, 0, 12].forEach((detune) => {
      const osc = ctx.createOscillator();
      const formant = ctx.createBiquadFilter();
      const vGain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseHz, now + 0.14);
      osc.detune.setValueAtTime(detune, now + 0.14);

      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(510, now + 0.14);
      formant.Q.setValueAtTime(2.6, now + 0.14);

      vGain.gain.setValueAtTime(0.001, now + 0.14);
      vGain.gain.exponentialRampToValueAtTime(0.085 * scale, now + 0.26);
      vGain.gain.exponentialRampToValueAtTime(0.06 * scale, now + 0.68);
      vGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

      osc.connect(formant);
      formant.connect(vGain);
      vGain.connect(dest);

      osc.start(now + 0.14);
      osc.stop(now + 1.03);
    });
  }

  public playSfx(
    kind: StadiumSfxType | 'TENSION_SWELL' | 'HEARTBEAT'
  ): void {
    const ctx = this.unlockAudioContext();
    if (!ctx) return;
    const dest = this.masterGain ?? ctx.destination;
    const now = ctx.currentTime;

    try {
      if (kind === 'WHISTLE_SHORT' || kind === 'WHISTLE_LONG') {
        const dur = kind === 'WHISTLE_LONG' ? 0.62 : 0.26;
        [2780, 2940].forEach((freq) => {
          const osc = ctx.createOscillator();
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          const g = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(42, now);
          lfoGain.gain.setValueAtTime(135, now);

          g.gain.setValueAtTime(0.001, now);
          g.gain.exponentialRampToValueAtTime(0.22, now + 0.025);
          g.gain.exponentialRampToValueAtTime(0.001, now + dur);

          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
          osc.connect(g);
          g.connect(dest);

          osc.start(now);
          lfo.start(now);
          osc.stop(now + dur);
          lfo.stop(now + dur);
        });
        return;
      }

      if (kind === 'HEARTBEAT') {
        [0, 0.25].forEach((offset, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
          osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.16);
          g.gain.setValueAtTime(0.001, now + offset);
          g.gain.exponentialRampToValueAtTime(0.3, now + offset + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.21);
          osc.connect(g);
          g.connect(dest);
          osc.start(now + offset);
          osc.stop(now + offset + 0.23);
        });
        return;
      }

      const isGoal = kind === 'GOAL_ROAR';
      const dur = isGoal ? 1.9 : 0.85;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        ch[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isGoal ? 480 : 360, now);
      filter.Q.setValueAtTime(0.75, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(isGoal ? 0.48 : 0.28, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(g);
      g.connect(dest);
      noise.start(now);
      noise.stop(now + dur);

      if (isGoal) {
        [130.8, 164.8, 196.0].forEach((hz) => {
          const osc = ctx.createOscillator();
          const f = ctx.createBiquadFilter();
          const vg = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(hz, now);
          f.type = 'bandpass';
          f.frequency.setValueAtTime(540, now);
          f.Q.setValueAtTime(2.2, now);
          vg.gain.setValueAtTime(0.001, now);
          vg.gain.exponentialRampToValueAtTime(0.15, now + 0.16);
          vg.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
          osc.connect(f);
          f.connect(vg);
          vg.connect(dest);
          osc.start(now);
          osc.stop(now + 1.55);
        });
      }
    } catch {
      // Aman jika perangkat membatasi audio
    }
  }

  public triggerEventSfx(kind: StadiumSfxType): void {
    this.playSfx(kind);
  }

  public triggerTensionEffect(kind: 'TENSION_SWELL' | 'HEARTBEAT'): void {
    this.playSfx(kind);
  }

  public stopAmbience(): void {
    this.isAmbienceActive = false;
    this.isSpeaking = false;
    this.activeTimerSpeed = 0;
    if (this.chantTimerId !== null) {
      window.clearInterval(this.chantTimerId);
      this.chantTimerId = null;
    }
    if (this.crowdSource) {
      try {
        this.crowdSource.stop();
        this.crowdSource.disconnect();
      } catch {
        // Abaikan
      }
      this.crowdSource = null;
    }
  }
}

export const stadiumAudioEngine = new StadiumAudioController();

if (typeof window !== 'undefined') {
  initCommentatorMaleVoicePool();
  const autoUnlock = () => {
    stadiumAudioEngine.unlockAudioContext();
    initCommentatorMaleVoicePool();
  };
  window.addEventListener('touchstart', autoUnlock, { passive: true });
  window.addEventListener('pointerdown', autoUnlock, { passive: true });
}

export function playMatchStadiumSfx(kind: StadiumSfxType): void {
  stadiumAudioEngine.playSfx(kind);
}

export function playStadiumTensionEffect(
  kind: 'TENSION_SWELL' | 'HEARTBEAT'
): void {
  stadiumAudioEngine.playSfx(kind);
}

export function stopEnglishCommentaryVoice(): void {
  activeSpeechToken += 1;
  stadiumAudioEngine.setCommentatorSpeaking(false);
  const nativeTts = getNativeTtsPlugin();
  if (nativeTts) {
    nativeTts.stop().catch(() => {});
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Abaikan
    }
  }
}

export function stopAllMatchAudio(): void {
  stopEnglishCommentaryVoice();
  stadiumAudioEngine.stopAmbience();
}

/**
 * Membersihkan pemisah '||' dan menormalkan teks agar terdengar alami (tidak aneh)
 */
function normalizeCleanBroadcastScript(rawText: string): string {
  return rawText
    .replace(/\|\|/g, ', ')
    .replace(/GOOOAAALLL!!/gi, 'GOAL!')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Membacakan komentar Inggris dengan intonasi vokal alami (pitch 0.88 - 1.02)
 */
export async function speakEnglishCommentaryVoice(
  englishText: string,
  emotion: CommentaryVoiceEmotion = 'CALM_FLOW'
): Promise<void> {
  const cleanText = normalizeCleanBroadcastScript(englishText);
  if (!cleanText) return;

  // Rentang pitch alami manusia (0.88 - 1.02) agar tidak terdengar aneh/terdistorsi
  const naturalProsody: Record<
    CommentaryVoiceEmotion,
    { pitch: number; rate: number }
  > = {
    EXCITED_GOAL: { pitch: 1.02, rate: 1.08 },
    DRAMATIC_SAVE: { pitch: 1.0, rate: 1.1 },
    URGENT_CARD: { pitch: 0.94, rate: 1.04 },
    ANALYTICAL_TACTICS: { pitch: 0.88, rate: 0.98 },
    CALM_FLOW: { pitch: 0.9, rate: 1.02 },
  };

  const { pitch, rate } = naturalProsody[emotion];
  stopEnglishCommentaryVoice();
  const myToken = activeSpeechToken;
  stadiumAudioEngine.setCommentatorSpeaking(true);

  const nativeTts = getNativeTtsPlugin();
  if (nativeTts) {
    const nativeMaleIdx = await resolveNativeMaleVoiceIndex();
    if (myToken !== activeSpeechToken) return;
    nativeTts
      .speak({
        text: cleanText,
        lang: 'en-GB',
        rate,
        pitch,
        volume: 1.0,
        ...(nativeMaleIdx !== undefined ? { voice: nativeMaleIdx } : {}),
        category: 'playback',
      })
      .finally(() => {
        if (myToken === activeSpeechToken) {
          stadiumAudioEngine.setCommentatorSpeaking(false);
        }
      })
      .catch(() => {
        if (myToken === activeSpeechToken) {
          stadiumAudioEngine.setCommentatorSpeaking(false);
        }
      });
    return;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    if (!cachedWebMaleVoice) {
      initCommentatorMaleVoicePool();
    }
    try {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      if (cachedWebMaleVoice) {
        utterance.voice = cachedWebMaleVoice;
      } else {
        utterance.lang = 'en-GB';
      }
      utterance.pitch = pitch;
      utterance.rate = rate;
      utterance.volume = 1.0;

      utterance.onend = () => {
        if (myToken === activeSpeechToken) {
          stadiumAudioEngine.setCommentatorSpeaking(false);
        }
      };
      utterance.onerror = () => {
        if (myToken === activeSpeechToken) {
          stadiumAudioEngine.setCommentatorSpeaking(false);
        }
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      if (myToken === activeSpeechToken) {
        stadiumAudioEngine.setCommentatorSpeaking(false);
      }
    }
  } else {
    if (myToken === activeSpeechToken) {
      stadiumAudioEngine.setCommentatorSpeaking(false);
    }
  }
}

/**
 * Pengendali Audio Terpusat per Kejadian:
 * - Kecepatan 1x: Komentator + Suporter + Efek Stadion
 * - Kecepatan 2x & 3x: Hanya Suara Suporter + Efek Stadion (Komentator otomatis diam)
 */
export function processMatchEventAudio(params: {
  eventType: string;
  voiceCueEn?: string;
  voiceEmotion?: CommentaryVoiceEmotion;
  playbackSpeed: number;
  audioMode: MatchAudioMode;
  minute: number;
  scoreDiff: number;
}): void {
  const {
    eventType,
    voiceCueEn,
    voiceEmotion = 'CALM_FLOW',
    playbackSpeed,
    audioMode,
    minute,
    scoreDiff,
  } = params;

  if (audioMode === 'SENYAP') {
    stopAllMatchAudio();
    return;
  }

  // 1. Efek Suara Stadion & Wasit (selalu aktif di 1x, 2x, maupun 3x)
  const isTenseLate = minute >= 80 && Math.abs(scoreDiff) <= 1 && playbackSpeed === 1;
  if (eventType === 'GOAL_OPEN_PLAY' || eventType === 'GOAL_SET_PIECE') {
    playMatchStadiumSfx('GOAL_ROAR');
  } else if (
    eventType === 'BIG_CHANCE_SAVED' ||
    eventType === 'BIG_CHANCE_MISSED' ||
    eventType === 'WOODWORK'
  ) {
    playMatchStadiumSfx('NEAR_MISS_GASP');
    if (isTenseLate) {
      playStadiumTensionEffect('HEARTBEAT');
    }
  } else if (
    eventType === 'YELLOW_CARD' ||
    eventType === 'RED_CARD' ||
    eventType === 'KICKOFF'
  ) {
    playMatchStadiumSfx('WHISTLE_SHORT');
    if (isTenseLate && eventType === 'RED_CARD') {
      playStadiumTensionEffect('HEARTBEAT');
    }
  } else if (eventType === 'HALFTIME' || eventType === 'FULLTIME') {
    playMatchStadiumSfx('WHISTLE_LONG');
  } else if (isTenseLate) {
    playStadiumTensionEffect('HEARTBEAT');
  }

  // 2. Jika kecepatan 2x/3x atau mode SUPORTER_SAJA -> HANYA SUARA SUPORTER
  if (playbackSpeed >= 2 || audioMode === 'SUPORTER_SAJA') {
    stopEnglishCommentaryVoice();
    return;
  }

  // 3. Jika kecepatan 1x dan mode LENGKAP -> Nyalakan Komentator
  if (voiceCueEn) {
    void speakEnglishCommentaryVoice(voiceCueEn, voiceEmotion);
  }
}

export function testMatchAudioSuite(): void {
  stadiumAudioEngine.unlockAudioContext();
  stadiumAudioEngine.startStadiumAmbience(85, true, 1);
  playMatchStadiumSfx('WHISTLE_SHORT');
  setEnglishCommentaryMuted(false);
  window.setTimeout(() => {
    if (getNativeTtsPlugin()) {
      void speakEnglishCommentaryVoice(
        'What a strike! Unbelievable finish into the top corner!',
        'EXCITED_GOAL'
      );
    } else {
      speakExpressiveEnglishCommentary({
        englishLine:
          'What a strike! Unbelievable finish into the top corner!',
        emotion: 'EXCITED_GOAL',
        playbackSpeed: 1,
      });
    }
  }, 300);
}

const LEGACY_REMOVED_SAVE_KEYS = [
  'cp',
  'clubPoints',
  'gachaTickets',
  'gachaHistory',
  'gachaClubCandidateIds',
  'scoutingDraw',
  'lockedSlot',
] as const;

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

/**
 * Normalisasi lengkap data klub (mendukung save lama maupun model ClubEntity)
 * agar attributes, potential, secondaryPositions, contract, finances, dan coach.tacticalRating selalu lengkap.
 */
export function normalizeDynastyClubData<T>(
  rawClub: T,
  options?: {
    playersRecord?: Record<string, Player> | null;
    coachesRecord?: Record<string, Record<string, unknown>> | null;
    seasonYear?: number;
  }
): T {
  if (!isPlainRecord(rawClub)) {
    return rawClub;
  }

  const seasonYear = options?.seasonYear ?? 1;
  const playersRecord = options?.playersRecord ?? null;
  const clubCopy: Record<string, unknown> = { ...rawClub };
  const clubId = String(clubCopy.id ?? 'club');
  const clubName = String(clubCopy.name ?? clubId);
  const rank =
    typeof clubCopy.initialOvrRank === 'number' ? clubCopy.initialOvrRank : 10;

  clubCopy.atmosphere = ensureClubAtmosphereState(
    clubCopy.atmosphere as Partial<ClubAtmosphereState> | null | undefined
  );
  if (typeof clubCopy.marketTier !== 'string') {
    clubCopy.marketTier = resolveClubMarketTier(rank);
  }
  if (
    typeof clubCopy.supporterFanaticism !== 'number' ||
    !Number.isFinite(clubCopy.supporterFanaticism)
  ) {
    clubCopy.supporterFanaticism = 78;
  }
  if (!Array.isArray(clubCopy.presidentTraits)) {
    const presIdentity = resolveClubIdentityProfile(clubId, clubName);
    const presName =
      typeof clubCopy.presidentName === 'string' && clubCopy.presidentName
        ? clubCopy.presidentName
        : presIdentity.presidentName;
    clubCopy.presidentName = presName;
    clubCopy.presidentTraits = deriveInitialPresidentTraits({
      clubId,
      presidentName: presName,
      marketTier: clubCopy.marketTier as
        | 'ELITE'
        | 'CONTENDER'
        | 'MID_TABLE'
        | 'CHALLENGER',
      fanaticism: Number(clubCopy.supporterFanaticism ?? 78),
    });
  }

  // Normalisasi coach tertanam bila ada (model ClubEntity)
  if (isPlainRecord(clubCopy.coach)) {
    clubCopy.coach = enrichCoachBaselineFields(
      clubCopy.coach as Record<string, unknown> & { id: string; name: string }
    );
  }

  // Normalisasi roster tertanam bila ada (model ClubEntity / DynastyPlayerEntity)
  if (Array.isArray(clubCopy.roster)) {
    const usedNumbers = new Set<number>();
    const normalizedRoster = clubCopy.roster.map((rawMember) => {
      if (!isPlainRecord(rawMember)) return rawMember;
      const memberAttrs = isPlainRecord(rawMember.attributes)
        ? rawMember.attributes
        : {};
      const enriched = enrichPlayerBaselineFields(
        {
          ...memberAttrs,
          ...rawMember,
        } as Record<string, unknown> & {
          id: string;
          name: string;
          age: number;
        },
        usedNumbers
      ) as Record<string, unknown>;
      return {
        ...enriched,
        attributes: {
          pace: Number(enriched.pace ?? 72),
          shooting: Number(enriched.shooting ?? 70),
          passing: Number(enriched.passing ?? 72),
          dribbling: Number(enriched.dribbling ?? 72),
          defending: Number(enriched.defending ?? 65),
          physical: Number(enriched.physical ?? 72),
          vision: Number(enriched.vision ?? 72),
          heading: Number(enriched.heading ?? 68),
          goalkeeping: Number(enriched.goalkeeping ?? 18),
        },
      };
    });

    const needsRosterContracts = normalizedRoster.some(
      (p) => isPlainRecord(p) && !isPlainRecord(p.contract)
    );
    const missingFinances = !isPlainRecord(clubCopy.finances);
    if (
      normalizedRoster.length > 0 &&
      (needsRosterContracts || missingFinances)
    ) {
      const allocated = assignProportionalClubCbaContracts({
        club: {
          id: clubId,
          name: clubName,
          marketTier: clubCopy.marketTier as
            | 'ELITE'
            | 'CONTENDER'
            | 'MID_TABLE'
            | 'CHALLENGER',
        },
        clubPlayers: normalizedRoster as unknown as Player[],
        clubOvrRank: rank,
        seasonYear,
      });
      clubCopy.roster = normalizedRoster.map((p) =>
        isPlainRecord(p) && !isPlainRecord(p.contract)
          ? {
              ...p,
              contract: allocated.contractsByPlayerId[String(p.id)] ?? p.contract,
            }
          : p
      );
      if (missingFinances) {
        clubCopy.finances = allocated.finances;
      }
    } else {
      clubCopy.roster = normalizedRoster;
    }
  }

  // Normalisasi klub berbasis GameState (startingXI + bench + playersRecord)
  const startingXI = Array.isArray(clubCopy.startingXI)
    ? clubCopy.startingXI.map(String)
    : [];
  const bench = Array.isArray(clubCopy.bench)
    ? clubCopy.bench.map(String)
    : [];
  const squadIds = Array.from(new Set([...startingXI, ...bench]));

  const clubPlayers = playersRecord
    ? squadIds
        .map((pid) => playersRecord[pid])
        .filter((p): p is Player => Boolean(p))
    : [];

  const anyMissingContract = clubPlayers.some((p) => !p.contract);
  const missingFinances = !isPlainRecord(clubCopy.finances);

  if (clubPlayers.length > 0 && (anyMissingContract || missingFinances)) {
    const allocated = assignProportionalClubCbaContracts({
      club: {
        id: clubId,
        name: clubName,
        marketTier: clubCopy.marketTier as
          | 'ELITE'
          | 'CONTENDER'
          | 'MID_TABLE'
          | 'CHALLENGER',
      },
      clubPlayers,
      clubOvrRank: rank,
      seasonYear,
    });

    if (playersRecord) {
      for (const [pid, contract] of Object.entries(
        allocated.contractsByPlayerId
      )) {
        if (playersRecord[pid] && !playersRecord[pid].contract) {
          playersRecord[pid] = {
            ...playersRecord[pid],
            contract,
          };
        }
      }
    }

    if (missingFinances) {
      clubCopy.finances = allocated.finances;
    }
  } else if (missingFinances) {
    clubCopy.finances = buildClubProportionalFinances(
      {
        id: clubId,
        name: clubName,
        marketTier: clubCopy.marketTier as
          | 'ELITE'
          | 'CONTENDER'
          | 'MID_TABLE'
          | 'CHALLENGER',
      },
      rank,
      seasonYear
    );
  }

  if (isPlainRecord(clubCopy.finances)) {
    const fin = { ...clubCopy.finances };
    if (
      typeof fin.treasuryCash !== 'number' ||
      !Number.isFinite(fin.treasuryCash)
    ) {
      fin.treasuryCash = 45.0;
    }
    if (
      typeof fin.deadCapPenalty !== 'number' ||
      !Number.isFinite(fin.deadCapPenalty)
    ) {
      fin.deadCapPenalty = 0;
    }
    if (
      typeof fin.mleRemaining !== 'number' ||
      !Number.isFinite(fin.mleRemaining)
    ) {
      fin.mleRemaining = CBA_CONSTANTS.MLE_NON_TAXPAYER;
    }
    if (!Array.isArray(fin.draftPicks) || fin.draftPicks.length === 0) {
      fin.draftPicks = createDefaultDraftPicks(
        { id: clubId, name: clubName },
        seasonYear
      );
    }
    clubCopy.finances = fin;
  }

  return clubCopy as T;
}

/**
 * Sanitasi & migrasi otomatis save data lama:
 * - Menghapus properti usang (CP / Gacha)
 * - Mengisi atribut pemain, potential, nomor punggung, & kontrak CBA yang hilang
 * - Mengisi rating taktikal, pengembangan pemain, & filosofi pelatih yang hilang
 * - Mengisi finances, atmosphere, & supporterFanaticism klub yang hilang
 */
export function sanitizeLegacySaveObject<T>(value: T): T {
  if (!isPlainRecord(value)) {
    return value;
  }
  const cloned: Record<string, unknown> = { ...value };
  let hadLegacyKeys = false;
  for (const key of LEGACY_REMOVED_SAVE_KEYS) {
    if (key in cloned) {
      delete cloned[key];
      hadLegacyKeys = true;
    }
  }

  // Jika objek berupa sheet/state CBA (memiliki finances)
  if (isPlainRecord(cloned.finances)) {
    const fin = { ...cloned.finances };
    if (
      typeof fin.treasuryCash !== 'number' ||
      !Number.isFinite(fin.treasuryCash)
    ) {
      fin.treasuryCash = 45.0;
    }
    if (
      typeof fin.deadCapPenalty !== 'number' ||
      !Number.isFinite(fin.deadCapPenalty)
    ) {
      fin.deadCapPenalty = 0;
    }
    if (
      typeof fin.mleRemaining !== 'number' ||
      !Number.isFinite(fin.mleRemaining)
    ) {
      fin.mleRemaining = CBA_CONSTANTS.MLE_NON_TAXPAYER;
    }
    if (!Array.isArray(fin.draftPicks)) {
      fin.draftPicks = [];
    }
    cloned.finances = fin;
  } else if (hadLegacyKeys && typeof cloned.treasuryCash !== 'number') {
    cloned.treasuryCash = 45.0;
  }

  // Jika objek berupa ClubAtmosphereState langsung
  if (
    'squadMorale' in cloned ||
    'boardConfidence' in cloned ||
    'supporterMood' in cloned
  ) {
    const atm = ensureClubAtmosphereState(cloned as Record<string, unknown>);
    cloned.squadMorale = atm.squadMorale;
    cloned.boardConfidence = atm.boardConfidence;
    cloned.supporterMood = atm.supporterMood;
    cloned.suspendedPlayerIds = atm.suspendedPlayerIds;
    cloned.recentFormStreak = atm.recentFormStreak;
  }

  // Migrasi coaches pada save GameState lama
  if (isPlainRecord(cloned.coaches)) {
    const nextCoaches: Record<string, unknown> = {};
    for (const [cid, rawCoach] of Object.entries(cloned.coaches)) {
      if (isPlainRecord(rawCoach)) {
        nextCoaches[cid] = enrichCoachBaselineFields(
          rawCoach as Record<string, unknown> & { id: string; name: string }
        );
      } else {
        nextCoaches[cid] = rawCoach;
      }
    }
    cloned.coaches = nextCoaches;
  }

  // Migrasi players pada save GameState lama (atribut, potential, nomor punggung)
  if (isPlainRecord(cloned.players)) {
    const usedNumbersByClub: Record<string, Set<number>> = {};
    const nextPlayers: Record<string, unknown> = {};
    for (const [pid, rawPlayer] of Object.entries(cloned.players)) {
      if (isPlainRecord(rawPlayer)) {
        const clubKey = String(rawPlayer.currentClubId ?? 'unassigned');
        if (!usedNumbersByClub[clubKey]) {
          usedNumbersByClub[clubKey] = new Set<number>();
        }
        nextPlayers[pid] = enrichPlayerBaselineFields(
          rawPlayer as Record<string, unknown> & {
            id: string;
            name: string;
            age: number;
          },
          usedNumbersByClub[clubKey]
        );
      } else {
        nextPlayers[pid] = rawPlayer;
      }
    }
    cloned.players = nextPlayers;
  }

  // Migrasi clubs, finances, atmosphere, dan kontrak pemain yang hilang pada save lama
  if (isPlainRecord(cloned.clubs)) {
    const seasonYear =
      typeof cloned.season === 'number' && Number.isFinite(cloned.season)
        ? cloned.season
        : 1;
    const playersRecord = isPlainRecord(cloned.players)
      ? (cloned.players as Record<string, Player>)
      : null;
    const nextClubs: Record<string, unknown> = {};

    for (const [clubId, rawClub] of Object.entries(cloned.clubs)) {
      nextClubs[clubId] = normalizeDynastyClubData(rawClub, {
        playersRecord,
        seasonYear,
      });
    }

    cloned.clubs = nextClubs;
  }

  return cloned as T;
}

/**
 * Pembacaan data simpanan karier offline dari cache IndexedDB dengan sanitasi migrasi otomatis
 */
export function loadOfflineSave<T>(key: string, fallback: T): T {
  try {
    const cached = idbGetCached<unknown>(key, undefined);
    if (cached !== undefined && cached !== null) {
      return sanitizeLegacySaveObject(cached as T);
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Penyimpanan Ganda Offline (IndexedDB QuantumPitchDB/saves + Android Native Preferences opsional)
 * Menjamin data karier manajer bebas batas kuota 5MB localStorage
 */
export const offlineSaveStorage = {
  save(key: string, data: unknown): void {
    const sanitized = sanitizeLegacySaveObject(data);
    idbSetCached(key, sanitized);
    void idbSetItem(key, sanitized);

    const prefs = getCapacitor()?.Plugins?.Preferences;
    if (prefs) {
      try {
        const serialized = JSON.stringify(sanitized);
        if (serialized.length < 400_000) {
          prefs.set({ key, value: serialized }).catch(() => {});
        }
      } catch {
        // Abaikan error serialisasi opsional Preferences
      }
    }
  },

  async saveAsync(key: string, data: unknown): Promise<boolean> {
    const sanitized = sanitizeLegacySaveObject(data);
    idbSetCached(key, sanitized);
    const ok = await idbSetItem(key, sanitized);

    const prefs = getCapacitor()?.Plugins?.Preferences;
    if (prefs) {
      try {
        const serialized = JSON.stringify(sanitized);
        if (serialized.length < 400_000) {
          prefs.set({ key, value: serialized }).catch(() => {});
        }
      } catch {
        // Abaikan error serialisasi opsional Preferences
      }
    }
    return ok;
  },

  loadSync<T>(key: string, fallback: T): T {
    return loadOfflineSave(key, fallback);
  },

  async loadAsync<T>(key: string, fallback: T): Promise<T> {
    try {
      await ensureIndexedDbReady();
      const raw = await idbGetItem<unknown>(key);
      if (raw === null || raw === undefined) return fallback;
      return sanitizeLegacySaveObject(raw as T);
    } catch {
      return fallback;
    }
  },

  async hydrateFromNative<T>(key: string): Promise<T | null> {
    const prefs = getCapacitor()?.Plugins?.Preferences;
    if (!prefs) return null;
    try {
      const res = await prefs.get({ key });
      if (res.value) {
        const sanitized = sanitizeLegacySaveObject(JSON.parse(res.value) as T);
        idbSetCached(key, sanitized);
        await idbSetItem(key, sanitized);
        return sanitized;
      }
    } catch {
      // Abaikan error baca native
    }
    return null;
  },

  remove(key: string): void {
    idbRemoveCached(key);
    void idbRemoveItem(key);
    const prefs = getCapacitor()?.Plugins?.Preferences;
    if (prefs) {
      prefs.remove({ key }).catch(() => {});
    }
  },

  async removeAsync(key: string): Promise<void> {
    idbRemoveCached(key);
    await idbRemoveItem(key);
    const prefs = getCapacitor()?.Plugins?.Preferences;
    if (prefs) {
      prefs.remove({ key }).catch(() => {});
    }
  },
};

// ============================================================================
// LEGACY SAVE MIGRATOR & UNIFIED ANDROID/WEB LIFECYCLE GUARD
// ============================================================================

const LEGACY_STORAGE_KEYS = [...LEGACY_CAREER_STORAGE_KEYS];

const ALL_TACTICAL_POSITIONS: TacticalPosition[] = [
  'GK',
  'CB',
  'LB',
  'RB',
  'LWB',
  'RWB',
  'CDM',
  'CM',
  'CAM',
  'LW',
  'RW',
  'CF',
  'ST',
];

/**
 * 1. SANITASI & MIGRASI OBJEK PEMAIN LAMA KE SKEMA DYNASTY CBA
 */
function migrateLegacyPlayer(
  raw: Record<string, unknown>,
  fallbackIndex: number
): DynastyPlayerEntity {
  const rawPos = String(
    raw.primaryPosition || raw.primaryPos || raw.position || 'CM'
  ).toUpperCase();
  const primaryPosition: TacticalPosition = ALL_TACTICAL_POSITIONS.includes(
    rawPos as TacticalPosition
  )
    ? (rawPos as TacticalPosition)
    : 'CM';

  const baseOvr = Math.max(
    52,
    Math.min(95, Number(raw.overall ?? raw.ovr ?? raw.baseOvr ?? 70) || 70)
  );
  const age = Math.max(17, Math.min(39, Number(raw.age ?? 24) || 24));

  const rawAttrs = (raw.attributes as Record<string, number> | undefined) ?? {};
  const attributes = {
    pace: Number(rawAttrs.pace ?? raw.pace ?? baseOvr),
    shooting: Number(rawAttrs.shooting ?? raw.shooting ?? baseOvr),
    passing: Number(rawAttrs.passing ?? raw.passing ?? baseOvr),
    dribbling: Number(rawAttrs.dribbling ?? raw.dribbling ?? baseOvr),
    defending: Number(rawAttrs.defending ?? raw.defending ?? baseOvr),
    physical: Number(rawAttrs.physical ?? raw.physical ?? baseOvr),
    vision: Number(rawAttrs.vision ?? raw.vision ?? baseOvr),
    heading: Number(rawAttrs.heading ?? raw.heading ?? baseOvr),
    goalkeeping:
      primaryPosition === 'GK'
        ? Number(rawAttrs.goalkeeping ?? raw.goalkeeping ?? baseOvr)
        : Number(rawAttrs.goalkeeping ?? raw.goalkeeping ?? 18),
  };

  const overall = computePositionAwareOverall(primaryPosition, attributes);
  const defaultPot =
    age <= 21
      ? Math.min(96, overall + 11)
      : age <= 25
        ? Math.min(94, overall + 5)
        : overall;
  const potential = Math.max(
    overall,
    Math.min(99, Number(raw.potential ?? defaultPot) || defaultPot)
  );

  const rawContract = raw.contract as Record<string, unknown> | undefined;
  const fairSalary = estimateFairMarketSalary({
    overall,
    age,
    yearsWithClub: Number(rawContract?.yearsWithClub ?? 1),
  });

  const rawStats = raw.seasonStats as Record<string, number> | undefined;

  return {
    id: String(raw.id || `migrated_p_${fallbackIndex}_${Date.now()}`),
    name: String(raw.name || `Pemain Akademi #${fallbackIndex + 1}`),
    age,
    shirtNumber:
      Number(raw.shirtNumber ?? fallbackIndex + 1) || fallbackIndex + 1,
    primaryPosition,
    secondaryPositions: Array.isArray(raw.secondaryPositions)
      ? (raw.secondaryPositions as TacticalPosition[])
      : [],
    attributes,
    overall,
    potential,
    stamina: Math.max(30, Math.min(100, Number(raw.stamina ?? 92) || 92)),
    injuryMatchesRemaining: Number(raw.injuryMatchesRemaining ?? 0) || 0,
    yellowCardsAccumulated: Number(raw.yellowCardsAccumulated ?? 0) || 0,
    suspendedMatchesRemaining: Number(raw.suspendedMatchesRemaining ?? 0) || 0,
    seasonStats: {
      appearances: Number(rawStats?.appearances ?? 0),
      goals: Number(rawStats?.goals ?? 0),
      assists: Number(rawStats?.assists ?? 0),
      cleanSheets: Number(rawStats?.cleanSheets ?? 0),
      averageRating: Number(rawStats?.averageRating ?? 6.5),
    },
    contract: {
      annualSalary:
        typeof rawContract?.annualSalary === 'number' &&
        rawContract.annualSalary > 0
          ? rawContract.annualSalary
          : fairSalary,
      yearsRemaining:
        typeof rawContract?.yearsRemaining === 'number' &&
        rawContract.yearsRemaining >= 1
          ? rawContract.yearsRemaining
          : 2,
      contractType:
        (rawContract?.contractType as DynastyPlayerEntity['contract']['contractType']) ||
        'STANDARD',
      yearsWithClub: Number(rawContract?.yearsWithClub ?? 1) || 1,
      hasTeamOption: Boolean(rawContract?.hasTeamOption ?? false),
      isTwoWay: Boolean(rawContract?.isTwoWay ?? false),
    },
    traits: Array.isArray(raw.traits)
      ? (raw.traits as DynamicTrait[]).map((t) => ({ ...t }))
      : deriveInitialPlayerTraits({
          id: String(raw.id || `migrated_p_${fallbackIndex}`),
          name: String(raw.name || `Pemain Akademi #${fallbackIndex + 1}`),
          age,
          overall,
          primaryPosition,
          shooting: attributes.shooting,
          physical: attributes.physical,
          yearsWithClub: Number(rawContract?.yearsWithClub ?? 1) || 1,
          potential,
        }),
  };
}

/**
 * 2. MIGRASI KLUB LAMA (HAPUS CP/GACHA, LENGKAPI KEUANGAN CBA & MINIMAL 18 PEMAIN)
 */
export function migrateLegacyClubToDynasty(
  rawClub: Record<string, unknown>,
  seasonYear: number
): ClubEntity {
  const clubId = String(rawClub.id || 'club_migrated');
  const clubName = String(rawClub.name || 'Klub Liga');
  const rawRoster = Array.isArray(rawClub.roster)
    ? (rawClub.roster as Array<Record<string, unknown>>)
    : [];

  const migratedRoster = rawRoster.map((p, idx) => migrateLegacyPlayer(p, idx));

  // Pastikan minimal 2 kiper & 18 pemain utama agar save lama tidak terkena soft-lock
  const fillers: Array<{ pos: TacticalPosition; name: string }> = [
    { pos: 'GK', name: 'Raka Pratama' },
    { pos: 'GK', name: 'Damar Saputra' },
    { pos: 'CB', name: 'Bagas Wijaya' },
    { pos: 'CB', name: 'Ilham Nugroho' },
    { pos: 'LB', name: 'Fajar Hidayat' },
    { pos: 'RB', name: 'Rizky Maulana' },
    { pos: 'CDM', name: 'Dimas Setiawan' },
    { pos: 'CM', name: 'Yoga Kusuma' },
    { pos: 'CAM', name: 'Reza Alamsyah' },
    { pos: 'LW', name: 'Bayu Permana' },
    { pos: 'RW', name: 'Farhan Hakim' },
    { pos: 'ST', name: 'Arif Budiman' },
  ];

  let fillerCursor = 0;
  while (
    migratedRoster.filter(
      (p) => !p.contract.isTwoWay && p.primaryPosition === 'GK'
    ).length < 2
  ) {
    const f = fillers[fillerCursor % 2];
    migratedRoster.push(
      migrateLegacyPlayer(
        {
          id: `${clubId}_mig_gk_${fillerCursor}`,
          name: f.name,
          age: 23,
          primaryPosition: 'GK',
          overall: 67,
          contract: {
            annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
            yearsRemaining: 1,
            contractType: 'VETERAN_MIN',
            yearsWithClub: 0,
            hasTeamOption: false,
            isTwoWay: false,
          },
        },
        migratedRoster.length
      )
    );
    fillerCursor += 1;
  }

  while (
    migratedRoster.filter((p) => !p.contract.isTwoWay).length <
    CBA_CONSTANTS.ROSTER_MIN
  ) {
    const f = fillers[2 + (fillerCursor % (fillers.length - 2))];
    migratedRoster.push(
      migrateLegacyPlayer(
        {
          id: `${clubId}_mig_fill_${fillerCursor}`,
          name: f.name,
          age: 22,
          primaryPosition: f.pos,
          overall: 66,
          contract: {
            annualSalary: CBA_CONSTANTS.VETERAN_MINIMUM,
            yearsRemaining: 1,
            contractType: 'VETERAN_MIN',
            yearsWithClub: 0,
            hasTeamOption: false,
            isTwoWay: false,
          },
        },
        migratedRoster.length
      )
    );
    fillerCursor += 1;
  }

  const rawFinances =
    (rawClub.finances as Record<string, unknown> | undefined) ?? {};
  const hasExplicitNullCoach = rawClub.coach === null;
  const rawCoach = (rawClub.coach as Record<string, unknown> | undefined) ?? {};
  const identity = resolveClubIdentityProfile(clubId, clubName);
  const rawPreferredFormations = Array.isArray(rawClub.preferredFormations)
    ? rawClub.preferredFormations
        .map((f) => String(f).trim())
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const marketTier =
    (rawClub.marketTier as ClubEntity['marketTier']) || 'MID_TABLE';
  const presidentName = String(rawClub.presidentName || identity.presidentName);
  const supporterFanaticism = Number(rawClub.supporterFanaticism ?? 75) || 75;
  const presidentTraits = Array.isArray(rawClub.presidentTraits)
    ? (rawClub.presidentTraits as DynamicTrait[]).map((t) => ({ ...t }))
    : deriveInitialPresidentTraits({
        clubId,
        presidentName,
        marketTier,
        fanaticism: supporterFanaticism,
      });

  return {
    id: clubId,
    name: clubName,
    shortName: String(rawClub.shortName || clubName.slice(0, 3).toUpperCase()),
    presidentName,
    presidentTraits,
    stadiumName: String(rawClub.stadiumName || identity.stadiumName),
    stadiumCapacity:
      typeof rawClub.stadiumCapacity === 'number' &&
      Number.isFinite(rawClub.stadiumCapacity) &&
      rawClub.stadiumCapacity > 0
        ? Math.round(rawClub.stadiumCapacity)
        : identity.stadiumCapacity,
    marketTier,
    clubDNA: String(rawClub.clubDNA || 'Total Football'),
    preferredFormations:
      rawPreferredFormations.length > 0
        ? rawPreferredFormations
        : identity.preferredFormations,
    supporterFanaticism,
    coach: hasExplicitNullCoach
      ? null
      : {
          id: String(rawCoach.id || `coach_${clubId}`),
          name: String(rawCoach.name || 'Pelatih Kepala'),
          age: Number(rawCoach.age ?? 44) || 44,
          tacticalRating: Number(rawCoach.tacticalRating ?? 76) || 76,
          playerDevelopment: Number(rawCoach.playerDevelopment ?? 75) || 75,
          preferredPhilosophy: String(
            rawCoach.preferredPhilosophy || 'Total Football'
          ),
          preferredFormation: String(rawCoach.preferredFormation || '4-3-3'),
          contractYearsRemaining:
            Number(rawCoach.contractYearsRemaining ?? 2) || 2,
          annualSalary: Number(rawCoach.annualSalary ?? 3.5) || 3.5,
          traits: Array.isArray(rawCoach.traits)
            ? (rawCoach.traits as DynamicTrait[]).map((t) => ({ ...t }))
            : deriveInitialCoachTraits({
                coachId: String(rawCoach.id || `coach_${clubId}`),
                name: String(rawCoach.name || 'Pelatih Kepala'),
                tacticalRating: Number(rawCoach.tacticalRating ?? 76) || 76,
                playerDevelopment: Number(rawCoach.playerDevelopment ?? 75) || 75,
                preferredPhilosophy: String(
                  rawCoach.preferredPhilosophy || 'Total Football'
                ),
              }),
        },
    roster: migratedRoster.slice(0, 25),
    finances: {
      treasuryCash:
        typeof rawFinances.treasuryCash === 'number'
          ? rawFinances.treasuryCash
          : 45.0,
      deadCapPenalty: Number(rawFinances.deadCapPenalty ?? 0) || 0,
      mleRemaining:
        typeof rawFinances.mleRemaining === 'number'
          ? rawFinances.mleRemaining
          : CBA_CONSTANTS.MLE_NON_TAXPAYER,
      draftPicks: Array.isArray(rawFinances.draftPicks)
        ? (rawFinances.draftPicks as ClubEntity['finances']['draftPicks'])
        : [
            {
              id: `pick_${seasonYear + 1}_r1_${clubId}`,
              seasonYear: seasonYear + 1,
              round: 1,
              originalClubId: clubId,
              originalClubName: clubName,
            },
            {
              id: `pick_${seasonYear + 1}_r2_${clubId}`,
              seasonYear: seasonYear + 1,
              round: 2,
              originalClubId: clubId,
              originalClubName: clubName,
            },
          ],
    },
    atmosphere: ensureClubAtmosphereState(
      rawClub.atmosphere as Partial<ClubAtmosphereState> | undefined
    ),
  };
}

/**
 * 3. PEMUATAN UTAMA DENGAN AUTO-MIGRASI DARI LOCALSTORAGE & SAVE VERSI LAMA KE INDEXEDDB
 */
export async function loadOrMigrateCareerDataAsync<
  TState extends Record<string, unknown>,
>(
  normalizeFullStateFn: (rawMigratedPayload: Record<string, unknown>) => TState
): Promise<{
  state: TState | null;
  wasMigratedFromLegacy: boolean;
  recoveryStatus?: 'LOADED_PRIMARY' | 'RECOVERED_BACKUP' | 'CORRUPTED';
  recoveryBanner?: string;
}> {
  await ensureIndexedDbReady();

  // 1. Cek penyimpanan utama di IndexedDB terlebih dahulu
  const primaryRes = await loadCareerStateOffline<Record<string, unknown>>();
  if (primaryRes.envelope?.payload) {
    const cleaned = sanitizeLegacySaveObject({ ...primaryRes.envelope.payload });
    for (const key of LEGACY_REMOVED_SAVE_KEYS) {
      delete cleaned[key];
    }

    return {
      state: normalizeFullStateFn(cleaned),
      wasMigratedFromLegacy: false,
      recoveryStatus:
        primaryRes.status === 'RECOVERED_BACKUP'
          ? 'RECOVERED_BACKUP'
          : 'LOADED_PRIMARY',
      recoveryBanner: primaryRes.message,
    };
  }

  // 2. Jika slot utama IndexedDB kosong, cek data legacy yang sempat dimigrasikan dari localStorage
  for (const oldKey of LEGACY_STORAGE_KEYS) {
    try {
      const pendingKey = `__legacy_pending:${oldKey}`;
      let parsedOld = await idbGetItem<Record<string, unknown>>(pendingKey);
      if (
        !parsedOld &&
        typeof window !== 'undefined' &&
        window.localStorage
      ) {
        const rawOld = window.localStorage.getItem(oldKey);
        if (rawOld) {
          parsedOld = JSON.parse(rawOld) as Record<string, unknown>;
        }
      }
      if (!parsedOld || typeof parsedOld !== 'object') {
        await idbRemoveItem(pendingKey);
        continue;
      }

      const payloadCandidate = sanitizeLegacySaveObject({
        ...(((parsedOld.payload as Record<string, unknown>) ??
          parsedOld) as Record<string, unknown>),
      });

      for (const key of LEGACY_REMOVED_SAVE_KEYS) {
        delete payloadCandidate[key];
      }

      const normalized = normalizeFullStateFn(payloadCandidate);
      const rawClubs = normalized.clubs;
      const clubsList: Array<Record<string, unknown>> = Array.isArray(rawClubs)
        ? (rawClubs as Array<Record<string, unknown>>)
        : isPlainRecord(rawClubs)
          ? (Object.values(rawClubs) as Array<Record<string, unknown>>)
          : [];
      const userClubId = String(normalized.userClubId || '');
      const userClub =
        clubsList.find((c) => Boolean(c.isGamer) || String(c.id) === userClubId) ??
        clubsList[0];

      await saveCareerStateOffline({
        state: normalized,
        userClubName: String(userClub?.name || 'Klub Saya'),
        seasonYear: Number(normalized.seasonYear ?? normalized.season ?? 2026),
        currentWeek: Number(normalized.currentWeek ?? 1),
      });

      await idbRemoveItem(pendingKey);
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(oldKey);
      }

      return {
        state: normalized,
        wasMigratedFromLegacy: true,
        recoveryStatus: 'LOADED_PRIMARY',
        recoveryBanner:
          'Data karier lama berhasil dimigrasikan dari localStorage ke IndexedDB.',
      };
    } catch {
      // Lanjut periksa kunci lama berikutnya
    }
  }

  return {
    state: null,
    wasMigratedFromLegacy: false,
    recoveryStatus: primaryRes.status === 'CORRUPTED' ? 'CORRUPTED' : undefined,
    recoveryBanner: primaryRes.message,
  };
}

/**
 * 4. REGISTRASI LISTENER SIKLUS HIDUP & TOMBOL BACK FISIK ANDROID (CAPACITOR)
 */
export function registerAndroidLifecycleHandlers(params: {
  onAppBackgrounded: () => void;
  onHardwareBackPressed: () => void;
}): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleVisibility = () => {
    if (document.hidden) {
      params.onAppBackgrounded();
    }
  };

  const handlePageHide = () => {
    params.onAppBackgrounded();
  };

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', handlePageHide);

  const cleanups: Array<() => void> = [];
  const capApp = getCapacitor()?.Plugins?.App;

  if (capApp?.addListener) {
    const stateHandle = capApp.addListener('appStateChange', (state) => {
      if (state && state.isActive === false) {
        params.onAppBackgrounded();
      }
    });
    const backHandle = capApp.addListener('backButton', () => {
      params.onHardwareBackPressed();
    });

    Promise.resolve(stateHandle)
      .then((h) => {
        if (h?.remove) cleanups.push(() => h.remove());
      })
      .catch(() => {});
    Promise.resolve(backHandle)
      .then((h) => {
        if (h?.remove) cleanups.push(() => h.remove());
      })
      .catch(() => {});
  }

  return () => {
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('pagehide', handlePageHide);
    cleanups.forEach((fn) => fn());
  };
}
