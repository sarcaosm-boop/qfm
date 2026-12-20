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
  };
}

function getCapacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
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
