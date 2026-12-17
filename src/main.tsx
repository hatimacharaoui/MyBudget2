import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { initPWAInstallListeners } from './utils/pwaInstallStore';

initPWAInstallListeners();

const PRELOAD_RELOAD_KEY = 'mybudget_preload_reload_once';

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    try {
      if (!window.sessionStorage.getItem(PRELOAD_RELOAD_KEY)) {
        window.sessionStorage.setItem(PRELOAD_RELOAD_KEY, '1');
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });
}

const SW_UPDATE_INTERVAL_MS = 60 * 60 * 1000; // Check hourly for updated SW builds

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    const safeUpdate = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      registration.update().catch(() => {
        // Ignore transient network errors when offline
      });
    };

    window.setInterval(safeUpdate, SW_UPDATE_INTERVAL_MS);
    window.addEventListener('online', safeUpdate);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        safeUpdate();
      }
    });
  },
  onRegisterError(error) {
    console.warn('Service worker registration failed:', error);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
