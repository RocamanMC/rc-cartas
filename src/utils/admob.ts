import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdOptions,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  RewardAdOptions,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

/**
 * Configuración de Google AdMob.
 * IMPORTANTE: Antes de subir a Google Play Store en producción:
 * 1. Cambia `isTesting` a `false`.
 * 2. Sustituye `bannerAdId`, `rewardedAdId` e `interstitialAdId` por tus IDs reales de AdMob.
 * 3. Sustituye el APPLICATION_ID en android/app/src/main/AndroidManifest.xml por tu App ID real.
 */
export const ADMOB_CONFIG = {
  isTesting: false, // Producción con los IDs reales de AdMob (no hacer clics propios en anuncios reales)
  bannerAdId: 'ca-app-pub-5598220747675867/1847365213', // Banner Inferior
  rewardedAdId: 'ca-app-pub-5598220747675867/8133959007', // Tapetes Recompensa
  interstitialAdId: 'ca-app-pub-5598220747675867/5316223979', // Fin Partida Intersticial
};

const DEFAULT_BANNER_HEIGHT_CSS = 60;

const UNLOCKED_THEMES_KEY = 'cartasrc_unlocked_themes';

export function loadUnlockedThemes(): string[] {
  try {
    const raw = localStorage.getItem(UNLOCKED_THEMES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return Array.from(new Set<string>(['verde', ...parsed]));
      }
    }
  } catch {}
  return ['verde'];
}

export function saveUnlockedTheme(theme: string): string[] {
  const next = Array.from(new Set<string>([...loadUnlockedThemes(), theme]));
  try {
    localStorage.setItem(UNLOCKED_THEMES_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export async function initAdMobBanner(
  onBannerHeightChange?: (height: number) => void
): Promise<() => void> {
  if (!isNativeApp()) {
    return () => {};
  }

  let sizeListener: { remove: () => Promise<void> } | null = null;
  let loadedListener: { remove: () => Promise<void> } | null = null;
  let failedListener: { remove: () => Promise<void> } | null = null;

  try {
    loadedListener = await AdMob.addListener(
      BannerAdPluginEvents.Loaded,
      () => {
        onBannerHeightChange?.(DEFAULT_BANNER_HEIGHT_CSS);
      }
    );

    sizeListener = await AdMob.addListener(
      BannerAdPluginEvents.SizeChanged,
      (info) => {
        if (info.height > 0) {
          const dpr = window.devicePixelRatio || 1;
          const cssHeight =
            info.height > 120 ? Math.round(info.height / dpr) : info.height;
          onBannerHeightChange?.(Math.max(54, cssHeight));
        }
      }
    );

    failedListener = await AdMob.addListener(
      BannerAdPluginEvents.FailedToLoad,
      () => {
        onBannerHeightChange?.(0);
      }
    );

    await AdMob.initialize({
      initializeForTesting: ADMOB_CONFIG.isTesting,
    });

    // Consentimiento UMP (GDPR para Europa); si está offline no bloquea la app
    try {
      const consentInfo = await AdMob.requestConsentInfo();
      if (
        consentInfo.isConsentFormAvailable &&
        consentInfo.status === AdmobConsentStatus.REQUIRED
      ) {
        await AdMob.showConsentForm();
      }
    } catch {
      // Sin conexión o formulario no disponible: continuamos normalmente
    }

    const options: BannerAdOptions = {
      adId: ADMOB_CONFIG.bannerAdId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: ADMOB_CONFIG.isTesting,
    };

    onBannerHeightChange?.(DEFAULT_BANNER_HEIGHT_CSS);
    await AdMob.showBanner(options);
  } catch (err) {
    console.warn('[AdMob] No se pudo inicializar el banner:', err);
    onBannerHeightChange?.(0);
  }

  return () => {
    void loadedListener?.remove();
    void sizeListener?.remove();
    void failedListener?.remove();
    void AdMob.removeBanner().catch(() => {});
  };
}

/**
 * Muestra un anuncio con recompensa (Rewarded Video) en app nativa.
 * Devuelve `true` si el usuario completó el vídeo y recibió la recompensa.
 */
export async function showRewardedAd(): Promise<boolean> {
  if (!isNativeApp()) {
    return true;
  }

  return new Promise<boolean>((resolve) => {
    let earnedReward = false;
    let settled = false;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      for (const h of handles) {
        void h.remove().catch(() => {});
      }
      resolve(result);
    };

    const setup = async () => {
      try {
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
            earnedReward = true;
          })
        );
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
            finish(earnedReward);
          })
        );
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => {
            finish(false);
          })
        );
        handles.push(
          await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => {
            finish(false);
          })
        );

        const options: RewardAdOptions = {
          adId: ADMOB_CONFIG.rewardedAdId,
          isTesting: ADMOB_CONFIG.isTesting,
        };

        await AdMob.prepareRewardVideoAd(options);
        await AdMob.showRewardVideoAd();
      } catch (err) {
        console.warn('[AdMob] Error mostrando anuncio con recompensa:', err);
        finish(false);
      }
    };

    void setup();
  });
}

const INTERSTITIAL_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutos entre intersticiales
const APP_STARTUP_GRACE_MS = 60 * 1000; // No mostrar en el primer minuto tras abrir la app
const appStartTime = Date.now();
let lastInterstitialShownAt = 0;

/**
 * Muestra un anuncio intersticial suave al terminar una partida,
 * respetando el tiempo de cortesía inicial y el cooldown de 5 minutos.
 */
export async function maybeShowInterstitialOnMatchEnd(): Promise<void> {
  if (!isNativeApp()) return;

  const now = Date.now();
  if (now - appStartTime < APP_STARTUP_GRACE_MS) return;
  if (lastInterstitialShownAt > 0 && now - lastInterstitialShownAt < INTERSTITIAL_COOLDOWN_MS) {
    return;
  }

  try {
    await AdMob.prepareInterstitial({
      adId: ADMOB_CONFIG.interstitialAdId,
      isTesting: ADMOB_CONFIG.isTesting,
    });
    lastInterstitialShownAt = Date.now();
    await AdMob.showInterstitial();
  } catch (err) {
    console.warn('[AdMob] No se pudo mostrar el intersticial:', err);
  }
}
