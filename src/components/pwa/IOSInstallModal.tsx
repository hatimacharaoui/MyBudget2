import React, { useEffect } from 'react';
import { Compass, PlusSquare, Share, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';

interface IOSInstallModalProps {
  open: boolean;
  isIOSSafari: boolean;
  onClose: () => void;
}

export const IOSInstallModal: React.FC<IOSInstallModalProps> = ({
  open,
  isIOSSafari,
  onClose,
}) => {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl p-6 shadow-xl border themed-card theme-surface-transition"
        style={{
          borderColor: 'var(--border-color)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 id="ios-install-modal-title" className="font-display text-lg font-medium">
            {t('pwa.iosModalTitle')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1.5 rounded-full hover:opacity-80 cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isIOSSafari && (
          <div
            className="mb-3.5 rounded-2xl p-3 text-xs leading-relaxed flex items-start gap-2 border"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <Compass className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
            <span>{t('pwa.iosSafariNote')}</span>
          </div>
        )}

        <ol className="space-y-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
          <li className="flex items-start gap-2.5">
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              1.
            </span>
            <span>
              {t('pwa.iosStep1Pre')}{' '}
              <Share className="inline w-4 h-4 mx-0.5 -mt-0.5" style={{ color: 'var(--accent)' }} />{' '}
              <strong>{t('pwa.iosStep1Bold')}</strong> {t('pwa.iosStep1Post')}
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              2.
            </span>
            <span>
              {t('pwa.iosStep2Pre')}{' '}
              <PlusSquare
                className="inline w-4 h-4 mx-0.5 -mt-0.5"
                style={{ color: 'var(--accent)' }}
              />{' '}
              <strong>{t('pwa.iosStep2Bold')}</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              3.
            </span>
            <span>
              {t('pwa.iosStep3Pre')} <strong>{t('pwa.iosStep3Bold')}</strong>{' '}
              {t('pwa.iosStep3Post')}
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full h-11 rounded-2xl text-sm font-medium cursor-pointer themed-btn-primary"
        >
          {t('pwa.gotIt')}
        </button>
      </div>
    </div>
  );
};
