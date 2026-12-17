import React, { useState } from 'react';
import { CheckCircle2, Download, Share } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { IOSInstallModal } from './IOSInstallModal';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
  showInstalledBadge?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
  showInstalledBadge = false,
}) => {
  const { t } = useI18n();
  const { isInstallable, isInstalled, isIOS, isIOSSafari, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (!showInstalledBadge) {
      return null;
    }
    return (
      <div
        className="h-11 px-4 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 border"
        style={{
          backgroundColor: 'var(--income-soft)',
          borderColor: 'var(--border-color)',
          color: 'var(--income)',
        }}
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>{t('pwa.installed')}</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title={t('pwa.installAppTitle')}
        aria-label={t('pwa.installAppTitle')}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
          fullWidth ? 'w-full' : ''
        }`}
        style={{
          backgroundColor: 'var(--accent-soft)',
          color: 'var(--text-primary)',
        }}
      >
        <Download className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
        {!compact && <span>{t('pwa.installApp')}</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title={t('pwa.installIOSTitle')}
          aria-label={t('pwa.installIOSTitle')}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            fullWidth ? 'w-full' : ''
          }`}
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--text-primary)',
          }}
        >
          <Share className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
          {!compact && <span>{t('pwa.installIOS')}</span>}
        </button>

        <IOSInstallModal
          open={showIOSGuide}
          isIOSSafari={isIOSSafari}
          onClose={() => setShowIOSGuide(false)}
        />
      </>
    );
  }

  return null;
};
