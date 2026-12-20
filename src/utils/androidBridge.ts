// ============================================================================
// ANDROID NATIVE BRIDGE — OFFLINE STORAGE, HARDWARE BACK, & LIFECYCLE
// Aman untuk preview Google AI Studio & aktif penuh saat dibuild ke APK
// ============================================================================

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
// EXPRESSIVE MALE COMMENTATOR + AUDIBLE STADIUM CROWD, CHANTS & WHISTLE SFX
// Fixed for Android Chrome/WebView Autoplay Unlock & Voice Reset Bug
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
  'en-au-x-aub',
  'en-au-x-aud',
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
let isConfirmedMaleVoice = false;
let activeDramaSequenceToken = 0;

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
        isConfirmedMaleVoice = true;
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
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;

    // 1. Cari suara pria terverifikasi (Google UK/US Male)
    for (const kw of VERIFIED_MALE_KEYWORDS) {
      const found = voices.find((v) => {
        const sig = `${v.name} ${v.voiceURI}`.toLowerCase();
        return (
          sig.includes(kw) && !KNOWN_FEMALE_KEYWORDS.some((f) => sig.includes(f))
        );
      });
      if (found) {
        cachedWebMaleVoice = found;
        isConfirmedMaleVoice = true;
        return;
      }
    }

    // 2. Cari suara Inggris apa pun yang tidak berlabel wanita
    const neutralEn = voices.find((v) => {
      const lang = v.lang.toLowerCase();
      const sig = `${v.name} ${v.voiceURI}`.toLowerCase();
      return (
        lang.startsWith('en') &&
        !KNOWN_FEMALE_KEYWORDS.some((f) => sig.includes(f))
      );
    });

    if (neutralEn) {
      cachedWebMaleVoice = neutralEn;
      // Di Android WebView, suara tanpa label 'male' sering kali adalah default wanita OS
      isConfirmedMaleVoice = false;
      return;
    }

    cachedWebMaleVoice = voices[0] ?? null;
    isConfirmedMaleVoice = false;
  };

  pickMaleVoice();
  window.speechSynthesis.onvoiceschanged = pickMaleVoice;
}

// ============================================================================
// SINGLETON STADIUM AUDIO ENGINE (AUTO-UNLOCK ON TOUCH + SPEAKER CALIBRATED)
// ============================================================================

class StadiumAudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private chantTimerId: number | null = null;
  private isAmbienceActive = false;
  private isSpeaking = false;
  private crowdBaseGain = 0.24; // Dikalibrasi agar terdengar jelas di speaker HP
  private chantTick = 0;
  private isDerbyMatch = false;

  /**
   * Membuka kunci hardware AudioContext Android (wajib dipanggil saat sentuhan jari)
   */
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

    // Putar buffer senyap 1 sample untuk membuka kunci audio WebView Android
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

  public startStadiumAmbience(fanaticism = 75, isDerby = false): void {
    const ctx = this.unlockAudioContext();
    if (!ctx) return;

    this.isDerbyMatch = isDerby;
    const fanNorm = Math.max(20, Math.min(100, fanaticism)) / 100;
    this.crowdBaseGain = 0.20 + fanNorm * 0.12 + (isDerby ? 0.06 : 0);

    if (this.isAmbienceActive) {
      this.updateDucking();
      return;
    }

    this.isAmbienceActive = true;
    const now = ctx.currentTime;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(1.0, now);
    this.masterGain.connect(ctx.destination);

    // 1. Gemuruh Puluhan Ribu Penonton Stadion (4 detik loop mulus)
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

      // Gelombang pasang-surut suara tribun
      const swell = 0.78 + 0.22 * Math.sin((i / sampleRate) * Math.PI * 1.2);
      data[i] = Math.max(-1, Math.min(1, pink * 0.16 * swell));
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

    // 2. Koor Suporter Pria & Ketukan Drum Tribun setiap 2.4 detik
    this.chantTick = 0;
    this.playSupporterChantAndDrum();
    this.chantTimerId = window.setInterval(() => {
      if (!this.isAmbienceActive) return;
      this.playSupporterChantAndDrum();
    }, 2400);
  }

  public startAmbience(fanaticism = 75, isDerby = false): void {
    this.startStadiumAmbience(fanaticism, isDerby);
  }

  public updateCrowdIntensity(fanaticism: number, isDerby: boolean): void {
    this.isDerbyMatch = isDerby;
    const fanNorm = Math.max(20, Math.min(100, fanaticism)) / 100;
    this.crowdBaseGain = 0.20 + fanNorm * 0.12 + (isDerby ? 0.06 : 0);
    this.updateDucking();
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

    const scale = this.isSpeaking ? 0.55 : this.isDerbyMatch ? 1.2 : 1.0;

    // Ketukan Drum Stadion ("DUM - DUM - DUM")
    [0, 0.34, 0.68].forEach((offset, idx) => {
      const drum = ctx.createOscillator();
      const gain = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(idx === 2 ? 125 : 108, now + offset);
      drum.frequency.exponentialRampToValueAtTime(44, now + offset + 0.18);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.24 * scale, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.24);

      drum.connect(gain);
      gain.connect(dest);
      drum.start(now + offset);
      drum.stop(now + offset + 0.26);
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
      osc.frequency.setValueAtTime(baseHz, now + 0.15);
      osc.detune.setValueAtTime(detune, now + 0.15);

      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(510, now + 0.15);
      formant.Q.setValueAtTime(2.6, now + 0.15);

      vGain.gain.setValueAtTime(0.001, now + 0.15);
      vGain.gain.exponentialRampToValueAtTime(0.075 * scale, now + 0.28);
      vGain.gain.exponentialRampToValueAtTime(0.055 * scale, now + 0.72);
      vGain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

      osc.connect(formant);
      formant.connect(vGain);
      vGain.connect(dest);

      osc.start(now + 0.15);
      osc.stop(now + 1.08);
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
        const dur = kind === 'WHISTLE_LONG' ? 0.65 : 0.28;
        // Peluit ganda realistis (pea whistle trill)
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
          g.gain.exponentialRampToValueAtTime(0.32, now + offset + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.21);
          osc.connect(g);
          g.connect(dest);
          osc.start(now + offset);
          osc.stop(now + offset + 0.23);
        });
        return;
      }

      // GOAL_ROAR / NEAR_MISS_GASP / TENSION_SWELL
      const isGoal = kind === 'GOAL_ROAR';
      const dur = isGoal ? 2.1 : 0.95;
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

      // Tambahan teriakan suporter pria saat GOL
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
          vg.gain.exponentialRampToValueAtTime(0.14, now + 0.16);
          vg.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
          osc.connect(f);
          f.connect(vg);
          vg.connect(dest);
          osc.start(now);
          osc.stop(now + 1.65);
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

// Buka kunci audio otomatis pada sentuhan pertama di layar HP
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
  activeDramaSequenceToken += 1;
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

interface DramaticSpeechBeat {
  text: string;
  pitch: number;
  rate: number;
  pauseAfterMs: number;
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function parseDramaticBeats(
  rawText: string,
  emotion: CommentaryVoiceEmotion
): DramaticSpeechBeat[] {
  const parts = rawText
    .split('||')
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length >= 3) {
    return [
      { text: parts[0], pitch: 0.92, rate: 1.16, pauseAfterMs: 95 },
      {
        text: parts[1],
        pitch: emotion === 'EXCITED_GOAL' ? 1.08 : 1.04,
        rate: 1.03,
        pauseAfterMs: 150,
      },
      {
        text: parts.slice(2).join(' '),
        pitch: 0.80,
        rate: 0.96,
        pauseAfterMs: 0,
      },
    ];
  }

  if (parts.length === 2) {
    return [
      { text: parts[0], pitch: 0.92, rate: 1.14, pauseAfterMs: 100 },
      {
        text: parts[1],
        pitch: emotion === 'EXCITED_GOAL' ? 1.06 : 0.98,
        rate: 1.01,
        pauseAfterMs: 0,
      },
    ];
  }

  const singleProsody: Record<
    CommentaryVoiceEmotion,
    { pitch: number; rate: number }
  > = {
    EXCITED_GOAL: { pitch: 1.05, rate: 1.12 },
    DRAMATIC_SAVE: { pitch: 1.02, rate: 1.14 },
    URGENT_CARD: { pitch: 0.92, rate: 1.07 },
    ANALYTICAL_TACTICS: { pitch: 0.80, rate: 1.00 },
    CALM_FLOW: { pitch: 0.84, rate: 1.04 },
  };

  const p = singleProsody[emotion];
  return [
    {
      text: rawText.replace(/\.\s+/g, '... '),
      pitch: p.pitch,
      rate: p.rate,
      pauseAfterMs: 0,
    },
  ];
}

function speakSingleBeatPromise(
  text: string,
  basePitch: number,
  rate: number,
  nativeMaleIdx?: number
): Promise<void> {
  return new Promise((resolve) => {
    const nativeTts = getNativeTtsPlugin();
    if (nativeTts) {
      // Jika Android tidak punya voice male terpisah, turunkan pitch ke bariton dalam (0.58+)
      const finalPitch =
        nativeMaleIdx !== undefined
          ? basePitch
          : Math.max(0.58, basePitch - 0.28);

      nativeTts
        .speak({
          text,
          lang: 'en-GB',
          rate,
          pitch: finalPitch,
          volume: 1.0,
          ...(nativeMaleIdx !== undefined ? { voice: nativeMaleIdx } : {}),
          category: 'playback',
        })
        .then(() => resolve())
        .catch(() => resolve());
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (!cachedWebMaleVoice) {
        initCommentatorMaleVoicePool();
      }
      try {
        const utterance = new SpeechSynthesisUtterance(text);

        // PENTING: JANGAN set utterance.lang setelah utterance.voice (mencegah reset ke wanita di Android!)
        if (cachedWebMaleVoice) {
          utterance.voice = cachedWebMaleVoice;
        } else {
          utterance.lang = 'en-GB';
        }

        // Jika Android WebView mengunci suara default wanita, turunkan pitch ke bariton pria (0.58 - 0.72)
        utterance.pitch = isConfirmedMaleVoice
          ? basePitch
          : Math.max(0.58, basePitch - 0.28);
        utterance.rate = rate;
        utterance.volume = 1.0;

        const guardTimer = window.setTimeout(
          () => resolve(),
          Math.max(1600, text.length * 80)
        );
        utterance.onend = () => {
          window.clearTimeout(guardTimer);
          resolve();
        };
        utterance.onerror = () => {
          window.clearTimeout(guardTimer);
          resolve();
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        resolve();
      }
    } else {
      resolve();
    }
  });
}

export async function speakEnglishCommentaryVoice(
  englishText: string,
  emotion: CommentaryVoiceEmotion = 'CALM_FLOW'
): Promise<void> {
  const cleanText = englishText.trim();
  if (!cleanText) return;

  const myToken = ++activeDramaSequenceToken;
  const nativeTts = getNativeTtsPlugin();
  if (nativeTts) nativeTts.stop().catch(() => {});
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Abaikan
    }
  }

  stadiumAudioEngine.setCommentatorSpeaking(true);
  const beats = parseDramaticBeats(cleanText, emotion);
  const nativeMaleIdx = await resolveNativeMaleVoiceIndex();

  for (let i = 0; i < beats.length; i++) {
    if (myToken !== activeDramaSequenceToken) break;
    const beat = beats[i];
    if (i === 1 && (emotion === 'EXCITED_GOAL' || emotion === 'DRAMATIC_SAVE')) {
      stadiumAudioEngine.playSfx('TENSION_SWELL');
    }
    await speakSingleBeatPromise(beat.text, beat.pitch, beat.rate, nativeMaleIdx);
    if (myToken !== activeDramaSequenceToken) break;
    if (beat.pauseAfterMs > 0) {
      await sleepMs(beat.pauseAfterMs);
    }
  }

  if (myToken === activeDramaSequenceToken) {
    stadiumAudioEngine.setCommentatorSpeaking(false);
  }
}

/**
 * Tombol uji instan untuk memastikan suara komentator pria, peluit, dan koor suporter berbunyi
 */
export function testMatchAudioSuite(): void {
  stadiumAudioEngine.unlockAudioContext();
  stadiumAudioEngine.startStadiumAmbience(85, true);
  stadiumAudioEngine.playSfx('WHISTLE_SHORT');
  window.setTimeout(() => {
    void speakEnglishCommentaryVoice(
      'Space opens up on the edge of the box... || GOOOAAALLL!! WHAT A THUNDERBOLT!! || The home supporters erupt in pure ecstasy!',
      'EXCITED_GOAL'
    );
  }, 350);
}

/**
 * Penyimpanan Ganda Offline (localStorage + Android Native Preferences)
 * Menjamin data karier manajer tidak hilang saat memori HP dibersihkan sistem
 */
export const offlineSaveStorage = {
  save(key: string, data: unknown): void {
    const serialized = JSON.stringify(data);
    try {
      localStorage.setItem(key, serialized);
    } catch {
      // Penanganan kuota penuh
    }
    const prefs = getCapacitor()?.Plugins?.Preferences;
    if (prefs) {
      prefs.set({ key, value: serialized }).catch(() => {});
    }
  },

  loadSync<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    } catch {
      // Fallback jika JSON korup
    }
    return fallback;
  },

  async hydrateFromNative<T>(key: string): Promise<T | null> {
    const prefs = getCapacitor()?.Plugins?.Preferences;
    if (!prefs) return null;
    try {
      const res = await prefs.get({ key });
      if (res.value) {
        localStorage.setItem(key, res.value);
        return JSON.parse(res.value) as T;
      }
    } catch {
      // Abaikan error baca native
    }
    return null;
  },

  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // Abaikan
    }
    const prefs = getCapacitor()?.Plugins?.Preferences;
    if (prefs) {
      prefs.remove({ key }).catch(() => {});
    }
  },
};
