import { useCallback, useSyncExternalStore } from 'react';
import {
  dismissPWAInstallBanner,
  getPWAInstallSnapshot,
  subscribePWAInstall,
  triggerPWAInstall,
} from '../utils/pwaInstallStore';

export function usePWAInstall() {
  const snapshot = useSyncExternalStore(
    subscribePWAInstall,
    getPWAInstallSnapshot,
    getPWAInstallSnapshot
  );

  const install = useCallback(async () => {
    const result = await triggerPWAInstall();
    return result === 'accepted';
  }, []);

  const dismissBanner = useCallback(() => {
    dismissPWAInstallBanner();
  }, []);

  const canShowBanner =
    !snapshot.isInstalled &&
    !snapshot.isBannerDismissed &&
    (snapshot.isInstallable || snapshot.isIOS);

  return {
    isInstallable: snapshot.isInstallable,
    isInstalled: snapshot.isInstalled,
    isIOS: snapshot.isIOS,
    isIPad: snapshot.isIPad,
    isIOSSafari: snapshot.isIOSSafari,
    isBannerDismissed: snapshot.isBannerDismissed,
    canShowBanner,
    install,
    dismissBanner,
  };
}
