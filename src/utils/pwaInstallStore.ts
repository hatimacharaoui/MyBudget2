export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PWAInstallSnapshot {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isIPad: boolean;
  isIOSSafari: boolean;
  isBannerDismissed: boolean;
}

const BANNER_DISMISS_STORAGE_KEY = 'mybudget_pwa_banner_dismissed_at';
const BANNER_DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let listenersInitialized = false;
let currentSnapshot: PWAInstallSnapshot = computeInitialSnapshot();
const subscribers = new Set<() => void>();

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneQueries = [
    '(display-mode: standalone)',
    '(display-mode: minimal-ui)',
    '(display-mode: window-controls-overlay)',
  ];
  const matchesDisplayMode =
    typeof window.matchMedia === 'function' &&
    standaloneQueries.some((q) => window.matchMedia(q).matches);
  const iosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const androidTWA =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');

  return matchesDisplayMode || iosStandalone || androidTWA;
}

function detectAppleMobile(): { isIOS: boolean; isIPad: boolean; isIOSSafari: boolean } {
  if (typeof window === 'undefined') {
    return { isIOS: false, isIPad: false, isIOSSafari: false };
  }
  const ua = window.navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const platform = (window.navigator.platform || '').toLowerCase();
  const maxTouchPoints = window.navigator.maxTouchPoints || 0;
  const isMSStream = Boolean((window as unknown as { MSStream?: unknown }).MSStream);

  const isIPhoneOrIPod = /iphone|ipod/.test(uaLower) && !isMSStream;
  const isLegacyIPad = /ipad/.test(uaLower) && !isMSStream;
  // iPadOS 13+ identifies as Macintosh desktop unless checked via touch points
  const isModernIPad =
    !isMSStream &&
    (platform === 'macintel' || /macintosh/.test(uaLower)) &&
    maxTouchPoints > 1;

  const isIPad = isLegacyIPad || isModernIPad;
  const isIOS = isIPhoneOrIPod || isIPad;

  const isNonSafariIOSBrowser = /crios|fxios|edgios|opios|duckduckgo/.test(uaLower);
  const isSafariEngine = /safari/.test(uaLower) && /applewebkit/.test(uaLower);
  const isIOSSafari = isIOS && isSafariEngine && !isNonSafariIOSBrowser;

  return { isIOS, isIPad, isIOSSafari };
}

function readBannerDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(BANNER_DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt)) return false;
    if (Date.now() - dismissedAt < BANNER_DISMISS_COOLDOWN_MS) {
      return true;
    }
    window.localStorage.removeItem(BANNER_DISMISS_STORAGE_KEY);
    return false;
  } catch {
    return false;
  }
}

function computeInitialSnapshot(): PWAInstallSnapshot {
  const apple = detectAppleMobile();
  return {
    isInstallable: false,
    isInstalled: detectStandalone(),
    isIOS: apple.isIOS,
    isIPad: apple.isIPad,
    isIOSSafari: apple.isIOSSafari,
    isBannerDismissed: readBannerDismissed(),
  };
}

function updateSnapshot(partial: Partial<PWAInstallSnapshot>): void {
  const next: PWAInstallSnapshot = {
    ...currentSnapshot,
    ...partial,
  };
  if (
    next.isInstallable === currentSnapshot.isInstallable &&
    next.isInstalled === currentSnapshot.isInstalled &&
    next.isIOS === currentSnapshot.isIOS &&
    next.isIPad === currentSnapshot.isIPad &&
    next.isIOSSafari === currentSnapshot.isIOSSafari &&
    next.isBannerDismissed === currentSnapshot.isBannerDismissed
  ) {
    return;
  }
  currentSnapshot = next;
  subscribers.forEach((listener) => listener());
}

export function initPWAInstallListeners(): void {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;

  const apple = detectAppleMobile();
  updateSnapshot({
    isInstalled: detectStandalone(),
    isIOS: apple.isIOS,
    isIPad: apple.isIPad,
    isIOSSafari: apple.isIOSSafari,
    isBannerDismissed: readBannerDismissed(),
  });

  const handleBeforeInstallPrompt = (event: Event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    updateSnapshot({
      isInstallable: true,
      isInstalled: detectStandalone(),
    });
  };

  const handleAppInstalled = () => {
    deferredPrompt = null;
    try {
      window.localStorage.removeItem(BANNER_DISMISS_STORAGE_KEY);
    } catch {
      // ignore storage failure
    }
    updateSnapshot({
      isInstallable: false,
      isInstalled: true,
    });
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = () => {
      updateSnapshot({
        isInstalled: detectStandalone(),
      });
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleDisplayModeChange);
    }
  }
}

export function subscribePWAInstall(listener: () => void): () => void {
  initPWAInstallListeners();
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

export function getPWAInstallSnapshot(): PWAInstallSnapshot {
  return currentSnapshot;
}

export function dismissPWAInstallBanner(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BANNER_DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage failure
    }
  }
  updateSnapshot({ isBannerDismissed: true });
}

export async function triggerPWAInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  updateSnapshot({ isInstallable: false });

  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      updateSnapshot({
        isInstalled: true,
        isInstallable: false,
      });
      return 'accepted';
    }
    dismissPWAInstallBanner();
    return 'dismissed';
  } catch {
    return 'unavailable';
  }
}
