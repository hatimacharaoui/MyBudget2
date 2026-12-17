import React from 'react';
import { WifiOff } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useI18n();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 right-4 z-40 max-w-[calc(100vw-2rem)] flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-medium shadow-lg border backdrop-blur-xs theme-surface-transition"
      style={{
        backgroundColor: 'var(--warning-soft)',
        color: 'var(--warning)',
        borderColor: 'var(--border-strong)',
      }}
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{t('app.offlineBanner')}</span>
    </div>
  );
};
