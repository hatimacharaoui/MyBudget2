import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { IOSInstallModal } from './IOSInstallModal';

export const PWAInstallBanner: React.FC = () => {
  const { t } = useI18n();
  const {
    isInstallable,
    isIOS,
    isIOSSafari,
    canShowBanner,
    install,
    dismissBanner,
  } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (!canShowBanner && !showIOSGuide) {
    return null;
  }

  return (
    <>
      {canShowBanner && (
        <aside
          aria-label={t('pwa.installAppTitle')}
          className="mb-5 rounded-3xl p-4 sm:px-5 sm:py-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              {isInstallable ? (
                <Download className="w-5 h-5" />
              ) : (
                <Share className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{t('pwa.bannerTitle')}</p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {isInstallable ? t('pwa.bannerDesc') : t('pwa.bannerIOSDesc')}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap themed-btn-primary"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('pwa.installApp')}</span>
              </button>
            ) : isIOS ? (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap themed-btn-primary"
              >
                <Share className="w-3.5 h-3.5" />
                <span>{t('pwa.viewInstructions')}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={dismissBanner}
              aria-label={t('pwa.dismissBanner')}
              title={t('pwa.dismissBanner')}
              className="w-9 h-9 rounded-xl flex items-center justify-center border cursor-pointer transition-opacity hover:opacity-80 shrink-0"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-secondary)',
              }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      <IOSInstallModal
        open={showIOSGuide}
        isIOSSafari={isIOSSafari}
        onClose={() => setShowIOSGuide(false)}
      />
    </>
  );
};
